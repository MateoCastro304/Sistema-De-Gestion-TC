import { z } from 'zod'
import type { ChangePasswordRequest } from '../types/session'

/** "Repetir nueva contraseña" distinta de la nueva (CA-3.3). */
export const PASSWORDS_MISMATCH_MESSAGE = 'Las contraseñas nuevas no coinciden'

/**
 * Validación de "Cambiar contraseña" (CU-54). En el cliente sólo se marcan
 * los campos vacíos y la confirmación distinta, sin llamar a la API (CA-3.3).
 * La política de la nueva (8 caracteres, un número, máximo 72), la actual
 * incorrecta y la reutilizada las responde la API y se marcan en su campo.
 * Las contraseñas se comparan tal cual: no se recortan.
 */
export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Ingresá tu contraseña actual'),
    newPassword: z.string().min(1, 'Ingresá la nueva contraseña'),
    /** Sólo del formulario: a la API llega una sola contraseña nueva. */
    newPasswordConfirmation: z.string().min(1, 'Repetí la nueva contraseña'),
  })
  .refine((values) => values.newPassword === values.newPasswordConfirmation, {
    message: PASSWORDS_MISMATCH_MESSAGE,
    path: ['newPasswordConfirmation'],
    // Como en el prototipo, se avisa junto con los otros errores, pero sólo
    // si las dos nuevas están escritas (una vacía ya tiene su propio error).
    when: ({ value }) => {
      const { newPassword, newPasswordConfirmation } = value as Partial<Record<string, unknown>>
      return typeof newPassword === 'string' && newPassword !== '' && typeof newPasswordConfirmation === 'string' && newPasswordConfirmation !== ''
    },
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>

export const emptyChangePasswordForm = (): ChangePasswordFormValues => ({
  currentPassword: '',
  newPassword: '',
  newPasswordConfirmation: '',
})

/** Del formulario validado al cuerpo de `POST /auth/change-password`. */
export function toChangePasswordRequest(values: ChangePasswordFormValues): ChangePasswordRequest {
  return { currentPassword: values.currentPassword, newPassword: values.newPassword }
}
