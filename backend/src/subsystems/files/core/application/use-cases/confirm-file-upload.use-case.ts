import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import type { FileOwner, StoredFile } from '../../domain/entities/stored-file.entity';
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
 * Confirma que el contenido llegó al almacenamiento y lo copia al lugar
 * definitivo: la URL de subida puede seguir vigente, y así lo que se suba
 * después no cambia el archivo confirmado. Confirmar dos veces devuelve el
 * estado actual. La antigüedad del registro no lo impide: las 24 horas son el
 * criterio de la limpieza, no un vencimiento.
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
      return this.discard(file);
    }

    const kept = await this.storage.keepObject(file.getKey());
    // Lo subido pudo cambiar entre la verificación y la copia.
    if (!file.matchesUpload(kept.sizeBytes)) {
      return this.discard(file);
    }

    file.confirmUpload(this.clock.now(), kept.bucket);
    if (!(await this.files.saveConfirmation(file))) {
      throw new FileNotFound();
    }
    return FileViewMapper.from(file);
  }

  /** Primero el contenido: si falla, el registro se conserva. */
  private async discard(file: StoredFile): Promise<never> {
    await this.storage.deleteObject(file.getKey());
    await this.files.deleteUnconfirmed(file.getId());
    throw new FileSizeMismatch();
  }
}
