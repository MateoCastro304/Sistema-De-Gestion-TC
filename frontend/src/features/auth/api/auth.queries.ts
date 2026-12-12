import { useMutation } from '@tanstack/react-query'
import { changePassword, login } from './auth.api'

/**
 * Iniciar sesión (CU-53). Es una mutación: no se cachea ni se reintenta
 * (un reintento sumaría otro intento fallido). Por eso no hay `auth.keys.ts`.
 */
export function useLogin() {
  return useMutation({ mutationFn: login })
}

/**
 * Cambiar la contraseña propia (CU-54). Mutación sin caché: no cambia ningún
 * dato que se muestre, así que no invalida nada.
 */
export function useChangePassword() {
  return useMutation({ mutationFn: changePassword })
}
