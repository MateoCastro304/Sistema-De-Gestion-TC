import type { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';

/** Contenedor donde el cliente sube el original. */
export const UPLOADS_BUCKET = 'test-uploads';
/** Contenedor de las copias definitivas, las que se crean al confirmar. */
export const KEPT_BUCKET = 'test-files';

/**
 * Almacenamiento en memoria: ninguna prueba usa S3 ni la red.
 *
 * `upload()` hace de `PUT` del cliente. Lo que no se subió, no está.
 */
export class FakeFileStorage implements FileStoragePort {
  private readonly uploads = new Map<string, number>();
  private readonly kept = new Set<string>();

  /** Claves de todas las copias definitivas que se crearon, aunque después se hayan borrado. */
  readonly createdCopies: string[] = [];
  /** Claves que se borraron con `deleteUpload`. */
  readonly deletedUploads: string[] = [];
  /** Lecturas firmadas que se pidieron (miniaturas, vistas, imprimibles), con su vigencia en segundos. */
  readonly signedReads: { key: string; ttlSeconds: number }[] = [];
  /** Descargas firmadas que se pidieron: la clave, su vigencia en segundos y el nombre con que se descarga. */
  readonly signedDownloads: { key: string; ttlSeconds: number; fileName: string }[] = [];
  /** URL internas de lectura que se pidieron para el conversor, con su vigencia en segundos. */
  readonly signedInternalReads: { key: string; ttlSeconds: number }[] = [];
  /** URL internas de escritura que se pidieron para el conversor, con su vigencia en segundos. */
  readonly signedInternalWrites: { key: string; ttlSeconds: number }[] = [];

  reset(): void {
    this.signedInternalReads.length = 0;
    this.signedInternalWrites.length = 0;
    this.uploads.clear();
    this.kept.clear();
    this.createdCopies.length = 0;
    this.deletedUploads.length = 0;
    this.signedReads.length = 0;
    this.signedDownloads.length = 0;
  }

  /** Simula que el cliente subió `sizeBytes` bytes a la URL de esa clave. */
  upload(key: string, sizeBytes: number): void {
    this.uploads.set(key, sizeBytes);
  }

  hasUpload(key: string): boolean {
    return this.uploads.has(key);
  }

  /** Claves de las copias definitivas que existen ahora. */
  keptKeys(): string[] {
    return [...this.kept];
  }

  uploadUrl(key: string): string {
    return `https://uploads.test/${encodeURI(key)}`;
  }

  bucketName(): string {
    return UPLOADS_BUCKET;
  }

  keptBucketName(): string {
    return KEPT_BUCKET;
  }

  createUploadUrl(
    key: string,
    contentType: string,
    expiresInSeconds: number,
  ): Promise<{ url: string; headers: Record<string, string>; expiresAt: Date }> {
    return Promise.resolve({
      url: this.uploadUrl(key),
      headers: { 'Content-Type': contentType },
      expiresAt: new Date(Date.now() + expiresInSeconds * 1000),
    });
  }

  statObject(key: string): Promise<{ sizeBytes: number } | null> {
    const sizeBytes = this.uploads.get(key);
    return Promise.resolve(sizeBytes === undefined ? null : { sizeBytes });
  }

  keepObject(uploadKey: string, keptKey: string): Promise<{ bucket: string; sizeBytes: number }> {
    const sizeBytes = this.uploads.get(uploadKey);
    if (sizeBytes === undefined) {
      return Promise.reject(new Error(`No hay nada subido en ${uploadKey}`));
    }
    this.kept.add(keptKey);
    this.createdCopies.push(keptKey);
    return Promise.resolve({ bucket: KEPT_BUCKET, sizeBytes });
  }

  deleteUpload(key: string): Promise<void> {
    this.uploads.delete(key);
    this.deletedUploads.push(key);
    return Promise.resolve();
  }

  deleteKept(key: string): Promise<void> {
    this.kept.delete(key);
    return Promise.resolve();
  }

  /** La lectura firmada sale como `https://files.test/<key>`, sin vigencia. */
  signedReadUrl(key: string, ttlSeconds: number): Promise<string> {
    this.signedReads.push({ key, ttlSeconds });
    return Promise.resolve(`https://files.test/${key}`);
  }

  /** URL interna de lectura para el conversor: `http://storage.internal/<key>?op=read`. */
  signedInternalReadUrl(key: string, ttlSeconds: number): Promise<string> {
    this.signedInternalReads.push({ key, ttlSeconds });
    return Promise.resolve(`http://storage.internal/${key}?op=read`);
  }

  /** URL interna de escritura para el conversor: `http://storage.internal/<key>?op=write`. */
  signedInternalWriteUrl(key: string, ttlSeconds: number): Promise<string> {
    this.signedInternalWrites.push({ key, ttlSeconds });
    return Promise.resolve(`http://storage.internal/${key}?op=write`);
  }

  /** La descarga firmada sale como `https://files.test/<key>`; guarda la vigencia y el nombre que se pidieron. */
  signedDownloadUrl(key: string, ttlSeconds: number, fileName: string): Promise<string> {
    this.signedDownloads.push({ key, ttlSeconds, fileName });
    return Promise.resolve(`https://files.test/${key}`);
  }
}
