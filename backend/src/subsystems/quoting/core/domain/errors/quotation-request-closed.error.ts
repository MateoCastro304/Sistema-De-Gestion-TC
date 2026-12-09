import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** La solicitud está concluida o desestimada: ya no admite cotizaciones nuevas (RN05). */
export class QuotationRequestClosed extends DomainError {
  readonly code = 'QUOTATION_REQUEST_CLOSED';

  constructor() {
    super('La solicitud está cerrada: no admite nuevas cotizaciones.');
  }
}
