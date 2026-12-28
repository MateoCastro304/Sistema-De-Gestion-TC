import { findSupplierRow } from '@/features/catalogs/suppliers/api/suppliers.db'
import { findMaterial } from '@/features/catalogs/materials/api/materials.db'
import { PARTS, partsDb, toPart } from '@/features/parts/api/parts.db'
import { presentFile } from '@/features/files/api/files.db'
import { findRequestDocument, findRequestRow, personName } from '@/features/requests/api/requests.db'
import type { QuotationRequestStatus, RequestQuotationSummary } from '@/features/requests/types/request'
import type {
  CommercialConditions,
  Currency,
  Discount,
  ItemCosts,
  ItemMaterial,
  ItemType,
  OutsourcedProcess,
  OwnProcess,
  Painting,
  Part,
  PurchaseOrder,
  PurchaseOrderDocument,
  PurchaseOrderType,
  Quotation,
  QuotationComponent,
  QuotationHistoryEntry,
  QuotationItem,
  QuotationListItem,
  QuotationResponsible,
  QuotationStatus,
  QuotationTotals,
  SparePart,
  SupplierRef,
  WorkOrderSummary,
} from '../types/quotation'

/**
 * Tabla de cotizaciones del mock (semilla del prototipo, `semilla().cot`).
 * Guarda lo que se carga; los costos, los precios y los totales se calculan
 * al responder, con las fórmulas del contrato (§3.13, "Cálculo de costos y
 * precios", D-71). Se resetea al recargar la página.
 *
 * Cambios respecto de la semilla del prototipo: COT-121-1 trae la condición
 * de pago de su fábrica, para poder emitir un borrador (HU-14), COT-113-1 y
 * COT-112-1 son borradores para cargar las condiciones comerciales (HU-14.3) y
 * COT-108-1 a COT-111-1 (y COT-110-2) son Cotizadas para registrar la orden de
 * compra (HU-23), con fechas relativas a hoy porque los E2E no fijan el reloj, y
 * COT-107-1 es un borrador con dos conjuntos para editar sus componentes
 * (HU-14.2). COT-117-2 a COT-117-5 son cotizaciones vencidas de P-710 para
 * usar como base de un ítem (HU-17).
 */

/**
 * El proveedor como se guarda: `active` no se guarda, se calcula al responder
 * con el catálogo de proveedores (D-105).
 */
export type StoredSupplier = Omit<SupplierRef, 'active'>

/** Una partida tal como se guarda: con el proveedor sin `active`. */
type Stored<T extends { supplier: SupplierRef }> = Omit<T, 'supplier'> & { supplier: StoredSupplier }

/**
 * Lo que comparten el ítem y el componente (§3.13): pieza, archivos, partidas
 * de costo y componentes propios. El componente no tiene cantidad, plazo,
 * precio ni descuento (CU-14.2).
 */
export interface NodeRow {
  id: number
  type: ItemType
  part: Part
  description: string
  /** Archivos de la solicitud vinculados, por nombre. */
  documentNames: string[]
  /**
   * `null` solo en un conjunto o una reparación sin material (CU-14.2, escenario 12).
   * `active` tampoco se guarda: es `false` si el material ya no está en el catálogo.
   */
  material: Stored<Omit<ItemMaterial, 'cost' | 'active'>> | null
  ownProcesses: Omit<OwnProcess, 'costPerUnit'>[]
  outsourcedProcesses: Stored<OutsourcedProcess>[]
  painting: Stored<Omit<Painting, 'supplyCost' | 'laborCostPerUnit'>> | null
  spareParts: Stored<Omit<SparePart, 'costPerUnit'>>[]
  /**
   * Último número asignado a cada tipo de partida: los números no se
   * reutilizan aunque la partida se elimine (D-95).
   */
  lastComponentIds: { ownProcesses: number; outsourcedProcesses: number; spareParts: number }
  /** Vacía en una pieza individual. */
  components: ComponentRow[]
}

/** Un componente de un conjunto o una reparación, en cualquier nivel (CU-14.2). */
export interface ComponentRow extends NodeRow {
  quantityPerAssembly: number
}

export interface ItemRow extends NodeRow {
  quantity: number
  deliveryDays: number
  discount: Discount | null
  /** Adjudicación (§3.16): `null` antes de la orden de compra. */
  awarded: boolean | null
  agreedUnitPrice: number | null
  workOrder: WorkOrderSummary | null
}

export interface QuotationRow {
  id: number
  requestId: number
  sequence: number
  status: QuotationStatus
  responsibleUserId: number
  currency: Currency
  exchangeRate: number
  validityDays: number
  notes: string | null
  createdAt: string
  quotedAt: string | null
  expiresAt: string | null
  items: ItemRow[]
  commercialConditions: CommercialConditions | null
  /** Solo en `AWARDED` y `PARTIALLY_AWARDED`. */
  purchaseOrder: PurchaseOrder | null
}

// ── Fechas ─────────────────────────────────────────────────────────────

/** La fecha del día en Córdoba (`AAAA-MM-DD`). Los tests E2E fijan el reloj del navegador. */
export function todayInCordoba(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Cordoba' }).format(new Date())
}

/** `date` + `days` días hábiles: lunes a viernes, los feriados cuentan como hábiles (RN29). */
export function addBusinessDays(date: string, days: number): string {
  const current = new Date(`${date}T12:00:00.000Z`)
  let added = 0
  while (added < days) {
    current.setUTCDate(current.getUTCDate() + 1)
    const weekday = current.getUTCDay()
    if (weekday !== 0 && weekday !== 6) added++
  }
  return current.toISOString().slice(0, 10)
}

/** `date` − `days` días hábiles: para armar la semilla con fechas relativas a hoy. */
function subtractBusinessDays(date: string, days: number): string {
  const current = new Date(`${date}T12:00:00.000Z`)
  let removed = 0
  while (removed < days) {
    current.setUTCDate(current.getUTCDate() - 1)
    const weekday = current.getUTCDay()
    if (weekday !== 0 && weekday !== 6) removed++
  }
  return current.toISOString().slice(0, 10)
}

/** Una fecha `AAAA-MM-DD` a esa hora de Córdoba (UTC−3), en ISO 8601; un ISO completo queda igual. */
function atCordoba(value: string, time: string): string {
  return value.length === 10 ? new Date(`${value}T${time}:00.000-03:00`).toISOString() : value
}

/** `date` + `days` días corridos, `AAAA-MM-DD`. */
function addDays(date: string, days: number): string {
  const current = new Date(`${date.slice(0, 10)}T12:00:00.000Z`)
  current.setUTCDate(current.getUTCDate() + days)
  return current.toISOString().slice(0, 10)
}

// ── Cálculo (D-71) ─────────────────────────────────────────────────────

/** Dos decimales, mitad hacia arriba. */
const r2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

type CostSource = Pick<NodeRow, 'material' | 'ownProcesses' | 'outsourcedProcesses' | 'painting' | 'spareParts' | 'components'>

interface NodeCost {
  material: Stored<Omit<ItemMaterial, 'active'>> | null
  ownProcesses: OwnProcess[]
  spareParts: Stored<SparePart>[]
  painting: Stored<Painting> | null
  costs: ItemCosts
  /** Cada componente con su cantidad efectiva y su costo, en el mismo orden. */
  components: { row: ComponentRow; effectiveQuantity: number; cost: NodeCost }[]
}

/**
 * Los costos de un ítem o de un componente con la cantidad `quantity` (la del
 * ítem, o la efectiva del componente), en el orden del contrato (§3.13,
 * "Cálculo de costos y precios"). Cada componente se calcula con su cantidad
 * efectiva y su costo total se suma al de quien lo contiene, en todos los
 * niveles (RN24, RN46).
 */
function costNode(node: CostSource, quantity: number): NodeCost {
  const material = node.material ? { ...node.material, cost: r2(node.material.quantity * node.material.unitPrice) } : null
  const ownProcesses = node.ownProcesses.map((p) => ({ ...p, costPerUnit: r2(p.hoursPerUnit * p.hourlyRate) }))
  const spareParts = node.spareParts.map((s) => ({ ...s, costPerUnit: r2(s.quantityPerUnit * s.unitPrice) }))
  const painting = node.painting
    ? {
        ...node.painting,
        supplyCost: r2(node.painting.liters * node.painting.pricePerLiter),
        laborCostPerUnit: r2(node.painting.hoursPerUnit * node.painting.hourlyRate),
      }
    : null
  const batchCost = r2((material?.cost ?? 0) + sum(node.outsourcedProcesses.map((p) => p.totalCost)) + (painting?.supplyCost ?? 0))
  const unitCost = r2(
    sum(ownProcesses.map((p) => p.costPerUnit)) + (painting?.laborCostPerUnit ?? 0) + sum(spareParts.map((s) => s.costPerUnit)),
  )
  const ownCost = r2(batchCost + quantity * unitCost)
  const components = node.components.map((row) => {
    const effectiveQuantity = row.quantityPerAssembly * quantity
    return { row, effectiveQuantity, cost: costNode(row, effectiveQuantity) }
  })
  const componentsCost = r2(sum(components.map((c) => c.cost.costs.totalCost)))
  return {
    material,
    ownProcesses,
    spareParts,
    painting,
    costs: { batchCost, unitCost, ownCost, componentsCost, totalCost: r2(ownCost + componentsCost) },
    components,
  }
}

/**
 * `ITEM_WITHOUT_COST` (RN12): el costo total del ítem, o el de alguno de sus
 * componentes en cualquier nivel, da 0,00.
 */
export function hasZeroCost(node: CostSource, quantity: number): boolean {
  const walk = (cost: NodeCost): boolean => cost.costs.totalCost === 0 || cost.components.some((c) => walk(c.cost))
  return walk(costNode(node, quantity))
}

function priceItem(row: ItemRow, generalDiscount: Discount | null) {
  const cost = costNode(row, row.quantity)
  const { totalCost } = cost.costs
  // Los descuentos y los precios son solo del ítem de primer nivel (§3.13).
  const withGeneral = generalDiscount ? r2(totalCost * (1 - generalDiscount.percentage / 100)) : totalCost
  const withItem = row.discount ? r2(withGeneral * (1 - row.discount.percentage / 100)) : withGeneral
  const unitPrice = r2(withItem / row.quantity)
  const grossUnitPrice = r2(totalCost / row.quantity)

  return {
    cost,
    generalDiscountAmount: r2(totalCost - withGeneral),
    itemDiscountAmount: r2(withGeneral - withItem),
    grossUnitPrice,
    grossTotalPrice: r2(grossUnitPrice * row.quantity),
    unitPrice,
    totalPrice: r2(unitPrice * row.quantity),
  }
}

/** Los archivos vinculados, como recurso archivo, con la pieza de la que son (§3.15). */
function documentsOf(node: NodeRow, quotation: QuotationRow) {
  return node.documentNames
    .map((name) => findRequestDocument(quotation.requestId, name))
    .filter((doc) => doc !== undefined)
    .map((doc) => presentFile({ ...doc, partId: partsDb.fileParts.get(doc.id) ?? node.part.id }))
}

/** El proveedor con `active`, según el catálogo de proveedores (D-105). */
const withActive = (supplier: StoredSupplier): SupplierRef => ({
  ...supplier,
  active: findSupplierRow(supplier.id)?.active ?? false,
})

/**
 * El desglose de costos de un ítem o un componente: solo para el `EC` (D-65).
 * El material y cada proveedor llevan `active`, para avisar las bajas al usar
 * el ítem como base (CU-17, escenario 12).
 */
function breakdownOf(node: NodeRow, cost: NodeCost) {
  return {
    material: cost.material
      ? {
          ...cost.material,
          active: findMaterial(cost.material.materialId) !== undefined,
          supplier: withActive(cost.material.supplier),
        }
      : null,
    ownProcesses: cost.ownProcesses,
    outsourcedProcesses: node.outsourcedProcesses.map((p) => ({ ...p, supplier: withActive(p.supplier) })),
    painting: cost.painting ? { ...cost.painting, supplier: withActive(cost.painting.supplier) } : null,
    spareParts: cost.spareParts.map((s) => ({ ...s, supplier: withActive(s.supplier) })),
    costs: cost.costs,
  }
}

function toItem(row: ItemRow, position: number, quotation: QuotationRow, withBreakdown: boolean): QuotationItem {
  const priced = priceItem(row, quotation.commercialConditions?.generalDiscount ?? null)
  const prices = {
    discount: row.discount,
    generalDiscountAmount: priced.generalDiscountAmount,
    itemDiscountAmount: priced.itemDiscountAmount,
    grossUnitPrice: priced.grossUnitPrice,
    grossTotalPrice: priced.grossTotalPrice,
    unitPrice: priced.unitPrice,
    totalPrice: priced.totalPrice,
  }
  const base = {
    id: row.id,
    position,
    type: row.type,
    part: { ...row.part, otherItemCount: otherItemCount(row) },
    description: row.description,
    quantity: row.quantity,
    deliveryDays: row.deliveryDays,
    documents: documentsOf(row, quotation),
    components: priced.cost.components.map((c, index) => toComponent(c, index + 1, quotation, withBreakdown)),
    awarded: row.awarded,
    agreedUnitPrice: row.agreedUnitPrice,
    agreedTotalPrice: row.agreedUnitPrice === null ? null : r2(row.agreedUnitPrice * row.quantity),
    workOrder: row.workOrder,
  }
  // Para el Encargado de Recepción el desglose no viaja (D-65).
  if (!withBreakdown) return { ...base, ...prices }
  return { ...base, ...breakdownOf(row, priced.cost), ...prices }
}

/** Un componente, con sus propios componentes. Sin precio ni descuento (§3.13). */
function toComponent(
  { row, effectiveQuantity, cost }: NodeCost['components'][number],
  position: number,
  quotation: QuotationRow,
  withBreakdown: boolean,
): QuotationComponent {
  const base = {
    id: row.id,
    position,
    type: row.type,
    part: { ...row.part, otherItemCount: otherItemCount(row) },
    description: row.description,
    quantityPerAssembly: row.quantityPerAssembly,
    effectiveQuantity,
    documents: documentsOf(row, quotation),
    components: cost.components.map((c, index) => toComponent(c, index + 1, quotation, withBreakdown)),
  }
  return withBreakdown ? { ...base, ...breakdownOf(row, cost) } : base
}

function totalsOf(items: QuotationItem[], conditions: CommercialConditions | null): QuotationTotals {
  const subtotal = r2(sum(items.map((i) => i.grossTotalPrice)))
  const finalPrice = r2(sum(items.map((i) => i.totalPrice)))
  const downPayment = conditions?.downPaymentPercentage ?? null
  return {
    subtotal,
    generalDiscountAmount: r2(sum(items.map((i) => i.generalDiscountAmount))),
    itemDiscountsAmount: r2(sum(items.map((i) => i.itemDiscountAmount))),
    discountTotal: r2(subtotal - finalPrice),
    finalPrice,
    downPaymentAmount: downPayment === null ? null : r2((finalPrice * downPayment) / 100),
  }
}

// ── Semilla ────────────────────────────────────────────────────────────

const FPAZ = 3
const DCASTRO = 7

// Las piezas son de `parts.db.ts` (las busca el mock de piezas).

const SUPPLIERS = {
  acerosDelSur: { id: 1, legalName: 'Aceros del Sur S.A.' },
  insumosLitoral: { id: 4, legalName: 'Insumos Técnicos del Litoral S.A.' },
  hierrosFerreyra: { id: 9, legalName: 'Hierros Ferreyra' },
  abrasivosNorte: { id: 11, legalName: 'Abrasivos Norte' },
  cromadosSanVicente: { id: 12, legalName: 'Cromados San Vicente' },
  // HU-17: pintura, repuestos y un proveedor dado de baja del catálogo, para las bases.
  metalurgicaRivadavia: { id: 2, legalName: 'Metalúrgica Rivadavia S.R.L.' },
  rodamientosCordoba: { id: 8, legalName: 'Rodamientos Córdoba S.A.' },
  aluminiosPampa: { id: 5, legalName: 'Aluminios Pampa S.R.L.' },
}

const PROCESS_TYPES = {
  manual: { processTypeId: 1, processTypeName: 'Mecanizado Torno Manual' },
  cnc: { processTypeId: 2, processTypeName: 'Mecanizado Torno CNC' },
  milling: { processTypeId: 3, processTypeName: 'Fresado' },
  grinding: { processTypeId: 5, processTypeName: 'Rectificado' },
}

const process = (
  id: number,
  type: (typeof PROCESS_TYPES)[keyof typeof PROCESS_TYPES],
  description: string,
  hoursPerUnit: number,
  hourlyRate: number,
) => ({ id, ...type, description, hoursPerUnit, hourlyRate })

const material = (
  materialId: number,
  name: string,
  quality: string,
  presentation: string,
  supplier: StoredSupplier,
  quantity: number,
  unitPrice: number,
  unit: 'KG' | 'M' = 'KG',
): NonNullable<ItemRow['material']> => ({ materialId, name, quality, presentation, unit, supplier, quantity, unitPrice })

let itemSeq = 1
const item = (
  part: (typeof PARTS)[keyof typeof PARTS],
  description: string,
  quantity: number,
  deliveryDays: number,
  itemMaterial: ItemRow['material'],
  ownProcesses: ItemRow['ownProcesses'],
  extra: Partial<Pick<ItemRow, 'documentNames' | 'outsourcedProcesses' | 'painting' | 'spareParts' | 'type' | 'components'>> = {},
): ItemRow => {
  const row: ItemRow = {
    id: itemSeq++,
    type: 'SINGLE_PART',
    part: toPart(part),
    description,
    quantity,
    deliveryDays,
    documentNames: [],
    material: itemMaterial,
    ownProcesses,
    outsourcedProcesses: [],
    painting: null,
    spareParts: [],
    lastComponentIds: { ownProcesses: 0, outsourcedProcesses: 0, spareParts: 0 },
    discount: null,
    components: [],
    awarded: null,
    agreedUnitPrice: null,
    workOrder: null,
    ...extra,
  }
  row.lastComponentIds = {
    ownProcesses: row.ownProcesses.length,
    outsourcedProcesses: row.outsourcedProcesses.length,
    spareParts: row.spareParts.length,
  }
  return row
}

/**
 * Un componente de la semilla, en cualquier nivel. Comparte la numeración de
 * los ítems (es un ítem hijo). Sin `type`, es una pieza individual.
 */
const component = (
  part: (typeof PARTS)[keyof typeof PARTS],
  description: string,
  quantityPerAssembly: number,
  componentMaterial: ComponentRow['material'],
  ownProcesses: ComponentRow['ownProcesses'],
  extra: Partial<Pick<ComponentRow, 'documentNames' | 'type' | 'components'>> = {},
): ComponentRow => ({
  id: itemSeq++,
  type: 'SINGLE_PART',
  part: toPart(part),
  description,
  quantityPerAssembly,
  documentNames: [],
  material: componentMaterial,
  ownProcesses,
  outsourcedProcesses: [],
  painting: null,
  spareParts: [],
  lastComponentIds: { ownProcesses: ownProcesses.length, outsourcedProcesses: 0, spareParts: 0 },
  components: [],
  ...extra,
})

const conditions = (
  paymentTerms: string,
  downPaymentPercentage: number | null = null,
  generalDiscount: Discount | null = null,
): CommercialConditions => ({ paymentTerms, generalDiscount, downPaymentPercentage })

let quotationSeq = 1
const quotation = (
  requestId: number,
  sequence: number,
  status: QuotationStatus,
  responsibleUserId: number,
  currency: Currency,
  exchangeRate: number,
  validityDays: number,
  createdOn: string,
  quotedAt: string | null,
  items: ItemRow[],
  commercialConditions: CommercialConditions | null = null,
): QuotationRow => ({
  id: quotationSeq++,
  requestId,
  sequence,
  status,
  responsibleUserId,
  currency,
  exchangeRate,
  validityDays,
  notes: null,
  createdAt: `${createdOn}T13:00:00.000Z`,
  quotedAt,
  expiresAt: quotedAt ? addBusinessDays(quotedAt, validityDays) : null,
  items,
  commercialConditions,
  purchaseOrder: null,
})

// Fechas de las Cotizadas de HU-23, relativas a hoy (los E2E no fijan el reloj).
const TODAY = todayInCordoba()
/** Emitida hace 3 días hábiles: con 10 de validez, vigente. */
const RECENTLY_QUOTED = subtractBusinessDays(TODAY, 3)
const RECENTLY_CREATED = subtractBusinessDays(TODAY, 5)

/** COT-108-1: vence hoy, así que todavía admite la orden de compra (§3.16, "Cuándo se admite"). */
const expiringToday = (row: QuotationRow): QuotationRow => ({ ...row, expiresAt: TODAY })

const MRIOS = 2

export const quotationsDb = {
  quotations: [
    // Borrador de fpaz con un ítem y condición de pago: se puede emitir.
    quotation(121, 1, 'DRAFT', FPAZ, 'ARS', 1385.5, 7, '2026-11-17', null, [
      item(PARTS.p4501, 'Camisa de bomba de extracción', 2, 15,
        material(4, 'Acero inoxidable', 'AISI 304', 'Cilindro hueco', SUPPLIERS.acerosDelSur, 1.2, 85000, 'M'),
        [process(1, PROCESS_TYPES.cnc, 'Torneado interior y exterior', 3, 2547)],
        // El PDF está en procesamiento y el 3D listo: "Plano del ítem" muestra los dos estados (DTC-245).
        { documentNames: ['P-4501 Camisa bomba.pdf', 'P-4501 Camisa bomba.step'] }),
    ], conditions('Cheque a 60 días')),
    quotation(120, 1, 'QUOTED', DCASTRO, 'ARS', 1380, 10, '2026-11-11', '2026-11-12', [
      item(PARTS.p450B, 'Brida ciega 4" galvanizada', 4, 20,
        material(2, 'Acero', '1045', 'Chapa', SUPPLIERS.hierrosFerreyra, 48, 2900),
        [
          process(1, PROCESS_TYPES.cnc, 'Torneado de caras y centrado', 1.5, 2547),
          process(2, PROCESS_TYPES.milling, 'Perforado de agujeros', 0.5, 1890),
        ],
        {
          documentNames: ['P-450 rev B Brida ciega.pdf', 'brida-p450.step'],
          outsourcedProcesses: [
            { id: 1, name: 'Galvanizado', description: 'Galvanizado en caliente', supplier: SUPPLIERS.cromadosSanVicente, totalCost: 60000 },
          ],
        }),
    ], conditions('Cheque a 60 días', 30)),
    // Borrador de fpaz con ítems y sin condición de pago (escenario 22).
    quotation(120, 2, 'DRAFT', FPAZ, 'ARS', 1385.5, 7, '2026-11-18', null, [
      item(PARTS.oxy0002, 'Tapa de inspección', 2, 10,
        material(6, 'Aluminio', '6061', 'Planchuela', SUPPLIERS.insumosLitoral, 6, 9800),
        [process(1, PROCESS_TYPES.milling, 'Fresado de cara y alojamiento', 2, 1890)],
        { documentNames: ['tapa-inspeccion.png'] }),
    ]),
    // HU-19: con fechas relativas a hoy y un ítem por estado de OT (las OT y sus
    // avances están en `work-orders.db.ts`). Los ítems agregados usan la pieza del
    // primero para no cambiar los conteos de piezas de HU-14.1.
    quotation(119, 1, 'AWARDED', FPAZ, 'USD', 1350, 7, subtractBusinessDays(TODAY, 16), subtractBusinessDays(TODAY, 15), [
      item(PARTS.p450A, 'Brida ciega 4"', 6, 20,
        material(2, 'Acero', '1045', 'Chapa', SUPPLIERS.hierrosFerreyra, 70, 2.2),
        [process(1, PROCESS_TYPES.cnc, 'Torneado de caras', 1.5, 1.85)],
        { documentNames: ['P-450 rev A Brida ciega.pdf'] }),
      item(PARTS.p450A, 'Eje de transmisión Ø 40 × 320 mm', 4, 30, null,
        [
          process(1, PROCESS_TYPES.cnc, 'Torneado y roscado', 1.5, 1.85),
          process(2, PROCESS_TYPES.grinding, 'Rectificado de apoyos', 0.5, 1.6),
        ]),
      item(PARTS.p450A, 'Eje cardánico', 2, 5, null, [process(1, PROCESS_TYPES.cnc, 'Torneado', 2, 1.85)]),
      item(PARTS.p450A, 'Polea de transmisión', 3, 25, null, [process(1, PROCESS_TYPES.manual, 'Torneado de garganta', 1, 1.15)]),
      item(PARTS.p450A, 'Engranaje recto', 8, 25, null, [process(1, PROCESS_TYPES.milling, 'Tallado de dientes', 1.5, 1.4)]),
      item(PARTS.p450A, 'Acople flexible', 2, 5, null, [process(1, PROCESS_TYPES.cnc, 'Mecanizado', 1, 1.85)]),
      item(PARTS.p450A, 'Tapa de rodamiento', 10, 5, null, [process(1, PROCESS_TYPES.milling, 'Fresado', 0.5, 1.4)]),
      item(PARTS.p450A, 'Eje de bomba', 1, 5, null, [process(1, PROCESS_TYPES.cnc, 'Torneado', 3, 1.85)]),
      item(PARTS.p450A, 'Brida de acople', 2, 5, null, [process(1, PROCESS_TYPES.cnc, 'Torneado de caras', 1, 1.85)]),
    ], conditions('Cheque a 60 días', null, { percentage: 5, reason: 'Cliente frecuente' })),
    // HU-19: con fechas relativas a hoy, para que su OT no quede demorada.
    quotation(118, 1, 'PARTIALLY_AWARDED', DCASTRO, 'ARS', 1340, 7, subtractBusinessDays(TODAY, 6), subtractBusinessDays(TODAY, 5), [
      item(PARTS.oxy0001, 'Buje de bronce según pieza patrón', 20, 15,
        material(8, 'Bronce', 'SAE 62', 'Barra redonda', SUPPLIERS.abrasivosNorte, 18, 21000),
        [process(1, PROCESS_TYPES.manual, 'Torneado', 0.75, 1557)],
        { documentNames: ['buje-patron.jpg'] }),
      item(PARTS.oxyPl210, 'Eje porta buje', 4, 15,
        material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 12, 2900),
        [
          process(1, PROCESS_TYPES.cnc, 'Torneado CNC', 1, 2547),
          process(2, PROCESS_TYPES.grinding, 'Rectificado', 0.5, 2210),
        ]),
    ], conditions('Cheque a 60 días', 30)),
    quotation(117, 1, 'EXPIRED', FPAZ, 'ARS', 1360, 7, '2026-10-27', '2026-10-28', [
      item(PARTS.p450B, 'Brida ciega 4"', 4, 20,
        material(2, 'Acero', '1045', 'Chapa', SUPPLIERS.hierrosFerreyra, 48, 2750),
        [process(1, PROCESS_TYPES.cnc, 'Torneado de caras y centrado', 1.5, 2547)]),
    ], conditions('Cheque a 60 días')),
    // Borrador de dcastro sin ítems, única cotización de su solicitud (escenarios 16 y 21).
    quotation(116, 1, 'DRAFT', DCASTRO, 'USD', 1385.5, 7, '2026-11-19', null, []),
    // HU-14.3, escenario 1: costos totales 100.000 (cantidad 1) y 50.000 (cantidad 4),
    // de una fábrica con "30 días fecha factura" y sin condiciones registradas.
    quotation(113, 1, 'DRAFT', FPAZ, 'ARS', 1385.5, 7, '2026-11-20', null, [
      // 12 × 5.000 + 1 × (16 h × 2.500) = 100.000
      item(PARTS.edaPl1101, 'Buje de rodillo tensor', 1, 10,
        material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 12, 5000),
        [process(1, PROCESS_TYPES.cnc, 'Torneado y roscado', 16, 2500)]),
      // 10 × 3.000 + 4 × (2 h × 2.500) = 50.000
      item(PARTS.edaPl1102, 'Eje de rodillo tensor', 4, 10,
        material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 10, 3000),
        [process(1, PROCESS_TYPES.cnc, 'Torneado', 2, 2500)]),
    ]),
    // HU-14.3, escenarios 3, 9, 27 y 28: fábrica sin condición de pago; costo total
    // 100.000 en cantidad 3 (33.333,33 c/u). 25 × 2.800 + 3 × (4 h × 2.500) = 100.000
    quotation(112, 1, 'DRAFT', FPAZ, 'ARS', 1385.5, 7, '2026-11-20', null, [
      item(PARTS.mtv0001, 'Separador de chasis', 3, 10,
        material(2, 'Acero', '1045', 'Planchuela', SUPPLIERS.hierrosFerreyra, 25, 2800),
        [process(1, PROCESS_TYPES.cnc, 'Mecanizado', 4, 2500)]),
    ]),
    // HU-23, escenario 1: única cotización de COT-111. Ítem 1: 1 × 87.300,00,
    // plazo 10 días hábiles (12 × 5.000 + 10,5 h × 2.600). Ítem 2: 4 × 12.125,00,
    // plazo 5 días hábiles (10 × 3.000 + 4 × 1,85 h × 2.500). Total 135.800,00.
    quotation(111, 1, 'QUOTED', DCASTRO, 'ARS', 1385.5, 10, RECENTLY_CREATED, RECENTLY_QUOTED, [
      item(PARTS.edaPl1201, 'Buje de transportador', 1, 10,
        material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 12, 5000),
        [process(1, PROCESS_TYPES.cnc, 'Torneado y roscado', 10.5, 2600)]),
      item(PARTS.edaPl1202, 'Eje de transportador', 4, 5,
        material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 10, 3000),
        [process(1, PROCESS_TYPES.cnc, 'Torneado', 1.85, 2500)]),
    ], conditions('30 días fecha factura')),
    // HU-23, escenarios 5 y 19: tres ítems, y otra Cotizada vigente de la misma solicitud.
    quotation(110, 1, 'QUOTED', DCASTRO, 'ARS', 1385.5, 10, RECENTLY_CREATED, RECENTLY_QUOTED, [
      // 10 × 1.000 + 2 × (2 h × 2.500) = 20.000 → 10.000,00 c/u
      item(PARTS.lsi0001, 'Buje de envasadora', 2, 10,
        material(8, 'Bronce', 'SAE 62', 'Barra redonda', SUPPLIERS.abrasivosNorte, 10, 1000),
        [process(1, PROCESS_TYPES.manual, 'Torneado', 2, 2500)]),
      // 5 × 2.000 + 1 × (4 h × 2.500) = 20.000
      item(PARTS.lsi0002, 'Eje de envasadora', 1, 15,
        material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 5, 2000),
        [process(1, PROCESS_TYPES.cnc, 'Torneado CNC', 4, 2500)]),
      // 3 × 1.000 + 3 × (1 h × 3.000) = 12.000 → 4.000,00 c/u
      item(PARTS.lsi0003, 'Tapa de envasadora', 3, 5,
        material(6, 'Aluminio', '6061', 'Planchuela', SUPPLIERS.insumosLitoral, 3, 1000),
        [process(1, PROCESS_TYPES.milling, 'Fresado', 1, 3000)]),
    ], conditions('30 días fecha factura')),
    quotation(110, 2, 'QUOTED', DCASTRO, 'ARS', 1385.5, 10, RECENTLY_CREATED, RECENTLY_QUOTED, [
      item(PARTS.lsi0003, 'Tapa de envasadora con junta', 5, 5,
        material(6, 'Aluminio', '6061', 'Planchuela', SUPPLIERS.insumosLitoral, 5, 1000),
        [process(1, PROCESS_TYPES.milling, 'Fresado', 1, 3000)]),
    ], conditions('30 días fecha factura')),
    // HU-23, escenario 6: un conjunto con dos componentes. Propio 2 × 1.000 + 2 h × 2.000;
    // Eje 2 por conjunto (4 × 1.000 + 2 × 1 h × 2.000); Carcasa 1 por conjunto
    // (10 × 500 + 1,5 h × 2.000). Total 6.000 + 8.000 + 8.000 = 22.000.
    quotation(109, 1, 'QUOTED', FPAZ, 'ARS', 1385.5, 10, RECENTLY_CREATED, RECENTLY_QUOTED, [
      item(PARTS.agp0001, 'Reductor de cinta completo', 1, 20,
        material(2, 'Acero', '1045', 'Planchuela', SUPPLIERS.hierrosFerreyra, 2, 1000),
        [process(1, PROCESS_TYPES.manual, 'Ensamblaje', 2, 2000)],
        {
          type: 'ASSEMBLY',
          components: [
            component(PARTS.agp0002, 'Eje', 2,
              material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 4, 1000),
              [process(1, PROCESS_TYPES.cnc, 'Torneado', 1, 2000)]),
            component(PARTS.agp0003, 'Carcasa', 1,
              material(2, 'Acero', '1045', 'Chapa', SUPPLIERS.hierrosFerreyra, 10, 500),
              [process(1, PROCESS_TYPES.milling, 'Fresado de asientos', 1.5, 2000)]),
          ],
        }),
    ], conditions('Transferencia a 45 días')),
    // HU-23: vence hoy. 12 × 1.000 + 6 × (1 h × 2.000) = 24.000 → 4.000,00 c/u
    expiringToday(
      quotation(108, 1, 'QUOTED', FPAZ, 'ARS', 1385.5, 7, subtractBusinessDays(TODAY, 9), subtractBusinessDays(TODAY, 7), [
        item(PARTS.mtv0001, 'Platina de anclaje', 6, 10,
          material(2, 'Acero', '1045', 'Planchuela', SUPPLIERS.hierrosFerreyra, 12, 1000),
          [process(1, PROCESS_TYPES.cnc, 'Mecanizado', 1, 2000)]),
      ], conditions('Contado')),
    ),
    // HU-14.2 (CU-14.2): borrador de fpaz con dos conjuntos, para editarlos y eliminarlos.
    // Ítem 1, el reductor del escenario 5: 3 × 2.000 + Eje 18.000 + Carcasa 15.000 = 39.000
    // (13.000,00 c/u). Ítem 2, una transmisión de 2 con la Caja (conjunto, 1 por conjunto)
    // que lleva la Tapa (4 por conjunto) y el Piñón (2 por conjunto):
    //   Tapa: 8 × 500 + 8 × (0,25 h × 2.000) = 8.000; Caja: 2 × (0,5 h × 2.000) + 8.000 = 10.000;
    //   Piñón: 6 × 1.000 + 4 × (1 h × 2.000) = 14.000; transmisión: 2 × (1 h × 2.000) + 24.000 = 28.000.
    quotation(107, 1, 'DRAFT', FPAZ, 'ARS', 1385.5, 7, '2026-11-20', null, [
      item(PARTS.red100, 'Reductor de velocidad', 3, 20, null,
        [process(1, PROCESS_TYPES.manual, 'Armado del reductor', 1, 2000)],
        {
          type: 'ASSEMBLY',
          documentNames: ['RED-100 rev A Reductor.pdf'],
          components: [
            component(PARTS.p210, 'Eje', 2,
              material(2, 'Acero', '1045', 'Barra redonda Ø 1"', SUPPLIERS.hierrosFerreyra, 12, 1000),
              [process(1, PROCESS_TYPES.cnc, 'Torneado', 0.5, 2000)],
              { documentNames: ['RED-100 rev A Reductor.pdf', 'P-210 Eje.pdf'] }),
            component(PARTS.p211, 'Carcasa', 1,
              material(2, 'Acero', '1045', 'Pieza fundida', SUPPLIERS.hierrosFerreyra, 30, 300),
              [process(1, PROCESS_TYPES.milling, 'Fresado de asientos', 1, 2000)]),
          ],
        }),
      item(PARTS.tra300, 'Transmisión de tolva', 2, 25, null,
        [process(1, PROCESS_TYPES.manual, 'Armado de la transmisión', 1, 2000)],
        {
          type: 'ASSEMBLY',
          components: [
            component(PARTS.caj310, 'Caja de engranajes', 1, null,
              [process(1, PROCESS_TYPES.manual, 'Armado de la caja', 0.5, 2000)],
              {
                type: 'ASSEMBLY',
                components: [
                  component(PARTS.tap311, 'Tapa de la caja', 4,
                    material(6, 'Aluminio', '6061', 'Planchuela', SUPPLIERS.insumosLitoral, 8, 500),
                    [process(1, PROCESS_TYPES.milling, 'Fresado', 0.25, 2000)]),
                ],
              }),
            component(PARTS.pin312, 'Piñón', 2,
              material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 6, 1000),
              [process(1, PROCESS_TYPES.cnc, 'Tallado', 1, 2000)]),
          ],
        }),
    ]),
    // HU-62, escenario 5: una Cotizada vigente junto a la adjudicada parcial deja a
    // COT-118 En cotización, y las dos impiden desestimarla. Va al final para no
    // correr los identificadores de cotizaciones e ítems que usan los tests. Usa
    // OXY-PL-210 y no OXY-0001, cuyas cotizaciones emitidas cuenta HU-14.1 (esc. 30).
    quotation(118, 2, 'QUOTED', DCASTRO, 'ARS', 1385.5, 10, RECENTLY_CREATED, RECENTLY_QUOTED, [
      item(PARTS.oxyPl210, 'Eje porta buje', 2, 15,
        material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 6, 2900),
        [process(1, PROCESS_TYPES.cnc, 'Torneado CNC', 1, 2547)]),
    ], conditions('Cheque a 60 días')),
    // HU-17 (CU-17): cotizaciones vencidas de P-710 en OxyCAM, para usarlas como base. Van
    // al final para no mover los números de las anteriores (las OT de HU-19 usan los de los
    // ítems) y en la solicitud 117, que sigue En cotización con todas sus ofertas vencidas.
    //
    // COT-117-2, escenarios 1, 4 y 5: 5 ejes con todas las partidas y el proceso a 20.000 la
    // hora (el catálogo propone 2.547). Lote: 8 × 1.000 + 4.000 + 2 l × 1.500 = 15.000.
    // Unidad: 0,4 h × 20.000 + 0,05 h × 20.000 + 2 × 500 = 10.000.
    quotation(117, 2, 'EXPIRED', FPAZ, 'ARS', 1360, 7, '2026-11-02', '2026-11-03', [
      item(PARTS.p710A, 'Eje de bomba P-710', 5, 15,
        material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 8, 1000),
        [process(1, PROCESS_TYPES.cnc, 'Torneado y roscado', 0.4, 20000)],
        {
          outsourcedProcesses: [
            { id: 1, name: 'Cromado duro', description: 'Cromado de la zona de apoyo', supplier: SUPPLIERS.cromadosSanVicente, totalCost: 4000 },
          ],
          painting: {
            paintType: 'Epoxi gris',
            supplier: SUPPLIERS.metalurgicaRivadavia,
            liters: 2,
            pricePerLiter: 1500,
            hoursPerUnit: 0.05,
            hourlyRate: 20000,
          },
          spareParts: [
            { id: 1, description: 'Chaveta 8 × 7', supplier: SUPPLIERS.rodamientosCordoba, quantityPerUnit: 2, unitPrice: 500 },
          ],
        }),
    ], conditions('Cheque a 60 días')),
    // COT-117-3, escenario 13: en dólares, con el dólar a 1.350.
    quotation(117, 3, 'EXPIRED', FPAZ, 'USD', 1350, 7, '2026-11-04', '2026-11-05', [
      item(PARTS.p710A, 'Eje de bomba P-710', 2, 10,
        material(2, 'Acero', '1045', 'Barra redonda', SUPPLIERS.hierrosFerreyra, 8, 0.75),
        [process(1, PROCESS_TYPES.cnc, 'Torneado y roscado', 0.4, 1.85)]),
    ], conditions('Cheque a 60 días')),
    // COT-117-4, escenario 12: un material que ya no está en el catálogo (el 99) y un
    // tercerizado de Aluminios Pampa, dado de baja.
    quotation(117, 4, 'EXPIRED', FPAZ, 'ARS', 1360, 7, '2026-11-05', '2026-11-06', [
      item(PARTS.p710A, 'Eje de bomba P-710 de latón', 3, 10,
        material(99, 'Latón', 'CuZn37', 'Barra hexagonal', SUPPLIERS.hierrosFerreyra, 5, 4200),
        [process(1, PROCESS_TYPES.cnc, 'Torneado', 0.5, 2547)],
        {
          outsourcedProcesses: [
            { id: 1, name: 'Anodizado', description: 'Anodizado natural', supplier: SUPPLIERS.aluminiosPampa, totalCost: 6000 },
          ],
        }),
    ], conditions('Cheque a 60 días')),
    // COT-117-5, escenarios 2 y 3: un conjunto de la variante "Con chavetero" de P-710 rev. B,
    // de 2 unidades, con el Soporte (1 por conjunto), que lleva el Buje (2 por soporte).
    quotation(117, 5, 'EXPIRED', FPAZ, 'ARS', 1360, 7, '2026-11-06', '2026-11-09', [
      item(PARTS.p710BKeyed, 'Eje de bomba con soporte', 2, 20, null,
        [process(1, PROCESS_TYPES.manual, 'Armado del conjunto', 1, 1557)],
        {
          type: 'ASSEMBLY',
          components: [
            component(PARTS.p711, 'Soporte de eje', 1,
              material(2, 'Acero', '1045', 'Planchuela', SUPPLIERS.hierrosFerreyra, 4, 1000),
              [process(1, PROCESS_TYPES.milling, 'Fresado de asiento', 0.5, 1890)],
              {
                type: 'ASSEMBLY',
                components: [
                  component(PARTS.p712, 'Buje de soporte', 2,
                    material(8, 'Bronce', 'SAE 62', 'Barra redonda', SUPPLIERS.abrasivosNorte, 2, 21000),
                    [process(1, PROCESS_TYPES.manual, 'Torneado', 0.25, 1557)]),
                ],
              }),
          ],
        }),
    ], conditions('Cheque a 60 días')),
  ] as QuotationRow[],
  nextId: quotationSeq,
  nextItemId: itemSeq,
  /** Número de la próxima orden de trabajo (`OT-0001`, D-113): correlativo global. */
  nextWorkOrderNumber: 1,
}

// ── Orden de compra (§3.16) ────────────────────────────────────────────

/** Lo que registra una orden de compra: el cuerpo de la API ya validado, el documento y quién. */
export interface PurchaseOrderRegistration {
  type: PurchaseOrderType
  number: string | null
  date: string
  document: PurchaseOrderDocument | null
  notes: string | null
  items: { itemId: number; agreedUnitPrice: number }[]
  userId: number
  registeredAt: string
}

/** El precio unitario cotizado del ítem, descuentos incluidos: el que precarga el precio pactado. */
export function quotedUnitPrice(row: QuotationRow, it: ItemRow): number {
  return priceItem(it, row.commercialConditions?.generalDiscount ?? null).unitPrice
}

/** El ítem o alguno de sus componentes, en cualquier nivel, tiene material cotizado (RN37). */
function hasQuotedMaterial(node: NodeRow): boolean {
  return (node.material?.quantity ?? 0) > 0 || node.components.some(hasQuotedMaterial)
}

/**
 * Registra la orden de compra: adjudica cada ítem de primer nivel (o lo deja
 * sin adjudicar), crea una orden de trabajo por ítem adjudicado y pasa la
 * cotización a `AWARDED` o `PARTIALLY_AWARDED`. El estado de la solicitud se
 * calcula solo (RN45).
 */
export function registerPurchaseOrder(row: QuotationRow, registration: PurchaseOrderRegistration): void {
  const prices = new Map(registration.items.map((i) => [i.itemId, i.agreedUnitPrice]))
  for (const it of row.items) {
    const agreed = prices.get(it.id)
    if (agreed === undefined) {
      it.awarded = false
      it.agreedUnitPrice = null
      it.workOrder = null
      continue
    }
    const number = quotationsDb.nextWorkOrderNumber++
    it.awarded = true
    it.agreedUnitPrice = agreed
    it.workOrder = {
      id: number,
      code: `OT-${String(number).padStart(4, '0')}`,
      status: hasQuotedMaterial(it) ? 'PENDING_MATERIAL_PURCHASE' : 'PENDING_CONSTRUCTION',
      delayed: false,
      // Fecha de la orden + plazo del ítem en días hábiles (RN38).
      agreedDeliveryDate: addBusinessDays(registration.date, it.deliveryDays),
    }
  }
  row.status = row.items.every((it) => it.awarded) ? 'AWARDED' : 'PARTIALLY_AWARDED'
  const awardedItems = row.items.filter((it) => it.awarded)
  row.purchaseOrder = {
    type: registration.type,
    number: registration.number,
    reference: registration.type === 'FORMAL' ? (registration.number ?? '') : `OCI-${quotationCode(row)}`,
    date: registration.date,
    document: registration.document,
    notes: registration.notes,
    totalAmount: r2(sum(awardedItems.map((it) => r2((it.agreedUnitPrice ?? 0) * it.quantity)))),
    registeredAt: registration.registeredAt,
    registeredBy: personName(registration.userId),
  }
}

// Las adjudicadas de la semilla del prototipo, con su orden de compra
// informal: COT-119-1 con todos sus ítems y COT-118-1 solo con el primero.
// Las fechas son relativas a hoy (HU-19): la entrega pactada sale de ellas.
for (const [id, date, onlyFirst] of [
  [4, subtractBusinessDays(TODAY, 10), false],
  [5, subtractBusinessDays(TODAY, 2), true],
] as const) {
  const row = findQuotationRow(id)!
  const items = (onlyFirst ? row.items.slice(0, 1) : row.items).map((it) => ({
    itemId: it.id,
    agreedUnitPrice: quotedUnitPrice(row, it),
  }))
  registerPurchaseOrder(row, {
    type: 'INFORMAL',
    number: null,
    date,
    document: null,
    notes: null,
    items,
    userId: MRIOS,
    registeredAt: `${date}T15:00:00.000Z`,
  })
}

// Los archivos de los ítems de la semilla son de la pieza de su ítem (§3.15,
// "Archivo y pieza"): por ejemplo, "P-450 rev B Brida ciega.pdf" de COT-120 es
// de P-450 rev. B y no se puede vincular a otra pieza (HU-14.1, escenario 59).
for (const row of quotationsDb.quotations) {
  for (const it of row.items) linkDocuments(row, it)
}

// ── Consultas ──────────────────────────────────────────────────────────

export function findQuotationRow(id: number): QuotationRow | undefined {
  return quotationsDb.quotations.find((q) => q.id === id)
}

/** El ítem o el componente y todos los que cuelgan de él, en cualquier nivel. */
export function nodesOf(node: NodeRow): NodeRow[] {
  return [node, ...node.components.flatMap(nodesOf)]
}

/** Todos los ítems y componentes de una cotización. */
const nodesOfQuotation = (q: QuotationRow) => q.items.flatMap(nodesOf)

/**
 * Los archivos del ítem y de cada componente pasan a ser de su pieza (los que
 * ya eran de una pieza no cambian). Un componente puede vincular los mismos
 * archivos que su conjunto (RN47): esos quedan de la pieza del conjunto.
 */
export function linkDocuments(row: QuotationRow, it: ItemRow): void {
  for (const node of nodesOf(it)) {
    for (const name of node.documentNames) {
      const doc = findRequestDocument(row.requestId, name)
      if (doc && !partsDb.fileParts.has(doc.id)) partsDb.fileParts.set(doc.id, node.part.id)
    }
  }
}

/** Cotizaciones emitidas (cualquier estado distinto de `DRAFT`) con algún ítem o componente de la pieza (§3.13). */
export function issuedQuotationCount(partId: number): number {
  return quotationsDb.quotations.filter((q) => q.status !== 'DRAFT' && nodesOfQuotation(q).some((n) => n.part.id === partId))
    .length
}

/** Una aparición de la pieza en una cotización emitida (historial de la pieza, CU-16). */
export interface PartAppearance {
  quotation: QuotationRow
  /** El ítem de primer nivel que la contiene (o que es la pieza). */
  item: ItemRow
  /** Posición de ese ítem en la cotización. */
  position: number
  isComponent: boolean
  /** La del ítem o, en un componente, la efectiva (por conjunto × la de cada nivel). */
  quantity: number
}

/**
 * Las apariciones de la pieza en cotizaciones emitidas, en ítems de primer nivel
 * y en componentes de cualquier nivel (§3.13). Una fila por aparición.
 */
export function issuedAppearancesOf(partId: number): PartAppearance[] {
  const found: PartAppearance[] = []
  for (const quotation of quotationsDb.quotations) {
    if (quotation.status === 'DRAFT') continue
    quotation.items.forEach((item, index) => {
      const visit = (node: NodeRow, quantity: number, isComponent: boolean) => {
        if (node.part.id === partId) found.push({ quotation, item, position: index + 1, isComponent, quantity })
        for (const component of node.components) visit(component, component.quantityPerAssembly * quantity, true)
      }
      visit(item, item.quantity, false)
    })
  }
  return found
}

/** Cuántos otros ítems o componentes, de cualquier cotización y en cualquier estado, tienen la misma pieza (D-97). */
function otherItemCount(node: NodeRow): number {
  return quotationsDb.quotations.reduce(
    (count, q) => count + nodesOfQuotation(q).filter((n) => n !== node && n.part.id === node.part.id).length,
    0,
  )
}

/** La pieza figura en algún ítem o componente, de cualquier cotización (RN47). */
export function partInUse(partId: number): boolean {
  return quotationsDb.quotations.some((q) => nodesOfQuotation(q).some((n) => n.part.id === partId))
}

function quotationsOf(requestId: number): QuotationRow[] {
  return quotationsDb.quotations.filter((q) => q.requestId === requestId).sort((a, b) => a.sequence - b.sequence)
}

const FINAL: QuotationStatus[] = ['EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED']

/** Estado de la solicitud, calculado con sus cotizaciones (RN45). */
export function requestStatus(requestId: number): QuotationRequestStatus {
  if (findRequestRow(requestId)?.dismissal) return 'DISMISSED'
  const quotations = quotationsOf(requestId)
  if (quotations.length === 0) return 'PENDING'
  const allFinal = quotations.every((q) => FINAL.includes(q.status))
  const awarded = quotations.some((q) => q.status === 'AWARDED' || q.status === 'PARTIALLY_AWARDED')
  return allFinal && awarded ? 'CONCLUDED' : 'IN_QUOTATION'
}

export function quotationCode(row: Pick<QuotationRow, 'requestId' | 'sequence'>): string {
  return `COT-${row.requestId}-${row.sequence}`
}

/** El recurso cotización. Sin `withBreakdown` (usuario sin `EC`), los ítems no traen el desglose. */
export function toQuotation(row: QuotationRow, withBreakdown: boolean): Quotation {
  const request = findRequestRow(row.requestId)!
  const items = row.items.map((it, index) => toItem(it, index + 1, row, withBreakdown))
  const isDraft = row.status === 'DRAFT'
  return {
    id: row.id,
    code: quotationCode(row),
    sequence: row.sequence,
    status: row.status,
    request: {
      id: request.id,
      code: `COT-${request.id}`,
      status: requestStatus(request.id),
      requestDate: request.requestDate,
      customerReference: request.customerReference,
      description: request.description,
      manager: {
        factoryId: request.manager.factoryId,
        id: request.manager.id,
        firstName: request.manager.firstName,
        lastName: request.manager.lastName ?? '',
      },
      factory: {
        id: request.factory.id,
        legalName: request.factory.legalName,
        code: request.factory.code,
        paymentTerms: request.factory.paymentTerms,
      },
      assignee: personName(request.assigneeUserId),
    },
    responsible: personName(row.responsibleUserId),
    currency: row.currency,
    exchangeRate: row.exchangeRate,
    validityDays: row.validityDays,
    notes: row.notes,
    createdAt: row.createdAt,
    quotedAt: row.quotedAt,
    expiresAt: row.expiresAt,
    projectedExpiresAt: isDraft ? addBusinessDays(todayInCordoba(), row.validityDays) : null,
    items,
    commercialConditions: row.commercialConditions,
    totals: totalsOf(items, row.commercialConditions),
    purchaseOrder: row.purchaseOrder && {
      ...row.purchaseOrder,
      document: row.purchaseOrder.document && presentFile(row.purchaseOrder.document),
    },
    history: quotationHistory(row),
  }
}

/**
 * El historial de la cotización (§4, "Historial de estados"): no se guarda, se
 * reconstruye con sus datos. Creación, emisión, vencimiento (actor `SYSTEM`) y
 * adjudicación, del más antiguo al más reciente. El historial de la solicitud
 * usa el mismo.
 */
export function quotationHistory(row: QuotationRow): QuotationHistoryEntry[] {
  const change = (
    at: string,
    from: QuotationStatus | null,
    to: QuotationStatus,
    user: QuotationHistoryEntry['user'],
  ): QuotationHistoryEntry => ({ at, from, to, actor: user ? 'USER' : 'SYSTEM', user, reason: null })
  const responsible = personName(row.responsibleUserId)

  const entries = [change(row.createdAt, null, 'DRAFT', responsible)]
  if (row.quotedAt) entries.push(change(atCordoba(row.quotedAt, '12:20'), 'DRAFT', 'QUOTED', responsible))
  if (row.status === 'EXPIRED' && row.expiresAt) {
    entries.push(change(atCordoba(addDays(row.expiresAt, 1), '00:05'), 'QUOTED', 'EXPIRED', null))
  }
  if (row.purchaseOrder) {
    entries.push(change(row.purchaseOrder.registeredAt, 'QUOTED', row.status, row.purchaseOrder.registeredBy))
  }
  return entries
}

/** Una fila de `GET /quotations` (CU-15). Sin ítems, `finalPrice` es `null`. */
export function toListItem(row: QuotationRow): QuotationListItem {
  const quotation = toQuotation(row, false)
  const { request } = quotation
  return {
    id: row.id,
    code: quotation.code,
    status: row.status,
    request: {
      id: request.id,
      code: request.code,
      requestDate: request.requestDate,
      description: request.description,
    },
    manager: request.manager,
    factory: { id: request.factory.id, legalName: request.factory.legalName, code: request.factory.code },
    responsible: quotation.responsible,
    currency: row.currency,
    itemCount: row.items.length,
    finalPrice: row.items.length ? quotation.totals.finalPrice : null,
    expiresAt: row.expiresAt,
  }
}

/** Los usuarios que crearon alguna cotización, aunque hoy estén de baja, por nombre y apellido (`GET /quotation-responsibles`). */
export function quotationResponsibles(): QuotationResponsible[] {
  const ids = [...new Set(quotationsDb.quotations.map((q) => q.responsibleUserId))]
  return ids
    .map((id) => personName(id))
    .sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, 'es'))
}

/** Las cotizaciones de una solicitud, como las resume `GET /quotation-requests/{id}`. */
export function requestQuotationSummaries(requestId: number): RequestQuotationSummary[] {
  return quotationsOf(requestId).map((row) => {
    const quotation = toQuotation(row, false)
    return {
      id: row.id,
      code: quotation.code,
      status: row.status,
      responsible: quotation.responsible,
      itemCount: row.items.length,
      currency: row.currency,
      finalPrice: row.items.length ? quotation.totals.finalPrice : null,
      expiresAt: row.expiresAt,
    }
  })
}
