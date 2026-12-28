import { Link, useNavigate } from 'react-router'
import { Badge, Button, Table, ValueOrDash } from '@/shared/components/ui'
import type { Column } from '@/shared/components/ui'
import type { QuotationRequest, RequestQuotationSummary } from '../types/request'
import {
  expiryLabel,
  finalPriceLabel,
  isOpen,
  itemCountLabel,
  personFullName,
  QUOTATION_STATUS,
} from '../utils/requestDetail'

const COLUMNS: Column<RequestQuotationSummary>[] = [
  { header: 'Número', render: (q) => <b className="table__cell--mono">{q.code}</b> },
  {
    header: 'Estado',
    render: (q) => <Badge variant={QUOTATION_STATUS[q.status].variant}>{QUOTATION_STATUS[q.status].label}</Badge>,
  },
  { header: 'Responsable', render: (q) => personFullName(q.responsible) },
  { header: 'Ítems', render: (q) => itemCountLabel(q.itemCount) },
  { header: 'Precio final', render: (q) => <b>{finalPriceLabel(q)}</b> },
  { header: 'Vencimiento', render: (q) => <ValueOrDash value={expiryLabel(q)} className="table__cell--mono" /> },
  {
    header: '',
    render: (q) => (
      <Link className="link-btn" to={`/cotizaciones/${q.id}`}>
        Ver
      </Link>
    ),
  },
]

interface RequestQuotationsProps {
  request: QuotationRequest
  /** Crea cotizaciones (EC). */
  canQuote: boolean
}

/** Tarjeta "Cotizaciones": las de la solicitud, por número, y el acceso para crear otra. */
export function RequestQuotations({ request, canQuote }: RequestQuotationsProps) {
  const navigate = useNavigate()
  const { quotations } = request
  const open = isOpen(request.status)

  return (
    <section className="card request-quotations">
      <div className="quotation-card__head">
        <h2 className="card__title">Cotizaciones</h2>
        {canQuote && open && (
          <Button
            variant="secondary"
            className="quotation-card__action"
            onClick={() => void navigate(`/cotizar/${request.id}`)}
          >
            {quotations.length > 0 ? '+ Nueva cotización' : 'Cotizar'}
          </Button>
        )}
      </div>
      {quotations.length > 0 ? (
        <Table columns={COLUMNS} data={quotations} rowKey={(q) => q.id} />
      ) : (
        <p className="field__value field__value--muted">
          {open
            ? 'Todavía no tiene cotizaciones. La primera se crea cuando un Encargado de Cotización la cotiza.'
            : 'No tiene cotizaciones.'}
        </p>
      )}
    </section>
  )
}
