import type { QuotationTotals } from '../entities/quotation.entity';
import type { ItemCosts, ItemDiscount, ItemPricing } from '../entities/quote-item.entity';
import type { PartRef } from '../ports/part-directory.port';
import type { QuotationHeader } from '../ports/quotation-header-reader.port';
import type { ReportOptions } from './report-options.vo';

export type ReportSourceComponent = {
  part: PartRef;
  description: string;
  effectiveQuantity: number;
  costs: ItemCosts;
  components: ReportSourceComponent[];
};

export type ReportSourceItem = {
  position: number;
  part: PartRef;
  description: string;
  quantity: number;
  deliveryDays: number;
  discount: ItemDiscount | null;
  pricing: ItemPricing;
  costs: ItemCosts;
  components: ReportSourceComponent[];
};

/** La cotización completa de la que sale el informe. Trae costos internos: el informe no los copia. */
export type ReportSource = {
  header: QuotationHeader;
  items: ReportSourceItem[];
  totals: QuotationTotals;
};

export type ReportDiscountLine = { percentage: number; amount: number };

/** Importe sin descuentos, lo que resta cada uno y el total del ítem. */
export type ReportBreakdown = {
  amount: number;
  generalDiscount: ReportDiscountLine | null;
  itemDiscount: ReportDiscountLine | null;
  total: number;
};

export type ReportComponent = {
  partReference: string;
  partName: string;
  description: string;
  quantity: number;
  /** Solo con componentes con precio. */
  amount: number | null;
  components: ReportComponent[];
};

export type ReportItem = {
  number: number;
  partReference: string;
  partName: string;
  description: string;
  quantity: number;
  deliveryDays: number;
  unitPrice: number;
  totalPrice: number;
  breakdown: ReportBreakdown | null;
  components: ReportComponent[];
  /** "Trabajos propios del conjunto", sin desglose. Solo con componentes con precio. */
  ownWorkAmount: number | null;
};

/**
 * Lo que dice el informe al cliente (RN30, RN42). Es lo único que recibe el generador del PDF: lo que no está acá
 * (material, horas, costo hora, tercerizados, repuestos, proveedores) no puede aparecer.
 */
export class QuotationReport {
  private constructor(
    readonly number: string,
    readonly requestCode: string,
    readonly customerReference: string | null,
    readonly date: string,
    readonly expiresAt: string,
    readonly validityDays: number,
    readonly currency: string,
    readonly factory: string,
    readonly attention: string,
    readonly paymentTerms: string | null,
    readonly notes: string | null,
    readonly items: ReportItem[],
    readonly subtotal: number | null,
    readonly discountTotal: number | null,
    readonly finalPrice: number,
    readonly downPayment: ReportDiscountLine | null,
  ) {}

  /** `source` es una cotización emitida: tiene fecha y vencimiento. */
  static create(source: ReportSource, options: ReportOptions): QuotationReport {
    const { header, items, totals } = source;
    const { manager, factory } = header.request;
    const { downPaymentPercentage } = header.commercialConditions;
    const showDiscounts = options.discounts === 'ITEMIZED' && items.some((item) => QuotationReport.hasDiscounts(item));
    return new QuotationReport(
      header.code,
      header.request.code,
      header.request.customerReference,
      header.quotedAt!,
      header.expiresAt!,
      header.validityDays,
      header.currency,
      factory.legalName,
      [manager.firstName, manager.lastName].filter(Boolean).join(' '),
      header.commercialConditions.paymentTerms,
      header.notes,
      items.map((item) => QuotationReport.item(item, header, options)),
      showDiscounts ? totals.subtotal : null,
      showDiscounts ? totals.discountTotal : null,
      totals.finalPrice,
      downPaymentPercentage === null ? null : { percentage: downPaymentPercentage, amount: totals.downPaymentAmount! },
    );
  }

  private static hasDiscounts(item: ReportSourceItem): boolean {
    return item.pricing.generalDiscountAmount > 0 || item.pricing.itemDiscountAmount > 0;
  }

  private static item(item: ReportSourceItem, header: QuotationHeader, options: ReportOptions): ReportItem {
    const { pricing } = item;
    const priced = options.components === 'WITH_PRICE' && item.components.length > 0;
    const itemized = options.discounts === 'ITEMIZED' && (priced || QuotationReport.hasDiscounts(item));
    const general = header.commercialConditions.generalDiscount;
    return {
      number: item.position,
      partReference: QuotationReport.partReference(item.part),
      partName: item.part.name,
      description: item.description,
      quantity: item.quantity,
      deliveryDays: item.deliveryDays,
      unitPrice: pricing.unitPrice,
      totalPrice: pricing.totalPrice,
      breakdown: itemized
        ? {
            amount: pricing.totalCost,
            generalDiscount: general && {
              percentage: general.percentage,
              amount: pricing.generalDiscountAmount,
            },
            itemDiscount: item.discount && {
              percentage: item.discount.percentage,
              amount: pricing.itemDiscountAmount,
            },
            total: pricing.totalPrice,
          }
        : null,
      components: QuotationReport.components(item.components, options),
      ownWorkAmount: priced ? item.costs.ownCost : null,
    };
  }

  /** Con precio se informan solo los de primer nivel; con descripción, todos los niveles. */
  private static components(components: ReportSourceComponent[], options: ReportOptions): ReportComponent[] {
    if (options.components === 'NONE') return [];
    const priced = options.components === 'WITH_PRICE';
    return components.map((component) => ({
      partReference: QuotationReport.partReference(component.part),
      partName: component.part.name,
      description: component.description,
      quantity: component.effectiveQuantity,
      amount: priced ? component.costs.totalCost : null,
      components: priced ? [] : QuotationReport.components(component.components, options),
    }));
  }

  /** "P-450 rev. B · variante", o el código interno de una pieza sin plano. */
  private static partReference(part: PartRef): string {
    if (!part.drawingNumber) return part.internalCode ?? '';
    const revision = part.revision ? ` rev. ${part.revision}` : '';
    return `${part.drawingNumber}${revision}${part.variant ? ' · variante' : ''}`;
  }
}
