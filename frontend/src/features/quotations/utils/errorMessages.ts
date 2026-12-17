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

// ── Ítems (CU-14.1) ─────────────────────────────────────────────────────

/** Un error de la API ubicado en un campo de la carga del ítem. */
export interface ItemFieldError {
  /** La ruta en el formulario: `material.supplierId`, `ownProcesses.0.description`. */
  path: string
  message: string
  /** El paso visible donde está el campo (ver `ITEM_STEPS`). */
  step: number
}

/** En qué paso visible se carga cada grupo de campos del cuerpo. */
const STEP_OF_FIELD: Record<string, number> = {
  type: 0,
  part: 0,
  description: 0,
  quantity: 0,
  deliveryDays: 0,
  documentIds: 0,
  material: 1,
  ownProcesses: 2,
  outsourcedProcesses: 3,
  painting: 4,
  spareParts: 5,
}

/**
 * Los `details` de un rechazo del alta o la modificación (`400`, `409`), con
 * el campo traducido a la ruta del formulario: el contrato escribe
 * `ownProcesses[0].description` y el formulario `ownProcesses.0.description`.
 * El `409` de la pieza viene en `part.mode` o `part.drawingNumber`: se muestra
 * en el bloque "Pieza" (`part.choice`).
 */
export function itemFieldErrors(error: unknown): ItemFieldError[] {
  if (!isApiError(error)) return []
  return error.details.flatMap((detail) => {
    const root = detail.field.split(/[.[]/)[0]
    const step = STEP_OF_FIELD[root]
    if (step === undefined) return []
    let path = detail.field.replace(/\[(\d+)\]/g, '.$1')
    if (path === 'part' || path === 'part.mode' || (error.isConflict && root === 'part')) path = 'part.choice'
    if (path === 'material') path = 'material.materialId'
    return [{ path, message: detail.message, step }]
  })
}

/** El `422` del alta o la modificación: el ítem quedaría con costo total $ 0,00. */
export function isItemWithoutCost(error: unknown): boolean {
  return isApiError(error) && error.code === 'ITEM_WITHOUT_COST'
}

/** Los `422` de la emisión: se muestran en el mismo diálogo "No se puede emitir". */
export function isIssueBlocked(error: unknown): boolean {
  return isApiError(error) && (error.code === 'QUOTATION_WITHOUT_ITEMS' || error.code === 'PAYMENT_TERMS_REQUIRED')
}

// ── Orden de compra (CU-23) ─────────────────────────────────────────────

/** El aviso cuando el registro falla sin un motivo que mostrar (prototipo, `fallaSim`). */
export const PURCHASE_ORDER_FAILED = 'No se pudo registrar la orden de compra. No se guardó ningún cambio: intentá de nuevo.'

/** La oferta venció (`409 QUOTATION_EXPIRED`): se muestra el diálogo "La cotización está vencida". */
export function isQuotationExpired(error: unknown): boolean {
  return isApiError(error) && error.code === 'QUOTATION_EXPIRED'
}

/** La cotización ya no está en Cotizado (`409 QUOTATION_NOT_QUOTED`), por ejemplo porque otro registró la orden. */
export function isQuotationNotQuoted(error: unknown): boolean {
  return isApiError(error) && error.code === 'QUOTATION_NOT_QUOTED'
}

/** El campo del formulario de la orden de compra donde va un error de la API. */
/** `items` es el error de la selección ("Tiene que adjudicarse al menos un ítem"). */
export type PurchaseOrderField = 'number' | 'date' | 'document' | 'notes' | 'items' | `items.${number}.price`

/** Un error de la API ubicado en un campo del formulario de la orden de compra. */
export interface PurchaseOrderFieldError {
  field: PurchaseOrderField
  message: string
}

/**
 * Los `details` de un `400` del registro, en el campo del formulario.
 * `items[i]` es el i-ésimo ítem enviado (solo los tildados), no el i-ésimo
 * de la cotización: `sentItemIds` dice cuál es. `items[i].itemId` no tiene
 * campo en la pantalla: va junto a la selección.
 */
export function purchaseOrderFieldErrors(
  error: unknown,
  sentItemIds: number[],
  formItemIds: number[],
): PurchaseOrderFieldError[] {
  if (!isApiError(error)) return []
  return error.details.flatMap((detail): PurchaseOrderFieldError[] => {
    if (detail.field === 'number' || detail.field === 'date' || detail.field === 'notes') {
      return [{ field: detail.field, message: detail.message }]
    }
    if (detail.field === 'documentId') return [{ field: 'document', message: detail.message }]
    if (detail.field === 'items') return [{ field: 'items', message: detail.message }]
    const match = /^items\[(\d+)\]\.(itemId|agreedUnitPrice)$/.exec(detail.field)
    if (!match) return []
    const index = formItemIds.indexOf(sentItemIds[Number(match[1])] ?? -1)
    if (match[2] === 'itemId' || index === -1) return [{ field: 'items', message: detail.message }]
    return [{ field: `items.${index}.price`, message: detail.message }]
  })
}

/**
 * Por qué no se pudo adjuntar el documento, como la subida de la solicitud:
 * en un `400` el texto está en `details` (formato y tamaño ya nombran el
 * archivo); si el mensaje no lo nombra, se le antepone «archivo».
 */
export function documentUploadMessage(fileName: string, error: unknown): string {
  const message = isApiError(error)
    ? (error.details[0]?.message ?? error.message)
    : 'Ocurrió un error inesperado en la aplicación.'
  return message.includes(fileName) ? message : `«${fileName}»: ${message}`
}
