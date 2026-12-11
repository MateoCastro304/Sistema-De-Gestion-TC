import { http } from '@/shared/api/http'
import type { PartSearchParams, PartSearchResult, PartsWithoutDrawing } from '../types/part'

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
