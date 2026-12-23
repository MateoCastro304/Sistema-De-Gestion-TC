import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** Solo una cotización en `QUOTED` admite una orden de compra: la orden es única (RN33, C8, C9). */
export class QuotationNotQuoted extends DomainError {
  readonly code = 'QUOTATION_NOT_QUOTED';

  constructor() {
    super('La cotización no está en Cotizado: no admite una orden de compra.');
  }
}
