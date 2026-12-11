import { usePartSearch, usePartsWithoutDrawing, type PartWithCount } from '@/features/parts'
import type { PartFormValues, PartLookupStatus } from '../schemas/item.schema'

export interface PartLookup {
  status: PartLookupStatus
  /** Mismo plano y misma revisión: la pieza y sus variantes. */
  exactMatches: PartWithCount[]
  /** Mismo plano, otra revisión. */
  otherVersions: PartWithCount[]
  /** Las piezas sin plano de la fábrica (solo con "Sin número de plano"). */
  withoutDrawing: PartWithCount[]
  /** El código que tendría una pieza sin plano nueva (`OXY-0003`). */
  nextInternalCode: string
}

/**
 * Qué encontró la búsqueda de la pieza para lo que escribió el EC
 * (`pzEstado` del prototipo). En la edición no se busca: la pieza está
 * bloqueada.
 */
export function usePartLookup(factoryId: string, part: PartFormValues, locked: boolean): PartLookup {
  const drawingNumber = part.drawingNumber.trim()
  const revision = part.revision.trim()
  const searching = !locked && part.withDrawing && drawingNumber !== ''
  const search = usePartSearch(factoryId, searching ? { drawingNumber, ...(revision && { revision }) } : null)
  const withoutDrawing = usePartsWithoutDrawing(factoryId, !locked && !part.withDrawing)

  const lookup: PartLookup = {
    status: 'empty',
    exactMatches: search.data?.exactMatches ?? [],
    otherVersions: search.data?.otherVersions ?? [],
    withoutDrawing: withoutDrawing.data?.items ?? [],
    nextInternalCode: withoutDrawing.data?.nextInternalCode ?? '',
  }
  if (locked) return { ...lookup, status: 'locked' }
  if (!part.withDrawing) return { ...lookup, status: withoutDrawing.data ? 'withoutDrawing' : 'loading' }
  if (!searching) return lookup
  if (!search.data) return { ...lookup, status: 'loading' }
  if (lookup.exactMatches.length > 0) return { ...lookup, status: 'exact' }
  return { ...lookup, status: lookup.otherVersions.length > 0 ? 'other' : 'new' }
}
