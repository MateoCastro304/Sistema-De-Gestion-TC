import { useToast } from '@/app/providers/ToastContext'
import { Button, Modal } from '@/shared/components/ui'
import { useDeleteItem } from '../api/quotations.queries'
import type { Quotation, QuotationItem } from '../types/quotation'
import { quotationErrorMessage } from '../utils/errorMessages'
import { partLabel } from '../utils/format'

interface DeleteItemModalProps {
  quotation: Quotation
  item: QuotationItem
  onClose: () => void
}

/** Eliminar un ítem del borrador, con su confirmación (`modalBorrarItem` del prototipo; escenarios 99 a 101). */
export function DeleteItemModal({ quotation, item, onClose }: DeleteItemModalProps) {
  const showToast = useToast()
  const remove = useDeleteItem(quotation.id, quotation.request.id)
  // La pieza se conserva si figura en otro ítem, de cualquier cotización (RN47, D-97).
  const partKept = item.part.otherItemCount > 0
  const part = partLabel(item.part)

  const confirm = () =>
    remove.mutate(item.id, {
      onSuccess: () => {
        showToast('info', partKept ? 'Ítem eliminado. La pieza se conserva.' : 'Ítem y pieza eliminados.')
        onClose()
      },
      onError: (error) => {
        showToast('error', quotationErrorMessage(error, 'No se pudo eliminar el ítem.'))
        onClose()
      },
    })

  return (
    <Modal
      open
      tone="danger"
      size="md"
      onClose={onClose}
      title="Eliminar ítem"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={remove.isPending}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={confirm} disabled={remove.isPending}>
            {remove.isPending ? 'Eliminando…' : 'Eliminar ítem'}
          </Button>
        </>
      }
    >
      <p>
        ¿Seguro que querés eliminar el ítem <strong>{item.description}</strong> de {quotation.code}?
        {partKept && ` La pieza ${part} se conserva porque figura en otros ítems.`}
      </p>
      {!partKept && (
        <p className="form-notice quotation-notice">{`La pieza ${part} no figura en ningún otro ítem: también se elimina.`}</p>
      )}
    </Modal>
  )
}
