import type { QuotationListParams, QuotationStatus } from '../types/quotation'

/**
 * Los filtros del listado de cotizaciones (CU-15), como los tiene la pantalla:
 * todo texto, `''` si no se usa. `toListParams` los arma como los pide la API.
 */
export interface QuotationFilterState {
  factoryId: string
  /** Solo vale con una fábrica elegida: el contrato exige `factoryId` con `managerId`. */
  managerId: string
  /** "Plano o código": N.º de plano o código interno de la pieza. */
  drawing: string
  status: QuotationStatus | ''
  responsibleId: string
  /** Descripción de la solicitud. */
  search: string
  /** `AAAA-MM-DD`. */
  requestDateFrom: string
  requestDateTo: string
}

export const EMPTY_FILTERS: QuotationFilterState = {
  factoryId: '',
  managerId: '',
  drawing: '',
  status: '',
  responsibleId: '',
  search: '',
  requestDateFrom: '',
  requestDateTo: '',
}

/** Largos máximos del contrato (§HU-15): `drawing` hasta 60 y `search` hasta 120. */
export const DRAWING_MAX_LENGTH = 60
export const SEARCH_MAX_LENGTH = 120

export function hasActiveFilters(filters: QuotationFilterState): boolean {
  return Object.values(filters).some((value) => value !== '')
}

/** El rango de fechas está al revés: "desde" es posterior a "hasta". Con las dos cargadas. */
export function isRangeInverted({ requestDateFrom, requestDateTo }: QuotationFilterState): boolean {
  return requestDateFrom !== '' && requestDateTo !== '' && requestDateFrom > requestDateTo
}

/** Los filtros como parámetros de `GET /quotations`: los vacíos no viajan. */
export function toListParams(filters: QuotationFilterState, page: number, limit: number): QuotationListParams {
  const drawing = filters.drawing.trim()
  const search = filters.search.trim()
  return {
    page,
    limit,
    factoryId: filters.factoryId ? Number(filters.factoryId) : undefined,
    // Sin fábrica no se manda el encargado.
    managerId: filters.factoryId && filters.managerId ? Number(filters.managerId) : undefined,
    drawing: drawing || undefined,
    status: filters.status || undefined,
    responsibleId: filters.responsibleId ? Number(filters.responsibleId) : undefined,
    search: search || undefined,
    requestDateFrom: filters.requestDateFrom || undefined,
    requestDateTo: filters.requestDateTo || undefined,
  }
}
