import { getPrisma } from '../harness/test-app';
import { clearCustomersTables } from './customers-db';
import { createFactory } from './factory.factory';
import { createManager } from './manager.factory';
import { deleteTestMaterials } from './material.factory';
import { deleteItemRefs } from './quote-item.factory';
import { createQuotation, QuotationStatusName } from './quotation.factory';

/**
 * Limpieza de las pruebas de ítems y piezas, hijas primero: cotizaciones (con sus ítems y
 * vínculos a archivos), archivos, piezas, catálogo de las pruebas y después fábricas y encargados.
 */
export async function clearQuotingTables(): Promise<void> {
  const prisma = getPrisma();
  await prisma.quote.deleteMany();
  await prisma.fileDownload.deleteMany();
  await prisma.file.deleteMany();
  await prisma.part.deleteMany();
  await deleteItemRefs();
  await deleteTestMaterials();
  await clearCustomersTables();
}

type ContextOptions = {
  status?: QuotationStatusName;
  /** Código de la fábrica nueva. */
  factoryCode?: string;
  /** Crea la cotización en una fábrica y un encargado que ya existen. */
  existing?: { factoryId: number; managerId: number };
};

/** Fábrica, encargado, solicitud y cotización (por defecto en borrador), para el usuario dado. */
export async function createQuotationContext(userId: number, options: ContextOptions = {}) {
  const factory = options.existing
    ? await getPrisma().factory.findUniqueOrThrow({ where: { id: options.existing.factoryId } })
    : await createFactory(options.factoryCode ? { code: options.factoryCode } : {});
  const manager = options.existing
    ? await getPrisma().customer.findUniqueOrThrow({
        where: { factoryId_id: { factoryId: factory.id, id: options.existing.managerId } },
      })
    : await createManager({ factoryId: factory.id });

  const { quoteRequest, quote } = await createQuotation({
    manager: { factoryId: factory.id, id: manager.id },
    userId,
    status: options.status ?? 'DRAFT',
  });
  return { factory, manager, quoteRequest, quote };
}

/** Foto de todo lo que pueden tocar los ítems y las piezas, para comparar antes y después de un error. */
export async function snapshotQuotingDb() {
  const prisma = getPrisma();
  return {
    quotes: await prisma.quote.findMany({ orderBy: { id: 'asc' } }),
    parts: await prisma.part.findMany({ orderBy: { id: 'asc' } }),
    items: await prisma.quoteItem.findMany({ orderBy: { id: 'asc' } }),
    materials: await prisma.quotedMaterial.findMany({ orderBy: { quoteItemId: 'asc' } }),
    ownProcesses: await prisma.quotedOwnProcess.findMany({ orderBy: [{ quoteItemId: 'asc' }, { id: 'asc' }] }),
    outsourcedProcesses: await prisma.quotedOutsourcedProcess.findMany({
      orderBy: [{ quoteItemId: 'asc' }, { id: 'asc' }],
    }),
    paintings: await prisma.quotedPainting.findMany({ orderBy: { quoteItemId: 'asc' } }),
    spareParts: await prisma.quotedSparePart.findMany({ orderBy: [{ quoteItemId: 'asc' }, { id: 'asc' }] }),
    itemFiles: await prisma.quotedItemFile.findMany({ orderBy: [{ quoteItemId: 'asc' }, { fileId: 'asc' }] }),
    files: await prisma.file.findMany({ orderBy: { id: 'asc' } }),
    processTypes: await prisma.processType.findMany({ orderBy: { id: 'asc' } }),
  };
}
