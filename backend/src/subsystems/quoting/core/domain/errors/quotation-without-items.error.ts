import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** Las condiciones comerciales necesitan al menos un ítem (CU-14.3). */
export class QuotationWithoutItems extends DomainError {
  readonly code = 'QUOTATION_WITHOUT_ITEMS';

  constructor() {
    super('Las condiciones comerciales se cargan cuando la cotización tiene al menos un ítem.');
  }
}
