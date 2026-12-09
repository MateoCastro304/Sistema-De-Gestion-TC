import { Money } from '../value-objects/money.vo';
import { QuoteItem, ItemChanges, ItemPricing, NewItemProps } from './quote-item.entity';
import { ItemCatalog } from '../ports/catalog-directory.port';
import { QuotationNotDraft } from '../errors/quotation-not-draft.error';
import { QuoteItemNotFound } from '../errors/quote-item-not-found.error';
import { QuotationWithoutItems } from '../errors/quotation-without-items.error';
import { QuotingValidationError } from '../errors/quoting-validation.error';
import {
  CommercialConditions,
  FOREIGN_ITEM_MESSAGE,
  ItemDiscountEntry,
} from '../value-objects/commercial-conditions.vo';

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

/**
 * Cotización de una solicitud, vista desde sus ítems (CU-14.1). Solo un borrador admite cargar, modificar o
 * eliminar ítems. Los importes se calculan siempre desde los ítems: el descuento general de la cotización alcanza
 * a todos (RN26).
 */
export class Quotation {
  private constructor(
    private readonly _id: number,
    private readonly _quoteRequestId: number,
    private readonly _factoryId: number,
    private readonly _status: QuotationStatus,
    private readonly _currency: QuotationCurrency,
    private _generalDiscountPercentage: number | null,
    private _downPaymentPercentage: number | null,
    private _items: QuoteItem[],
    private _paymentTerms: string | null,
    private _generalDiscountReason: string | null,
  ) {}

  static reconstruct(props: {
    id: number;
    quoteRequestId: number;
    factoryId: number;
    status: QuotationStatus;
    currency: QuotationCurrency;
    generalDiscountPercentage: number | null;
    downPaymentPercentage: number | null;
    items: QuoteItem[];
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
