import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** La solicitud no existe. Las cotizaciones siempre tienen una por clave foránea, así que no debería darse. */
export class QuoteRequestNotFound extends DomainError {
  readonly code = 'QUOTATION_REQUEST_NOT_FOUND';

  constructor(readonly requestId: number) {
    super(`La solicitud ${requestId} no existe`);
  }
}
