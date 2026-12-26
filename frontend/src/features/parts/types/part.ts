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

/** Estados de una cotización emitida: el historial no trae borradores (CU-16, escenario 6). */
export type IssuedQuotationStatus = 'QUOTED' | 'EXPIRED' | 'AWARDED' | 'PARTIALLY_AWARDED'

/**
 * Una aparición de la pieza en una cotización emitida, en un ítem de primer
 * nivel o como componente de un conjunto (contrato §3.13, historial de una pieza).
 */
export interface PartHistoryQuotation {
  quotationId: number
  /** `COT-120-1`. */
  quotationCode: string
  quotationStatus: IssuedQuotationStatus
  /** `AAAA-MM-DD`. */
  quotedAt: string
  currency: 'ARS' | 'USD'
  /** El valor del dólar de ese momento. */
  exchangeRate: number
  itemId: number
  /** Posición del ítem de primer nivel que la contiene. */
  itemPosition: number
  /** `true` si la pieza es un componente de un conjunto. */
  isComponent: boolean
  /** La cantidad del ítem o, en un componente, su cantidad efectiva. */
  quantity: number
  /** Con descuentos; `null` en un componente (no tiene precio). */
  unitPrice: number | null
  /** `true` si el ítem (o el conjunto que lo contiene) fue adjudicado. */
  awarded: boolean
  /** Siempre `null` en el Sprint 4 (D-118): el desvío es de CU-30. */
  costDeviation: number | null
  /** Las observaciones de la cotización. */
  notes: string | null
  /** La orden de trabajo del ítem, si se adjudicó (D-104). */
  workOrderId: number | null
}

/** Una pieza con sus cotizaciones emitidas, de la más reciente a la más antigua. Puede venir vacía. */
export interface PartHistoryGroup {
  part: Part
  quotations: PartHistoryQuotation[]
}

/** Respuesta de `GET /factories/{factoryId}/parts/history`: sin paginar. */
export interface PartHistory {
  items: PartHistoryGroup[]
}
