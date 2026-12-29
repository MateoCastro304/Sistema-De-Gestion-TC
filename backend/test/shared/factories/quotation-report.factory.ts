import { getPrisma } from '../harness/test-app';
import { createPart } from './part.factory';
import { createQuoteItem, ItemRefs } from './quote-item.factory';
import { createQuote, createQuoteRequest, snapshotQuotationState } from './quote-request.factory';
import type { QuotationStatusName } from './quotation.factory';

/** Cuerpo de `POST /quotations/{id}/report`. Una clave en `undefined` no viaja. No toca la base. */
export function aQuotationReportBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { components: 'NONE', discounts: 'ITEMIZED', ...overrides };
}

type ReportableQuotationOptions = {
  /** Usuario existente (`api.userId`): responsable y creador. */
  userId: number;
  refs: ItemRefs;
  /** Por defecto QUOTED. */
  status?: QuotationStatusName;
};

/**
 * Guarda con Prisma una cotización emitida el 20/11/2026 que vence el 01/12/2026, con descuento general del
 * 3 % y seña del 30 %. Ítem 1: 1 × costo total 100.000, con 10 % de descuento propio (87.300). Ítem 2:
 * 4 unidades, costo total 50.000 (48.500). Precio final 135.800 y seña 40.740.
 */
export async function createReportableQuotation(options: ReportableQuotationOptions) {
  const prisma = getPrisma();
  const status = options.status ?? 'QUOTED';
  const { factory, quoteRequest } = await createQuoteRequest({
    userId: options.userId,
    status: 'IN_QUOTATION',
    lastQuoteSequence: 1,
  });
  const quote = await createQuote({
    quoteRequestId: quoteRequest.id,
    sequence: 1,
    userId: options.userId,
    status,
    validityDays: 7,
    paymentTerms: '30 días fecha factura',
    quotedAt: '2026-11-20',
    expiresAt: status === 'DRAFT' ? null : '2026-12-01',
  });

  const items = [
    {
      drawingNumber: 'INF-1',
      quantity: 1,
      totalCost: 100000,
      discountPercentage: 10,
      generalDiscountAmount: 3000,
      itemDiscountAmount: 9700,
      unitPrice: 87300,
      totalPrice: 87300,
      grossUnitPrice: 100000,
    },
    {
      drawingNumber: 'INF-2',
      quantity: 4,
      totalCost: 50000,
      discountPercentage: null,
      generalDiscountAmount: 1500,
      itemDiscountAmount: 0,
      unitPrice: 12125,
      totalPrice: 48500,
      grossUnitPrice: 12500,
    },
  ];

  for (const { drawingNumber, quantity, discountPercentage, totalCost, ...prices } of items) {
    const part = await createPart({ factoryId: factory.id, createdByUserId: options.userId, drawingNumber });
    const item = await createQuoteItem({
      quoteId: quote.id,
      partId: part.id,
      refs: options.refs,
      quantity,
      description: `Ítem del informe ${drawingNumber}`,
    });
    // El costo total sale solo del material: un lote de `totalCost`, sin procesos propios.
    await prisma.quotedOwnProcess.deleteMany({ where: { quoteItemId: item.id } });
    await prisma.quotedMaterial.update({
      where: { quoteItemId: item.id },
      data: { quantity: 1, unitPrice: totalCost, cost: totalCost },
    });
    await prisma.quoteItem.update({
      where: { id: item.id },
      data: {
        batchCost: totalCost,
        unitCost: 0,
        ownCost: totalCost,
        totalCost,
        discountPercentage,
        discountReason: discountPercentage === null ? null : 'Cliente frecuente',
        grossTotalPrice: totalCost,
        ...prices,
      },
    });
  }

  const stored = await prisma.quote.update({
    where: { id: quote.id },
    data: {
      generalDiscountPercentage: 3,
      generalDiscountReason: 'Volumen',
      downPaymentPercentage: 30,
      subtotal: 150000,
      generalDiscountAmount: 4500,
      itemDiscountsAmount: 9700,
      finalPrice: 135800,
      downPaymentAmount: 40740,
    },
  });

  return { quoteRequest, quote: stored };
}

/** Foto de todo lo que un informe podría tocar, para comparar antes y después del pedido. */
export async function snapshotQuotationReportState() {
  const prisma = getPrisma();
  return {
    ...(await snapshotQuotationState()),
    quoteDocuments: await prisma.quoteDocument.findMany({ orderBy: { id: 'asc' } }),
    quoteChanges: await prisma.quoteStatusChange.findMany({ orderBy: { id: 'asc' } }),
    requestChanges: await prisma.quoteRequestStatusChange.findMany({ orderBy: { id: 'asc' } }),
  };
}
