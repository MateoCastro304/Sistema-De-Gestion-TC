import { PasswordPolicyViolation } from '../errors/password-policy-violation.error';
import { NewPassword } from './new-password.vo';

describe('NewPassword', () => {
  const rejection = (value: string) => {
    try {
      NewPassword.create(value);
    } catch (error) {
      return error as PasswordPolicyViolation;
    }
    throw new Error(`"${value}" was accepted`);
  };

  it('accepts a password of 8 characters with a digit', () => {
    expect(NewPassword.create('Torno202').getValue()).toBe('Torno202');
  });

  it('accepts a password of exactly 72 characters', () => {
    const value = `${'a'.repeat(71)}1`;
    expect(NewPassword.create(value).getValue()).toBe(value);
  });

  it('measures the 72 limit in bytes: exactly 72 bytes of accented letters are accepted', () => {
    const value = `${'é'.repeat(35)}12`;

    expect(value.length).toBe(37);
    expect(new TextEncoder().encode(value).length).toBe(72);
    expect(NewPassword.create(value).getValue()).toBe(value);
  });

  it('rejects a password over 72 bytes even when it has fewer than 72 characters', () => {
    const value = `${'é'.repeat(36)}1`;

    expect(value.length).toBe(37);
    expect(rejection(value).message).toBe('La contraseña admite como máximo 72 caracteres');
  });

  it('keeps the text as given, with its spaces', () => {
    expect(NewPassword.create(' Torno 2026 ').getValue()).toBe(' Torno 2026 ');
  });

  it('reports only the length when the digit is there', () => {
    const error = rejection('Torno1');

    expect(error).toBeInstanceOf(PasswordPolicyViolation);
    expect(error.field).toBe('newPassword');
    expect(error.message).toBe('La contraseña no cumple con los requisitos establecidos. Falta: mínimo 8 caracteres.');
  });

  it('reports only the digit when the length is enough', () => {
    expect(rejection('Torneria').message).toBe(
      'La contraseña no cumple con los requisitos establecidos. Falta: al menos un número.',
    );
  });

  it('reports both requirements when neither is met', () => {
    expect(rejection('Torno').message).toBe(
      'La contraseña no cumple con los requisitos establecidos. Falta: mínimo 8 caracteres y al menos un número.',
    );
  });

  it('rejects a password of 73 characters', () => {
    expect(rejection(`${'a'.repeat(72)}1`).message).toBe('La contraseña admite como máximo 72 caracteres');
  });

  it('does not treat spaces as empty: it says what is missing', () => {
    expect(rejection('        ').message).toBe(
      'La contraseña no cumple con los requisitos establecidos. Falta: al menos un número.',
    );
    expect(rejection('   ').message).toBe(
      'La contraseña no cumple con los requisitos establecidos. Falta: mínimo 8 caracteres y al menos un número.',
    );
  });
});
