import { Prisma } from '../../../../../generated/prisma/client';
import { WorkOrder } from '../../../core/domain/entities/work-order.entity';
import { WorkOrderStatusChange } from '../../../core/domain/value-objects/work-order-status-change.vo';
import type { WorkOrderStatusCode } from '../../../core/domain/value-objects/work-order-status.vo';

/** Alcance de `status` que pertenece a las órdenes de trabajo (ADR-016). */
export const WORK_ORDER_STATUS_SCOPE = 'WORK_ORDER';

export const WORK_ORDER_INCLUDE = { status: true } satisfies Prisma.WorkOrderInclude;
export const STATUS_CHANGE_INCLUDE = {
  fromStatus: true,
  toStatus: true,
} satisfies Prisma.WorkOrderStatusChangeInclude;

export type WorkOrderRow = Prisma.WorkOrderGetPayload<{ include: typeof WORK_ORDER_INCLUDE }>;
export type StatusChangeRow = Prisma.WorkOrderStatusChangeGetPayload<{ include: typeof STATUS_CHANGE_INCLUDE }>;

export class WorkOrderPrismaMapper {
  static toDomain(row: WorkOrderRow): WorkOrder {
    return WorkOrder.reconstruct({
      id: row.id,
      quoteItemId: row.quoteItemId,
      status: WorkOrderPrismaMapper.statusCode(row.status),
      agreedDeliveryDate: row.agreedDeliveryDate.toISOString().slice(0, 10),
      delayedAt: row.delayedAt,
      createdAt: row.createdAt,
    });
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
   * La base no impide que una orden apunte a un estado de otra entidad (lo valida la aplicación): si pasa, los
   * datos están mal y se falla en lugar de informar un estado que no es de una orden.
   */
  private static statusCode(status: { name: string; scope: string }): WorkOrderStatusCode {
    if (status.scope !== WORK_ORDER_STATUS_SCOPE) {
      throw new Error(`El estado ${status.scope}.${status.name} no es de una orden de trabajo`);
    }
    return status.name as WorkOrderStatusCode;
  }
}
