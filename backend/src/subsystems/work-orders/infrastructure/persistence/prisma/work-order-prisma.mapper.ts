import { Prisma } from '../../../../../generated/prisma/client';
import { WorkOrder } from '../../../core/domain/entities/work-order.entity';
import type { WorkOrderStatusCode } from '../../../core/domain/value-objects/work-order-status.vo';

export const WORK_ORDER_INCLUDE = { status: { select: { name: true } } } satisfies Prisma.WorkOrderInclude;

export type WorkOrderRow = Prisma.WorkOrderGetPayload<{ include: typeof WORK_ORDER_INCLUDE }>;

const day = (value: Date): string => value.toISOString().slice(0, 10);

export class WorkOrderPrismaMapper {
  static toDomain(row: WorkOrderRow): WorkOrder {
    return WorkOrder.reconstruct({
      id: row.id,
      quoteItemId: row.quoteItemId,
      status: row.status.name as WorkOrderStatusCode,
      agreedDeliveryDate: day(row.agreedDeliveryDate),
      createdAt: row.createdAt,
      delayedAt: row.delayedAt,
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
}
