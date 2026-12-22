import { NotFoundError } from '../../../../../shared/domain/errors/not-found.error';

/** El archivo no tiene PDF imprimible: el cliente imprime la vista que muestra. */
export class PrintableNotAvailable extends NotFoundError {
  readonly code = 'PRINTABLE_NOT_AVAILABLE';

  constructor() {
    super('El archivo no tiene PDF imprimible.');
  }
}
