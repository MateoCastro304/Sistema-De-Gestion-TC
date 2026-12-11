import { parseMoney, roundMoney } from '@/shared/lib/money'
import { parsePositiveInteger, type ItemFormValues } from '../schemas/item.schema'

/**
 * El costo del ítem mientras se carga (contrato §3.13, "Cálculo de costos y
 * precios", D-71), para el resumen de la pantalla. El que vale es el que
 * calcula el backend al guardar; acá se usa la misma fórmula:
 *   - lote = material + tercerizados + insumo de pintura;
 *   - por unidad = procesos propios + pintado + repuestos;
 *   - costo total = lote + cantidad × por unidad;
 *   - precio unitario = costo total ÷ cantidad.
 * Un importe vacío o mal escrito cuenta como 0.
 */

const value = (text: string) => {
  const parsed = parseMoney(text)
  return parsed.ok ? parsed.value : 0
}
const times = (a: string, b: string) => roundMoney(value(a) * value(b))
const sum = (amounts: number[]) => roundMoney(amounts.reduce((total, amount) => total + amount, 0))

export interface ItemCosts {
  quantity: number
  material: number
  /** Uno por proceso propio, por unidad. */
  ownProcesses: number[]
  ownProcessesTotal: number
  outsourcedTotal: number
  paintingSupply: number
  paintingLabor: number
  /** Uno por repuesto, por unidad. */
  spareParts: number[]
  sparePartsTotal: number
  batchCost: number
  unitCost: number
  totalCost: number
  unitPrice: number
}

export function itemCosts(values: ItemFormValues): ItemCosts {
  const quantity = parsePositiveInteger(values.quantity) ?? 0
  const material = times(values.material.quantity, values.material.unitPrice)
  const ownProcesses = values.ownProcesses.map((process) => times(process.hoursPerUnit, process.hourlyRate))
  const outsourcedTotal = sum(values.outsourcedProcesses.map((process) => value(process.totalCost)))
  const paintingSupply = values.painting ? times(values.painting.liters, values.painting.pricePerLiter) : 0
  const paintingLabor = values.painting ? times(values.painting.hoursPerUnit, values.painting.hourlyRate) : 0
  const spareParts = values.spareParts.map((sparePart) => times(sparePart.quantityPerUnit, sparePart.unitPrice))
  const ownProcessesTotal = sum(ownProcesses)
  const sparePartsTotal = sum(spareParts)
  const batchCost = sum([material, outsourcedTotal, paintingSupply])
  const unitCost = sum([ownProcessesTotal, paintingLabor, sparePartsTotal])
  const totalCost = roundMoney(batchCost + quantity * unitCost)
  return {
    quantity,
    material,
    ownProcesses,
    ownProcessesTotal,
    outsourcedTotal,
    paintingSupply,
    paintingLabor,
    spareParts,
    sparePartsTotal,
    batchCost,
    unitCost,
    totalCost,
    unitPrice: quantity > 0 ? roundMoney(totalCost / quantity) : 0,
  }
}
