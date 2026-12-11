import type { ErrorDetail } from '../../../../../shared/domain/errors/error-detail';
import { ValidationError } from '../../../../../shared/domain/errors/validation.error';

/** Datos generales de la solicitud que no cumplen las reglas, uno por campo en `details`. */
export class InvalidQuoteRequestData extends ValidationError {
  readonly code = 'VALIDATION_ERROR';

  constructor(details: readonly ErrorDetail[]) {
    super('Los datos enviados no son válidos.', details);
  }
}
