/**
 * Estados de una orden de trabajo (contrato vigente, §2 `WorkOrderStatus`;
 * RN37). Los usan la cotización (la OT de cada ítem adjudicado) y la consulta
 * de órdenes de trabajo (CU-19).
 */

/** En el orden en que avanza el trabajo, que es el de la tabla del contrato. */
export const WORK_ORDER_STATUSES = [
  'PENDING_MATERIAL_PURCHASE',
  'MATERIAL_ORDERED',
  'PENDING_CONSTRUCTION',
  'IN_CONSTRUCTION',
  'FINISHED',
  'DELIVERED',
  'INVOICED',
  'CANCELLED',
] as const

export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number]

/** El rótulo de cada estado (contrato §2, el mismo del prototipo). */
export const WORK_ORDER_STATUS_LABEL: Record<WorkOrderStatus, string> = {
  PENDING_MATERIAL_PURCHASE: 'Pendiente de compra de material',
  MATERIAL_ORDERED: 'Material pedido',
  PENDING_CONSTRUCTION: 'Pendiente de construcción',
  IN_CONSTRUCTION: 'En construcción',
  FINISHED: 'Finalizado',
  DELIVERED: 'Entregado',
  INVOICED: 'Facturado',
  CANCELLED: 'Cancelado',
}

/** El color de la etiqueta de cada estado (`status-badge--*`; prototipo, `EST_OT`). */
export const WORK_ORDER_STATUS_TONE: Record<WorkOrderStatus, 'ambar' | 'azul' | 'verde' | 'neutral'> = {
  PENDING_MATERIAL_PURCHASE: 'ambar',
  MATERIAL_ORDERED: 'ambar',
  PENDING_CONSTRUCTION: 'azul',
  IN_CONSTRUCTION: 'azul',
  FINISHED: 'verde',
  DELIVERED: 'verde',
  INVOICED: 'neutral',
  CANCELLED: 'neutral',
}

/**
 * Los cuatro estados abiertos: en ellos el control diario marca la demora y
 * solo en ellos se muestra "Demorada" (RN38; contrato §3.17).
 */
export const OPEN_WORK_ORDER_STATUSES: readonly WorkOrderStatus[] = [
  'PENDING_MATERIAL_PURCHASE',
  'MATERIAL_ORDERED',
  'PENDING_CONSTRUCTION',
  'IN_CONSTRUCTION',
]

/** La OT está en uno de los cuatro estados abiertos. */
export function isOpenWorkOrder(status: WorkOrderStatus): boolean {
  return OPEN_WORK_ORDER_STATUSES.includes(status)
}
