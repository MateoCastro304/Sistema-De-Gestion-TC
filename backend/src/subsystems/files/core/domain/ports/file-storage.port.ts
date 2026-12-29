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
 * Almacenamiento del contenido de los archivos (S3 en producción, SeaweedFS en
 * desarrollo), en dos lugares: el de subidas, donde escribe el cliente y cuyo
 * contenido expira solo, y el definitivo, donde solo escribe el sistema al
 * confirmar. Cada copia definitiva tiene su propia clave y se escribe una sola
 * vez. Los archivos se suben y se leen directo contra el almacenamiento con URL
 * firmadas: la API no los sirve.
 */
export abstract class FileStoragePort {
  /** El contenedor de subidas, que se guarda en el registro hasta confirmarlo. */
  abstract bucketName(): string;

  /** El contenedor definitivo: se guarda en el registro de un archivo que genera el sistema, que se escribe ahí. */
  abstract keptBucketName(): string;

  /** Una URL firmada para que el cliente suba el contenido sin pasar por la API. */
  abstract createUploadUrl(key: string, contentType: string, expiresInSeconds: number): Promise<UploadTicket>;

  /** Lo que hay en subidas; `null` si el objeto no está. */
  abstract statObject(key: string): Promise<{ sizeBytes: number } | null>;

  /** Copia lo subido a una clave del lugar definitivo e informa cómo quedó la copia. */
  abstract keepObject(uploadKey: string, keptKey: string): Promise<KeptObject>;

  /** Borra solo lo subido. Borrar un objeto que no existe no es un error. */
  abstract deleteUpload(key: string): Promise<void>;

  /**
   * Borra un objeto del lugar definitivo: una copia o un derivado. Solo para lo que
   * nadie va a volver a leer: la copia de un intento de confirmación que no se
   * guardó, o lo de un archivo sin usar que se está eliminando. Borrar un objeto
   * que no existe no es un error.
   */
  abstract deleteKept(key: string): Promise<void>;

  /**
   * URL firmada para leer un objeto del lugar definitivo, que vence a los `ttlSeconds`. `null` solo cuando no hay
   * almacenamiento configurado: así se puede consultar lo que muestra archivos sin poder abrirlos. Cualquier otra
   * falla (credenciales, permisos, red) se propaga.
   */
  abstract signedReadUrl(key: string, ttlSeconds: number): Promise<string | null>;

  /**
   * URL firmada para descargar un objeto del lugar definitivo con el nombre `fileName` (`Content-Disposition:
   * attachment`), que vence a los `ttlSeconds`. Sin almacenamiento configurado falla: una descarga no se puede
   * responder sin él.
   */
  abstract signedDownloadUrl(key: string, ttlSeconds: number, fileName: string): Promise<string>;

  /**
   * URL firmada, contra la dirección interna del almacenamiento, para que el conversor lea un objeto del lugar
   * definitivo sin salir de la red de servicios.
   */
  abstract signedInternalReadUrl(key: string, ttlSeconds: number): Promise<string>;

  /** URL firmada, contra la dirección interna, para que el conversor escriba un derivado en el lugar definitivo. */
  abstract signedInternalWriteUrl(key: string, ttlSeconds: number): Promise<string>;
}
