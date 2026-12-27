import type { PartSearchParams } from '../types/part'

/**
 * Claves de React Query de piezas. Registrar, modificar o eliminar un ítem
 * puede crear o borrar una pieza y cambia los conteos de cotizaciones
 * emitidas: esas mutaciones invalidan `all`.
 */
export const partKeys = {
  all: ['parts'] as const,
  search: (factoryId: string, params: PartSearchParams) =>
    [...partKeys.all, 'search', factoryId, params] as const,
  history: (factoryId: string, drawing: string) => [...partKeys.all, 'history', factoryId, drawing] as const,
  withoutDrawing: (factoryId: string) => [...partKeys.all, 'without-drawing', factoryId] as const,
}
