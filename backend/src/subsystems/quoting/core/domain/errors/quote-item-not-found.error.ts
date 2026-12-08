import { DomainError } from '../../../../../shared/domain/errors/domain.error';

export class QuoteItemNotFound extends DomainError {
  readonly code = 'QUOTATION_ITEM_NOT_FOUND';

  constructor(readonly itemId: number) {
    super(`El ítem ${itemId} no existe en la cotización`);
  }
}
