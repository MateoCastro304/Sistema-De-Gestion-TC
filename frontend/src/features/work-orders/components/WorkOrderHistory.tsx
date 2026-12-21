import { WORK_ORDER_STATUS_LABEL } from '@/domain/workOrders'
import { formatDateTime } from '@/shared/lib/dates'
import type { WorkOrderDetail } from '../types/work-order'

interface HistoryLine {
  at: string
  what: string
  who: string
}

const SYSTEM = 'Sistema (control diario)'

/**
 * "Historial": los cambios de estado y la marca de demorada del control
 * diario, del más reciente al más antiguo (prototipo).
 */
export function WorkOrderHistory({ workOrder }: { workOrder: WorkOrderDetail }) {
  const lines: HistoryLine[] = workOrder.history.map((entry) => ({
    at: entry.at,
    what: entry.from
      ? `${WORK_ORDER_STATUS_LABEL[entry.from]} → ${WORK_ORDER_STATUS_LABEL[entry.to]}`
      : `Creada en ${WORK_ORDER_STATUS_LABEL[entry.to]}`,
    who: entry.user ? `${entry.user.firstName} ${entry.user.lastName}` : SYSTEM,
  }))
  if (workOrder.delayedAt) lines.push({ at: workOrder.delayedAt, what: 'Marcada como demorada', who: SYSTEM })
  lines.sort((a, b) => b.at.localeCompare(a.at))

  return (
    <section className="card">
      <h2 className="card__title">Historial</h2>
      <ul className="history-list">
        {lines.map((line) => (
          <li key={`${line.at}-${line.what}`} className="history-list__item">
            <span className="history-list__when">{formatDateTime(line.at)}</span>
            <span className="history-list__what">
              <strong>{line.what}</strong> · {line.who}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
