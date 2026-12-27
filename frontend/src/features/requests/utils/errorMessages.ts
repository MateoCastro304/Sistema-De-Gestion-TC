import { isApiError, type FieldError } from '@/shared/api/ApiError'
import type { QuotationRequestFormValues } from '../schemas/quotation-request.schema'

type FormField = keyof QuotationRequestFormValues

/** Los campos del cuerpo que tienen un campo en el formulario. `factoryId` va con el encargado. */
const FIELD_OF: Record<string, FormField> = {
  factoryId: 'managerId',
  managerId: 'managerId',
  requestDate: 'requestDate',
  customerReference: 'customerReference',
  description: 'description',
  assigneeId: 'assigneeId',
}

/** Los 422 del alta que se marcan en un campo (contrato §3.11). El mensaje es el de la API. */
const FIELD_OF_CODE: Record<string, FormField> = {
  REQUESTER_INACTIVE: 'managerId',
  ASSIGNEE_NOT_AVAILABLE: 'assigneeId',
}

/** Errores del alta para marcar en el formulario: los `details` del 400 y los 422 de un campo. */
export function quotationRequestFieldErrors(error: unknown): (FieldError & { field: FormField })[] {
  if (!isApiError(error)) return []
  const byCode = error.code ? FIELD_OF_CODE[error.code] : undefined
  if (byCode) return [{ field: byCode, message: error.message }]
  return error.details.flatMap((detail) => {
    const field = FIELD_OF[detail.field]
    return field ? [{ field, message: detail.message }] : []
  })
}

/**
 * Mensaje de aviso (toast) cuando el error no es de un campo. Red, servidor
 * y permisos ya traen su texto en español; el resto cae en `fallback`.
 */
export function quotationRequestErrorMessage(error: unknown, fallback: string): string {
  if (isApiError(error) && (error.isNetworkError || error.isServer || error.isAuth)) return error.message
  return fallback
}

/** El `400` del motivo de la desestimación (CU-62): su mensaje va en el campo. */
export function dismissalReasonError(error: unknown): string | null {
  if (!isApiError(error)) return null
  return error.details.find((detail) => detail.field === 'reason')?.message ?? null
}

/**
 * El aviso cuando la desestimación falla y no es un error del motivo. La
 * solicitud ya cerrada y la sesión traen su texto; el resto (red, servidor)
 * es el del prototipo: no cambió nada y se puede reintentar.
 */
export function dismissalErrorMessage(error: unknown): string {
  if (isApiError(error) && (error.code === 'QUOTATION_REQUEST_CLOSED' || error.isAuth)) return error.message
  return 'No se pudo desestimar la solicitud. No se guardó ningún cambio: intentá de nuevo.'
}

/**
 * El mensaje de un archivo que no se pudo subir después del alta. El contrato
 * pide informar cuál es (§3.11): en un 400 el texto está en `details` (formato y
 * tamaño ya nombran el archivo); si el mensaje no lo nombra (un solo PDF, red,
 * `FILE_NOT_UPLOADED`, `FILE_SIZE_MISMATCH`), se le antepone «archivo».
 */
export function uploadErrorMessage(fileName: string, error: unknown): string {
  const message = isApiError(error)
    ? (error.details[0]?.message ?? error.message)
    : 'Ocurrió un error inesperado en la aplicación.'
  return message.includes(fileName) ? message : `«${fileName}»: ${message}`
}
