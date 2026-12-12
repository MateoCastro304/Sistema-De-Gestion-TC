import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import type {
  Customer,
  CustomerInput,
  CustomerListParams,
} from '../types/customer'
import type { FactoryListParams, FactoryUpdateInput } from '../types/factory'
import type { Category } from '../types/category'
import {
  categoryKeys,
  listCategories,
} from '@/features/catalogs/categories'
import type { Category as BackendCategory } from '@/features/catalogs/categories'
import { customerKeys, factoryKeys } from './customers.keys'
import {
  createCustomer,
  createFactory,
  deactivateCustomer,
  deactivateFactory,
  getCustomer,
  getFactory,
  listAllCustomers,
  listAllFactories,
  listCustomers,
  listFactories,
  updateCustomer,
  updateFactory,
} from './customers.api'

/**
 * Los encargados y las fábricas se afectan entre sí: la fábrica cuenta sus
 * encargados activos (`activeManagerCount`) y su baja da de baja a sus
 * encargados. Cualquier cambio invalida las dos cachés.
 */
function invalidateCustomersAndFactories(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: customerKeys.all })
  void queryClient.invalidateQueries({ queryKey: factoryKeys.all })
}

// Customers (EncargadoCliente) --------------------------------------------

/**
 * List customers (CU-03 Consultar Cliente). El filtrado y la paginación los hace
 * el backend. `keepPreviousData` mantiene la página anterior visible mientras
 * carga la siguiente, para que no parpadee al paginar o al tipear.
 */
export function useCustomers(params?: CustomerListParams) {
  return useQuery({
    queryKey: customerKeys.list(params),
    queryFn: () => listCustomers(params),
    placeholderData: keepPreviousData,
  })
}

/** Todos los customers que coinciden con el filtro (pagina internamente), como los encargados de una fábrica. */
export function useAllCustomers(
  params?: Omit<CustomerListParams, 'page' | 'limit'>,
) {
  return useQuery({
    queryKey: [...customerKeys.lists(), 'all', params ?? {}] as const,
    queryFn: () => listAllCustomers(params),
  })
}

/**
 * Single customer by its composite key (factoryId, id), for the detail/edit
 * screen. Both parts are required because `id` is only unique within a factory.
 */
export function useCustomer(factoryId: string, id: string) {
  return useQuery({
    queryKey: customerKeys.detail(factoryId, id),
    queryFn: () => getCustomer(factoryId, id),
    enabled: Boolean(factoryId) && Boolean(id),
  })
}

/** Create a customer (CU-01 Registrar Cliente). */
export function useCreateCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCustomer,
    onSuccess: () => invalidateCustomersAndFactories(queryClient),
  })
}

/** Update a customer (CU-02 Modificar Cliente), addressed by (factoryId, id). */
export function useUpdateCustomer(factoryId: string, id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CustomerInput) => updateCustomer(factoryId, id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(customerKeys.detail(factoryId, id), updated)
      void queryClient.invalidateQueries({ queryKey: customerKeys.lists() })
    },
  })
}

/** Identity of a customer: its composite key (factoryId, id). */
type CustomerRef = Pick<Customer, 'factoryId' | 'id'>

/** Baja lógica of a customer (CU-04), addressed by (factoryId, id). */
export function useDeactivateCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ factoryId, id }: CustomerRef) =>
      deactivateCustomer(factoryId, id),
    onSuccess: () => invalidateCustomersAndFactories(queryClient),
  })
}

// Factories (FabricaCliente) ----------------------------------------------

/** Listado de fábricas (CU-60): búsqueda, rubro, dadas de baja y página, del lado del servidor. */
export function useFactories(params?: FactoryListParams) {
  return useQuery({
    queryKey: factoryKeys.list(params),
    queryFn: () => listFactories(params),
    placeholderData: keepPreviousData,
  })
}

/** Todas las fábricas activas, para los selectores: las dadas de baja no se ofrecen. */
export function useActiveFactories() {
  return useQuery({
    queryKey: factoryKeys.allActive(),
    queryFn: () => listAllFactories(),
  })
}

/** Una fábrica, también si está dada de baja (su detalle). */
export function useFactory(id: string) {
  return useQuery({
    queryKey: factoryKeys.detail(id),
    queryFn: () => getFactory(id),
    enabled: Boolean(id),
  })
}

/**
 * Alta de una fábrica (CU-58). Si reactivó una dada de baja, también
 * volvieron sus encargados: se invalidan las dos cachés.
 */
export function useCreateFactory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createFactory,
    onSuccess: () => invalidateCustomersAndFactories(queryClient),
  })
}

/** Modificación de una fábrica (CU-59). */
export function useUpdateFactory(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: FactoryUpdateInput) => updateFactory(id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(factoryKeys.detail(id), updated)
      void queryClient.invalidateQueries({ queryKey: factoryKeys.lists() })
    },
  })
}

/**
 * Baja de una fábrica con motivo opcional (CU-61). Si tenía cotizaciones en
 * curso, no cambia nada y el resultado las trae.
 */
export function useDeactivateFactory(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (reason: string | null) => deactivateFactory(id, reason),
    onSuccess: (result) => {
      if (result.deactivated) invalidateCustomersAndFactories(queryClient)
    },
  })
}

// Categories (Rubro) -------------------------------------------------------
//
// Solo consumo: el ABMC de rubro es de otra persona. Acá únicamente se lee la
// lista para poblar el selector de la fábrica.

/**
 * Adapta los rubros del backend a la forma que usa el formulario de fábrica:
 * id como texto (sale de un <Select>) e `isActive`. Está fuera del hook para
 * que su referencia no cambie: react-query sólo vuelve a correr `select`
 * cuando cambian los datos o la función.
 */
function toSelectorCategories(categories: BackendCategory[]): Category[] {
  return categories.map((category) => ({
    id: String(category.id),
    name: category.name,
    isActive: category.active ?? true,
  }))
}

/**
 * Rubros for the factory form's selector (read-only).
 *
 * Usa la MISMA clave y la misma función que la pantalla de Rubros, así las dos
 * comparten una sola caché: crear, renombrar o eliminar un rubro allá invalida
 * esta lista y el selector se entera al instante.
 */
export function useCategories() {
  return useQuery({
    queryKey: categoryKeys.lists(),
    queryFn: listCategories,
    select: toSelectorCategories,
  })
}
