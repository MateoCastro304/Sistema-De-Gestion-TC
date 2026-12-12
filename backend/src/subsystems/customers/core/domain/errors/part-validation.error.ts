import { DomainValidationError } from '../../../../../shared/domain/errors/domain-validation.error';

/** Un dato de la pieza no cumple su restricción. Lleva la ruta del campo (`part.name`) para `details`. */
export class PartValidationError extends DomainValidationError {
  readonly code = 'VALIDATION_ERROR';

  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
  }
}
