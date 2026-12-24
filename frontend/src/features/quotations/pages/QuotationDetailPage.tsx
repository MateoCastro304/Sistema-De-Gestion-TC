import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useCrumbTitle } from '@/app/providers/BreadcrumbContext'
import { useSession } from '@/app/providers/SessionContext'
import { canAccess } from '@/domain/roles'
import { useQuotationRequest } from '@/features/requests'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { Badge, Button } from '@/shared/components/ui'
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
import { QuotationSummary } from '../components/QuotationSummary'
import { RequestSection } from '../components/RequestSection'
import { fullName, QUOTATION_STATUS, todayInCordoba } from '../utils/format'
import { canResumeDraft } from '../utils/notice'
import { draftPath, quotationPath, QUOTATIONS_PATH } from '../utils/paths'
import { isOfferExpired } from '../utils/purchaseOrder'

/**
 * CU-15 Consultar cotizaciones: el detalle de una cotización, en solo lectura
 * (también el de un borrador). "Retomar" solo se ofrece sobre un borrador y
 * solo al Encargado de Cotización: abre la carga del borrador, no hay endpoint.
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
            <Link to={QUOTATIONS_PATH} className="back-link">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Cotizaciones
            </Link>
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

      {expiredOpen && <ExpiredQuotationModal quotation={quotation} onClose={() => setExpiredOpen(false)} />}
    </>
  )
}
