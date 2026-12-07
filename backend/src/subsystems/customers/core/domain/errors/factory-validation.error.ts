import { DomainValidationError } from '../../../../../shared/domain/errors/domain-validation.error';

/**
 * Un dato de la fábrica (o de la baja) no cumple su restricción. Lleva el campo
 * al que se refiere, para que la respuesta lo informe en `details`.
 */
export class FactoryValidationError extends DomainValidationError {
  readonly code = 'VALIDATION_ERROR';

  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
  }
}
