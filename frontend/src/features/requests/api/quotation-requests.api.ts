import { http } from '@/shared/api/http'
import type { Page } from '@/shared/api/pagination'
import type {
  Assignee,
  DocumentUploadInput,
  DocumentUploadTicket,
  QuotationRequest,
  QuotationRequestInput,
  QuotationRequestListParams,
  QuotationRequestSummary,
  RequestDocument,
  RequesterOption,
} from '../types/quotation-request'

/**
 * Solicitudes de cotización (CU-13), según el contrato vigente: §3.11
 * (solicitudes y Encargados de Cotización asignables), §3.10 (`GET /managers`,
 * el buscador del encargado cliente) y §3.15 (documentación).
 */

const REQUESTS = '/quotation-requests'
const ASSIGNEES = '/quotation-assignees'
const MANAGERS = '/managers'

/** Cuántos encargados muestra el buscador "Encargado cliente". */
export const REQUESTER_SEARCH_LIMIT = 8

/** Listado de solicitudes: búsqueda y página, del número más alto al más bajo. */
export async function listQuotationRequests(
  params?: QuotationRequestListParams,
): Promise<Page<QuotationRequestSummary>> {
  const { data } = await http.get<Page<QuotationRequestSummary>>(REQUESTS, { params })
  return data
}

/** Alta (CU-13). Va sin archivos: la documentación se sube después (D-57). */
export async function createQuotationRequest(input: QuotationRequestInput): Promise<QuotationRequest> {
  const { data } = await http.post<QuotationRequest>(REQUESTS, input)
  return data
}

/** Encargados de Cotización activos, para asignar la solicitud (D-66). */
export async function listAssignees(): Promise<Assignee[]> {
  const { data } = await http.get<{ items: Assignee[] }>(ASSIGNEES)
  return data.items
}

/**
 * Encargados cliente para el buscador de la solicitud: solo activos de
 * fábricas activas (sin `includeInactive`), con el resumen de su fábrica.
 * Sin texto trae los primeros 8, que se ven apenas se hace clic.
 */
export async function searchRequesters(search: string): Promise<RequesterOption[]> {
  const { data } = await http.get<Page<RequesterOption>>(MANAGERS, {
    params: { search: search || undefined, limit: REQUESTER_SEARCH_LIMIT },
  })
  return data.items
}

/**
 * Primer paso de la subida (§3.15): registra el archivo y devuelve la URL
 * firmada a la que se sube el contenido.
 */
export async function requestDocumentUpload(
  requestId: number,
  input: DocumentUploadInput,
): Promise<DocumentUploadTicket> {
  const { data } = await http.post<DocumentUploadTicket>(`${REQUESTS}/${requestId}/documents`, input)
  return data
}

/**
 * Segundo paso de la subida (§3.15): el contenido va directo a la URL
 * firmada, con los headers que dio la API. `http` no le agrega Authorization
 * a una URL absoluta, y acá tampoco se mandan cookies.
 */
export async function uploadDocumentContent(ticket: DocumentUploadTicket, file: Blob): Promise<void> {
  await http.request({
    method: ticket.upload.method,
    url: ticket.upload.url,
    data: file,
    headers: ticket.upload.headers,
    withCredentials: false,
    // Un archivo de 50 MB tarda más que los 15 s de una llamada a la API.
    timeout: 0,
  })
}

/** Último paso de la subida (§3.15): confirma que el contenido ya está subido. */
export async function confirmDocumentUpload(requestId: number, fileId: string): Promise<RequestDocument> {
  const { data } = await http.post<RequestDocument>(`${REQUESTS}/${requestId}/documents/${fileId}/confirm`)
  return data
}
