import { Link } from 'react-router'
import { useToast } from '@/app/providers/ToastContext'
import { useSession } from '@/app/providers/SessionContext'
import { canAccess } from '@/domain/roles'
import { isOpenWorkOrder, WORK_ORDER_STATUS_LABEL, WORK_ORDER_STATUS_TONE } from '@/domain/workOrders'
import { saveFile, useFileDownload } from '@/features/files'
import { Button, Table, type Column } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import { formatLongDateTime } from '@/shared/lib/dates'
import type { PurchaseOrder, Quotation, QuotationItem, WorkOrderSummary } from '../types/quotation'
import { formatAmount, formatDate, formatWeekdayDate, fullName } from '../utils/format'

interface PurchaseOrderCardProps {
  quotation: Quotation
  purchaseOrder: PurchaseOrder
}

type AwardedItem = QuotationItem & { workOrder: WorkOrderSummary }

/**
 * La orden de compra registrada (CU-23) en el detalle de la cotización, con
 * la orden de trabajo de cada ítem adjudicado. El número de OT lleva a su
 * detalle solo para quien puede consultar las órdenes de trabajo.
 */
export function PurchaseOrderCard({ quotation, purchaseOrder }: PurchaseOrderCardProps) {
  const roles = useSession().user?.roles ?? []
  const canSeeWorkOrders = canAccess(roles, 'workOrders')
  const download = useFileDownload()
  const showToast = useToast()
  const amount = (value: number) => formatAmount(quotation.currency, value)
  const isInformal = purchaseOrder.type === 'INFORMAL'
  const items = quotation.items.filter((item): item is AwardedItem => item.workOrder !== null)

  const downloadDocument = (fileId: string) =>
    download.mutate(fileId, {
      onSuccess: (data) => saveFile(data.url, data.fileName),
      onError: () => showToast('error', 'No se pudo descargar el archivo.'),
    })

  const { document } = purchaseOrder
  const fields = [
    { label: isInformal ? 'Referencia interna' : 'N.º de orden de compra', value: purchaseOrder.reference },
    { label: 'Tipo', value: isInformal ? 'Informal' : 'Formal' },
    { label: 'Fecha', value: formatWeekdayDate(purchaseOrder.date) },
    { label: 'Total pactado', value: amount(purchaseOrder.totalAmount) },
    {
      label: 'Registrada',
      value: `${formatLongDateTime(purchaseOrder.registeredAt)} · ${fullName(purchaseOrder.registeredBy)}`,
    },
    {
      label: 'Documento',
      value: document?.fileName ?? 'Sin documento',
      muted: !document,
    },
  ]

  const columns: Column<AwardedItem>[] = [
    {
      header: 'Orden de trabajo',
      render: ({ workOrder }) => (
        <b className="table__cell--mono">
          {canSeeWorkOrders ? (
            <Link to={`/ordenes-de-trabajo/${workOrder.id}`} className="work-order-link">
              {workOrder.code}
            </Link>
          ) : (
            workOrder.code
          )}
        </b>
      ),
    },
    {
      header: 'Ítem',
      render: (item) => (
        <div className="quotation-item">
          <span className="quotation-item__part">Ítem {item.position}</span>
          <span className="quotation-item__detail">{item.description}</span>
        </div>
      ),
    },
    {
      header: 'Precio pactado',
      render: (item) => (
        <>
          <span className="quotation-item__total">{amount(item.agreedUnitPrice ?? item.unitPrice)}</span>
          <span className="quotation-item__detail"> × {item.quantity}</span>
        </>
      ),
    },
    {
      header: 'Entrega pactada',
      render: ({ workOrder }) => <span className="table__cell--mono">{formatDate(workOrder.agreedDeliveryDate)}</span>,
    },
    {
      header: 'Estado',
      render: ({ workOrder }) => (
        <span className="cell-badges">
          <span className={cn('status-badge', `status-badge--${WORK_ORDER_STATUS_TONE[workOrder.status]}`)}>
            {WORK_ORDER_STATUS_LABEL[workOrder.status]}
          </span>
          {/* Una OT terminada tarde conserva la marca, pero ya no se ve como demorada (RN38). */}
          {workOrder.delayed && isOpenWorkOrder(workOrder.status) && (
            <span className="status-badge status-badge--peligro">Demorada</span>
          )}
        </span>
      ),
    },
  ]

  return (
    <section className="card" aria-labelledby="purchase-order-title">
      <div className="quotation-card__head">
        <h2 id="purchase-order-title" className="card__title">
          Orden de compra
        </h2>
        {document && (
          <Button
            variant="secondary"
            className="quotation-card__action"
            onClick={() => downloadDocument(document.id)}
            disabled={download.isPending}
          >
            Descargar documento
          </Button>
        )}
      </div>
      <div className="card__grid card__grid--3">
        {fields.map((field) => (
          <div key={field.label} className="field">
            <span className="field__label">{field.label}</span>
            <span className={field.muted ? 'field__value field__value--muted' : 'field__value'}>{field.value}</span>
          </div>
        ))}
        {purchaseOrder.notes && (
          <div className="field card__full">
            <span className="field__label">Observaciones</span>
            <span className="field__value">{purchaseOrder.notes}</span>
          </div>
        )}
      </div>
      {items.length > 0 && <Table columns={columns} data={items} rowKey={(item) => item.workOrder.id} />}
    </section>
  )
}
