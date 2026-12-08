import { StoredFile } from '../entities/stored-file.entity';

export abstract class FileRepository {
  /** Los archivos que existen entre los ids pedidos. Los inexistentes no figuran. */
  abstract findByIds(ids: string[]): Promise<StoredFile[]>;
  /** Guarda la pieza asociada de cada archivo. */
  abstract saveAll(files: StoredFile[]): Promise<void>;
}
