import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

/**
 * `factoryId` y `managerId` identifican juntos al encargado cliente: el contrato
 * los declara enteros; también se acepta el entero como texto (D-79), que es como
 * viajan en las respuestas. Cualquiera de los dos que falte o esté mal se señala
 * en `managerId`, que es el campo del formulario.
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
    const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
    return typeof id === 'number' && Number.isInteger(id) && id >= 0 && id <= RequesterIdsConstraint.MAX_ID;
  }
}
