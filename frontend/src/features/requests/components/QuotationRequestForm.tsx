import { useState, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useToast } from '@/app/providers/ToastContext'
import { Button, Input, Modal, Select } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import {
  CUSTOMER_REFERENCE_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  emptyQuotationRequestForm,
  quotationRequestFormSchema,
  type QuotationRequestFormValues,
} from '../schemas/quotation-request.schema'
import { DOCUMENT_TYPES, REQUEST_STATUS_LABEL, type Assignee, type RequesterOption } from '../types/quotation-request'
import { formatDay } from '../utils/dates'
import { DOCUMENT_GROUP, emptyDocumentFiles, fileCountLabel, type DocumentFiles } from '../utils/documents'
import { DocumentsField } from './DocumentsField'
import { ManagerPicker } from './ManagerPicker'

/** Los campos en el orden de la pantalla: al enviar con errores se enfoca el primero. */
const FIELD_ORDER: (keyof QuotationRequestFormValues)[] = ['managerId', 'requestDate', 'customerReference', 'description', 'assigneeId']

/** Para que la página marque en un campo lo que respondió la API (400 / 422). */
export type SetFieldError = (field: keyof QuotationRequestFormValues, message: string) => void

/** Lo que se registra: los datos, el encargado elegido entero y los archivos. */
export interface QuotationRequestSubmission {
  values: QuotationRequestFormValues
  manager: RequesterOption
  documents: DocumentFiles
}

interface QuotationRequestFormProps {
  /** Encargados de Cotización activos. Vacío: no se puede registrar (escenario 37). */
  assignees: Assignee[]
  assigneesLoading: boolean
  onSubmit: (submission: QuotationRequestSubmission, setFieldError: SetFieldError) => void
  /** "Cancelar" o "Descartar": volver al listado sin registrar. */
  onCancel: () => void
  /**
   * La cabecera de la pantalla. Recibe el mismo "cancelar" del formulario,
   * para que su "‹ Solicitudes" pida confirmar si hay algo cargado (`cancelarSol`).
   */
  header: (requestCancel: () => void) => ReactNode
  /** "Salir sin registrar", cuando no hay Encargados de Cotización activos. */
  onExitWithoutAssignees: () => void
  submitting?: boolean
}

function personName(person: { firstName: string; lastName: string | null }): string {
  return `${person.firstName} ${person.lastName ?? ''}`.trim()
}

/**
 * Formulario de alta de la solicitud de cotización (CU-13), con las
 * secciones del prototipo (`defsSol`). "Confirmar" valida y abre la ventana
 * de revisión; "Confirmar registro" la registra.
 */
export function QuotationRequestForm({
  assignees,
  assigneesLoading,
  onSubmit,
  onCancel,
  header,
  onExitWithoutAssignees,
  submitting = false,
}: QuotationRequestFormProps) {
  const showToast = useToast()
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    formState: { errors, isSubmitted, isDirty },
  } = useForm<QuotationRequestFormValues>({
    resolver: zodResolver(quotationRequestFormSchema),
    defaultValues: emptyQuotationRequestForm(),
    // Los campos de <Controller> se registran después que los demás: se
    // enfoca a mano el primero de la pantalla (ver `review`).
    shouldFocusError: false,
  })

  /** El encargado elegido entero: el formulario solo guarda su id. */
  const [manager, setManager] = useState<RequesterOption | null>(null)
  const [documents, setDocuments] = useState<DocumentFiles>(emptyDocumentFiles)
  /** Lo que se está revisando en la ventana "Confirmar solicitud". */
  const [reviewing, setReviewing] = useState<QuotationRequestFormValues | null>(null)
  const [confirmingCancel, setConfirmingCancel] = useState(false)

  const noAssignees = !assigneesLoading && assignees.length === 0
  const hasFiles = DOCUMENT_TYPES.some((type) => documents[type].length > 0)

  function selectManager(chosen: RequesterOption | null) {
    setManager(chosen)
    setValue('managerId', chosen?.id ?? null, { shouldDirty: true, shouldValidate: isSubmitted })
  }

  const review = handleSubmit(
    (values) => setReviewing(values),
    (invalid) => {
      showToast('error', 'Revisá los campos marcados.')
      const first = FIELD_ORDER.find((field) => invalid[field])
      if (first) setFocus(first)
    },
  )

  function confirm() {
    if (!reviewing || !manager) return
    const setFieldError: SetFieldError = (field, message) =>
      setError(field, { type: 'server', message }, { shouldFocus: true })
    onSubmit({ values: reviewing, manager, documents }, setFieldError)
    setReviewing(null)
  }

  function cancel() {
    // Sin nada cargado se vuelve directo, como el prototipo (`cancelarSol`).
    if (isDirty || hasFiles) setConfirmingCancel(true)
    else onCancel()
  }

  const assigneeById = (id: string) => assignees.find((assignee) => String(assignee.id) === id)

  return (
    <>
      {header(cancel)}
      <form className="card card--form" onSubmit={review} noValidate>
        <section className="form-section">
          <h2 className="card__title">Cliente solicitante</h2>
          <Controller
            control={control}
            name="managerId"
            render={({ field }) => (
              <ManagerPicker
                id="request-manager"
                ref={field.ref}
                selected={manager}
                onSelect={selectManager}
                onBlur={field.onBlur}
                error={errors.managerId?.message}
              />
            )}
          />
        </section>

        <section className="form-section">
          <h2 className="card__title">Datos de la solicitud</h2>
          <div className="card__grid card__grid--2">
            <Input
              id="request-date"
              type="date"
              label="Fecha de solicitud"
              hint="Se propone la fecha del día. Si el pedido llegó antes, cambiala; no puede ser futura."
              error={errors.requestDate?.message}
              {...register('requestDate')}
            />

            <Input
              id="request-reference"
              label="N.º de pedido o nota del cliente"
              placeholder="Ej: 4512"
              maxLength={CUSTOMER_REFERENCE_MAX_LENGTH}
              hint="Opcional. Si llegó por WhatsApp sin referencia, dejalo vacío: se identifica por su número interno."
              error={errors.customerReference?.message}
              {...register('customerReference')}
            />

            <div className={cn('form-field form-field--full', errors.description && 'form-field--error')}>
              <label className="form-field__label" htmlFor="request-description">
                Descripción del trabajo solicitado
              </label>
              <textarea
                id="request-description"
                className="form-field__textarea"
                rows={4}
                maxLength={DESCRIPTION_MAX_LENGTH}
                placeholder="Qué pide el cliente: pieza, conjunto o reparación."
                aria-invalid={errors.description ? true : undefined}
                {...register('description')}
              />
              {errors.description && <span className="form-field__error">{errors.description.message}</span>}
            </div>

            <div className={cn('form-field form-field--full', errors.assigneeId && 'form-field--error')}>
              <label className="form-field__label" htmlFor="request-assignee">
                Encargado de cotización asignado
              </label>
              <Controller
                control={control}
                name="assigneeId"
                render={({ field }) => (
                  <Select
                    id="request-assignee"
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    options={assignees.map((assignee) => ({ value: String(assignee.id), label: personName(assignee) }))}
                    placeholder={noAssignees ? 'No hay Encargados de Cotización activos' : 'Elegí a quién se asigna'}
                    disabled={noAssignees || assigneesLoading}
                    invalid={Boolean(errors.assigneeId)}
                  />
                )}
              />
              {noAssignees ? (
                <div className="field-alert field-alert--block" role="alert">
                  <p>
                    No hay ningún usuario activo con rol Encargado de Cotización: no es posible asignar la solicitud,
                    así que no se puede registrar.
                  </p>
                  <Button variant="outline" onClick={onExitWithoutAssignees}>
                    Salir sin registrar
                  </Button>
                </div>
              ) : errors.assigneeId ? (
                <span className="form-field__error">{errors.assigneeId.message}</span>
              ) : (
                <span className="form-field__hint">
                  Solo usuarios activos con rol Encargado de Cotización. La solicitud entra en su cola de trabajo.
                </span>
              )}
            </div>
          </div>
        </section>

        <section className="form-section">
          <h2 className="card__title">Documentación</h2>
          <p className="form-section__notice">Opcional. Podés registrar la solicitud sin archivos. Hasta 50 MB por archivo.</p>
          <DocumentsField value={documents} onChange={setDocuments} disabled={submitting} />
        </section>

        <div className="form-actions">
          <Button variant="outline" onClick={cancel} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={submitting || noAssignees}>
            {submitting ? 'Guardando…' : 'Confirmar'}
          </Button>
        </div>
      </form>

      <Modal
        open={reviewing !== null}
        onClose={() => setReviewing(null)}
        title="Confirmar solicitud"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setReviewing(null)}>
              Cancelar
            </Button>
            <Button onClick={confirm}>Confirmar registro</Button>
          </>
        }
      >
        {reviewing && manager && (
          <>
            <p>
              Revisá los datos. La solicitud se registra en estado Pendiente y entra en la cola de trabajo del
              Encargado de Cotización. No se crea ninguna cotización.
            </p>
            <dl className="review-list">
              <ReviewItem label="Estado" value={REQUEST_STATUS_LABEL.PENDING} />
              <ReviewItem label="Encargado cliente" value={personName(manager)} />
              <ReviewItem label="Fábrica" value={manager.factory.legalName} />
              <ReviewItem label="Fecha de solicitud" value={formatDay(reviewing.requestDate)} />
              <ReviewItem label="N.º de pedido" value={reviewing.customerReference.trim() || 'Sin número'} />
              <ReviewItem
                label="Encargado de cotización"
                value={(() => {
                  const assignee = assigneeById(reviewing.assigneeId)
                  return assignee ? personName(assignee) : ''
                })()}
              />
              <ReviewItem label="Descripción" value={reviewing.description.trim()} full />
              {DOCUMENT_TYPES.map((type) => (
                <ReviewItem key={type} label={DOCUMENT_GROUP[type].title} value={fileCountLabel(documents[type].length)} />
              ))}
            </dl>
          </>
        )}
      </Modal>

      <Modal
        open={confirmingCancel}
        onClose={() => setConfirmingCancel(false)}
        title="Cancelar solicitud"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmingCancel(false)}>
              Seguir cargando
            </Button>
            <Button variant="danger" onClick={onCancel}>
              Descartar
            </Button>
          </>
        }
      >
        <p>Se van a perder los datos y archivos cargados.</p>
      </Modal>
    </>
  )
}

function ReviewItem({ label, value, full = false }: { label: string; value: string; full?: boolean }) {
  return (
    <div className={cn('review-list__item', full && 'review-list__item--full')}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
