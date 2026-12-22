import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FieldLabel, Modal } from '@/shared/components/ui'
import { useToast } from '@/app/providers/ToastContext'
import { cn } from '@/shared/lib/cn'
import { useDismissQuotationRequest } from '../api/requests.queries'
import {
  DISMISSAL_REASON_MAX_LENGTH,
  dismissalFormSchema,
  emptyDismissalForm,
  type DismissalFormValues,
} from '../schemas/dismissal.schema'
import type { QuotationRequest } from '../types/request'
import {
  blockedMessage,
  blockingLines,
  blockingQuotationsOf,
  dismissalEffects,
  dismissedMessage,
  draftsNotice,
  type DismissalLine,
} from '../utils/dismissal'
import { dismissalErrorMessage, dismissalReasonError } from '../utils/errorMessages'

interface DismissRequestModalProps {
  request: QuotationRequest
  onClose: () => void
}

const FORM_ID = 'dismissal-form'

/**
 * "Desestimar solicitud" (CU-62, `modalDesestimar` del prototipo). Con una
 * cotización adjudicada o vigente no pide el motivo: muestra "No se puede
 * desestimar" con las que lo impiden, sin llamar a la API. Si no, advierte que
 * es definitivo, lista los borradores que se eliminan y las vencidas que se
 * conservan, y desestima recién al confirmar.
 */
export function DismissRequestModal({ request, onClose }: DismissRequestModalProps) {
  // Se calcula al abrir: después de desestimar, el detalle ya no tiene los borradores.
  const [blocked, setBlocked] = useState(() => {
    const blocking = blockingQuotationsOf(request)
    return blocking.length > 0
      ? { message: blockedMessage(request, blocking), lines: blockingLines(request, blocking) }
      : null
  })

  if (blocked) return <BlockedModal message={blocked.message} lines={blocked.lines} onClose={onClose} />
  return (
    <ConfirmDismissalModal
      request={request}
      onClose={onClose}
      onBlocked={(message, lines) => setBlocked({ message, lines })}
    />
  )
}

function DismissalList({ lines }: { lines: DismissalLine[] }) {
  if (lines.length === 0) return null
  return (
    <ul className="confirm-list">
      {lines.map((line) => (
        <li key={line.id} className="confirm-list__item">
          <span className="confirm-list__text">
            <b>{line.title}</b>
            {line.detail && <span>{line.detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

function BlockedModal({ message, lines, onClose }: { message: string; lines: DismissalLine[]; onClose: () => void }) {
  return (
    <Modal open size="sm" onClose={onClose} title="No se puede desestimar" footer={<Button onClick={onClose}>Entendido</Button>}>
      <p>{message}</p>
      <DismissalList lines={lines} />
    </Modal>
  )
}

interface ConfirmDismissalModalProps {
  request: QuotationRequest
  onClose: () => void
  /** La API respondió que no se puede (otra persona emitió o adjudicó mientras tanto). */
  onBlocked: (message: string, lines: DismissalLine[]) => void
}

function ConfirmDismissalModal({ request, onClose, onBlocked }: ConfirmDismissalModalProps) {
  const showToast = useToast()
  const dismiss = useDismissQuotationRequest(request.id)
  const [{ draftCodes, lines }] = useState(() => dismissalEffects(request))
  const notice = draftsNotice(draftCodes)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DismissalFormValues>({
    resolver: zodResolver(dismissalFormSchema),
    defaultValues: emptyDismissalForm,
  })

  const submit = handleSubmit(({ reason }) => {
    dismiss.mutate(reason, {
      onSuccess: (result) => {
        if (!result.dismissed) {
          // El texto es el del prototipo; el `message` de la API es informativo.
          const { blockingQuotations } = result
          onBlocked(blockedMessage(request, blockingQuotations), blockingLines(request, blockingQuotations))
          return
        }
        // 'info' y no 'success': una baja no es un logro (rules/frontend.md).
        showToast('info', dismissedMessage(request.code, draftCodes))
        onClose()
      },
      onError: (error) => {
        const reasonError = dismissalReasonError(error)
        if (reasonError) {
          setError('reason', { message: reasonError }, { shouldFocus: true })
          return
        }
        // El modal queda abierto con el motivo: no cambió nada y se puede reintentar.
        showToast('error', dismissalErrorMessage(error))
      },
    })
  })

  return (
    <Modal
      open
      tone="danger"
      size="md"
      onClose={onClose}
      title="Desestimar solicitud"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={dismiss.isPending}>
            Cancelar
          </Button>
          <Button variant="danger" type="submit" form={FORM_ID} disabled={dismiss.isPending}>
            {dismiss.isPending ? 'Desestimando…' : 'Desestimar solicitud'}
          </Button>
        </>
      }
    >
      <p>
        ¿Seguro que querés desestimar la solicitud <strong>{request.code}</strong>? La desestimación es definitiva: la
        solicitud no va a admitir nuevas cotizaciones. Si el cliente vuelve a pedir el trabajo, se registra como una
        nueva solicitud.
      </p>

      <DismissalList lines={lines} />

      {notice && (
        <div className="form-notice form-notice--warning">
          <p>{notice}</p>
        </div>
      )}

      <form id={FORM_ID} onSubmit={submit} noValidate>
        <div className={cn('form-field form-field--full', errors.reason && 'form-field--error')}>
          <FieldLabel htmlFor="dismissal-reason" required>
            Motivo
          </FieldLabel>
          <textarea
            id="dismissal-reason"
            className="form-field__textarea"
            rows={3}
            maxLength={DISMISSAL_REASON_MAX_LENGTH}
            placeholder="Ej: El cliente canceló el pedido"
            aria-invalid={errors.reason ? true : undefined}
            {...register('reason')}
          />
          {errors.reason && <span className="form-field__error">{errors.reason.message}</span>}
        </div>
      </form>
    </Modal>
  )
}
