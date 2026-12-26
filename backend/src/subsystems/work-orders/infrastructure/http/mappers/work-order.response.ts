import type {
  WorkOrderDetail,
  WorkOrderHistoryEntry,
} from '../../../core/application/use-cases/get-work-order-detail.use-case';
import type {
  WorkOrderListItem,
  WorkOrderListResult,
} from '../../../core/application/use-cases/list-work-orders.use-case';
import { WorkOrder } from '../../../core/domain/entities/work-order.entity';

/** De la consulta de órdenes de trabajo al recurso del contrato (§3.17). Nada de lo que viaja trae importes. */
export class WorkOrderResponse {
  static list(result: WorkOrderListResult) {
    return {
      items: result.items.map((item) => WorkOrderResponse.item(item)),
      total: result.total,
      page: result.page,
      limit: result.limit,
      summary: result.summary,
    };
  }

  static detail(detail: WorkOrderDetail) {
    return {
      ...WorkOrderResponse.item(detail),
      itemType: detail.itemType,
      componentCount: detail.componentCount,
      deliveryDays: detail.deliveryDays,
      plannedSteps: detail.plannedSteps,
      documents: detail.documents,
      cancellationReason: detail.cancellationReason,
      history: detail.history.map((entry) => WorkOrderResponse.historyEntry(entry)),
    };
  }

  private static item(item: WorkOrderListItem) {
    return {
      id: item.id,
      code: WorkOrder.codeOf(item.id),
      status: item.status,
      delayed: item.delayed,
      delayedAt: item.delayedAt,
      delayDays: item.delayDays,
      description: item.description,
      quantity: item.quantity,
      agreedDeliveryDate: item.agreedDeliveryDate,
      createdAt: item.createdAt,
      quotation: item.quotation,
      factory: item.factory,
      manager: item.manager,
      part: item.part,
    };
  }

  private static historyEntry(entry: WorkOrderHistoryEntry) {
    return {
      at: entry.at,
      from: entry.from,
      to: entry.to,
      actor: entry.actor,
      user: entry.user,
      reason: entry.reason,
    };
  }
}
