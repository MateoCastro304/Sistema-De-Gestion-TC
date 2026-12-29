import { Money } from '../value-objects/money.vo';
import { QuoteItem, ItemChanges, ItemPricing, NewItemProps } from './quote-item.entity';
import { ItemCatalog } from '../ports/catalog-directory.port';
import { QuotationNotDraft } from '../errors/quotation-not-draft.error';
import { QuotationNotIssued } from '../errors/quotation-not-issued.error';
import { QuotationNotQuoted } from '../errors/quotation-not-quoted.error';
import { QuotationExpired } from '../errors/quotation-expired.error';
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
import { PurchaseOrder, PurchaseOrderInput } from '../value-objects/purchase-order.vo';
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
  /** Cuándo se creó, para el historial (RN49). */
  createdAt: Date;
};

const CURRENCIES: QuotationCurrency[] = ['ARS', 'USD'];

/** Mensaje de un ítem que no se puede adjudicar con esta cotización (contrato, §3.16). */
const NOT_AWARDABLE_ITEM_MESSAGE = 'El ítem no es de esta cotización';

/** Un ítem que se adjudica y el precio por unidad con el que se pactó. */
export type AwardSelection = { itemId: number; agreedUnitPrice: number };

export type AwardInput = {
  /** El código de la cotización (`COT-123-1`), para el mensaje si la oferta venció. */
  quotationCode: string;
  order: PurchaseOrderInput;
  items: AwardSelection[];
  /** La fecha del día, `YYYY-MM-DD`, en la zona del negocio. */
  today: string;
  at: Date;
  userId: number;
};

/** Un ítem adjudicado con lo que necesita su orden de trabajo. */
export type AwardedItem = {
  item: QuoteItem;
  agreedUnitPrice: number;
  agreedTotalPrice: number;
  /** Fecha de la orden de compra más el plazo del ítem, en días hábiles (RN38). `YYYY-MM-DD`. */
  agreedDeliveryDate: string;
  hasMaterial: boolean;
};

export type AwardOutcome = {
  order: PurchaseOrder;
  totalAmount: number;
  awards: AwardedItem[];
  change: StatusChange<QuotationStatus>;
};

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
    createdAt: Date;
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
      createdAt: props.createdAt,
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

  /** El informe se genera en cualquier estado salvo borrador (CU-20). */
  assertIssued(): void {
    if (this.isDraft()) {
      throw new QuotationNotIssued();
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
   * Devuelve el cambio para el historial, hecho por `userId` en `at`.
   */
  issue(today: string, at: Date, userId: number): StatusChange<QuotationStatus> {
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
    return StatusChange.byUser<QuotationStatus>('DRAFT', 'QUOTED', at, userId);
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

  /**
   * Registra la orden de compra que adjudica la cotización (CU-23, RN33, C8, C9). Primero revisa lo que llega: la
   * selección y los precios, y la orden. Recién después el estado: una cotización que no está en `QUOTED` no admite
   * una orden, y una cuya oferta ya venció por fecha tampoco, aunque el control diario no la haya marcado (RN29). Si
   * algo no cumple, la cotización queda como estaba. Los ítems que no se seleccionan quedan sin adjudicar para
   * siempre (RN33).
   */
  award(input: AwardInput): AwardOutcome {
    if (input.items.length === 0) {
      throw new QuotingValidationError('items', 'Tiene que adjudicarse al menos un ítem');
    }
    const selected = this.selectedItems(input.items);
    const order = PurchaseOrder.create(input.order, {
      quotedAt: this._quotedAt,
      today: input.today,
      priceAdjusted: selected.some(({ item, agreedUnitPrice }) => this.isAdjusted(item, agreedUnitPrice)),
    });
    this.assertAwardable(input.today, input.quotationCode);

    const awards = selected.map(({ item, agreedUnitPrice }): AwardedItem => {
      item.award(agreedUnitPrice);
      return {
        item,
        agreedUnitPrice,
        agreedTotalPrice: item.getAgreedTotalPrice() ?? 0,
        agreedDeliveryDate: BusinessDays.add(order.getDate(), item.getDeliveryDays() as number),
        hasMaterial: item.hasMaterial(),
      };
    });
    const nextStatus: QuotationStatus = awards.length === this._items.length ? 'AWARDED' : 'PARTIALLY_AWARDED';
    this._status = nextStatus;
    return {
      order,
      totalAmount: awards
        .reduce((total, award) => total.plus(Money.of(award.agreedTotalPrice)), Money.zero())
        .toNumber(),
      awards,
      change: StatusChange.byUser<QuotationStatus>('QUOTED', nextStatus, input.at, input.userId),
    };
  }

  /**
   * Solo una cotización en `QUOTED` admite una orden de compra y su documento, y solo mientras la oferta esté vigente:
   * una cuyo vencimiento ya pasó no se adjudica aunque el control diario no la haya marcado (RN29). `today` es
   * `YYYY-MM-DD` en la zona del negocio.
   */
  assertAwardable(today: string, quotationCode: string): void {
    if (this._status !== 'QUOTED') {
      throw new QuotationNotQuoted();
    }
    if (this._expiresAt !== null && this._expiresAt < today) {
      throw new QuotationExpired(quotationCode, this._expiresAt);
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

  /** Total pactado de la orden de compra: la suma de los totales pactados de los ítems adjudicados. */
  agreedTotalAmount(): number {
    return this._items
      .reduce((total, item) => total.plus(Money.of(item.getAgreedTotalPrice() ?? 0)), Money.zero())
      .toNumber();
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

  /**
   * Los ítems de la selección, con su precio. Cada uno es de primer nivel de esta cotización y no se repite; un ítem
   * ajeno o repetido se informa en su posición (la repetida es la segunda aparición), y después su precio.
   */
  private selectedItems(selection: AwardSelection[]): { item: QuoteItem; agreedUnitPrice: number }[] {
    const seen = new Set<number>();
    return selection.map(({ itemId, agreedUnitPrice }, index) => {
      const item = this._items.find((candidate) => candidate.getId() === itemId);
      if (!item || seen.has(itemId)) {
        throw new QuotingValidationError(`items[${index}].itemId`, NOT_AWARDABLE_ITEM_MESSAGE);
      }
      seen.add(itemId);
      if (!Quotation.isValidPrice(agreedUnitPrice)) {
        throw new QuotingValidationError(
          `items[${index}].agreedUnitPrice`,
          'Tiene que ser un número mayor a 0 (hasta dos decimales)',
        );
      }
      return { item, agreedUnitPrice };
    });
  }

  /** Un número mayor a 0 con hasta dos decimales. */
  private static isValidPrice(price: number): boolean {
    return Number.isFinite(price) && price > 0 && Math.abs(price * 100 - Math.round(price * 100)) < 1e-6;
  }

  /** El precio pactado difiere del precio por unidad cotizado, con el descuento incluido (escenarios 8 y 9). */
  private isAdjusted(item: QuoteItem, agreedUnitPrice: number): boolean {
    return Math.round(agreedUnitPrice * 100) !== Math.round(this.pricingOf(item).unitPrice * 100);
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
