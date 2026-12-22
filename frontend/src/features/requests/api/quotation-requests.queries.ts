import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DocumentType, QuotationRequestListParams } from '../types/quotation-request'
import { quotationRequestKeys, requesterOptionKeys } from './quotation-requests.keys'
import {
  confirmDocumentUpload,
  createQuotationRequest,
  listAssignees,
  listQuotationRequests,
  requestDocumentUpload,
  searchRequesters,
  uploadDocumentContent,
} from './quotation-requests.api'

/** Un archivo elegido en el formulario, con su grupo. */
export interface DocumentToUpload {
  type: DocumentType
  file: File
}

/** Un archivo que no se pudo subir, con el error tal como llegó. */
export interface FailedUpload {
  fileName: string
  error: unknown
}

/**
 * Sube un archivo en los tres pasos del contrato (§3.15): lo registra, sube
 * el contenido a la URL firmada y lo confirma.
 */
async function uploadDocument(requestId: number, { type, file }: DocumentToUpload): Promise<void> {
  const ticket = await requestDocumentUpload(requestId, {
    type,
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
  })
  await uploadDocumentContent(ticket, file)
  await confirmDocumentUpload(requestId, ticket.file.id)
}

/**
 * Listado de solicitudes con búsqueda y página. `keepPreviousData` deja la
 * tabla anterior mientras llega la nueva, así no parpadea al tipear.
 */
export function useQuotationRequests(params: QuotationRequestListParams, enabled = true) {
  return useQuery({
    queryKey: quotationRequestKeys.list(params),
    queryFn: () => listQuotationRequests(params),
    enabled,
    placeholderData: keepPreviousData,
  })
}

/**
 * Si ese Encargado de Cotización tiene solicitudes asignadas: decide si "Sólo
 * las asignadas a mí" arranca activado (§3.11, D-99). Pide una sola fila
 * porque alcanza con el `total`. Con `undefined` (no es EC) no pide nada.
 */
export function useHasAssignedRequests(assigneeId: number | undefined) {
  const params: QuotationRequestListParams = { assigneeId, limit: 1 }
  return useQuery({
    queryKey: quotationRequestKeys.list(params),
    queryFn: () => listQuotationRequests(params),
    select: (page) => page.total > 0,
    enabled: assigneeId !== undefined,
  })
}

/**
 * Encargados de Cotización activos del alta. Una lista vacía es el caso "no
 * hay ningún Encargado de Cotización activo": la solicitud no se puede
 * registrar (HU-13, escenario 37).
 */
export function useAssignees() {
  return useQuery({
    queryKey: quotationRequestKeys.assignees(),
    queryFn: listAssignees,
  })
}

/**
 * Encargados cliente para el buscador del alta. Se pide sólo con la lista
 * abierta: sin texto trae los primeros 8 y con texto, los que coinciden.
 */
export function useRequesterOptions(search: string, enabled: boolean) {
  const term = search.trim()
  return useQuery({
    queryKey: requesterOptionKeys.search(term),
    queryFn: () => searchRequesters(term),
    enabled,
    placeholderData: keepPreviousData,
  })
}

/** Alta de la solicitud (sin archivos). Una solicitud nueva cambia el listado. */
export function useCreateQuotationRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createQuotationRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quotationRequestKeys.lists() })
    },
  })
}

/**
 * Sube la documentación de una solicitud ya registrada, de a un archivo por
 * vez (son hasta 50 MB cada uno). Si uno falla sigue con los demás y lo
 * devuelve en la lista de fallidos: la solicitud ya quedó registrada.
 */
export function useUploadRequestDocuments() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ requestId, documents }: { requestId: number; documents: DocumentToUpload[] }) => {
      const failed: FailedUpload[] = []
      for (const document of documents) {
        try {
          await uploadDocument(requestId, document)
        } catch (error) {
          failed.push({ fileName: document.file.name, error })
        }
      }
      return { failed }
    },
    onSettled: () => {
      // El listado muestra cuántos archivos tiene cada grupo.
      void queryClient.invalidateQueries({ queryKey: quotationRequestKeys.lists() })
    },
  })
}
