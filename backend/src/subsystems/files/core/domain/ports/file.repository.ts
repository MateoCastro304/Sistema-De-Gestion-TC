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
}
