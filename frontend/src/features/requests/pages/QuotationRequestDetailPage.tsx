import { Link, useParams } from 'react-router'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import { isApiError } from '@/shared/api/ApiError'
import { canAccess } from '@/domain/roles'
import { useCrumbTitle } from '@/app/providers/BreadcrumbContext'
import { useSession } from '@/app/providers/SessionContext'
import fotoHero from '@/assets/hero-castro.webp'
import { useQuotationRequest } from '../api/requests.queries'
import { RequestActions } from '../components/RequestActions'
import { RequestCustomer } from '../components/RequestCustomer'
import { RequestData } from '../components/RequestData'
import { RequestDocumentation } from '../components/RequestDocumentation'
import { RequestHistory } from '../components/RequestHistory'
import { RequestNotice } from '../components/RequestNotice'
import { RequestQuotations } from '../components/RequestQuotations'
import { RequestStatusBadge } from '../components/RequestStatusBadge'
import { REQUESTS_PATH } from '../utils/paths'
import { requestSubtitle, requestTitle } from '../utils/requestDetail'

/**
 * Detalle de una solicitud de cotización (CU-67): solo consulta. Lo ven el
 * Encargado de Recepción y el de Cotización; cada uno con sus acciones
 * (contrato §3.11).
 */
export function QuotationRequestDetailPage() {
  const { id = '' } = useParams<{ id: string }>()
  const requestId = Number(id)
  const validId = Number.isInteger(requestId) && requestId > 0
  const { data: request, isPending, error } = useQuotationRequest(requestId)
  const roles = useSession().user?.roles ?? []
  const canQuote = canAccess(roles, 'quoting')

  useCrumbTitle(request?.code)

  if (validId && isPending) {
    return (
      <div className="empty-state">
        <p className="empty-state__text">Cargando solicitud…</p>
      </div>
    )
  }

  if (!request) {
    // Con un id inválido (/solicitudes/abc) no se pide nada: tampoco existe.
    const notFound = !validId || (isApiError(error) && error.isNotFound)
    return (
      <EmptyState
        card
        kind={notFound ? 'no-results' : 'error'}
        title={notFound ? 'No se encontró la solicitud de cotización.' : 'No se pudo cargar la solicitud.'}
        action={
          <Link className="btn btn--secondary" to={REQUESTS_PATH}>
            Volver al listado
          </Link>
        }
      >
        {notFound ? undefined : 'Revisá la conexión e intentá de nuevo.'}
      </EmptyState>
    )
  }

  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoHero)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            <Link to={REQUESTS_PATH} className="back-link">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Solicitudes
            </Link>
            <div>
              <div className="detail-header__title-row">
                <h1 className="page-header__title">{requestTitle(request)}</h1>
                <RequestStatusBadge status={request.status} />
              </div>
              <p className="page-header__subtitle">{requestSubtitle(request)}</p>
            </div>
          </div>
          <RequestActions request={request} canQuote={canQuote} canModify={canAccess(roles, 'requestsCreate')} />
        </div>
      </div>

      <div className="detail-layout">
        <div className="detail-main">
          <RequestNotice request={request} canQuote={canQuote} />
          <RequestData request={request} />
          <RequestDocumentation request={request} />
          <RequestQuotations request={request} canQuote={canQuote} />
          <RequestHistory request={request} />
        </div>
        <aside className="detail-aside">
          <RequestCustomer request={request} canOpenManager={canAccess(roles, 'customers')} />
        </aside>
      </div>
    </>
  )
}
