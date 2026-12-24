import { formatDateTime } from '@/shared/lib/dates'
import type { QuotationHistoryEntry } from '../types/quotation'
import { fullName, QUOTATION_STATUS } from '../utils/format'

/**
 * "Historial de estados" de la cotización, del cambio más reciente al más
 * antiguo (prototipo; la API los manda al revés). Sin cambios no se muestra.
 */
export function QuotationHistory({ history }: { history: QuotationHistoryEntry[] }) {
  if (history.length === 0) return null

  return (
    <section className="card" aria-labelledby="quotation-history-title">
      <div className="quotation-card__head">
        <h2 id="quotation-history-title" className="card__title">
          Historial de estados
        </h2>
      </div>
      <ul className="history-list">
        {[...history].reverse().map((entry) => (
          <li key={`${entry.at}-${entry.to}`} className="history-list__item">
            <span className="history-list__when">{formatDateTime(entry.at)}</span>
            <span className="history-list__what">
              <strong>
                {entry.from && `${QUOTATION_STATUS[entry.from].label} → `}
                {QUOTATION_STATUS[entry.to].label}
              </strong>{' '}
              · {entry.user ? fullName(entry.user) : 'Sistema (control diario)'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
