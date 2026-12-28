import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { EntityIcon, StatusBadge, Table, ValueOrDash } from '@/shared/components/ui'
import type { Column } from '@/shared/components/ui'
import type { QuotationListItem } from '../types/quotation'
import { formatAmount, formatDate, fullName, QUOTATION_STATUS } from '../utils/format'
import { quotationPath } from '../utils/paths'

interface QuotationsTableProps {
  quotations: QuotationListItem[]
  /** Qué mostrar si no hay filas: sin resultados o error. */
  emptyState?: ReactNode
  /** Pie del listado (la paginación). */
  footer?: ReactNode
}

/**
 * Listado de cotizaciones con las columnas del prototipo V4.0 (número,
 * cliente, descripción, fecha de solicitud, estado, responsable) y, por el
 * contrato (D-120), el precio final en la moneda de la cotización. Tocar la
 * fila o "Ver" abre el detalle.
 */
export function QuotationsTable({ quotations, emptyState, footer }: QuotationsTableProps) {
  const columns: Column<QuotationListItem>[] = [
    { header: 'Número', render: (q) => <b className="table__cell--mono">{q.code}</b> },
    {
      header: 'Cliente',
      render: (q) => (
        <span className="cell-stack">
          <span>{fullName(q.manager)}</span>
          <span className="cell-icon cell-stack__sub">
            <EntityIcon name="fabrica" />
            <span className="cell-icon__text">{q.factory.legalName}</span>
          </span>
        </span>
      ),
    },
    {
      header: 'Descripción',
      render: (q) => (
        <span className="table__cell--clamp" title={q.request.description}>
          {q.request.description}
        </span>
      ),
    },
    {
      header: 'Fecha de solicitud',
      render: (q) => <span className="table__cell--mono">{formatDate(q.request.requestDate)}</span>,
    },
    {
      header: 'Estado',
      render: (q) => <StatusBadge tone={QUOTATION_STATUS[q.status].variant}>{QUOTATION_STATUS[q.status].label}</StatusBadge>,
    },
    { header: 'Responsable', render: (q) => <span>{fullName(q.responsible)}</span> },
    {
      header: 'Precio final',
      render: (q) => (
        // Sin ítems todavía no hay precio: queda el guion.
        <ValueOrDash value={q.finalPrice === null ? null : formatAmount(q.currency, q.finalPrice)} />
      ),
    },
    {
      header: '',
      align: 'center',
      cellClassName: 'table__cell--fin',
      render: (q) => (
        <Link className="link-btn" to={quotationPath(q.id)} aria-label={`Ver la cotización ${q.code}`}>
          Ver
        </Link>
      ),
    },
  ]

  return (
    <Table
      variant="cards"
      gridTemplate="120px minmax(0,1.1fr) minmax(0,2fr) 120px 190px 140px 130px 72px"
      // Tocar la fila abre el detalle, igual que "Ver".
      rowHref={(q) => quotationPath(q.id)}
      columns={columns}
      data={quotations}
      rowKey={(q) => q.id}
      emptyState={emptyState}
      footer={footer}
    />
  )
}
