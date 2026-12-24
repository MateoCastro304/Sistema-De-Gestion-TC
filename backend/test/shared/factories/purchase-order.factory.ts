import { randomUUID } from 'node:crypto';

import { DocumentType } from '../../../src/generated/prisma/enums';
import { KEPT_BUCKET, UPLOADS_BUCKET } from '../fakes/file-storage.fake';
import { getPrisma } from '../harness/test-app';
import { createPart } from './part.factory';
import { createQuoteItem, ItemRefs } from './quote-item.factory';
import { createQuote, createQuoteRequest, snapshotQuotationState } from './quote-request.factory';
import type { QuotationStatusName, QuoteRequestStatusName } from './quotation.factory';
import { clearQuotingTables } from './quoting-db';

/** Un ítem de primer nivel a sembrar: cantidad, precio cotizado por unidad y plazo en días hábiles. */
export type AwardableItem = { quantity: number; unitPrice: number; deliveryDays: number };

/** Un ítem sembrado, con los valores que quedaron guardados. */
export type SeededItem = { id: number; quantity: number; unitPrice: number; deliveryDays: number };

/** Un renglón del cuerpo de `POST /quotations/{id}/purchase-order`. */
export type AgreedLine = { itemId: number; agreedUnitPrice: number };

/**
 * Cuerpo de `POST /quotations/{id}/purchase-order` con los nombres del contrato: orden formal del
 * 2026-12-14, número "4587", sin observaciones. No toca la base. Una clave en `undefined` no viaja.
 */
export function aPurchaseOrderBody(
  documentId: string | null,
  items: AgreedLine[],
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    type: 'FORMAL',
    number: '4587',
    date: '2026-12-14',
    documentId,
    notes: null,
    items,
    ...overrides,
  };
}

/** Los renglones que adjudican `items` al precio cotizado, salvo los precios indicados por id de ítem. */
export function agreedLines(items: SeededItem[], prices: Record<number, number> = {}): AgreedLine[] {
  return items.map((item) => ({ itemId: item.id, agreedUnitPrice: prices[item.id] ?? item.unitPrice }));
}

type QuotationToAwardOptions = {
  /** Usuario existente (`api.userId`): responsable y creador. */
  userId: number;
  refs: ItemRefs;
  /** Por defecto, dos ítems: 1 × 87.300 a 10 días y 4 × 12.125 a 5 días. */
  items?: AwardableItem[];
  /** Por defecto QUOTED. */
  status?: QuotationStatusName;
  /** Estado de la solicitud. Por defecto IN_QUOTATION. */
  requestStatus?: QuoteRequestStatusName;
  /** `AAAA-MM-DD`. Por defecto 2026-12-31. */
  expiresAt?: string | null;
  /** `AAAA-MM-DD`. Por defecto 2026-12-04. */
  quotedAt?: string;
};

export const DEFAULT_AWARDABLE_ITEMS: AwardableItem[] = [
  { quantity: 1, unitPrice: 87300, deliveryDays: 10 },
  { quantity: 4, unitPrice: 12125, deliveryDays: 5 },
];

let itemSequence = 0;

/**
 * Guarda con Prisma una solicitud, una cotización (por defecto QUOTED, emitida el 2026-12-04) y sus ítems de
 * primer nivel con material, con el precio y el plazo pedidos.
 */
export async function createQuotationToAward(options: QuotationToAwardOptions) {
  const prisma = getPrisma();
  const { factory, manager, quoteRequest } = await createQuoteRequest({
    userId: options.userId,
    status: options.requestStatus ?? 'IN_QUOTATION',
    lastQuoteSequence: 1,
  });
  const quote = await createQuote({
    quoteRequestId: quoteRequest.id,
    sequence: 1,
    userId: options.userId,
    status: options.status ?? 'QUOTED',
    quotedAt: options.quotedAt ?? '2026-12-04',
    expiresAt: options.expiresAt,
  });

  const items: SeededItem[] = [];
  for (const spec of options.items ?? DEFAULT_AWARDABLE_ITEMS) {
    itemSequence += 1;
    const part = await createPart({
      factoryId: factory.id,
      createdByUserId: options.userId,
      drawingNumber: `OC-${itemSequence}`,
    });
    const created = await createQuoteItem({
      quoteId: quote.id,
      partId: part.id,
      refs: options.refs,
      quantity: spec.quantity,
      description: `Ítem de orden de compra ${itemSequence}`,
    });
    const totalPrice = Math.round(spec.unitPrice * spec.quantity * 100) / 100;
    // El precio cotizado se deriva de los componentes: un único material de 1 unidad con el costo del lote,
    // sin procesos propios, tercerizados, pintura ni repuestos, da exactamente `spec.unitPrice` por unidad.
    await prisma.quotedOwnProcess.deleteMany({ where: { quoteItemId: created.id } });
    await prisma.quotedOutsourcedProcess.deleteMany({ where: { quoteItemId: created.id } });
    await prisma.quotedPainting.deleteMany({ where: { quoteItemId: created.id } });
    await prisma.quotedSparePart.deleteMany({ where: { quoteItemId: created.id } });
    await prisma.quotedMaterial.update({
      where: { quoteItemId: created.id },
      data: { quantity: 1, unitPrice: totalPrice, cost: totalPrice },
    });
    await prisma.quoteItem.update({
      where: { id: created.id },
      data: {
        batchCost: totalPrice,
        unitCost: 0,
        ownCost: totalPrice,
        totalCost: totalPrice,
        deliveryDays: spec.deliveryDays,
        unitPrice: spec.unitPrice,
        totalPrice,
        grossUnitPrice: spec.unitPrice,
        grossTotalPrice: totalPrice,
      },
    });
    items.push({ id: created.id, ...spec });
  }

  const sum = items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
  await prisma.quote.update({ where: { id: quote.id }, data: { subtotal: sum, finalPrice: sum } });

  return { factory, manager, quoteRequest, quote, items };
}

type PurchaseOrderDocumentOptions = {
  quoteId: number;
  /** Usuario existente (`api.userId`): quien lo subió. */
  userId: number;
  /** Confirmado y con la vista previa lista (por defecto) o recién pedido, con la vista previa en PROCESSING. */
  confirmed?: boolean;
  fileName?: string;
  sizeBytes?: number;
  /** Por defecto PURCHASE_ORDER. */
  documentType?: DocumentType;
};

/** Guarda con Prisma el archivo de una cotización, por defecto el documento de una orden de compra ya confirmado. */
export async function createPurchaseOrderDocument(options: PurchaseOrderDocumentOptions) {
  const id = randomUUID();
  const confirmed = options.confirmed ?? true;
  const fileName = options.fileName ?? 'OC 4587 EDASA.pdf';
  const extension = fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase();
  const previewStatus = await getPrisma().status.findUniqueOrThrow({
    where: { scope_name: { scope: 'PREVIEW', name: confirmed ? 'READY' : 'PROCESSING' } },
  });

  return getPrisma().file.create({
    data: {
      id,
      s3Bucket: confirmed ? KEPT_BUCKET : UPLOADS_BUCKET,
      s3Key: confirmed ? `files/${id}/${randomUUID()}/original` : `files/${id}/original`,
      originalName: fileName,
      extension,
      mimeType: 'application/pdf',
      sizeBytes: BigInt(options.sizeBytes ?? 184320),
      documentType: options.documentType ?? DocumentType.PURCHASE_ORDER,
      entityType: 'QUOTE',
      entityId: options.quoteId,
      uploadedByUserId: options.userId,
      uploadConfirmedAt: confirmed ? new Date() : null,
      previewStatusId: previewStatus.id,
      ...(confirmed
        ? {
            previewFormat: 'PDF' as const,
            thumbnailKey: `files/${id}/thumbnail.png`,
            previewKey: `files/${id}/preview.pdf`,
          }
        : {}),
    },
  });
}

/** Foto de todo lo que puede tocar el registro de una orden de compra, para comparar antes y después de un error. */
export async function snapshotPurchaseOrderState() {
  const prisma = getPrisma();
  return {
    ...(await snapshotQuotationState()),
    purchaseOrders: await prisma.purchaseOrder.findMany({ orderBy: { id: 'asc' } }),
    workOrders: await prisma.workOrder.findMany({ orderBy: { id: 'asc' } }),
    workOrderChanges: await prisma.workOrderStatusChange.findMany({ orderBy: { id: 'asc' } }),
    quoteChanges: await prisma.quoteStatusChange.findMany({ orderBy: { id: 'asc' } }),
    requestChanges: await prisma.quoteRequestStatusChange.findMany({ orderBy: { id: 'asc' } }),
  };
}

/** Limpieza de las pruebas de órdenes de compra, hijas primero: órdenes de trabajo, órdenes de compra e historiales. */
export async function clearPurchaseOrderTables(): Promise<void> {
  const prisma = getPrisma();
  await prisma.workOrderStatusChange.deleteMany();
  await prisma.workOrder.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.quoteRequestStatusChange.deleteMany();
  await clearQuotingTables();
}
