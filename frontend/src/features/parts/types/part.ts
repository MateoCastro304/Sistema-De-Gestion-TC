/**
 * Pieza (CU-14.1, contrato del Sprint 3 §3.13 "La pieza"). Pertenece a una
 * fábrica y se identifica por plano + revisión + variante, o por su código
 * interno si no tiene plano. No se registra sola: nace con el primer ítem que
 * la usa y se elimina con el último.
 */
export interface Part {
  id: number
  /** `P-450`, tal como se ingresó. `null` en una pieza sin plano. */
  drawingNumber: string | null
  /** `A`, `B`, `1.2`. `null` si el plano no la indica. */
  revision: string | null
  /** En qué se diferencia de la otra pieza con el mismo plano y revisión. */
  variant: string | null
  /** `OXY-0001`: solo en una pieza sin plano. */
  internalCode: string | null
  name: string
}

/**
 * La pieza de un ítem de cotización: suma cuántos otros ítems, de cualquier
 * cotización y en cualquier estado, tienen la misma pieza (contrato §3.13,
 * D-97). Con `0`, eliminar el ítem elimina también la pieza (RN47).
 */
export interface ItemPart extends Part {
  otherItemCount: number
}

/** La pieza en las búsquedas: suma cuántas cotizaciones emitidas la tienen. */
export interface PartWithCount extends Part {
  /** Cotizaciones en un estado distinto de `DRAFT` con algún ítem de esta pieza. */
  issuedQuotationCount: number
}

/** Parámetros de `GET /factories/{factoryId}/parts`. */
export interface PartSearchParams {
  drawingNumber: string
  /** Sin el parámetro, o vacío, busca la pieza sin revisión. */
  revision?: string
}

/** Respuesta de `GET /factories/{factoryId}/parts`. */
export interface PartSearchResult {
  /** Mismo plano y misma revisión: la pieza y sus variantes. */
  exactMatches: PartWithCount[]
  /** Mismo plano, otra revisión. */
  otherVersions: PartWithCount[]
}

/** Respuesta de `GET /factories/{factoryId}/parts/without-drawing`. */
export interface PartsWithoutDrawing {
  /** Ordenadas por código interno; no se pagina. */
  items: PartWithCount[]
  /** Informativo: el código definitivo se asigna al confirmar el ítem. */
  nextInternalCode: string
}
