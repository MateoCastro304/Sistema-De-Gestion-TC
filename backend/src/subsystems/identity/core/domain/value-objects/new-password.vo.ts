import { PasswordPolicyViolation } from '../errors/password-policy-violation.error';

const MIN_LENGTH = 8;
const MAX_BYTES = 72;

/**
 * Contraseña nueva de `POST /auth/change-password` (RNF08): al menos 8
 * caracteres, un número y como máximo 72 bytes. El tope se mide en bytes y no en
 * caracteres porque bcrypt ignora en silencio lo que pasa del byte 72: con
 * acentos o emojis, 72 caracteres lo superarían sin que se note. El texto se
 * toma tal cual: no se recorta ni se le quitan espacios, que cuentan como
 * cualquier otro carácter.
 *
 * Es distinta de `Password`, que es la del alta de usuarios y no exige el número (D-56).
 */
export class NewPassword {
  private constructor(private readonly value: string) {}

  static create(value: string): NewPassword {
    if (new TextEncoder().encode(value).length > MAX_BYTES) {
      // El texto es el del contrato, que habla de caracteres: para texto común es lo mismo que los bytes.
      throw new PasswordPolicyViolation('La contraseña admite como máximo 72 caracteres');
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
