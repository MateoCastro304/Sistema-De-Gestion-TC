import { FileStoragePort, KeptObject, UploadTicket } from '../../../core/domain/ports/file-storage.port';

type StorageOperation =
  | 'createUploadUrl'
  | 'statObject'
  | 'keepObject'
  | 'deleteUpload'
  | 'deleteKept'
  | 'signedReadUrl'
  | 'signedDownloadUrl'
  | 'signedInternalReadUrl'
  | 'signedInternalWriteUrl';

/** Fake del almacenamiento para los tests unitarios. */
export class InMemoryFileStorage extends FileStoragePort {
  /** Clave → tamaño de lo "subido". */
  readonly objects = new Map<string, number>();
  /** Clave → tamaño de la copia definitiva. */
  readonly kept = new Map<string, number>();
  /** Marcas de contenido, para distinguir dos archivos del mismo tamaño. */
  readonly contents = new Map<string, string>();
  readonly keptContents = new Map<string, string>();
  /** Las operaciones que fallan, para probar el almacenamiento caído. */
  readonly failing = new Set<StorageOperation>();
  /** Para simular que lo subido cambió justo antes de copiarlo. */
  sizeAtCopy: number | null = null;
  /** Para simular que no hay almacenamiento configurado: no hay URL de lectura. */
  readsUnavailable = false;

  bucketName(): string {
    return 'test-uploads';
  }

  keptBucketName(): string {
    return 'test-files';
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

  keepObject(uploadKey: string, keptKey: string): Promise<KeptObject> {
    return this.run('keepObject', () => {
      const uploaded = this.objects.get(uploadKey);
      if (uploaded === undefined) {
        throw new Error(`No hay nada que copiar: ${uploadKey}`);
      }
      const sizeBytes = this.sizeAtCopy ?? uploaded;
      this.kept.set(keptKey, sizeBytes);
      this.keptContents.set(keptKey, this.contents.get(uploadKey) ?? '');
      return { bucket: 'test-files', sizeBytes };
    });
  }

  deleteUpload(key: string): Promise<void> {
    return this.run('deleteUpload', () => {
      this.objects.delete(key);
      this.contents.delete(key);
    });
  }

  deleteKept(key: string): Promise<void> {
    return this.run('deleteKept', () => {
      this.kept.delete(key);
      this.keptContents.delete(key);
    });
  }

  /** Firma falsa: `https://files.test/<key>?ttl=<segundos>`, o `null` sin almacenamiento. */
  signedReadUrl(key: string, ttlSeconds: number): Promise<string | null> {
    return this.run('signedReadUrl', () =>
      this.readsUnavailable ? null : `https://files.test/${key}?ttl=${ttlSeconds}`,
    );
  }

  /** Firma falsa: `https://files.test/<key>?ttl=<segundos>&download=<nombre>`. */
  signedDownloadUrl(key: string, ttlSeconds: number, fileName: string): Promise<string> {
    return this.run(
      'signedDownloadUrl',
      () => `https://files.test/${key}?ttl=${ttlSeconds}&download=${encodeURIComponent(fileName)}`,
    );
  }

  signedInternalReadUrl(key: string, ttlSeconds: number): Promise<string> {
    return this.run('signedInternalReadUrl', () => `http://storage.internal/${key}?ttl=${ttlSeconds}&op=read`);
  }

  signedInternalWriteUrl(key: string, ttlSeconds: number): Promise<string> {
    return this.run('signedInternalWriteUrl', () => `http://storage.internal/${key}?ttl=${ttlSeconds}&op=write`);
  }

  private run<T>(operation: StorageOperation, action: () => T): Promise<T> {
    if (this.failing.has(operation)) {
      return Promise.reject(new Error(`Falló el almacenamiento: ${operation}`));
    }
    return Promise.resolve(action());
  }
}
