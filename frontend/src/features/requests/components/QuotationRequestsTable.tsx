import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { EntityIcon, StatusBadge, Table } from '@/shared/components/ui'
import type { Column } from '@/shared/components/ui'
import { DOCUMENT_TYPES, type QuotationRequestSummary } from '../types/quotation-request'
import { formatDay } from '../utils/dates'
import { DOCUMENT_GROUP, fileCountLabel } from '../utils/documents'
import { requestPath } from '../utils/paths'
import { personFullName } from '../utils/requestDetail'
import { RequestStatusBadge } from './RequestStatusBadge'

interface QuotationRequestsTableProps {
  requests: QuotationRequestSummary[]
  /** Muestra la etiqueta "Ofertas vencidas": solo para quien cotiza (contrato §3.11). */
  showExpiredOffers?: boolean
  /** Qué mostrar si no hay filas: sin registros, sin resultados o error. */
  emptyState?: ReactNode
  /** Pie del listado (la paginación). */
  footer?: ReactNode
}

/** Listado de solicitudes, con las columnas del contrato vigente. Tocar una fila abre su detalle, igual que "Ver". */
export function QuotationRequestsTable({
  requests,
  showExpiredOffers = false,
  emptyState,
  footer,
}: QuotationRequestsTableProps) {
  const columns: Column<QuotationRequestSummary>[] = [
    { header: 'Solicitud', render: (r) => <b className="table__cell--mono">{r.code}</b> },
    {
      header: 'Cliente',
      render: (r) => (
        <span className="cell-stack">
          <span>
            {personFullName(r.manager)}
          </span>
          <span className="cell-icon cell-stack__sub">
            <EntityIcon name="fabrica" />
            <span className="cell-icon__text">{r.factory.legalName}</span>
          </span>
        </span>
      ),
    },
    {
      header: 'Descripción',
      render: (r) => (
        <>
          <span className="table__cell--clamp table__cell--desc" title={r.description}>
            {r.description}
          </span>
          {/* Solo en celular (contrato §3.11): el listado de escritorio no tiene columna de adjuntos. */}
          <span className="cell-stack__sub request-attachments">{attachmentsLabel(r)}</span>
        </>
      ),
    },
    {
      header: 'Asignada a',
      render: (r) => (
        <span className="table__cell--persona">
          {r.assignee.firstName} {r.assignee.lastName}
        </span>
      ),
    },
    {
      header: 'Estado',
      cellClassName: 'table__cell--tipos',
      render: (r) => (
        <>
          <RequestStatusBadge status={r.status} colored />
          {showExpiredOffers && r.expiredOffersWarning && <StatusBadge tone="peligro">Ofertas vencidas</StatusBadge>}
        </>
      ),
    },
    { header: 'Fecha', render: (r) => <span className="table__cell--fecha">{formatDay(r.requestDate)}</span> },
    {
      header: '',
      align: 'center',
      cellClassName: 'table__cell--acciones',
      render: (r) => (
        <Link className="link-btn table__ver" to={requestPath(r.id)}>
          Ver
        </Link>
      ),
    },
  ]

  return (
    <Table
      variant="cards"
      gridTemplate="90px minmax(130px,1fr) minmax(0,2.4fr) 130px 156px 90px 80px"
      rowHref={(r) => requestPath(r.id)}
      columns={columns}
      data={requests}
      rowKey={(r) => r.id}
      emptyState={emptyState}
      footer={footer}
    />
  )
}

/** "Planos: 2 archivos · Diseños 3D: 1 archivo"; vacío si no tiene. */
function attachmentsLabel(request: QuotationRequestSummary): string {
  return DOCUMENT_TYPES.filter((type) => request.documentCounts[type] > 0)
    .map((type) => `${DOCUMENT_GROUP[type].title}: ${fileCountLabel(request.documentCounts[type])}`)
    .join(' · ')
}
