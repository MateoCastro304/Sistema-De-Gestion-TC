import { FileStoragePort, KeptObject, UploadTicket } from '../../core/domain/ports/file-storage.port';

/**
 * Cuando `STORAGE_DRIVER` no es `s3`: la aplicación arranca igual y falla recién
 * al subir, confirmar o borrar archivos. Las consultas responden sin miniatura.
 */
export class UnconfiguredFileStorageAdapter extends FileStoragePort {
  private static readonly MESSAGE = 'El almacenamiento de archivos no está configurado (STORAGE_DRIVER)';

  bucketName(): string {
    throw new Error(UnconfiguredFileStorageAdapter.MESSAGE);
  }

  keptBucketName(): string {
    throw new Error(UnconfiguredFileStorageAdapter.MESSAGE);
  }

  createUploadUrl(): Promise<UploadTicket> {
    return this.fail();
  }

  statObject(): Promise<{ sizeBytes: number } | null> {
    return this.fail();
  }

  keepObject(): Promise<KeptObject> {
    return this.fail();
  }

  deleteUpload(): Promise<void> {
    return this.fail();
  }

  deleteKept(): Promise<void> {
    return this.fail();
  }

  /** Sin almacenamiento no hay URL: se responde sin miniatura en lugar de fallar la consulta. */
  signedReadUrl(): Promise<string | null> {
    return Promise.resolve(null);
  }

  signedDownloadUrl(): Promise<string> {
    return this.fail();
  }

  signedInternalReadUrl(): Promise<string> {
    return this.fail();
  }

  signedInternalWriteUrl(): Promise<string> {
    return this.fail();
  }

  private fail(): Promise<never> {
    return Promise.reject(new Error(UnconfiguredFileStorageAdapter.MESSAGE));
  }
}
