import { FactoryValidationError } from '../errors/factory-validation.error';

/** Código de la fábrica (RN01): exactamente 3 letras o números, siempre en mayúsculas. */
export class FactoryCode {
  private static readonly FORMAT = /^[A-Za-z0-9]{3}$/;

  private constructor(private readonly value: string) {}

  static create(raw: string | null | undefined): FactoryCode {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      throw new FactoryValidationError('code', 'El código es obligatorio');
    }
    if (!FactoryCode.FORMAT.test(trimmed)) {
      throw new FactoryValidationError(
        'code',
        'Formato inválido: el código tiene exactamente 3 caracteres, letras, números o ambos (por ejemplo, OXY, 123 o A1B)',
      );
    }
    return new FactoryCode(trimmed.toUpperCase());
  }

  getValue(): string {
    return this.value;
  }

  equals(other: FactoryCode): boolean {
    return this.value === other.value;
  }
}
