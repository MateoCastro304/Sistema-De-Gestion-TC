/** Dónde tiene que dejar el generador el PDF de un informe. */
export type ReportUploadSlot = {
  storageKey: string;
  uploadUrl: string;
};

export type NewReportFile = {
  quotationId: number;
  storageKey: string;
  fileName: string;
  sizeBytes: number;
  uploadedByUserId: number;
};

/** Los PDF de los informes. Quien guarda los archivos es otro subsistema (`files`). */
export abstract class ReportFiles {
  /** Reserva una clave propia para un informe nuevo y la URL firmada para subirlo. */
  abstract reserve(quotationId: number): Promise<ReportUploadSlot>;

  /** Registra el PDF ya subido como archivo de la cotización (D-128) y devuelve su id. */
  abstract register(file: NewReportFile): Promise<string>;

  /** URL firmada para ver el PDF. */
  abstract readUrl(storageKey: string, ttlSeconds: number): Promise<string>;

  /** Borra el PDF de un informe que no se llegó a registrar. Si no está, no es un error. */
  abstract discard(storageKey: string): Promise<void>;
}
