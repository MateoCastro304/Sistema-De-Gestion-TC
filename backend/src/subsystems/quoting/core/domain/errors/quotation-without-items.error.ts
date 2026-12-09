import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** No se emite una cotización sin ítems (CU-14, A13). */
export class QuotationWithoutItems extends DomainError {
  readonly code = 'QUOTATION_WITHOUT_ITEMS';

  constructor() {
    super('La cotización no tiene ítems. Agregá al menos uno para poder emitirla.');
  }
}
