import { TextKey } from '../../../src/shared/domain/text-key';
import { getPrisma } from '../harness/test-app';
import type { ItemRefs } from './quote-item.factory';

type ComponentOverrides = {
  /** Ítem de primer nivel que lo contiene: su cantidad define la cantidad efectiva. */
  root: { id: number; quoteId: number; quantity: number };
  partId: number;
  refs: ItemRefs;
  /** "Cantidad por conjunto". */
  quantityPerAssembly: number;
  description?: string;
};

/**
 * Guarda con Prisma un componente de primer grado, con material (10 kg × 1.000) y un proceso propio
 * (0,5 h × 2.000): costo propio 10.000 + cantidad efectiva × 1.000. Convierte al ítem que lo contiene en
 * conjunto y recalcula sus costos. El componente no tiene plazo ni precios.
 */
export async function createQuoteComponent(overrides: ComponentOverrides) {
  const prisma = getPrisma();
  const effectiveQuantity = overrides.quantityPerAssembly * overrides.root.quantity;
  const totalCost = 10000 + effectiveQuantity * 1000;
  const description = overrides.description ?? 'Componente de prueba';

  const component = await prisma.quoteItem.create({
    data: {
      quoteId: overrides.root.quoteId,
      parentItemId: overrides.root.id,
      itemType: 'SINGLE_PART',
      partId: overrides.partId,
      description,
      descriptionKey: TextKey.create(description).getValue(),
      quantity: overrides.quantityPerAssembly,
      batchCost: 10000,
      unitCost: 1000,
      ownCost: totalCost,
      totalCost,
      lastOwnProcessId: 1,
      material: {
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
    },
  });

  const children = await prisma.quoteItem.aggregate({
    where: { parentItemId: overrides.root.id },
    _sum: { totalCost: true },
  });
  const root = await prisma.quoteItem.findUniqueOrThrow({ where: { id: overrides.root.id } });
  const componentsCost = Number(children._sum.totalCost ?? 0);
  const rootTotalCost = Number(root.ownCost) + componentsCost;
  const unitPrice = Math.round((rootTotalCost / root.quantity) * 100) / 100;
  const totalPrice = Math.round(unitPrice * root.quantity * 100) / 100;

  await prisma.quoteItem.update({
    where: { id: root.id },
    data: {
      itemType: 'ASSEMBLY',
      componentsCost,
      totalCost: rootTotalCost,
      grossUnitPrice: unitPrice,
      grossTotalPrice: totalPrice,
      unitPrice,
      totalPrice,
    },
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
