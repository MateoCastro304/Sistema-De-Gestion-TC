import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { apiError } from '@/shared/mocks/errors'
import { authorize } from '@/shared/mocks/session'
import type { RequestDocument } from '@/features/requests/types/request'
import { isWorkOrderFile } from '@/features/work-orders/api/work-orders.db'
import { downloadOf, findFile, pollFile, presentFile, previewOf, printableOf } from './files.db'

/**
 * MSW handlers de los archivos, según el contrato del Sprint 3 (§3.15,
 * DTC-245): estado y miniatura, vista web, PDF imprimible y descarga del
 * original. La subida (`POST /quotation-requests/{id}/documents` y su
 * `confirm`) es de HU-13.
 *
 * El contrato no da los `message` de estos errores: son propios del mock y
 * la pantalla no los interpreta (decide por `code`).
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const MESSAGES = {
  invalidId: 'El identificador del archivo no es válido.', // (mock)
  invalidIdDetail: 'Debe ser un UUID válido.', // (mock)
  notFound: 'No se encontró el archivo.', // (mock)
  notReady: 'La vista previa todavía no está lista.', // (mock)
  notAvailable: 'El archivo no tiene vista previa: solo se puede descargar el original.', // (mock)
  noPrintable: 'El archivo no tiene un PDF imprimible.', // (mock)
}

const notFound = (request: Request) => apiError(request, 404, MESSAGES.notFound, { code: 'FILE_NOT_FOUND' })

/** Leen cualquier archivo: los que tienen acceso a solicitudes y cotizaciones (D-88). */
const ALL_FILES_ROLES = MODULE_ROLES.quotationRequests

/**
 * Sesión, rol e identificador, en ese orden. Quien no tiene `ERP` ni `EC`
 * recibe `404 FILE_NOT_FOUND`: para él, el archivo no existe (D-88). El Jefe
 * de Taller lee solo los archivos de una orden de trabajo, del ítem y de sus
 * componentes (D-110, D-123); cualquier otro es `404` para él.
 */
function readFile(request: Request, rawId: unknown): RequestDocument | Response {
  const caller = authorize(request, [...ALL_FILES_ROLES, ...MODULE_ROLES.workOrders])
  if (caller instanceof Response) return caller.status === 403 ? notFound(request) : caller
  const fileId = String(rawId)
  if (!UUID.test(fileId)) {
    return apiError(request, 400, MESSAGES.invalidId, {
      code: 'INVALID_PATH_PARAMETER',
      details: [{ field: 'fileId', message: MESSAGES.invalidIdDetail }],
    })
  }
  const file = findFile(fileId)
  if (!file) return notFound(request)
  const readsAll = ALL_FILES_ROLES.some((role) => caller.roles.includes(role))
  if (!readsAll && !isWorkOrderFile(fileId)) return notFound(request)
  return file
}

export const fileHandlers = [
  http.get('/api/files/:fileId/preview', ({ request, params }) => {
    const file = readFile(request, params.fileId)
    if (file instanceof Response) return file
    if (file.status === 'PROCESSING') return apiError(request, 409, MESSAGES.notReady, { code: 'PREVIEW_NOT_READY' })
    if (file.status === 'NO_PREVIEW') {
      return apiError(request, 409, MESSAGES.notAvailable, { code: 'PREVIEW_NOT_AVAILABLE' })
    }
    return HttpResponse.json(previewOf(file))
  }),

  http.get('/api/files/:fileId/printable', ({ request, params }) => {
    const file = readFile(request, params.fileId)
    if (file instanceof Response) return file
    if (!file.hasPrintable) return apiError(request, 404, MESSAGES.noPrintable, { code: 'PRINTABLE_NOT_AVAILABLE' })
    return HttpResponse.json(printableOf(file))
  }),

  // En cualquier estado, también en NO_PREVIEW. El backend lo registra en la auditoría (D-89).
  http.get('/api/files/:fileId/download', async ({ request, params }) => {
    const file = readFile(request, params.fileId)
    if (file instanceof Response) return file
    return HttpResponse.json(await downloadOf(file))
  }),

  // La consulta periódica de un archivo que se está procesando (simula al worker).
  http.get('/api/files/:fileId', ({ request, params }) => {
    const file = readFile(request, params.fileId)
    if (file instanceof Response) return file
    pollFile(file)
    return HttpResponse.json(presentFile(file))
  }),
]
