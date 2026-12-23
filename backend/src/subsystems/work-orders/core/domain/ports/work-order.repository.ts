import type { WorkOrder } from '../entities/work-order.entity';

export abstract class WorkOrderRepository {
  /**
   * Guarda una orden nueva con el primer cambio de su historial (RN49) y la devuelve con su número. Usa la
   * transacción en curso, si la hay.
   */
  abstract add(order: WorkOrder): Promise<WorkOrder>;

  /** Las órdenes de esos ítems de cotización; los ítems sin orden no figuran. */
  abstract findByQuoteItemIds(quoteItemIds: number[]): Promise<WorkOrder[]>;
}
