import { Button, Modal } from '@/shared/components/ui'

interface DeleteComponentModalProps {
  description: string
  /** Cuántos subcomponentes tiene, en todos los niveles: se eliminan con él. */
  subcomponentCount: number
  onConfirm: () => void
  onClose: () => void
}

/** El final de la pregunta; con un solo subcomponente, en singular (decisión del desarrollador). */
function consequence(count: number): string {
  if (count === 0) return '? Se recalculan los totales del conjunto.'
  if (count === 1) return '? También se elimina su subcomponente y se recalculan los totales.'
  return `? También se eliminan sus ${count} subcomponentes y se recalculan los totales.`
}

/**
 * "Eliminar componente" (CU-14.2, `modalBorrarComp` del prototipo): se quita
 * de la lista con sus subcomponentes; se registra al confirmar el ítem.
 */
export function DeleteComponentModal({ description, subcomponentCount, onConfirm, onClose }: DeleteComponentModalProps) {
  return (
    <Modal
      open
      tone="danger"
      size="sm"
      onClose={onClose}
      title="Eliminar componente"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Eliminar componente
          </Button>
        </>
      }
    >
      <p>
        ¿Seguro que querés eliminar el componente <strong>{description}</strong>
        {consequence(subcomponentCount)}
      </p>
    </Modal>
  )
}
