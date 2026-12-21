import { WORK_ORDER_STATUS_LABEL, type WorkOrderStatus } from '@/domain/workOrders'
import { Badge, type BadgeVariant } from '@/shared/components/ui'
import type { WorkOrder } from '../types/work-order'
import { delayLabel, showsAsDelayed } from '../utils/delay'

/** Los colores del estado del prototipo (`EST_OT`). */
const STATUS_VARIANT: Record<WorkOrderStatus, BadgeVariant> = {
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
 */
export function WorkOrderStatusBadges({ workOrder }: { workOrder: Pick<WorkOrder, 'status' | 'delayed' | 'delayDays'> }) {
  return (
    <span className="badge-group">
      <Badge variant={STATUS_VARIANT[workOrder.status]}>{WORK_ORDER_STATUS_LABEL[workOrder.status]}</Badge>
      {showsAsDelayed(workOrder) && <Badge variant="peligro">{delayLabel(workOrder.delayDays)}</Badge>}
    </span>
  )
}
