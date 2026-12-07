import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { apiError, validationError, type FieldError } from '@/shared/mocks/errors'
import { paginate, readPageOrError, readPathId } from '@/shared/mocks/paging'
import { authorize } from '@/shared/mocks/session'
import { containsText } from '@/shared/mocks/text'
import { findCategory } from '@/features/catalogs/categories/api/categories.db'
import { FACTORY_CODES, customersDb, findFactory } from '@/features/catalogs/customers/api/customers.db'
import { findEmployee } from '@/features/catalogs/employees/api/employees.db'
import { findUser, statusOf, usersDb } from '@/features/catalogs/users/api/users.db'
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
  type QuotationRequest,
  type QuotationRequestSummary,
  type RequestDocument,
} from '../types/quotation-request'
import { findQuotationRequest, quotationRequestsDb, type QuotationRequestRow } from './quotation-requests.db'

/**
 * MSW handlers de las solicitudes de cotización (CU-13), según el contrato
 * vigente: §3.11 (`/quotation-requests`, `/quotation-assignees`) y §3.15
 * (subida de la documentación).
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

const READ_ROLES = MODULE_ROLES.requests
const WRITE_ROLES = MODULE_ROLES.requestsCreate

/** Host ficticio de las URLs firmadas de subida. */
const MOCK_STORAGE = 'https://mock-storage.local'

/**
 * Sólo para los tests E2E (HU-13, escenario 3): con esta clave en
 * `localStorage`, `GET /quotation-assignees` responde la lista vacía, como si
 * no hubiera ningún Encargado de Cotización activo.
 */
export const MOCK_NO_ACTIVE_ASSIGNEES_KEY = 'castro-mock-no-active-assignees'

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

/** El nombre y el apellido del empleado del usuario (D-66). */
function assigneeOf(userId: number): Assignee {
  const user = findUser(userId)
  const employee = user ? findEmployee(user.employeeId) : undefined
  return { id: userId, firstName: employee?.firstName ?? '', lastName: employee?.lastName ?? '' }
}

/** Usuarios activos (un bloqueado sigue activo) con rol EC, por nombre y apellido. */
function activeAssignees(): Assignee[] {
  return usersDb.users
    .filter((user) => user.roles.includes('EC') && statusOf(user) !== 'INACTIVE')
    .map((user) => assigneeOf(user.id))
    .sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, 'es'))
}

function noActiveAssignees(): boolean {
  return localStorage.getItem(MOCK_NO_ACTIVE_ASSIGNEES_KEY) !== null
}

// Respuestas ----------------------------------------------------------------

function toResponse(row: QuotationRequestRow): QuotationRequest {
  const manager = customersDb.customers.find((c) => c.factoryId === row.factoryId && c.id === row.managerId)
  const factory = findFactory(row.factoryId)
  return {
    id: row.id,
    number: row.number,
    code: `COT-${row.number}`,
    status: row.status,
    requestDate: row.requestDate,
    customerReference: row.customerReference,
    description: row.description,
    manager: {
      factoryId: row.factoryId,
      id: row.managerId,
      firstName: manager?.firstName ?? '',
      lastName: manager?.lastName ?? '',
      mail: manager?.mail || null,
      phone: manager?.phone || null,
      active: manager?.isActive ?? false,
    },
    factory: {
      id: row.factoryId,
      legalName: factory?.name ?? '',
      code: FACTORY_CODES[row.factoryId] ?? '',
      cuit: factory?.cuit || null,
      categoryName: factory ? (findCategory(Number(factory.categoryId))?.name ?? '') : '',
      paymentTerms: factory?.payMethod || null,
      active: factory?.isActive ?? false,
    },
    assignee: assigneeOf(row.assigneeId),
    documents: row.documents,
    quotations: [],
    dismissal: null,
    createdAt: row.createdAt,
  }
}

function toSummary(row: QuotationRequestRow): QuotationRequestSummary {
  const full = toResponse(row)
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
  }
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

function validateDocument(body: Partial<DocumentUploadInput>, row: QuotationRequestRow): FieldError[] {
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
  return apiError(request, 404, 'No encontramos la solicitud.', { code: 'QUOTATION_REQUEST_NOT_FOUND' })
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

    const matching = quotationRequestsDb.requests
      .map(toSummary)
      .filter(
        (r) =>
          !search ||
          [
            r.code,
            r.manager.firstName,
            r.manager.lastName,
            r.factory.legalName,
            r.customerReference ?? '',
            r.description,
          ].some((text) => containsText(text, search)),
      )
      .sort((a, b) => b.number - a.number)
    return HttpResponse.json(paginate(matching, pageParams))
  }),

  http.get('/api/quotation-requests/:requestId', ({ request, params }) => {
    const caller = authorize(request, READ_ROLES)
    if (caller instanceof Response) return caller
    const id = readRequestId(request, params.requestId)
    if (id instanceof Response) return id
    const row = findQuotationRequest(id)
    if (!row) return requestNotFound(request)
    return HttpResponse.json(toResponse(row))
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
    const manager = customersDb.customers.find((c) => c.factoryId === factoryId && c.id === managerId)
    const factory = findFactory(factoryId)
    if (!manager || !factory) {
      return validationError(request, [
        { field: 'managerId', message: 'No existe un encargado con ese identificador en la fábrica.' },
      ])
    }

    // 422: el encargado y su fábrica tienen que estar activos (escenario 4).
    if (!manager.isActive || !factory.isActive) {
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

    // Alta: número correlativo, Pendiente, sin documentación ni cotizaciones.
    const number = quotationRequestsDb.nextNumber++
    const row: QuotationRequestRow = {
      id: number,
      number,
      status: 'PENDING',
      requestDate: asText(body.requestDate),
      customerReference: asText(body.customerReference) || null,
      description: asText(body.description),
      factoryId,
      managerId,
      assigneeId,
      documents: [],
      createdAt: new Date().toISOString(),
    }
    quotationRequestsDb.requests.push(row)
    return HttpResponse.json(toResponse(row), { status: 201 })
  }),

  http.post('/api/quotation-requests/:requestId/documents/:fileId/confirm', ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readRequestId(request, params.requestId)
    if (id instanceof Response) return id
    const row = findQuotationRequest(id)
    if (!row) return requestNotFound(request)

    const fileId = String(params.fileId)
    const confirmed = row.documents.find((d) => d.id === fileId)
    if (confirmed) return HttpResponse.json(confirmed)
    const pending = quotationRequestsDb.pendingUploads.get(fileId)
    if (!pending || pending.requestId !== id) {
      return apiError(request, 404, 'No encontramos el archivo.', { code: 'FILE_NOT_FOUND' })
    }
    if (pending.uploadedBytes === null) {
      return apiError(request, 409, 'El archivo todavía no se subió.', { code: 'FILE_NOT_UPLOADED' })
    }
    if (pending.uploadedBytes !== pending.file.sizeBytes || pending.uploadedBytes > MAX_FILE_BYTES) {
      quotationRequestsDb.pendingUploads.delete(fileId)
      return apiError(request, 422, 'El archivo subido no tiene el tamaño declarado.', { code: 'FILE_SIZE_MISMATCH' })
    }
    quotationRequestsDb.pendingUploads.delete(fileId)
    row.documents.push(pending.file)
    return HttpResponse.json(pending.file)
  }),

  http.post('/api/quotation-requests/:requestId/documents', async ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readRequestId(request, params.requestId)
    if (id instanceof Response) return id
    const row = findQuotationRequest(id)
    if (!row) return requestNotFound(request)

    const body = (await request.json()) as Partial<DocumentUploadInput>
    const errors = validateDocument(body, row)
    if (errors.length > 0) return validationError(request, errors)

    if (row.status === 'CONCLUDED' || row.status === 'DISMISSED') {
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
    quotationRequestsDb.pendingUploads.set(file.id, { requestId: id, file, uploadedBytes: null })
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
    const pending = quotationRequestsDb.pendingUploads.get(String(params.fileId))
    if (!pending) return new HttpResponse(null, { status: 403 })
    pending.uploadedBytes = (await request.arrayBuffer()).byteLength
    return new HttpResponse(null, { status: 200 })
  }),
]
