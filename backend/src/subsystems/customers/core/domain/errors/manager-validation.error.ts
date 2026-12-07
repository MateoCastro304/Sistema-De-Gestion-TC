import { DomainValidationError } from '../../../../../shared/domain/errors/domain-validation.error';

/** Un dato del encargado no cumple su restricción. Lleva el campo al que se refiere, para `details`. */
export class ManagerValidationError extends DomainValidationError {
  readonly code = 'VALIDATION_ERROR';

  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
  }
}
