import { useState } from 'react'
import { Avatar, Button, FieldLabel, IconTrash, Modal } from '@/shared/components/ui'
import { useToast } from '@/app/providers/ToastContext'
import type { Customer } from '../types/customer'
import type { BlockingQuotation, Factory } from '../types/factory'
import { useDeactivateFactory } from '../api/customers.queries'
import { customerFullName, factoryErrorMessage } from '../utils/errorMessages'

/** Largo máximo del motivo (contrato, `DELETE /factories/{id}`). */
const MAX_REASON = 255

interface DeactivateFactoryModalProps {
  open: boolean
  onClose: () => void
  factory: Pick<Factory, 'id' | 'name' | 'code'>
  /** Sus encargados activos: se dan de baja con ella y se listan para que se vea a quiénes afecta. */
  activeManagers: Customer[]
}

/** Aviso de la ventana según cuántos encargados se dan de baja (prototipo). */
function managersNotice(count: number): string {
  if (count === 0) return 'La fábrica no tiene encargados activos.'
  if (count === 1) return 'También se da de baja su encargado (el de la lista).'
  return `También se dan de baja sus ${count} encargados (los de la lista).`
}

/** Aviso al terminar (prototipo). */
function successMessage(count: number): string {
  if (count === 0) return 'Fábrica dada de baja.'
  if (count === 1) return 'Fábrica dada de baja junto con su encargado.'
  return `Fábrica dada de baja junto con sus ${count} encargados.`
}

/**
 * "Dar de baja fábrica" (CU-61): pide confirmación con sus encargados activos
 * y un motivo opcional. Si la fábrica tiene cotizaciones en curso no se da de
 * baja y la ventana las lista.
 */
export function DeactivateFactoryModal(props: DeactivateFactoryModalProps) {
  // Se monta en cada apertura: el motivo y el bloqueo arrancan vacíos.
  if (!props.open) return null
  return <DeactivateFactoryDialog {...props} />
}

function DeactivateFactoryDialog({ open, onClose, factory, activeManagers }: DeactivateFactoryModalProps) {
  const showToast = useToast()
  const deactivate = useDeactivateFactory(factory.id)
  const [reason, setReason] = useState('')
  const [blocked, setBlocked] = useState<{ message: string; quotations: BlockingQuotation[] } | null>(null)
  const count = activeManagers.length

  const confirm = () => {
    deactivate.mutate(reason.trim() || null, {
      onSuccess: (result) => {
        if (!result.deactivated) {
          setBlocked({ message: result.message, quotations: result.blockingQuotations })
          return
        }
        // 'info' y no 'success': una baja no es un logro (rules/frontend.md).
        showToast('info', successMessage(count))
        onClose()
      },
      onError: (error) => {
        showToast('error', factoryErrorMessage(error, 'No se pudo dar de baja la fábrica.'))
        onClose()
      },
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Dar de baja fábrica"
      tone="danger"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={deactivate.isPending}>
            Cancelar
          </Button>
          {/* Con cotizaciones en curso no se puede: solo queda cerrar. */}
          {!blocked && (
            <Button variant="danger" onClick={confirm} disabled={deactivate.isPending}>
              <IconTrash />
              {deactivate.isPending ? 'Dando de baja…' : 'Dar de baja'}
            </Button>
          )}
        </>
      }
    >
      <p>
        ¿Seguro que querés dar de baja <strong>{factory.name}</strong>? Su código {factory.code} no se va a poder
        volver a usar.
      </p>

      {count > 0 && (
        <ul className="confirm-list">
          {activeManagers.map((manager) => (
            <li key={`${manager.factoryId}-${manager.id}`} className="confirm-list__item">
              <Avatar name={customerFullName(manager)} icon="encargado" shape="round" />
              <span className="confirm-list__text">
                <b>{customerFullName(manager)}</b>
                {manager.mail && <span>{manager.mail}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="form-notice form-notice--warning">
        <p>{managersNotice(count)}</p>
      </div>

      <div className="form-field">
        <FieldLabel htmlFor="factory-deactivation-reason" optional>
          Motivo de la baja
        </FieldLabel>
        <textarea
          id="factory-deactivation-reason"
          className="form-field__textarea"
          rows={2}
          maxLength={MAX_REASON}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>

      {/* 409 FACTORY_HAS_ACTIVE_QUOTATIONS: no cambió nada; se listan las que bloquean. */}
      {blocked && (
        <div className="form-notice form-notice--warning" role="alert">
          <div>
            <p>{blocked.message}</p>
            <ul className="confirm-list">
              {blocked.quotations.map((quotation) => (
                <li key={quotation.id} className="confirm-list__item">
                  <span className="confirm-list__text">
                    <b>{quotation.number}</b>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Modal>
  )
}
