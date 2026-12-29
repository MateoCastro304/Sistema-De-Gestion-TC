import type { Part } from '@/features/parts'
import { stepLabel, stepOrder } from '../schemas/item.schema'
import type { ItemType } from '../types/quotation'

/**
 * Textos de la carga del ítem como los arma el prototipo (`pasoTxt`,
 * `pzLabel`, `cntTxt`) y los del componente (CU-14.2).
 */

/** "Paso 2 de 7 · Material"; en un conjunto, "Paso 2 de 8 · Componentes". */
export function stepCaption(step: number, type: ItemType = 'SINGLE_PART'): string {
  const order = stepOrder(type)
  return `Paso ${order.indexOf(step) + 1} de ${order.length} · ${stepLabel(step)}`
}

/** "Componente · paso 1 de 7 · Pieza y cantidad por conjunto". */
export function componentStepCaption(step: number, type: ItemType): string {
  const order = stepOrder(type)
  return `Componente · paso ${order.indexOf(step) + 1} de ${order.length} · ${stepLabel(step, true)}`
}

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  SINGLE_PART: 'Pieza individual',
  ASSEMBLY: 'Conjunto',
  REPAIR: 'Reparación',
}

/** "1 componente" / "3 componentes". */
export function componentCountText(count: number): string {
  return count === 1 ? '1 componente' : `${count} componentes`
}

/** "Conjunto · 3 componentes", en la fila del borrador; `''` en una pieza individual. */
export function itemTypeText(type: ItemType, componentCount: number): string {
  return type === 'SINGLE_PART' ? '' : `${ITEM_TYPE_LABELS[type]} · ${componentCountText(componentCount)}`
}

/** "2 por conjunto", en la lista de componentes y en "Ya en el conjunto". */
export function perAssemblyText(quantityPerAssembly: number | string): string {
  return `${quantityPerAssembly} por conjunto`
}

/** La ruta del recuadro del componente: "Mecanismo  ›  Caja  ›  nuevo componente". */
export function componentTrail(names: string[]): string {
  return names.join('  ›  ')
}

/** "Brida ciega 4\"" o "Brida ciega 4\" roscada · variante: Con agujero roscado central". */
export function partName(part: Part): string {
  return part.name + (part.variant ? ` · variante: ${part.variant}` : '')
}

/** "1 cotización emitida anterior" / "2 cotizaciones emitidas anteriores". */
export function issuedCountText(count: number): string {
  return count === 1 ? '1 cotización emitida anterior' : `${count} cotizaciones emitidas anteriores`
}
