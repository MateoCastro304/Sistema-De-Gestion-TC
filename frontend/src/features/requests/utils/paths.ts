/** Las URLs de solicitudes (las mismas que `MODULE_PATHS` de los paneles). */
export const REQUESTS_PATH = '/solicitudes'
export const NEW_REQUEST_PATH = '/solicitudes/nueva'

/** El detalle de una solicitud (CU-67). */
export function requestPath(id: number): string {
  return `${REQUESTS_PATH}/${id}`
}
