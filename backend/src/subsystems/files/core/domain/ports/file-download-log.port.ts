/** Una descarga del original: quién, qué archivo y cuándo (D-89). */
export type FileDownloadEntry = {
  fileId: string;
  userId: number;
  downloadedAt: Date;
};

/** La auditoría de descargas: solo se agrega; no se lee por la API ni se modifica o borra. */
export abstract class FileDownloadLog {
  abstract record(entry: FileDownloadEntry): Promise<void>;
}
