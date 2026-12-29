import { SupplierType } from '../../../src/generated/prisma/enums';
import { TextKey } from '../../../src/shared/domain/text-key';
import { getPrisma } from '../harness/test-app';
import { createMaterial, TEST_MATERIAL_PREFIX } from './material.factory';
import { aPartBody } from './part.factory';
import { createProcessType } from './process-type.factory';
import { createSupplier } from './supplier-factory';

/** Registros del catálogo que necesita un ítem: uno por cada referencia del cuerpo. */
export type ItemRefs = {
  material: { id: number; name: string; quality: string };
  materialSupplier: { id: number; legalName: string };
  processType: { id: number; name: string };
  processSupplier: { id: number; legalName: string };
  paintSupplier: { id: number; legalName: string };
  replacementSupplier: { id: number; legalName: string };
};

const createdSupplierIds: number[] = [];
const createdProcessTypeIds: number[] = [];
let sequence = 0;

/** Guarda con Prisma el material, el tipo de proceso y un proveedor de cada tipo. */
export async function createItemRefs(): Promise<ItemRefs> {
  sequence += 1;
  const material = await createMaterial(`${TEST_MATERIAL_PREFIX} Acero`, '1045');
  const processType = await createProcessType(`Zzproc Torno ${sequence}`);
  createdProcessTypeIds.push(processType.id);

  const supplier = async (supplierType: SupplierType, legalName: string) => {
    const row = await createSupplier({ supplierType, legalName: `Zz ${legalName} ${sequence}` });
    createdSupplierIds.push(row.id);
    return row;
  };

  return {
    material,
    processType,
    materialSupplier: await supplier(SupplierType.MATERIAL, 'Hierros'),
    processSupplier: await supplier(SupplierType.PROCESS, 'Tratamientos'),
    paintSupplier: await supplier(SupplierType.PAINT, 'Pinturas'),
    replacementSupplier: await supplier(SupplierType.REPLACEMENT, 'Repuestos'),
  };
}

/** Borra lo que creó `createItemRefs`. Hay que correrlo después de borrar las cotizaciones. */
export async function deleteItemRefs(): Promise<void> {
  const prisma = getPrisma();
  await prisma.supplier.deleteMany({ where: { id: { in: createdSupplierIds.splice(0) } } });
  await prisma.processType.deleteMany({ where: { id: { in: createdProcessTypeIds.splice(0) } } });
}

/**
 * Cuerpo completo de `POST /quotations/{id}/items`: el ejemplo del contrato (pieza nueva con plano,
 * con todos los componentes). Costo total esperado: 84.667,50. No toca la base.
 */
export function aQuoteItemBody(refs: ItemRefs, overrides: Record<string, unknown> = {}): Record<string, any> {
  return {
    type: 'SINGLE_PART',
    part: aPartBody(),
    description: 'Eje de transmisión Ø 40 × 320 mm',
    quantity: 5,
    deliveryDays: 15,
    material: {
      materialId: refs.material.id,
      presentation: 'Barra redonda Ø 2"',
      unit: 'KG',
      supplierId: refs.materialSupplier.id,
      quantity: 12,
      unitPrice: 2900,
    },
    ownProcesses: [
      {
        processTypeId: refs.processType.id,
        description: 'Torneado de caras y centrado',
        hoursPerUnit: 0.5,
        hourlyRate: 2547,
      },
    ],
    outsourcedProcesses: [
      {
        name: 'Tratamiento térmico',
        description: 'Templado y revenido',
        supplierId: refs.processSupplier.id,
        totalCost: 15000,
      },
    ],
    painting: {
      paintType: 'Epoxi gris RAL 7035',
      supplierId: refs.paintSupplier.id,
      liters: 2,
      pricePerLiter: 8000,
      hoursPerUnit: 0.5,
      hourlyRate: 1000,
    },
    spareParts: [
      {
        description: 'Rodamiento 6205 2RS',
        supplierId: refs.replacementSupplier.id,
        quantityPerUnit: 2,
        unitPrice: 1000,
      },
    ],
    ...overrides,
  };
}

/** Cuerpo mínimo: solo el material, sin otros componentes. */
export function aMinimalQuoteItemBody(refs: ItemRefs, overrides: Record<string, unknown> = {}): Record<string, any> {
  const full = aQuoteItemBody(refs);
  return {
    type: full.type,
    part: full.part,
    description: full.description,
    quantity: full.quantity,
    deliveryDays: full.deliveryDays,
    material: full.material,
    ...overrides,
  };
}

/**
 * Copia el cuerpo y pone `value` en una ruta como `ownProcesses[0].hourlyRate`.
 * Con `value` indefinido, borra la clave.
 */
export function withBodyPath(body: Record<string, any>, path: string, value: unknown): Record<string, any> {
  const copy = JSON.parse(JSON.stringify(body));
  const steps = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  let target = copy;
  for (const step of steps.slice(0, -1)) target = target[step];
  const last = steps[steps.length - 1];
  if (value === undefined) delete target[last];
  else target[last] = value;
  return copy;
}

type QuoteItemOverrides = {
  quoteId: number;
  partId: number;
  refs: ItemRefs;
  description?: string;
  /** Cantidad. Por defecto 5. */
  quantity?: number;
  /** Archivos ya vinculados al ítem. */
  fileIds?: string[];
};

/**
 * Guarda con Prisma un ítem con material (10 kg × 1.000) y un proceso propio (0,5 h × 2.000):
 * lote 10.000, por unidad 1.000, costo total 15.000 con 5 unidades, sin descuentos.
 * Recalcula el subtotal y el precio final de la cotización.
 */
export async function createQuoteItem(overrides: QuoteItemOverrides) {
  const prisma = getPrisma();
  const quantity = overrides.quantity ?? 5;
  const totalCost = 10000 + quantity * 1000;
  const unitPrice = Math.round((totalCost / quantity) * 100) / 100;
  const totalPrice = Math.round(unitPrice * quantity * 100) / 100;

  const description = overrides.description ?? 'Ítem de prueba';

  const item = await prisma.quoteItem.create({
    data: {
      quoteId: overrides.quoteId,
      itemType: 'SINGLE_PART',
      partId: overrides.partId,
      description,
      descriptionKey: TextKey.create(description).getValue(),
      quantity,
      deliveryDays: 10,
      batchCost: 10000,
      unitCost: 1000,
      ownCost: totalCost,
      totalCost,
      generalDiscountAmount: 0,
      itemDiscountAmount: 0,
      grossUnitPrice: unitPrice,
      grossTotalPrice: totalPrice,
      unitPrice,
      totalPrice,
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
      files: { create: (overrides.fileIds ?? []).map((fileId) => ({ fileId })) },
    },
  });

  const sum = await prisma.quoteItem.aggregate({
    where: { quoteId: overrides.quoteId },
    _sum: { totalPrice: true },
  });
  await prisma.quote.update({
    where: { id: overrides.quoteId },
    data: { subtotal: sum._sum.totalPrice ?? 0, finalPrice: sum._sum.totalPrice ?? 0 },
  });

  return item;
}
