import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

/**
 * `factoryId` y `managerId` identifican juntos al encargado cliente: son texto
 * (D-79) con un número que entra en la columna. Cualquiera de los dos que falte
 * o esté mal se señala en `managerId`, que es el campo del formulario.
 */
@ValidatorConstraint({ name: 'requesterIds' })
export class RequesterIdsConstraint implements ValidatorConstraintInterface {
  private static readonly MAX_ID = 2_147_483_647;

  validate(managerId: unknown, args: ValidationArguments): boolean {
    const { factoryId } = args.object as { factoryId?: unknown };
    return RequesterIdsConstraint.isId(factoryId) && RequesterIdsConstraint.isId(managerId);
  }

  defaultMessage(): string {
    return 'Elegí el encargado cliente solicitante';
  }

  private static isId(value: unknown): boolean {
    return typeof value === 'string' && /^\d+$/.test(value) && Number(value) <= RequesterIdsConstraint.MAX_ID;
  }
}
