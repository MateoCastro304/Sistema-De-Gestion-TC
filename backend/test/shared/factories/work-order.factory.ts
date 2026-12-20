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

/** La factory no crea estados: falla si la prueba no los insertó antes. */
async function statusId(status: WorkOrderStatusInput): Promise<number> {
  const { scope, name } = typeof status === 'string' ? { scope: 'WORK_ORDER' as const, name: status } : status;
  const row = await getPrisma().status.findUniqueOrThrow({ where: { scope_name: { scope, name } } });
  return row.id;
}

type WorkOrderData = {
  /** Explícito, para controlar el desempate. No avanza la secuencia: usar un rango alto. */
  id: number;
  quoteItemId: number;
  status: WorkOrderStatusInput;
  createdAt: Date;
  /** `YYYY-MM-DD`. */
  agreedDeliveryDate: string;
  delayedAt?: Date | null;
};

/** Guarda con Prisma una orden de trabajo. */
export async function createWorkOrder(data: WorkOrderData) {
  return getPrisma().workOrder.create({
    data: {
      id: data.id,
      quoteItemId: data.quoteItemId,
      statusId: await statusId(data.status),
      createdAt: data.createdAt,
      agreedDeliveryDate: new Date(data.agreedDeliveryDate),
      delayedAt: data.delayedAt ?? null,
    },
  });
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
