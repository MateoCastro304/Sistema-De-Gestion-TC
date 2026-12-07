import { NotFoundError } from '../../../../../shared/domain/errors/not-found.error';

/** El archivo no existe o no pertenece a la entidad indicada. */
export class FileNotFound extends NotFoundError {
  readonly code = 'FILE_NOT_FOUND';

  constructor() {
    super('No existe un archivo con ese identificador.');
  }
}
