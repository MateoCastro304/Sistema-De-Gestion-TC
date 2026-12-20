import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { WorkOrder } from '../../../core/domain/entities/work-order.entity';
import {
  WorkOrderFilter,
  WorkOrderRepository,
  WorkOrderSortDirection,
} from '../../../core/domain/ports/work-order.repository';
import { WorkOrderStatusChange } from '../../../core/domain/value-objects/work-order-status-change.vo';
import type { WorkOrderStatusCode } from '../../../core/domain/value-objects/work-order-status.vo';
import {
  STATUS_CHANGE_INCLUDE,
  WORK_ORDER_INCLUDE,
  WORK_ORDER_STATUS_SCOPE,
  WorkOrderPrismaMapper,
} from './work-order-prisma.mapper';

/** Lee las órdenes de trabajo y su historial. Los estados se resuelven siempre dentro de su alcance. */
@Injectable()
export class PrismaWorkOrderRepository implements WorkOrderRepository {
  constructor(private readonly clients: PrismaClientProvider) {}

  async search(
    filter: WorkOrderFilter,
    order: WorkOrderSortDirection,
    page: { page: number; limit: number },
  ): Promise<{ orders: WorkOrder[]; total: number }> {
    const client = this.clients.current();
    const where = PrismaWorkOrderRepository.where(filter);
    const [total, rows] = await Promise.all([
      client.workOrder.count({ where }),
      client.workOrder.findMany({
        where,
        include: WORK_ORDER_INCLUDE,
        // A igual alta, por número de OT, que es el `id` (BD4-08).
        orderBy: [{ createdAt: order }, { id: order }],
        skip: (page.page - 1) * page.limit,
        take: page.limit,
      }),
    ]);

    return { orders: rows.map((row) => WorkOrderPrismaMapper.toDomain(row)), total };
  }

  async countByStatus(): Promise<Map<WorkOrderStatusCode, number>> {
    const statuses = await this.clients.current().status.findMany({
      where: { scope: WORK_ORDER_STATUS_SCOPE },
      select: { name: true, _count: { select: { workOrders: true } } },
    });
    return new Map(statuses.map((status) => [status.name as WorkOrderStatusCode, status._count.workOrders]));
  }

  async findById(id: number): Promise<WorkOrder | null> {
    const row = await this.clients.current().workOrder.findUnique({ where: { id }, include: WORK_ORDER_INCLUDE });
    return row ? WorkOrderPrismaMapper.toDomain(row) : null;
  }

  async history(workOrderId: number): Promise<WorkOrderStatusChange[]> {
    const rows = await this.clients.current().workOrderStatusChange.findMany({
      where: { workOrderId },
      include: STATUS_CHANGE_INCLUDE,
      orderBy: [{ changedAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map((row) => WorkOrderPrismaMapper.changeToDomain(row));
  }

  private static where(filter: WorkOrderFilter): Prisma.WorkOrderWhereInput {
    const where: Prisma.WorkOrderWhereInput = {
      status: { scope: WORK_ORDER_STATUS_SCOPE, name: { in: filter.statuses } },
    };
    if (filter.quoteItemIds) {
      where.quoteItemId = { in: filter.quoteItemIds };
    }
    if (filter.delay) {
      const { countsAsDelayed, openStatuses } = filter.delay;
      // `false` es el complemento exacto: sin la marca, o con la marca en un estado que no es abierto.
      where.AND = countsAsDelayed
        ? [{ delayedAt: { not: null } }, { status: { name: { in: openStatuses } } }]
        : [{ OR: [{ delayedAt: null }, { status: { name: { notIn: openStatuses } } }] }];
    }
    return where;
  }
}
