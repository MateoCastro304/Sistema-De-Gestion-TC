import { DomainValidationError } from './domain-validation.error';
import type { ErrorDetail } from './error-detail';

/**
 * Familia de errores de contenido inválido (400 en la API). Extiende
 * `DomainValidationError` para que lo que ya distingue ese tipo la reconozca.
 *
 * `code` es el del catálogo del contrato y `message`, el texto en español que
 * se muestra al usuario.
 */
export abstract class ValidationError extends DomainValidationError {
  abstract readonly code: string;

  constructor(
    message: string,
    readonly details?: readonly ErrorDetail[],
  ) {
    super(message);
  }
}
