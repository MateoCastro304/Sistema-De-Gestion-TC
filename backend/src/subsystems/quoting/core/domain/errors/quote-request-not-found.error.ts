import { NotFoundError } from '../../../../../shared/domain/errors/not-found.error';

/** La solicitud de cotización no existe. `requestId` dice cuál, cuando se conoce. */
export class QuoteRequestNotFound extends NotFoundError {
  readonly code = 'QUOTATION_REQUEST_NOT_FOUND';

  constructor(readonly requestId?: number) {
    super('No existe una solicitud de cotización con ese identificador.');
  }
}
