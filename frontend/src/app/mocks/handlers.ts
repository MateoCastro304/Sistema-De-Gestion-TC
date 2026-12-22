import { http } from 'msw'
import { API_READ_ROLES, MODULE_ROLES } from '@/domain/roles'
import { authorize } from '@/shared/mocks/session'
import { customerHandlers } from '@/features/catalogs/customers/api/customers.mocks'
import { supplierHandlers } from '@/features/catalogs/suppliers/api/suppliers.mocks'
import { categoryHandlers } from '@/features/catalogs/categories/api/categories.mocks'
import { authHandlers } from '@/features/auth/api/auth.mocks'
import { employeeHandlers } from '@/features/catalogs/employees/api/employees.mocks'
import { userHandlers } from '@/features/catalogs/users/api/users.mocks'
import { processTypeHandlers } from '@/features/catalogs/process-types/api/process-types.mocks'
import { materialHandlers } from '@/features/catalogs/materials/api/materials.mocks'
import { requestHandlers } from '@/features/requests/api/requests.mocks'
import { quotationRequestHandlers } from '@/features/requests/api/quotation-requests.mocks'
import { quotationHandlers } from '@/features/quotations/api/quotations.mocks'
import { partHandlers } from '@/features/parts/api/parts.mocks'
import { fileHandlers } from '@/features/files/api/files.mocks'
import { workOrderHandlers } from '@/features/work-orders/api/work-orders.mocks'

/**
 * Los endpoints del Sprint 1 piden sesión y rol (contrato del Sprint 2, §7.2,
 * D-40). Se prendió con el login (DTC-33): los tests E2E del Sprint 1 siguen
 * andando porque ya arrancan con sesión (`e2e/support/session.ts`).
 */
const SPRINT_1_REQUIRES_SESSION = true

/**
 * Lecturas que la matriz abre a más roles que el módulo (`API_READ_ROLES`): el
 * `GET` de la colección o de un ítem, nada más profundo. `GET /factories/{id}/managers/{id}`
 * sigue siendo solo del ERP.
 */
const READ_ROLES: [pathname: RegExp, roles: readonly string[]][] = [
  [/^\/api\/factories(\/[^/]+)?$/, API_READ_ROLES.factories],
  [/^\/api\/managers$/, API_READ_ROLES.managersList],
]

/** Quién opera cada catálogo del Sprint 1 (contrato del Sprint 2, "Matriz por recurso"). */
const SPRINT_1_ROLES: [path: string, roles: readonly string[]][] = [
  ['/api/suppliers*', MODULE_ROLES.suppliers],
  ['/api/categories*', MODULE_ROLES.categories],
  ['/api/factories*', MODULE_ROLES.factories],
  ['/api/managers*', MODULE_ROLES.customers],
]

/** Los roles que pide la petición: los de lectura si es un `GET` abierto a más roles, o los del módulo. */
function rolesFor(request: Request, moduleRoles: readonly string[]): readonly string[] {
  if (request.method !== 'GET') return moduleRoles
  const { pathname } = new URL(request.url)
  return READ_ROLES.find(([pattern]) => pattern.test(pathname))?.[1] ?? moduleRoles
}

/**
 * Van primero: si la petición no tiene sesión o rol responden el 401/403;
 * si pasa, el resolver no devuelve nada y MSW sigue con el handler del
 * feature.
 */
const sprint1Guards = SPRINT_1_ROLES.map(([path, roles]) =>
  http.all(path, ({ request }) => {
    if (!SPRINT_1_REQUIRES_SESSION) return
    const caller = authorize(request, rolesFor(request, roles))
    if (caller instanceof Response) return caller
  }),
)

/**
 * All MSW request handlers, aggregated. As more catalogs get mocked, spread
 * their handler arrays here.
 */
export const handlers = [
  // Las búsquedas de piezas (`/api/factories/{id}/parts…`, HU-14.1) son para
  // el EC: van antes de la guardia de `/api/factories*`, que es del ERP.
  ...partHandlers,
  ...sprint1Guards,
  // Sprint 1
  ...customerHandlers,
  ...supplierHandlers,
  ...categoryHandlers,
  // Sprint 2
  ...authHandlers,
  ...employeeHandlers,
  ...userHandlers,
  ...processTypeHandlers,
  ...materialHandlers,
  // Sprint 3
  ...requestHandlers,
  ...quotationRequestHandlers,
  ...quotationHandlers,
  ...fileHandlers,
  // Sprint 4
  ...workOrderHandlers,
]
