import { ConflictError } from '../../../../../shared/domain/errors/conflict.error';

/** La solicitud está concluida o desestimada (RN45). */
export class QuoteRequestClosed extends ConflictError {
  readonly code = 'QUOTATION_REQUEST_CLOSED';

  constructor() {
    super('La solicitud está cerrada: no admite documentación nueva.');
  }
}
