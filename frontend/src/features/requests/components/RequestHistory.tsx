import type { QuotationRequest } from '../types/request'
import { historyLines } from '../utils/requestDetail'

/** Tarjeta "Historial": los cambios de la solicitud y de sus cotizaciones, del más antiguo al más reciente. */
export function RequestHistory({ request }: { request: QuotationRequest }) {
  const lines = historyLines(request)
  return (
    <section className="card">
      <div className="quotation-card__head">
        <h2 className="card__title">Historial</h2>
      </div>
      {lines.length === 0 && <p className="field__value field__value--muted">Sin cambios registrados</p>}
      <ul className="history-list">
        {lines.map((line, index) => (
          // El historial solo crece por el final: la posición identifica a cada cambio.
          <li key={index} className="history-list__item">
            <span className="history-list__when">{line.when}</span>
            <span className="history-list__what">
              <strong>{line.what}</strong> · {line.who}
            </span>
            {line.note && <span className="history-list__note">{line.note}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}
