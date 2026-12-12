import { Link } from 'react-router'
import type { QuotationRequest } from '@/features/requests'
import { formatDate, fullName, REQUEST_STATUS_LABEL } from '../utils/format'
import { RequestDocuments } from './RequestDocuments'

interface RequestSectionProps {
  request: QuotationRequest
}

/** La sección "Solicitud COT-x" de la carga del borrador (prototipo). Solo lectura. */
export function RequestSection({ request }: RequestSectionProps) {
  const fields = [
    { label: 'Fábrica', value: request.factory.legalName },
    { label: 'Encargado cliente', value: fullName(request.manager) },
    { label: 'Fecha de solicitud', value: formatDate(request.requestDate) },
    { label: 'N.º de pedido', value: request.customerReference ?? 'Sin número' },
    { label: 'Estado de la solicitud', value: REQUEST_STATUS_LABEL[request.status] },
    { label: 'Asignada a', value: fullName(request.assignee) },
  ]

  return (
    <section className="card">
      <div className="quotation-card__head">
        <h2 className="card__title">Solicitud {request.code}</h2>
        {/* El detalle de la solicitud es de HU-13. */}
        <Link className="btn btn--secondary quotation-card__action" to={`/solicitudes/${request.id}`}>
          Ver solicitud
        </Link>
      </div>
      <div className="request-section__grid">
        {fields.map((field) => (
          <div key={field.label} className="field">
            <span className="field__label">{field.label}</span>
            <span className="field__value">{field.value}</span>
          </div>
        ))}
        <div className="field request-section__full">
          <span className="field__label">Descripción del trabajo</span>
          <p className="field__value field__value--text field__value--muted">{request.description}</p>
        </div>
      </div>
      <RequestDocuments
        documents={request.documents}
        tone="light"
        emptyText="La solicitud no tiene documentación adjunta."
      />
    </section>
  )
}
