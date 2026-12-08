import { http } from '@/shared/api/http'
import type { ChangePasswordRequest, LoginRequest, SessionResponse } from '../types/session'

const AUTH = '/auth'

/** Inicia sesión. El servidor deja la cookie del refresh token. */
export async function login(input: LoginRequest): Promise<SessionResponse> {
  const { data } = await http.post<SessionResponse>(`${AUTH}/login`, input)
  return data
}

/** Renueva el accessToken con la cookie del refresh token, sin cuerpo (D-45). */
export async function refresh(): Promise<SessionResponse> {
  const { data } = await http.post<SessionResponse>(`${AUTH}/refresh`)
  return data
}

/** Cierra la sesión en el servidor. Responde 204 siempre y borra la cookie. */
export async function logout(): Promise<void> {
  await http.post(`${AUTH}/logout`)
}

/**
 * Cambia la contraseña del usuario de la sesión (CU-54). Responde 204; la
 * sesión sigue abierta con el mismo token (D-55).
 */
export async function changePassword(input: ChangePasswordRequest): Promise<void> {
  await http.post(`${AUTH}/change-password`, input)
}