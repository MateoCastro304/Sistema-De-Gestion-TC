/**
 * Solicitud de cotización (CU-13) y su documentación, según el contrato
 * vigente: §3.11 (solicitudes y Encargados de Cotización asignables), §3.15
 * (archivos) y los enumerados `QuotationRequestStatus`, `DocumentType`,
 * `FileCategory` y `PreviewStatus` (§2).
 */

/** Estado de la solicitud. Lo calcula el backend a partir de sus cotizaciones (RN45). */
export type QuotationRequestStatus = 'PENDING' | 'IN_QUOTATION' | 'CONCLUDED' | 'DISMISSED'

/** Los rótulos del contrato (§2, `QuotationRequestStatus`). */
export const REQUEST_STATUS_LABEL: Record<QuotationRequestStatus, string> = {
  PENDING: 'Pendiente',
  IN_QUOTATION: 'En cotización',
  CONCLUDED: 'Concretada',
  DISMISSED: 'Desestimada',
}

/** Grupo de un archivo de la solicitud (§2, `DocumentType`). */
export type DocumentType = 'REQUEST_PDF' | 'DRAWING' | 'PATTERN_PHOTO' | 'MODEL_3D'

/** El orden de los grupos en el formulario (el del prototipo). */
export const DOCUMENT_TYPES: DocumentType[] = ['REQUEST_PDF', 'DRAWING', 'PATTERN_PHOTO', 'MODEL_3D']

/** Extensiones admitidas por grupo, en minúsculas (§2 y D-59). */
export const ALLOWED_EXTENSIONS: Record<DocumentType, string[]> = {
  REQUEST_PDF: ['pdf'],
  DRAWING: ['pdf', 'dwg', 'dxf'],
  PATTERN_PHOTO: ['jpg', 'jpeg', 'png'],
  MODEL_3D: ['step', 'stp', 'iges', 'igs', 'sldprt', 'stl', 'obj'],
}

/**
 * Cómo se nombran los formatos en el mensaje de rechazo ("Formatos admitidos:
 * PDF, DWG o DXF.", contrato §3.15, `POST …/documents`).
 */
export const FORMATS_LABEL: Record<DocumentType, string> = {
  REQUEST_PDF: 'PDF',
  DRAWING: 'PDF, DWG o DXF',
  PATTERN_PHOTO: 'JPG o PNG',
  MODEL_3D: 'STEP, STP, IGES, IGS, SLDPRT, STL u OBJ',
}

/** El PDF de la solicitud es uno solo; los demás grupos no tienen tope (D-59). */
export const SINGLE_FILE_TYPES: readonly DocumentType[] = ['REQUEST_PDF']

/** Tamaño máximo de cada archivo: 50 MB (RNF07, D-59). */
export const MAX_FILE_MB = 50
export const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024

/** Clase de vista previa, sale de la extensión (§2, `FileCategory`). */
export type FileCategory = 'TWO_D' | 'THREE_D' | 'IMAGE'

/** Estado de la vista previa (§2, `PreviewStatus`). */
export type PreviewStatus = 'PROCESSING' | 'READY' | 'NO_PREVIEW'

/** El recurso archivo (§3.15). Su `id` es un UUID (D-91). */
export interface RequestDocument {
  id: string
  type: DocumentType
  category: FileCategory
  fileName: string
  /** En minúsculas, sin el punto. */
  extension: string
  sizeBytes: number
  status: PreviewStatus
  /** URL firmada de la miniatura; `null` si `status` no es `READY`. */
  thumbnailUrl: string | null
  hasPrintable: boolean
  partId: number | null
}

/** Lo que se manda en `POST /quotation-requests/{requestId}/documents`. */
export interface DocumentUploadInput {
  type: DocumentType
  fileName: string
  mimeType: string
  sizeBytes: number
}

/** La respuesta de `POST …/documents`: el archivo y la URL firmada de subida. */
export interface DocumentUploadTicket {
  file: RequestDocument
  upload: {
    method: 'PUT'
    url: string
    headers: Record<string, string>
    expiresAt: string
  }
}

/** Un Encargado de Cotización asignable (`GET /quotation-assignees`, D-66). */
export interface Assignee {
  id: number
  firstName: string
  lastName: string
}

/** Resumen de una cotización de la solicitud (§3.11). */
export interface RequestQuotationSummary {
  id: number
  code: string
  status: string
  responsible: { id: number; firstName: string; lastName: string }
  itemCount: number
  currency: 'ARS' | 'USD'
  finalPrice: number | null
  expiresAt: string | null
}

/** La solicitud completa: respuesta del alta y del detalle (§3.11). */
export interface QuotationRequest {
  id: number
  number: number
  /** `COT-` + `number`. */
  code: string
  status: QuotationRequestStatus
  /** `AAAA-MM-DD`. */
  requestDate: string
  /** N.º de pedido o nota del cliente; `null`: "Sin número". */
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
  assignee: Assignee
  documents: RequestDocument[]
  quotations: RequestQuotationSummary[]
  dismissal: { date: string; reason: string; by: Assignee } | null
  createdAt: string
}

/** Un elemento de `GET /quotation-requests`. */
export interface QuotationRequestSummary {
  id: number
  number: number
  code: string
  status: QuotationRequestStatus
  requestDate: string
  customerReference: string | null
  description: string
  manager: { factoryId: string; id: string; firstName: string; lastName: string }
  factory: { id: string; legalName: string; code: string }
  assignee: Assignee
  documentCounts: Record<DocumentType, number>
}

/** Lo que se manda en `POST /quotation-requests` (JSON, sin archivos: D-57). */
export interface QuotationRequestInput {
  factoryId: number
  managerId: number
  requestDate: string
  customerReference: string | null
  description: string
  assigneeId: number
}

/** Filtros de `GET /quotation-requests`. */
export interface QuotationRequestListParams {
  page?: number
  limit?: number
  search?: string
}

/**
 * Un encargado cliente para elegir como solicitante: un elemento de
 * `GET /managers` (§3.10), con el resumen de su fábrica.
 */
export interface RequesterOption {
  id: string
  factoryId: string
  firstName: string
  lastName: string
  mail: string | null
  phone: string | null
  isActive: boolean
  factory: { id: string; legalName: string; code: string; active: boolean }
}
