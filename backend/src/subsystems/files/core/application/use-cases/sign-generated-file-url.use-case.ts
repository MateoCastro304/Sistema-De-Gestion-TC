import { Injectable } from '@nestjs/common';
import { FileStoragePort } from '../../domain/ports/file-storage.port';

/** La URL firmada para ver en el navegador un archivo que generó el sistema. */
@Injectable()
export class SignGeneratedFileUrl {
  constructor(private readonly storage: FileStoragePort) {}

  async execute(storageKey: string, ttlSeconds: number): Promise<string> {
    const url = await this.storage.signedReadUrl(storageKey, ttlSeconds);
    if (url === null) {
      throw new Error('El almacenamiento de archivos no está configurado: no se puede abrir el archivo generado');
    }
    return url;
  }
}
