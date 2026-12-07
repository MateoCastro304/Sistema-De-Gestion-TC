export type UploadTicket = {
  url: string;
  headers: Record<string, string>;
  expiresAt: Date;
};

/** Almacenamiento del contenido de los archivos. */
export abstract class FileStoragePort {
  /** El contenedor donde quedan los objetos, que se guarda junto al registro. */
  abstract bucketName(): string;

  /** Una URL firmada para que el cliente suba el contenido sin pasar por la API. */
  abstract createUploadUrl(key: string, contentType: string, expiresInSeconds: number): Promise<UploadTicket>;

  /** `null` si el objeto no está subido. */
  abstract statObject(key: string): Promise<{ sizeBytes: number } | null>;

  /** Borrar un objeto que no existe no es un error. */
  abstract deleteObject(key: string): Promise<void>;
}
