import { QuotingValidationError } from '../errors/quoting-validation.error';

const MAX_TEXT_LENGTH = 200;
const PERCENTAGE_MESSAGE = 'El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)';

export const FOREIGN_ITEM_MESSAGE = 'El ítem no es de esta cotización.';

export type Discount = { percentage: number; reason: string };
export type ItemDiscountEntry = Discount & { itemId: number };

/** Lo que llega para registrar las condiciones. Sin descuento o sin seña: `null` o sin el campo. */
export type CommercialConditionsInput = {
  paymentTerms?: string | null;
  generalDiscount?: Partial<Discount> | null;
  itemDiscounts?: Partial<ItemDiscountEntry>[] | null;
  downPaymentPercentage?: number | null;
};

/**
 * Las condiciones comerciales de una cotización (CU-14.3, RN02, RN26, RN27): condición de pago, descuento general,
 * descuentos por ítem y seña. Recorta los textos y valida cada dato; que los ítems sean de la cotización lo revisa
 * `Quotation`. Las reglas estáticas las usa también el DTO HTTP, así hay una sola fuente de cada una.
 */
export class CommercialConditions {
  private constructor(
    private readonly _paymentTerms: string,
    private readonly _generalDiscount: Discount | null,
    private readonly _itemDiscounts: ItemDiscountEntry[],
    private readonly _downPaymentPercentage: number | null,
  ) {}

  static create(input: CommercialConditionsInput): CommercialConditions {
    const paymentTerms = CommercialConditions.paymentTerms(input.paymentTerms);
    const generalDiscount = input.generalDiscount
      ? CommercialConditions.discount('generalDiscount', input.generalDiscount)
      : null;
    const itemDiscounts = (input.itemDiscounts ?? []).map((entry, i) => ({
      itemId: CommercialConditions.itemId(`itemDiscounts[${i}].itemId`, entry.itemId),
      ...CommercialConditions.discount(`itemDiscounts[${i}]`, entry),
    }));
    const downPaymentPercentage =
      input.downPaymentPercentage === undefined || input.downPaymentPercentage === null
        ? null
        : CommercialConditions.percentage('downPaymentPercentage', input.downPaymentPercentage);

    return new CommercialConditions(paymentTerms, generalDiscount, itemDiscounts, downPaymentPercentage);
  }

  static paymentTerms(value: unknown): string {
    return CommercialConditions.text(
      'paymentTerms',
      value,
      'La condición de pago es obligatoria',
      `La condición de pago admite hasta ${MAX_TEXT_LENGTH} caracteres`,
    );
  }

  static reason(field: string, value: unknown): string {
    return CommercialConditions.text(
      field,
      value,
      'El motivo del descuento es obligatorio',
      `El motivo del descuento admite hasta ${MAX_TEXT_LENGTH} caracteres`,
    );
  }

  /** Mayor a 0 y menor a 100, con hasta dos decimales. */
  static percentage(field: string, value: unknown): number {
    if (value === undefined || value === null) {
      throw new QuotingValidationError(field, 'Ingresá el porcentaje del descuento');
    }
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value >= 100) {
      throw new QuotingValidationError(field, PERCENTAGE_MESSAGE);
    }
    const cents = value * 100;
    if (Math.abs(cents - Math.round(cents)) > 1e-6) {
      throw new QuotingValidationError(field, PERCENTAGE_MESSAGE);
    }
    return value;
  }

  static itemId(field: string, value: unknown): number {
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      throw new QuotingValidationError(field, FOREIGN_ITEM_MESSAGE);
    }
    return value;
  }

  getPaymentTerms(): string {
    return this._paymentTerms;
  }
  getGeneralDiscount(): Discount | null {
    return this._generalDiscount;
  }
  getItemDiscounts(): ItemDiscountEntry[] {
    return [...this._itemDiscounts];
  }
  getDownPaymentPercentage(): number | null {
    return this._downPaymentPercentage;
  }

  equals(other: CommercialConditions): boolean {
    return JSON.stringify(this) === JSON.stringify(other);
  }

  private static discount(path: string, data: Partial<Discount>): Discount {
    return {
      percentage: CommercialConditions.percentage(`${path}.percentage`, data.percentage),
      reason: CommercialConditions.reason(`${path}.reason`, data.reason),
    };
  }

  private static text(field: string, value: unknown, missingMessage: string, tooLongMessage: string): string {
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text) {
      throw new QuotingValidationError(field, missingMessage);
    }
    if (text.length > MAX_TEXT_LENGTH) {
      throw new QuotingValidationError(field, tooLongMessage);
    }
    return text;
  }
}
