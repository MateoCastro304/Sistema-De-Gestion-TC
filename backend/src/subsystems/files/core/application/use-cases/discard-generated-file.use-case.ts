import { Injectable } from '@nestjs/common';
import { FileStoragePort } from '../../domain/ports/file-storage.port';

/** Borra el contenido de un archivo generado que no se llegó a registrar. Si no está, no es un error. */
@Injectable()
export class DiscardGeneratedFile {
  constructor(private readonly storage: FileStoragePort) {}

  execute(storageKey: string): Promise<void> {
    return this.storage.deleteKept(storageKey);
  }
}
