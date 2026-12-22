import { Link, useParams } from 'react-router'
import { useCrumbTitle } from '@/app/providers/BreadcrumbContext'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoCnc from '@/assets/foto-cnc.webp'
import { useWorkOrder } from '../api/work-orders.queries'
import { FutureActions } from '../components/FutureActions'
import { RouteSheet } from '../components/RouteSheet'
import { WorkOrderData } from '../components/WorkOrderData'
import { WorkOrderDocuments } from '../components/WorkOrderDocuments'
import { WorkOrderHistory } from '../components/WorkOrderHistory'
import { WorkOrderStatusBadges } from '../components/WorkOrderStatusBadges'
import type { WorkOrderDetail } from '../types/work-order'
import { delayNotice, showsAsDelayed } from '../utils/delay'
import { WORK_ORDERS_PATH } from '../utils/paths'

/**
 * CU-19: el detalle de una orden de trabajo, de solo lectura y sin importes
 * (RN42, D-115). Las acciones de cada estado son de los sprints que siguen y
 * se muestran como "A futuro".
 */
export function WorkOrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const workOrderId = Number(id)
  const { data: workOrder, isPending, error } = useWorkOrder(workOrderId)
  useCrumbTitle(workOrder?.code)

  const notFound = !Number.isInteger(workOrderId) || workOrderId <= 0 || (isApiError(error) && error.isNotFound)
  if (notFound) {
    return <EmptyState card kind="no-results" title="No se encontró la orden de trabajo." />
  }
  if (error) {
    return (
      <EmptyState card kind="error" title="No se pudo cargar la orden de trabajo.">
        {isApiError(error) ? error.message : 'Revisá la conexión e intentá de nuevo.'}
      </EmptyState>
    )
  }
  if (isPending) {
    return (
      <div className="empty-state">
        <p className="empty-state__text">Cargando la orden de trabajo…</p>
      </div>
    )
  }

  return <WorkOrderView workOrder={workOrder} />
}

function WorkOrderView({ workOrder }: { workOrder: WorkOrderDetail }) {
  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoCnc)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            <Link to={WORK_ORDERS_PATH} className="back-link">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Órdenes de trabajo
            </Link>
            <div>
              <div className="quotation-title">
                <h1 className="page-header__title">{workOrder.code}</h1>
                <WorkOrderStatusBadges workOrder={workOrder} />
              </div>
              <p className="page-header__subtitle">
                {workOrder.quotation.code} · {workOrder.factory.legalName} · {workOrder.description}
              </p>
            </div>
          </div>
          <FutureActions status={workOrder.status} />
        </div>
      </div>

      {showsAsDelayed(workOrder) && (
        <p className="field-alert" role="status">
          {delayNotice(workOrder)}
        </p>
      )}

      <div className="detail-layout">
        <div className="detail-main">
          <WorkOrderData workOrder={workOrder} />
          <RouteSheet steps={workOrder.plannedSteps} />
        </div>
        <aside className="detail-aside">
          <WorkOrderDocuments documents={workOrder.documents} />
          <WorkOrderHistory workOrder={workOrder} />
        </aside>
      </div>
    </>
  )
}
