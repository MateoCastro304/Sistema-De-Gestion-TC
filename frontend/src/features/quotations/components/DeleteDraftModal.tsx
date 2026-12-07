import { useToast } from '@/app/providers/ToastContext'
import { Button, Modal } from '@/shared/components/ui'
import type { Quotation } from '../types/quotation'
import { useDeleteQuotation } from '../api/quotations.queries'
import { quotationErrorMessage } from '../utils/errorMessages'

interface DeleteDraftModalProps {
  quotation: Quotation
  /** Si es la única cotización de la solicitud, la solicitud vuelve a Pendiente (RN45). */
  isOnlyQuotation: boolean
  onClose: () => void
  /** Ya eliminado: la pantalla vuelve a la solicitud. */
  onDeleted: () => void
}

/** Eliminar un borrador, con su confirmación (escenarios 41, 42 y 67). */
export function DeleteDraftModal({ quotation, isOnlyQuotation, onClose, onDeleted }: DeleteDraftModalProps) {
  const showToast = useToast()
  const remove = useDeleteQuotation(quotation.id, quotation.request.id)

  const confirm = () =>
    remove.mutate(undefined, {
      onSuccess: () => {
        showToast(
          'info',
          `Borrador ${quotation.code} eliminado. ${
            isOnlyQuotation ? 'La solicitud volvió a Pendiente.' : 'La solicitud sigue En cotización.'
          }`,
        )
        onDeleted()
      },
      onError: (error) => {
        showToast('error', quotationErrorMessage(error, 'No se pudo eliminar el borrador.'))
        onClose()
      },
    })

  return (
    <Modal
      open
      tone="danger"
      size="sm"
      onClose={onClose}
      title="Eliminar borrador"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={remove.isPending}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={confirm} disabled={remove.isPending}>
            {remove.isPending ? 'Eliminando…' : 'Eliminar borrador'}
          </Button>
        </>
      }
    >
      <p>
        ¿Seguro que querés eliminar el borrador <strong>{quotation.code}</strong>? Se eliminan también sus ítems y el número no se vuelve
        a usar.
      </p>
      <p className="form-notice quotation-notice">
        {isOnlyQuotation
          ? 'Es la única cotización de la solicitud: la solicitud vuelve a Pendiente.'
          : 'La solicitud sigue En cotización porque tiene otras cotizaciones.'}
      </p>
    </Modal>
  )
}
