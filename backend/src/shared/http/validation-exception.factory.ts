import { BadRequestException, ValidationError } from '@nestjs/common';

/**
 * Convierte los errores de class-validator en el 400 del contrato (§5.2):
 * `code: VALIDATION_ERROR` y un elemento de `details` por campo, con el campo
 * tomado de la propiedad y el mensaje del primer decorador que falló. Los
 * objetos y listas anidados informan la ruta completa (`material.quantity`,
 * `ownProcesses[0].hourlyRate`).
 */
export class ValidationExceptionFactory {
  static create(errors: ValidationError[]): BadRequestException {
    return new BadRequestException({
      statusCode: 400,
      error: 'Bad Request',
      code: 'VALIDATION_ERROR',
      message: 'Los datos enviados no son válidos.',
      details: ValidationExceptionFactory.details(errors, ''),
    });
  }

  private static details(errors: ValidationError[], parent: string): { field: string; message: string }[] {
    return errors.flatMap((error) => {
      const field = ValidationExceptionFactory.path(parent, error.property);
      const message = Object.values(error.constraints ?? {})[0];
      // Si el propio objeto falla, no se detallan sus campos: el error ya dice qué está mal.
      if (message !== undefined) return [{ field, message }];
      if (error.children?.length) return ValidationExceptionFactory.details(error.children, field);
      return [{ field, message: 'Valor inválido' }];
    });
  }

  private static path(parent: string, property: string): string {
    if (parent === '') return property;
    return /^\d+$/.test(property) ? `${parent}[${property}]` : `${parent}.${property}`;
  }
}
