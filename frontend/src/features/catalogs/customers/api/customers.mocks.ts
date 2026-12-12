import { http, HttpResponse } from 'msw'
import { cuitDigits, isValidCuit } from '@/shared/lib/cuit'
import { apiError, validationError } from '@/shared/mocks/errors'
import { paginate, readPageOrError, readPathId } from '@/shared/mocks/paging'
import { currentSession } from '@/shared/mocks/session'
import { containsText, sameText } from '@/shared/mocks/text'
import { findCategory } from '@/features/catalogs/categories/api/categories.db'
import {
  customersDb,
  FACTORY_DEACTIVATED_REASON,
  findFactory,
  type FactoryRow,
  type ManagerRow,
} from './customers.db'

/**
 * MSW handlers que reemplazan al subsistema `customers` del backend: fábricas
 * (§3.9) y encargados (§3.10) del contrato del Sprint 3. Mismas reglas, mismos
 * `code` y mismos mensajes que el backend: la pantalla decide por `code` y
 * muestra el `message` de cada campo de `details`. Los rubros los mockea su
 * feature; acá solo se lee su tabla para validar la fábrica.
 */

// Largos máximos del backend (`Factory`, `DeactivationRequestDto`).
const MAX_NAME = 100
const MAX_ADDRESS = 200
const MAX_PAYMENT_TERMS = 200
const MAX_REASON = 255
const MAX_SEARCH = 120

const CODE_RE = /^[A-Za-z0-9]{3}$/
/** Mismo criterio que `shared/domain/mail.ts` del backend. */
const MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const MESSAGES = {
  nameRequired: 'Ingresá el nombre de la fábrica',
  codeRequired: 'El código es obligatorio',
  codeFormat: 'Formato inválido: el código tiene exactamente 3 caracteres, letras, números o ambos (por ejemplo, OXY, 123 o A1B)',
  codeLocked: 'El código no se puede modificar',
  codeTaken: 'El código ya está en uso',
  codeMismatch: 'El código no coincide con el de la fábrica dada de baja',
  cuitFormat: 'El formato debe ser XX-XXXXXXXX-X',
  categoryRequired: 'Elegí el rubro',
  categoryInactive: 'Elegí un rubro activo',
  nameTaken: 'Ya existe una fábrica activa con ese nombre',
  emptyPatch: 'Indicá al menos un dato para modificar',
  factoryInactive: 'La fábrica está dada de baja',
  managerName: 'Ingresá el nombre del encargado',
  managerMail: 'El email no tiene un formato válido',
  managerPhone: 'El teléfono no es válido: usá entre 8 y 15 dígitos',
  managerContact: 'Ingresá al menos un email o un teléfono',
  managerInactive: 'El encargado ya está dado de baja',
  maxLength: (max: number) => `Hasta ${max} caracteres`,
} as const

/** Un `400 VALIDATION_ERROR` con un solo campo, como los errores de dominio del backend. */
function invalid(request: Request, field: string, message: string) {
  return validationError(request, [{ field, message }])
}

/** `409` con el campo en `details` (unicidad del código, el CUIT o el nombre). */
function taken(request: Request, code: string, field: string, message: string) {
  return apiError(request, 409, message, { code, details: [{ field, message }] })
}

function factoryNotFound(request: Request, id: string | number) {
  return apiError(request, 404, `La fábrica ${id} no existe`, { code: 'FACTORY_NOT_FOUND' })
}

function factoryInactive(request: Request) {
  return apiError(request, 409, MESSAGES.factoryInactive, { code: 'FACTORY_INACTIVE' })
}

function managerNotFound(request: Request, factoryId: string, id: string) {
  return apiError(request, 404, `El encargado ${id} no existe en la fábrica ${factoryId}`, {
    code: 'MANAGER_NOT_FOUND',
  })
}

/** Id de la ruta como entero, o el `400 INVALID_PATH_PARAMETER`. */
function factoryIdOf(request: Request, raw: unknown) {
  return readPathId(request, raw, 'factoryId', 'El identificador de la fábrica no es válido.')
}
function managerIdOf(request: Request, raw: unknown) {
  return readPathId(request, raw, 'managerId', 'El identificador del encargado no es válido.')
}

/** Texto opcional recortado: vacío o solo espacios es `null`. */
function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

/** El cuerpo, si llegó: el `DELETE` lo tiene opcional. */
async function readOptionalBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text()
  if (!text.trim()) return {}
  return JSON.parse(text) as Record<string, unknown>
}

/** Fecha y responsable de una baja: el usuario de la sesión del mock. */
function deactivationStamp() {
  return { deactivatedAt: new Date().toISOString(), deactivatedByUserId: currentSession()?.userId ?? null }
}

/** `includeInactive` válido (`true`/`false`) o `null` si vino otra cosa. */
function readIncludeInactive(url: URL): boolean | null {
  const raw = url.searchParams.get('includeInactive')
  if (raw === null || raw === 'false') return false
  if (raw === 'true') return true
  return null
}

/** `search` recortado, o `null` si supera el largo del contrato. */
function readSearch(url: URL): string | null {
  const search = url.searchParams.get('search')?.trim() ?? ''
  return search.length > MAX_SEARCH ? null : search
}

// Fábricas (§3.9) ----------------------------------------------------------

function activeManagerCount(factoryId: string): number {
  return customersDb.managers.filter((m) => m.factoryId === factoryId && m.isActive).length
}

/** El recurso fábrica del contrato: los datos de la baja no viajan. */
function toWireFactory(factory: FactoryRow) {
  return {
    id: factory.id,
    legalName: factory.legalName,
    code: factory.code,
    cuit: factory.cuit,
    categoryId: factory.categoryId,
    address: factory.address,
    paymentTerms: factory.paymentTerms,
    active: factory.active,
    activeManagerCount: activeManagerCount(factory.id),
  }
}

function nextFactoryId(): string {
  const maxId = customersDb.factories.reduce((max, f) => Math.max(max, Number(f.id)), 0)
  return String(maxId + 1)
}

/** Los datos editables de una fábrica, ya validados y normalizados. */
interface FactoryFields {
  legalName: string
  cuit: string | null
  categoryId: string
  address: string | null
  paymentTerms: string | null
}

type FactoryBody = Partial<Record<keyof FactoryFields | 'code', unknown>>

function validateLegalName(request: Request, value: unknown): string | Response {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name) return invalid(request, 'legalName', MESSAGES.nameRequired)
  if (name.length > MAX_NAME) return invalid(request, 'legalName', MESSAGES.maxLength(MAX_NAME))
  return name
}

function validateCuit(request: Request, value: unknown): string | null | Response {
  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) return null
  if (typeof value !== 'string') return invalid(request, 'cuit', MESSAGES.cuitFormat)
  const digits = cuitDigits(value)
  // Solo dígitos y separadores, 11 dígitos, prefijo y verificador (`Cuit.create` del backend).
  if (/[^\d\s\-.]/.test(value) || !isValidCuit(digits)) return invalid(request, 'cuit', MESSAGES.cuitFormat)
  return digits
}

function validateCategory(request: Request, value: unknown): string | Response {
  if (value === undefined || value === null || value === '' || !Number.isInteger(Number(value))) {
    return invalid(request, 'categoryId', MESSAGES.categoryRequired)
  }
  const category = findCategory(Number(value))
  if (!category?.active) return invalid(request, 'categoryId', MESSAGES.categoryInactive)
  return String(Number(value))
}

function validateOptional(request: Request, field: string, value: unknown, max: number): string | null | Response {
  const text = optionalText(value)
  if (text !== null && text.length > max) return invalid(request, field, MESSAGES.maxLength(max))
  return text
}

/** Valida el cuerpo completo del alta, en el orden del contrato. */
function validateNewFactory(request: Request, body: FactoryBody): (FactoryFields & { code: string }) | Response {
  const legalName = validateLegalName(request, body.legalName)
  if (legalName instanceof Response) return legalName

  const rawCode = typeof body.code === 'string' ? body.code.trim() : ''
  if (!rawCode) return invalid(request, 'code', MESSAGES.codeRequired)
  if (!CODE_RE.test(rawCode)) return invalid(request, 'code', MESSAGES.codeFormat)

  const cuit = validateCuit(request, body.cuit)
  if (cuit instanceof Response) return cuit
  const categoryId = validateCategory(request, body.categoryId)
  if (categoryId instanceof Response) return categoryId
  const address = validateOptional(request, 'address', body.address, MAX_ADDRESS)
  if (address instanceof Response) return address
  const paymentTerms = validateOptional(request, 'paymentTerms', body.paymentTerms, MAX_PAYMENT_TERMS)
  if (paymentTerms instanceof Response) return paymentTerms

  return { legalName, code: rawCode.toUpperCase(), cuit, categoryId, address, paymentTerms }
}

/** Nombre único entre las fábricas activas, sin distinguir mayúsculas ni acentos. */
function nameTaken(name: string, exceptId?: string): boolean {
  return customersDb.factories.some((f) => f.active && f.id !== exceptId && sameText(f.legalName, name))
}

/** Código único entre todas las fábricas, incluidas las dadas de baja (RN01). */
function codeTaken(code: string): boolean {
  return customersDb.factories.some((f) => f.code === code)
}

function cuitTakenMessage(cuit: string): string {
  return `Ya existe una fábrica registrada con ese CUIT ${cuit.slice(0, 2)}-${cuit.slice(2, 10)}-${cuit.slice(10)}.`
}

/**
 * Reactivación automática (D-96): la fábrica dada de baja vuelve con los datos
 * del cuerpo, y con ella los encargados que se dieron de baja en su cascada.
 */
function reactivate(factory: FactoryRow, fields: FactoryFields) {
  const cascadeDate = factory.deactivatedAt
  for (const manager of customersDb.managers) {
    const fromCascade =
      manager.factoryId === factory.id &&
      !manager.isActive &&
      manager.deactivationReason === FACTORY_DEACTIVATED_REASON &&
      manager.deactivatedAt === cascadeDate
    if (fromCascade) {
      Object.assign(manager, { isActive: true, deactivatedAt: null, deactivationReason: null, deactivatedByUserId: null })
    }
  }
  Object.assign(factory, fields, {
    active: true,
    deactivatedAt: null,
    deactivationReason: null,
    deactivatedByUserId: null,
  })
}

// Encargados (§3.10) -------------------------------------------------------

function findManager(factoryId: string, id: string): ManagerRow | undefined {
  return customersDb.managers.find((m) => m.factoryId === factoryId && m.id === id)
}

/** El recurso encargado; el resumen de su fábrica va solo en `GET /managers`. */
function toWireManager(manager: ManagerRow, withFactory = false) {
  const wire = {
    id: manager.id,
    factoryId: manager.factoryId,
    firstName: manager.firstName,
    lastName: manager.lastName,
    mail: manager.mail,
    phone: manager.phone,
    isActive: manager.isActive,
  }
  if (!withFactory) return wire
  const factory = findFactory(manager.factoryId)
  return {
    ...wire,
    factory: factory
      ? { id: factory.id, legalName: factory.legalName, code: factory.code, active: factory.active }
      : null,
  }
}

/** Próximo id por fábrica, como el trigger `fn_gen_id_manager` (`MAX(id) + 1`). */
function nextManagerId(factoryId: string): string {
  const maxId = customersDb.managers
    .filter((m) => m.factoryId === factoryId)
    .reduce((max, m) => Math.max(max, Number(m.id)), 0)
  return String(maxId + 1)
}

type ManagerBody = Partial<Record<'firstName' | 'lastName' | 'mail' | 'phone', unknown>>
type ManagerFields = Pick<ManagerRow, 'firstName' | 'lastName' | 'mail' | 'phone'>

/**
 * Normaliza y valida los datos de contacto como `Manager` del backend: textos
 * recortados, mail en minúsculas, teléfono sin separadores (conserva el `+`) y
 * al menos un medio de contacto.
 */
function validateManager(request: Request, body: ManagerBody): ManagerFields | Response {
  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : ''
  if (!firstName) return invalid(request, 'firstName', MESSAGES.managerName)

  const mail = optionalText(body.mail)?.toLowerCase() ?? null
  if (mail && !MAIL_RE.test(mail)) return invalid(request, 'mail', MESSAGES.managerMail)

  const rawPhone = optionalText(body.phone)
  let phone: string | null = null
  if (rawPhone) {
    const digits = rawPhone.replace(/^\+/, '').replace(/[\s\-.()]/g, '')
    if (!/^\d{8,15}$/.test(digits)) return invalid(request, 'phone', MESSAGES.managerPhone)
    phone = `${rawPhone.startsWith('+') ? '+' : ''}${digits}`
  }

  if (!phone && !mail) return invalid(request, 'mail', MESSAGES.managerContact)
  return { firstName, lastName: optionalText(body.lastName) ?? '', mail, phone }
}

/** Mail único entre los encargados activos de la fábrica. */
function mailTaken(request: Request, factoryId: string, mail: string | null, exceptId?: string) {
  if (!mail) return null
  const exists = customersDb.managers.some(
    (m) => m.factoryId === factoryId && m.isActive && m.id !== exceptId && m.mail === mail,
  )
  if (!exists) return null
  return taken(request, 'MANAGER_MAIL_TAKEN', 'mail', `Ya existe un encargado activo con el mail "${mail}" en la fábrica`)
}

/** `reason` opcional de una baja: texto de hasta 255 caracteres; vacío es sin motivo. */
function readReason(request: Request, body: Record<string, unknown>): string | null | Response {
  const { reason } = body
  if (reason === undefined || reason === null) return null
  if (typeof reason !== 'string' || reason.trim().length > MAX_REASON) {
    return invalid(request, 'reason', MESSAGES.maxLength(MAX_REASON))
  }
  return reason.trim() || null
}

export const customerHandlers = [
  // Encargados ---------------------------------------------------------------
  http.get('/api/managers', ({ request }) => {
    const url = new URL(request.url)
    const pageParams = readPageOrError(request)
    if (pageParams instanceof Response) return pageParams
    const search = readSearch(url)
    if (search === null) return invalid(request, 'search', MESSAGES.maxLength(MAX_SEARCH))
    const includeInactive = readIncludeInactive(url)
    if (includeInactive === null) return invalid(request, 'includeInactive', 'Debe ser true o false.')
    const factoryId = url.searchParams.get('factoryId')
    if (factoryId !== null && !/^\d+$/.test(factoryId)) {
      return invalid(request, 'factoryId', 'Debe ser un número entero válido.')
    }

    const matching = customersDb.managers.filter((m) => {
      if (!includeInactive && !m.isActive) return false
      if (factoryId !== null && m.factoryId !== factoryId) return false
      if (!search) return true
      const factoryName = findFactory(m.factoryId)?.legalName ?? ''
      return [m.firstName, m.lastName, m.mail ?? '', factoryName].some((text) => containsText(text, search))
    })
    // Por nombre y apellido, como el backend.
    const sorted = [...matching].sort(
      (a, b) => a.firstName.localeCompare(b.firstName, 'es') || a.lastName.localeCompare(b.lastName, 'es'),
    )
    const page = paginate(sorted, pageParams)
    return HttpResponse.json({ ...page, items: page.items.map((m) => toWireManager(m, true)) })
  }),

  http.get('/api/factories/:factoryId/managers/:managerId', ({ request, params }) => {
    const factoryId = factoryIdOf(request, params.factoryId)
    if (factoryId instanceof Response) return factoryId
    const managerId = managerIdOf(request, params.managerId)
    if (managerId instanceof Response) return managerId
    const manager = findManager(String(factoryId), String(managerId))
    if (!manager) return managerNotFound(request, String(factoryId), String(managerId))
    return HttpResponse.json(toWireManager(manager))
  }),

  http.post('/api/factories/:factoryId/managers', async ({ request, params }) => {
    const factoryId = factoryIdOf(request, params.factoryId)
    if (factoryId instanceof Response) return factoryId
    const factory = findFactory(String(factoryId))
    if (!factory) return factoryNotFound(request, factoryId)
    if (!factory.active) return factoryInactive(request)

    const fields = validateManager(request, (await request.json()) as ManagerBody)
    if (fields instanceof Response) return fields
    const conflict = mailTaken(request, factory.id, fields.mail)
    if (conflict) return conflict

    const created: ManagerRow = {
      ...fields,
      id: nextManagerId(factory.id),
      factoryId: factory.id,
      isActive: true,
      deactivatedAt: null,
      deactivationReason: null,
      deactivatedByUserId: null,
    }
    customersDb.managers.push(created)
    return HttpResponse.json(toWireManager(created), { status: 201 })
  }),

  http.patch('/api/factories/:factoryId/managers/:managerId', async ({ request, params }) => {
    const factoryId = factoryIdOf(request, params.factoryId)
    if (factoryId instanceof Response) return factoryId
    const managerId = managerIdOf(request, params.managerId)
    if (managerId instanceof Response) return managerId
    const manager = findManager(String(factoryId), String(managerId))
    if (!manager) return managerNotFound(request, String(factoryId), String(managerId))
    if (!findFactory(manager.factoryId)?.active) return factoryInactive(request)

    const body = (await request.json()) as ManagerBody
    if (Object.values(body).every((value) => value === undefined)) {
      return invalid(request, 'body', MESSAGES.emptyPatch)
    }
    // PATCH parcial: lo que no vino se queda como estaba.
    const fields = validateManager(request, {
      firstName: body.firstName ?? manager.firstName,
      lastName: body.lastName ?? manager.lastName,
      mail: body.mail !== undefined ? body.mail : manager.mail,
      phone: body.phone !== undefined ? body.phone : manager.phone,
    })
    if (fields instanceof Response) return fields
    const conflict = mailTaken(request, manager.factoryId, fields.mail, manager.id)
    if (conflict) return conflict

    Object.assign(manager, fields)
    return HttpResponse.json(toWireManager(manager))
  }),

  // Baja lógica (D-69). No hay reactivación individual de encargados.
  http.delete('/api/factories/:factoryId/managers/:managerId', async ({ request, params }) => {
    const factoryId = factoryIdOf(request, params.factoryId)
    if (factoryId instanceof Response) return factoryId
    const managerId = managerIdOf(request, params.managerId)
    if (managerId instanceof Response) return managerId
    const manager = findManager(String(factoryId), String(managerId))
    if (!manager) return managerNotFound(request, String(factoryId), String(managerId))
    if (!manager.isActive) {
      return apiError(request, 409, MESSAGES.managerInactive, { code: 'MANAGER_INACTIVE' })
    }
    const reason = readReason(request, await readOptionalBody(request))
    if (reason instanceof Response) return reason

    Object.assign(manager, { isActive: false, deactivationReason: reason, ...deactivationStamp() })
    return new HttpResponse(null, { status: 204 })
  }),

  // Fábricas -----------------------------------------------------------------
  http.get('/api/factories', ({ request }) => {
    const url = new URL(request.url)
    const pageParams = readPageOrError(request)
    if (pageParams instanceof Response) return pageParams
    const search = readSearch(url)
    if (search === null) return invalid(request, 'search', MESSAGES.maxLength(MAX_SEARCH))
    const includeInactive = readIncludeInactive(url)
    if (includeInactive === null) return invalid(request, 'includeInactive', 'Debe ser true o false.')
    const categoryId = url.searchParams.get('categoryId')
    if (categoryId !== null && !/^\d+$/.test(categoryId)) {
      return invalid(request, 'categoryId', 'Debe ser un número entero válido.')
    }

    // El CUIT se busca con o sin guiones.
    const searchDigits = cuitDigits(search)
    const matching = customersDb.factories.filter((f) => {
      if (!includeInactive && !f.active) return false
      if (categoryId !== null && f.categoryId !== categoryId) return false
      if (!search) return true
      return (
        containsText(f.legalName, search) ||
        containsText(f.code, search) ||
        (searchDigits.length > 0 && (f.cuit ?? '').includes(searchDigits))
      )
    })
    const sorted = [...matching].sort((a, b) => a.legalName.localeCompare(b.legalName, 'es'))
    const page = paginate(sorted, pageParams)
    return HttpResponse.json({ ...page, items: page.items.map(toWireFactory) })
  }),

  // También las dadas de baja.
  http.get('/api/factories/:factoryId', ({ request, params }) => {
    const factoryId = factoryIdOf(request, params.factoryId)
    if (factoryId instanceof Response) return factoryId
    const factory = findFactory(String(factoryId))
    if (!factory) return factoryNotFound(request, factoryId)
    return HttpResponse.json(toWireFactory(factory))
  }),

  // Alta (201) o reactivación de una dada de baja con el mismo CUIT (200).
  http.post('/api/factories', async ({ request }) => {
    const fields = validateNewFactory(request, (await request.json()) as FactoryBody)
    if (fields instanceof Response) return fields
    const { code, ...data } = fields

    const sameCuit = data.cuit ? customersDb.factories.find((f) => f.cuit === data.cuit) : undefined
    if (sameCuit?.active) return taken(request, 'FACTORY_CUIT_TAKEN', 'cuit', cuitTakenMessage(sameCuit.cuit as string))

    if (sameCuit) {
      if (sameCuit.code !== code) return taken(request, 'FACTORY_CODE_TAKEN', 'code', MESSAGES.codeMismatch)
      if (nameTaken(data.legalName, sameCuit.id)) {
        return taken(request, 'FACTORY_NAME_TAKEN', 'legalName', MESSAGES.nameTaken)
      }
      reactivate(sameCuit, data)
      return HttpResponse.json(toWireFactory(sameCuit), { status: 200 })
    }

    if (codeTaken(code)) return taken(request, 'FACTORY_CODE_TAKEN', 'code', MESSAGES.codeTaken)
    if (nameTaken(data.legalName)) return taken(request, 'FACTORY_NAME_TAKEN', 'legalName', MESSAGES.nameTaken)

    const created: FactoryRow = {
      ...data,
      id: nextFactoryId(),
      code,
      active: true,
      deactivatedAt: null,
      deactivationReason: null,
      deactivatedByUserId: null,
    }
    customersDb.factories.push(created)
    return HttpResponse.json(toWireFactory(created), { status: 201 })
  }),

  // Orden del backend: 404, `FACTORY_INACTIVE`, 400 del cuerpo, 409 de unicidad.
  http.patch('/api/factories/:factoryId', async ({ request, params }) => {
    const factoryId = factoryIdOf(request, params.factoryId)
    if (factoryId instanceof Response) return factoryId
    const factory = findFactory(String(factoryId))
    if (!factory) return factoryNotFound(request, factoryId)
    if (!factory.active) return factoryInactive(request)

    const body = (await request.json()) as FactoryBody
    if ('code' in body) return invalid(request, 'code', MESSAGES.codeLocked)
    const editable = ['legalName', 'cuit', 'categoryId', 'address', 'paymentTerms'] as const
    if (editable.every((key) => body[key] === undefined)) return invalid(request, 'body', MESSAGES.emptyPatch)

    const changes: Partial<FactoryFields> = {}
    if (body.legalName !== undefined) {
      const legalName = validateLegalName(request, body.legalName)
      if (legalName instanceof Response) return legalName
      changes.legalName = legalName
    }
    if (body.cuit !== undefined) {
      // `null` (o vacío) borra el CUIT.
      const cuit = validateCuit(request, body.cuit)
      if (cuit instanceof Response) return cuit
      changes.cuit = cuit
    }
    if (body.categoryId !== undefined) {
      const categoryId = validateCategory(request, body.categoryId)
      if (categoryId instanceof Response) return categoryId
      changes.categoryId = categoryId
    }
    if (body.address !== undefined) {
      const address = validateOptional(request, 'address', body.address, MAX_ADDRESS)
      if (address instanceof Response) return address
      changes.address = address
    }
    if (body.paymentTerms !== undefined) {
      const paymentTerms = validateOptional(request, 'paymentTerms', body.paymentTerms, MAX_PAYMENT_TERMS)
      if (paymentTerms instanceof Response) return paymentTerms
      changes.paymentTerms = paymentTerms
    }

    // Al modificar, el CUIT no puede ser de otra fábrica, aunque esté dada de baja (D-81).
    if (changes.cuit && customersDb.factories.some((f) => f.id !== factory.id && f.cuit === changes.cuit)) {
      return taken(request, 'FACTORY_CUIT_TAKEN', 'cuit', cuitTakenMessage(changes.cuit))
    }
    if (changes.legalName && nameTaken(changes.legalName, factory.id)) {
      return taken(request, 'FACTORY_NAME_TAKEN', 'legalName', MESSAGES.nameTaken)
    }

    Object.assign(factory, changes)
    return HttpResponse.json(toWireFactory(factory))
  }),

  // Baja lógica en cascada (D-69). Orden: 404, `FACTORY_INACTIVE`, 400 del cuerpo, bloqueo por cotizaciones.
  http.delete('/api/factories/:factoryId', async ({ request, params }) => {
    const factoryId = factoryIdOf(request, params.factoryId)
    if (factoryId instanceof Response) return factoryId
    const factory = findFactory(String(factoryId))
    if (!factory) return factoryNotFound(request, factoryId)
    if (!factory.active) return factoryInactive(request)
    const reason = readReason(request, await readOptionalBody(request))
    if (reason instanceof Response) return reason

    const blocking = customersDb.blockingQuotations[factory.id] ?? []
    if (blocking.length > 0) {
      const noun = blocking.length === 1 ? 'cotización' : 'cotizaciones'
      return apiError(request, 409, `No es posible dar de baja el cliente: tiene ${blocking.length} ${noun} en curso`, {
        code: 'FACTORY_HAS_ACTIVE_QUOTATIONS',
        extra: { blockingQuotations: blocking },
      })
    }

    // La fábrica y sus encargados activos, con la misma fecha y el mismo responsable.
    const stamp = deactivationStamp()
    for (const manager of customersDb.managers) {
      if (manager.factoryId === factory.id && manager.isActive) {
        Object.assign(manager, { isActive: false, deactivationReason: FACTORY_DEACTIVATED_REASON, ...stamp })
      }
    }
    Object.assign(factory, { active: false, deactivationReason: reason, ...stamp })
    return new HttpResponse(null, { status: 204 })
  }),
]
