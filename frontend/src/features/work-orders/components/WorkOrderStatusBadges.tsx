import { WORK_ORDER_STATUS_LABEL, type WorkOrderStatus } from '@/domain/workOrders'
import { cn } from '@/shared/lib/cn'
import type { WorkOrder } from '../types/work-order'
import { delayLabel, showsAsDelayed } from '../utils/delay'

type StatusTone = 'ambar' | 'azul' | 'verde' | 'neutral'

/** Los colores del estado del prototipo (`EST_OT`). */
const STATUS_TONE: Record<WorkOrderStatus, StatusTone> = {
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
 * El estado de la OT y, si está demorada en un estado abierto, la marca
 * "Demorada · N días de atraso" al lado: la demora no cambia el estado (RN38).
 * Son las etiquetas de estado del prototipo (`status-badge`), con un color
 * por tono; el espacio entre las dos lo pone el CSS.
 */
export function WorkOrderStatusBadges({ workOrder }: { workOrder: Pick<WorkOrder, 'status' | 'delayed' | 'delayDays'> }) {
  return (
    <>
      <span className={cn('status-badge', `status-badge--${STATUS_TONE[workOrder.status]}`)}>
        {WORK_ORDER_STATUS_LABEL[workOrder.status]}
      </span>
      {showsAsDelayed(workOrder) && (
        <span className="status-badge status-badge--peligro">{delayLabel(workOrder.delayDays)}</span>
      )}
    </>
  )
}
