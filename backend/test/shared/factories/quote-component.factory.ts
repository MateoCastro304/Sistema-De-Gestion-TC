import { TextKey } from '../../../src/shared/domain/text-key';
import { getPrisma } from '../harness/test-app';
import type { ItemRefs } from './quote-item.factory';

type ComponentOverrides = {
  /** Ítem de primer nivel: su cantidad define la cantidad efectiva. */
  root: { id: number; quoteId: number; quantity: number };
  /** Componente de primer grado que lo contiene. Por defecto lo contiene `root`. */
  parent?: { id: number; quantity: number };
  partId: number;
  refs: ItemRefs;
  /** "Cantidad por conjunto". */
  quantityPerAssembly: number;
  /** Tipo que toma el ítem que lo contiene. Por defecto `ASSEMBLY`. */
  containerType?: 'ASSEMBLY' | 'REPAIR';
  description?: string;
  /** Archivos vinculados al componente. */
  fileIds?: string[];
  withoutMaterial?: boolean;
};

/**
 * Guarda con Prisma un componente (de primer grado o, con `parent`, de segundo), con material (10 kg × 1.000)
 * y un proceso propio (0,5 h × 2.000): costo propio 10.000 + cantidad efectiva × 1.000, o solo lo segundo sin
 * material. Convierte al ítem que lo contiene en `containerType` y recalcula los costos hasta `root`. El
 * componente no tiene plazo ni precios.
 */
export async function createQuoteComponent(overrides: ComponentOverrides) {
  const prisma = getPrisma();
  const containerId = overrides.parent?.id ?? overrides.root.id;
  const effectiveQuantity = overrides.quantityPerAssembly * (overrides.parent?.quantity ?? 1) * overrides.root.quantity;
  const batchCost = overrides.withoutMaterial ? 0 : 10000;
  const totalCost = batchCost + effectiveQuantity * 1000;
  const description = overrides.description ?? 'Componente de prueba';

  await prisma.quoteItem.update({
    where: { id: containerId },
    data: { itemType: overrides.containerType ?? 'ASSEMBLY' },
  });

  const component = await prisma.quoteItem.create({
    data: {
      quoteId: overrides.root.quoteId,
      parentItemId: containerId,
      itemType: 'SINGLE_PART',
      partId: overrides.partId,
      description,
      descriptionKey: TextKey.create(description).getValue(),
      quantity: overrides.quantityPerAssembly,
      batchCost,
      unitCost: 1000,
      ownCost: totalCost,
      totalCost,
      lastOwnProcessId: 1,
      material: overrides.withoutMaterial
        ? undefined
        : {
            create: {
              materialId: overrides.refs.material.id,
              supplierId: overrides.refs.materialSupplier.id,
              presentation: 'Barra',
              unit: 'KG',
              quantity: 10,
              unitPrice: 1000,
              cost: 10000,
            },
          },
      ownProcesses: {
        create: {
          id: 1,
          processTypeId: overrides.refs.processType.id,
          description: 'Torneado',
          hoursPerUnit: 0.5,
          hourlyRate: 2000,
          costPerUnit: 1000,
        },
      },
      files: { create: (overrides.fileIds ?? []).map((fileId) => ({ fileId })) },
    },
  });

  if (overrides.parent) await addUpCosts(overrides.parent.id);
  const root = await addUpCosts(overrides.root.id);
  const unitPrice = Math.round((Number(root.totalCost) / root.quantity) * 100) / 100;
  const totalPrice = Math.round(unitPrice * root.quantity * 100) / 100;

  await prisma.quoteItem.update({
    where: { id: root.id },
    data: { grossUnitPrice: unitPrice, grossTotalPrice: totalPrice, unitPrice, totalPrice },
  });

  const prices = await prisma.quoteItem.aggregate({
    where: { quoteId: root.quoteId },
    _sum: { totalPrice: true },
  });
  await prisma.quote.update({
    where: { id: root.quoteId },
    data: { subtotal: prices._sum.totalPrice ?? 0, finalPrice: prices._sum.totalPrice ?? 0 },
  });

  return component;
}

/** Suma al ítem el costo total de sus hijos directos. */
async function addUpCosts(itemId: number) {
  const prisma = getPrisma();
  const children = await prisma.quoteItem.aggregate({
    where: { parentItemId: itemId },
    _sum: { totalCost: true },
  });
  const item = await prisma.quoteItem.findUniqueOrThrow({ where: { id: itemId } });
  const componentsCost = Number(children._sum.totalCost ?? 0);

  return prisma.quoteItem.update({
    where: { id: itemId },
    data: { componentsCost, totalCost: Number(item.ownCost) + componentsCost },
  });
}
