import { NotFoundError } from '../../../../../shared/domain/errors/not-found.error';

/**
 * El archivo no existe, no pertenece a la entidad indicada o su subida todavía
 * no se confirmó. `fileId` identifica cuál, cuando el pedido nombra varios.
 */
export class FileNotFound extends NotFoundError {
  readonly code = 'FILE_NOT_FOUND';

  constructor(readonly fileId?: string) {
    super('No existe un archivo con ese identificador.');
  }
}
