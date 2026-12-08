import { PasswordPolicyViolation } from '../errors/password-policy-violation.error';

const MIN_LENGTH = 8;
const MAX_LENGTH = 72;

/**
 * Contraseña nueva de `POST /auth/change-password` (RNF08): de 8 a 72
 * caracteres y al menos un número. El texto se toma tal cual: no se recorta ni
 * se le quitan espacios, que cuentan como cualquier otro carácter.
 *
 * Es distinta de `Password`, que es la del alta de usuarios y no exige el número (D-56).
 */
export class NewPassword {
  private constructor(private readonly value: string) {}

  static create(value: string): NewPassword {
    if (value.length > MAX_LENGTH) {
      throw new PasswordPolicyViolation(`La contraseña admite como máximo ${MAX_LENGTH} caracteres`);
    }

    const missing: string[] = [];
    if (value.length < MIN_LENGTH) missing.push(`mínimo ${MIN_LENGTH} caracteres`);
    if (!/\d/.test(value)) missing.push('al menos un número');

    if (missing.length > 0) {
      throw new PasswordPolicyViolation(
        `La contraseña no cumple con los requisitos establecidos. Falta: ${missing.join(' y ')}.`,
      );
    }
    return new NewPassword(value);
  }

  getValue(): string {
    return this.value;
  }
}
