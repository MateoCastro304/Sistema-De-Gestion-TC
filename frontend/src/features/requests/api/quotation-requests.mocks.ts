import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { apiError, validationError, type FieldError } from '@/shared/mocks/errors'
import { paginate, readPageOrError, readPathId } from '@/shared/mocks/paging'
import { authorize } from '@/shared/mocks/session'
import { containsText } from '@/shared/mocks/text'
import { findCategory } from '@/features/catalogs/categories/api/categories.db'
import { customersDb, findFactory } from '@/features/catalogs/customers/api/customers.db'
import { statusOf, usersDb } from '@/features/catalogs/users/api/users.db'
import { requestStatus } from '@/features/quotations/api/quotations.db'
import {
  ALLOWED_EXTENSIONS,
  DOCUMENT_TYPES,
  FORMATS_LABEL,
  MAX_FILE_BYTES,
  MAX_FILE_MB,
  type Assignee,
  type DocumentType,
  type DocumentUploadInput,
  type DocumentUploadTicket,
  type FileCategory,
  type QuotationRequestSummary,
  type RequestDocument,
} from '../types/quotation-request'
import { findRequestRow, personName, requestsDb, type RequestRow } from './requests.db'
import { toQuotationRequest } from './requests.mocks'

/**
 * MSW handlers de las solicitudes de cotización (alta CU-13, listado CU-67), según el contrato
 * vigente: §3.11 (`/quotation-requests`, `/quotation-assignees`) y §3.15
 * (subida de la documentación).
 *
 * Las solicitudes se guardan en la tabla de `requests.db.ts`, la misma que lee
 * la cotización (CU-14); el detalle (`GET /quotation-requests/{id}`) es de
 * `requests.mocks.ts`.
 *
 * La subida va directo al almacenamiento con una URL firmada. Acá esa URL es
 * de un host ficticio (`MOCK_STORAGE`) que también responde MSW: el PUT guarda
 * cuántos bytes llegaron y la confirmación los compara con los declarados.
 *
 * Lo que el contrato no define (duda del plan de HU-13): el mensaje de un
 * `factoryId` faltante (se marca `managerId`, que el formulario siempre manda
 * junto) y el de los textos más largos que el tope (`VALIDATION_ERROR`
 * genérico en el campo).
 */

const READ_ROLES = MODULE_ROLES.quotationRequests
const WRITE_ROLES = MODULE_ROLES.requestsCreate

/** Host ficticio de las URLs firmadas de subida. */
const MOCK_STORAGE = 'https://mock-storage.local'

/**
 * Sólo para los tests E2E (HU-13, escenario 3): con esta clave en
 * `localStorage`, `GET /quotation-assignees` responde la lista vacía, como si
 * no hubiera ningún Encargado de Cotización activo.
 */
export const MOCK_NO_ACTIVE_ASSIGNEES_KEY = 'castro-mock-no-active-assignees'

/**
 * Sólo para los tests E2E (HU-67, escenario 6): con esta clave en
 * `localStorage`, `GET /quotation-requests` responde como si no hubiera
 * ninguna solicitud registrada.
 */
export const MOCK_NO_QUOTATION_REQUESTS_KEY = 'castro-mock-no-quotation-requests'

const GENERIC_INVALID = 'Los datos enviados no son válidos.'

/** Hoy en Córdoba, `AAAA-MM-DD` (contrato §4, "Formato de intercambio"). */
function todayInCordoba(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Cordoba' }).format(new Date())
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

// Encargados de Cotización -------------------------------------------------

/** Usuarios activos (un bloqueado sigue activo) con rol EC, por nombre y apellido. */
function activeAssignees(): Assignee[] {
  return usersDb.users
    .filter((user) => user.roles.includes('EC') && statusOf(user) !== 'INACTIVE')
    .map((user): Assignee => personName(user.id))
    .sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, 'es'))
}

function noActiveAssignees(): boolean {
  return localStorage.getItem(MOCK_NO_ACTIVE_ASSIGNEES_KEY) !== null
}

// Respuestas ----------------------------------------------------------------

/** Archivos registrados con `POST …/documents` que todavía no se confirmaron, por id. */
const pendingUploads = new Map<string, PendingUpload>()

interface PendingUpload {
  requestId: number
  file: RequestDocument
  /** Bytes que llegaron con el PUT a la URL firmada; `null` si no se subió. */
  uploadedBytes: number | null
}

function toSummary(row: RequestRow): QuotationRequestSummary {
  const full = toQuotationRequest(row)
  const documentCounts = Object.fromEntries(
    DOCUMENT_TYPES.map((type) => [type, row.documents.filter((d) => d.type === type).length]),
  ) as Record<DocumentType, number>
  return {
    id: full.id,
    number: full.number,
    code: full.code,
    status: full.status,
    requestDate: full.requestDate,
    customerReference: full.customerReference,
    description: full.description,
    manager: {
      factoryId: full.manager.factoryId,
      id: full.manager.id,
      firstName: full.manager.firstName,
      lastName: full.manager.lastName,
    },
    factory: { id: full.factory.id, legalName: full.factory.legalName, code: full.factory.code },
    assignee: full.assignee,
    documentCounts,
    expiredOffersWarning: full.expiredOffersWarning,
  }
}

/**
 * De la más reciente a la más antigua: por fecha de solicitud y, a igual
 * fecha, por número, descendentes (§3.11, `GET /quotation-requests`).
 */
function newestFirst(a: QuotationRequestSummary, b: QuotationRequestSummary): number {
  return b.requestDate.localeCompare(a.requestDate) || b.number - a.number
}

/** `assigneeId`: entero mayor o igual a 1; sin el parámetro, `undefined`. */
function readAssigneeId(request: Request): number | undefined | Response {
  const raw = new URL(request.url).searchParams.get('assigneeId')
  if (raw === null) return undefined
  const value = Number(raw)
  if (!/^\d+$/.test(raw) || !Number.isInteger(value) || value < 1) {
    return validationError(request, [{ field: 'assigneeId', message: GENERIC_INVALID }])
  }
  return value
}

// Validación del alta --------------------------------------------------------

interface RequestBody {
  factoryId?: unknown
  managerId?: unknown
  requestDate?: unknown
  customerReference?: unknown
  description?: unknown
  assigneeId?: unknown
}

const asText = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const asId = (value: unknown) => (Number.isInteger(value) && (value as number) > 0 ? (value as number) : null)

function validateRequest(body: RequestBody): FieldError[] {
  const errors: FieldError[] = []
  if (asId(body.factoryId) === null || asId(body.managerId) === null) {
    errors.push({ field: 'managerId', message: 'Elegí el encargado cliente solicitante' })
  }
  const requestDate = asText(body.requestDate)
  if (!requestDate) {
    errors.push({ field: 'requestDate', message: 'Ingresá la fecha de solicitud' })
  } else if (!isValidDate(requestDate)) {
    errors.push({ field: 'requestDate', message: GENERIC_INVALID })
  } else if (requestDate > todayInCordoba()) {
    errors.push({ field: 'requestDate', message: 'La fecha de solicitud no puede ser futura' })
  }
  if (asText(body.customerReference).length > 60) {
    errors.push({ field: 'customerReference', message: GENERIC_INVALID })
  }
  const description = asText(body.description)
  if (!description) {
    errors.push({ field: 'description', message: 'Describí el trabajo solicitado' })
  } else if (description.length > 1000) {
    errors.push({ field: 'description', message: GENERIC_INVALID })
  }
  if (asId(body.assigneeId) === null) {
    errors.push({ field: 'assigneeId', message: 'Elegí el Encargado de Cotización al que se asigna' })
  }
  return errors
}

// Documentación ---------------------------------------------------------------

function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.')
  return dot >= 0 ? fileName.slice(dot + 1).toLowerCase() : ''
}

function categoryOf(type: DocumentType): FileCategory {
  if (type === 'PATTERN_PHOTO') return 'IMAGE'
  if (type === 'MODEL_3D') return 'THREE_D'
  return 'TWO_D'
}

function validateDocument(body: Partial<DocumentUploadInput>, row: RequestRow): FieldError[] {
  const type = body.type
  if (!type || !DOCUMENT_TYPES.includes(type)) return [{ field: 'type', message: 'Ingresá el grupo del archivo' }]
  const fileName = asText(body.fileName)
  if (!fileName) return [{ field: 'fileName', message: 'Ingresá el nombre del archivo' }]
  if (!asText(body.mimeType)) return [{ field: 'mimeType', message: 'Ingresá el tipo del archivo' }]
  if (typeof body.sizeBytes !== 'number') return [{ field: 'sizeBytes', message: 'Ingresá el tamaño del archivo' }]
  if (fileName.length > 255) return [{ field: 'fileName', message: GENERIC_INVALID }]

  if (!ALLOWED_EXTENSIONS[type].includes(extensionOf(fileName))) {
    return [
      {
        field: 'fileName',
        message: `El archivo «${fileName}» no tiene un formato permitido. Formatos admitidos: ${FORMATS_LABEL[type]}.`,
      },
    ]
  }
  if (body.sizeBytes <= 0) return [{ field: 'sizeBytes', message: GENERIC_INVALID }]
  if (body.sizeBytes > MAX_FILE_BYTES) {
    return [
      {
        field: 'sizeBytes',
        message: `«${fileName}» supera el tamaño máximo permitido: ${MAX_FILE_MB} MB por archivo.`,
      },
    ]
  }
  if (type === 'REQUEST_PDF' && row.documents.some((d) => d.type === 'REQUEST_PDF')) {
    return [{ field: 'type', message: 'Se admite un solo PDF de la solicitud.' }]
  }
  return []
}

function readRequestId(request: Request, raw: unknown): number | Response {
  return readPathId(request, raw, 'requestId', 'El identificador de la solicitud no es válido.')
}

function requestNotFound(request: Request) {
  return apiError(request, 404, 'No se encontró la solicitud de cotización.', { code: 'QUOTATION_REQUEST_NOT_FOUND' })
}

// Handlers ----------------------------------------------------------------------

export const quotationRequestHandlers = [
  http.get('/api/quotation-assignees', ({ request }) => {
    const caller = authorize(request, READ_ROLES)
    if (caller instanceof Response) return caller
    return HttpResponse.json({ items: noActiveAssignees() ? [] : activeAssignees() })
  }),

  http.get('/api/quotation-requests', ({ request }) => {
    const caller = authorize(request, READ_ROLES)
    if (caller instanceof Response) return caller
    const pageParams = readPageOrError(request)
    if (pageParams instanceof Response) return pageParams
    const search = new URL(request.url).searchParams.get('search')?.trim() ?? ''
    if (search.length > 120) return validationError(request, [{ field: 'search', message: GENERIC_INVALID }])
    const assigneeId = readAssigneeId(request)
    if (assigneeId instanceof Response) return assigneeId

    // Los filtros se combinan (escenario 15). Un `assigneeId` que no es de un
    // usuario no coincide con ninguna: lista vacía.
    const rows = localStorage.getItem(MOCK_NO_QUOTATION_REQUESTS_KEY) !== null ? [] : requestsDb.requests
    const matching = rows
      .filter((row) => assigneeId === undefined || row.assigneeUserId === assigneeId)
      .map(toSummary)
      .filter(
        (r) =>
          !search ||
          [
            r.code,
            r.manager.firstName,
            r.manager.lastName ?? '',
            r.factory.legalName,
            r.customerReference ?? '',
            r.description,
          ].some((text) => containsText(text, search)),
      )
      .sort(newestFirst)
    return HttpResponse.json(paginate(matching, pageParams))
  }),

  http.post('/api/quotation-requests', async ({ request }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller

    // 400: datos obligatorios, fecha y topes.
    const body = (await request.json()) as RequestBody
    const errors = validateRequest(body)
    if (errors.length > 0) return validationError(request, errors)

    // 400: el encargado tiene que existir en esa fábrica.
    const factoryId = String(body.factoryId)
    const managerId = String(body.managerId)
    const manager = customersDb.managers.find((m) => m.factoryId === factoryId && m.id === managerId)
    const factory = findFactory(factoryId)
    if (!manager || !factory) {
      return validationError(request, [
        { field: 'managerId', message: 'No existe un encargado con ese identificador en la fábrica.' },
      ])
    }

    // 422: el encargado y su fábrica tienen que estar activos (escenario 4).
    if (!manager.isActive || !factory.active) {
      return apiError(
        request,
        422,
        'El encargado cliente está dado de baja o pertenece a una fábrica dada de baja.',
        { code: 'REQUESTER_INACTIVE' },
      )
    }
    // 422: el asignado tiene que ser un Encargado de Cotización activo (escenarios 2 y 3).
    const assigneeId = body.assigneeId as number
    if (noActiveAssignees() || !activeAssignees().some((a) => a.id === assigneeId)) {
      return apiError(request, 422, 'El usuario elegido no es un Encargado de Cotización activo. Elegí otro.', {
        code: 'ASSIGNEE_NOT_AVAILABLE',
      })
    }

    // Alta: número correlativo (D-60), sin documentación ni cotizaciones (queda Pendiente).
    // El encargado y la fábrica se guardan copiados, como la semilla de `requests.db.ts`.
    const row: RequestRow = {
      id: Math.max(0, ...requestsDb.requests.map((r) => r.id)) + 1,
      requestDate: asText(body.requestDate),
      customerReference: asText(body.customerReference) || null,
      description: asText(body.description),
      manager: {
        factoryId,
        id: managerId,
        firstName: manager.firstName,
        lastName: manager.lastName,
        mail: manager.mail,
        phone: manager.phone,
        active: manager.isActive,
      },
      factory: {
        id: factory.id,
        legalName: factory.legalName,
        code: factory.code,
        cuit: factory.cuit,
        categoryName: findCategory(Number(factory.categoryId))?.name ?? '',
        paymentTerms: factory.paymentTerms,
        active: factory.active,
      },
      assigneeUserId: assigneeId,
      documents: [],
      lastSequence: 0,
      dismissal: null,
      createdAt: new Date().toISOString(),
      createdByUserId: caller.userId,
    }
    requestsDb.requests.push(row)
    return HttpResponse.json(toQuotationRequest(row), { status: 201 })
  }),

  http.post('/api/quotation-requests/:requestId/documents/:fileId/confirm', ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readRequestId(request, params.requestId)
    if (id instanceof Response) return id
    const row = findRequestRow(id)
    if (!row) return requestNotFound(request)

    const fileId = String(params.fileId)
    const confirmed = row.documents.find((d) => d.id === fileId)
    if (confirmed) return HttpResponse.json(confirmed)
    const pending = pendingUploads.get(fileId)
    if (!pending || pending.requestId !== id) {
      return apiError(request, 404, 'No encontramos el archivo.', { code: 'FILE_NOT_FOUND' })
    }
    if (pending.uploadedBytes === null) {
      return apiError(request, 409, 'El archivo todavía no se subió.', { code: 'FILE_NOT_UPLOADED' })
    }
    if (pending.uploadedBytes !== pending.file.sizeBytes || pending.uploadedBytes > MAX_FILE_BYTES) {
      pendingUploads.delete(fileId)
      return apiError(request, 422, 'El archivo subido no tiene el tamaño declarado.', { code: 'FILE_SIZE_MISMATCH' })
    }
    pendingUploads.delete(fileId)
    row.documents.push(pending.file)
    return HttpResponse.json(pending.file)
  }),

  http.post('/api/quotation-requests/:requestId/documents', async ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readRequestId(request, params.requestId)
    if (id instanceof Response) return id
    const row = findRequestRow(id)
    if (!row) return requestNotFound(request)

    const body = (await request.json()) as Partial<DocumentUploadInput>
    const errors = validateDocument(body, row)
    if (errors.length > 0) return validationError(request, errors)

    const status = requestStatus(row.id)
    if (status === 'CONCLUDED' || status === 'DISMISSED') {
      return apiError(request, 409, 'La solicitud está cerrada: no admite documentación nueva.', {
        code: 'QUOTATION_REQUEST_CLOSED',
      })
    }

    const type = body.type as DocumentType
    const fileName = asText(body.fileName)
    const file: RequestDocument = {
      id: crypto.randomUUID(),
      type,
      category: categoryOf(type),
      fileName,
      extension: extensionOf(fileName),
      sizeBytes: body.sizeBytes as number,
      status: 'PROCESSING',
      thumbnailUrl: null,
      hasPrintable: false,
      partId: null,
    }
    pendingUploads.set(file.id, { requestId: id, file, uploadedBytes: null })
    const ticket: DocumentUploadTicket = {
      file,
      upload: {
        method: 'PUT',
        url: `${MOCK_STORAGE}/files/${file.id}/original`,
        headers: { 'Content-Type': asText(body.mimeType) },
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      },
    }
    return HttpResponse.json(ticket, { status: 201 })
  }),

  // El almacenamiento: recibe el original con la URL firmada (sin sesión).
  http.put(`${MOCK_STORAGE}/files/:fileId/original`, async ({ request, params }) => {
    const pending = pendingUploads.get(String(params.fileId))
    if (!pending) return new HttpResponse(null, { status: 403 })
    pending.uploadedBytes = (await request.arrayBuffer()).byteLength
    return new HttpResponse(null, { status: 200 })
  }),
]
