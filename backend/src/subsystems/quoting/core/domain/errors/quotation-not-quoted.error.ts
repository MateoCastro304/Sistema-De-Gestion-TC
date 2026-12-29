import { ConflictError } from '../../../../../shared/domain/errors/conflict.error';

/** Solo una cotización en `QUOTED` admite una orden de compra: la orden es única (RN33, C8, C9). */
export class QuotationNotQuoted extends ConflictError {
  readonly code = 'QUOTATION_NOT_QUOTED';

  constructor() {
    super('La cotización no está en Cotizado: no admite una orden de compra.');
  }
}
