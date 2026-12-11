import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { FileDocumentType, FileOwner, StoredFile } from '../../domain/entities/stored-file.entity';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileStoragePort, UploadTicket } from '../../domain/ports/file-storage.port';
import { OwnedFileView, FileViewMapper } from './file-view';

export type RegisterFileUploadInput = {
  owner: FileOwner;
  documentType: FileDocumentType;
  fileName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByUserId: number;
  /** La entidad admite un solo archivo de este grupo. */
  exclusive: boolean;
};

export type RegisterFileUploadResult =
  { outcome: 'REGISTERED'; file: OwnedFileView; upload: UploadTicket } | { outcome: 'SLOT_OCCUPIED' };

/**
 * Registra un archivo sin confirmar y entrega la URL para subirlo. El que llama
 * ya validó su entidad y las reglas del archivo.
 *
 * En un grupo exclusivo, un registro sin confirmar con la URL vencida se
 * reemplaza, salvo que su contenido haya llegado bien. Todo lo que toca el
 * almacenamiento va antes de escribir: si falla, no cambia ningún registro.
 */
@Injectable()
export class RegisterFileUpload {
  constructor(
    private readonly files: FileRepository,
    private readonly storage: FileStoragePort,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: RegisterFileUploadInput): Promise<RegisterFileUploadResult> {
    const now = this.clock.now();
    const replaceable = input.exclusive ? await this.findReplaceable(input, now) : [];
    if (replaceable === null) {
      return { outcome: 'SLOT_OCCUPIED' };
    }

    const file = StoredFile.create({
      id: this.files.nextId(),
      bucket: this.storage.bucketName(),
      owner: input.owner,
      documentType: input.documentType,
      originalName: input.fileName,
      extension: input.extension,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      uploadedByUserId: input.uploadedByUserId,
      createdAt: now,
    });
    const upload = await this.storage.createUploadUrl(file.getKey(), file.getMimeType(), StoredFile.UPLOAD_URL_SECONDS);

    for (const previous of replaceable) {
      // Solo lo subido: si se confirmó mientras tanto, su copia definitiva no se toca.
      await this.storage.deleteUpload(previous.getKey());
      await this.files.deleteUnconfirmed(previous.getId());
    }

    if (!input.exclusive) {
      await this.files.add(file);
    } else if (!(await this.files.addIfSlotFree(file))) {
      return { outcome: 'SLOT_OCCUPIED' };
    }

    return { outcome: 'REGISTERED', file: FileViewMapper.from(file), upload };
  }

  /** Los registros que el pedido puede reemplazar, o `null` si alguno ocupa el grupo. */
  private async findReplaceable(input: RegisterFileUploadInput, now: Date): Promise<StoredFile[] | null> {
    const existing = await this.files.findByOwnerAndType(input.owner, input.documentType);

    for (const file of existing) {
      if (file.isConfirmed() || !file.isUploadUrlExpired(now)) {
        return null;
      }
      const uploaded = await this.storage.statObject(file.getKey());
      if (uploaded && file.matchesUpload(uploaded.sizeBytes)) {
        return null;
      }
    }
    return existing;
  }
}
