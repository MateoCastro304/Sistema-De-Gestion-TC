import { Prisma } from '../../../../../generated/prisma/client';
import { TextKey } from '../../../../../shared/domain/text-key';
import { Quotation, QuotationStatus } from '../../../core/domain/entities/quotation.entity';
import { GeneralData } from '../../../core/domain/value-objects/quotation-general-data.vo';
import { ItemCosts, ItemPricing, QuoteItem } from '../../../core/domain/entities/quote-item.entity';

/** Qué se lee de la cotización para armar la entidad. */
export const QUOTATION_INCLUDE = {
  status: true,
  quoteRequest: { select: { managerFactoryId: true } },
  items: {
    orderBy: { id: 'asc' },
    include: {
      material: true,
      ownProcesses: { orderBy: { id: 'asc' } },
      outsourcedProcesses: { orderBy: { id: 'asc' } },
      painting: true,
      spareParts: { orderBy: { id: 'asc' } },
      files: { orderBy: { fileId: 'asc' } },
    },
  },
} satisfies Prisma.QuoteInclude;

export type QuotationRow = Prisma.QuoteGetPayload<{ include: typeof QUOTATION_INCLUDE }>;
type ItemRow = QuotationRow['items'][number];

const num = (value: Prisma.Decimal): number => value.toNumber();
const numOrNull = (value: Prisma.Decimal | null): number | null => (value === null ? null : value.toNumber());

export class QuotationPrismaMapper {
  static toDomain(row: QuotationRow): Quotation {
    // Las filas de una cotización traen juntos sus ítems y los componentes, en el orden en que se crearon.
    const components = new Map<number | null, ItemRow[]>();
    for (const item of row.items) {
      components.set(item.parentItemId, [...(components.get(item.parentItemId) ?? []), item]);
    }

    return Quotation.reconstruct({
      id: row.id,
      quoteRequestId: row.quoteRequestId,
      factoryId: row.quoteRequest.managerFactoryId,
      status: row.status.name as QuotationStatus,
      currency: row.currency,
      generalDiscountPercentage: numOrNull(row.generalDiscountPercentage),
      downPaymentPercentage: numOrNull(row.downPaymentPercentage),
      paymentTerms: row.paymentTerms,
      generalDiscountReason: row.generalDiscountReason,
      items: (components.get(null) ?? []).map((item) => QuotationPrismaMapper.itemToDomain(item, components)),
      details: {
        sequence: row.sequence,
        responsibleUserId: row.responsibleUserId,
        general: GeneralData.reconstruct({
          exchangeRate: num(row.exchangeRate),
          validityDays: row.validityDays,
          notes: row.notes,
        }),
        quotedAt: row.quotedAt ? row.quotedAt.toISOString().slice(0, 10) : null,
        expiresAt: row.expiresAt ? row.expiresAt.toISOString().slice(0, 10) : null,
      },
    });
  }

  private static itemToDomain(row: ItemRow, components: Map<number | null, ItemRow[]>): QuoteItem {
    const { material } = row;
    return QuoteItem.reconstruct({
      id: row.id,
      partId: row.partId,
      type: row.itemType,
      description: row.description,
      // En un componente es la cantidad por conjunto, y no tiene plazo (ck_quote_item_root_or_component).
      quantity: row.quantity,
      deliveryDays: row.deliveryDays,
      agreedUnitPrice: numOrNull(row.agreedUnitPrice),
      documentIds: row.files.map((file) => file.fileId),
      material: material && {
        materialId: material.materialId,
        presentation: material.presentation,
        unit: material.unit,
        supplierId: material.supplierId,
        quantity: num(material.quantity),
        unitPrice: num(material.unitPrice),
      },
      ownProcesses: row.ownProcesses.map((process) => ({
        id: process.id,
        processTypeId: process.processTypeId,
        description: process.description,
        hoursPerUnit: num(process.hoursPerUnit),
        hourlyRate: num(process.hourlyRate),
      })),
      outsourcedProcesses: row.outsourcedProcesses.map((process) => ({
        id: process.id,
        name: process.name,
        description: process.description,
        supplierId: process.supplierId,
        totalCost: num(process.totalCost),
      })),
      painting: row.painting
        ? {
            paintType: row.painting.paintType,
            supplierId: row.painting.supplierId,
            liters: num(row.painting.liters),
            pricePerLiter: num(row.painting.pricePerLiter),
            hoursPerUnit: num(row.painting.hoursPerUnit),
            hourlyRate: num(row.painting.hourlyRate),
          }
        : null,
      spareParts: row.spareParts.map((part) => ({
        id: part.id,
        description: part.description,
        supplierId: part.supplierId,
        quantityPerUnit: num(part.quantityPerUnit),
        unitPrice: num(part.unitPrice),
      })),
      discount:
        row.discountPercentage === null || row.discountReason === null
          ? null
          : { percentage: num(row.discountPercentage), reason: row.discountReason },
      lastOwnProcessId: row.lastOwnProcessId,
      lastOutsourcedProcessId: row.lastOutsourcedProcessId,
      lastSparePartId: row.lastSparePartId,
      components: (components.get(row.id) ?? []).map((child) => QuotationPrismaMapper.itemToDomain(child, components)),
    });
  }

  /** Columnas de un ítem de primer nivel, con los costos y precios que calcula la cotización. */
  static itemColumns(quotation: Quotation, item: QuoteItem) {
    const pricing: ItemPricing = quotation.pricingOf(item);
    const discount = item.getDiscount();
    return {
      ...QuotationPrismaMapper.nodeColumns(item, pricing),
      deliveryDays: item.getDeliveryDays(),
      discountPercentage: discount?.percentage ?? null,
      discountReason: discount?.reason ?? null,
      generalDiscountAmount: pricing.generalDiscountAmount,
      itemDiscountAmount: pricing.itemDiscountAmount,
      grossUnitPrice: pricing.grossUnitPrice,
      grossTotalPrice: pricing.grossTotalPrice,
      unitPrice: pricing.unitPrice,
      totalPrice: pricing.totalPrice,
    };
  }

  /** Columnas de un componente: solo costos, para su cantidad efectiva. No tiene plazo, descuento ni precios. */
  static componentColumns(component: QuoteItem, effectiveQuantity: number) {
    return {
      ...QuotationPrismaMapper.nodeColumns(component, component.costs(effectiveQuantity)),
      deliveryDays: null,
      discountPercentage: null,
      discountReason: null,
      generalDiscountAmount: null,
      itemDiscountAmount: null,
      grossUnitPrice: null,
      grossTotalPrice: null,
      unitPrice: null,
      totalPrice: null,
    };
  }

  /** Columnas de las partidas de un ítem o de un componente, con el costo de cada una. */
  static lineColumns(item: QuoteItem, itemId: number) {
    const costs = item.lineCosts();
    const material = item.getMaterial();
    const painting = item.getPainting();
    return {
      material: material
        ? {
            quoteItemId: itemId,
            materialId: material.materialId,
            supplierId: material.supplierId,
            presentation: material.presentation,
            unit: material.unit,
            quantity: material.quantity,
            unitPrice: material.unitPrice,
            cost: costs.material,
          }
        : null,
      ownProcesses: item.getOwnProcesses().map((process, index) => ({
        quoteItemId: itemId,
        id: process.id,
        processTypeId: process.processTypeId,
        description: process.description,
        hoursPerUnit: process.hoursPerUnit,
        hourlyRate: process.hourlyRate,
        costPerUnit: costs.ownProcesses[index],
      })),
      outsourcedProcesses: item.getOutsourcedProcesses().map((process) => ({
        quoteItemId: itemId,
        id: process.id,
        supplierId: process.supplierId,
        name: process.name,
        description: process.description,
        totalCost: process.totalCost,
      })),
      painting:
        painting && costs.painting
          ? {
              quoteItemId: itemId,
              supplierId: painting.supplierId,
              paintType: painting.paintType,
              liters: painting.liters,
              pricePerLiter: painting.pricePerLiter,
              supplyCost: costs.painting.supply,
              hoursPerUnit: painting.hoursPerUnit,
              hourlyRate: painting.hourlyRate,
              laborCostPerUnit: costs.painting.laborPerUnit,
            }
          : null,
      spareParts: item.getSpareParts().map((part, index) => ({
        quoteItemId: itemId,
        id: part.id,
        supplierId: part.supplierId,
        description: part.description,
        quantityPerUnit: part.quantityPerUnit,
        unitPrice: part.unitPrice,
        costPerUnit: costs.spareParts[index],
      })),
      files: item.getDocumentIds().map((fileId) => ({ quoteItemId: itemId, fileId })),
    };
  }

  /** Lo que guardan por igual un ítem y un componente. En un componente, `quantity` es la cantidad por conjunto. */
  private static nodeColumns(item: QuoteItem, costs: ItemCosts) {
    return {
      itemType: item.getType(),
      partId: item.getPartId(),
      description: item.getDescription(),
      descriptionKey: TextKey.create(item.getDescription()).getValue(),
      quantity: item.getQuantity(),
      batchCost: costs.batchCost,
      unitCost: costs.unitCost,
      ownCost: costs.ownCost,
      componentsCost: costs.componentsCost,
      totalCost: costs.totalCost,
      lastOwnProcessId: item.getLastOwnProcessId(),
      lastOutsourcedProcessId: item.getLastOutsourcedProcessId(),
      lastSparePartId: item.getLastSparePartId(),
    };
  }

  /** Los datos generales, el estado y las fechas que cambian al modificar o emitir la cotización. */
  static generalColumns(quotation: Quotation) {
    const asDate = (value: string | null) => (value === null ? null : new Date(`${value}T00:00:00.000Z`));
    return {
      exchangeRate: quotation.getExchangeRate(),
      validityDays: quotation.getValidityDays(),
      notes: quotation.getNotes(),
      quotedAt: asDate(quotation.getQuotedAt()),
      expiresAt: asDate(quotation.getExpiresAt()),
      status: { connect: { scope_name: { scope: 'QUOTE', name: quotation.getStatus() } } },
    } as const;
  }

  /** Columnas de la cotización: sus condiciones comerciales y los totales que resultan. */
  static totalsColumns(quotation: Quotation) {
    const totals = quotation.totals();
    return {
      paymentTerms: quotation.getPaymentTerms(),
      generalDiscountPercentage: quotation.getGeneralDiscountPercentage(),
      generalDiscountReason: quotation.getGeneralDiscountReason(),
      downPaymentPercentage: quotation.getDownPaymentPercentage(),
      subtotal: totals.subtotal,
      generalDiscountAmount: totals.generalDiscountAmount,
      itemDiscountsAmount: totals.itemDiscountsAmount,
      finalPrice: totals.finalPrice,
      downPaymentAmount: totals.downPaymentAmount,
    };
  }
}
