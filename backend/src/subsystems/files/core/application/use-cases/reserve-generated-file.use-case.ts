import { Injectable } from '@nestjs/common';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileStoragePort } from '../../domain/ports/file-storage.port';

/** Cuánto vale la URL con la que un servicio interno escribe el archivo que genera. */
const WRITE_URL_SECONDS = 10 * 60;

export type GeneratedFileSlot = {
  storageKey: string;
  uploadUrl: string;
};

/**
 * Reserva dónde dejar un archivo que genera el sistema: una clave propia en el lugar definitivo y la URL firmada,
 * contra la dirección interna, para escribirlo. No registra nada.
 */
@Injectable()
export class ReserveGeneratedFile {
  constructor(
    private readonly files: FileRepository,
    private readonly storage: FileStoragePort,
  ) {}

  async execute(): Promise<GeneratedFileSlot> {
    const storageKey = `generated/${this.files.nextId()}/original`;
    return { storageKey, uploadUrl: await this.storage.signedInternalWriteUrl(storageKey, WRITE_URL_SECONDS) };
  }
}
