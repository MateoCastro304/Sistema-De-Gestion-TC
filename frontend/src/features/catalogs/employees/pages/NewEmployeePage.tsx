import { BackLink } from '@/shared/components/ui'
import { useGoBack } from '@/shared/hooks/useGoBack'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoPrensa from '@/assets/foto-prensa.webp'
import { EmployeeForm } from '../components/EmployeeForm'

const LIST_PATH = '/administracion/empleados'

/** CU-45 Registrar empleado. Al terminar abre el detalle del empleado nuevo. */
export function NewEmployeePage() {
  const { goBack, leaveTo } = useGoBack(LIST_PATH)

  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoPrensa)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            <BackLink fallback={LIST_PATH} />
            <div>
              <h1 className="page-header__title">Nuevo empleado</h1>
              <p className="page-header__subtitle">
                Los campos marcados con * son obligatorios. Después le podés crear un usuario.
              </p>
            </div>
          </div>
        </div>
      </div>

      <EmployeeForm
        onCreated={(employee) => leaveTo(`${LIST_PATH}/${employee.id}`)}
        onCancel={goBack}
      />
    </>
  )
}
