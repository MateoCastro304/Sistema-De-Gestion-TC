import { DomainValidationError } from '../../../../../shared/domain/errors/domain-validation.error';
import type { ErrorDetail } from '../../../../../shared/domain/errors/error-detail';

/** Un dato de la cotización o del ítem no cumple su restricción. Lleva la ruta del campo para `details`. */
export class QuotingValidationError extends DomainValidationError {
  readonly code = 'VALIDATION_ERROR';
  /** Todos los campos que no cumplen. Casi siempre es uno solo: el de `field`. */
  readonly details: readonly ErrorDetail[];

  constructor(
    readonly field: string,
    message: string,
    details?: readonly ErrorDetail[],
  ) {
    super(message);
    this.details = details ?? [{ field, message }];
  }

  /** El mismo error, informado dentro de `path` (por ejemplo, de un componente). */
  within(path: string): QuotingValidationError {
    return new QuotingValidationError(
      `${path}.${this.field}`,
      this.message,
      this.details.map((detail) => ({ field: `${path}.${detail.field}`, message: detail.message })),
    );
  }
}
