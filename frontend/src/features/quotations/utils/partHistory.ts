import type { PartHistory } from '@/features/parts'
import type { PartFormValues } from '../schemas/item.schema'

/**
 * Qué se consulta en el historial (CU-16): el número de plano escrito o, con
 * "Sin número de plano", el código interno de la pieza elegida. Sin eso, vacío.
 */
export function historyQuery(part: PartFormValues, withoutDrawing: { id: number; internalCode: string | null }[]): string {
  if (part.withDrawing) return part.drawingNumber.trim()
  if (part.choice !== 'EXISTING' || part.partId === null) return ''
  return withoutDrawing.find((candidate) => candidate.id === part.partId)?.internalCode ?? ''
}

/** Cuántas cotizaciones emitidas trae el historial, sumando todas las piezas del plano. */
export function historyCount(history: PartHistory): number {
  return history.items.reduce((total, group) => total + group.quotations.length, 0)
}

/** "Historial: 3 cotizaciones emitidas de P-450 en OxyCAM, …" (prototipo, `antec.txt`). */
export function historyLine(count: number, query: string, factoryName: string): string {
  if (count === 0) return `Historial: todavía no hay cotizaciones emitidas de ${query} en ${factoryName}.`
  const issued = count === 1 ? '1 cotización emitida' : `${count} cotizaciones emitidas`
  return `Historial: ${issued} de ${query} en ${factoryName}, con todas sus revisiones y variantes.`
}

/** Para el `title` del botón "Consultar historial" (prototipo, `antec.tip`). */
export function historyHint(part: PartFormValues, query: string, factoryName: string): string {
  if (query) return `Ver las cotizaciones anteriores de ${query} en ${factoryName}`
  return part.withDrawing ? 'Escribí el número de plano para consultar su historial' : 'Elegí una pieza para consultar su historial'
}
