import { QuotingValidationError } from '../errors/quoting-validation.error';

/** Los datos generales tal como llegan, antes de validarlos. */
export type GeneralDataInput = { exchangeRate: number; validityDays: number; notes: string | null };

const MAX_VALIDITY_DAYS = 365;
const MAX_NOTES_LENGTH = 1000;

/**
 * Las reglas de los datos generales y qué mensaje se informa en cada campo (contrato §3.12). Las usa el objeto de
 * valor para validar y el DTO HTTP para rechazar un cuerpo mal formado antes de tocar nada, así hay una sola fuente
 * de cada regla.
 */
export class GeneralDataRules {
  private static isMissing(value: unknown): boolean {
    return value === undefined || value === null || value === '';
  }

  /** Un número mayor a 0 con hasta dos decimales. */
  static exchangeRate(value: unknown): number {
    if (GeneralDataRules.isMissing(value)) {
      throw new QuotingValidationError('exchangeRate', 'Ingresá el valor del dólar');
    }
    const message = 'El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)';
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
      throw new QuotingValidationError('exchangeRate', message);
    }
    const cents = value * 100;
    if (Math.abs(cents - Math.round(cents)) > 1e-6) {
      throw new QuotingValidationError('exchangeRate', message);
    }
    return value;
  }

  /** Un número entero de días hábiles, de 1 a 365. */
  static validityDays(value: unknown): number {
    if (GeneralDataRules.isMissing(value)) {
      throw new QuotingValidationError('validityDays', 'Ingresá el plazo de validez');
    }
    if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
      throw new QuotingValidationError(
        'validityDays',
        'El plazo de validez tiene que ser un número entero de días hábiles mayor a 0',
      );
    }
    if (value > MAX_VALIDITY_DAYS) {
      throw new QuotingValidationError(
        'validityDays',
        `El plazo de validez no puede superar los ${MAX_VALIDITY_DAYS} días hábiles`,
      );
    }
    return value;
  }

  /** Un texto de hasta 1000 caracteres. Sin valor, no hay notas. */
  static notes(value: unknown): string | null {
    if (value === undefined || value === null) {
      return null;
    }
    if (typeof value !== 'string') {
      throw new QuotingValidationError('notes', 'Las notas tienen que ser un texto');
    }
    if (value.length > MAX_NOTES_LENGTH) {
      throw new QuotingValidationError('notes', `Las notas no pueden superar los ${MAX_NOTES_LENGTH} caracteres`);
    }
    return value;
  }
}

/**
 * Datos generales de una cotización que el EC puede cambiar mientras es borrador: el valor del dólar, el plazo de
 * validez en días hábiles y las notas (CU-14). La moneda no está acá: no se modifica.
 */
export class GeneralData {
  private constructor(
    readonly exchangeRate: number,
    readonly validityDays: number,
    readonly notes: string | null,
  ) {}

  /** Valida los datos que llegan. El primero que no cumple se informa con su campo. */
  static of(input: GeneralDataInput): GeneralData {
    return new GeneralData(
      GeneralDataRules.exchangeRate(input.exchangeRate),
      GeneralDataRules.validityDays(input.validityDays),
      GeneralDataRules.notes(input.notes),
    );
  }

  /** Rehidrata desde la base, sin revalidar lo que ya está guardado. */
  static reconstruct(input: GeneralDataInput): GeneralData {
    return new GeneralData(input.exchangeRate, input.validityDays, input.notes);
  }

  /** Los mismos datos con los cambios aplicados. Lo que no llega no cambia; `notes: null` borra las notas. */
  with(changes: Partial<GeneralDataInput>): GeneralData {
    return GeneralData.of({
      exchangeRate: changes.exchangeRate ?? this.exchangeRate,
      validityDays: changes.validityDays ?? this.validityDays,
      notes: changes.notes === undefined ? this.notes : changes.notes,
    });
  }
}
