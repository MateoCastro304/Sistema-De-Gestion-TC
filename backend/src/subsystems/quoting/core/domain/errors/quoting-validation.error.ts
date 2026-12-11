import { DomainValidationError } from '../../../../../shared/domain/errors/domain-validation.error';

/** Un dato de la cotización o del ítem no cumple su restricción. Lleva la ruta del campo para `details`. */
export class QuotingValidationError extends DomainValidationError {
  readonly code = 'VALIDATION_ERROR';

  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
  }
}
