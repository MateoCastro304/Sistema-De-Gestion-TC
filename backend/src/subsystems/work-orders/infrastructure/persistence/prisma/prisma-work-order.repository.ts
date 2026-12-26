import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { WorkOrder } from '../../../core/domain/entities/work-order.entity';
import { WorkOrderRepository } from '../../../core/domain/ports/work-order.repository';
import { WORK_ORDER_INCLUDE, WorkOrderPrismaMapper } from './work-order-prisma.mapper';

@Injectable()
export class PrismaWorkOrderRepository implements WorkOrderRepository {
  constructor(private readonly clients: PrismaClientProvider) {}

  // Tiene que correr dentro de la transacción del caso de uso: la orden y su primer cambio de estado se guardan juntos.
  async add(order: WorkOrder): Promise<WorkOrder> {
    const client = this.clients.current();
    const initial = order.initialChange();
    const status = await client.status.findUniqueOrThrow({
      where: { scope_name: { scope: 'WORK_ORDER', name: initial.to } },
      select: { id: true },
    });

    const row = await client.workOrder.create({ data: WorkOrderPrismaMapper.toCreateData(order, status.id) });
    await client.workOrderStatusChange.create({
      data: {
        workOrderId: row.id,
        fromStatusId: null,
        toStatusId: status.id,
        changedByUserId: initial.userId,
        changedAt: initial.at,
      },
    });
    return order.withId(row.id);
  }

  async findByQuoteItemIds(quoteItemIds: number[]): Promise<WorkOrder[]> {
    const rows = await this.clients.current().workOrder.findMany({
      where: { quoteItemId: { in: quoteItemIds } },
      include: WORK_ORDER_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => WorkOrderPrismaMapper.toDomain(row));
  }
}
