import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { Part } from '../../../core/domain/entities/part.entity';
import { PartAlreadyExists } from '../../../core/domain/errors/part-already-exists.error';
import { PartInternalCodeTaken } from '../../../core/domain/errors/part-internal-code-taken.error';
import { PartRepository } from '../../../core/domain/ports/part.repository';
import { PartPrismaMapper } from './part-prisma.mapper';

@Injectable()
export class PrismaPartRepository implements PartRepository {
  constructor(private readonly clients: PrismaClientProvider) {}

  // Dentro de una transacción, un P2002 la deja abortada (25P02) y nada más se puede ejecutar en ella. El savepoint
  // limita el daño al INSERT: se vuelve a él y quien llama (`RegisterPart`) puede recalcular el correlativo y reintentar.
  async save(part: Part): Promise<Part> {
    const client = this.clients.current();
    const inTransaction = this.clients.hasActiveTransaction();
    if (inTransaction) await client.$executeRawUnsafe('SAVEPOINT part_save');
    try {
      const row = await client.part.create({ data: PartPrismaMapper.toColumns(part) });
      if (inTransaction) await client.$executeRawUnsafe('RELEASE SAVEPOINT part_save');
      return PartPrismaMapper.toDomain(row);
    } catch (error) {
      if (inTransaction) await client.$executeRawUnsafe('ROLLBACK TO SAVEPOINT part_save');
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw PrismaPartRepository.isInternalCodeConflict(error, part)
          ? new PartInternalCodeTaken()
          : new PartAlreadyExists();
      }
      throw error;
    }
  }

  async findById(id: number): Promise<Part | null> {
    const row = await this.clients.current().part.findUnique({ where: { id } });
    return row ? PartPrismaMapper.toDomain(row) : null;
  }

  async findByIds(ids: number[]): Promise<Part[]> {
    const rows = await this.clients.current().part.findMany({ where: { id: { in: ids } } });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [PartPrismaMapper.toDomain(row)] : [];
    });
  }

  async findByDrawingKey(factoryId: number, drawingKey: string): Promise<Part[]> {
    const rows = await this.clients
      .current()
      .part.findMany({ where: { factoryId, drawingKey }, orderBy: { id: 'asc' } });
    return rows.map((row) => PartPrismaMapper.toDomain(row));
  }

  // `strpos` en vez de LIKE: la clave puede traer `%` o `_` y no hay que escaparlos. El código interno se compara
  // sin guiones, como la clave del plano.
  async findIdsByText(key: string): Promise<number[]> {
    const rows = await this.clients.current().$queryRaw<{ id: number }[]>`
      SELECT id FROM part
      WHERE strpos(coalesce(drawing_key, ''), ${key}) > 0
         OR strpos(lower(replace(coalesce(internal_code, ''), '-', '')), ${key}) > 0
      ORDER BY id`;
    return rows.map((row) => row.id);
  }

  async findWithoutDrawing(factoryId: number): Promise<Part[]> {
    const rows = await this.clients
      .current()
      .part.findMany({ where: { factoryId, drawingNumber: null }, orderBy: { internalSequence: 'asc' } });
    return rows.map((row) => PartPrismaMapper.toDomain(row));
  }

  // El correlativo es el mayor de la fábrica + 1. Si dos altas simultáneas toman el mismo, la restricción única
  // rechaza una (P2002) y `RegisterPart` reintenta.
  async nextInternalSequence(factoryId: number): Promise<number> {
    const { _max } = await this.clients
      .current()
      .part.aggregate({ where: { factoryId }, _max: { internalSequence: true } });
    return (_max.internalSequence ?? 0) + 1;
  }

  async delete(id: number): Promise<void> {
    await this.clients.current().part.deleteMany({ where: { id } });
  }

  /** La pieza sin plano solo puede chocar por su código interno; la que tiene plano, por plano/revisión/variante. */
  private static isInternalCodeConflict(error: Prisma.PrismaClientKnownRequestError, part: Part): boolean {
    const target = JSON.stringify(error.meta?.target ?? '').toLowerCase();
    return target.includes('internal_sequence') || (target === '""' && !part.hasDrawing());
  }
}
