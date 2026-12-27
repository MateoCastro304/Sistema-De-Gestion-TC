import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { apiError, validationError, type FieldError } from '@/shared/mocks/errors'
import { paginate, readPageOrError, readPathId } from '@/shared/mocks/paging'
import { authorize, type Caller } from '@/shared/mocks/session'
import { comparable, containsText } from '@/shared/mocks/text'
import { findMaterial } from '@/features/catalogs/materials/api/materials.db'
import { findProcessTypeRow } from '@/features/catalogs/process-types/api/process-types.db'
import { findSupplierRow } from '@/features/catalogs/suppliers/api/suppliers.db'
import {
  findPartRow,
  nextInternalCode,
  partsDb,
  samePlanText,
  toPart,
  type PartRow,
} from '@/features/parts/api/parts.db'
import { filesDb, reportSamplePdf, signedUrl } from '@/features/files/api/files.db'
import { findRequestRow } from '@/features/requests/api/requests.db'
import { runDailyControl } from '@/features/work-orders/api/work-orders.db'
import type {
  CommercialConditionsInput,
  Discount,
  ItemType,
  Part,
  PurchaseOrderCreate,
  PurchaseOrderDocument,
  PurchaseOrderDocumentInput,
  PurchaseOrderUploadTicket,
  QuotationCreate,
  QuotationStatus,
  QuotationUpdate,
} from '../types/quotation'
import {
  addBusinessDays,
  findQuotationRow,
  hasZeroCost,
  linkDocuments,
  nodesOf,
  partInUse,
  quotationCode,
  quotationsDb,
  quotationResponsibles,
  quotedUnitPrice,
  registerPurchaseOrder,
  requestStatus,
  todayInCordoba,
  toListItem,
  toQuotation,
  type ComponentRow,
  type ItemRow,
  type NodeRow,
  type QuotationRow,
} from './quotations.db'

/**
 * MSW handlers de cotizaciones (CU-14 Registrar), según el
 * contrato vigente (§3.12): crear, ver, modificar los datos generales, eliminar un
 * borrador y emitirlo. Las condiciones comerciales (CU-14.3, §3.14) y el alta,
 * la modificación y la baja de ítems (CU-14.1, §3.13), también de conjuntos y
 * reparaciones con sus componentes (CU-14.2). La orden de compra
 * (CU-23, §3.16): pedido de subida del documento, su `PUT` al almacenamiento,
 * la confirmación y el registro, solo para el `ERP`. La consulta (CU-15,
 * §3.12): el listado con sus siete filtros y los responsables para el filtro.
 *
 * Lectura: `ERP` o `EC`. Escritura: `EC`, sobre cualquier borrador, sea o no
 * su responsable (D-73).
 */

const READ_ROLES = MODULE_ROLES.quotations
const WRITE_ROLES = MODULE_ROLES.quoting

/** El desglose de costos de los ítems solo viaja para el `EC` (D-65). */
const seesBreakdown = (caller: Caller) => WRITE_ROLES.some((role) => caller.roles.includes(role))

// Mensajes del contrato (§3.12, `POST /quotations`). Los marcados "(mock)" no
// están en el contrato (decisión 3 del desarrollador, HU-14).
const MESSAGES = {
  currencyMissing: 'Elegí la moneda de la cotización',
  currencyInvalid: 'La moneda tiene que ser ARS o USD', // (mock)
  currencyLocked: 'La moneda no se puede modificar',
  // Consulta (CU-15): el contrato solo define el del rango de fechas; el resto es del mock, con el campo y un mensaje en español.
  invertedRange: 'El rango de fechas es inválido: la fecha «desde» es posterior a la fecha «hasta».',
  positiveInteger: 'Debe ser un número entero mayor o igual a 1.', // (mock)
  managerWithoutFactory: 'Para filtrar por encargado hay que indicar también la fábrica.', // (mock)
  invalidStatus: 'Debe ser uno de: DRAFT, QUOTED, EXPIRED, AWARDED, PARTIALLY_AWARDED.', // (mock)
  invalidDate: 'Debe ser una fecha con formato AAAA-MM-DD.', // (mock)
  tooLong: (max: number) => `No puede superar los ${max} caracteres.`, // (mock)
  exchangeRateMissing: 'Ingresá el valor del dólar',
  exchangeRateInvalid: 'El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)',
  validityDaysMissing: 'Ingresá el plazo de validez',
  validityDaysInvalid: 'El plazo de validez tiene que ser un número entero de días hábiles mayor a 0',
  validityDaysTooLong: 'El plazo de validez puede ser de hasta 365 días hábiles', // (mock)
  notesTooLong: 'Las observaciones admiten hasta 1000 caracteres', // (mock)
  requestNotFound: 'No existe una solicitud con ese identificador.',
}

const MAX_VALIDITY_DAYS = 365
const MAX_NOTES = 1000

const isMissing = (value: unknown) => value === undefined || value === null || value === ''

/** Mayor a 0 y con hasta dos decimales. */
const isValidRate = (value: unknown) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value > 0 &&
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-9

/** Valida los datos generales. Al modificar, solo lo que vino. */
function validateGeneralData(body: QuotationUpdate & { currency?: unknown }, creating: boolean): FieldError[] {
  const errors: FieldError[] = []

  if (creating) {
    if (isMissing(body.currency)) errors.push({ field: 'currency', message: MESSAGES.currencyMissing })
    else if (body.currency !== 'ARS' && body.currency !== 'USD') {
      errors.push({ field: 'currency', message: MESSAGES.currencyInvalid })
    }
  } else if (body.currency !== undefined) {
    errors.push({ field: 'currency', message: MESSAGES.currencyLocked })
  }

  if (creating || body.exchangeRate !== undefined) {
    if (isMissing(body.exchangeRate)) errors.push({ field: 'exchangeRate', message: MESSAGES.exchangeRateMissing })
    else if (!isValidRate(body.exchangeRate)) errors.push({ field: 'exchangeRate', message: MESSAGES.exchangeRateInvalid })
  }

  if (creating || body.validityDays !== undefined) {
    const days = body.validityDays
    if (isMissing(days)) errors.push({ field: 'validityDays', message: MESSAGES.validityDaysMissing })
    else if (typeof days !== 'number' || !Number.isInteger(days) || days <= 0) {
      errors.push({ field: 'validityDays', message: MESSAGES.validityDaysInvalid })
    } else if (days > MAX_VALIDITY_DAYS) {
      errors.push({ field: 'validityDays', message: MESSAGES.validityDaysTooLong })
    }
  }

  if (typeof body.notes === 'string' && body.notes.trim().length > MAX_NOTES) {
    errors.push({ field: 'notes', message: MESSAGES.notesTooLong })
  }
  return errors
}

// Condiciones comerciales (§3.14). Los marcados "(mock)" no están en el
// contrato: el tope de 200 caracteres sí, pero no su mensaje (duda 4 de
// HU-14.3). Un porcentaje con más de dos decimales usa el mensaje de rango
// (duda 5, decisión del desarrollador).
const CONDITIONS_MESSAGES = {
  paymentTermsMissing: 'La condición de pago es obligatoria',
  paymentTermsTooLong: 'La condición de pago admite hasta 200 caracteres', // (mock)
  reasonMissing: 'El motivo del descuento es obligatorio',
  reasonTooLong: 'El motivo del descuento admite hasta 200 caracteres', // (mock)
  percentageMissing: 'Ingresá el porcentaje del descuento',
  percentageInvalid: 'El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)',
  itemNotInQuotation: 'El ítem no es de esta cotización.',
  itemRepeated: 'Cada ítem admite un solo descuento.',
}

const MAX_CONDITIONS_TEXT = 200

/** De 0,01 a 99,99, con hasta dos decimales (RN26, RN27). */
const isValidPercentage = (value: unknown) => isValidRate(value) && (value as number) < 100

const blank = (value: unknown) => typeof value !== 'string' || value.trim() === ''

/** Un descuento (general o de ítem): porcentaje y motivo, los dos obligatorios. */
function validateDiscount(discount: Partial<Discount>, prefix: string, errors: FieldError[]) {
  if (isMissing(discount.percentage)) {
    errors.push({ field: `${prefix}.percentage`, message: CONDITIONS_MESSAGES.percentageMissing })
  } else if (!isValidPercentage(discount.percentage)) {
    errors.push({ field: `${prefix}.percentage`, message: CONDITIONS_MESSAGES.percentageInvalid })
  }
  if (blank(discount.reason)) {
    errors.push({ field: `${prefix}.reason`, message: CONDITIONS_MESSAGES.reasonMissing })
  } else if ((discount.reason as string).trim().length > MAX_CONDITIONS_TEXT) {
    errors.push({ field: `${prefix}.reason`, message: CONDITIONS_MESSAGES.reasonTooLong })
  }
}

/** Lo que se valida sin mirar la cotización. Los ítems se validan después, contra ella. */
function validateConditions(body: CommercialConditionsInput): FieldError[] {
  const errors: FieldError[] = []
  if (blank(body.paymentTerms)) {
    errors.push({ field: 'paymentTerms', message: CONDITIONS_MESSAGES.paymentTermsMissing })
  } else if (body.paymentTerms.trim().length > MAX_CONDITIONS_TEXT) {
    errors.push({ field: 'paymentTerms', message: CONDITIONS_MESSAGES.paymentTermsTooLong })
  }
  if (body.generalDiscount) validateDiscount(body.generalDiscount, 'generalDiscount', errors)
  ;(body.itemDiscounts ?? []).forEach((discount, index) => validateDiscount(discount, `itemDiscounts[${index}]`, errors))
  if (!isMissing(body.downPaymentPercentage) && !isValidPercentage(body.downPaymentPercentage)) {
    errors.push({ field: 'downPaymentPercentage', message: CONDITIONS_MESSAGES.percentageInvalid })
  }
  return errors
}

/** Cada descuento, de un ítem de esta cotización y sin repetir. */
function validateItemDiscounts(body: CommercialConditionsInput, row: QuotationRow): FieldError[] {
  const errors: FieldError[] = []
  const seen = new Set<number>()
  ;(body.itemDiscounts ?? []).forEach(({ itemId }, index) => {
    const field = `itemDiscounts[${index}].itemId`
    if (!row.items.some((item) => item.id === itemId)) errors.push({ field, message: CONDITIONS_MESSAGES.itemNotInQuotation })
    else if (seen.has(itemId)) errors.push({ field, message: CONDITIONS_MESSAGES.itemRepeated })
    seen.add(itemId)
  })
  return errors
}

const cleanDiscount = ({ percentage, reason }: Discount): Discount => ({ percentage, reason: reason.trim() })

const cleanNotes = (notes: string | null | undefined) => notes?.trim() || null

function readId(request: Request, raw: unknown) {
  return readPathId(request, raw, 'quotationId', 'El identificador de la cotización no es válido.')
}

function notFound(request: Request) {
  return apiError(request, 404, 'No se encontró la cotización solicitada.', { code: 'QUOTATION_NOT_FOUND' })
}

function notDraft(request: Request, message: string) {
  return apiError(request, 409, message, { code: 'QUOTATION_NOT_DRAFT' })
}

/** Sesión, rol e id de la ruta; después, que la cotización exista. */
function findForWrite(request: Request, rawId: unknown): QuotationRow | Response {
  const caller = authorize(request, WRITE_ROLES)
  if (caller instanceof Response) return caller
  const id = readId(request, rawId)
  if (id instanceof Response) return id
  return findQuotationRow(id) ?? notFound(request)
}

// ── Ítems (CU-14.1, CU-14.2, §3.13) ───────────────────────────────────
//
// Orden de las validaciones: el del contrato para el PATCH y la baja; para el
// alta, el mismo (DOC-53 a, decisión del desarrollador): forma (400) →
// cotización (404, 409) → referencias (400) → pieza (409) → archivos (409) →
// conjunto sin componentes (422) → costo 0 (422). Un componente es un ítem
// hijo: se valida con las mismas reglas y sus errores llevan su ruta
// (`components[1].components[0].material.unitPrice`). Los mensajes marcados
// "(mock)" no están en el contrato; los demás son los del contrato o, para
// los campos de las partidas que el contrato resume con "…", los del
// prototipo.

type Body = Record<string, unknown>

const ITEM_MESSAGES = {
  type: 'Elegí el tipo de ítem',
  descriptionMissing: 'Ingresá la descripción del ítem',
  componentDescriptionMissing: 'Ingresá la descripción del componente', // (prototipo)
  quantityMissing: 'Ingresá la cantidad',
  quantityInvalid: 'La cantidad tiene que ser un número entero mayor a 0',
  quantityTooBig: 'La cantidad puede ser de hasta 1.000.000', // (mock)
  deliveryMissing: 'Ingresá el plazo de entrega',
  deliveryInvalid: 'El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0',
  deliveryTooLong: 'El plazo de entrega puede ser de hasta 365 días hábiles', // (mock)
  partMissing: 'Indicá la pieza del ítem', // (mock)
  partMode: 'El modo de la pieza no es válido', // (mock)
  partName: 'Ingresá el nombre de la pieza',
  partDrawing: 'Ingresá el número de plano o indicá que la pieza no tiene plano',
  partVariant: 'Describí en qué se diferencia la variante: sin esa descripción no se puede registrar',
  partIdMissing: 'Elegí la pieza', // (mock)
  variantWithoutBase: 'No hay una pieza con ese plano y revisión en la fábrica: no corresponde una variante.',
  partOtherFactory: 'La pieza no es de la fábrica de la solicitud.',
  partNotFound: 'La pieza no existe.',
  materialMissing: 'El material es obligatorio: elegilo de la lista o registrá uno nuevo',
  materialList: 'El ítem lleva un solo material',
  materialNotFound: 'El material no existe.',
  processTypeNotFound: 'El tipo de proceso no existe.',
  supplierNotFound: 'El proveedor no existe.',
  positive: 'Tiene que ser un número mayor a 0 (hasta dos decimales)',
  unit: 'Elegí la unidad de medida',
  documents: 'Alguno de los archivos no es de la solicitud de esta cotización.',
  locked: 'El tipo de ítem y la pieza no se modifican',
  unknownField: 'Campo no admitido', // (mock)
  emptyPatch: 'Enviá al menos un campo para modificar.', // (mock)
  partExists: 'Esa pieza ya existe en la fábrica: confirmá que el ítem corresponde a ella o registrá una variante nueva.',
  drawingExists: 'Ese plano ya existe con otra revisión: indicá si es una revisión nueva.',
  withoutCost: 'El ítem tiene que tener al menos un costo: el costo total da $ 0,00.',
  itemNotFound: 'No se encontró el ítem solicitado.', // (mock)
  // CU-14.2 (Sprint 4).
  singlePartComponents: 'Una pieza individual no tiene componentes',
  quantityPerAssemblyInvalid: 'La cantidad por conjunto tiene que ser un número entero mayor a 0',
  quantityPerAssemblyTooBig: 'La cantidad por conjunto puede ser de hasta 1.000.000', // (DOC-53 c)
  // También para `deliveryDays` en un componente (DOC-53 f).
  componentQuantity: 'Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto',
  componentIdUnknown: 'El conjunto no tiene un componente con ese identificador.',
  withoutComponents: 'Un conjunto o una reparación tiene que tener al menos un componente.',
}

const SUPPLIER_LABELS = { MATERIAL: 'Material', PROCESS: 'Tercerizado', PAINT: 'Pintura', REPLACEMENT: 'Repuesto' } as const
type SupplierKind = keyof typeof SUPPLIER_LABELS

const LINE_ID_MESSAGES = {
  ownProcesses: 'El ítem no tiene un proceso propio con ese número.',
  outsourcedProcesses: 'El ítem no tiene un proceso tercerizado con ese número.', // (mock)
  spareParts: 'El ítem no tiene un repuesto con ese número.', // (mock)
}

const MAX_QUANTITY = 1_000_000
const MAX_DELIVERY_DAYS = 365
const PART_LIMITS = { drawingNumber: 60, revision: 20, variant: 500, name: 120 }
const PART_MODES = ['EXISTING', 'NEW', 'NEW_REVISION', 'NEW_VARIANT', 'NEW_WITHOUT_DRAWING'] as const
const ITEM_TYPES: ItemType[] = ['SINGLE_PART', 'ASSEMBLY', 'REPAIR']

/** Un campo de una partida de costo: cómo se valida y qué dice si falta. */
interface FieldSpec {
  key: string
  kind: 'ref' | 'text' | 'amount' | 'unit'
  missing: string
  max?: number
  /** Para `ref`: a qué catálogo apunta. */
  ref?: 'material' | 'processType' | 'supplier'
}

const text = (key: string, missing: string, max: number): FieldSpec => ({ key, kind: 'text', missing, max })
const amount = (key: string, missing: string): FieldSpec => ({ key, kind: 'amount', missing })
const supplier: FieldSpec = { key: 'supplierId', kind: 'ref', ref: 'supplier', missing: 'Elegí el proveedor' }

/** Las partidas de costo (§3.13): material, procesos propios, tercerizados, pintura y repuestos. */
const COST_LINES = {
  material: {
    supplierType: 'MATERIAL',
    fields: [
      { key: 'materialId', kind: 'ref', ref: 'material', missing: ITEM_MESSAGES.materialMissing },
      text('presentation', 'Ingresá la presentación', 100),
      { key: 'unit', kind: 'unit', missing: ITEM_MESSAGES.unit },
      supplier,
      amount('quantity', 'Ingresá la cantidad'),
      amount('unitPrice', 'Ingresá el precio'),
    ] as FieldSpec[],
  },
  ownProcesses: {
    supplierType: null,
    fields: [
      { key: 'processTypeId', kind: 'ref', ref: 'processType', missing: 'Elegí el tipo de proceso' },
      text('description', 'Ingresá la descripción', 300),
      amount('hoursPerUnit', 'Ingresá las horas por unidad'),
      amount('hourlyRate', 'Ingresá el costo hora'),
    ] as FieldSpec[],
  },
  outsourcedProcesses: {
    supplierType: 'PROCESS',
    fields: [
      text('name', 'Ingresá el nombre', 100),
      text('description', 'Ingresá la descripción', 300),
      supplier,
      amount('totalCost', 'Ingresá el costo total'),
    ],
  },
  painting: {
    supplierType: 'PAINT',
    fields: [
      text('paintType', 'Ingresá el tipo de pintura', 100),
      supplier,
      amount('liters', 'Ingresá los litros'),
      amount('pricePerLiter', 'Ingresá el precio por litro'),
      amount('hoursPerUnit', 'Ingresá las horas de pintado por unidad'),
      amount('hourlyRate', 'Ingresá el precio hora'),
    ],
  },
  spareParts: {
    supplierType: 'REPLACEMENT',
    fields: [
      text('description', 'Ingresá la descripción', 200),
      supplier,
      amount('quantityPerUnit', 'Ingresá la cantidad por unidad'),
      amount('unitPrice', 'Ingresá el precio unitario'),
    ],
  },
} satisfies Record<string, { supplierType: SupplierKind | null; fields: FieldSpec[] }>

type LineKey = keyof typeof COST_LINES
type ListKey = 'ownProcesses' | 'outsourcedProcesses' | 'spareParts'
const LIST_KEYS: ListKey[] = ['ownProcesses', 'outsourcedProcesses', 'spareParts']

const isObject = (value: unknown): value is Body => typeof value === 'object' && value !== null && !Array.isArray(value)
const isPositiveInt = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0
const tooLong = (max: number) => `Admite hasta ${max} caracteres` // (mock)
const blankText = (value: unknown) => typeof value !== 'string' || value.trim() === ''
const isAssembly = (type: unknown) => type === 'ASSEMBLY' || type === 'REPAIR'

/** La ruta de un campo dentro de un ítem (`''`) o de un componente (`components[0]`). */
const at = (prefix: string, field: string) => (prefix ? `${prefix}.${field}` : field)

/**
 * La forma de una partida de costo, sin mirar la base. Con `partial`, solo los
 * campos que llegan (material y pintura en el PATCH).
 */
function checkLineShape(key: LineKey, value: Body, prefix: string, partial: boolean, errors: FieldError[]) {
  const { fields } = COST_LINES[key]
  const allowed = new Set([...fields.map((f) => f.key), ...(LIST_KEYS.includes(key as ListKey) ? ['id'] : [])])
  for (const extra of Object.keys(value).filter((k) => !allowed.has(k))) {
    errors.push({ field: `${prefix}.${extra}`, message: ITEM_MESSAGES.unknownField })
  }
  for (const spec of fields) {
    const raw = value[spec.key]
    const field = `${prefix}.${spec.key}`
    if (raw === undefined && partial) continue
    if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
      errors.push({ field, message: spec.missing })
    } else if (spec.kind === 'text') {
      if (typeof raw !== 'string') errors.push({ field, message: spec.missing })
      else if (raw.trim().length > spec.max!) errors.push({ field, message: tooLong(spec.max!) })
    } else if (spec.kind === 'amount') {
      if (!isValidRate(raw)) errors.push({ field, message: ITEM_MESSAGES.positive })
    } else if (spec.kind === 'unit') {
      if (raw !== 'KG' && raw !== 'M') errors.push({ field, message: ITEM_MESSAGES.unit })
    } else if (!isPositiveInt(raw)) {
      errors.push({ field, message: spec.missing })
    }
  }
  if ('id' in value && !isPositiveInt(value.id)) errors.push({ field: `${prefix}.id`, message: ITEM_MESSAGES.unknownField })
}

/** Que lo que nombra la partida exista (y el proveedor sea activo y del tipo). */
function checkLineRefs(key: LineKey, value: Body, prefix: string, errors: FieldError[]) {
  const { fields, supplierType } = COST_LINES[key]
  for (const spec of fields) {
    const raw = value[spec.key]
    if (spec.kind !== 'ref' || !isPositiveInt(raw)) continue
    const field = `${prefix}.${spec.key}`
    if (spec.ref === 'material' && !findMaterial(raw)) errors.push({ field, message: ITEM_MESSAGES.materialNotFound })
    if (spec.ref === 'processType' && !findProcessTypeRow(raw)) {
      errors.push({ field, message: ITEM_MESSAGES.processTypeNotFound })
    }
    if (spec.ref === 'supplier') {
      const found = findSupplierRow(raw)
      if (!found) errors.push({ field, message: ITEM_MESSAGES.supplierNotFound })
      else if (!found.active || found.supplierType !== supplierType) {
        errors.push({ field, message: `El proveedor no es de tipo ${SUPPLIER_LABELS[supplierType!]}.` })
      }
    }
  }
}

/** La forma de `part` en el alta del ítem o de un componente. */
function checkPartShape(part: unknown, prefix: string, errors: FieldError[]) {
  if (!isObject(part)) {
    errors.push({ field: at(prefix, 'part'), message: ITEM_MESSAGES.partMissing })
    return
  }
  const mode = part.mode as (typeof PART_MODES)[number]
  if (!PART_MODES.includes(mode)) {
    errors.push({ field: at(prefix, 'part.mode'), message: ITEM_MESSAGES.partMode })
    return
  }
  if (mode === 'EXISTING') {
    if (!isPositiveInt(part.partId)) errors.push({ field: at(prefix, 'part.partId'), message: ITEM_MESSAGES.partIdMissing })
    return
  }
  if (blankText(part.name)) errors.push({ field: at(prefix, 'part.name'), message: ITEM_MESSAGES.partName })
  if (mode !== 'NEW_WITHOUT_DRAWING' && blankText(part.drawingNumber)) {
    errors.push({ field: at(prefix, 'part.drawingNumber'), message: ITEM_MESSAGES.partDrawing })
  }
  if (mode === 'NEW_VARIANT' && blankText(part.variant)) {
    errors.push({ field: at(prefix, 'part.variant'), message: ITEM_MESSAGES.partVariant })
  }
  for (const [key, max] of Object.entries(PART_LIMITS)) {
    const value = part[key]
    if (typeof value === 'string' && value.trim().length > max) {
      errors.push({ field: at(prefix, `part.${key}`), message: tooLong(max) })
    }
  }
}

/** La descripción del ítem o del componente. Con `partial`, solo si llega. */
function checkDescription(body: Body, prefix: string, partial: boolean, errors: FieldError[]) {
  if (partial && body.description === undefined) return
  const description = body.description
  const missing = prefix ? ITEM_MESSAGES.componentDescriptionMissing : ITEM_MESSAGES.descriptionMissing
  if (typeof description !== 'string' || description.trim() === '') errors.push({ field: at(prefix, 'description'), message: missing })
  else if (description.trim().length > 300) errors.push({ field: at(prefix, 'description'), message: tooLong(300) })
}

/** `quantity` y `deliveryDays` del ítem de primer nivel. Con `partial`, solo los que llegan. */
function checkItemQuantities(body: Body, partial: boolean, errors: FieldError[]) {
  if (!partial || body.quantity !== undefined) {
    if (isMissing(body.quantity)) errors.push({ field: 'quantity', message: ITEM_MESSAGES.quantityMissing })
    else if (!isPositiveInt(body.quantity)) errors.push({ field: 'quantity', message: ITEM_MESSAGES.quantityInvalid })
    else if (body.quantity > MAX_QUANTITY) errors.push({ field: 'quantity', message: ITEM_MESSAGES.quantityTooBig })
  }
  if (!partial || body.deliveryDays !== undefined) {
    if (isMissing(body.deliveryDays)) errors.push({ field: 'deliveryDays', message: ITEM_MESSAGES.deliveryMissing })
    else if (!isPositiveInt(body.deliveryDays)) errors.push({ field: 'deliveryDays', message: ITEM_MESSAGES.deliveryInvalid })
    else if (body.deliveryDays > MAX_DELIVERY_DAYS) {
      errors.push({ field: 'deliveryDays', message: ITEM_MESSAGES.deliveryTooLong })
    }
  }
}

/**
 * La cantidad por conjunto de un componente, y que no traiga cantidad ni plazo
 * propios (CU-14.2, escenarios 2 y 3). Con `partial`, solo si llega.
 */
function checkComponentQuantities(body: Body, prefix: string, partial: boolean, errors: FieldError[]) {
  for (const key of ['quantity', 'deliveryDays']) {
    if (body[key] !== undefined) errors.push({ field: at(prefix, key), message: ITEM_MESSAGES.componentQuantity })
  }
  if (partial && body.quantityPerAssembly === undefined) return
  const field = at(prefix, 'quantityPerAssembly')
  if (!isPositiveInt(body.quantityPerAssembly)) errors.push({ field, message: ITEM_MESSAGES.quantityPerAssemblyInvalid })
  else if (body.quantityPerAssembly > MAX_QUANTITY) errors.push({ field, message: ITEM_MESSAGES.quantityPerAssemblyTooBig })
}

/** El material: un objeto; `null` o ausente solo en un conjunto o una reparación. */
function checkMaterialShape(body: Body, prefix: string, type: unknown, partial: boolean, errors: FieldError[]) {
  const value = body.material
  const field = at(prefix, 'material')
  if (Array.isArray(value)) errors.push({ field, message: ITEM_MESSAGES.materialList })
  else if (value === undefined || value === null) {
    // En el PATCH, `null` en una pieza individual se rechaza al conocer el tipo.
    if (!partial && !isAssembly(type)) errors.push({ field, message: ITEM_MESSAGES.materialMissing })
  } else if (!isObject(value)) errors.push({ field, message: ITEM_MESSAGES.materialMissing })
  else checkLineShape('material', value, field, partial, errors)
}

/** La pintura, las listas de partidas y `documentIds` (forma). */
function checkLinesShape(body: Body, prefix: string, partialPainting: boolean, errors: FieldError[]) {
  if (body.painting !== undefined && body.painting !== null) {
    if (!isObject(body.painting)) errors.push({ field: at(prefix, 'painting'), message: ITEM_MESSAGES.unknownField })
    else checkLineShape('painting', body.painting, at(prefix, 'painting'), partialPainting, errors)
  }
  for (const key of LIST_KEYS) {
    const list = body[key]
    if (list === undefined) continue
    if (!Array.isArray(list)) {
      errors.push({ field: at(prefix, key), message: ITEM_MESSAGES.unknownField })
      continue
    }
    list.forEach((element, index) => {
      const field = at(prefix, `${key}[${index}]`)
      if (!isObject(element)) errors.push({ field, message: ITEM_MESSAGES.unknownField })
      else checkLineShape(key, element, field, false, errors)
    })
  }
  const documentIds = body.documentIds
  if (documentIds !== undefined && (!Array.isArray(documentIds) || documentIds.some((id) => typeof id !== 'string'))) {
    errors.push({ field: at(prefix, 'documentIds'), message: ITEM_MESSAGES.documents })
  }
}

const NODE_KEYS = [
  'type', 'part', 'description', 'documentIds', 'material', 'ownProcesses', 'outsourcedProcesses',
  'painting', 'spareParts', 'components',
]
const ITEM_CREATE_KEYS = [...NODE_KEYS, 'quantity', 'deliveryDays']
const COMPONENT_CREATE_KEYS = [...NODE_KEYS, 'quantityPerAssembly', 'quantity', 'deliveryDays']

/**
 * `components` del alta (y los nuevos del PATCH): una lista, solo en un
 * conjunto o una reparación. Que no esté vacía se controla después (422,
 * DOC-53 b).
 */
function checkNewComponents(body: Body, prefix: string, errors: FieldError[]) {
  const list = body.components
  if (list === undefined || list === null) return
  const field = at(prefix, 'components')
  if (!Array.isArray(list)) {
    errors.push({ field, message: ITEM_MESSAGES.unknownField })
    return
  }
  if (!isAssembly(body.type)) {
    if (list.length > 0) errors.push({ field, message: ITEM_MESSAGES.singlePartComponents })
    return
  }
  list.forEach((element, index) => {
    const elementPrefix = `${field}[${index}]`
    if (!isObject(element)) errors.push({ field: elementPrefix, message: ITEM_MESSAGES.unknownField })
    else checkCreateNodeShape(element, elementPrefix, errors)
  })
}

/** La forma de un ítem nuevo (`prefix` vacío) o de un componente nuevo, sin mirar la base. */
function checkCreateNodeShape(body: Body, prefix: string, errors: FieldError[]) {
  const keys = prefix ? COMPONENT_CREATE_KEYS : ITEM_CREATE_KEYS
  for (const extra of Object.keys(body).filter((k) => !keys.includes(k))) {
    errors.push({ field: at(prefix, extra), message: ITEM_MESSAGES.unknownField })
  }
  if (!ITEM_TYPES.includes(body.type as ItemType)) errors.push({ field: at(prefix, 'type'), message: ITEM_MESSAGES.type })
  checkPartShape(body.part, prefix, errors)
  checkDescription(body, prefix, false, errors)
  if (prefix) checkComponentQuantities(body, prefix, false, errors)
  else checkItemQuantities(body, false, errors)
  checkMaterialShape(body, prefix, body.type, false, errors)
  checkLinesShape(body, prefix, false, errors)
  checkNewComponents(body, prefix, errors)
}

const PATCH_KEYS = [
  'description', 'quantity', 'deliveryDays', 'documentIds', 'material', 'ownProcesses', 'outsourcedProcesses',
  'painting', 'spareParts', 'components',
]
const COMPONENT_PATCH_KEYS = [...PATCH_KEYS, 'id', 'quantityPerAssembly']

/**
 * La forma de un PATCH del ítem (`prefix` vacío) o de un elemento con `id` de
 * su `components` (D-124): solo lo que llega; `type` y `part` no se modifican.
 */
function checkPatchNodeShape(body: Body, prefix: string, errors: FieldError[]) {
  if (body.type !== undefined) errors.push({ field: at(prefix, 'type'), message: ITEM_MESSAGES.locked })
  if (body.part !== undefined) errors.push({ field: at(prefix, 'part'), message: ITEM_MESSAGES.locked })
  const keys = prefix ? COMPONENT_PATCH_KEYS : PATCH_KEYS
  for (const extra of Object.keys(body).filter((k) => !keys.includes(k) && k !== 'type' && k !== 'part')) {
    errors.push({ field: at(prefix, extra), message: ITEM_MESSAGES.unknownField })
  }
  checkDescription(body, prefix, true, errors)
  if (prefix) checkComponentQuantities(body, prefix, true, errors)
  else checkItemQuantities(body, true, errors)
  checkMaterialShape(body, prefix, undefined, true, errors)
  checkLinesShape(body, prefix, true, errors)
  const list = body.components
  if (list === undefined) return
  if (!Array.isArray(list)) {
    errors.push({ field: at(prefix, 'components'), message: ITEM_MESSAGES.unknownField })
    return
  }
  list.forEach((element, index) => {
    const elementPrefix = at(prefix, `components[${index}]`)
    if (!isObject(element)) errors.push({ field: elementPrefix, message: ITEM_MESSAGES.unknownField })
    else if (element.id !== undefined) {
      if (!isPositiveInt(element.id)) errors.push({ field: `${elementPrefix}.id`, message: ITEM_MESSAGES.componentIdUnknown })
      checkPatchNodeShape(element, elementPrefix, errors)
    } else checkCreateNodeShape(element, elementPrefix, errors)
  })
}

const factoryOf = (row: QuotationRow) => findRequestRow(row.requestId)!.factory.id

/** La pieza elegida existe y es de la fábrica; la variante tiene su pieza base. */
function checkPartRefs(part: Body, prefix: string, row: QuotationRow, errors: FieldError[]) {
  const factoryId = factoryOf(row)
  if (part.mode === 'EXISTING') {
    const found = findPartRow(part.partId as number)
    if (!found) errors.push({ field: at(prefix, 'part.partId'), message: ITEM_MESSAGES.partNotFound })
    else if (found.factoryId !== factoryId) errors.push({ field: at(prefix, 'part.partId'), message: ITEM_MESSAGES.partOtherFactory })
    return
  }
  if (part.mode === 'NEW_VARIANT') {
    const base = partsDb.parts.some(
      (p) =>
        p.factoryId === factoryId &&
        samePlanText(p.drawingNumber, part.drawingNumber as string) &&
        samePlanText(p.revision, (part.revision as string | null | undefined) ?? null),
    )
    if (!base) errors.push({ field: at(prefix, 'part.mode'), message: ITEM_MESSAGES.variantWithoutBase })
  }
}

/** Las referencias de las partidas y los archivos de un ítem o un componente (sin sus componentes). */
function checkLineRefsOf(body: Body, prefix: string, row: QuotationRow, errors: FieldError[]) {
  if (isObject(body.material)) checkLineRefs('material', body.material, at(prefix, 'material'), errors)
  if (isObject(body.painting)) checkLineRefs('painting', body.painting, at(prefix, 'painting'), errors)
  for (const key of LIST_KEYS) {
    ;((body[key] as Body[] | undefined) ?? []).forEach((element, index) =>
      checkLineRefs(key, element, at(prefix, `${key}[${index}]`), errors),
    )
  }
  // Un archivo que no existe, de otra solicitud o sin confirmar se rechaza igual (§3.13).
  const requestDocuments = findRequestRow(row.requestId)?.documents ?? []
  const documentIds = (body.documentIds as string[] | undefined) ?? []
  if (documentIds.some((id) => !requestDocuments.some((doc) => doc.id === id))) {
    errors.push({ field: at(prefix, 'documentIds'), message: ITEM_MESSAGES.documents })
  }
}

/** Las referencias de un ítem o un componente nuevo y de todos sus componentes. */
function checkCreateRefs(body: Body, prefix: string, row: QuotationRow, errors: FieldError[]) {
  checkPartRefs(body.part as Body, prefix, row, errors)
  checkLineRefsOf(body, prefix, row, errors)
  ;((body.components as Body[] | undefined) ?? []).forEach((element, index) =>
    checkCreateRefs(element, at(prefix, `components[${index}]`), row, errors),
  )
}

/**
 * Las referencias de un PATCH sobre `node` (el ítem o un componente): los
 * números de las partidas y los `id` de los componentes son de ese nivel; el
 * material no se quita de una pieza individual; una pintura nueva viene
 * completa.
 */
function checkPatchRefs(body: Body, node: NodeRow, prefix: string, row: QuotationRow, errors: FieldError[]) {
  checkLineRefsOf(body, prefix, row, errors)
  for (const key of LIST_KEYS) {
    ;((body[key] as Body[] | undefined) ?? []).forEach((element, index) => {
      if (isPositiveInt(element.id) && !node[key].some((line) => line.id === element.id)) {
        errors.push({ field: at(prefix, `${key}[${index}].id`), message: LINE_ID_MESSAGES[key] })
      }
    })
  }
  if (body.material === null && !isAssembly(node.type)) {
    errors.push({ field: at(prefix, 'material'), message: ITEM_MESSAGES.materialMissing })
  }
  if (isObject(body.material) && !node.material) {
    checkLineShape('material', body.material, at(prefix, 'material'), false, errors)
  }
  if (isObject(body.painting) && !node.painting) {
    checkLineShape('painting', body.painting, at(prefix, 'painting'), false, errors)
  }
  const list = body.components as Body[] | undefined
  if (!list) return
  if (!isAssembly(node.type)) {
    errors.push({ field: at(prefix, 'components'), message: ITEM_MESSAGES.singlePartComponents })
    return
  }
  list.forEach((element, index) => {
    const elementPrefix = at(prefix, `components[${index}]`)
    if (element.id === undefined) {
      checkCreateRefs(element, elementPrefix, row, errors)
      return
    }
    const child = node.components.find((c) => c.id === element.id)
    if (!child) errors.push({ field: `${elementPrefix}.id`, message: ITEM_MESSAGES.componentIdUnknown })
    else checkPatchRefs(element, child, elementPrefix, row, errors)
  })
}

/** "P-450 rev. B", "P-450 rev. B (variante)" u "OXY-0001", como en los mensajes del contrato. */
function partLabel(part: Part): string {
  if (!part.drawingNumber) return part.internalCode ?? part.name
  return part.drawingNumber + (part.revision ? ` rev. ${part.revision}` : '')
}

/**
 * Un archivo que ya es de otra pieza (409). Las piezas de `ownParts` son las
 * del ítem y sus componentes: un componente puede vincular los mismos
 * archivos que su conjunto (RN47).
 */
function fileConflict(request: Request, row: QuotationRow, documentIds: string[], prefix: string, ownParts: Set<number>) {
  const documents = findRequestRow(row.requestId)?.documents ?? []
  for (const id of documentIds) {
    const owner = partsDb.fileParts.get(id)
    if (owner === undefined || ownParts.has(owner)) continue
    const doc = documents.find((d) => d.id === id)!
    const ownerPart = findPartRow(owner)
    const message = `El archivo «${doc.fileName}» ya es de la pieza ${ownerPart ? partLabel(ownerPart) : ''}: no se puede vincular a otra.`
    return apiError(request, 409, message, {
      code: 'FILE_BELONGS_TO_OTHER_PART',
      details: [{ field: at(prefix, 'documentIds'), message }],
    })
  }
  return null
}

/** `PART_ALREADY_EXISTS` o `PART_DRAWING_EXISTS`, con la ruta del ítem o del componente. */
function partConflict(request: Request, part: Body, prefix: string, row: QuotationRow) {
  if (part.mode === 'EXISTING' || part.mode === 'NEW_WITHOUT_DRAWING') return null
  const factoryId = factoryOf(row)
  const revision = (part.revision as string | null | undefined) ?? null
  const samePlan = partsDb.parts.filter(
    (p) => p.factoryId === factoryId && p.drawingNumber !== null && samePlanText(p.drawingNumber, part.drawingNumber as string),
  )
  const sameRevision = samePlan.filter((p) => samePlanText(p.revision, revision))
  const variant = part.mode === 'NEW_VARIANT' ? (part.variant as string) : null
  const exists =
    part.mode === 'NEW_VARIANT'
      ? sameRevision.some((p) => samePlanText(p.variant, variant))
      : sameRevision.length > 0 && (part.mode === 'NEW_REVISION' || sameRevision.some((p) => p.variant === null))
  if (exists) {
    return apiError(request, 409, ITEM_MESSAGES.partExists, {
      code: 'PART_ALREADY_EXISTS',
      details: [{ field: at(prefix, 'part.drawingNumber'), message: ITEM_MESSAGES.partExists }],
    })
  }
  if (part.mode === 'NEW' && samePlan.length > 0) {
    return apiError(request, 409, ITEM_MESSAGES.drawingExists, {
      code: 'PART_DRAWING_EXISTS',
      details: [{ field: at(prefix, 'part.mode'), message: ITEM_MESSAGES.drawingExists }],
    })
  }
  return null
}

/** El cuerpo y cada elemento de sus `components`, en cualquier nivel, con su ruta. */
function bodyNodesOf(body: Body, prefix: string): { body: Body; prefix: string }[] {
  const children = ((body.components as Body[] | undefined) ?? []).flatMap((element, index) =>
    bodyNodesOf(element, at(prefix, `components[${index}]`)),
  )
  return [{ body, prefix }, ...children]
}

/** Los conflictos de pieza y de archivos de un alta (o de los componentes nuevos de un PATCH). */
function conflictsOf(request: Request, nodes: { body: Body; prefix: string }[], row: QuotationRow, ownParts: Set<number>) {
  for (const { body, prefix } of nodes) {
    if (isObject(body.part)) {
      const conflict = partConflict(request, body.part, prefix, row)
      if (conflict) return conflict
    }
  }
  for (const { body, prefix } of nodes) {
    const files = fileConflict(request, row, (body.documentIds as string[] | undefined) ?? [], prefix, ownParts)
    if (files) return files
  }
  return null
}

/** Las piezas existentes que nombra un cuerpo (`EXISTING`), en cualquier nivel. */
function existingPartsOf(body: Body): number[] {
  const own = isObject(body.part) && body.part.mode === 'EXISTING' ? [body.part.partId as number] : []
  return [...own, ...((body.components as Body[] | undefined) ?? []).flatMap(existingPartsOf)]
}

const trimmed = (value: unknown) => (typeof value === 'string' ? value.trim() : value)
const supplierRef = (id: number) => ({ id, legalName: findSupplierRow(id)!.legalName })

function toMaterial(body: Body): NonNullable<NodeRow['material']> {
  const material = findMaterial(body.materialId as number)!
  return {
    materialId: material.id,
    name: material.name,
    quality: material.quality,
    presentation: trimmed(body.presentation) as string,
    unit: body.unit as 'KG' | 'M',
    supplier: supplierRef(body.supplierId as number),
    quantity: body.quantity as number,
    unitPrice: body.unitPrice as number,
  }
}

function toOwnProcess(body: Body, id: number): NodeRow['ownProcesses'][number] {
  const type = findProcessTypeRow(body.processTypeId as number)!.processType
  return {
    id,
    processTypeId: type.id,
    processTypeName: type.name,
    description: trimmed(body.description) as string,
    hoursPerUnit: body.hoursPerUnit as number,
    hourlyRate: body.hourlyRate as number,
  }
}

function toOutsourced(body: Body, id: number): NodeRow['outsourcedProcesses'][number] {
  return {
    id,
    name: trimmed(body.name) as string,
    description: trimmed(body.description) as string,
    supplier: supplierRef(body.supplierId as number),
    totalCost: body.totalCost as number,
  }
}

function toPainting(body: Body): NonNullable<NodeRow['painting']> {
  return {
    paintType: trimmed(body.paintType) as string,
    supplier: supplierRef(body.supplierId as number),
    liters: body.liters as number,
    pricePerLiter: body.pricePerLiter as number,
    hoursPerUnit: body.hoursPerUnit as number,
    hourlyRate: body.hourlyRate as number,
  }
}

function toSparePart(body: Body, id: number): NodeRow['spareParts'][number] {
  return {
    id,
    description: trimmed(body.description) as string,
    supplier: supplierRef(body.supplierId as number),
    quantityPerUnit: body.quantityPerUnit as number,
    unitPrice: body.unitPrice as number,
  }
}

const BUILDERS = { ownProcesses: toOwnProcess, outsourcedProcesses: toOutsourced, spareParts: toSparePart }

/**
 * La lista completa que tiene que quedar (D-95): con `id` modifica esa
 * partida, sin `id` es nueva y toma el número siguiente; las que no figuran se
 * eliminan. Los números no se reutilizan.
 */
function mergeList<K extends ListKey>(key: K, list: Body[], node: NodeRow): NodeRow[K] {
  let last = node.lastComponentIds[key]
  const merged = list.map((element) => {
    const id = isPositiveInt(element.id) ? element.id : ++last
    return BUILDERS[key](element, id)
  }) as NodeRow[K]
  node.lastComponentIds[key] = last
  return merged
}

const documentNames = (row: QuotationRow, ids: string[]) => {
  const documents = findRequestRow(row.requestId)?.documents ?? []
  return ids.map((id) => documents.find((d) => d.id === id)!.fileName)
}

function withoutCost(request: Request) {
  return apiError(request, 422, ITEM_MESSAGES.withoutCost, { code: 'ITEM_WITHOUT_COST' })
}

/** Algún conjunto o reparación del árbol, en cualquier nivel, sin componentes (422, sin `details`). */
function withoutComponents(node: NodeRow): boolean {
  return nodesOf(node).some((n) => isAssembly(n.type) && n.components.length === 0)
}

function assemblyWithoutComponents(request: Request) {
  return apiError(request, 422, ITEM_MESSAGES.withoutComponents, { code: 'ASSEMBLY_WITHOUT_COMPONENTS' })
}

function readItemId(request: Request, raw: unknown) {
  return readPathId(request, raw, 'itemId', 'El identificador del ítem no es válido.')
}

function itemNotFound(request: Request) {
  return apiError(request, 404, ITEM_MESSAGES.itemNotFound, { code: 'QUOTATION_ITEM_NOT_FOUND' })
}

/** Clave de una pieza nueva: dos componentes que declaran la misma pieza nueva usan una sola (§3.13). */
const newPartKey = (part: Body) =>
  [part.mode === 'NEW_WITHOUT_DRAWING' ? '' : part.drawingNumber, part.revision ?? '', part.variant ?? '', part.name]
    .map((value) => (typeof value === 'string' ? value.trim().toLowerCase() : ''))
    .join('|')

/**
 * Resuelve la pieza de cada ítem o componente nuevo. Con `dryRun` no registra
 * nada (para calcular los costos antes de decidir si el alta se acepta).
 */
function partResolver(row: QuotationRow, dryRun: boolean) {
  const created = new Map<string, PartRow>()
  return (part: Body): Part => {
    if (part.mode === 'EXISTING') return toPart(findPartRow(part.partId as number)!)
    if (dryRun) return { id: 0, drawingNumber: null, revision: null, variant: null, internalCode: null, name: '' }
    const key = newPartKey(part)
    const found = created.get(key) ?? createPart(part, row)
    created.set(key, found)
    return toPart(found)
  }
}

/** Un ítem (sin cantidad ni plazo) o un componente nuevo, con sus componentes, a partir del cuerpo del alta. */
function buildNode(body: Body, row: QuotationRow, resolvePart: (part: Body) => Part): NodeRow {
  const lists = {
    ownProcesses: ((body.ownProcesses as Body[] | undefined) ?? []).map((p, i) => toOwnProcess(p, i + 1)),
    outsourcedProcesses: ((body.outsourcedProcesses as Body[] | undefined) ?? []).map((p, i) => toOutsourced(p, i + 1)),
    spareParts: ((body.spareParts as Body[] | undefined) ?? []).map((p, i) => toSparePart(p, i + 1)),
  }
  return {
    id: 0,
    type: body.type as ItemType,
    part: resolvePart(body.part as Body),
    description: (body.description as string).trim(),
    documentNames: documentNames(row, (body.documentIds as string[] | undefined) ?? []),
    material: isObject(body.material) ? toMaterial(body.material) : null,
    painting: isObject(body.painting) ? toPainting(body.painting) : null,
    ...lists,
    lastComponentIds: {
      ownProcesses: lists.ownProcesses.length,
      outsourcedProcesses: lists.outsourcedProcesses.length,
      spareParts: lists.spareParts.length,
    },
    components: ((body.components as Body[] | undefined) ?? []).map((element) => buildComponent(element, row, resolvePart)),
  }
}

function buildComponent(body: Body, row: QuotationRow, resolvePart: (part: Body) => Part): ComponentRow {
  return { ...buildNode(body, row, resolvePart), quantityPerAssembly: body.quantityPerAssembly as number }
}

/** Les da a un árbol recién armado sus identificadores (un componente es un ítem: comparte la numeración). */
function assignIds<T extends NodeRow>(node: T): T {
  node.id = quotationsDb.nextItemId++
  node.components.forEach(assignIds)
  return node
}

/** El material guardado, con la forma del cuerpo, para completar un PATCH parcial. */
function materialBody(node: NodeRow): Body {
  if (!node.material) return {}
  const { materialId, presentation, unit, supplier: materialSupplier, quantity, unitPrice } = node.material
  return { materialId, presentation, unit, supplierId: materialSupplier.id, quantity, unitPrice }
}

/** La pintura guardada, con la forma del cuerpo, para completar un PATCH parcial. */
function paintingBody(node: NodeRow): Body {
  if (!node.painting) return {}
  const { paintType, supplier: paintSupplier, liters, pricePerLiter, hoursPerUnit, hourlyRate } = node.painting
  return { paintType, supplierId: paintSupplier.id, liters, pricePerLiter, hoursPerUnit, hourlyRate }
}

/**
 * Aplica un PATCH (ya validado) a un ítem o un componente, sin tocar el
 * original: todo el PATCH se aplica junto o nada. Solo cambia lo que llega
 * (D-95, D-124); los componentes que no figuran en `components` se eliminan
 * con sus subcomponentes (escenario 9).
 */
function patchNode<T extends NodeRow>(node: T, body: Body, row: QuotationRow, resolvePart: (part: Body) => Part): T {
  const next: T = { ...node, lastComponentIds: { ...node.lastComponentIds } }
  if (body.description !== undefined) next.description = (body.description as string).trim()
  if (body.quantityPerAssembly !== undefined) (next as unknown as ComponentRow).quantityPerAssembly = body.quantityPerAssembly as number
  if (body.material === null) next.material = null
  else if (isObject(body.material)) next.material = toMaterial({ ...materialBody(node), ...body.material })
  if (body.painting === null) next.painting = null
  else if (isObject(body.painting)) next.painting = toPainting({ ...paintingBody(node), ...body.painting })
  for (const key of LIST_KEYS) {
    const list = body[key] as Body[] | undefined
    if (list) (next as unknown as Record<ListKey, unknown>)[key] = mergeList(key, list, next)
  }
  if (body.documentIds !== undefined) next.documentNames = documentNames(row, body.documentIds as string[])
  const components = body.components as Body[] | undefined
  if (components) {
    next.components = components.map((element) => {
      if (element.id === undefined) return buildComponent(element, row, resolvePart)
      const child = node.components.find((c) => c.id === element.id)!
      return patchNode(child, element, row, resolvePart)
    })
  }
  return next
}

/** Los componentes nuevos (`id` 0) de un árbol modificado reciben su identificador. */
function assignNewIds(node: NodeRow) {
  for (const child of node.components) {
    if (child.id === 0) assignIds(child)
    else assignNewIds(child)
  }
}

/** Las piezas que quedaron sin ítems ni componentes se eliminan, y sus archivos quedan sin pieza (RN47). */
function dropOrphanParts(partIds: number[]) {
  for (const partId of new Set(partIds)) {
    if (partInUse(partId)) continue
    partsDb.parts = partsDb.parts.filter((p) => p.id !== partId)
    for (const [fileId, owner] of partsDb.fileParts) if (owner === partId) partsDb.fileParts.delete(fileId)
  }
}

/** La pieza nueva del alta, en la fábrica de la solicitud. */
function createPart(part: Body, row: QuotationRow): PartRow {
  const factoryId = factoryOf(row)
  const withoutDrawing = part.mode === 'NEW_WITHOUT_DRAWING'
  const created: PartRow = {
    id: partsDb.nextId++,
    factoryId,
    drawingNumber: withoutDrawing ? null : ((trimmed(part.drawingNumber) as string) ?? null),
    revision: withoutDrawing ? null : ((trimmed(part.revision) as string) || null),
    variant: part.mode === 'NEW_VARIANT' ? (trimmed(part.variant) as string) : null,
    internalCode: withoutDrawing ? nextInternalCode(factoryId) : null,
    name: trimmed(part.name) as string,
  }
  partsDb.parts.push(created)
  return created
}

const itemHandlers = [
  http.post('/api/quotations/:quotationId/items', async ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id

    const body = (await request.json()) as Body
    const shapeErrors: FieldError[] = []
    checkCreateNodeShape(body, '', shapeErrors)
    if (shapeErrors.length > 0) return validationError(request, shapeErrors)

    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    if (row.status !== 'DRAFT') return notDraft(request, 'La cotización ya fue emitida: solo se cargan ítems en un borrador.')

    const refErrors: FieldError[] = []
    checkCreateRefs(body, '', row, refErrors)
    if (refErrors.length > 0) return validationError(request, refErrors)

    // Si coinciden, gana el conflicto de la pieza (§3.13).
    const conflict = conflictsOf(request, bodyNodesOf(body, ''), row, new Set(existingPartsOf(body)))
    if (conflict) return conflict

    // Se calcula antes de registrar las piezas nuevas: un alta rechazada no registra nada.
    const quantity = body.quantity as number
    const candidate = buildNode(body, row, partResolver(row, true))
    if (withoutComponents(candidate)) return assemblyWithoutComponents(request)
    if (hasZeroCost(candidate, quantity)) return withoutCost(request)

    const it: ItemRow = {
      ...assignIds(buildNode(body, row, partResolver(row, false))),
      quantity,
      deliveryDays: body.deliveryDays as number,
      discount: null,
      awarded: null,
      agreedUnitPrice: null,
      workOrder: null,
    }
    row.items.push(it)
    linkDocuments(row, it)
    return HttpResponse.json(toQuotation(row, true), { status: 201 })
  }),

  http.patch('/api/quotations/:quotationId/items/:itemId', async ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id
    const itemId = readItemId(request, params.itemId)
    if (itemId instanceof Response) return itemId

    const body = (await request.json()) as Body
    if (!isObject(body) || Object.values(body).every((value) => value === undefined)) {
      return validationError(request, [], ITEM_MESSAGES.emptyPatch)
    }
    const shapeErrors: FieldError[] = []
    checkPatchNodeShape(body, '', shapeErrors)
    if (shapeErrors.length > 0) return validationError(request, shapeErrors)

    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    // Un componente no es un ítem de primer nivel: se modifica con el PATCH de su conjunto (D-107).
    const it = row.items.find((candidate) => candidate.id === itemId)
    if (!it) return itemNotFound(request)
    if (row.status !== 'DRAFT') return notDraft(request, 'La cotización ya fue emitida: solo se modifican ítems de un borrador.')

    const refErrors: FieldError[] = []
    checkPatchRefs(body, it, '', row, refErrors)
    if (refErrors.length > 0) return validationError(request, refErrors)

    const ownParts = new Set([...nodesOf(it).map((n) => n.part.id), ...existingPartsOf(body)])
    const conflict = conflictsOf(request, bodyNodesOf(body, ''), row, ownParts)
    if (conflict) return conflict

    const quantity = (body.quantity as number | undefined) ?? it.quantity
    const candidate = patchNode(it, body, row, partResolver(row, true))
    if (withoutComponents(candidate)) return assemblyWithoutComponents(request)
    if (hasZeroCost(candidate, quantity)) return withoutCost(request)

    const next = patchNode(it, body, row, partResolver(row, false))
    if (body.quantity !== undefined) next.quantity = quantity
    if (body.deliveryDays !== undefined) next.deliveryDays = body.deliveryDays as number
    assignNewIds(next)
    const before = nodesOf(it).map((n) => n.part.id)
    row.items = row.items.map((candidateItem) => (candidateItem.id === it.id ? next : candidateItem))
    linkDocuments(row, next)
    dropOrphanParts(before)
    return HttpResponse.json(toQuotation(row, true))
  }),

  http.delete('/api/quotations/:quotationId/items/:itemId', ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id
    const itemId = readItemId(request, params.itemId)
    if (itemId instanceof Response) return itemId

    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    // El `id` de un componente no es de un ítem de primer nivel: 404 (DOC-53 e).
    const it = row.items.find((candidate) => candidate.id === itemId)
    if (!it) return itemNotFound(request)
    if (row.status !== 'DRAFT') return notDraft(request, 'La cotización ya fue emitida: solo se eliminan ítems de un borrador.')

    // Se va con sus componentes en todos los niveles; los demás se renumeran solos.
    row.items = row.items.filter((candidate) => candidate.id !== it.id)
    dropOrphanParts(nodesOf(it).map((n) => n.part.id))
    return new HttpResponse(null, { status: 204 })
  }),
]

// ── Orden de compra (CU-23, §3.16) ─────────────────────────────────────

const PURCHASE_ORDER_ROLES = MODULE_ROLES.purchaseOrders

/** Host ficticio de las URLs firmadas de subida (el mismo que usa la solicitud). */
const MOCK_STORAGE = 'https://mock-storage.local'

/**
 * Sólo para los tests E2E (HU-23, escenario 22): con esta clave en
 * `localStorage`, `POST …/purchase-order` responde `500`, como si fallara el
 * registro de la orden, las OT o el cambio de estado. No cambia nada.
 */
export const MOCK_PURCHASE_ORDER_FAILURE_KEY = 'castro-mock-purchase-order-failure'

/**
 * Sólo para los tests E2E (HU-20, escenarios 29 y 30): con esta clave en
 * `localStorage`, `POST …/report` responde `502 REPORT_GENERATION_FAILED`, como si
 * el servicio de PDF no pudiera generar el informe. No cambia nada.
 */
export const MOCK_REPORT_FAILURE_KEY = 'castro-mock-report-failure'

/** Opciones del informe (§3.12, `ReportComponents` y `ReportDiscounts`) y mensajes del contrato. */
const REPORT_COMPONENTS = ['NONE', 'DESCRIPTION', 'WITH_PRICE']
const REPORT_DISCOUNTS = ['ITEMIZED', 'INCLUDED']
const REPORT_MESSAGES = {
  discountsMissing: 'Elegí cómo mostrar los descuentos',
  discountsRequired: 'Con componentes con precio, los descuentos tienen que ir discriminados',
  invalidOption: 'Elegí una de las opciones',
}

const PURCHASE_ORDER_EXTENSIONS = ['pdf', 'xlsx', 'jpg', 'jpeg', 'png']
const MAX_DOCUMENT_BYTES = 50 * 1024 * 1024
const MAX_PURCHASE_ORDER_NUMBER = 60
const MAX_PURCHASE_ORDER_NOTES = 1000

/**
 * Mensajes del contrato (§3.16). Los marcados "(backend)" no están en el
 * contrato: son los del backend (comentario de DTC-10 en Jira). Los "(mock)"
 * son propios.
 */
const PO_MESSAGES = {
  typeInvalid: 'Elegí si la orden de compra es formal o informal', // (backend)
  tooLong: (max: number) => `Tiene que tener hasta ${max} caracteres`, // (backend)
  dateFormat: 'La fecha es inválida: tiene que tener el formato AAAA-MM-DD', // (backend)
  numberMissing: 'Ingresá el número de la orden de compra',
  numberOnInformal: 'Una orden de compra informal no lleva número: se identifica con su referencia interna',
  documentMissing: 'Adjuntá el documento de la orden de compra',
  documentInvalid: 'El documento no se subió o no es de esta cotización: adjuntalo de nuevo',
  dateMissing: 'Ingresá la fecha de la orden de compra',
  itemsMissing: 'Tiene que adjudicarse al menos un ítem',
  itemInvalid: 'El ítem no es de esta cotización',
  priceInvalid: 'Tiene que ser un número mayor a 0 (hasta dos decimales)',
  notesMissing: 'Ajustaste un precio: las observaciones son obligatorias para justificarlo',
  notQuoted: 'La cotización no está en Cotizado: no admite una orden de compra.',
  generic: 'Los datos enviados no son válidos.', // (mock)
  fileNameMissing: 'Ingresá el nombre del archivo', // (mock, como la solicitud)
  mimeTypeMissing: 'Ingresá el tipo del archivo', // (mock, como la solicitud)
  sizeMissing: 'Ingresá el tamaño del archivo', // (mock, como la solicitud)
}

/** `AAAA-MM-DD` → `dd/mm/aaaa`, como lo escriben los mensajes del contrato. */
const ddmmyyyy = (date: string) => date.split('-').reverse().join('/')

/** Megabytes con un decimal y coma: "62,4". */
const megabytes = (bytes: number) => (bytes / (1024 * 1024)).toFixed(1).replace('.', ',')

const extensionOfName = (fileName: string) => (fileName.includes('.') ? fileName.split('.').pop()!.toLowerCase() : '')

const isIsoDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** Documentos pedidos con `POST …/purchase-order-documents`, por id, hasta que una orden los usa. */
const purchaseOrderUploads = new Map<
  string,
  { quotationId: number; file: PurchaseOrderDocument; uploadedBytes: number | null; confirmed: boolean }
>()

/** Sesión del ERP, id de la ruta y que la cotización exista. */
function findForPurchaseOrder(request: Request, rawId: unknown): QuotationRow | Response {
  const caller = authorize(request, PURCHASE_ORDER_ROLES)
  if (caller instanceof Response) return caller
  const id = readId(request, rawId)
  if (id instanceof Response) return id
  return findQuotationRow(id) ?? notFound(request)
}

/** `409` si la cotización no admite la orden: no está Cotizada, o su oferta ya venció (D-117). */
function notAwardable(request: Request, row: QuotationRow): Response | null {
  if (row.status !== 'QUOTED') return apiError(request, 409, PO_MESSAGES.notQuoted, { code: 'QUOTATION_NOT_QUOTED' })
  if (row.expiresAt && row.expiresAt < todayInCordoba()) {
    return apiError(
      request,
      409,
      `La oferta de ${quotationCode(row)} venció el ${ddmmyyyy(row.expiresAt)} y no puede adjudicarse. Si el cliente sigue interesado, el Encargado de Cotización puede recotizarla.`,
      { code: 'QUOTATION_EXPIRED' },
    )
  }
  return null
}

function validateDocumentRequest(body: Partial<PurchaseOrderDocumentInput>): FieldError[] {
  const fileName = typeof body.fileName === 'string' ? body.fileName.trim() : ''
  if (!fileName) return [{ field: 'fileName', message: PO_MESSAGES.fileNameMissing }]
  if (typeof body.mimeType !== 'string' || !body.mimeType.trim()) {
    return [{ field: 'mimeType', message: PO_MESSAGES.mimeTypeMissing }]
  }
  if (typeof body.sizeBytes !== 'number') return [{ field: 'sizeBytes', message: PO_MESSAGES.sizeMissing }]
  if (fileName.length > 255) return [{ field: 'fileName', message: PO_MESSAGES.generic }]
  if (!PURCHASE_ORDER_EXTENSIONS.includes(extensionOfName(fileName))) {
    return [{ field: 'fileName', message: `«${fileName}» no es un formato admitido: subí un PDF, XLSX, JPG o PNG.` }]
  }
  if (body.sizeBytes <= 0) return [{ field: 'sizeBytes', message: PO_MESSAGES.generic }]
  if (body.sizeBytes > MAX_DOCUMENT_BYTES) {
    return [{ field: 'sizeBytes', message: `«${fileName}» pesa ${megabytes(body.sizeBytes)} MB: el máximo es 50 MB.` }]
  }
  return []
}

/** Lo que se valida sin mirar la cotización (§3.16, `400`). */
function validatePurchaseOrderBody(body: Partial<PurchaseOrderCreate>): FieldError[] {
  const errors: FieldError[] = []
  const formal = body.type === 'FORMAL'
  if (body.type !== 'FORMAL' && body.type !== 'INFORMAL') errors.push({ field: 'type', message: PO_MESSAGES.typeInvalid })

  const number = typeof body.number === 'string' ? body.number.trim() : body.number
  if (formal && !number) errors.push({ field: 'number', message: PO_MESSAGES.numberMissing })
  else if (body.type === 'INFORMAL' && number) errors.push({ field: 'number', message: PO_MESSAGES.numberOnInformal })
  else if (typeof number === 'string' && number.length > MAX_PURCHASE_ORDER_NUMBER) {
    errors.push({ field: 'number', message: PO_MESSAGES.tooLong(MAX_PURCHASE_ORDER_NUMBER) })
  }

  if (isMissing(body.date)) errors.push({ field: 'date', message: PO_MESSAGES.dateMissing })
  else if (!isIsoDate(body.date)) errors.push({ field: 'date', message: PO_MESSAGES.dateFormat })

  if (formal && isMissing(body.documentId)) errors.push({ field: 'documentId', message: PO_MESSAGES.documentMissing })

  if (typeof body.notes === 'string' && body.notes.trim().length > MAX_PURCHASE_ORDER_NOTES) {
    errors.push({ field: 'notes', message: PO_MESSAGES.tooLong(MAX_PURCHASE_ORDER_NOTES) })
  }

  if (!Array.isArray(body.items) || body.items.length === 0) errors.push({ field: 'items', message: PO_MESSAGES.itemsMissing })
  else {
    body.items.forEach((it, index) => {
      // Mayor a 0 y con hasta dos decimales (escenario 11).
      if (!isValidRate(it.agreedUnitPrice)) {
        errors.push({ field: `items[${index}].agreedUnitPrice`, message: PO_MESSAGES.priceInvalid })
      }
    })
  }
  return errors
}

/** Lo que se valida contra la cotización: fecha, ítems, documento y observaciones. */
function validatePurchaseOrderAgainst(body: PurchaseOrderCreate, row: QuotationRow): FieldError[] {
  const errors: FieldError[] = []
  const quotedAt = row.quotedAt ?? ''
  if (body.date < quotedAt || body.date > todayInCordoba()) {
    errors.push({
      field: 'date',
      message: `La fecha es inválida: tiene que estar entre el ${ddmmyyyy(quotedAt)} (emisión de la cotización) y hoy`,
    })
  }

  // Solo ítems de primer nivel de esta cotización, sin repetir (escenario 6). El error va en la repetición.
  const seen = new Set<number>()
  let adjusted = false
  body.items.forEach(({ itemId, agreedUnitPrice }, index) => {
    const it = row.items.find((candidate) => candidate.id === itemId)
    if (!it || seen.has(itemId)) {
      errors.push({ field: `items[${index}].itemId`, message: PO_MESSAGES.itemInvalid })
    } else if (agreedUnitPrice !== quotedUnitPrice(row, it)) {
      adjusted = true
    }
    seen.add(itemId)
  })

  if (body.documentId) {
    const upload = purchaseOrderUploads.get(body.documentId)
    if (!upload || upload.quotationId !== row.id || !upload.confirmed) {
      errors.push({ field: 'documentId', message: PO_MESSAGES.documentInvalid })
    }
  }

  if (adjusted && blank(body.notes)) errors.push({ field: 'notes', message: PO_MESSAGES.notesMissing })
  return errors
}

const purchaseOrderHandlers = [
  http.post('/api/quotations/:quotationId/purchase-order-documents', async ({ request, params }) => {
    const row = findForPurchaseOrder(request, params.quotationId)
    if (row instanceof Response) return row

    const body = (await request.json()) as Partial<PurchaseOrderDocumentInput>
    const errors = validateDocumentRequest(body)
    if (errors.length > 0) return validationError(request, errors)
    const conflict = notAwardable(request, row)
    if (conflict) return conflict

    const fileName = (body.fileName as string).trim()
    const extension = extensionOfName(fileName)
    const file: PurchaseOrderDocument = {
      id: crypto.randomUUID(),
      type: 'PURCHASE_ORDER',
      category: extension === 'pdf' ? 'TWO_D' : extension === 'xlsx' ? 'OTHER' : 'IMAGE',
      fileName,
      extension,
      sizeBytes: body.sizeBytes as number,
      status: 'PROCESSING',
      thumbnailUrl: null,
      hasPrintable: false,
      partId: null,
    }
    purchaseOrderUploads.set(file.id, { quotationId: row.id, file, uploadedBytes: null, confirmed: false })
    const ticket: PurchaseOrderUploadTicket = {
      file,
      upload: {
        method: 'PUT',
        url: `${MOCK_STORAGE}/purchase-orders/${file.id}/original`,
        headers: { 'Content-Type': (body.mimeType as string).trim() },
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      },
    }
    return HttpResponse.json(ticket, { status: 201 })
  }),

  // El almacenamiento: recibe el original con la URL firmada (sin sesión).
  http.put(`${MOCK_STORAGE}/purchase-orders/:fileId/original`, async ({ request, params }) => {
    const upload = purchaseOrderUploads.get(String(params.fileId))
    if (!upload) return new HttpResponse(null, { status: 403 })
    upload.uploadedBytes = (await request.arrayBuffer()).byteLength
    return new HttpResponse(null, { status: 200 })
  }),

  // Confirmar dos veces responde el estado actual. Un XLSX no tiene vista previa.
  http.post('/api/quotations/:quotationId/purchase-order-documents/:fileId/confirm', ({ request, params }) => {
    const row = findForPurchaseOrder(request, params.quotationId)
    if (row instanceof Response) return row

    const fileId = String(params.fileId)
    const upload = purchaseOrderUploads.get(fileId)
    if (!upload || upload.quotationId !== row.id) {
      return apiError(request, 404, 'No encontramos el archivo.', { code: 'FILE_NOT_FOUND' })
    }
    if (upload.confirmed) return HttpResponse.json(upload.file)
    if (upload.uploadedBytes === null) {
      return apiError(request, 409, 'El archivo todavía no se subió.', { code: 'FILE_NOT_UPLOADED' })
    }
    if (upload.uploadedBytes !== upload.file.sizeBytes || upload.uploadedBytes > MAX_DOCUMENT_BYTES) {
      purchaseOrderUploads.delete(fileId)
      return apiError(request, 422, 'El archivo subido no tiene el tamaño declarado.', { code: 'FILE_SIZE_MISMATCH' })
    }
    upload.confirmed = true
    if (upload.file.extension === 'xlsx') upload.file.status = 'NO_PREVIEW'
    filesDb.purchaseOrderDocuments.set(fileId, upload.file)
    return HttpResponse.json(upload.file)
  }),

  // El contrato no fija qué error gana si coinciden varios; el orden es el del
  // backend (comentario de DTC-10 en Jira): el mock valida el cuerpo, después que la cotización exista, lo
  // que depende de ella (fecha, ítems, documento, observaciones) y al final
  // que admita la orden (`409`).
  http.post('/api/quotations/:quotationId/purchase-order', async ({ request, params }) => {
    const caller = authorize(request, PURCHASE_ORDER_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id

    const body = (await request.json()) as Partial<PurchaseOrderCreate>
    const errors = validatePurchaseOrderBody(body)
    if (errors.length > 0) return validationError(request, errors)

    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    const valid = body as PurchaseOrderCreate
    const rowErrors = validatePurchaseOrderAgainst(valid, row)
    if (rowErrors.length > 0) return validationError(request, rowErrors)
    const conflict = notAwardable(request, row)
    if (conflict) return conflict

    // Escenario 22: la transacción falla y no cambia nada.
    if (localStorage.getItem(MOCK_PURCHASE_ORDER_FAILURE_KEY) !== null) {
      return apiError(request, 500, 'Ocurrió un error inesperado.', { code: 'INTERNAL_SERVER_ERROR' })
    }

    const document = valid.documentId ? purchaseOrderUploads.get(valid.documentId)!.file : null
    if (valid.documentId) purchaseOrderUploads.delete(valid.documentId)
    registerPurchaseOrder(row, {
      type: valid.type,
      number: valid.type === 'FORMAL' ? (valid.number as string).trim() : null,
      date: valid.date,
      document,
      notes: cleanNotes(valid.notes),
      items: valid.items,
      userId: caller.userId,
      registeredAt: new Date().toISOString(),
    })
    return HttpResponse.json(toQuotation(row, seesBreakdown(caller)), { status: 201 })
  }),
  // Informe de la cotización (CU-20, §3.12). El contrato no fija qué error gana si
  // coinciden varios (duda 5 de HU-20): el mock valida el cuerpo, después que la
  // cotización exista y al final que esté emitida. El PDF es siempre el mismo.
  http.post('/api/quotations/:quotationId/report', async ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id

    const body = (await request.json().catch(() => ({}))) as { components?: unknown; discounts?: unknown }
    const errors: FieldError[] = []
    if (body.components !== undefined && body.components !== null && !REPORT_COMPONENTS.includes(body.components as string)) {
      errors.push({ field: 'components', message: REPORT_MESSAGES.invalidOption })
    }
    if (isMissing(body.discounts)) errors.push({ field: 'discounts', message: REPORT_MESSAGES.discountsMissing })
    else if (!REPORT_DISCOUNTS.includes(body.discounts as string)) {
      errors.push({ field: 'discounts', message: REPORT_MESSAGES.invalidOption })
    } else if (body.components === 'WITH_PRICE' && body.discounts === 'INCLUDED') {
      errors.push({ field: 'discounts', message: REPORT_MESSAGES.discountsRequired })
    }
    if (errors.length > 0) return validationError(request, errors)

    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    if (row.status === 'DRAFT') {
      return apiError(request, 409, 'La cotización está en borrador: emitila para generar el informe.', {
        code: 'QUOTATION_NOT_ISSUED',
      })
    }

    // Escenarios 29 y 30: el servicio de PDF no responde; la cotización no cambia.
    if (localStorage.getItem(MOCK_REPORT_FAILURE_KEY) !== null) {
      return apiError(request, 502, 'No se pudo generar el PDF del informe. No se guardó ningún cambio: intentá de nuevo.', {
        code: 'REPORT_GENERATION_FAILED',
      })
    }

    return HttpResponse.json({
      fileName: `Cotización ${quotationCode(row)} - Tornería Castro.pdf`,
      ...signedUrl(reportSamplePdf, 3600),
    })
  }),
]

// ── Consulta (CU-15) ───────────────────────────────────────────────────

const STATUSES: QuotationStatus[] = ['DRAFT', 'QUOTED', 'EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED']

/** Número de plano o código interno sin mayúsculas, acentos, espacios ni guiones (escenarios 4 y 5). */
const planText = (value: string | null) => comparable(value ?? '').replace(/[\s-]/g, '')

/** Entero positivo de la query, o `null` si viene mal. `undefined` si no viene. */
function readPositiveInt(params: URLSearchParams, name: string): number | null | undefined {
  const raw = params.get(name)
  if (raw === null || raw === '') return undefined
  const value = Number(raw)
  return Number.isInteger(value) && value >= 1 ? value : null
}

interface ListFilters {
  factoryId?: number
  managerId?: number
  drawing: string
  status?: QuotationStatus
  responsibleId?: number
  search: string
  requestDateFrom?: string
  requestDateTo?: string
}

/** Los filtros de `GET /quotations`, o los errores de los parámetros que no son válidos (400). */
function readListFilters(params: URLSearchParams): ListFilters | FieldError[] {
  const errors: FieldError[] = []
  const integer = (name: string) => {
    const value = readPositiveInt(params, name)
    if (value === null) errors.push({ field: name, message: MESSAGES.positiveInteger })
    return value ?? undefined
  }
  const factoryId = integer('factoryId')
  const managerId = integer('managerId')
  const responsibleId = integer('responsibleId')
  if (managerId !== undefined && factoryId === undefined) {
    errors.push({ field: 'managerId', message: MESSAGES.managerWithoutFactory })
  }

  const drawing = params.get('drawing')?.trim() ?? ''
  if (drawing.length > 60) errors.push({ field: 'drawing', message: MESSAGES.tooLong(60) })
  const search = params.get('search')?.trim() ?? ''
  if (search.length > 120) errors.push({ field: 'search', message: MESSAGES.tooLong(120) })

  const rawStatus = params.get('status')
  const status = rawStatus ? (rawStatus as QuotationStatus) : undefined
  if (rawStatus && !STATUSES.includes(status!)) errors.push({ field: 'status', message: MESSAGES.invalidStatus })

  const date = (name: string) => {
    const value = params.get(name)
    if (!value) return undefined
    if (!isIsoDate(value)) errors.push({ field: name, message: MESSAGES.invalidDate })
    return value
  }
  const requestDateFrom = date('requestDateFrom')
  const requestDateTo = date('requestDateTo')
  if (requestDateFrom && requestDateTo && isIsoDate(requestDateFrom) && isIsoDate(requestDateTo) && requestDateFrom > requestDateTo) {
    errors.push({ field: 'requestDateTo', message: MESSAGES.invertedRange })
  }

  if (errors.length > 0) return errors
  return { factoryId, managerId, drawing, status, responsibleId, search, requestDateFrom, requestDateTo }
}

/** Si la cotización cumple todos los filtros que vinieron (se combinan, escenario 11). */
function matchesFilters(row: QuotationRow, f: ListFilters): boolean {
  const request = findRequestRow(row.requestId)
  if (!request) return false
  if (f.factoryId !== undefined && request.factory.id !== String(f.factoryId)) return false
  if (f.managerId !== undefined && request.manager.id !== String(f.managerId)) return false
  if (f.status && row.status !== f.status) return false
  if (f.responsibleId !== undefined && row.responsibleUserId !== f.responsibleId) return false
  if (f.search && !containsText(request.description, f.search)) return false
  if (f.requestDateFrom && request.requestDate < f.requestDateFrom) return false
  if (f.requestDateTo && request.requestDate > f.requestDateTo) return false
  if (f.drawing) {
    const wanted = planText(f.drawing)
    const found = row.items.some(
      (item) => planText(item.part.drawingNumber).includes(wanted) || planText(item.part.internalCode).includes(wanted),
    )
    if (!found) return false
  }
  return true
}

export const quotationHandlers = [
  ...itemHandlers,
  ...purchaseOrderHandlers,
  http.post('/api/quotations', async ({ request }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller

    const body = (await request.json()) as QuotationCreate
    const errors = validateGeneralData(body, true)
    const requestRow = typeof body.requestId === 'number' ? findRequestRow(body.requestId) : undefined
    if (!requestRow) errors.push({ field: 'requestId', message: MESSAGES.requestNotFound })
    if (errors.length > 0 || !requestRow) return validationError(request, errors)

    const status = requestStatus(requestRow.id)
    if (status === 'CONCLUDED' || status === 'DISMISSED') {
      return apiError(request, 409, 'La solicitud está cerrada: no admite nuevas cotizaciones.', {
        code: 'QUOTATION_REQUEST_CLOSED',
      })
    }

    // El número de orden sigue al último asignado, aunque se haya eliminado (escenario 8).
    requestRow.lastSequence += 1
    const row: QuotationRow = {
      id: quotationsDb.nextId++,
      requestId: requestRow.id,
      sequence: requestRow.lastSequence,
      status: 'DRAFT',
      responsibleUserId: caller.userId,
      currency: body.currency,
      exchangeRate: body.exchangeRate,
      validityDays: body.validityDays,
      notes: cleanNotes(body.notes),
      createdAt: new Date().toISOString(),
      quotedAt: null,
      expiresAt: null,
      items: [],
      commercialConditions: null,
      purchaseOrder: null,
    }
    quotationsDb.quotations.push(row)
    return HttpResponse.json(toQuotation(row, true), { status: 201 })
  }),

  // Consulta (CU-15): incluye los borradores, de la solicitud más reciente a la más vieja.
  http.get('/api/quotations', ({ request }) => {
    const caller = authorize(request, READ_ROLES)
    if (caller instanceof Response) return caller
    const pageParams = readPageOrError(request)
    if (pageParams instanceof Response) return pageParams
    const filters = readListFilters(new URL(request.url).searchParams)
    if (Array.isArray(filters)) {
      return validationError(request, filters, 'Los parámetros de consulta no son válidos.')
    }

    const matching = quotationsDb.quotations
      .filter((row) => matchesFilters(row, filters))
      .map(toListItem)
      .sort(
        (a, b) =>
          b.request.requestDate.localeCompare(a.request.requestDate) ||
          b.request.id - a.request.id ||
          b.id - a.id,
      )
    return HttpResponse.json(paginate(matching, pageParams))
  }),

  // El filtro "Responsable": nombres de quienes crearon alguna cotización (D-66).
  http.get('/api/quotation-responsibles', ({ request }) => {
    const caller = authorize(request, READ_ROLES)
    if (caller instanceof Response) return caller
    return HttpResponse.json({ items: quotationResponsibles() })
  }),

  http.get('/api/quotations/:quotationId', ({ request, params }) => {
    const caller = authorize(request, READ_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id
    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    // Las OT vencidas se marcan demoradas antes de responder, como en el listado de OT.
    runDailyControl()
    return HttpResponse.json(toQuotation(row, seesBreakdown(caller)))
  }),

  // Datos generales de un borrador: no van a ningún historial (RN32) y no
  // recalculan los ítems (RN28).
  http.patch('/api/quotations/:quotationId', async ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id

    const body = (await request.json()) as QuotationUpdate & { currency?: unknown }
    if (Object.values(body).every((value) => value === undefined)) {
      return validationError(request, [], 'Enviá al menos un campo para modificar.')
    }
    const errors = validateGeneralData(body, false)
    if (errors.length > 0) return validationError(request, errors)

    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    if (row.status !== 'DRAFT') return notDraft(request, 'La cotización ya fue emitida: solo se modifica un borrador.')

    if (body.exchangeRate !== undefined) row.exchangeRate = body.exchangeRate
    if (body.validityDays !== undefined) row.validityDays = body.validityDays
    if (body.notes !== undefined) row.notes = cleanNotes(body.notes)
    return HttpResponse.json(toQuotation(row, true))
  }),

  // El número del borrador eliminado no se reutiliza: `lastSequence` de la
  // solicitud no cambia. Si era la única cotización, la solicitud vuelve a
  // Pendiente (su estado se calcula).
  http.delete('/api/quotations/:quotationId', ({ request, params }) => {
    const row = findForWrite(request, params.quotationId)
    if (row instanceof Response) return row
    if (row.status !== 'DRAFT') return notDraft(request, 'La cotización ya fue emitida: solo se eliminan borradores.')

    quotationsDb.quotations = quotationsDb.quotations.filter((q) => q.id !== row.id)
    return new HttpResponse(null, { status: 204 })
  }),

  http.post('/api/quotations/:quotationId/issue', ({ request, params }) => {
    const row = findForWrite(request, params.quotationId)
    if (row instanceof Response) return row
    if (row.status !== 'DRAFT') return notDraft(request, `La cotización ${quotationCode(row)} ya fue emitida.`)

    // Si faltan las dos cosas, responde el de ítems.
    if (row.items.length === 0) {
      return apiError(request, 422, 'La cotización no tiene ítems. Agregá al menos uno para poder emitirla.', {
        code: 'QUOTATION_WITHOUT_ITEMS',
      })
    }
    if (!row.commercialConditions?.paymentTerms.trim()) {
      return apiError(
        request,
        422,
        'Registrá la condición de pago en las condiciones comerciales antes de emitir la cotización.',
        { code: 'PAYMENT_TERMS_REQUIRED' },
      )
    }

    // Fecha de cotización: hoy en Córdoba. Vencimiento: + plazo en días hábiles (RN29).
    const today = todayInCordoba()
    row.status = 'QUOTED'
    row.quotedAt = today
    row.expiresAt = addBusinessDays(today, row.validityDays)
    return HttpResponse.json(toQuotation(row, true))
  }),

  // Condiciones comerciales: reemplazo completo, sin historial (RN32). El
  // contrato no fija qué error gana si coinciden varios (duda 2 de HU-14.3):
  // el mock sigue el orden del PATCH (cuerpo, 404, ítems, 409, 422).
  http.put('/api/quotations/:quotationId/commercial-conditions', async ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id

    const body = (await request.json()) as CommercialConditionsInput
    const errors = validateConditions(body)
    if (errors.length > 0) return validationError(request, errors)

    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    const itemErrors = validateItemDiscounts(body, row)
    if (itemErrors.length > 0) return validationError(request, itemErrors)
    if (row.status !== 'DRAFT') {
      return notDraft(request, 'La cotización ya fue emitida: solo se cargan condiciones en un borrador.')
    }
    if (row.items.length === 0) {
      return apiError(request, 422, 'Las condiciones comerciales se cargan cuando la cotización tiene al menos un ítem.', {
        code: 'QUOTATION_WITHOUT_ITEMS',
      })
    }

    row.commercialConditions = {
      paymentTerms: body.paymentTerms.trim(),
      generalDiscount: body.generalDiscount ? cleanDiscount(body.generalDiscount) : null,
      downPaymentPercentage: body.downPaymentPercentage ?? null,
    }
    const itemDiscounts = body.itemDiscounts ?? []
    row.items.forEach((item) => {
      const discount = itemDiscounts.find((d) => d.itemId === item.id)
      item.discount = discount ? cleanDiscount(discount) : null
    })
    return HttpResponse.json(toQuotation(row, true))
  }),
]
