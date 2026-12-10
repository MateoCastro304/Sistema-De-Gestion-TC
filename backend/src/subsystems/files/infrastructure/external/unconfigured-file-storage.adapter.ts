import { FileStoragePort, KeptObject, UploadTicket } from '../../core/domain/ports/file-storage.port';

/**
 * Cuando `STORAGE_DRIVER` no es `s3`: la aplicación arranca igual y falla recién
 * al usar archivos.
 */
export class UnconfiguredFileStorageAdapter extends FileStoragePort {
  private static readonly MESSAGE = 'El almacenamiento de archivos no está configurado (STORAGE_DRIVER)';

  bucketName(): string {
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

  signedReadUrl(): Promise<string> {
    return this.fail();
  }

  private fail(): Promise<never> {
    return Promise.reject(new Error(UnconfiguredFileStorageAdapter.MESSAGE));
  }
}
