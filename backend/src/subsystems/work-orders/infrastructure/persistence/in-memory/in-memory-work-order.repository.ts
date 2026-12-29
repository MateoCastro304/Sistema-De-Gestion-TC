import { WorkOrder, WorkOrderSnapshot } from '../../../core/domain/entities/work-order.entity';
import {
  WorkOrderFilter,
  WorkOrderRepository,
  WorkOrderSortDirection,
} from '../../../core/domain/ports/work-order.repository';
import {
  WorkOrderStatusChange,
  WorkOrderStatusChangeSnapshot,
} from '../../../core/domain/value-objects/work-order-status-change.vo';
import { WorkOrderStatus, WorkOrderStatusCode } from '../../../core/domain/value-objects/work-order-status.vo';

/** Órdenes en memoria. Numera desde OT-0051 las que se crean, y filtra, ordena y pagina como promete el puerto. */
export class InMemoryWorkOrderRepository extends WorkOrderRepository {
  private readonly orders = new Map<number, WorkOrderSnapshot>();
  private readonly changes = new Map<number, WorkOrderStatusChange[]>();
  private nextId = 51;

  async add(order: WorkOrder): Promise<WorkOrder> {
    const saved = order.withId(this.nextId++);
    const id = saved.getId() as number;
    this.orders.set(id, {
      id,
      quoteItemId: saved.getQuoteItemId(),
      status: saved.getStatus().code,
      agreedDeliveryDate: saved.getAgreedDeliveryDate(),
      delayedAt: saved.getDelayedAt(),
      frozenAt: saved.getFrozenAt(),
      createdAt: saved.getCreatedAt(),
    });
    this.changes.set(id, [order.initialChange()]);
    return saved;
  }

  async findByQuoteItemIds(quoteItemIds: number[]): Promise<WorkOrder[]> {
    return [...this.orders.values()]
      .filter((snapshot) => quoteItemIds.includes(snapshot.quoteItemId))
      .map((snapshot) => WorkOrder.reconstruct(snapshot));
  }

  /** Deja guardada una orden que ya existía, en cualquier estado. */
  seed(overrides: Partial<WorkOrderSnapshot> = {}): WorkOrderSnapshot {
    const id = overrides.id ?? this.orders.size + 1;
    const snapshot: WorkOrderSnapshot = {
      id,
      quoteItemId: id,
      status: 'PENDING_CONSTRUCTION',
      agreedDeliveryDate: '2026-12-28',
      delayedAt: null,
      frozenAt: null,
      createdAt: new Date('2026-12-14T13:20:00.000Z'),
      ...overrides,
    };
    this.orders.set(id, snapshot);
    return snapshot;
  }

  addChange(workOrderId: number, overrides: Partial<WorkOrderStatusChangeSnapshot> = {}): void {
    const change = WorkOrderStatusChange.reconstruct({
      at: new Date('2026-12-14T13:20:00.000Z'),
      from: null,
      to: 'PENDING_CONSTRUCTION',
      userId: 2,
      reason: null,
      ...overrides,
    });
    this.changes.set(workOrderId, [...(this.changes.get(workOrderId) ?? []), change]);
  }

  async search(filter: WorkOrderFilter, order: WorkOrderSortDirection, page: { page: number; limit: number }) {
    const sign = order === 'asc' ? 1 : -1;
    const matching = [...this.orders.values()]
      .filter((snapshot) => InMemoryWorkOrderRepository.matches(snapshot, filter))
      .sort((a, b) => sign * (a.createdAt.getTime() - b.createdAt.getTime() || a.id - b.id));
    const start = (page.page - 1) * page.limit;
    return {
      orders: matching.slice(start, start + page.limit).map((snapshot) => WorkOrder.reconstruct(snapshot)),
      total: matching.length,
    };
  }

  async countByStatus(): Promise<Map<WorkOrderStatusCode, number>> {
    const counts = new Map<WorkOrderStatusCode, number>();
    for (const { status } of this.orders.values()) {
      counts.set(status, (counts.get(status) ?? 0) + 1);
    }
    return counts;
  }

  async findById(id: number): Promise<WorkOrder | null> {
    const snapshot = this.orders.get(id);
    return snapshot ? WorkOrder.reconstruct(snapshot) : null;
  }

  async history(workOrderId: number): Promise<WorkOrderStatusChange[]> {
    return [...(this.changes.get(workOrderId) ?? [])].sort((a, b) => a.getAt().getTime() - b.getAt().getTime());
  }

  async findIdsToMarkDelayed(today: string): Promise<number[]> {
    return [...this.orders.values()]
      .filter((snapshot) => InMemoryWorkOrderRepository.canBeMarked(snapshot) && snapshot.agreedDeliveryDate < today)
      .map(({ id }) => id)
      .sort((a, b) => a - b);
  }

  async saveDelayMark(order: WorkOrder): Promise<boolean> {
    const snapshot = this.orders.get(order.getId() as number);
    if (!snapshot || !InMemoryWorkOrderRepository.canBeMarked(snapshot)) return false;
    this.orders.set(snapshot.id, { ...snapshot, delayedAt: order.getDelayedAt() });
    return true;
  }

  private static canBeMarked(snapshot: WorkOrderSnapshot): boolean {
    return snapshot.delayedAt === null && WorkOrderStatus.of(snapshot.status).isOpen();
  }

  private static matches(snapshot: WorkOrderSnapshot, filter: WorkOrderFilter): boolean {
    if (!filter.statuses.includes(snapshot.status)) return false;
    if (filter.quoteItemIds && !filter.quoteItemIds.includes(snapshot.quoteItemId)) return false;
    if (!filter.delay) return true;

    const countsAsDelayed = snapshot.delayedAt !== null && filter.delay.openStatuses.includes(snapshot.status);
    return countsAsDelayed === filter.delay.countsAsDelayed;
  }
}
