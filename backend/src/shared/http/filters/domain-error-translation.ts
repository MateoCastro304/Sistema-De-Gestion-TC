import { HttpStatus } from '@nestjs/common';
import { BusinessRuleError } from '../../domain/errors/business-rule.error';
import { ConflictError } from '../../domain/errors/conflict.error';
import type { ErrorDetail } from '../../domain/errors/error-detail';
import { NotFoundError } from '../../domain/errors/not-found.error';
import { ValidationError } from '../../domain/errors/validation.error';

/**
 * Cómo sale por HTTP un error de dominio de una de las familias compartidas.
 * Solo traduce las familias: un `DomainError` suelto devuelve `null` y se trata
 * como hasta ahora (lo traduce el filtro de su módulo o es un 500).
 */
export class DomainErrorTranslation {
  private constructor(
    readonly statusCode: number,
    readonly code: string,
    readonly message: string,
    readonly details?: readonly ErrorDetail[],
  ) {}

  static of(exception: unknown): DomainErrorTranslation | null {
    if (exception instanceof ValidationError) {
      return new DomainErrorTranslation(HttpStatus.BAD_REQUEST, exception.code, exception.message, exception.details);
    }
    if (exception instanceof NotFoundError) {
      return new DomainErrorTranslation(HttpStatus.NOT_FOUND, exception.code, exception.message);
    }
    if (exception instanceof ConflictError) {
      return new DomainErrorTranslation(HttpStatus.CONFLICT, exception.code, exception.message);
    }
    if (exception instanceof BusinessRuleError) {
      return new DomainErrorTranslation(HttpStatus.UNPROCESSABLE_ENTITY, exception.code, exception.message);
    }
    return null;
  }
}
