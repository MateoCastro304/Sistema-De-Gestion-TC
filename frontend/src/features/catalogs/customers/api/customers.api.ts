import { ApiError } from '@/shared/api/ApiError'
import { http } from '@/shared/api/http'
import { fetchAllPages, type Page } from '@/shared/api/pagination'
import type { Customer, CustomerInput, CustomerListParams } from '../types/customer'
import type {
  BlockingQuotation,
  Factory,
  FactoryCreation,
  FactoryDeactivation,
  FactoryInput,
  FactoryListParams,
  FactoryUpdateInput,
} from '../types/factory'

/**
 * Llamadas de encargados (§3.10) y fábricas (§3.9) del contrato del Sprint 3.
 * Las rutas son relativas al `baseURL` de `http` (`/api`).
 */

// La ruta es /managers (el backend llama "Manager" al encargado, para no
// repetir "customers" como nombre del subsistema y de la entidad a la vez).
const CUSTOMERS = '/managers'
const FACTORIES = '/factories'

/**
 * Tamaño de página al paginar un catálogo hasta traerlo completo. Coincide
 * con el tope del backend (`limit` hasta 100).
 */
const CATALOG_PAGE_SIZE = 100

// Encargados (EncargadoCliente) --------------------------------------------
//
// Un encargado se identifica por la clave compuesta (factoryId, id), como la
// clave de `manager_customer(factory_id, id)`. Las operaciones de un ítem
// cuelgan de su fábrica: `/factories/{factoryId}/managers/{id}`.

function customerPath(factoryId: string, id: string): string {
  return `${FACTORIES}/${factoryId}${CUSTOMERS}/${id}`
}

/** El encargado como llega: mail y teléfono pueden ser `null`, y el listado trae su fábrica. */
interface CustomerWire extends Omit<Customer, 'phone' | 'mail' | 'factory'> {
  phone: string | null
  mail: string | null
  factory?: { id: string; legalName: string; code: string; active: boolean } | null
}

/** Mail y teléfono vacíos como `''`, que es lo que usan los formularios y las tablas. */
function toCustomer({ phone, mail, factory, ...rest }: CustomerWire): Customer {
  return {
    ...rest,
    phone: phone ?? '',
    mail: mail ?? '',
    ...(factory
      ? { factory: { id: factory.id, name: factory.legalName, code: factory.code, active: factory.active } }
      : {}),
  }
}

/** El factoryId viaja en la URL, no en el cuerpo. */
function toCustomerBody({ firstName, lastName, phone, mail }: CustomerInput) {
  return { firstName, lastName, phone, mail }
}

/** Listado de encargados (CU-03), filtrado y paginado por el backend. */
export async function listCustomers(params?: CustomerListParams): Promise<Page<Customer>> {
  const { data } = await http.get<Page<CustomerWire>>(CUSTOMERS, { params })
  return { ...data, items: data.items.map(toCustomer) }
}

/** Todos los encargados que coinciden con el filtro, paginando hasta agotar `total`. */
export async function listAllCustomers(
  params?: Omit<CustomerListParams, 'page' | 'limit'>,
): Promise<Customer[]> {
  return fetchAllPages(
    (page, limit) => listCustomers({ ...params, page, limit }),
    CATALOG_PAGE_SIZE,
  )
}

export async function getCustomer(factoryId: string, id: string): Promise<Customer> {
  const { data } = await http.get<CustomerWire>(customerPath(factoryId, id))
  return toCustomer(data)
}

export async function createCustomer(input: CustomerInput): Promise<Customer> {
  const { data } = await http.post<CustomerWire>(
    `${FACTORIES}/${input.factoryId}${CUSTOMERS}`,
    toCustomerBody(input),
  )
  return toCustomer(data)
}

export async function updateCustomer(
  factoryId: string,
  id: string,
  input: CustomerInput,
): Promise<Customer> {
  const { data } = await http.patch<CustomerWire>(customerPath(factoryId, id), toCustomerBody(input))
  return toCustomer(data)
}

/** Baja lógica de un encargado (CU-04, D-69). Responde `204` sin cuerpo. */
export async function deactivateCustomer(factoryId: string, id: string): Promise<void> {
  await http.delete(customerPath(factoryId, id))
}

// Fábricas (FabricaCliente) -------------------------------------------------
//
// El backend llama `legalName` al nombre; acá adentro se usa `name`.

type FactoryWire = Omit<Factory, 'name'> & { legalName: string }

function toFactory({ legalName, ...rest }: FactoryWire): Factory {
  return { ...rest, name: legalName }
}

/** El cuerpo del alta y de la modificación: el nombre viaja como `legalName`. */
function toFactoryBody({ name, ...rest }: FactoryUpdateInput | FactoryInput) {
  return { ...rest, legalName: name }
}

/** Listado de fábricas (CU-60), filtrado y paginado por el backend. */
export async function listFactories(params?: FactoryListParams): Promise<Page<Factory>> {
  const { data } = await http.get<Page<FactoryWire>>(FACTORIES, { params })
  return { ...data, items: data.items.map(toFactory) }
}

/** Todas las fábricas que coinciden con el filtro (sin `includeInactive`: solo las activas), para los selectores. */
export async function listAllFactories(
  params?: Omit<FactoryListParams, 'page' | 'limit'>,
): Promise<Factory[]> {
  return fetchAllPages(
    (page, limit) => listFactories({ ...params, page, limit }),
    CATALOG_PAGE_SIZE,
  )
}

/** Una fábrica, también si está dada de baja. */
export async function getFactory(id: string): Promise<Factory> {
  const { data } = await http.get<FactoryWire>(`${FACTORIES}/${id}`)
  return toFactory(data)
}

/**
 * Alta de una fábrica (CU-58). Si el CUIT es de una fábrica dada de baja, el
 * backend la reactiva y responde `200` en vez de `201` (D-96).
 */
export async function createFactory(input: FactoryInput): Promise<FactoryCreation> {
  const response = await http.post<FactoryWire>(FACTORIES, toFactoryBody(input))
  return { factory: toFactory(response.data), reactivated: response.status === 200 }
}

/** Modificación de una fábrica activa (CU-59). El código no se manda: no se modifica. */
export async function updateFactory(id: string, input: FactoryUpdateInput): Promise<Factory> {
  const { data } = await http.patch<FactoryWire>(`${FACTORIES}/${id}`, toFactoryBody(input))
  return toFactory(data)
}

/** Cuerpo de un 409 de la baja: `blockingQuotations` solo viene con `FACTORY_HAS_ACTIVE_QUOTATIONS`. */
interface DeactivationConflictBody {
  code?: string
  message?: string
  blockingQuotations?: BlockingQuotation[]
}

/**
 * Baja lógica de una fábrica y de sus encargados activos (CU-61, D-69), con
 * motivo opcional.
 *
 * El 409 se acepta como respuesta (`validateStatus`) para leer
 * `blockingQuotations`, que `ApiError` no conserva. Si el 409 es otro
 * (`FACTORY_INACTIVE`), se lanza como `ApiError`, igual que lo haría el
 * interceptor.
 */
export async function deactivateFactory(id: string, reason: string | null): Promise<FactoryDeactivation> {
  const response = await http.delete<DeactivationConflictBody | ''>(`${FACTORIES}/${id}`, {
    data: reason ? { reason } : undefined,
    validateStatus: (status) => (status >= 200 && status < 300) || status === 409,
  })
  if (response.status !== 409) return { deactivated: true }

  const body = response.data || {}
  if (body.code === 'FACTORY_HAS_ACTIVE_QUOTATIONS') {
    // Texto propio: el del backend dice "dar de baja" y la pantalla, "eliminar" (DTC-318).
    const blockingQuotations = body.blockingQuotations ?? []
    const count = blockingQuotations.length
    const message = `No se puede eliminar la fábrica: tiene ${count} ${count === 1 ? 'cotización' : 'cotizaciones'} en curso.`
    return { deactivated: false, message, blockingQuotations }
  }
  throw new ApiError(409, body.message ?? 'No se pudo eliminar la fábrica.', { code: body.code })
}

// Los rubros no se piden desde acá: la lista la trae la feature de Rubros
// (`features/catalogs/categories`) y el selector de la fábrica la lee de su
// misma caché. Ver `useCategories` en customers.queries.ts.
