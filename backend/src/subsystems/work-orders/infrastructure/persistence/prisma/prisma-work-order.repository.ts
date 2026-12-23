import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { WorkOrder } from '../../../core/domain/entities/work-order.entity';
import type { WorkOrderStatusCode } from '../../../core/domain/value-objects/work-order-status.vo';
import { WorkOrderRepository } from '../../../core/domain/ports/work-order.repository';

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

    const row = await client.workOrder.create({
      data: {
        quoteItemId: order.getQuoteItemId(),
        statusId: status.id,
        agreedDeliveryDate: new Date(`${order.getAgreedDeliveryDate()}T00:00:00.000Z`),
        createdAt: initial.at,
      },
    });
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
      include: { status: { select: { name: true } } },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) =>
      WorkOrder.reconstruct({
        id: row.id,
        quoteItemId: row.quoteItemId,
        status: row.status.name as WorkOrderStatusCode,
        agreedDeliveryDate: row.agreedDeliveryDate.toISOString().slice(0, 10),
        createdAt: row.createdAt,
        delayedAt: row.delayedAt,
      }),
    );
  }
}
