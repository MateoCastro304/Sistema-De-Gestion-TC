import { Link, useNavigate, useParams } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useCrumbTitle } from '@/app/providers/BreadcrumbContext'
import { useSession } from '@/app/providers/SessionContext'
import { useToast } from '@/app/providers/ToastContext'
import { useUnsavedChanges } from '@/app/providers/UnsavedChangesContext'
import { useExchangeRate } from '@/features/catalogs/process-types'
import { useQuotationRequest, type QuotationRequest } from '@/features/requests'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { Button } from '@/shared/components/ui'
import { formatDateTime } from '@/shared/lib/dates'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoCnc from '@/assets/foto-cnc.webp'
import { useCreateQuotation } from '../api/quotations.queries'
import { GeneralDataFields } from '../components/GeneralDataFields'
import { RequestSummary } from '../components/RequestSummary'
import {
  emptyGeneralData,
  generalDataSchema,
  toQuotationCreate,
  type GeneralDataOutput,
  type GeneralDataValues,
} from '../schemas/general-data.schema'
import { quotationErrorMessage } from '../utils/errorMessages'
import { fullName } from '../utils/format'

const INVALID_FORM = 'Revisá los campos marcados: la cotización no se creó.'
const RATE_UNAVAILABLE = 'No se pudo obtener el valor del dólar de la API externa: ingresalo manualmente.'
const FORM_FIELDS = ['currency', 'exchangeRate', 'validityDays', 'notes'] as const

const requestPath = (requestId: number) => `/solicitudes/${requestId}`

/** Avisos de lo que le falta a la solicitud: se puede cotizar igual (escenario 63). */
function missingDataNotice(request: QuotationRequest): string | null {
  const noReference = !request.customerReference
  const noDocuments = request.documents.length === 0
  if (noReference && noDocuments)
    return 'La solicitud no tiene número de pedido ni documentación adjunta. Podés cargar los datos generales igual.'
  if (noReference) return 'La solicitud no tiene número de pedido del cliente.'
  if (noDocuments) return 'La solicitud no tiene documentación adjunta.'
  return null
}

function Notice({ children }: { children: string }) {
  return (
    <div className="form-notice">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 9v5M10 6.2v.01M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0" />
      </svg>
      <p>{children}</p>
    </div>
  )
}

interface GeneralDataFormProps {
  request: QuotationRequest
  /** El valor del dólar de la API; `undefined` si no se pudo obtener (502). */
  rate?: { rate: number; updatedAt: string }
}

/** Concretada o Desestimada: ya no admite cotizaciones. */
function isClosed(request: QuotationRequest): boolean {
  return request.status === 'CONCLUDED' || request.status === 'DISMISSED'
}

/** El formulario de datos generales. Se monta con el valor del dólar ya resuelto. */
function GeneralDataForm({ request, rate }: GeneralDataFormProps) {
  const navigate = useNavigate()
  const showToast = useToast()
  const { user } = useSession()
  const create = useCreateQuotation()
  const form = useForm<GeneralDataValues, unknown, GeneralDataOutput>({
    resolver: zodResolver(generalDataSchema),
    defaultValues: emptyGeneralData(rate?.rate),
  })
  useUnsavedChanges(form.formState.isDirty)

  const assignedToOther = user !== null && request.assignee.id !== user.id
  const assignee = fullName(request.assignee)
  const missingData = missingDataNotice(request)

  const onValid = (values: GeneralDataOutput) => {
    create.mutate(toQuotationCreate(request.id, values), {
      onSuccess: (created) => {
        const moved = request.status === 'PENDING' ? ' La solicitud pasó a En cotización.' : ''
        showToast('success', `Cotización ${created.code} creada en Borrador.${moved}`)
        void navigate(`/cotizar/borrador/${created.id}`)
      },
      onError: (error) => {
        const fieldErrors = isApiError(error)
          ? error.details.filter((detail) => (FORM_FIELDS as readonly string[]).includes(detail.field))
          : []
        fieldErrors.forEach((detail) =>
          form.setError(detail.field as (typeof FORM_FIELDS)[number], { message: detail.message }),
        )
        showToast('error', fieldErrors.length > 0 ? INVALID_FORM : quotationErrorMessage(error, 'No se pudo crear la cotización.'))
      },
    })
  }

  return (
    <form className="card" noValidate onSubmit={form.handleSubmit(onValid, () => showToast('error', INVALID_FORM))}>
      <h2 className="card__title">Datos generales</h2>
      <p className="card__subtitle">
        Al confirmarlos se crea la cotización en estado Borrador y la solicitud pasa a En cotización.
      </p>

      {missingData && <Notice>{missingData}</Notice>}

      <GeneralDataFields
        form={form}
        showValidityHint
        rateUnavailable={!rate}
        rateHint={rate ? `Propuesto por la API externa (${formatDateTime(rate.updatedAt)}). Lo podés modificar.` : RATE_UNAVAILABLE}
      />

      {/* Quien cotiza queda como responsable, aunque la solicitud esté asignada a otro EC (RN48). */}
      <div className="responsible-box">
        <span className="responsible-box__label">Responsable de la cotización</span>
        <span className="responsible-box__name">{user ? fullName(user.employee) : ''}</span>
        {assignedToOther && (
          <span className="responsible-box__notice">
            {`La solicitud está asignada a ${assignee}. Si la cotizás vos, quedás como responsable de la cotización y la solicitud sigue asignada a ${assignee}.`}
          </span>
        )}
      </div>

      <div className="form-actions">
        <Button variant="outline" onClick={() => void navigate(requestPath(request.id))} disabled={create.isPending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending ? 'Creando…' : 'Confirmar datos generales'}
        </Button>
      </div>
    </form>
  )
}

/** CU-14 Registrar cotización: los datos generales de una cotización nueva. */
export function NewQuotationPage() {
  const { requestId } = useParams<{ requestId: string }>()
  // La URL trae texto; el contrato define el id como entero. "abc" → NaN.
  const id = Number(requestId)
  const { data: request, isPending, error } = useQuotationRequest(id)
  const exchangeRate = useExchangeRate()
  useCrumbTitle(request ? `Cotizar ${request.code}` : undefined)

  const notFound = !Number.isInteger(id) || id <= 0 || (isApiError(error) && error.isNotFound)
  if (notFound) {
    return <EmptyState card kind="no-results" title="No encontramos la solicitud que querés cotizar." />
  }
  if (error) {
    return (
      <EmptyState card kind="error" title="No se pudo cargar la solicitud.">
        {isApiError(error) ? error.message : 'Revisá la conexión e intentá de nuevo.'}
      </EmptyState>
    )
  }
  if (isPending || exchangeRate.isPending) {
    return (
      <div className="empty-state">
        <p className="empty-state__text">Cargando la solicitud…</p>
      </div>
    )
  }

  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoCnc)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            <Link to={requestPath(request.id)} className="back-link">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {request.code}
            </Link>
            <div>
              <h1 className="page-header__title">Cotizar {request.code}</h1>
              <p className="page-header__subtitle">Datos generales de la nueva cotización · {request.factory.legalName}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="detail-layout">
        <div className="detail-main">
          {/* Una solicitud cerrada no admite cotizaciones (RN45): en vez del
              formulario va el aviso. Se llega solo por URL, porque la solicitud
              cerrada no muestra "Cotizar" (HU-13). */}
          {isClosed(request) ? (
            <EmptyState card kind="no-results" title="La solicitud está cerrada: no admite nuevas cotizaciones." />
          ) : (
            <GeneralDataForm request={request} rate={exchangeRate.data} />
          )}
        </div>
        <RequestSummary request={request} />
      </div>
    </>
  )
}
