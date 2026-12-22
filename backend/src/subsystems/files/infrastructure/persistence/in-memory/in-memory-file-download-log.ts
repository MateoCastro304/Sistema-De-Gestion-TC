import { FileDownloadEntry, FileDownloadLog } from '../../../core/domain/ports/file-download-log.port';

/** Fake de la auditoría de descargas para los tests unitarios. */
export class InMemoryFileDownloadLog extends FileDownloadLog {
  readonly entries: FileDownloadEntry[] = [];
  /** Para simular que la auditoría no se puede escribir. */
  failing = false;

  record(entry: FileDownloadEntry): Promise<void> {
    if (this.failing) {
      return Promise.reject(new Error('Falló la auditoría de descargas'));
    }
    this.entries.push({ ...entry });
    return Promise.resolve();
  }
}
