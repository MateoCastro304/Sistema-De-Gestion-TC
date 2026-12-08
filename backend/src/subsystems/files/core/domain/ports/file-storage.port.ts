/**
 * Almacenamiento de los archivos: lo que `files` necesita del object storage (S3 en producción, SeaweedFS
 * en desarrollo). Los archivos se leen y se suben directo contra el storage con URLs firmadas: la API no los
 * sirve.
 */
export abstract class FileStoragePort {
  /** URL firmada para leer el objeto con esa clave, que vence a los `ttlSeconds`. */
  abstract signedReadUrl(key: string, ttlSeconds: number): Promise<string>;
}
