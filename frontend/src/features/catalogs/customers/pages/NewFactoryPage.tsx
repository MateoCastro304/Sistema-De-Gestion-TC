import { useNavigate, Link } from 'react-router'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoTaller from '@/assets/foto-dispositivo.webp'
import { useToast } from '@/app/providers/ToastContext'
import { useCreateFactory } from '../api/customers.queries'
import { toFactoryInput, type FactoryFormValues } from '../schemas/factory.schema'
import { FactoryForm, type FactoryFormControls } from '../components/FactoryForm'
import { factoryErrorMessage, factoryFieldErrors, reactivatedMessage } from '../utils/errorMessages'

/** CU-58 Registrar Fábrica. */
export function NewFactoryPage() {
  const navigate = useNavigate()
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
        void navigate(`/catalogos/fabricas/${factory.id}`)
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
            <Link to="/catalogos/fabricas" className="back-link">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Fábricas
            </Link>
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
        onCancel={() => navigate('/catalogos/fabricas')}
        submitting={create.isPending}
        submitLabel="Crear fábrica"
      />
    </>
  )
}
