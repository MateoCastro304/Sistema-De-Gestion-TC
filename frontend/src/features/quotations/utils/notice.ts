import type { QuotationStatus } from '../types/quotation'
import { formatWeekdayDate } from './format'

/**
 * El aviso de estado del detalle de una cotización (CU-15, prototipo V4.0,
 * `BAN`). `null` si el estado no lleva aviso (Cotizado).
 *
 * - `canResume`: quien mira es Encargado de Cotización. "Retomar" solo se
 *   ofrece sobre un borrador y solo a él (contrato: sin endpoint, abre la carga).
 * - `expiresAt`: el vencimiento, para el aviso de Vencido.
 */
export function quotationNotice(status: QuotationStatus, canResume: boolean, expiresAt: string | null): string | null {
  switch (status) {
    case 'DRAFT':
      return canResume
        ? 'Borrador en carga: tocá «Retomar» para seguir cargándolo.'
        : 'Borrador en carga: solo lo puede retomar un Encargado de Cotización.'
    case 'EXPIRED':
      return `La oferta venció${expiresAt ? ` el ${formatWeekdayDate(expiresAt)}` : ''} sin adjudicarse. Es un estado final: si el cliente sigue interesado, se crea una nueva cotización de la misma solicitud.`
    case 'AWARDED':
      return 'El cliente aprobó todos los ítems. Estado final: la cotización ya no se modifica.'
    case 'PARTIALLY_AWARDED':
      return 'El cliente aprobó algunos ítems. Estado final: los ítems no adjudicados quedan sin adjudicar en forma definitiva.'
    case 'QUOTED':
      return null
  }
}

/** "Retomar" se ofrece solo sobre un borrador y solo a un Encargado de Cotización. */
export function canResumeDraft(status: QuotationStatus, isQuotingManager: boolean): boolean {
  return status === 'DRAFT' && isQuotingManager
}
