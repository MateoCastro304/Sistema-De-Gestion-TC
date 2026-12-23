import { WorkOrder, WorkOrderInitialChange } from '../../../core/domain/entities/work-order.entity';
import { WorkOrderRepository } from '../../../core/domain/ports/work-order.repository';

/** Fake para los tests unitarios: numera desde OT-0051 y guarda el historial de cada orden. */
export class InMemoryWorkOrderRepository extends WorkOrderRepository {
  readonly orders: WorkOrder[] = [];
  /** El primer cambio del historial de cada orden, por número. */
  readonly initialChanges = new Map<number, WorkOrderInitialChange>();
  private nextId = 51;

  add(order: WorkOrder): Promise<WorkOrder> {
    const saved = order.withId(this.nextId++);
    this.orders.push(saved);
    this.initialChanges.set(saved.getId() as number, order.initialChange());
    return Promise.resolve(saved);
  }

  findByQuoteItemIds(quoteItemIds: number[]): Promise<WorkOrder[]> {
    return Promise.resolve(this.orders.filter((order) => quoteItemIds.includes(order.getQuoteItemId())));
  }
}
