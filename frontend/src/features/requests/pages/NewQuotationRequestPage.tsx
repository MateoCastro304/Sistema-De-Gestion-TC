import { useNavigate } from 'react-router'
import { useToast } from '@/app/providers/ToastContext'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoHero from '@/assets/hero-castro.webp'
import { useAssignees, useCreateQuotationRequest, useUploadRequestDocuments } from '../api/quotation-requests.queries'
import type { DocumentToUpload } from '../api/quotation-requests.queries'
import { QuotationRequestForm, type QuotationRequestSubmission, type SetFieldError } from '../components/QuotationRequestForm'
import { toQuotationRequestInput } from '../schemas/quotation-request.schema'
import { DOCUMENT_TYPES } from '../types/quotation-request'
import { quotationRequestErrorMessage, quotationRequestFieldErrors, uploadErrorMessage } from '../utils/errorMessages'
import { REQUESTS_PATH } from '../utils/paths'

/**
 * CU-13 Registrar solicitud de cotización. Primero se registra la solicitud
 * (sin archivos) y después se sube su documentación, de a un archivo
 * (contrato §3.15). Se vuelve al listado apenas queda registrada: la subida
 * sigue y, si algún archivo falla, se avisa con el mensaje de la API.
 */
export function NewQuotationRequestPage() {
  const navigate = useNavigate()
  const showToast = useToast()
  const assignees = useAssignees()
  const create = useCreateQuotationRequest()
  const upload = useUploadRequestDocuments()

  function handleSubmit({ values, manager, documents }: QuotationRequestSubmission, setFieldError: SetFieldError) {
    create.mutate(toQuotationRequestInput(values, manager), {
      onSuccess: (created) => {
        showToast('success', `Solicitud registrada correctamente. Número: ${created.code}.`)
        void navigate(REQUESTS_PATH)

        const toUpload: DocumentToUpload[] = DOCUMENT_TYPES.flatMap((type) =>
          documents[type].map((file) => ({ type, file })),
        )
        if (toUpload.length === 0) return
        void upload.mutateAsync({ requestId: created.id, documents: toUpload }).then(({ failed }) => {
          failed.forEach(({ fileName, error }) => showToast('error', uploadErrorMessage(fileName, error)))
        })
      },
      onError: (error) => {
        const fieldErrors = quotationRequestFieldErrors(error)
        if (fieldErrors.length > 0) {
          fieldErrors.forEach(({ field, message }) => setFieldError(field, message))
          return
        }
        showToast('error', quotationRequestErrorMessage(error, 'No se pudo registrar la solicitud.'))
      },
    })
  }

  function exitWithoutAssignees() {
    void navigate(REQUESTS_PATH)
    showToast('info', 'El registro se canceló: la solicitud no se registró.')
  }

  return (
    <QuotationRequestForm
      assignees={assignees.data ?? []}
      assigneesLoading={assignees.isPending}
      onSubmit={handleSubmit}
      onCancel={() => void navigate(REQUESTS_PATH)}
      header={(requestCancel) => (
        <div className="page-header page-header--foto" style={heroPhoto(fotoHero)}>
          <div className="page-header__row">
            <div className="detail-header__left">
              {/* Como "Cancelar": si hay algo cargado pide confirmar (prototipo, `cancelarSol`). */}
              <button type="button" className="back-link" onClick={requestCancel} disabled={create.isPending}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Solicitudes
              </button>
              <div>
                <h1 className="page-header__title">Registrar solicitud de cotización</h1>
                <p className="page-header__subtitle">Pedido recibido por mail o WhatsApp.</p>
              </div>
            </div>
          </div>
        </div>
      )}
      onExitWithoutAssignees={exitWithoutAssignees}
      submitting={create.isPending}
    />
  )
}
