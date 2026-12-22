/**
 * Las URLs de la app que usan los tests, en un solo lugar.
 *
 * Las del Sprint 1 son las de `src/app/router/index.tsx`. Las del Sprint 2
 * todavía no existen: son la propuesta para cuando se hagan las pantallas
 * (siguen el patrón del Sprint 1 y los paneles del prototipo). Si al
 * implementarlas se elige otra URL, se cambia acá y los tests no se tocan.
 */
export const ROUTES = {
  // Sprint 1
  customersPanel: '/catalogos/clientes',
  managementPanel: '/catalogos/gestion',
  suppliers: '/catalogos/proveedores',
  newSupplier: '/catalogos/proveedores/nuevo',
  customers: '/catalogos/encargados',
  newCustomer: '/catalogos/encargados/nuevo',
  factories: '/catalogos/fabricas',
  newFactory: '/catalogos/fabricas/nuevo',
  categories: '/catalogos/rubros',

  // Sprint 2 (propuestas)
  login: '/ingresar',
  home: '/',
  administrationPanel: '/administracion',
  employees: '/administracion/empleados',
  newEmployee: '/administracion/empleados/nuevo',
  users: '/administracion/usuarios',
  newUser: '/administracion/usuarios/nuevo',
  processTypes: '/catalogos/tipos-de-proceso',
  newProcessType: '/catalogos/tipos-de-proceso/nuevo',
  materials: '/catalogos/materiales',

  // Sprint 3 (propuestas)
  requests: '/solicitudes',
  newRequest: '/solicitudes/nueva',

  // Sprint 4 (propuestas)
  quotations: '/cotizaciones', // listado de cotizaciones (HU-15)
  workOrders: '/ordenes-de-trabajo',
} as const

export const detail = {
  supplier: (id: number) => `${ROUTES.suppliers}/${id}`,
  customer: (factoryId: number, id: number) => `${ROUTES.customers}/${factoryId}/${id}`,
  factory: (id: number) => `${ROUTES.factories}/${id}`,
  employee: (id: number) => `${ROUTES.employees}/${id}`,
  user: (id: number) => `${ROUTES.users}/${id}`,
  processType: (id: number) => `${ROUTES.processTypes}/${id}`,

  // Sprint 3 (propuestas): cotizar una solicitud (datos generales), carga de un
  // borrador y detalle de la solicitud (a cargo de HU-13).
  quote: (requestId: number) => `/cotizar/${requestId}`,
  quotationDraft: (quotationId: number) => `/cotizar/borrador/${quotationId}`,
  request: (requestId: number) => `/solicitudes/${requestId}`,
  // Condiciones comerciales de un borrador (HU-14.3).
  commercialConditions: (quotationId: number) => `/cotizar/borrador/${quotationId}/condiciones`,
  // Carga de un ítem del borrador: alta y edición (HU-14.1).
  newItem: (quotationId: number) => `/cotizar/borrador/${quotationId}/items/nuevo`,
  item: (quotationId: number, itemId: number) => `/cotizar/borrador/${quotationId}/items/${itemId}`,

  // Sprint 4 (propuestas): detalle de una cotización (HU-15, todavía sin pantalla) y
  // registro de su orden de compra (HU-23).
  quotation: (quotationId: number) => `/cotizaciones/${quotationId}`,
  purchaseOrder: (quotationId: number) => `/cotizaciones/${quotationId}/orden-de-compra`,
  // Detalle de una orden de trabajo (HU-19).
  workOrder: (workOrderId: number | string) => `${ROUTES.workOrders}/${workOrderId}`,
}
