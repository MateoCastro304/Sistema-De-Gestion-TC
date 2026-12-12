import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useToast } from '@/app/providers/ToastContext'
import { isApiError } from '@/shared/api/ApiError'
import { PasswordField } from '@/shared/components/forms/PasswordField'
import { Button, Modal } from '@/shared/components/ui'
import { useChangePassword } from '../api/auth.queries'
import {
  changePasswordFormSchema,
  emptyChangePasswordForm,
  PASSWORDS_MISMATCH_MESSAGE,
  toChangePasswordRequest,
  type ChangePasswordFormValues,
} from '../schemas/change-password.schema'

/** El botón del pie envía el formulario por su id: están en lugares distintos del Modal. */
const FORM_ID = 'change-password-form'

/** Los campos del formulario que la API puede nombrar en `details`. */
const API_FIELDS = new Set<string>(['currentPassword', 'newPassword'])

/** Los `code` del contrato que marcan un campo de esta ventana. */
const FIELD_ERROR_CODES = new Set<string>(['VALIDATION_ERROR', 'INVALID_CURRENT_PASSWORD', 'PASSWORD_REUSED'])

type PasswordInput = keyof ChangePasswordFormValues

const ALL_HIDDEN: Record<PasswordInput, boolean> = {
  currentPassword: false,
  newPassword: false,
  newPasswordConfirmation: false,
}

interface ChangePasswordModalProps {
  open: boolean
  onClose: () => void
}

/**
 * Ventana "Cambiar contraseña" del menú de usuario (CU-54). Al terminar, la
 * sesión sigue abierta (D-55) y se avisa que la anterior ya no sirve.
 */
export function ChangePasswordModal({ open, onClose }: ChangePasswordModalProps) {
  const showToast = useToast()
  const change = useChangePassword()
  // Cada campo tiene su ojo: muestra u oculta solo esa contraseña.
  const [visible, setVisible] = useState<Record<PasswordInput, boolean>>(ALL_HIDDEN)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: emptyChangePasswordForm(),
  })

  // Cada vez que se abre, arranca vacía y sin los errores de antes.
  useEffect(() => {
    if (open) reset(emptyChangePasswordForm())
  }, [open, reset])

  // Al cerrarse vuelve a ocultar las contraseñas para la próxima vez.
  const close = () => {
    setVisible(ALL_HIDDEN)
    onClose()
  }

  // Como en el prototipo, "no coinciden" se avisa mientras se escribe, en
  // cuanto la repetición es tan larga como la nueva y no es igual.
  const [newPassword, confirmation] = useWatch({ control, name: ['newPassword', 'newPasswordConfirmation'] })
  const liveMismatch = confirmation !== '' && confirmation.length >= newPassword.length && confirmation !== newPassword
  const confirmationError =
    errors.newPasswordConfirmation?.message ?? (liveMismatch ? PASSWORDS_MISMATCH_MESSAGE : undefined)

  const submit = handleSubmit((values) => {
    change.mutate(toChangePasswordRequest(values), {
      onSuccess: () => {
        showToast('success', 'Contraseña actualizada. La anterior ya no sirve para ingresar.')
        close()
      },
      onError: (error) => {
        if (!isApiError(error)) {
          showToast('error', 'No se pudo cambiar la contraseña.')
          return
        }
        // La sesión ya estaba cerrada (por ejemplo, cambiaron la contraseña
        // desde otro equipo): http llevó al ingreso, no hay nada que avisar.
        if (error.isSessionEnd) return
        // 400 VALIDATION_ERROR, INVALID_CURRENT_PASSWORD y PASSWORD_REUSED
        // dicen en `details` qué campo marcar, con el mensaje para el usuario.
        const fieldErrors = error.code && FIELD_ERROR_CODES.has(error.code)
          ? error.details.filter((detail) => API_FIELDS.has(detail.field))
          : []
        if (fieldErrors.length > 0) {
          fieldErrors.forEach((detail) =>
            setError(
              detail.field as keyof ChangePasswordFormValues,
              { type: 'server', message: detail.message },
              { shouldFocus: true },
            ),
          )
          return
        }
        // Sin red o error del servidor: el mensaje ya viene para el usuario.
        showToast('error', error.message)
      },
    })
  })

  const toggleVisible = (field: PasswordInput) => () =>
    setVisible((current) => ({ ...current, [field]: !current[field] }))

  return (
    <Modal
      open={open}
      onClose={close}
      title="Cambiar contraseña"
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={close} disabled={change.isPending}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} disabled={change.isPending}>
            {change.isPending ? 'Guardando…' : 'Cambiar contraseña'}
          </Button>
        </>
      }
    >
      <p>La nueva contraseña tiene que tener al menos 8 caracteres y un número.</p>
      <form id={FORM_ID} onSubmit={submit} noValidate>
        <PasswordField
          id="change-password-current"
          label="Contraseña actual"
          required
          placeholder="Tu contraseña de hoy"
          autoComplete="current-password"
          autoFocus
          visible={visible.currentPassword}
          onToggleVisible={toggleVisible('currentPassword')}
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <PasswordField
          id="change-password-new"
          label="Nueva contraseña"
          required
          placeholder="Mínimo 8 caracteres y un número"
          visible={visible.newPassword}
          onToggleVisible={toggleVisible('newPassword')}
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <PasswordField
          id="change-password-confirmation"
          label="Repetir nueva contraseña"
          required
          placeholder="Escribila de nuevo"
          visible={visible.newPasswordConfirmation}
          onToggleVisible={toggleVisible('newPasswordConfirmation')}
          error={confirmationError}
          {...register('newPasswordConfirmation')}
        />
      </form>
    </Modal>
  )
}
