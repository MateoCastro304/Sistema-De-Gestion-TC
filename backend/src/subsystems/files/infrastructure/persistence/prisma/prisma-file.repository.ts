import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../../../../../generated/prisma/client';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { FileDocumentType, FileOwner, StoredFile } from '../../../core/domain/entities/stored-file.entity';
import { FileRepository } from '../../../core/domain/ports/file.repository';
import { StoredFilePrismaMapper } from './stored-file-prisma.mapper';

/** Los archivos dados de baja (`is_active = false`) no se leen ni ocupan lugar. */
@Injectable()
export class PrismaFileRepository extends FileRepository {
  /** Índice único parcial: un solo `REQUEST_PDF` activo por entidad, confirmado o no. */
  private static readonly SINGLE_SLOT_INDEX = 'file_request_pdf_key';

  constructor(private readonly clients: PrismaClientProvider) {
    super();
  }

  nextId(): string {
    return randomUUID();
  }

  async findById(id: string): Promise<StoredFile | null> {
    const row = await this.clients.current().file.findFirst({
      where: { id, isActive: true },
      include: { previewStatus: true },
    });
    return row ? StoredFilePrismaMapper.toDomain(row) : null;
  }

  // Solo los archivos de una solicitud: la tabla guarda también los de otras entidades (FK polimórfica).
  async findByIds(ids: string[]): Promise<StoredFile[]> {
    const rows = await this.clients.current().file.findMany({
      where: { id: { in: ids }, entityType: 'QUOTE_REQUEST', isActive: true },
      include: { previewStatus: true },
    });
    return rows.map((row) => StoredFilePrismaMapper.toDomain(row));
  }

  findByOwnerAndType(owner: FileOwner, documentType: FileDocumentType): Promise<StoredFile[]> {
    return this.findActive({ entityType: owner.entityType, entityId: owner.entityId, documentType });
  }

  findConfirmed(entityType: FileOwner['entityType'], entityIds: number[]): Promise<StoredFile[]> {
    return this.findActive({ entityType, entityId: { in: entityIds }, uploadConfirmedAt: { not: null } });
  }

  async add(file: StoredFile): Promise<void> {
    await this.clients.current().file.create({ data: StoredFilePrismaMapper.toCreateData(file) });
  }

  /**
   * La garantía ante dos pedidos simultáneos es el índice, no una lectura
   * previa. No se llama dentro de una transacción: el conflicto la abortaría.
   */
  async addIfSlotFree(file: StoredFile): Promise<boolean> {
    try {
      await this.add(file);
      return true;
    } catch (error) {
      if (PrismaFileRepository.isSlotConflict(error)) return false;
      throw error;
    }
  }

  /**
   * La condición va en el mismo UPDATE: en PostgreSQL, el segundo que llega
   * espera el bloqueo de la fila, vuelve a evaluarla y no escribe.
   */
  async saveConfirmation(file: StoredFile): Promise<boolean> {
    const { id, uploadConfirmedAt, bucket, key } = file.toSnapshot();
    const { count } = await this.clients.current().file.updateMany({
      where: { id, isActive: true, uploadConfirmedAt: null },
      data: { uploadConfirmedAt, s3Bucket: bucket, s3Key: key },
    });
    return count > 0;
  }

  /** Solo escribe la pieza: no pisa la confirmación ni lo que escribe el procesamiento de la vista previa. */
  async saveAll(files: StoredFile[]): Promise<void> {
    for (const file of files) {
      await this.clients.current().file.update({ where: { id: file.getId() }, data: { partId: file.getPartId() } });
    }
  }

  async deleteUnconfirmed(id: string): Promise<boolean> {
    // La condición va en el mismo borrado: una confirmación simultánea lo deja sin efecto.
    const { count } = await this.clients.current().file.deleteMany({ where: { id, uploadConfirmedAt: null } });
    return count > 0;
  }

  async findUnconfirmedCreatedUpTo(cutoff: Date): Promise<StoredFile[]> {
    const rows = await this.clients.current().file.findMany({
      where: { uploadConfirmedAt: null, createdAt: { lte: cutoff } },
      include: { previewStatus: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map((row) => StoredFilePrismaMapper.toDomain(row));
  }

  /**
   * Una sola escritura condicionada: compite con `saveConfirmation`, que exige el
   * registro activo y sin confirmar, y solo una de las dos gana.
   */
  async claimForPurge(id: string): Promise<boolean> {
    const { count } = await this.clients.current().file.updateMany({
      where: { id, uploadConfirmedAt: null },
      data: { isActive: false },
    });
    return count > 0;
  }

  async releaseFromPurge(id: string): Promise<void> {
    try {
      await this.clients.current().file.updateMany({
        where: { id, uploadConfirmedAt: null },
        data: { isActive: true },
      });
    } catch (error) {
      if (!PrismaFileRepository.isSlotConflict(error)) throw error;
    }
  }

  private async findActive(where: Prisma.FileWhereInput): Promise<StoredFile[]> {
    const rows = await this.clients.current().file.findMany({
      where: { ...where, isActive: true },
      include: { previewStatus: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map((row) => StoredFilePrismaMapper.toDomain(row));
  }

  /**
   * Con el adaptador `pg`, el nombre del índice violado viene en el error del
   * adaptador y no en `meta.target`: se busca en todo `meta`. Cualquier otro
   * conflicto de unicidad se propaga.
   */
  private static isSlotConflict(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002' &&
      JSON.stringify(error.meta ?? {}).includes(PrismaFileRepository.SINGLE_SLOT_INDEX)
    );
  }
}
