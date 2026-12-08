import { DomainError } from '../../../../../shared/domain/errors/domain.error';

export class QuotationNotFound extends DomainError {
  readonly code = 'QUOTATION_NOT_FOUND';

  constructor(readonly quotationId: number) {
    super(`La cotización ${quotationId} no existe`);
  }
}
