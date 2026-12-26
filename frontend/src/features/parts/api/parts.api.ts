import { http } from '@/shared/api/http'
import type { PartHistory, PartSearchParams, PartSearchResult, PartsWithoutDrawing } from '../types/part'

const parts = (factoryId: string) => `/factories/${factoryId}/parts`

/** Busca las piezas de la fábrica con ese plano (paso "Pieza" de la carga del ítem). */
export async function searchParts(factoryId: string, params: PartSearchParams): Promise<PartSearchResult> {
  const { data } = await http.get<PartSearchResult>(parts(factoryId), { params })
  return data
}

/** Las piezas sin plano de la fábrica y el código que tendría una nueva. */
export async function listPartsWithoutDrawing(factoryId: string): Promise<PartsWithoutDrawing> {
  const { data } = await http.get<PartsWithoutDrawing>(`${parts(factoryId)}/without-drawing`)
  return data
}

/**
 * Historial de cotizaciones de un plano o de un código interno en la fábrica (CU-16):
 * un grupo por pieza, con todas sus revisiones y variantes, y solo cotizaciones emitidas.
 */
export async function getPartHistory(factoryId: string, drawing: string): Promise<PartHistory> {
  const { data } = await http.get<PartHistory>(`${parts(factoryId)}/history`, { params: { drawing } })
  return data
}
