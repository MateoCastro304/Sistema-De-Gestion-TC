import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Table, type Column } from '@/shared/components/ui'
import type { WorkOrder } from '../types/work-order'
import { formatDay } from '../utils/dates'
import { WorkOrderStatusBadges } from './WorkOrderStatusBadges'

interface WorkOrdersTableProps {
  workOrders: WorkOrder[]
  /** La URL del detalle de una OT. */
  detailPath: (workOrder: WorkOrder) => string
  /** Qué mostrar si no hay filas: sin registros, sin resultados o error. */
  emptyState?: ReactNode
  /** Pie del listado (la paginación). */
  footer?: ReactNode
}

/**
 * Las órdenes de trabajo con las columnas del prototipo (escenario 1). Tocar
 * la fila abre el detalle, igual que "Ver" (escenario 10). Sin importes.
 */
export function WorkOrdersTable({ workOrders, detailPath, emptyState, footer }: WorkOrdersTableProps) {
  const columns: Column<WorkOrder>[] = [
    { header: 'N.º', render: (wo) => <b className="table__cell--mono">{wo.code}</b> },
    { header: 'Cotización', render: (wo) => <span className="table__cell--persona">{wo.quotation.code}</span> },
    {
      header: 'Descripción',
      render: (wo) => (
        <span className="table__cell--clamp table__cell--desc" title={wo.description}>
          {wo.description}
        </span>
      ),
    },
    { header: 'Cant.', render: (wo) => <span className="table__cell--persona">{wo.quantity}</span> },
    { header: 'Estado', render: (wo) => <WorkOrderStatusBadges workOrder={wo} /> },
    {
      header: 'Entrega pactada',
      render: (wo) => <span className="table__cell--fecha">{formatDay(wo.agreedDeliveryDate)}</span>,
    },
    {
      header: '',
      align: 'center',
      cellClassName: 'table__cell--fin',
      render: (wo) => (
        <Link className="link-btn" to={detailPath(wo)}>
          Ver
        </Link>
      ),
    },
  ]

  return (
    <Table
      columns={columns}
      data={workOrders}
      rowKey={(wo) => wo.id}
      rowHref={detailPath}
      emptyState={emptyState}
      footer={footer}
    />
  )
}
