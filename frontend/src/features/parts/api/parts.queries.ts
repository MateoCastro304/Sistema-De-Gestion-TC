import { useQuery } from '@tanstack/react-query'
import type { PartSearchParams } from '../types/part'
import { getPartHistory, listPartsWithoutDrawing, searchParts } from './parts.api'
import { partKeys } from './parts.keys'

/**
 * Búsqueda por plano. Con `params` en `null` (todavía no se buscó) o sin
 * número de plano no se pide nada.
 */
export function usePartSearch(factoryId: string, params: PartSearchParams | null) {
  return useQuery({
    queryKey: partKeys.search(factoryId, params ?? { drawingNumber: '' }),
    queryFn: () => searchParts(factoryId, params!),
    enabled: !!params && params.drawingNumber.trim() !== '',
  })
}

/** Piezas sin plano de la fábrica; se pide solo cuando el EC marca "sin plano". */
export function usePartsWithoutDrawing(factoryId: string, enabled = true) {
  return useQuery({
    queryKey: partKeys.withoutDrawing(factoryId),
    queryFn: () => listPartsWithoutDrawing(factoryId),
    enabled,
  })
}

/**
 * Historial de la pieza (CU-16). Se pide solo con el historial abierto y con un plano
 * o un código escrito. La clave cuelga de `partKeys.all`: registrar, modificar o
 * eliminar un ítem la invalida.
 */
export function usePartHistory(factoryId: string, drawing: string, enabled = true) {
  return useQuery({
    queryKey: partKeys.history(factoryId, drawing),
    queryFn: () => getPartHistory(factoryId, drawing),
    enabled: enabled && drawing.trim() !== '',
  })
}
