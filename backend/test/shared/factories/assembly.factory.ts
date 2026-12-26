import { TextKey } from '../../../src/shared/domain/text-key';
import { getPrisma } from '../harness/test-app';
import { aPartBody, createPart } from './part.factory';
import { ItemRefs } from './quote-item.factory';

/** Cuerpo de un componente pieza individual (el Eje: 2 por conjunto, lote 12.000, 1.000 por unidad). No toca la base. */
export function aComponentBody(refs: ItemRefs, overrides: Record<string, unknown> = {}): Record<string, any> {
  return {
    type: 'SINGLE_PART',
    part: aPartBody({ drawingNumber: 'P-210', name: 'Eje' }),
    description: 'Eje',
    quantityPerAssembly: 2,
    material: {
      materialId: refs.material.id,
      presentation: 'Barra redonda Ø 1"',
      unit: 'KG',
      supplierId: refs.materialSupplier.id,
      quantity: 12,
      unitPrice: 1000,
    },
    ownProcesses: [
      { processTypeId: refs.processType.id, description: 'Torneado', hoursPerUnit: 0.5, hourlyRate: 2000 },
    ],
    ...overrides,
  };
}

/**
 * Cuerpo de `POST /quotations/{id}/items` para un conjunto: 3 reductores con ensamblaje propio y los
 * componentes Eje y Carcasa (ejemplo del contrato). Costo total esperado: 39.000. No toca la base.
 */
export function anAssemblyBody(refs: ItemRefs, overrides: Record<string, unknown> = {}): Record<string, any> {
  return {
    type: 'ASSEMBLY',
    part: aPartBody({ drawingNumber: 'RED-100', revision: 'A', name: 'Reductor de velocidad' }),
    description: 'Reductor de velocidad',
    quantity: 3,
    deliveryDays: 20,
    material: null,
    ownProcesses: [
      { processTypeId: refs.processType.id, description: 'Armado del reductor', hoursPerUnit: 1, hourlyRate: 2000 },
    ],
    components: [
      aComponentBody(refs),
      aComponentBody(refs, {
        part: aPartBody({ drawingNumber: 'P-211', name: 'Carcasa' }),
        description: 'Carcasa',
        quantityPerAssembly: 1,
        material: {
          materialId: refs.material.id,
          presentation: 'Pieza fundida',
          unit: 'KG',
          supplierId: refs.materialSupplier.id,
          quantity: 30,
          unitPrice: 300,
        },
        ownProcesses: [
          { processTypeId: refs.processType.id, description: 'Fresado de asientos', hoursPerUnit: 1, hourlyRate: 2000 },
        ],
      }),
    ],
    ...overrides,
  };
}

type AssemblyOptions = {
  quoteId: number;
  factoryId: number;
  /** Usuario existente (`api.userId`): quien registró las piezas. */
  userId: number;
  refs: ItemRefs;
};

type NodeData = {
  /** `null` en el ítem de primer nivel. */
  parentItemId: number | null;
  itemType: 'SINGLE_PART' | 'ASSEMBLY';
  drawingNumber: string;
  description: string;
  /** Cantidad del ítem de primer nivel o cantidad por conjunto de un componente. */
  quantity: number;
  material?: { quantity: number; unitPrice: number };
  process: { hoursPerUnit: number; hourlyRate: number };
  costs: { batchCost: number; unitCost: number; ownCost: number; componentsCost: number; totalCost: number };
};

async function createNode(options: AssemblyOptions, node: NodeData) {
  const { quoteId, factoryId, userId, refs } = options;
  const part = await createPart({
    factoryId,
    createdByUserId: userId,
    drawingNumber: node.drawingNumber,
    name: node.description,
  });
  const unitPrice = node.costs.totalCost / node.quantity;

  return getPrisma().quoteItem.create({
    data: {
      quoteId,
      parentItemId: node.parentItemId,
      itemType: node.itemType,
      partId: part.id,
      description: node.description,
      descriptionKey: TextKey.create(node.description).getValue(),
      quantity: node.quantity,
      ...node.costs,
      // Plazo, descuentos y precios: solo en el ítem de primer nivel.
      ...(node.parentItemId === null
        ? {
            deliveryDays: 20,
            generalDiscountAmount: 0,
            itemDiscountAmount: 0,
            grossUnitPrice: unitPrice,
            grossTotalPrice: node.costs.totalCost,
            unitPrice,
            totalPrice: node.costs.totalCost,
          }
        : {}),
      lastOwnProcessId: 1,
      ...(node.material
        ? {
            material: {
              create: {
                materialId: refs.material.id,
                supplierId: refs.materialSupplier.id,
                presentation: 'Barra',
                unit: 'KG' as const,
                quantity: node.material.quantity,
                unitPrice: node.material.unitPrice,
                cost: node.costs.batchCost,
              },
            },
          }
        : {}),
      ownProcesses: {
        create: {
          id: 1,
          processTypeId: refs.processType.id,
          description: 'Proceso',
          hoursPerUnit: node.process.hoursPerUnit,
          hourlyRate: node.process.hourlyRate,
          costPerUnit: node.process.hoursPerUnit * node.process.hourlyRate,
        },
      },
    },
  });
}

async function updateQuoteTotals(quoteId: number): Promise<void> {
  const prisma = getPrisma();
  const sum = await prisma.quoteItem.aggregate({ where: { quoteId }, _sum: { totalPrice: true } });
  await prisma.quote.update({
    where: { id: quoteId },
    data: { subtotal: sum._sum.totalPrice ?? 0, finalPrice: sum._sum.totalPrice ?? 0 },
  });
}

/** Qué componentes de `createAssembly` llevan material. El conjunto nunca tiene material propio. */
type ComponentMaterials = { shaft: boolean; housing: boolean };

/**
 * Guarda con Prisma el reductor: conjunto de 3 (plano RED-100, costo total 39.000) con el Eje (2 por
 * conjunto, P-210, total 18.000) y la Carcasa (1 por conjunto, P-211, total 15.000).
 *
 * Con `componentMaterials` se le puede sacar el material a un componente, algo que la API no admite en una pieza
 * individual y por eso se siembra directo. Sus costos bajan en lo que valía el material (Eje 12.000, Carcasa 9.000).
 */
export async function createAssembly(options: AssemblyOptions & { componentMaterials?: ComponentMaterials }) {
  const { shaft: shaftMaterial, housing: housingMaterial } = options.componentMaterials ?? {
    shaft: true,
    housing: true,
  };
  const shaftBatchCost = shaftMaterial ? 12000 : 0;
  const housingBatchCost = housingMaterial ? 9000 : 0;
  const componentsCost = shaftBatchCost + 6000 + (housingBatchCost + 6000);

  const root = await createNode(options, {
    parentItemId: null,
    itemType: 'ASSEMBLY',
    drawingNumber: 'RED-100',
    description: 'Reductor de velocidad',
    quantity: 3,
    process: { hoursPerUnit: 1, hourlyRate: 2000 },
    costs: { batchCost: 0, unitCost: 2000, ownCost: 6000, componentsCost, totalCost: 6000 + componentsCost },
  });
  const shaft = await createNode(options, {
    parentItemId: root.id,
    itemType: 'SINGLE_PART',
    drawingNumber: 'P-210',
    description: 'Eje',
    quantity: 2,
    material: shaftMaterial ? { quantity: 12, unitPrice: 1000 } : undefined,
    process: { hoursPerUnit: 0.5, hourlyRate: 2000 },
    costs: {
      batchCost: shaftBatchCost,
      unitCost: 1000,
      ownCost: shaftBatchCost + 6000,
      componentsCost: 0,
      totalCost: shaftBatchCost + 6000,
    },
  });
  const housing = await createNode(options, {
    parentItemId: root.id,
    itemType: 'SINGLE_PART',
    drawingNumber: 'P-211',
    description: 'Carcasa',
    quantity: 1,
    material: housingMaterial ? { quantity: 30, unitPrice: 300 } : undefined,
    process: { hoursPerUnit: 1, hourlyRate: 2000 },
    costs: {
      batchCost: housingBatchCost,
      unitCost: 2000,
      ownCost: housingBatchCost + 6000,
      componentsCost: 0,
      totalCost: housingBatchCost + 6000,
    },
  });
  await updateQuoteTotals(options.quoteId);

  return { root, shaft, housing };
}

/**
 * Suma al reductor de `createAssembly` un tercer componente que es conjunto: la Caja (1 por conjunto,
 * total 6.000) con la Tapa (4 por conjunto, total 3.000, con material). El reductor suma 6.000 (pasa de
 * 39.000 a 45.000 si todos sus componentes tienen material).
 */
export async function createSubassembly(options: AssemblyOptions, rootId: number) {
  const box = await createNode(options, {
    parentItemId: rootId,
    itemType: 'ASSEMBLY',
    drawingNumber: 'P-220',
    description: 'Caja',
    quantity: 1,
    process: { hoursPerUnit: 1, hourlyRate: 1000 },
    costs: { batchCost: 0, unitCost: 1000, ownCost: 3000, componentsCost: 3000, totalCost: 6000 },
  });
  const lid = await createNode(options, {
    parentItemId: box.id,
    itemType: 'SINGLE_PART',
    drawingNumber: 'P-221',
    description: 'Tapa',
    quantity: 4,
    material: { quantity: 6, unitPrice: 200 },
    process: { hoursPerUnit: 0.5, hourlyRate: 300 },
    costs: { batchCost: 1200, unitCost: 150, ownCost: 3000, componentsCost: 0, totalCost: 3000 },
  });
  const root = await getPrisma().quoteItem.findUniqueOrThrow({ where: { id: rootId } });
  const totalCost = Number(root.totalCost) + 6000;
  const unitPrice = totalCost / root.quantity;
  await getPrisma().quoteItem.update({
    where: { id: rootId },
    data: {
      componentsCost: Number(root.componentsCost) + 6000,
      totalCost,
      grossUnitPrice: unitPrice,
      grossTotalPrice: totalCost,
      unitPrice,
      totalPrice: totalCost,
    },
  });
  await updateQuoteTotals(options.quoteId);

  return { box, lid };
}

/** Los ítems de la cotización (de todos los niveles) tal como quedaron guardados, con los importes como número. */
export async function findStoredItems(quoteId: number) {
  const rows = await getPrisma().quoteItem.findMany({ where: { quoteId }, orderBy: { id: 'asc' } });
  const amount = (value: unknown) => (value === null ? null : Number(value));

  return rows.map((row) => ({
    id: row.id,
    parentItemId: row.parentItemId,
    itemType: row.itemType,
    quantity: row.quantity,
    deliveryDays: row.deliveryDays,
    batchCost: Number(row.batchCost),
    unitCost: Number(row.unitCost),
    ownCost: Number(row.ownCost),
    componentsCost: Number(row.componentsCost),
    totalCost: Number(row.totalCost),
    unitPrice: amount(row.unitPrice),
    totalPrice: amount(row.totalPrice),
  }));
}
