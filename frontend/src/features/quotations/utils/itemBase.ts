import type { ItemFormValues } from '../schemas/item.schema'
import type { Currency, Quotation, QuotationComponent, QuotationItem } from '../types/quotation'
import { formatAmount, partLabel } from './format'

/**
 * Un ítem a partir de una cotización anterior (CU-17, D-105): es una precarga
 * del cliente, sin endpoint propio. Acá está lo que la carga del ítem necesita
 * saber de la base para avisar (escenarios 4, 5, 12 y 13) y los textos del
 * prototipo. Qué se copia lo decide `valuesFromBase` (`schemas/item.schema.ts`).
 */
export interface ItemBase {
  quotationCode: string
  /** Número del ítem en la cotización base. */
  position: number
  /** La pieza de la base, como `partLabel`: puede ser otra revisión o variante (escenario 2). */
  part: string
  currency: Currency
  exchangeRate: number
  /** La cantidad para la que se cotizó: los costos de lote eran para ella (escenario 5). */
  quantity: number
  /** La base está en otra moneda que la cotización que se carga (escenario 13). */
  otherCurrency: boolean
  hasComponents: boolean
  /** Los avisos de bajas, en el orden del ítem y sus componentes (escenario 12). */
  inactive: string[]
  inactiveMaterialIds: number[]
  inactiveSupplierIds: number[]
  /** La razón social de cada proveedor dado de baja, para el error de su campo. */
  inactiveSupplierNames: Record<number, string>
}

type BaseNode = QuotationItem | QuotationComponent

/**
 * Las bajas del material y de los proveedores de los tercerizados, en el
 * ítem y en sus componentes (`rev` del prototipo). Un componente lleva
 * adelante su descripción: "Soporte de eje › Material: …".
 */
function collectInactive(node: BaseNode, prefix: string, base: Pick<ItemBase, 'inactive' | 'inactiveMaterialIds' | 'inactiveSupplierIds' | 'inactiveSupplierNames'>) {
  const material = node.material
  if (material && !material.supplier.active) {
    base.inactive.push(`${prefix}Material: el proveedor ${material.supplier.legalName} fue dado de baja.`)
    base.inactiveSupplierIds.push(material.supplier.id)
    base.inactiveSupplierNames[material.supplier.id] = material.supplier.legalName
  }
  if (material && !material.active) {
    base.inactive.push(`${prefix}El material ya no está en el catálogo.`)
    base.inactiveMaterialIds.push(material.materialId)
  }
  for (const process of node.outsourcedProcesses ?? []) {
    if (process.supplier.active) continue
    base.inactive.push(`${prefix}Tercerizado «${process.name}»: el proveedor ${process.supplier.legalName} fue dado de baja.`)
    base.inactiveSupplierIds.push(process.supplier.id)
    base.inactiveSupplierNames[process.supplier.id] = process.supplier.legalName
  }
  for (const component of node.components) collectInactive(component, `${prefix}${component.description} › `, base)
}

/** Lo que hay que saber de la base `item` de la cotización `source`, para cargar un ítem de `target`. */
export function describeBase(source: Quotation, item: QuotationItem, target: Pick<Quotation, 'currency'>): ItemBase {
  const base: ItemBase = {
    quotationCode: source.code,
    position: item.position,
    part: partLabel(item.part),
    currency: source.currency,
    exchangeRate: source.exchangeRate,
    quantity: item.quantity,
    otherCurrency: source.currency !== target.currency,
    hasComponents: item.components.length > 0,
    inactive: [],
    inactiveMaterialIds: [],
    inactiveSupplierIds: [],
    inactiveSupplierNames: {},
  }
  collectInactive(item, '', base)
  return base
}

/**
 * Si todavía queda elegido un material o un proveedor dado de baja, en el ítem
 * o en sus componentes: hasta que se elija otro, no se confirma (escenario 12).
 */
export function hasInactiveSelected(values: ItemFormValues, base: ItemBase): boolean {
  const { materialId, supplierId } = values.material
  if (materialId !== null && base.inactiveMaterialIds.includes(materialId)) return true
  if (supplierId !== null && base.inactiveSupplierIds.includes(supplierId)) return true
  if (values.outsourcedProcesses.some((p) => p.supplierId !== null && base.inactiveSupplierIds.includes(p.supplierId))) return true
  return values.components.some((component) => hasInactiveSelected(component, base))
}

/**
 * Los errores de campo de los proveedores dados de baja de la base que siguen
 * elegidos en el paso Material o Tercerizados (`validarPaso` del prototipo):
 * no se avanza hasta elegir otro.
 */
export function inactiveSupplierErrors(
  values: ItemFormValues,
  base: ItemBase,
  part: 'material' | 'outsourcedProcesses',
): { path: string; message: string }[] {
  const inactive = (supplierId: number | null) =>
    supplierId !== null && base.inactiveSupplierIds.includes(supplierId)
      ? BASE_TEXTS.supplierInactive(base.inactiveSupplierNames[supplierId] ?? '')
      : null
  if (part === 'material') {
    const message = inactive(values.material.supplierId)
    return message ? [{ path: 'material.supplierId', message }] : []
  }
  return values.outsourcedProcesses.flatMap((process, index) => {
    const message = inactive(process.supplierId)
    return message ? [{ path: `outsourcedProcesses.${index}.supplierId`, message }] : []
  })
}

const CURRENCY_NAME: Record<Currency, string> = { ARS: 'pesos', USD: 'dólares' }

/** Los textos de la base, tal como los muestra el prototipo. */
export const BASE_TEXTS = {
  /** El aviso al elegir la base. */
  loaded: (base: ItemBase) =>
    `Datos precargados de ${base.quotationCode} (ítem ${base.position}): material, procesos, tercerizados, pintura y repuestos${base.hasComponents ? ', con sus componentes' : ''}.`,
  title: (base: ItemBase) => `Usando como base ${base.quotationCode} · ítem ${base.position} · ${base.part}`,
  /** La marca de los pasos de costos. */
  chip: (base: ItemBase) => `Precargado de ${base.quotationCode}`,
  /** Escenario 4: los importes se copiaron sin actualizar. */
  copied:
    'Se copiaron material, procesos propios, tercerizados, pintura y repuestos tal como se cotizaron: revisá los importes antes de confirmar. La cantidad y el plazo no se copian.',
  /** Escenario 5: los costos de lote eran para la cantidad de la base. */
  batch: (base: ItemBase) =>
    `La base era para ${base.quantity} ${base.quantity === 1 ? 'unidad' : 'unidades'}: revisá los costos de lote (material, tercerizados e insumo de pintura).`,
  /** Escenario 13: la base está en otra moneda; los importes no se convierten. */
  currency: (base: ItemBase, target: Pick<Quotation, 'currency' | 'exchangeRate'>) =>
    `La base está en ${CURRENCY_NAME[base.currency]} (dólar de la base: ${formatAmount('ARS', base.exchangeRate)}) y esta cotización en ${CURRENCY_NAME[target.currency]}. Los importes no están convertidos: convertilos con el valor del dólar de la cotización (${formatAmount('ARS', target.exchangeRate)}).`,
  /** "Quitar la base" (escenario 10). */
  removed: 'Se quitó la base: el ítem sigue sin datos precargados.',
  /** El error del campo de un proveedor dado de baja (escenarios 16 y 17). */
  supplierInactive: (name: string) => `El proveedor ${name} fue dado de baja: elegí otro`,
}
