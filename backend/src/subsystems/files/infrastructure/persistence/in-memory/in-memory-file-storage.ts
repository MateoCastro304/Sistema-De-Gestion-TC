import { FileStoragePort, KeptObject, UploadTicket } from '../../../core/domain/ports/file-storage.port';

type StorageOperation = 'createUploadUrl' | 'statObject' | 'keepObject' | 'deleteObject';

/** Fake del almacenamiento para los tests unitarios. */
export class InMemoryFileStorage extends FileStoragePort {
  /** Clave → tamaño de lo "subido". */
  readonly objects = new Map<string, number>();
  /** Clave → tamaño de la copia definitiva. */
  readonly kept = new Map<string, number>();
  /** Las operaciones que fallan, para probar el almacenamiento caído. */
  readonly failing = new Set<StorageOperation>();
  /** Para simular que lo subido cambió justo antes de copiarlo. */
  sizeAtCopy: number | null = null;

  bucketName(): string {
    return 'test-uploads';
  }

  createUploadUrl(key: string, contentType: string, expiresInSeconds: number): Promise<UploadTicket> {
    return this.run('createUploadUrl', () => ({
      url: `https://storage.test/${key}?expires=${expiresInSeconds}`,
      headers: { 'Content-Type': contentType },
      expiresAt: new Date(0),
    }));
  }

  statObject(key: string): Promise<{ sizeBytes: number } | null> {
    return this.run('statObject', () => {
      const sizeBytes = this.objects.get(key);
      return sizeBytes === undefined ? null : { sizeBytes };
    });
  }

  keepObject(key: string): Promise<KeptObject> {
    return this.run('keepObject', () => {
      const sizeBytes = this.sizeAtCopy ?? this.objects.get(key);
      if (sizeBytes === undefined) {
        throw new Error(`No hay nada que copiar: ${key}`);
      }
      this.kept.set(key, sizeBytes);
      return { bucket: 'test-files', sizeBytes };
    });
  }

  deleteObject(key: string): Promise<void> {
    return this.run('deleteObject', () => {
      this.objects.delete(key);
      this.kept.delete(key);
    });
  }

  private run<T>(operation: StorageOperation, action: () => T): Promise<T> {
    if (this.failing.has(operation)) {
      return Promise.reject(new Error(`Falló el almacenamiento: ${operation}`));
    }
    return Promise.resolve(action());
  }
}
