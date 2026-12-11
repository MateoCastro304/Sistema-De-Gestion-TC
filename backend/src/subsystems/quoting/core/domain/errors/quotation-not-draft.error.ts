import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** Los ítems solo se cargan, modifican y eliminan en una cotización en borrador (CU-14.1, máquina de estados). */
export class QuotationNotDraft extends DomainError {
  readonly code = 'QUOTATION_NOT_DRAFT';

  constructor() {
    super('La cotización ya fue emitida: solo se modifica un borrador.');
  }
}
