import { FileStoragePort } from '../../../core/domain/ports/file-storage.port';
import { StoredFile, StoredFileProps } from '../../../core/domain/entities/stored-file.entity';
import { FileInMemoryRepository } from './file.repository';

export const REQUEST_ID = 10;

/** Almacenamiento falso: la URL firmada es `https://files.test/<key>?ttl=<segundos>`. */
export class FakeFileStorage extends FileStoragePort {
  async signedReadUrl(key: string, ttlSeconds: number): Promise<string> {
    return `https://files.test/${key}?ttl=${ttlSeconds}`;
  }
}

/** Todo lo que necesitan los specs de los casos de uso de `files`. */
export class FilesWorld {
  readonly files = new FileInMemoryRepository();
  readonly storage = new FakeFileStorage();
  private sequence = 0;

  /** Un archivo confirmado y con vista previa lista, de la solicitud `REQUEST_ID` y sin pieza. */
  file(overrides: Partial<StoredFileProps> = {}): StoredFile {
    this.sequence += 1;
    const id = overrides.id ?? `00000000-0000-4000-8000-${String(this.sequence).padStart(12, '0')}`;
    return this.files.seed(
      StoredFile.reconstruct({
        id,
        quoteRequestId: REQUEST_ID,
        partId: null,
        documentType: 'DRAWING',
        originalName: `plano-${this.sequence}.pdf`,
        extension: 'pdf',
        sizeBytes: 972_800,
        confirmed: true,
        previewStatus: 'READY',
        thumbnailKey: `files/${id}/thumbnail.png`,
        printableKey: null,
        ...overrides,
      }),
    );
  }
}
