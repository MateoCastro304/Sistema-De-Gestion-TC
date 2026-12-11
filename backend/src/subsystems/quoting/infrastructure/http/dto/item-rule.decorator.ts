import { registerDecorator, ValidationOptions } from 'class-validator';

/**
 * Valida un campo con una regla del dominio (`ItemRules`): la regla lanza si el valor no sirve, y su mensaje es el que
 * se informa. Así el DTO rechaza el cuerpo mal formado con el texto del contrato sin repetir la regla.
 */
export function SatisfiesRule(rule: (value: unknown) => unknown, options?: ValidationOptions): PropertyDecorator {
  const messageOf = (value: unknown): string | null => {
    try {
      rule(value);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : 'Valor inválido';
    }
  };
  return (target, propertyName) => {
    registerDecorator({
      name: 'satisfiesRule',
      target: target.constructor,
      propertyName: propertyName as string,
      options,
      validator: {
        validate: (value: unknown) => messageOf(value) === null,
        defaultMessage: (args) => messageOf(args?.value) ?? 'Valor inválido',
      },
    });
  };
}
