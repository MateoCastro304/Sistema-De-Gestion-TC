/**
 * Solicitud de cotización (CU-13), con la forma del contrato del Sprint 3
 * (§3.11). Por ahora la usa solo la cotización (CU-14) para mostrar la
 * solicitud y su documentación; el alta, el listado y el detalle son de HU-13.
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
    lastName: string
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
  /** Si fue desestimada. En este sprint no se puede desestimar (CU-62); la semilla trae una. */
  dismissal: { date: string; reason: string; by: PersonName } | null
  createdAt: string
}
