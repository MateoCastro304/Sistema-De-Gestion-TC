import { WORK_ORDER_STATUS_LABEL } from '@/domain/workOrders'
import type { Part } from '@/features/parts'
import { cn } from '@/shared/lib/cn'
import type { WorkOrderDetail } from '../types/work-order'
import { formatWeekdayDay } from '../utils/dates'

/** "P-450 rev. A" o "OXY-0001", como en el prototipo (`pzLabel`). */
function partLabel(part: Part): string {
  if (!part.drawingNumber) return part.internalCode ?? ''
  return `${part.drawingNumber}${part.revision ? ` rev. ${part.revision}` : ''}${part.variant ? ' · variante' : ''}`
}

const cordobaDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Cordoba' })

/** El día de una fecha con hora (UTC), en la hora de Córdoba: `AAAA-MM-DD`. */
const dayInCordoba = (iso: string) => cordobaDay.format(new Date(iso))

const ITEM_TYPE_LABEL = { ASSEMBLY: 'conjunto', REPAIR: 'reparación' } as const

/** "Eje de transmisión", o "Reductor (conjunto con 3 componentes)" (contrato §3.17, `itemType`). */
function workDescription(workOrder: WorkOrderDetail): string {
  if (workOrder.itemType === 'SINGLE_PART') return workOrder.description
  return `${workOrder.description} (${ITEM_TYPE_LABEL[workOrder.itemType]} con ${workOrder.componentCount} componentes)`
}

/** "Datos de la orden" (escenario 10), con los rótulos del prototipo. Sin importes (escenario 11). */
export function WorkOrderData({ workOrder }: { workOrder: WorkOrderDetail }) {
  const fields = [
    { label: 'Número', value: workOrder.code },
    { label: 'Estado', value: WORK_ORDER_STATUS_LABEL[workOrder.status] },
    { label: 'Cotización de origen', value: `${workOrder.quotation.code} · ítem ${workOrder.quotation.itemPosition}` },
    {
      label: 'Cliente',
      value: `${workOrder.factory.legalName} · ${workOrder.manager.firstName} ${workOrder.manager.lastName}`,
    },
    { label: 'Pieza', value: `${partLabel(workOrder.part)} · ${workOrder.part.name}` },
    { label: 'Cantidad', value: workOrder.quantity === 1 ? '1 pieza' : `${workOrder.quantity} piezas` },
    { label: 'Alta de la orden', value: formatWeekdayDay(dayInCordoba(workOrder.createdAt)) },
    { label: 'Entrega pactada', value: formatWeekdayDay(workOrder.agreedDeliveryDate) },
    { label: 'Plazo cotizado', value: `${workOrder.deliveryDays} días hábiles` },
    { label: 'Descripción del trabajo', value: workDescription(workOrder), full: true },
  ]

  return (
    <section className="card">
      <h2 className="card__title">Datos de la orden</h2>
      <div className="card__grid card__grid--3">
        {fields.map((field) => (
          <div key={field.label} className={cn('field', field.full && 'card__full')}>
            <span className="field__label">{field.label}</span>
            <span className="field__value">{field.value}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
