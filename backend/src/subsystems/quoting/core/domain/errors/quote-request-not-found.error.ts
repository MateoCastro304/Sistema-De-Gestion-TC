import { NotFoundError } from '../../../../../shared/domain/errors/not-found.error';

export class QuoteRequestNotFound extends NotFoundError {
  readonly code = 'QUOTATION_REQUEST_NOT_FOUND';

  constructor() {
    super('No existe una solicitud de cotización con ese identificador.');
  }
}
