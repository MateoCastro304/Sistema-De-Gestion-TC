import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useCrumbTitle } from '@/app/providers/BreadcrumbContext'
import { useSession } from '@/app/providers/SessionContext'
import { canAccess } from '@/domain/roles'
import { PdfPreviewModal } from '@/features/files'
import { useQuotationRequest } from '@/features/requests'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { BackLink, Badge, Button } from '@/shared/components/ui'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoCnc from '@/assets/foto-cnc.webp'
import { useQuotation } from '../api/quotations.queries'
import { CommercialConditions } from '../components/CommercialConditions'
import { DraftItems } from '../components/DraftItems'
import { ExpiredQuotationModal } from '../components/ExpiredQuotationModal'
import { PurchaseOrderCard } from '../components/PurchaseOrderCard'
import { QuotationGeneralData } from '../components/QuotationGeneralData'
import { QuotationHistory } from '../components/QuotationHistory'
import { QuotationNotice } from '../components/QuotationNotice'
import { ReportModal } from '../components/ReportModal'
import { QuotationSummary } from '../components/QuotationSummary'
import { RequestSection } from '../components/RequestSection'
import type { Report } from '../types/quotation'
import { fullName, QUOTATION_STATUS, todayInCordoba } from '../utils/format'
import { canResumeDraft } from '../utils/notice'
import { draftPath, quotationPath, QUOTATIONS_PATH } from '../utils/paths'
import { isOfferExpired } from '../utils/purchaseOrder'
import { canGenerateReport } from '../utils/report'

/**
 * CU-15 Consultar cotizaciones: el detalle de una cotización, en solo lectura
 * (también el de un borrador). "Retomar" solo se ofrece sobre un borrador y
 * solo al Encargado de Cotización: abre la carga del borrador, no hay endpoint.
 * "Generar informe" (CU-20), en cualquier estado menos Borrador y solo al
 * Encargado de Cotización: el formulario del nivel de detalle y la ventana del PDF.
 * "Registrar orden de compra" (CU-23), sobre una Cotizada y solo al Encargado
 * de Recepción; si la oferta ya venció, avisa acá mismo (A5).
 */
export function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const quotationId = Number(id)
  const navigate = useNavigate()
  const roles = useSession().user?.roles ?? []
  const { data: quotation, isPending, error } = useQuotation(quotationId)
  const [expiredOpen, setExpiredOpen] = useState(false)
  // CU-20: el formulario del informe y, ya generado, su PDF. La elección no se guarda.
  const [reportFormOpen, setReportFormOpen] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  // La documentación de la solicitud no viaja con la cotización.
  const request = useQuotationRequest(quotation?.request.id ?? Number.NaN)
  useCrumbTitle(quotation?.code)

  const notFound = !Number.isInteger(quotationId) || quotationId <= 0 || (isApiError(error) && error.isNotFound)
  if (notFound) {
    return <EmptyState card kind="no-results" title="No encontramos la cotización que buscabas." />
  }
  if (error) {
    return (
      <EmptyState card kind="error" title="No se pudo cargar la cotización.">
        {isApiError(error) ? error.message : 'Revisá la conexión e intentá de nuevo.'}
      </EmptyState>
    )
  }
  if (isPending) {
    return (
      <div className="empty-state">
        <p className="empty-state__text">Cargando la cotización…</p>
      </div>
    )
  }

  const status = QUOTATION_STATUS[quotation.status]
  const canResume = canResumeDraft(quotation.status, canAccess(roles, 'quoting'))
  const canReport = canGenerateReport(quotation.status) && canAccess(roles, 'quoting')
  const canRegisterOrder = quotation.status === 'QUOTED' && canAccess(roles, 'purchaseOrders')
  const registerOrder = () => {
    if (isOfferExpired(quotation, todayInCordoba())) setExpiredOpen(true)
    else void navigate(`${quotationPath(quotation.id)}/orden-de-compra`)
  }

  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoCnc)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            <BackLink fallback={QUOTATIONS_PATH} />
            <div>
              <div className="quotation-title">
                <h1 className="page-header__title">{quotation.code}</h1>
                <Badge variant={status.variant}>{status.label}</Badge>
              </div>
              <p className="page-header__subtitle">
                {quotation.request.code} · {fullName(quotation.request.manager)} · {quotation.request.factory.legalName}
              </p>
            </div>
          </div>

          {canResume && (
            <div className="detail-header__actions">
              <Button onClick={() => void navigate(draftPath(quotation.id))}>Retomar</Button>
            </div>
          )}
          {canReport && (
            <div className="detail-header__actions">
              <Button variant="outline" onClick={() => setReportFormOpen(true)}>
                Generar informe
              </Button>
            </div>
          )}
          {canRegisterOrder && (
            <div className="detail-header__actions">
              <Button onClick={registerOrder}>Registrar orden de compra</Button>
            </div>
          )}
        </div>
      </div>

      <QuotationNotice status={quotation.status} expiresAt={quotation.expiresAt} />

      <DraftItems quotation={quotation} readOnly />

      <div className="detail-layout">
        <div className="detail-main">
          <QuotationGeneralData quotation={quotation} />
          <CommercialConditions quotation={quotation} readOnly />
          {quotation.purchaseOrder && (
            <PurchaseOrderCard quotation={quotation} purchaseOrder={quotation.purchaseOrder} />
          )}
          {request.data && <RequestSection request={request.data} />}
          <QuotationHistory history={quotation.history} />
        </div>
        <QuotationSummary quotation={quotation} />
      </div>

      {reportFormOpen && (
        <ReportModal
          quotation={quotation}
          onClose={() => setReportFormOpen(false)}
          onGenerated={(generated) => {
            setReportFormOpen(false)
            setReport(generated)
          }}
        />
      )}
      {report && (
        <PdfPreviewModal
          title={`Informe ${quotation.code}`}
          fileName={report.fileName}
          url={report.url}
          onClose={() => setReport(null)}
        />
      )}
      {expiredOpen && <ExpiredQuotationModal quotation={quotation} onClose={() => setExpiredOpen(false)} />}
    </>
  )
}
