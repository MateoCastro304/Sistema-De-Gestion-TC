import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import type { WorkOrder } from '../../domain/entities/work-order.entity';
import { QuotedItemDirectory, QuotedItemSummary } from '../../domain/ports/quoted-item-directory.port';
import { WorkOrderFilter, WorkOrderRepository, WorkOrderSortDirection } from '../../domain/ports/work-order.repository';
import { WorkOrderStatus, WorkOrderStatusCode } from '../../domain/value-objects/work-order-status.vo';

export type ListWorkOrdersInput = {
  status?: WorkOrderStatusCode;
  delayed?: boolean;
  /** Texto de la descripción del trabajo. */
  search?: string;
  order?: WorkOrderSortDirection;
  page?: number;
  limit?: number;
};

export type WorkOrderListItem = Omit<QuotedItemSummary, 'itemId'> & {
  id: number;
  status: WorkOrderStatusCode;
  delayed: boolean;
  delayedAt: Date | null;
  /** `null` cuando todavía no está definido qué informar (ver `WorkOrder.delayDays`). */
  delayDays: number | null;
  agreedDeliveryDate: string;
  createdAt: Date;
};

export type WorkOrderListResult = {
  items: WorkOrderListItem[];
  total: number;
  page: number;
  limit: number;
  /** Indicadores sobre todas las órdenes. `delayed` suma las demoradas en cualquier estado abierto (RN38). */
  summary: { pendingMaterialPurchase: number; pendingConstruction: number; inConstruction: number; delayed: number };
};

/** Consulta las órdenes de trabajo (CU-19). */
@Injectable()
export class ListWorkOrders {
  constructor(
    private readonly orders: WorkOrderRepository,
    private readonly quotedItems: QuotedItemDirectory,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: ListWorkOrdersInput): Promise<WorkOrderListResult> {
    const { page = 1, limit = 20, order = 'desc' } = input;
    const summary = await this.summary();

    // El filtro por descripción es de `quoting`: se resuelve antes, para que la paginación salga bien.
    const search = input.search?.trim();
    const quoteItemIds = search ? await this.quotedItems.findIdsByDescription(search) : undefined;
    if (quoteItemIds?.length === 0) {
      return { items: [], total: 0, page, limit, summary };
    }

    const filter: WorkOrderFilter = {
      statuses: input.status ? [input.status] : WorkOrderStatus.visibleByDefaultCodes(),
      delay:
        input.delayed === undefined
          ? undefined
          : { countsAsDelayed: input.delayed, openStatuses: WorkOrderStatus.openCodes() },
      quoteItemIds,
    };
    const { orders, total } = await this.orders.search(filter, order, { page, limit });

    return { items: await this.items(orders), total, page, limit, summary };
  }

  /** Completa la página con los datos de sus ítems, pedidos de una sola vez. */
  private async items(orders: WorkOrder[]): Promise<WorkOrderListItem[]> {
    if (orders.length === 0) return [];

    const summaries = await this.quotedItems.summaries(orders.map((order) => order.getQuoteItemId()));
    const byItem = new Map(summaries.map((summary) => [summary.itemId, summary]));
    const today = this.clock.today();

    return orders.map((order) => {
      const { itemId: _itemId, ...item } = byItem.get(order.getQuoteItemId())!;
      return {
        ...item,
        id: order.getId(),
        status: order.getStatus().code,
        delayed: order.isDelayed(),
        delayedAt: order.getDelayedAt(),
        delayDays: order.delayDays(today),
        agreedDeliveryDate: order.getAgreedDeliveryDate(),
        createdAt: order.getCreatedAt(),
      };
    });
  }

  private async summary(): Promise<WorkOrderListResult['summary']> {
    const [counts, delayed] = await Promise.all([this.orders.countByStatus(), this.countDelayed()]);
    return {
      pendingMaterialPurchase: counts.get('PENDING_MATERIAL_PURCHASE') ?? 0,
      pendingConstruction: counts.get('PENDING_CONSTRUCTION') ?? 0,
      inConstruction: counts.get('IN_CONSTRUCTION') ?? 0,
      delayed,
    };
  }

  /** El total de una búsqueda propia, sin los filtros del pedido; la página de una sola orden se descarta. */
  private async countDelayed(): Promise<number> {
    const openStatuses = WorkOrderStatus.openCodes();
    const { total } = await this.orders.search(
      { statuses: openStatuses, delay: { countsAsDelayed: true, openStatuses } },
      'asc',
      { page: 1, limit: 1 },
    );
    return total;
  }
}
