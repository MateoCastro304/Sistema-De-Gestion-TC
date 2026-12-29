import { WORK_ORDER_STATUS_LABEL, WORK_ORDER_STATUS_TONE } from '@/domain/workOrders'
import { cn } from '@/shared/lib/cn'
import type { WorkOrder } from '../types/work-order'
import { delayLabel, showsAsDelayed } from '../utils/delay'

/**
 * El estado de la OT y, si está demorada en un estado abierto, la marca
 * "Demorada · N días de atraso" al lado: la demora no cambia el estado (RN38).
 * Son las etiquetas de estado del prototipo (`status-badge`), con un color
 * por tono; el espacio entre las dos lo pone el CSS.
 */
export function WorkOrderStatusBadges({ workOrder }: { workOrder: Pick<WorkOrder, 'status' | 'delayed' | 'delayDays'> }) {
  return (
    <>
      <span className={cn('status-badge', `status-badge--${WORK_ORDER_STATUS_TONE[workOrder.status]}`)}>
        {WORK_ORDER_STATUS_LABEL[workOrder.status]}
      </span>
      {showsAsDelayed(workOrder) && (
        <span className="status-badge status-badge--peligro">{delayLabel(workOrder.delayDays)}</span>
      )}
    </>
  )
}
