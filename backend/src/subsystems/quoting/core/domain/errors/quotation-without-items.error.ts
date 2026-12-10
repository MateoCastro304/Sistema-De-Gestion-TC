import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/**
 * La cotización no tiene ítems: sin ellos no se cargan las condiciones comerciales (CU-14.3) ni se emite (CU-14, A13).
 * Es el mismo `code` del contrato con un mensaje para cada caso.
 */
export class QuotationWithoutItems extends DomainError {
  readonly code = 'QUOTATION_WITHOUT_ITEMS';

  constructor(message = 'Las condiciones comerciales se cargan cuando la cotización tiene al menos un ítem.') {
    super(message);
  }

  /** Al emitir la cotización. */
  static whenIssuing(): QuotationWithoutItems {
    return new QuotationWithoutItems('La cotización no tiene ítems. Agregá al menos uno para poder emitirla.');
  }
}
