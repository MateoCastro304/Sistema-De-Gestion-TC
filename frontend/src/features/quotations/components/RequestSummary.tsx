import type { QuotationRequest } from '@/features/requests'
import { formatDate, fullName } from '../utils/format'
import { RequestDocuments } from './RequestDocuments'

interface RequestSummaryProps {
  request: QuotationRequest
}

/**
 * El costado oscuro "Solicitud" de "Cotizar" (CU-14, paso 2): los datos y la
 * documentación de la solicitud, para cotizar mirándolos. Solo lectura.
 */
export function RequestSummary({ request }: RequestSummaryProps) {
  const rows = [
    { label: 'Número', value: request.code },
    { label: 'Fecha', value: formatDate(request.requestDate) },
    { label: 'Fábrica', value: request.factory.legalName },
    { label: 'Encargado cliente', value: fullName(request.manager) },
    { label: 'N.º de pedido', value: request.customerReference ?? 'Sin número de pedido' },
    { label: 'Asignada a', value: fullName(request.assignee) },
  ]

  return (
    <aside className="detail-aside">
      <section className="card card--dark request-summary">
        <h2 className="card__title">Solicitud</h2>

        <div className="request-summary__rows">
          {rows.map((row) => (
            <div key={row.label} className="request-summary__row">
              <span>{row.label}</span>
              <strong>{row.value}</strong>
            </div>
          ))}
        </div>

        <span className="request-summary__divider" aria-hidden="true" />

        <div className="request-summary__block">
          <span className="request-summary__label">Descripción del trabajo</span>
          <p className="request-summary__text">{request.description}</p>
        </div>

        <div className="request-summary__block">
          <span className="request-summary__label">Documentación</span>
          <RequestDocuments documents={request.documents} tone="dark" emptyText="Sin documentación adjunta." />
        </div>
      </section>
    </aside>
  )
}
