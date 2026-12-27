import { getPrisma } from '../harness/test-app';
import { createFactory } from './factory.factory';
import { createManager } from './manager.factory';
import { createPart } from './part.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from './quote-item.factory';
import { createQuotation } from './quotation.factory';
import { clearQuotingTables, createQuotationContext } from './quoting-db';
import { createWorkOrder, WorkOrderStatusInput } from './work-order.factory';

/**
 * Limpieza de las pruebas de órdenes de trabajo, hijas primero: historial, órdenes y, después,
 * cotizaciones, archivos, piezas, catálogo, fábricas y encargados. Las órdenes apuntan al ítem con
 * `Restrict`: hay que borrarlas antes que las cotizaciones.
 */
export async function clearWorkOrderTables(): Promise<void> {
  const prisma = getPrisma();
  await prisma.workOrderStatusChange.deleteMany();
  await prisma.workOrder.deleteMany();
  await clearQuotingTables();
}

/** Foto de las tablas que puede tocar un pedido a las órdenes, para comparar antes y después de un error. */
export async function snapshotWorkOrderDb() {
  const prisma = getPrisma();
  return {
    workOrders: await prisma.workOrder.findMany({ orderBy: { id: 'asc' } }),
    statusChanges: await prisma.workOrderStatusChange.findMany({ orderBy: { id: 'asc' } }),
    items: await prisma.quoteItem.findMany({ orderBy: { id: 'asc' } }),
    quotes: await prisma.quote.findMany({ orderBy: { id: 'asc' } }),
    files: await prisma.file.findMany({ orderBy: { id: 'asc' } }),
  };
}

type Created<T extends (...args: never[]) => Promise<unknown>> = Awaited<ReturnType<T>>;

/** Lo que comparten las órdenes de una prueba: fábrica, encargado, pieza, catálogo y una cotización. */
export type WorkOrderContext = {
  userId: number;
  factory: Created<typeof createFactory>;
  manager: Created<typeof createManager>;
  part: Created<typeof createPart>;
  refs: ItemRefs;
  quoteRequest: { id: number; number: number };
  quote: { id: number; sequence: number };
};

/** Fábrica, encargado, pieza (con plano) y una cotización adjudicada, para el usuario dado. */
export async function createWorkOrderContext(userId: number): Promise<WorkOrderContext> {
  const { factory, manager, quoteRequest, quote } = await createQuotationContext(userId, { status: 'AWARDED' });
  const part = await createPart({
    factoryId: factory.id,
    createdByUserId: userId,
    drawingNumber: 'ZZOT-PL-1',
    revision: 'A',
    name: 'Eje de transmisión',
  });
  return { userId, factory, manager, part, refs: await createItemRefs(), quoteRequest, quote };
}

/** Otra cotización adjudicada de la misma fábrica y encargado, para tener un ítem en una posición propia. */
export async function createExtraQuotation(ctx: WorkOrderContext) {
  return createQuotation({
    manager: { factoryId: ctx.factory.id, id: ctx.manager.id },
    userId: ctx.userId,
    status: 'AWARDED',
  });
}

/** `COT-<número de la solicitud>-<orden de la cotización>`. */
export function quotationCode(quotation: { quoteRequest: { number: number }; quote: { sequence: number } }): string {
  return `COT-${quotation.quoteRequest.number}-${quotation.quote.sequence}`;
}

type OrderSeed = {
  /** Explícito: un rango alto, que no choca con la secuencia. */
  id: number;
  status: WorkOrderStatusInput;
  createdAt: Date;
  /** `YYYY-MM-DD`. */
  agreedDeliveryDate: string;
  delayedAt?: Date | null;
  description?: string;
  /** Cotización del ítem. Por defecto, la del contexto. */
  quoteId?: number;
  /** Archivos vinculados al ítem. */
  fileIds?: string[];
};

/** Guarda un ítem de la cotización y su orden de trabajo. */
export async function createOrder(ctx: WorkOrderContext, seed: OrderSeed) {
  const item = await createQuoteItem({
    quoteId: seed.quoteId ?? ctx.quote.id,
    partId: ctx.part.id,
    refs: ctx.refs,
    description: seed.description,
    fileIds: seed.fileIds,
  });
  const order = await createWorkOrder({
    id: seed.id,
    quoteItemId: item.id,
    status: seed.status,
    createdAt: seed.createdAt,
    agreedDeliveryDate: seed.agreedDeliveryDate,
    delayedAt: seed.delayedAt,
  });
  return { order, item };
}
