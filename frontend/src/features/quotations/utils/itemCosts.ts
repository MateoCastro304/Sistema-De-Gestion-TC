import { parseMoney, roundMoney } from '@/shared/lib/money'
import { isAssemblyType, parsePositiveInteger, type ItemFormValues } from '../schemas/item.schema'

/**
 * El costo del ítem mientras se carga (contrato §3.13, "Cálculo de costos y
 * precios", D-71), para el resumen de la pantalla. El que vale es el que
 * calcula el backend al guardar; acá se usa la misma fórmula:
 *   - lote = material + tercerizados + insumo de pintura;
 *   - por unidad = procesos propios + pintado + repuestos;
 *   - costo propio = lote + cantidad × por unidad;
 *   - componentes = Σ costo total de cada componente, calculado como un ítem
 *     con su cantidad efectiva (cantidad por conjunto × la cantidad del que lo
 *     contiene), en todos los niveles (CU-14.2);
 *   - costo total = costo propio + componentes;
 *   - precio unitario = costo total ÷ cantidad.
 * Un importe vacío o mal escrito cuenta como 0.
 */

const value = (text: string) => {
  const parsed = parseMoney(text)
  return parsed.ok ? parsed.value : 0
}
const times = (a: string, b: string) => roundMoney(value(a) * value(b))
const sum = (amounts: number[]) => roundMoney(amounts.reduce((total, amount) => total + amount, 0))

/** Un componente con su cantidad efectiva y su costo. */
export interface ComponentCosts {
  values: ItemFormValues
  effectiveQuantity: number
  costs: ItemCosts
}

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
  /** Lote + cantidad × por unidad. */
  ownCost: number
  components: ComponentCosts[]
  /** Σ costo total de los componentes. */
  componentsCost: number
  /** Costo propio + componentes. */
  totalCost: number
  unitPrice: number
}

/**
 * El costo de un ítem o, con `quantity`, de un componente con esa cantidad
 * efectiva.
 */
export function itemCosts(values: ItemFormValues, quantity = parsePositiveInteger(values.quantity) ?? 0): ItemCosts {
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
  const ownCost = roundMoney(batchCost + quantity * unitCost)
  const components = isAssemblyType(values.type)
    ? values.components.map((component) => {
        const effectiveQuantity = (parsePositiveInteger(component.quantityPerAssembly) ?? 0) * quantity
        return { values: component, effectiveQuantity, costs: itemCosts(component, effectiveQuantity) }
      })
    : []
  const componentsCost = sum(components.map((component) => component.costs.totalCost))
  const totalCost = roundMoney(ownCost + componentsCost)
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
    ownCost,
    components,
    componentsCost,
    totalCost,
    unitPrice: quantity > 0 ? roundMoney(totalCost / quantity) : 0,
  }
}

/**
 * Si tiene costos de lote (material, tercerizados o pintura), él o algún
 * componente (`tieneLote` del prototipo): al cambiar la cantidad no se
 * recalculan y hay que revisarlos.
 */
export function hasBatchCost(values: ItemFormValues): boolean {
  return (
    values.material.materialId !== null ||
    values.outsourcedProcesses.length > 0 ||
    values.painting !== null ||
    values.components.some(hasBatchCost)
  )
}
