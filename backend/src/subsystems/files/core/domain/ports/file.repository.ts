import type { FileDocumentType, FileOwner, StoredFile } from '../entities/stored-file.entity';

export abstract class FileRepository {
  /** El id del próximo archivo: forma parte de su clave en el almacenamiento. */
  abstract nextId(): string;

  abstract findById(id: string): Promise<StoredFile | null>;

  abstract findByOwnerAndType(owner: FileOwner, documentType: FileDocumentType): Promise<StoredFile[]>;

  /** Los confirmados de esas entidades, en el orden en que se registraron. */
  abstract findConfirmed(entityType: FileOwner['entityType'], entityIds: number[]): Promise<StoredFile[]>;

  abstract add(file: StoredFile): Promise<void>;

  /**
   * Guarda el archivo solo si su entidad no tiene otro del mismo grupo. Devuelve
   * `false` si lo tiene, aun ante dos pedidos simultáneos.
   */
  abstract addIfSlotFree(file: StoredFile): Promise<boolean>;

  /** Marca la confirmación. Devuelve `false` si el registro ya no existe. */
  abstract saveConfirmation(file: StoredFile): Promise<boolean>;

  /** Borrado físico, solo de un registro sin confirmar. */
  abstract deleteUnconfirmed(id: string): Promise<void>;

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
