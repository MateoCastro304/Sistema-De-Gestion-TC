import { Injectable, Logger } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import type { FileDocumentType, FileOwner, StoredFile } from '../../domain/entities/stored-file.entity';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { FileNotUploaded } from '../../domain/errors/file-not-uploaded.error';
import { FileSizeMismatch } from '../../domain/errors/file-size-mismatch.error';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileStoragePort, KeptObject } from '../../domain/ports/file-storage.port';
import { OwnedFileView, FileViewMapper } from './file-view';
import { ProcessPendingPreviews } from './process-pending-previews.use-case';

export type ConfirmFileUploadInput = {
  owner: FileOwner;
  fileId: string;
  /** Si llega, un archivo de otro tipo se trata como inexistente y no se confirma. */
  documentType?: FileDocumentType;
};

/**
 * Confirma que el contenido llegó al almacenamiento y lo copia al lugar
 * definitivo: la URL de subida puede seguir vigente, y así lo que se suba
 * después no cambia el archivo confirmado. Confirmar dos veces devuelve el
 * estado actual. La antigüedad del registro no lo impide: las 24 horas son el
 * criterio de la limpieza, no un vencimiento.
 *
 * Cada intento copia a una clave propia y el registro guarda la del único que
 * gana. Así, la copia de un archivo confirmado no la sobrescribe ni la borra
 * ningún otro intento, reemplazo o limpieza.
 *
 * Al confirmar, dispara sin esperarla una pasada de la cola de vistas previas (ADR-017): si falla, la confirmación
 * sigue valiendo y el scheduler retoma el archivo.
 */
@Injectable()
export class ConfirmFileUpload {
  private readonly logger = new Logger(ConfirmFileUpload.name);

  constructor(
    private readonly files: FileRepository,
    private readonly storage: FileStoragePort,
    private readonly clock: ClockPort,
    private readonly previews: ProcessPendingPreviews,
  ) {}

  async execute(input: ConfirmFileUploadInput): Promise<OwnedFileView> {
    const file = await this.files.findById(input.fileId);
    if (!file || !file.belongsTo(input.owner)) {
      throw new FileNotFound();
    }
    if (input.documentType && file.getDocumentType() !== input.documentType) {
      throw new FileNotFound();
    }
    if (file.isConfirmed()) {
      return FileViewMapper.from(file);
    }

    const uploaded = await this.storage.statObject(file.getKey());
    if (!uploaded) {
      return this.currentState(file, new FileNotUploaded());
    }
    if (!file.matchesUpload(uploaded.sizeBytes)) {
      return this.discard(file);
    }
    return this.keepAndConfirm(file);
  }

  private async keepAndConfirm(file: StoredFile): Promise<OwnedFileView> {
    const keptKey = file.keptKeyFor(this.files.nextId());
    let kept: KeptObject;
    try {
      kept = await this.storage.keepObject(file.getKey(), keptKey);
    } catch (error) {
      await this.dropOwnCopy(keptKey);
      return this.currentState(file, error);
    }
    // Lo subido pudo cambiar entre la verificación y la copia.
    if (!file.matchesUpload(kept.sizeBytes)) {
      await this.dropOwnCopy(keptKey);
      return this.discard(file);
    }

    file.confirmUpload(this.clock.now(), kept.bucket, keptKey);
    // Si el guardado lanza, no se sabe si escribió: la copia se conserva.
    if (!(await this.files.saveConfirmation(file))) {
      await this.dropOwnCopy(keptKey);
      return this.currentState(file, new FileNotFound());
    }
    if (file.isPendingPreview()) {
      this.startPreview();
    }
    return FileViewMapper.from(file);
  }

  /** Sin esperar: la respuesta de la confirmación no depende de que la vista previa termine. */
  private startPreview(): void {
    this.previews.execute().catch((error: unknown) => {
      this.logger.error(`No se pudo iniciar la vista previa tras confirmar: ${String(error)}`);
    });
  }

  /** Primero el contenido: si falla, el registro se conserva. */
  private async discard(file: StoredFile): Promise<OwnedFileView> {
    await this.storage.deleteUpload(file.getKey());
    if (await this.files.deleteUnconfirmed(file.getId())) {
      throw new FileSizeMismatch();
    }
    return this.currentState(file, new FileSizeMismatch());
  }

  /**
   * Cuando este intento no pudo seguir: si otro ya confirmó el archivo, se
   * responde su estado; si el registro ya no está, 404; si no, el motivo propio.
   */
  private async currentState(file: StoredFile, reason: unknown): Promise<OwnedFileView> {
    const current = await this.files.findById(file.getId());
    if (current?.isConfirmed()) {
      return FileViewMapper.from(current);
    }
    if (!current) {
      // Un descarte simultáneo borró el registro: los dos informan el mismo motivo.
      throw reason instanceof FileSizeMismatch ? reason : new FileNotFound();
    }
    throw reason;
  }

  /** La copia de un intento que no se guardó. Si no se puede borrar, solo queda ocupando espacio. */
  private async dropOwnCopy(keptKey: string): Promise<void> {
    try {
      await this.storage.deleteKept(keptKey);
    } catch (error) {
      this.logger.error(`Quedó una copia sin registro, ${keptKey}: ${String(error)}`);
    }
  }
}
