import { Button, Modal } from '@/shared/components/ui'

interface LeavePurchaseOrderModalProps {
  onStay: () => void
  onLeave: () => void
}

/** "Cancelar" con datos cargados (CU-23, A10; prototipo, `ocCancelar`). */
export function LeavePurchaseOrderModal({ onStay, onLeave }: LeavePurchaseOrderModalProps) {
  return (
    <Modal
      open
      size="sm"
      tone="danger"
      onClose={onStay}
      title="Salir sin registrar"
      footer={
        <>
          <Button variant="outline" onClick={onStay}>
            Seguir cargando
          </Button>
          <Button variant="danger" onClick={onLeave}>
            Salir
          </Button>
        </>
      }
    >
      <p>Se descartan los datos cargados: la orden de compra no se registra y la cotización sigue en Cotizado.</p>
    </Modal>
  )
}
