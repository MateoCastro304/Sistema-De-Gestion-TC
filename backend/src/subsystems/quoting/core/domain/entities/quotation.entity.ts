import { Money } from '../value-objects/money.vo';
import { QuoteItem, ItemChanges, ItemPricing, NewItemProps } from './quote-item.entity';
import { ItemCatalog } from '../ports/catalog-directory.port';
import { QuotationNotDraft } from '../errors/quotation-not-draft.error';
import { QuoteItemNotFound } from '../errors/quote-item-not-found.error';
import { QuotingValidationError } from '../errors/quoting-validation.error';
import { QuotationWithoutItems } from '../errors/quotation-without-items.error';
import { PaymentTermsRequired } from '../errors/payment-terms-required.error';
import { BusinessDays } from '../value-objects/business-days.vo';
import {
  CommercialConditions,
  FOREIGN_ITEM_MESSAGE,
  ItemDiscountEntry,
} from '../value-objects/commercial-conditions.vo';
import { GeneralData, GeneralDataInput } from '../value-objects/quotation-general-data.vo';
import { StatusChange } from '../value-objects/status-change.vo';

export type QuotationStatus = 'DRAFT' | 'QUOTED' | 'EXPIRED' | 'AWARDED' | 'PARTIALLY_AWARDED';
export type QuotationCurrency = 'ARS' | 'USD';

export type QuotationTotals = {
  subtotal: number;
  generalDiscountAmount: number;
  itemDiscountsAmount: number;
  discountTotal: number;
  finalPrice: number;
  downPaymentAmount: number | null;
};

/** Los datos de la cotización que no son sus ítems ni sus condiciones comerciales: número, responsable, datos generales y fechas. */
export type QuotationDetails = {
  sequence: number;
  responsibleUserId: number;
  general: GeneralData;
  /** `YYYY-MM-DD`. Solo con valor desde que se emite. */
  quotedAt: string | null;
  /** `YYYY-MM-DD`. Solo con valor desde que se emite. */
  expiresAt: string | null;
};

/** Una cotización nueva, todavía sin guardar: el repositorio le da el id. Siempre nace en borrador, sin ítems. */
export type NewQuotation = {
  quoteRequestId: number;
  factoryId: number;
  sequence: number;
  responsibleUserId: number;
  currency: QuotationCurrency;
  general: GeneralData;
};

const CURRENCIES: QuotationCurrency[] = ['ARS', 'USD'];

/**
 * Cotización de una solicitud (CU-14, CU-14.1). Solo un borrador admite modificar sus datos generales, cargar,
 * modificar o eliminar ítems y eliminarse. Los importes se calculan siempre desde los ítems: el descuento general
 * de la cotización alcanza a todos (RN26).
 */
export class Quotation {
  private constructor(
    private readonly _id: number,
    private readonly _quoteRequestId: number,
    private readonly _factoryId: number,
    private _status: QuotationStatus,
    private readonly _currency: QuotationCurrency,
    private _generalDiscountPercentage: number | null,
    private _downPaymentPercentage: number | null,
    private _items: QuoteItem[],
    private readonly _sequence: number,
    private readonly _responsibleUserId: number,
    private _general: GeneralData,
    private _quotedAt: string | null,
    private _expiresAt: string | null,
    private _paymentTerms: string | null,
    private _generalDiscountReason: string | null,
  ) {}

  /** La moneda de la cotización: ARS o USD. Sin valor o con otro, informa el campo `currency`. */
  static assertCurrency(value: unknown): QuotationCurrency {
    if (value === undefined || value === null || value === '') {
      throw new QuotingValidationError('currency', 'Elegí la moneda de la cotización');
    }
    if (!CURRENCIES.includes(value as QuotationCurrency)) {
      throw new QuotingValidationError('currency', 'La moneda tiene que ser ARS o USD');
    }
    return value as QuotationCurrency;
  }

  /**
   * Los datos de una cotización nueva (CU-14). Valida la moneda y los datos generales; el repositorio la guarda
   * y le da el id.
   */
  static draft(props: {
    quoteRequestId: number;
    factoryId: number;
    sequence: number;
    responsibleUserId: number;
    currency: QuotationCurrency;
    exchangeRate: number;
    validityDays: number;
    notes: string | null;
  }): NewQuotation {
    Quotation.assertCurrency(props.currency);
    return {
      quoteRequestId: props.quoteRequestId,
      factoryId: props.factoryId,
      sequence: props.sequence,
      responsibleUserId: props.responsibleUserId,
      currency: props.currency,
      general: GeneralData.of({
        exchangeRate: props.exchangeRate,
        validityDays: props.validityDays,
        notes: props.notes,
      }),
    };
  }

  static reconstruct(props: {
    id: number;
    quoteRequestId: number;
    factoryId: number;
    status: QuotationStatus;
    currency: QuotationCurrency;
    generalDiscountPercentage: number | null;
    downPaymentPercentage: number | null;
    items: QuoteItem[];
    details: QuotationDetails;
    paymentTerms?: string | null;
    generalDiscountReason?: string | null;
  }): Quotation {
    return new Quotation(
      props.id,
      props.quoteRequestId,
      props.factoryId,
      props.status,
      props.currency,
      props.generalDiscountPercentage,
      props.downPaymentPercentage,
      [...props.items],
      props.details.sequence,
      props.details.responsibleUserId,
      props.details.general,
      props.details.quotedAt,
      props.details.expiresAt,
      props.paymentTerms ?? null,
      props.generalDiscountReason ?? null,
    );
  }

  isDraft(): boolean {
    return this._status === 'DRAFT';
  }

  assertDraft(): void {
    if (!this.isDraft()) {
      throw new QuotationNotDraft();
    }
  }

  /**
   * Modifica los datos generales (CU-14, A4). Primero revisa el estado y después los datos; si algo no cumple, la
   * cotización queda como estaba. No recalcula costos ni precios: el dólar es informativo (RN28).
   */
  modifyGeneralData(changes: Partial<GeneralDataInput>): void {
    this.assertDraft();
    if (changes.exchangeRate === undefined && changes.validityDays === undefined && changes.notes === undefined) {
      throw new QuotingValidationError(
        'body',
        'Enviá al menos un dato para modificar: el valor del dólar, el plazo de validez o las notas',
      );
    }
    this._general = this._general.with(changes);
  }

  /**
   * Emite la cotización (CU-14, C4): registra la fecha de cotización y fija el vencimiento en días hábiles desde
   * ella (RN29). Antes revisa el estado, los ítems y la condición de pago, en ese orden. `today` es `YYYY-MM-DD`.
   */
  issue(today: string): void {
    this.assertDraft();
    if (this._items.length === 0) {
      throw QuotationWithoutItems.whenIssuing();
    }
    if (this._paymentTerms === null || this._paymentTerms.trim() === '') {
      throw new PaymentTermsRequired();
    }
    this._status = 'QUOTED';
    this._quotedAt = today;
    this._expiresAt = BusinessDays.add(today, this._general.validityDays);
  }

  /**
   * Vence la oferta (CU-22, RN29, C7): una cotizada cuyo vencimiento es **anterior** a `today` pasa a vencida. El
   * día del vencimiento todavía es válida (C6). Devuelve el cambio para el historial, hecho por el sistema en `at`, o
   * `null` si no corresponde (otro estado, o todavía vigente) y la deja como estaba. `today` es `YYYY-MM-DD` en la
   * zona del negocio.
   */
  expire(today: string, at: Date): StatusChange<QuotationStatus> | null {
    if (this._status !== 'QUOTED' || this._expiresAt === null || this._expiresAt >= today) {
      return null;
    }
    this._status = 'EXPIRED';
    return StatusChange.bySystem<QuotationStatus>('QUOTED', 'EXPIRED', at);
  }

  /** Solo un borrador se elimina (RN31). */
  assertDeletable(): void {
    this.assertDraft();
  }

  /** Crea el ítem y lo deja al final de la cotización (CU-14.1). Solo un borrador admite ítems nuevos. */
  registerItem(props: NewItemProps, catalog: ItemCatalog): QuoteItem {
    this.assertDraft();
    const item = QuoteItem.create(props, catalog);
    this._items.push(item);
    return item;
  }

  /** Modifica un ítem. Si no existe en la cotización, se informa antes de revisar el estado. */
  modifyItem(itemId: number, changes: ItemChanges, catalog: ItemCatalog): QuoteItem {
    const item = this.getItem(itemId);
    this.assertDraft();
    item.modify(changes, catalog);
    return item;
  }

  /** Quita un ítem y devuelve el quitado. Los demás se renumeran por orden (RN47). */
  removeItem(itemId: number): QuoteItem {
    const item = this.getItem(itemId);
    this.assertDraft();
    this._items = this._items.filter((candidate) => candidate !== item);
    return item;
  }

  /**
   * Registra o reemplaza las condiciones comerciales (CU-14.3): lo que no llega queda quitado. Primero se revisan
   * los ítems de los descuentos, después que sea un borrador y que tenga ítems.
   */
  applyCommercialConditions(conditions: CommercialConditions): void {
    const discounts = conditions.getItemDiscounts();
    this.assertDiscountedItems(discounts);
    this.assertDraft();
    if (this._items.length === 0) {
      throw new QuotationWithoutItems();
    }

    this._paymentTerms = conditions.getPaymentTerms();
    this._generalDiscountPercentage = conditions.getGeneralDiscount()?.percentage ?? null;
    this._generalDiscountReason = conditions.getGeneralDiscount()?.reason ?? null;
    this._downPaymentPercentage = conditions.getDownPaymentPercentage();
    for (const item of this._items) {
      const discount = discounts.find((candidate) => candidate.itemId === item.getId());
      item.applyDiscount(discount ? { percentage: discount.percentage, reason: discount.reason } : null);
    }
  }

  getItem(itemId: number): QuoteItem {
    const item = this._items.find((candidate) => candidate.getId() === itemId);
    if (!item) {
      throw new QuoteItemNotFound(itemId);
    }
    return item;
  }

  /** Costos y precios del ítem con el descuento general de la cotización. */
  pricingOf(item: QuoteItem): ItemPricing {
    return item.price(this._generalDiscountPercentage);
  }

  /** Posición del ítem en la cotización: 1, 2, … */
  positionOf(item: QuoteItem): number {
    return this._items.indexOf(item) + 1;
  }

  totals(): QuotationTotals {
    const sum = (pick: (pricing: ItemPricing) => number) =>
      this._items.reduce((total, item) => total.plus(Money.of(pick(this.pricingOf(item)))), Money.zero());

    const subtotal = sum((pricing) => pricing.grossTotalPrice);
    const finalPrice = sum((pricing) => pricing.totalPrice);
    return {
      subtotal: subtotal.toNumber(),
      generalDiscountAmount: sum((pricing) => pricing.generalDiscountAmount).toNumber(),
      itemDiscountsAmount: sum((pricing) => pricing.itemDiscountAmount).toNumber(),
      discountTotal: subtotal.minus(finalPrice).toNumber(),
      finalPrice: finalPrice.toNumber(),
      downPaymentAmount:
        this._downPaymentPercentage === null ? null : finalPrice.percentage(this._downPaymentPercentage).toNumber(),
    };
  }

  getId(): number {
    return this._id;
  }
  getQuoteRequestId(): number {
    return this._quoteRequestId;
  }
  getFactoryId(): number {
    return this._factoryId;
  }
  getStatus(): QuotationStatus {
    return this._status;
  }
  getCurrency(): QuotationCurrency {
    return this._currency;
  }
  getGeneralDiscountPercentage(): number | null {
    return this._generalDiscountPercentage;
  }
  getDownPaymentPercentage(): number | null {
    return this._downPaymentPercentage;
  }
  getSequence(): number {
    return this._sequence;
  }
  getResponsibleUserId(): number {
    return this._responsibleUserId;
  }
  getExchangeRate(): number {
    return this._general.exchangeRate;
  }
  getValidityDays(): number {
    return this._general.validityDays;
  }
  getNotes(): string | null {
    return this._general.notes;
  }
  getQuotedAt(): string | null {
    return this._quotedAt;
  }
  getExpiresAt(): string | null {
    return this._expiresAt;
  }
  getPaymentTerms(): string | null {
    return this._paymentTerms;
  }
  getGeneralDiscountReason(): string | null {
    return this._generalDiscountReason;
  }
  getItems(): QuoteItem[] {
    return [...this._items];
  }

  /** Cada descuento es de un ítem de esta cotización y no se repite. Un ítem ajeno se informa antes. */
  private assertDiscountedItems(discounts: ItemDiscountEntry[]): void {
    const own = new Set(this._items.map((item) => item.getId()));
    const foreign = discounts.findIndex((discount) => !own.has(discount.itemId));
    if (foreign !== -1) {
      throw new QuotingValidationError(`itemDiscounts[${foreign}].itemId`, FOREIGN_ITEM_MESSAGE);
    }
    const repeated = discounts.findIndex(
      (discount, index) => discounts.findIndex((other) => other.itemId === discount.itemId) !== index,
    );
    if (repeated !== -1) {
      throw new QuotingValidationError(`itemDiscounts[${repeated}].itemId`, 'Cada ítem admite un solo descuento.');
    }
  }
}
