import type { WorkOrder } from '../entities/work-order.entity';
import type { WorkOrderStatusChange } from '../value-objects/work-order-status-change.vo';
import type { WorkOrderStatusCode } from '../value-objects/work-order-status.vo';

export type WorkOrderFilter = {
  statuses: WorkOrderStatusCode[];
  /**
   * `countsAsDelayed: true` deja las que tienen la marca y están en uno de `openStatuses`; `false`, todas las
   * demás. Sin `delay`, no filtra por demora.
   */
  delay?: { countsAsDelayed: boolean; openStatuses: WorkOrderStatusCode[] };
  /** Solo las de estos ítems cotizados. */
  quoteItemIds?: number[];
};

export type WorkOrderSortDirection = 'asc' | 'desc';

export abstract class WorkOrderRepository {
  /**
   * Guarda una orden nueva con el primer cambio de su historial (RN49) y la devuelve con su número. Usa la
   * transacción en curso, si la hay.
   */
  abstract add(order: WorkOrder): Promise<WorkOrder>;

  /** Las órdenes de esos ítems de cotización; los ítems sin orden no figuran. */
  abstract findByQuoteItemIds(quoteItemIds: number[]): Promise<WorkOrder[]>;

  /**
   * Aplica todos los filtros y recién después pagina; `total` cuenta las de todas las páginas. Ordena por alta y,
   * a igual alta, por número de OT (el `id`), ambos en el sentido pedido.
   */
  abstract search(
    filter: WorkOrderFilter,
    order: WorkOrderSortDirection,
    page: { page: number; limit: number },
  ): Promise<{ orders: WorkOrder[]; total: number }>;

  /** Cuántas órdenes hay en cada estado, entre todas. Un estado sin órdenes puede no estar. */
  abstract countByStatus(): Promise<Map<WorkOrderStatusCode, number>>;

  abstract findById(id: number): Promise<WorkOrder | null>;

  /** Los ids de las órdenes en un estado abierto, sin la marca y con la entrega pactada anterior a `today`. */
  abstract findIdsToMarkDelayed(today: string): Promise<number[]>;

  /**
   * Guarda la marca de demorada en un solo paso: solo si la orden sigue sin marca y en un estado abierto. Devuelve si
   * escribió. Usa la transacción en curso, si la hay.
   */
  abstract saveDelayMark(order: WorkOrder): Promise<boolean>;

  /** Los cambios de estado de la orden, del más antiguo al más reciente. */
  abstract history(workOrderId: number): Promise<WorkOrderStatusChange[]>;
}
