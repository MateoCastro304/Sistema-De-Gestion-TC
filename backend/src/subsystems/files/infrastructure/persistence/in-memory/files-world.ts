import {
  FileDocumentType,
  FilePreviewFormat,
  FilePreviewStatus,
  StoredFile,
} from '../../../core/domain/entities/stored-file.entity';
import { InMemoryFileDownloadLog } from './in-memory-file-download-log';
import { InMemoryPreviewGenerator } from './in-memory-preview-generator';
import { InMemoryFileRepository } from './in-memory-file.repository';
import { InMemoryFileStorage } from './in-memory-file-storage';

export const REQUEST_ID = 10;

/** Lo que un spec puede fijar de un archivo de solicitud. */
export type FileFixture = {
  id: string;
  quoteRequestId: number;
  partId: number | null;
  documentType: FileDocumentType;
  originalName: string;
  extension: string;
  sizeBytes: number;
  confirmed: boolean;
  previewStatus: FilePreviewStatus;
  thumbnailKey: string | null;
  printableKey: string | null;
  previewFormat: FilePreviewFormat | null;
  previewKey: string | null;
  createdAt: Date;
  processingLockedAt: Date | null;
  nextAttemptAt: Date | null;
  processingAttempts: number;
};

/**
 * Todo lo que necesitan los specs de vincular y describir archivos. El
 * almacenamiento firma como `https://files.test/<key>?ttl=<segundos>`.
 */
export class FilesWorld {
  readonly files = new InMemoryFileRepository();
  readonly storage = new InMemoryFileStorage();
  readonly downloads = new InMemoryFileDownloadLog();
  readonly generator = new InMemoryPreviewGenerator();
  private sequence = 0;

  /** Un archivo confirmado y con vista previa lista, de la solicitud `REQUEST_ID` y sin pieza. Ya está guardado. */
  file(overrides: Partial<FileFixture> = {}): StoredFile {
    this.sequence += 1;
    const id = overrides.id ?? `00000000-0000-4000-8000-${String(this.sequence).padStart(12, '0')}`;
    const fixture: FileFixture = {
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
      previewFormat: null,
      previewKey: null,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      processingLockedAt: null,
      nextAttemptAt: null,
      processingAttempts: 0,
      ...overrides,
    };
    const { createdAt } = fixture;
    const file = StoredFile.reconstruct({
      id: fixture.id,
      bucket: 'test-files',
      key: `files/${fixture.id}/original`,
      owner: { entityType: 'QUOTE_REQUEST', entityId: fixture.quoteRequestId },
      documentType: fixture.documentType,
      originalName: fixture.originalName,
      extension: fixture.extension,
      mimeType: 'application/octet-stream',
      sizeBytes: fixture.sizeBytes,
      uploadedByUserId: 1,
      createdAt,
      uploadConfirmedAt: fixture.confirmed ? createdAt : null,
      previewStatus: fixture.previewStatus,
      partId: fixture.partId,
      thumbnailKey: fixture.thumbnailKey,
      printableKey: fixture.printableKey,
      previewFormat: fixture.previewFormat,
      previewKey: fixture.previewKey,
      processingLockedAt: fixture.processingLockedAt,
      nextAttemptAt: fixture.nextAttemptAt,
      processingAttempts: fixture.processingAttempts,
    });
    void this.files.add(file);
    return file;
  }

  /** La pieza que quedó guardada para el archivo. */
  async savedPartId(fileId: string): Promise<number | null | undefined> {
    return (await this.files.findById(fileId))?.getPartId();
  }
}
