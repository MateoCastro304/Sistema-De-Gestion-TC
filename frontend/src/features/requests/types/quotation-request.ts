/**
 * Solicitud de cotización (CU-13) y su documentación, según el contrato
 * vigente: §3.11 (solicitudes y Encargados de Cotización asignables), §3.15
 * (archivos) y los enumerados `QuotationRequestStatus`, `DocumentType`,
 * `FileCategory` y `PreviewStatus` (§2).
 */

import type { DocumentType, PersonName, QuotationRequestStatus, RequestDocument } from './request'

// Los tipos de la solicitud y de sus archivos son los de `./request`, que
// comparte la cotización (CU-14). Acá van los del alta y el listado.
export type {
  DocumentType,
  FileCategory,
  PreviewStatus,
  QuotationRequest,
  QuotationRequestStatus,
  RequestDocument,
} from './request'

/** Un Encargado de Cotización asignable (`GET /quotation-assignees`, D-66). */
export type Assignee = PersonName

/** Los rótulos del contrato (§2, `QuotationRequestStatus`). */
export const REQUEST_STATUS_LABEL: Record<QuotationRequestStatus, string> = {
  PENDING: 'Pendiente',
  IN_QUOTATION: 'En cotización',
  CONCLUDED: 'Concretada',
  DISMISSED: 'Desestimada',
}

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

/** Un elemento de `GET /quotation-requests`. */
export interface QuotationRequestSummary {
  id: number
  number: number
  code: string
  status: QuotationRequestStatus
  requestDate: string
  customerReference: string | null
  description: string
  manager: { factoryId: string; id: string; firstName: string; lastName: string | null }
  factory: { id: string; legalName: string; code: string }
  assignee: Assignee
  documentCounts: Record<DocumentType, number>
  /** Aviso "Ofertas vencidas" (Sprint 4, D-100, D-117). La pantalla lo muestra solo al EC. */
  expiredOffersWarning: boolean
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
  /** Solo las asignadas a ese Encargado de Cotización ("Sólo las asignadas a mí", Sprint 4, D-99). */
  assigneeId?: number
}

/**
 * Un encargado cliente para elegir como solicitante: un elemento de
 * `GET /managers` (§3.10), con el resumen de su fábrica.
 */
export interface RequesterOption {
  id: string
  factoryId: string
  firstName: string
  lastName: string | null
  mail: string | null
  phone: string | null
  isActive: boolean
  factory: { id: string; legalName: string; code: string; active: boolean }
}
