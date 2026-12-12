import type { Part } from '@/features/parts'
import { ITEM_STEPS } from '../schemas/item.schema'

/**
 * Textos de la carga del ítem como los arma el prototipo (`pasoTxt`,
 * `pzLabel`, `cntTxt`).
 */

/** "Paso 2 de 7 · Material". */
export function stepCaption(step: number): string {
  return `Paso ${step + 1} de ${ITEM_STEPS.length} · ${ITEM_STEPS[step]}`
}

/** "Brida ciega 4\"" o "Brida ciega 4\" roscada · variante: Con agujero roscado central". */
export function partName(part: Part): string {
  return part.name + (part.variant ? ` · variante: ${part.variant}` : '')
}

/** "1 cotización emitida anterior" / "2 cotizaciones emitidas anteriores". */
export function issuedCountText(count: number): string {
  return count === 1 ? '1 cotización emitida anterior' : `${count} cotizaciones emitidas anteriores`
}
