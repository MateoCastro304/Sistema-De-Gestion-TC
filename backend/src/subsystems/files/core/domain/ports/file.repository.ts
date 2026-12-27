import type { FileDocumentType, FileOwner, StoredFile } from '../entities/stored-file.entity';

export abstract class FileRepository {
  /** Un identificador nuevo, para un archivo o un intento de confirmación: forma parte de las claves. */
  abstract nextId(): string;

  abstract findById(id: string): Promise<StoredFile | null>;

  /**
   * Los archivos activos de solicitudes de cotización entre los ids pedidos, confirmados o no. Los inexistentes no
   * figuran.
   */
  abstract findByIds(ids: string[]): Promise<StoredFile[]>;

  abstract findByOwnerAndType(owner: FileOwner, documentType: FileDocumentType): Promise<StoredFile[]>;

  /** Los confirmados de esas entidades, en el orden en que se registraron. */
  abstract findConfirmed(entityType: FileOwner['entityType'], entityIds: number[]): Promise<StoredFile[]>;

  abstract add(file: StoredFile): Promise<void>;

  /**
   * Guarda el archivo solo si su entidad no tiene otro del mismo grupo. Devuelve
   * `false` si lo tiene, aun ante dos pedidos simultáneos.
   */
  abstract addIfSlotFree(file: StoredFile): Promise<boolean>;

  /**
   * Marca la confirmación y guarda dónde quedó la copia, en una sola escritura y
   * solo si el registro sigue activo y sin confirmar: entre dos intentos
   * simultáneos gana uno. Devuelve `false` si no escribió.
   */
  abstract saveConfirmation(file: StoredFile): Promise<boolean>;

  /** Guarda la pieza asociada de cada archivo, y nada más. */
  abstract saveAll(files: StoredFile[]): Promise<void>;

  /** Borrado físico, solo de un registro sin confirmar. Devuelve `false` si no borró. */
  abstract deleteUnconfirmed(id: string): Promise<boolean>;

  /**
   * Los sin confirmar creados en `cutoff` o antes, incluidos los que quedaron
   * reservados por una limpieza que no terminó.
   */
  abstract findUnconfirmedCreatedUpTo(cutoff: Date): Promise<StoredFile[]>;

  /**
   * Reserva un registro sin confirmar para borrarlo: desde ahí no se puede
   * confirmar ni ocupa lugar. Devuelve `false` si ya se confirmó o no existe.
   */
  abstract claimForPurge(id: string): Promise<boolean>;

  /** Deshace la reserva. Si otro archivo ya ocupó su lugar, queda reservado. */
  abstract releaseFromPurge(id: string): Promise<void>;

  /**
   * Los confirmados de ese tipo en `cutoff` o antes que nadie descargó, incluidos los que quedaron reservados por una
   * limpieza que no terminó. Uno descargado se conserva: su auditoría no se borra (D-89).
   */
  abstract findUndownloadedConfirmedUpTo(documentType: FileDocumentType, cutoff: Date): Promise<StoredFile[]>;

  /**
   * Reserva un confirmado para borrarlo: desde ahí no se lee ni se puede empezar a usar. Devuelve `false` si no
   * existe, no se confirmó o alguien lo descargó.
   */
  abstract claimConfirmedForPurge(id: string): Promise<boolean>;

  /** Deshace la reserva de los confirmados que la tengan; a los demás no los toca. */
  abstract releaseConfirmedFromPurge(ids: string[]): Promise<void>;

  /** Borrado físico, solo de un registro reservado. Devuelve `false` si no borró. */
  abstract deleteClaimed(id: string): Promise<boolean>;

  /**
   * Bloquea un confirmado hasta que termine la transacción en curso, así la limpieza no lo reserva mientras se lo
   * empieza a usar. Devuelve `false` si no existe, no se confirmó o ya está reservado.
   */
  abstract lockForUse(id: string): Promise<boolean>;

  /**
   * Toma el próximo archivo de la cola de vistas previas (ADR-017): el más antiguo al que le toca procesarse
   * (`StoredFile.isDueForPreview`). Lo deja con el intento empezado (cuenta un intento y lo bloquea), en una sola
   * escritura que dos réplicas del backend no pueden ganar a la vez. Devuelve `null` si no hay ninguno.
   */
  abstract claimNextPendingPreview(now: Date): Promise<StoredFile | null>;

  /**
   * Guarda el resultado de un intento: estado, derivados, error, intentos, bloqueo y espera. Solo si el archivo sigue
   * sin resolver; devuelve `false` si ya lo había resuelto otro.
   */
  abstract saveProcessing(file: StoredFile): Promise<boolean>;
}
