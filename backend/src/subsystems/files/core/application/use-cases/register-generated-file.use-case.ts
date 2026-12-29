import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { FileDocumentType, FileOwner, StoredFile } from '../../domain/entities/stored-file.entity';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileStoragePort } from '../../domain/ports/file-storage.port';

export type RegisterGeneratedFileInput = {
  storageKey: string;
  owner: FileOwner;
  documentType: FileDocumentType;
  fileName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByUserId: number;
};

/**
 * Registra un archivo que el sistema ya escribió en el lugar definitivo (`ReserveGeneratedFile`): nace confirmado y
 * entra a la cola de vistas previas como cualquier otro. El que llama ya validó su entidad. No toca el
 * almacenamiento, así que se puede llamar dentro de una transacción.
 */
@Injectable()
export class RegisterGeneratedFile {
  constructor(
    private readonly files: FileRepository,
    private readonly storage: FileStoragePort,
    private readonly clock: ClockPort,
  ) {}

  /** Devuelve el id del archivo. */
  async execute(input: RegisterGeneratedFileInput): Promise<string> {
    const now = this.clock.now();
    const file = StoredFile.create({
      id: this.files.nextId(),
      bucket: this.storage.keptBucketName(),
      owner: input.owner,
      documentType: input.documentType,
      originalName: input.fileName,
      extension: input.extension,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      uploadedByUserId: input.uploadedByUserId,
      createdAt: now,
    });
    file.confirmUpload(now, this.storage.keptBucketName(), input.storageKey);
    await this.files.add(file);
    return file.getId();
  }
}
