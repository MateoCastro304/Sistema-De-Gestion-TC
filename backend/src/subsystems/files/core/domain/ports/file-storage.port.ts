export type UploadTicket = {
  url: string;
  headers: Record<string, string>;
  expiresAt: Date;
};

/** La copia definitiva de un archivo: dónde quedó y cuánto mide. */
export type KeptObject = {
  bucket: string;
  sizeBytes: number;
};

/**
 * Almacenamiento del contenido de los archivos, en dos lugares: el de subidas,
 * donde escribe el cliente y cuyo contenido expira solo, y el definitivo, donde
 * solo escribe el sistema al confirmar. Cada copia definitiva tiene su propia
 * clave y se escribe una sola vez.
 */
export abstract class FileStoragePort {
  /** El contenedor de subidas, que se guarda en el registro hasta confirmarlo. */
  abstract bucketName(): string;

  /** Una URL firmada para que el cliente suba el contenido sin pasar por la API. */
  abstract createUploadUrl(key: string, contentType: string, expiresInSeconds: number): Promise<UploadTicket>;

  /** Lo que hay en subidas; `null` si el objeto no está. */
  abstract statObject(key: string): Promise<{ sizeBytes: number } | null>;

  /** Copia lo subido a una clave del lugar definitivo e informa cómo quedó la copia. */
  abstract keepObject(uploadKey: string, keptKey: string): Promise<KeptObject>;

  /** Borra solo lo subido. Borrar un objeto que no existe no es un error. */
  abstract deleteUpload(key: string): Promise<void>;

  /**
   * Borra una copia definitiva. Solo para una que ningún registro referencia: la
   * de un intento de confirmación que no se guardó.
   */
  abstract deleteKept(key: string): Promise<void>;
}
