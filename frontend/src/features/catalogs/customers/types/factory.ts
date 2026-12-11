/**
 * FabricaCliente: la empresa a la que pertenecen los encargados (CU-58 a
 * CU-61), con la forma del contrato del Sprint 3 (§3.9). El backend llama
 * `legalName` al nombre; acá adentro se usa `name`, como en los formularios y
 * las tablas, y `customers.api.ts` traduce en la frontera.
 */
export interface Factory {
  id: string
  name: string
  /** Tres letras o números, en mayúsculas. Único y no se modifica (RN01). */
  code: string
  /** CUIT de 11 dígitos sin guiones, o `null` si no se conoce. */
  cuit: string | null
  /** Id del rubro, como texto. */
  categoryId: string
  address: string | null
  /** Condición de pago, texto libre (RN02). Se sugiere al cotizar. */
  paymentTerms: string | null
  /** `false` si fue dada de baja (baja lógica, CU-61). */
  active: boolean
  /** Encargados activos: la columna "Encargados" del listado. */
  activeManagerCount: number
}

/** Lo que se manda al registrar una fábrica (`POST /factories`). */
export interface FactoryInput {
  name: string
  code: string
  cuit: string | null
  categoryId: string
  address: string | null
  paymentTerms: string | null
}

/** Lo que se manda al modificar (`PATCH /factories/{id}`): el código no se modifica. */
export type FactoryUpdateInput = Omit<FactoryInput, 'code'>

/** Filtros del listado (`GET /factories`). Todos opcionales; el backend filtra y pagina. */
export interface FactoryListParams {
  page?: number
  limit?: number
  /** Busca en nombre, código y CUIT, sin distinguir mayúsculas ni acentos. */
  search?: string
  categoryId?: string
  /** `true` incluye las dadas de baja. */
  includeInactive?: boolean
}

/** Resultado del alta: el backend responde 200 si reactivó una fábrica dada de baja con ese CUIT. */
export interface FactoryCreation {
  factory: Factory
  reactivated: boolean
}

/** Cotización en curso que impide dar de baja a su fábrica. */
export interface BlockingQuotation {
  id: number
  number: string
}

/**
 * Resultado de la baja. Si la fábrica tiene cotizaciones en curso no se da de
 * baja y la pantalla las lista (`409 FACTORY_HAS_ACTIVE_QUOTATIONS`).
 */
export type FactoryDeactivation =
  | { deactivated: true }
  | { deactivated: false; message: string; blockingQuotations: BlockingQuotation[] }
