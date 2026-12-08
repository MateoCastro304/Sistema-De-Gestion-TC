import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useCrumbTitle } from '@/app/providers/BreadcrumbContext'
import { useToast } from '@/app/providers/ToastContext'
import { useQuotationRequest } from '@/features/requests'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { Badge, Button } from '@/shared/components/ui'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoCnc from '@/assets/foto-cnc.webp'
import { useQuotation } from '../api/quotations.queries'
import { CommercialConditions } from '../components/CommercialConditions'
import { DeleteDraftModal } from '../components/DeleteDraftModal'
import { DraftItems } from '../components/DraftItems'
import { EditGeneralDataModal } from '../components/EditGeneralDataModal'
import { IssueModal } from '../components/IssueModal'
import { QuotationGeneralData } from '../components/QuotationGeneralData'
import { QuotationSummary } from '../components/QuotationSummary'
import { RequestSection } from '../components/RequestSection'
import { fullName, QUOTATION_STATUS } from '../utils/format'

type OpenModal = 'edit' | 'delete' | 'issue' | null

const requestPath = (requestId: number) => `/solicitudes/${requestId}`

/**
 * CU-14 Registrar cotización: la carga del borrador. Se llega al crearla o al
 * retomarla (el botón "Retomar" del detalle es de HU-15). Los ítems se agregan,
 * editan y eliminan desde su sección; la carga de un ítem es su propia pantalla
 * (HU-14.1). Las condiciones comerciales se cargan desde su sección, en su
 * propia pantalla (HU-14.3).
 */
export function QuotationDraftPage() {
  const { id } = useParams<{ id: string }>()
  const quotationId = Number(id)
  const navigate = useNavigate()
  const showToast = useToast()
  const { data: quotation, isPending, error } = useQuotation(quotationId)
  // La documentación y las demás cotizaciones de la solicitud no viajan con la cotización.
  const request = useQuotationRequest(quotation?.request.id ?? Number.NaN)
  const [openModal, setOpenModal] = useState<OpenModal>(null)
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

  const isDraft = quotation.status === 'DRAFT'
  const status = QUOTATION_STATUS[quotation.status]
  const closeModal = () => setOpenModal(null)
  const backToRequest = () => void navigate(requestPath(quotation.request.id))

  const exit = () => {
    showToast('info', `La cotización ${quotation.code} quedó en Borrador con todo lo registrado.`)
    backToRequest()
  }

  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoCnc)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            <Link to={requestPath(quotation.request.id)} className="back-link">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {quotation.request.code}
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

          {isDraft && (
            <div className="detail-header__actions">
              <Button variant="outline" onClick={() => setOpenModal('delete')}>
                Eliminar borrador
              </Button>
              <Button variant="secondary" onClick={exit}>
                Salir
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Como en el prototipo: los ítems a todo el ancho y, abajo, las secciones con el resumen al costado. */}
      <DraftItems quotation={quotation} />

      <div className="detail-layout">
        <div className="detail-main">
          <QuotationGeneralData quotation={quotation} onEdit={isDraft ? () => setOpenModal('edit') : undefined} />
          <CommercialConditions quotation={quotation} />
          {request.data && (
            <RequestSection request={request.data} />
          )}
        </div>
        <QuotationSummary quotation={quotation} onIssue={isDraft ? () => setOpenModal('issue') : undefined} />
      </div>

      {openModal === 'edit' && <EditGeneralDataModal quotation={quotation} onClose={closeModal} />}
      {openModal === 'issue' && <IssueModal quotation={quotation} onClose={closeModal} />}
      {openModal === 'delete' && (
        <DeleteDraftModal
          quotation={quotation}
          // Sin la solicitud cargada no se sabe: el aviso más prudente es el de "sigue En cotización".
          isOnlyQuotation={request.data?.quotations.length === 1}
          onClose={closeModal}
          onDeleted={backToRequest}
        />
      )}
    </>
  )
}
