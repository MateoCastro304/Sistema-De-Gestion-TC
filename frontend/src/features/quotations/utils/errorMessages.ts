import { isApiError } from '@/shared/api/ApiError'

/**
 * Qué decirle al usuario cuando la API rechaza una operación sobre una
 * cotización. Se decide por `code` (contrato §5.3); los textos son los del
 * prototipo.
 */

const MESSAGES: Record<string, string> = {
  QUOTATION_REQUEST_CLOSED: 'La solicitud está cerrada: no admite nuevas cotizaciones.',
  QUOTATION_NOT_DRAFT: 'La cotización ya fue emitida: solo se modifica o se elimina un borrador.',
  QUOTATION_NOT_FOUND: 'La cotización ya no existe.',
  QUOTATION_WITHOUT_ITEMS: 'La cotización no tiene ítems. Agregá al menos uno para poder emitirla.',
  PAYMENT_TERMS_REQUIRED: 'Registrá la condición de pago en las condiciones comerciales antes de emitir la cotización.',
}

export function quotationErrorMessage(error: unknown, fallback: string): string {
  if (!isApiError(error)) return fallback
  return (error.code && MESSAGES[error.code]) || error.message || fallback
}

/**
 * Las condiciones comerciales (CU-14.3): sin ítems, el mensaje es el del
 * contrato y el prototipo ("Las condiciones comerciales se cargan…"), no el
 * de la emisión. Los demás códigos, como en el resto de la cotización.
 */
export function conditionsErrorMessage(error: unknown, fallback: string): string {
  if (isApiError(error) && error.code === 'QUOTATION_WITHOUT_ITEMS') {
    return 'Las condiciones comerciales se cargan cuando la cotización tiene al menos un ítem.'
  }
  return quotationErrorMessage(error, fallback)
}

/** Los `422` de la emisión: se muestran en el mismo diálogo "No se puede emitir". */
export function isIssueBlocked(error: unknown): boolean {
  return isApiError(error) && (error.code === 'QUOTATION_WITHOUT_ITEMS' || error.code === 'PAYMENT_TERMS_REQUIRED')
}
