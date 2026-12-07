import type { ReactNode } from 'react'
import { Badge, EntityIcon, Table, ValueOrDash } from '@/shared/components/ui'
import type { BadgeVariant, Column } from '@/shared/components/ui'
import {
  DOCUMENT_TYPES,
  REQUEST_STATUS_LABEL,
  type QuotationRequestStatus,
  type QuotationRequestSummary,
} from '../types/quotation-request'
import { formatDay } from '../utils/dates'
import { DOCUMENT_GROUP, fileCountLabel } from '../utils/documents'

/** Los colores del estado del prototipo (`EST_SOL`). */
const STATUS_VARIANT: Record<QuotationRequestStatus, BadgeVariant> = {
  PENDING: 'ambar',
  IN_QUOTATION: 'azul',
  CONCLUDED: 'verde',
  DISMISSED: 'neutral',
}

interface QuotationRequestsTableProps {
  requests: QuotationRequestSummary[]
  /** Qué mostrar si no hay filas: sin registros, sin resultados o error. */
  emptyState?: ReactNode
  /** Pie del listado (la paginación). */
  footer?: ReactNode
}

/**
 * Listado de solicitudes con las columnas del prototipo. El detalle de la
 * solicitud es de otra historia: las filas no llevan a ningún lado todavía.
 */
export function QuotationRequestsTable({ requests, emptyState, footer }: QuotationRequestsTableProps) {
  const columns: Column<QuotationRequestSummary>[] = [
    { header: 'Solicitud', render: (r) => <b className="table__cell--mono">{r.code}</b> },
    { header: 'Fecha', render: (r) => <span className="table__cell--mono">{formatDay(r.requestDate)}</span> },
    {
      header: 'Cliente',
      render: (r) => (
        <span className="cell-stack">
          <span>
            {r.manager.firstName} {r.manager.lastName}
          </span>
          <span className="cell-icon cell-stack__sub">
            <EntityIcon name="fabrica" />
            <span className="cell-icon__text">{r.factory.legalName}</span>
          </span>
        </span>
      ),
    },
    { header: 'N.º de pedido', render: (r) => <ValueOrDash value={r.customerReference} /> },
    {
      header: 'Descripción',
      render: (r) => (
        <span className="table__cell--clamp" title={r.description}>
          {r.description}
        </span>
      ),
    },
    { header: 'Adjuntos', render: (r) => <span>{attachmentsLabel(r)}</span> },
    {
      header: 'Asignada a',
      render: (r) => (
        <span>
          {r.assignee.firstName} {r.assignee.lastName}
        </span>
      ),
    },
    {
      header: 'Estado',
      render: (r) => <Badge variant={STATUS_VARIANT[r.status]}>{REQUEST_STATUS_LABEL[r.status]}</Badge>,
    },
  ]

  return (
    <Table
      columns={columns}
      data={requests}
      rowKey={(r) => r.id}
      emptyState={emptyState}
      footer={footer}
    />
  )
}

/** "Planos: 2 archivos · Diseños 3D: 1 archivo", o "Sin archivos". */
function attachmentsLabel(request: QuotationRequestSummary): string {
  const parts = DOCUMENT_TYPES.filter((type) => request.documentCounts[type] > 0).map(
    (type) => `${DOCUMENT_GROUP[type].title}: ${fileCountLabel(request.documentCounts[type])}`,
  )
  return parts.length > 0 ? parts.join(' · ') : 'Sin archivos'
}
