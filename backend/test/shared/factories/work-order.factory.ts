import { getPrisma } from '../harness/test-app';

export type WorkOrderStatusName =
  | 'PENDING_MATERIAL_PURCHASE'
  | 'MATERIAL_ORDERED'
  | 'PENDING_CONSTRUCTION'
  | 'IN_CONSTRUCTION'
  | 'FINISHED'
  | 'DELIVERED'
  | 'INVOICED'
  | 'CANCELLED';

/** Fila de `status` por su clave. Admite nombres y alcances anómalos, para probar datos corruptos. */
export type StatusRef = { scope: 'WORK_ORDER' | 'QUOTE'; name: string };

/** Un nombre suelto es un estado de alcance WORK_ORDER. */
export type WorkOrderStatusInput = WorkOrderStatusName | StatusRef;

/**
 * La factory no crea estados. El seed mínimo ya carga los ocho de alcance WORK_ORDER; un estado anómalo lo
 * tiene que insertar antes la prueba, o falla.
 */
async function statusId(status: WorkOrderStatusInput): Promise<number> {
  const { scope, name } = typeof status === 'string' ? { scope: 'WORK_ORDER' as const, name: status } : status;
  const row = await getPrisma().status.findUniqueOrThrow({ where: { scope_name: { scope, name } } });
  return row.id;
}

type WorkOrderData = {
  /** Explícito, para controlar el desempate. No avanza la secuencia: usar un rango alto. */
  id?: number;
  /** Ítem de primer nivel adjudicado. */
  quoteItemId: number;
  /** Por defecto PENDING_MATERIAL_PURCHASE. */
  status?: WorkOrderStatusInput;
  /** Por defecto, el de la base. */
  createdAt?: Date;
  /** `YYYY-MM-DD`. Por defecto 2026-11-02. */
  agreedDeliveryDate?: string;
  delayedAt?: Date | null;
};

/** Lejos de los ids de los ítems, para que una prueba no confunda un número de OT con uno de ítem. */
const FIRST_NUMBER = 910_000;

let sequence = 0;

function nextNumber(): number {
  sequence += 1;
  return FIRST_NUMBER + sequence;
}

/** Guarda con Prisma una orden de trabajo. */
export async function createWorkOrder(data: WorkOrderData) {
  return getPrisma().workOrder.create({
    data: {
      id: data.id ?? nextNumber(),
      quoteItemId: data.quoteItemId,
      statusId: await statusId(data.status ?? 'PENDING_MATERIAL_PURCHASE'),
      createdAt: data.createdAt,
      agreedDeliveryDate: new Date(data.agreedDeliveryDate ?? '2026-11-02'),
      delayedAt: data.delayedAt ?? null,
    },
  });
}

/** Borra las órdenes de trabajo. Va antes de borrar las cotizaciones: la OT apunta al ítem con `Restrict`. */
export async function clearWorkOrders(): Promise<void> {
  const prisma = getPrisma();
  await prisma.workOrderStatusChange.deleteMany();
  await prisma.workOrder.deleteMany();
}

type WorkOrderStatusChangeData = {
  id: number;
  workOrderId: number;
  from: WorkOrderStatusInput | null;
  to: WorkOrderStatusInput;
  changedAt: Date;
  userId?: number | null;
  reason?: string | null;
};

/** Guarda con Prisma una entrada del historial de estados. */
export async function createWorkOrderStatusChange(data: WorkOrderStatusChangeData) {
  return getPrisma().workOrderStatusChange.create({
    data: {
      id: data.id,
      workOrderId: data.workOrderId,
      fromStatusId: data.from === null ? null : await statusId(data.from),
      toStatusId: await statusId(data.to),
      changedAt: data.changedAt,
      changedByUserId: data.userId ?? null,
      reason: data.reason ?? null,
    },
  });
}
