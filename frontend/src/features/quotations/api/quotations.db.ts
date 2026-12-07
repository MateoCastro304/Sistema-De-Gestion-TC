import { findRequestDocument, findRequestRow, personName } from '@/features/requests/api/requests.db'
import type { QuotationRequestStatus, RequestQuotationSummary } from '@/features/requests/types/request'
import type {
  CommercialConditions,
  Currency,
  Discount,
  ItemMaterial,
  OutsourcedProcess,
  OwnProcess,
  Part,
  Quotation,
  QuotationItem,
  QuotationStatus,
  QuotationTotals,
} from '../types/quotation'

/**
 * Tabla de cotizaciones del mock (semilla del prototipo, `semilla().cot`).
 * Guarda lo que se carga; los costos, los precios y los totales se calculan
 * al responder, con las fórmulas del contrato (§3.13, "Cálculo de costos y
 * precios", D-71). Se resetea al recargar la página.
 *
 * Cambios respecto de la semilla del prototipo: COT-121-1 trae la condición
 * de pago de su fábrica, para poder emitir un borrador (HU-14), y COT-113-1 y
 * COT-112-1 son borradores para cargar las condiciones comerciales (HU-14.3).
 */

export interface ItemRow {
  id: number
  part: Part
  description: string
  quantity: number
  deliveryDays: number
  /** Archivos de la solicitud vinculados al ítem, por nombre. */
  documentNames: string[]
  material: Omit<ItemMaterial, 'cost'>
  ownProcesses: Omit<OwnProcess, 'costPerUnit'>[]
  outsourcedProcesses: OutsourcedProcess[]
  discount: Discount | null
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

// ── Cálculo (D-71) ─────────────────────────────────────────────────────

/** Dos decimales, mitad hacia arriba. */
const r2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

function priceItem(row: ItemRow, generalDiscount: Discount | null) {
  const materialCost = r2(row.material.quantity * row.material.unitPrice)
  const ownProcesses = row.ownProcesses.map((p) => ({ ...p, costPerUnit: r2(p.hoursPerUnit * p.hourlyRate) }))
  const batchCost = r2(materialCost + sum(row.outsourcedProcesses.map((p) => p.totalCost)))
  const unitCost = r2(sum(ownProcesses.map((p) => p.costPerUnit)))
  const totalCost = r2(batchCost + row.quantity * unitCost)

  const withGeneral = generalDiscount ? r2(totalCost * (1 - generalDiscount.percentage / 100)) : totalCost
  const withItem = row.discount ? r2(withGeneral * (1 - row.discount.percentage / 100)) : withGeneral
  const unitPrice = r2(withItem / row.quantity)
  const grossUnitPrice = r2(totalCost / row.quantity)

  return {
    material: { ...row.material, cost: materialCost },
    ownProcesses,
    costs: { batchCost, unitCost, totalCost },
    generalDiscountAmount: r2(totalCost - withGeneral),
    itemDiscountAmount: r2(withGeneral - withItem),
    grossUnitPrice,
    grossTotalPrice: r2(grossUnitPrice * row.quantity),
    unitPrice,
    totalPrice: r2(unitPrice * row.quantity),
  }
}

function toItem(row: ItemRow, position: number, quotation: QuotationRow, withBreakdown: boolean): QuotationItem {
  const priced = priceItem(row, quotation.commercialConditions?.generalDiscount ?? null)
  const documents = row.documentNames
    .map((name) => findRequestDocument(quotation.requestId, name))
    .filter((doc) => doc !== undefined)
    .map((doc) => ({ ...doc, partId: row.part.id }))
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
    type: 'SINGLE_PART' as const,
    part: row.part,
    description: row.description,
    quantity: row.quantity,
    deliveryDays: row.deliveryDays,
    documents,
  }
  // Para el Encargado de Recepción el desglose no viaja (D-65).
  if (!withBreakdown) return { ...base, ...prices }
  return {
    ...base,
    material: priced.material,
    ownProcesses: priced.ownProcesses,
    outsourcedProcesses: row.outsourcedProcesses,
    painting: null,
    spareParts: [],
    costs: priced.costs,
    ...prices,
  }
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

const PARTS = {
  p450A: { id: 1, drawingNumber: 'P-450', revision: 'A', variant: null, internalCode: null, name: 'Brida ciega 4"' },
  p450B: { id: 2, drawingNumber: 'P-450', revision: 'B', variant: null, internalCode: null, name: 'Brida ciega 4"' },
  p4501: { id: 3, drawingNumber: 'P-4501', revision: null, variant: null, internalCode: null, name: 'Camisa de bomba de extracción' },
  oxy0001: { id: 4, drawingNumber: null, revision: null, variant: null, internalCode: 'OXY-0001', name: 'Buje de bronce' },
  oxy0002: { id: 5, drawingNumber: null, revision: null, variant: null, internalCode: 'OXY-0002', name: 'Tapa de inspección' },
  oxyPl210: { id: 6, drawingNumber: 'OXY-PL-210', revision: 'C', variant: null, internalCode: null, name: 'Eje porta buje' },
  // De EDASA y de Metalúrgica Tecnovial, para los borradores de HU-14.3.
  edaPl1101: { id: 7, drawingNumber: 'EDA-PL-1101', revision: null, variant: null, internalCode: null, name: 'Buje de rodillo tensor' },
  edaPl1102: { id: 8, drawingNumber: 'EDA-PL-1102', revision: null, variant: null, internalCode: null, name: 'Eje de rodillo tensor' },
  mtv0001: { id: 9, drawingNumber: null, revision: null, variant: null, internalCode: 'MTV-0001', name: 'Separador de chasis' },
} satisfies Record<string, Part>

const SUPPLIERS = {
  acerosDelSur: { id: 1, legalName: 'Aceros del Sur S.A.' },
  insumosLitoral: { id: 4, legalName: 'Insumos Técnicos del Litoral S.A.' },
  hierrosFerreyra: { id: 9, legalName: 'Hierros Ferreyra' },
  abrasivosNorte: { id: 11, legalName: 'Abrasivos Norte' },
  cromadosSanVicente: { id: 12, legalName: 'Cromados San Vicente' },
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
  supplier: { id: number; legalName: string },
  quantity: number,
  unitPrice: number,
  unit: 'KG' | 'M' = 'KG',
): ItemRow['material'] => ({ materialId, name, quality, presentation, unit, supplier, quantity, unitPrice })

let itemSeq = 1
const item = (
  part: Part,
  description: string,
  quantity: number,
  deliveryDays: number,
  itemMaterial: ItemRow['material'],
  ownProcesses: ItemRow['ownProcesses'],
  extra: Partial<Pick<ItemRow, 'documentNames' | 'outsourcedProcesses'>> = {},
): ItemRow => ({
  id: itemSeq++,
  part,
  description,
  quantity,
  deliveryDays,
  documentNames: [],
  material: itemMaterial,
  ownProcesses,
  outsourcedProcesses: [],
  discount: null,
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
})

export const quotationsDb = {
  quotations: [
    // Borrador de fpaz con un ítem y condición de pago: se puede emitir.
    quotation(121, 1, 'DRAFT', FPAZ, 'ARS', 1385.5, 7, '2026-11-17', null, [
      item(PARTS.p4501, 'Camisa de bomba de extracción', 2, 15,
        material(4, 'Acero inoxidable', 'AISI 304', 'Cilindro hueco', SUPPLIERS.acerosDelSur, 1.2, 85000, 'M'),
        [process(1, PROCESS_TYPES.cnc, 'Torneado interior y exterior', 3, 2547)],
        { documentNames: ['P-4501 Camisa bomba.pdf'] }),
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
    quotation(119, 1, 'AWARDED', FPAZ, 'USD', 1350, 7, '2026-10-20', '2026-10-21', [
      item(PARTS.p450A, 'Brida ciega 4"', 6, 20,
        material(2, 'Acero', '1045', 'Chapa', SUPPLIERS.hierrosFerreyra, 70, 2.2),
        [process(1, PROCESS_TYPES.cnc, 'Torneado de caras', 1.5, 1.85)]),
    ], conditions('Cheque a 60 días', null, { percentage: 5, reason: 'Cliente frecuente' })),
    quotation(118, 1, 'PARTIALLY_AWARDED', DCASTRO, 'ARS', 1340, 7, '2026-10-15', '2026-10-16', [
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
  ] as QuotationRow[],
  nextId: quotationSeq,
}

// ── Consultas ──────────────────────────────────────────────────────────

export function findQuotationRow(id: number): QuotationRow | undefined {
  return quotationsDb.quotations.find((q) => q.id === id)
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
        lastName: request.manager.lastName,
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
  }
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
