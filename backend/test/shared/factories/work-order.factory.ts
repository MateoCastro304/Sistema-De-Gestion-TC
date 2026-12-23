import { getPrisma } from '../harness/test-app';

type WorkOrderOverrides = {
  /** Ítem de primer nivel adjudicado. */
  quoteItemId: number;
  /** `AAAA-MM-DD`. Por defecto 2026-11-02. */
  agreedDeliveryDate?: string;
};

/** Lejos de los ids de los ítems, para que una prueba no confunda un número de OT con uno de ítem. */
const FIRST_NUMBER = 910_000;

let sequence = 0;

/** Siembra directo una orden de trabajo en su estado inicial con material cotizado. */
export async function createWorkOrder(overrides: WorkOrderOverrides) {
  sequence += 1;
  const status = await getPrisma().status.findUniqueOrThrow({
    where: { scope_name: { scope: 'WORK_ORDER', name: 'PENDING_MATERIAL_PURCHASE' } },
  });

  return getPrisma().workOrder.create({
    data: {
      id: FIRST_NUMBER + sequence,
      quoteItemId: overrides.quoteItemId,
      statusId: status.id,
      agreedDeliveryDate: new Date(overrides.agreedDeliveryDate ?? '2026-11-02'),
    },
  });
}

/** Borra las órdenes de trabajo. Va antes de borrar las cotizaciones: la OT apunta al ítem con `Restrict`. */
export async function clearWorkOrders(): Promise<void> {
  const prisma = getPrisma();
  await prisma.workOrderStatusChange.deleteMany();
  await prisma.workOrder.deleteMany();
}
