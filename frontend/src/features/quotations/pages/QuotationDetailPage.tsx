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
import { QuotationGeneralData } from '../components/QuotationGeneralData'
import { QuotationNotice } from '../components/QuotationNotice'
import { QuotationSummary } from '../components/QuotationSummary'
import { RequestSection } from '../components/RequestSection'
import { fullName, QUOTATION_STATUS } from '../utils/format'
import { canResumeDraft } from '../utils/notice'
import { draftPath, QUOTATIONS_PATH } from '../utils/paths'

/**
 * CU-15 Consultar cotizaciones: el detalle de una cotización, en solo lectura
 * (también el de un borrador). "Retomar" solo se ofrece sobre un borrador y
 * solo al Encargado de Cotización: abre la carga del borrador, no hay endpoint.
 */
export function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const quotationId = Number(id)
  const navigate = useNavigate()
  const roles = useSession().user?.roles ?? []
  const { data: quotation, isPending, error } = useQuotation(quotationId)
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
        </div>
      </div>

      <QuotationNotice status={quotation.status} expiresAt={quotation.expiresAt} />

      <DraftItems quotation={quotation} readOnly />

      <div className="detail-layout">
        <div className="detail-main">
          <QuotationGeneralData quotation={quotation} />
          <CommercialConditions quotation={quotation} readOnly />
          {request.data && <RequestSection request={request.data} />}
        </div>
        <QuotationSummary quotation={quotation} />
      </div>
    </>
  )
}
