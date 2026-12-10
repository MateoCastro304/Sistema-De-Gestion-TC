import type { ValidationArguments } from 'class-validator';

/**
 * Mensaje de un campo obligatorio: uno si no vino y el genérico si vino con otra
 * forma. Todos los decoradores de un campo usan el mismo, así el texto no
 * depende de cuál falle primero.
 */
export class RequiredFieldMessage {
  static of(whenMissing: string): (args: ValidationArguments) => string {
    return (args) => {
      const value = args.value as unknown;
      const missing = value === undefined || value === null || value === '';
      return missing ? whenMissing : 'Valor inválido';
    };
  }
}
