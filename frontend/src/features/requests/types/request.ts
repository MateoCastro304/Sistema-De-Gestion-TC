/**
 * Solicitud de cotización (CU-13), con la forma del contrato vigente (§3.11,
 * Sprint 4). La muestran su detalle (CU-67) y la cotización (CU-14), que
 * muestra la solicitud y su documentación.
 */

/** `QuotationRequestStatus`: lo calcula el backend a partir de sus cotizaciones (RN45). */
export type QuotationRequestStatus = 'PENDING' | 'IN_QUOTATION' | 'CONCLUDED' | 'DISMISSED'

/** `DocumentType`: grupo del archivo dentro de la documentación de la solicitud. */
export type DocumentType = 'REQUEST_PDF' | 'DRAWING' | 'PATTERN_PHOTO' | 'MODEL_3D'

/** `FileCategory`: clase de vista previa, sale de la extensión. */
export type FileCategory = 'TWO_D' | 'THREE_D' | 'IMAGE'

/** `PreviewStatus`. */
export type PreviewStatus = 'PROCESSING' | 'READY' | 'NO_PREVIEW'

/** El recurso archivo (§3.15). */
export interface RequestDocument {
  /** UUID (D-91). */
  id: string
  type: DocumentType
  category: FileCategory
  fileName: string
  extension: string
  sizeBytes: number
  status: PreviewStatus
  /** URL firmada de la miniatura; `null` si `status` no es `READY`. */
  thumbnailUrl: string | null
  hasPrintable: boolean
  partId: number | null
}

export interface PersonName {
  id: number
  firstName: string
  lastName: string
}

/** Resumen de una cotización de la solicitud. */
export interface RequestQuotationSummary {
  id: number
  code: string
  status: 'DRAFT' | 'QUOTED' | 'EXPIRED' | 'AWARDED' | 'PARTIALLY_AWARDED'
  responsible: PersonName
  itemCount: number
  currency: 'ARS' | 'USD'
  /** `null` si no tiene ítems ("sin precio"). */
  finalPrice: number | null
  /** `null` hasta que se emite. */
  expiresAt: string | null
}

export interface QuotationRequest {
  id: number
  number: number
  /** `COT-` + `number`. */
  code: string
  status: QuotationRequestStatus
  /** `AAAA-MM-DD`. */
  requestDate: string
  /** "N.º de pedido o nota del cliente"; `null`: "Sin número". */
  customerReference: string | null
  description: string
  manager: {
    factoryId: string
    id: string
    firstName: string
    /** `null` en un encargado cargado sin apellido (contrato §3.10). */
    lastName: string | null
    mail: string | null
    phone: string | null
    active: boolean
  }
  factory: {
    id: string
    legalName: string
    code: string
    cuit: string | null
    categoryName: string
    paymentTerms: string | null
    active: boolean
  }
  /** Encargado de Cotización asignado. */
  assignee: PersonName
  documents: RequestDocument[]
  /** Por número de orden. */
  quotations: RequestQuotationSummary[]
  /** La desestimación, si la hubo (D-103); `null` en los demás estados. */
  dismissal: RequestDismissal | null
  /**
   * Aviso "Ofertas vencidas": en `IN_QUOTATION` con todas sus cotizaciones
   * vencidas (`EXPIRED`, o `QUOTED` con el vencimiento pasado), sin días de gracia
   * (D-100, D-117). La pantalla lo muestra solo al EC.
   */
  expiredOffersWarning: boolean
  /** Cambios de estado de la solicitud y de sus cotizaciones, del más antiguo al más reciente (D-101). */
  history: RequestHistoryEntry[]
  createdAt: string
}

export interface RequestDismissal {
  /** ISO 8601: fecha y hora. */
  at: string
  reason: string
  /** El Encargado de Cotización que la desestimó. */
  by: PersonName
}

/** Una cotización que impide desestimar la solicitud: adjudicada o Cotizada vigente (§3.11, `409`). */
export interface BlockingQuotation {
  id: number
  code: string
  status: RequestQuotationSummary['status']
  /** `AAAA-MM-DD`; `null` hasta que se emite. */
  expiresAt: string | null
}

/**
 * Resultado de `POST …/dismissal` (CU-62): la solicitud ya desestimada o, con
 * un `409 QUOTATION_REQUEST_NOT_DISMISSABLE`, el motivo y las cotizaciones que
 * lo impiden.
 */
export type DismissalResult =
  | { dismissed: true; request: QuotationRequest }
  | { dismissed: false; message: string; blockingQuotations: BlockingQuotation[] }

/** `HistoryActor` (§4, "Historial de estados"). */
export type HistoryActor = 'USER' | 'SYSTEM'

/** Un cambio de estado del historial de la solicitud (§4 y §3.11). */
export interface RequestHistoryEntry {
  /** ISO 8601. */
  at: string
  /** `null` si el cambio es de la solicitud; si no, el número de la cotización (`COT-120-1`). */
  quotationCode: string | null
  /** `null` en la creación. Es un estado de la solicitud o de la cotización, según `quotationCode`. */
  from: string | null
  to: string
  actor: HistoryActor
  /** `null` con `actor` `SYSTEM`. */
  user: PersonName | null
  /** El motivo, cuando la operación lo pide (la desestimación). */
  reason: string | null
}
