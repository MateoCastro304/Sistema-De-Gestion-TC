import { Modal } from '@/shared/components/ui'
import { useToast } from '@/app/providers/ToastContext'
import type { Factory } from '../types/factory'
import { useCreateFactory } from '../api/customers.queries'
import { toFactoryInput, type FactoryFormValues } from '../schemas/factory.schema'
import { FactoryForm, type FactoryFormControls } from './FactoryForm'
import { factoryErrorMessage, factoryFieldErrors, reactivatedMessage } from '../utils/errorMessages'

interface FactoryFormModalProps {
  open: boolean
  onClose: () => void
  /** Called with the freshly created factory, so the caller can pre-select it. */
  onCreated: (factory: Factory) => void
}

/**
 * Inline "nueva fábrica" (CU-58), opened from the customer form when the
 * factory the user is looking for is not in the selector yet.
 */
export function FactoryFormModal({
  open,
  onClose,
  onCreated,
}: FactoryFormModalProps) {
  const showToast = useToast()
  const create = useCreateFactory()

  const handleSubmit = (values: FactoryFormValues, controls: FactoryFormControls) => {
    create.mutate(toFactoryInput(values), {
      onSuccess: ({ factory, reactivated }) => {
        showToast(
          'success',
          reactivated ? reactivatedMessage(factory.activeManagerCount) : `Fábrica "${factory.name}" registrada.`,
        )
        onCreated(factory)
        onClose()
      },
      onError: (error) => {
        // Formato o unicidad del código, el CUIT o el nombre: se marcan en su campo.
        const fieldErrors = factoryFieldErrors(error)
        if (fieldErrors.length > 0) {
          controls.setFieldErrors(fieldErrors)
          return
        }
        showToast('error', factoryErrorMessage(error, 'No se pudo registrar la fábrica.'))
      },
    })
  }

  return (
    <Modal open={open} onClose={onClose} title="Nueva fábrica">
      {open && (
        <FactoryForm
          // Remount per open so the fields reset between visits.
          key={open ? 'open' : 'closed'}
          onSubmit={handleSubmit}
          onCancel={onClose}
          submitting={create.isPending}
          submitLabel="Crear fábrica"
        />
      )}
    </Modal>
  )
}
