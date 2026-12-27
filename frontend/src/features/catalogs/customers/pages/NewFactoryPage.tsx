import { BackLink } from '@/shared/components/ui'
import { useGoBack } from '@/shared/hooks/useGoBack'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoTaller from '@/assets/foto-dispositivo.webp'
import { useToast } from '@/app/providers/ToastContext'
import { useCreateFactory } from '../api/customers.queries'
import { toFactoryInput, type FactoryFormValues } from '../schemas/factory.schema'
import { FactoryForm, type FactoryFormControls } from '../components/FactoryForm'
import { factoryErrorMessage, factoryFieldErrors, reactivatedMessage } from '../utils/errorMessages'

/** CU-58 Registrar Fábrica. */
export function NewFactoryPage() {
  const { goBack, leaveTo } = useGoBack('/catalogos/fabricas')
  const showToast = useToast()
  const create = useCreateFactory()

  const handleSubmit = (values: FactoryFormValues, controls: FactoryFormControls) => {
    create.mutate(toFactoryInput(values), {
      onSuccess: ({ factory, reactivated }) => {
        // Con el CUIT de una fábrica dada de baja, el backend la reactiva (D-96).
        showToast(
          'success',
          reactivated ? reactivatedMessage(factory.activeManagerCount) : 'Fábrica creada. Ya podés cargar sus encargados.',
        )
        // Como el prototipo: se abre su detalle, desde donde se cargan los encargados.
        leaveTo(`/catalogos/fabricas/${factory.id}`)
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
    <>
      {/* Rediseño: mismo panel azul que el listado y el detalle. El
          "← Volver" pasa al botón redondo de la izquierda. */}
      <div className="page-header page-header--foto" style={heroPhoto(fotoTaller)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            <BackLink fallback="/catalogos/fabricas" />
            <div>
              <h1 className="page-header__title">Nueva fábrica</h1>
              <p className="page-header__subtitle">
                Después de crearla podés cargar sus encargados.
              </p>
            </div>
          </div>
        </div>
      </div>

      <FactoryForm
        onSubmit={handleSubmit}
        onCancel={goBack}
        submitting={create.isPending}
        submitLabel="Crear fábrica"
      />
    </>
  )
}
