import type { ErrorDetail } from '../../../../../shared/domain/errors/error-detail';
import { ValidationError } from '../../../../../shared/domain/errors/validation.error';

/** Archivo que no cumple las reglas de su grupo: formato, tamaño, nombre o cantidad. */
export class InvalidDocument extends ValidationError {
  readonly code = 'VALIDATION_ERROR';

  constructor(details: readonly ErrorDetail[]) {
    super('Los datos enviados no son válidos.', details);
  }
}
