import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { WorkOrderNotFound } from '../../domain/errors/work-order-not-found.error';
import { QuotedItemDetail, QuotedItemDirectory } from '../../domain/ports/quoted-item-directory.port';
import { StaffDirectory, StaffRef } from '../../domain/ports/staff-directory.port';
import { WorkOrderRepository } from '../../domain/ports/work-order.repository';
import type { WorkOrderStatusChange } from '../../domain/value-objects/work-order-status-change.vo';
import type { WorkOrderStatusCode } from '../../domain/value-objects/work-order-status.vo';
import type { WorkOrderListItem } from './list-work-orders.use-case';

export type WorkOrderHistoryEntry = {
  at: Date;
  from: WorkOrderStatusCode | null;
  to: WorkOrderStatusCode;
  actor: 'USER' | 'SYSTEM';
  user: StaffRef | null;
  reason: string | null;
};

export type WorkOrderDetail = WorkOrderListItem &
  Pick<QuotedItemDetail, 'itemType' | 'componentCount' | 'deliveryDays' | 'plannedSteps' | 'documents'> & {
    cancellationReason: string | null;
    history: WorkOrderHistoryEntry[];
  };

/** Consulta una orden de trabajo con su plan cotizado, sus archivos y su historial (CU-19). */
@Injectable()
export class GetWorkOrderDetail {
  constructor(
    private readonly orders: WorkOrderRepository,
    private readonly quotedItems: QuotedItemDirectory,
    private readonly staff: StaffDirectory,
    private readonly clock: ClockPort,
  ) {}

  async execute(workOrderId: number): Promise<WorkOrderDetail> {
    const order = await this.orders.findById(workOrderId);
    if (!order) {
      throw new WorkOrderNotFound(workOrderId);
    }
    const { itemId: _itemId, ...item } = await this.quotedItems.detail(order.getQuoteItemId());
    const history = await this.orders.history(workOrderId);

    return {
      ...item,
      id: order.getId() as number,
      status: order.getStatus().code,
      delayed: order.isDelayed(),
      delayedAt: order.getDelayedAt(),
      delayDays: order.delayDays(this.clock.today(), (instant) => this.clock.dateOf(instant)),
      agreedDeliveryDate: order.getAgreedDeliveryDate(),
      createdAt: order.getCreatedAt(),
      // El motivo de la cancelación vive en el historial: la orden no lo guarda aparte.
      cancellationReason: history.find((change) => change.getTo() === 'CANCELLED')?.getReason() ?? null,
      history: await this.entries(history),
    };
  }

  private async entries(history: WorkOrderStatusChange[]): Promise<WorkOrderHistoryEntry[]> {
    // Cada usuario se pide una sola vez, aunque figure en varios cambios.
    const users = new Map<number, StaffRef | null>();
    for (const change of history) {
      const userId = change.getUserId();
      if (userId !== null && !users.has(userId)) {
        users.set(userId, await this.staff.user(userId));
      }
    }

    return history.map((change) => {
      const userId = change.getUserId();
      return {
        at: change.getAt(),
        from: change.getFrom(),
        to: change.getTo(),
        actor: change.actor(),
        user: userId === null ? null : users.get(userId)!,
        reason: change.getReason(),
      };
    });
  }
}
