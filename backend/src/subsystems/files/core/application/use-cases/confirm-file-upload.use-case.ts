import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import type { FileOwner } from '../../domain/entities/stored-file.entity';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { FileNotUploaded } from '../../domain/errors/file-not-uploaded.error';
import { FileSizeMismatch } from '../../domain/errors/file-size-mismatch.error';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileStoragePort } from '../../domain/ports/file-storage.port';
import { FileView, FileViewMapper } from './file-view';

export type ConfirmFileUploadInput = {
  owner: FileOwner;
  fileId: string;
};

/**
 * Confirma que el contenido llegó al almacenamiento. Confirmar dos veces
 * devuelve el estado actual. La antigüedad del registro no lo impide: las 24
 * horas son el criterio de la limpieza, no un vencimiento.
 */
@Injectable()
export class ConfirmFileUpload {
  constructor(
    private readonly files: FileRepository,
    private readonly storage: FileStoragePort,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: ConfirmFileUploadInput): Promise<FileView> {
    const file = await this.files.findById(input.fileId);
    if (!file || !file.belongsTo(input.owner)) {
      throw new FileNotFound();
    }
    if (file.isConfirmed()) {
      return FileViewMapper.from(file);
    }

    const uploaded = await this.storage.statObject(file.getKey());
    if (!uploaded) {
      throw new FileNotUploaded();
    }
    if (!file.matchesUpload(uploaded.sizeBytes)) {
      // Primero el objeto: si falla, el registro se conserva.
      await this.storage.deleteObject(file.getKey());
      await this.files.deleteUnconfirmed(file.getId());
      throw new FileSizeMismatch();
    }

    file.confirmUpload(this.clock.now());
    if (!(await this.files.saveConfirmation(file))) {
      throw new FileNotFound();
    }
    return FileViewMapper.from(file);
  }
}
