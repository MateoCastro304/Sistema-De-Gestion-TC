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
}
