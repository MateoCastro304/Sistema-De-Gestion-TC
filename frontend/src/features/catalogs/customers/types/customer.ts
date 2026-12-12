/**
 * Domain type for the Customer catalog (ERS "Cliente" = EncargadoCliente).
 *
 * The ABMC is about the *contact person* who requests quotes, not the company.
 * Fields come from CU-01 "Registrar Cliente" and the business rule "Gestión de
 * clientes: encargados y fábricas":
 *   nombre, apellido, teléfono, mail y la fábrica a la que pertenece.
 *
 * The company data lives in {@link ./factory.ts Factory}; a contact references
 * it by `factoryId`. One factory can have several contacts.
 */

/** Resumen de la fábrica que trae cada encargado en `GET /managers` (Sprint 3). */
export interface CustomerFactorySummary {
  id: string
  name: string
  code: string
  active: boolean
}

/** "Lo que recibo" - forma completa de un cliente, tal como llega del backend */
export interface Customer {
  /**
   * Per-factory manager id. In the DB (`manager_customer`) the primary key is
   * composite `(factory_id, id)` and `id` restarts from 1 for each factory, so
   * it is unique only together with {@link factoryId}. Always address a customer
   * by the `(factoryId, id)` pair, never by `id` alone.
   */
  id: string
  firstName: string
  /** `''` when absent. */
  lastName: string
  /** `''` when absent (the API answers `null`). At least one of `phone` / `mail` is required. */
  phone: string
  /** `''` when absent (the API answers `null`). At least one of `mail` / `phone` is required. */
  mail: string
  /** FabricaCliente this contact belongs to. */
  factoryId: string
  /** Logical-delete flag (baja lógica, CU-04). */
  isActive: boolean
  /** Su fábrica: solo en el listado (`GET /managers`). */
  factory?: CustomerFactorySummary
}

/**
 * Filtros del listado (`GET /managers`). Todos opcionales y combinables; el
 * backend filtra y pagina. Sin `includeInactive` trae solo encargados activos
 * (que siempre son de fábricas activas). `search` busca en nombre, apellido,
 * mail y nombre de la fábrica.
 */
export interface CustomerListParams {
  page?: number
  limit?: number
  factoryId?: string
  search?: string
  includeInactive?: boolean
}

/**
 * "Lo que envío" - forma de un cliente para crear o actualizar. `factoryId`
 * sirve para armar la URL; no viaja en el cuerpo del pedido.
 */
export interface CustomerInput {
  firstName: string
  lastName: string
  phone: string
  mail: string
  factoryId: string
}
