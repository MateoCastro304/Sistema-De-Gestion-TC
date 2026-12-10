import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** No se emite una cotización sin la condición de pago de sus condiciones comerciales (CU-14, A13). */
export class PaymentTermsRequired extends DomainError {
  readonly code = 'PAYMENT_TERMS_REQUIRED';

  constructor() {
    super('Registrá la condición de pago en las condiciones comerciales antes de emitir la cotización.');
  }
}
