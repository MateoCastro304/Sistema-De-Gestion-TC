import { Prisma } from '../../../../../generated/prisma/client';
import { WorkOrder } from '../../../core/domain/entities/work-order.entity';
import { WorkOrderStatusChange } from '../../../core/domain/value-objects/work-order-status-change.vo';
import { WorkOrderStatus, WorkOrderStatusCode } from '../../../core/domain/value-objects/work-order-status.vo';

/** Alcance de `status` que pertenece a las órdenes de trabajo (ADR-016). */
export const WORK_ORDER_STATUS_SCOPE = 'WORK_ORDER';

/** Con la orden viene su fecha de corte: el primer cambio a un estado que congela el atraso; a igual fecha, por id. */
export const WORK_ORDER_INCLUDE = {
  status: true,
  statusChanges: {
    where: { toStatus: { scope: WORK_ORDER_STATUS_SCOPE, name: { in: WorkOrderStatus.freezingCodes() } } },
    orderBy: [{ changedAt: 'asc' }, { id: 'asc' }],
    take: 1,
    select: { changedAt: true },
  },
} satisfies Prisma.WorkOrderInclude;
export const STATUS_CHANGE_INCLUDE = {
  fromStatus: true,
  toStatus: true,
} satisfies Prisma.WorkOrderStatusChangeInclude;

export type WorkOrderRow = Prisma.WorkOrderGetPayload<{ include: typeof WORK_ORDER_INCLUDE }>;
export type StatusChangeRow = Prisma.WorkOrderStatusChangeGetPayload<{ include: typeof STATUS_CHANGE_INCLUDE }>;

/** Los códigos que admite una orden. Al ser un `Record` del tipo, no compila si falta o sobra alguno. */
const STATUS_CODES: Record<WorkOrderStatusCode, true> = {
  PENDING_MATERIAL_PURCHASE: true,
  MATERIAL_ORDERED: true,
  PENDING_CONSTRUCTION: true,
  IN_CONSTRUCTION: true,
  FINISHED: true,
  DELIVERED: true,
  INVOICED: true,
  CANCELLED: true,
};

export class WorkOrderPrismaMapper {
  static isStatusCode(name: string): name is WorkOrderStatusCode {
    return Object.keys(STATUS_CODES).includes(name);
  }

  static toDomain(row: WorkOrderRow): WorkOrder {
    return WorkOrder.reconstruct({
      id: row.id,
      quoteItemId: row.quoteItemId,
      status: WorkOrderPrismaMapper.statusCode(row.status),
      agreedDeliveryDate: row.agreedDeliveryDate.toISOString().slice(0, 10),
      delayedAt: row.delayedAt,
      frozenAt: row.statusChanges[0]?.changedAt ?? null,
      createdAt: row.createdAt,
    });
  }

  /** Las columnas de una orden nueva; `statusId` es el del estado inicial. */
  static toCreateData(order: WorkOrder, statusId: number): Prisma.WorkOrderUncheckedCreateInput {
    return {
      quoteItemId: order.getQuoteItemId(),
      statusId,
      agreedDeliveryDate: new Date(`${order.getAgreedDeliveryDate()}T00:00:00.000Z`),
      createdAt: order.getCreatedAt(),
    };
  }

  static changeToDomain(row: StatusChangeRow): WorkOrderStatusChange {
    return WorkOrderStatusChange.reconstruct({
      at: row.changedAt,
      from: row.fromStatus && WorkOrderPrismaMapper.statusCode(row.fromStatus),
      to: WorkOrderPrismaMapper.statusCode(row.toStatus),
      userId: row.changedByUserId,
      reason: row.reason,
    });
  }

  /**
   * La base no impide que una orden apunte a un estado de otra entidad ni que exista un estado con un nombre
   * desconocido (lo valida la aplicación): si pasa, los datos están mal y se falla en lugar de informarlo.
   */
  private static statusCode(status: { name: string; scope: string }): WorkOrderStatusCode {
    if (status.scope !== WORK_ORDER_STATUS_SCOPE) {
      throw new Error(`El estado ${status.scope}.${status.name} no es de una orden de trabajo`);
    }
    if (!WorkOrderPrismaMapper.isStatusCode(status.name)) {
      throw new Error(`El estado ${status.scope}.${status.name} no es un estado conocido`);
    }
    return status.name;
  }
}
