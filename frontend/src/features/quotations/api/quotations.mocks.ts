import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { apiError, validationError, type FieldError } from '@/shared/mocks/errors'
import { readPathId } from '@/shared/mocks/paging'
import { authorize, type Caller } from '@/shared/mocks/session'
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
import { findRequestRow } from '@/features/requests/api/requests.db'
import type {
  CommercialConditionsInput,
  Discount,
  Part,
  PurchaseOrderCreate,
  PurchaseOrderDocument,
  PurchaseOrderDocumentInput,
  PurchaseOrderUploadTicket,
  QuotationCreate,
  QuotationUpdate,
} from '../types/quotation'
import {
  addBusinessDays,
  findQuotationRow,
  itemTotalCost,
  linkDocuments,
  partInUse,
  quotationCode,
  quotationsDb,
  quotedUnitPrice,
  registerPurchaseOrder,
  requestStatus,
  todayInCordoba,
  toQuotation,
  type ItemRow,
  type QuotationRow,
} from './quotations.db'

/**
 * MSW handlers de cotizaciones (CU-14 Registrar), según el contrato del
 * Sprint 3 (§3.12): crear, ver, modificar los datos generales, eliminar un
 * borrador y emitirlo. Las condiciones comerciales (CU-14.3, §3.14) y el alta,
 * la modificación y la baja de ítems (CU-14.1, §3.13). La orden de compra
 * (CU-23, §3.16): pedido de subida del documento, su `PUT` al almacenamiento,
 * la confirmación y el registro, solo para el `ERP`. El listado
 * (`GET /quotations`) y los responsables son de HU-15.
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

// ── Ítems (CU-14.1, §3.13) ─────────────────────────────────────────────
//
// El orden de las validaciones es el del contrato ("Orden de las
// validaciones" del alta, el PATCH y la baja). Los mensajes marcados "(mock)"
// no están en el contrato; los demás son los del contrato o, para los campos
// de los componentes que el contrato resume con "…", los del prototipo 3.2.

type Body = Record<string, unknown>

const ITEM_MESSAGES = {
  type: 'En este sprint solo se cotizan piezas individuales.',
  descriptionMissing: 'Ingresá la descripción del ítem',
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
}

const SUPPLIER_LABELS = { MATERIAL: 'Material', PROCESS: 'Tercerizado', PAINT: 'Pintura', REPLACEMENT: 'Repuesto' } as const
type SupplierKind = keyof typeof SUPPLIER_LABELS

const COMPONENT_ID_MESSAGES = {
  ownProcesses: 'El ítem no tiene un proceso propio con ese número.',
  outsourcedProcesses: 'El ítem no tiene un proceso tercerizado con ese número.', // (mock)
  spareParts: 'El ítem no tiene un repuesto con ese número.', // (mock)
}

const MAX_QUANTITY = 1_000_000
const MAX_DELIVERY_DAYS = 365
const PART_LIMITS = { drawingNumber: 60, revision: 20, variant: 500, name: 120 }
const PART_MODES = ['EXISTING', 'NEW', 'NEW_REVISION', 'NEW_VARIANT', 'NEW_WITHOUT_DRAWING'] as const

/** Un campo de un componente: cómo se valida y qué dice si falta. */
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

const COMPONENTS = {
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

type ComponentKey = keyof typeof COMPONENTS
type ListKey = 'ownProcesses' | 'outsourcedProcesses' | 'spareParts'
const LIST_KEYS: ListKey[] = ['ownProcesses', 'outsourcedProcesses', 'spareParts']

const isObject = (value: unknown): value is Body => typeof value === 'object' && value !== null && !Array.isArray(value)
const isPositiveInt = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0
const tooLong = (max: number) => `Admite hasta ${max} caracteres` // (mock)

/**
 * Paso 3 del orden: la forma de un componente, sin mirar la base. Con
 * `partial`, solo los campos que llegan (material y pintura en el PATCH).
 */
function checkComponentShape(key: ComponentKey, value: Body, prefix: string, partial: boolean, errors: FieldError[]) {
  const { fields } = COMPONENTS[key]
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

/** Paso 6 del orden: que lo que nombra el componente exista (y el proveedor sea activo y del tipo). */
function checkComponentRefs(key: ComponentKey, value: Body, prefix: string, errors: FieldError[]) {
  const { fields, supplierType } = COMPONENTS[key]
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

/** La forma de `part` en el alta (paso 3). */
function checkPartShape(part: unknown, errors: FieldError[]) {
  if (!isObject(part)) {
    errors.push({ field: 'part', message: ITEM_MESSAGES.partMissing })
    return
  }
  const mode = part.mode as (typeof PART_MODES)[number]
  if (!PART_MODES.includes(mode)) {
    errors.push({ field: 'part.mode', message: ITEM_MESSAGES.partMode })
    return
  }
  if (mode === 'EXISTING') {
    if (!isPositiveInt(part.partId)) errors.push({ field: 'part.partId', message: ITEM_MESSAGES.partIdMissing })
    return
  }
  const blankText = (value: unknown) => typeof value !== 'string' || value.trim() === ''
  if (blankText(part.name)) errors.push({ field: 'part.name', message: ITEM_MESSAGES.partName })
  if (mode !== 'NEW_WITHOUT_DRAWING' && blankText(part.drawingNumber)) {
    errors.push({ field: 'part.drawingNumber', message: ITEM_MESSAGES.partDrawing })
  }
  if (mode === 'NEW_VARIANT' && blankText(part.variant)) {
    errors.push({ field: 'part.variant', message: ITEM_MESSAGES.partVariant })
  }
  for (const [key, max] of Object.entries(PART_LIMITS)) {
    const value = part[key]
    if (typeof value === 'string' && value.trim().length > max) errors.push({ field: `part.${key}`, message: tooLong(max) })
  }
}

/** `description`, `quantity` y `deliveryDays`. Con `partial`, solo los que llegan. */
function checkItemData(body: Body, partial: boolean, errors: FieldError[]) {
  if (!partial || body.description !== undefined) {
    const description = body.description
    if (typeof description !== 'string' || description.trim() === '') {
      errors.push({ field: 'description', message: ITEM_MESSAGES.descriptionMissing })
    } else if (description.trim().length > 300) errors.push({ field: 'description', message: tooLong(300) })
  }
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

/** Las listas de componentes y `documentIds` (forma). */
function checkLists(body: Body, errors: FieldError[]) {
  for (const key of LIST_KEYS) {
    const list = body[key]
    if (list === undefined) continue
    if (!Array.isArray(list)) {
      errors.push({ field: key, message: ITEM_MESSAGES.unknownField })
      continue
    }
    list.forEach((element, index) => {
      const prefix = `${key}[${index}]`
      if (!isObject(element)) errors.push({ field: prefix, message: ITEM_MESSAGES.unknownField })
      else checkComponentShape(key, element, prefix, false, errors)
    })
  }
  const documentIds = body.documentIds
  if (documentIds !== undefined && (!Array.isArray(documentIds) || documentIds.some((id) => typeof id !== 'string'))) {
    errors.push({ field: 'documentIds', message: ITEM_MESSAGES.documents })
  }
}

const ITEM_CREATE_KEYS = [
  'type', 'part', 'description', 'quantity', 'deliveryDays', 'documentIds',
  'material', 'ownProcesses', 'outsourcedProcesses', 'painting', 'spareParts',
]

/** Paso 3 del alta: todo lo que se valida sin mirar la base. */
function checkCreateShape(body: Body): FieldError[] {
  const errors: FieldError[] = []
  for (const extra of Object.keys(body).filter((k) => !ITEM_CREATE_KEYS.includes(k))) {
    errors.push({ field: extra, message: ITEM_MESSAGES.unknownField })
  }
  if (body.type !== 'SINGLE_PART') errors.push({ field: 'type', message: ITEM_MESSAGES.type })
  checkPartShape(body.part, errors)
  checkItemData(body, false, errors)
  if (Array.isArray(body.material)) errors.push({ field: 'material', message: ITEM_MESSAGES.materialList })
  else if (!isObject(body.material)) errors.push({ field: 'material', message: ITEM_MESSAGES.materialMissing })
  else checkComponentShape('material', body.material, 'material', false, errors)
  if (body.painting !== undefined && body.painting !== null) {
    if (!isObject(body.painting)) errors.push({ field: 'painting', message: ITEM_MESSAGES.unknownField })
    else checkComponentShape('painting', body.painting, 'painting', false, errors)
  }
  checkLists(body, errors)
  return errors
}

const PATCH_KEYS = [
  'description', 'quantity', 'deliveryDays', 'documentIds',
  'material', 'ownProcesses', 'outsourcedProcesses', 'painting', 'spareParts',
]

/** Paso 3 del PATCH: además de lo del alta, el cuerpo vacío, `type`, `part` y `material: null`. */
function checkPatchShape(body: Body): FieldError[] {
  const errors: FieldError[] = []
  if (body.type !== undefined) errors.push({ field: 'type', message: ITEM_MESSAGES.locked })
  if (body.part !== undefined) errors.push({ field: 'part', message: ITEM_MESSAGES.locked })
  for (const extra of Object.keys(body).filter((k) => !PATCH_KEYS.includes(k) && k !== 'type' && k !== 'part')) {
    errors.push({ field: extra, message: ITEM_MESSAGES.unknownField })
  }
  checkItemData(body, true, errors)
  if (body.material === null) errors.push({ field: 'material', message: ITEM_MESSAGES.materialMissing })
  else if (Array.isArray(body.material)) errors.push({ field: 'material', message: ITEM_MESSAGES.materialList })
  else if (body.material !== undefined) {
    if (!isObject(body.material)) errors.push({ field: 'material', message: ITEM_MESSAGES.materialMissing })
    else checkComponentShape('material', body.material, 'material', true, errors)
  }
  if (body.painting !== undefined && body.painting !== null) {
    if (!isObject(body.painting)) errors.push({ field: 'painting', message: ITEM_MESSAGES.unknownField })
    else checkComponentShape('painting', body.painting, 'painting', true, errors)
  }
  checkLists(body, errors)
  return errors
}

/** Paso 6: referencias de los componentes y archivos de la solicitud. */
function checkRefs(body: Body, row: QuotationRow, errors: FieldError[]) {
  if (isObject(body.material)) checkComponentRefs('material', body.material, 'material', errors)
  if (isObject(body.painting)) checkComponentRefs('painting', body.painting, 'painting', errors)
  for (const key of LIST_KEYS) {
    ;((body[key] as Body[] | undefined) ?? []).forEach((element, index) =>
      checkComponentRefs(key, element, `${key}[${index}]`, errors),
    )
  }
  // Un archivo que no existe, de otra solicitud o sin confirmar se rechaza igual (§3.13).
  const requestDocuments = findRequestRow(row.requestId)?.documents ?? []
  const documentIds = (body.documentIds as string[] | undefined) ?? []
  if (documentIds.some((id) => !requestDocuments.some((doc) => doc.id === id))) {
    errors.push({ field: 'documentIds', message: ITEM_MESSAGES.documents })
  }
}

/** "P-450 rev. B", "P-450 rev. B (variante)" u "OXY-0001", como en los mensajes del contrato. */
function partLabel(part: Part): string {
  if (!part.drawingNumber) return part.internalCode ?? part.name
  return part.drawingNumber + (part.revision ? ` rev. ${part.revision}` : '')
}

/** Paso 7: un archivo que ya es de otra pieza. */
function fileConflict(request: Request, row: QuotationRow, documentIds: string[], partId: number | null) {
  const documents = findRequestRow(row.requestId)?.documents ?? []
  for (const id of documentIds) {
    const owner = partsDb.fileParts.get(id)
    if (owner === undefined || owner === partId) continue
    const doc = documents.find((d) => d.id === id)!
    const ownerPart = findPartRow(owner)
    const message = `El archivo «${doc.fileName}» ya es de la pieza ${ownerPart ? partLabel(ownerPart) : ''}: no se puede vincular a otra.`
    return apiError(request, 409, message, {
      code: 'FILE_BELONGS_TO_OTHER_PART',
      details: [{ field: 'documentIds', message }],
    })
  }
  return null
}

const factoryOf = (row: QuotationRow) => findRequestRow(row.requestId)!.factory.id

/** Paso 6 de la pieza: la pieza elegida existe y es de la fábrica; la variante tiene su pieza base. */
function checkPartRefs(part: Body, row: QuotationRow, errors: FieldError[]): PartRow | undefined {
  const factoryId = factoryOf(row)
  if (part.mode === 'EXISTING') {
    const found = findPartRow(part.partId as number)
    if (!found) errors.push({ field: 'part.partId', message: ITEM_MESSAGES.partNotFound })
    else if (found.factoryId !== factoryId) errors.push({ field: 'part.partId', message: ITEM_MESSAGES.partOtherFactory })
    return found
  }
  if (part.mode === 'NEW_VARIANT') {
    const base = partsDb.parts.some(
      (p) =>
        p.factoryId === factoryId &&
        samePlanText(p.drawingNumber, part.drawingNumber as string) &&
        samePlanText(p.revision, (part.revision as string | null | undefined) ?? null),
    )
    if (!base) errors.push({ field: 'part.mode', message: ITEM_MESSAGES.variantWithoutBase })
  }
  return undefined
}

/** Paso 7 de la pieza: `PART_ALREADY_EXISTS` o `PART_DRAWING_EXISTS`. */
function partConflict(request: Request, part: Body, row: QuotationRow) {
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
      details: [{ field: 'part.drawingNumber', message: ITEM_MESSAGES.partExists }],
    })
  }
  if (part.mode === 'NEW' && samePlan.length > 0) {
    return apiError(request, 409, ITEM_MESSAGES.drawingExists, {
      code: 'PART_DRAWING_EXISTS',
      details: [{ field: 'part.mode', message: ITEM_MESSAGES.drawingExists }],
    })
  }
  return null
}

const trimmed = (value: unknown) => (typeof value === 'string' ? value.trim() : value)
const supplierRef = (id: number) => ({ id, legalName: findSupplierRow(id)!.legalName })

function toMaterial(body: Body): ItemRow['material'] {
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

function toOwnProcess(body: Body, id: number): ItemRow['ownProcesses'][number] {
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

function toOutsourced(body: Body, id: number): ItemRow['outsourcedProcesses'][number] {
  return {
    id,
    name: trimmed(body.name) as string,
    description: trimmed(body.description) as string,
    supplier: supplierRef(body.supplierId as number),
    totalCost: body.totalCost as number,
  }
}

function toPainting(body: Body): NonNullable<ItemRow['painting']> {
  return {
    paintType: trimmed(body.paintType) as string,
    supplier: supplierRef(body.supplierId as number),
    liters: body.liters as number,
    pricePerLiter: body.pricePerLiter as number,
    hoursPerUnit: body.hoursPerUnit as number,
    hourlyRate: body.hourlyRate as number,
  }
}

function toSparePart(body: Body, id: number): ItemRow['spareParts'][number] {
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
 * La lista completa que tiene que quedar (D-95): con `id` modifica ese
 * componente, sin `id` es nuevo y toma el número siguiente; los que no
 * figuran se eliminan. Los números no se reutilizan.
 */
function mergeList<K extends ListKey>(key: K, list: Body[], it: ItemRow): ItemRow[K] {
  let last = it.lastComponentIds[key]
  const merged = list.map((element) => {
    const id = isPositiveInt(element.id) ? element.id : ++last
    return BUILDERS[key](element, id)
  }) as ItemRow[K]
  it.lastComponentIds[key] = last
  return merged
}

const documentNames = (row: QuotationRow, ids: string[]) => {
  const documents = findRequestRow(row.requestId)?.documents ?? []
  return ids.map((id) => documents.find((d) => d.id === id)!.fileName)
}

function withoutCost(request: Request) {
  return apiError(request, 422, ITEM_MESSAGES.withoutCost, { code: 'ITEM_WITHOUT_COST' })
}

function readItemId(request: Request, raw: unknown) {
  return readPathId(request, raw, 'itemId', 'El identificador del ítem no es válido.')
}

function itemNotFound(request: Request) {
  return apiError(request, 404, ITEM_MESSAGES.itemNotFound, { code: 'QUOTATION_ITEM_NOT_FOUND' })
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
    const shapeErrors = checkCreateShape(body)
    if (shapeErrors.length > 0) return validationError(request, shapeErrors)

    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    if (row.status !== 'DRAFT') return notDraft(request, 'La cotización ya fue emitida: solo se cargan ítems en un borrador.')

    const part = body.part as Body
    const refErrors: FieldError[] = []
    const existing = checkPartRefs(part, row, refErrors)
    checkRefs(body, row, refErrors)
    if (refErrors.length > 0) return validationError(request, refErrors)

    // Si coinciden, gana el conflicto de la pieza (§3.13, paso 7).
    const conflict = partConflict(request, part, row)
    if (conflict) return conflict
    const documentIds = (body.documentIds as string[] | undefined) ?? []
    const files = fileConflict(request, row, documentIds, existing?.id ?? null)
    if (files) return files

    const lists = {
      ownProcesses: ((body.ownProcesses as Body[] | undefined) ?? []).map((p, i) => toOwnProcess(p, i + 1)),
      outsourcedProcesses: ((body.outsourcedProcesses as Body[] | undefined) ?? []).map((p, i) => toOutsourced(p, i + 1)),
      spareParts: ((body.spareParts as Body[] | undefined) ?? []).map((p, i) => toSparePart(p, i + 1)),
    }
    const candidate = {
      quantity: body.quantity as number,
      material: toMaterial(body.material as Body),
      painting: isObject(body.painting) ? toPainting(body.painting) : null,
      ...lists,
    }
    if (itemTotalCost(candidate) === 0) return withoutCost(request)

    const partRow = existing ?? createPart(part, row)
    const it: ItemRow = {
      id: quotationsDb.nextItemId++,
      part: toPart(partRow),
      description: (body.description as string).trim(),
      deliveryDays: body.deliveryDays as number,
      documentNames: documentNames(row, documentIds),
      ...candidate,
      lastComponentIds: {
        ownProcesses: lists.ownProcesses.length,
        outsourcedProcesses: lists.outsourcedProcesses.length,
        spareParts: lists.spareParts.length,
      },
      discount: null,
      // La carga de conjuntos y reparaciones es de HU-14.2.
      type: 'SINGLE_PART',
      components: [],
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
    const shapeErrors = checkPatchShape(body)
    if (shapeErrors.length > 0) return validationError(request, shapeErrors)

    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    const it = row.items.find((candidate) => candidate.id === itemId)
    if (!it) return itemNotFound(request)
    if (row.status !== 'DRAFT') return notDraft(request, 'La cotización ya fue emitida: solo se modifican ítems de un borrador.')

    const refErrors: FieldError[] = []
    checkRefs(body, row, refErrors)
    for (const key of LIST_KEYS) {
      ;((body[key] as Body[] | undefined) ?? []).forEach((element, index) => {
        if (isPositiveInt(element.id) && !it[key].some((component) => component.id === element.id)) {
          refErrors.push({ field: `${key}[${index}].id`, message: COMPONENT_ID_MESSAGES[key] })
        }
      })
    }
    // Pintura nueva: tiene que traer todos sus campos, como en el alta (paso 6).
    if (isObject(body.painting) && !it.painting) checkComponentShape('painting', body.painting, 'painting', false, refErrors)
    if (refErrors.length > 0) return validationError(request, refErrors)

    const documentIds = body.documentIds as string[] | undefined
    if (documentIds) {
      const files = fileConflict(request, row, documentIds, it.part.id)
      if (files) return files
    }

    // Se arma el ítem modificado aparte: todo el PATCH se aplica junto o nada.
    const next: ItemRow = { ...it, lastComponentIds: { ...it.lastComponentIds } }
    if (body.description !== undefined) next.description = (body.description as string).trim()
    if (body.quantity !== undefined) next.quantity = body.quantity as number
    if (body.deliveryDays !== undefined) next.deliveryDays = body.deliveryDays as number
    if (isObject(body.material)) next.material = toMaterial({ ...materialBody(it), ...body.material })
    if (body.painting === null) next.painting = null
    else if (isObject(body.painting)) next.painting = toPainting({ ...paintingBody(it), ...body.painting })
    for (const key of LIST_KEYS) {
      const list = body[key] as Body[] | undefined
      if (list) (next as unknown as Record<ListKey, unknown>)[key] = mergeList(key, list, next)
    }
    if (documentIds) next.documentNames = documentNames(row, documentIds)
    if (itemTotalCost(next) === 0) return withoutCost(request)

    row.items = row.items.map((candidate) => (candidate.id === it.id ? next : candidate))
    linkDocuments(row, next)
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
    const it = row.items.find((candidate) => candidate.id === itemId)
    if (!it) return itemNotFound(request)
    if (row.status !== 'DRAFT') return notDraft(request, 'La cotización ya fue emitida: solo se eliminan ítems de un borrador.')

    // Los demás se renumeran solos (la posición es el orden en la lista).
    row.items = row.items.filter((candidate) => candidate.id !== it.id)
    // Si la pieza no figura en ningún otro ítem, se elimina y sus archivos quedan sin pieza (RN47).
    if (!partInUse(it.part.id)) {
      partsDb.parts = partsDb.parts.filter((p) => p.id !== it.part.id)
      for (const [fileId, partId] of partsDb.fileParts) if (partId === it.part.id) partsDb.fileParts.delete(fileId)
    }
    return new HttpResponse(null, { status: 204 })
  }),
]

/** El material guardado, con la forma del cuerpo, para completar un PATCH parcial. */
function materialBody(it: ItemRow): Body {
  const { materialId, presentation, unit, supplier: materialSupplier, quantity, unitPrice } = it.material
  return { materialId, presentation, unit, supplierId: materialSupplier.id, quantity, unitPrice }
}

/** La pintura guardada, con la forma del cuerpo, para completar un PATCH parcial. */
function paintingBody(it: ItemRow): Body {
  if (!it.painting) return {}
  const { paintType, supplier: paintSupplier, liters, pricePerLiter, hoursPerUnit, hourlyRate } = it.painting
  return { paintType, supplierId: paintSupplier.id, liters, pricePerLiter, hoursPerUnit, hourlyRate }
}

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

const PURCHASE_ORDER_EXTENSIONS = ['pdf', 'xlsx', 'jpg', 'jpeg', 'png']
const MAX_DOCUMENT_BYTES = 50 * 1024 * 1024
const MAX_PURCHASE_ORDER_NUMBER = 60
const MAX_PURCHASE_ORDER_NOTES = 1000

/** Mensajes del contrato (§3.16). Los marcados "(mock)" no están en el contrato (duda 7 del analista). */
const PO_MESSAGES = {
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
  if (body.type !== 'FORMAL' && body.type !== 'INFORMAL') errors.push({ field: 'type', message: PO_MESSAGES.generic })

  const number = typeof body.number === 'string' ? body.number.trim() : body.number
  if (formal && !number) errors.push({ field: 'number', message: PO_MESSAGES.numberMissing })
  else if (body.type === 'INFORMAL' && number) errors.push({ field: 'number', message: PO_MESSAGES.numberOnInformal })
  else if (typeof number === 'string' && number.length > MAX_PURCHASE_ORDER_NUMBER) {
    errors.push({ field: 'number', message: PO_MESSAGES.generic })
  }

  if (isMissing(body.date)) errors.push({ field: 'date', message: PO_MESSAGES.dateMissing })
  else if (!isIsoDate(body.date)) errors.push({ field: 'date', message: PO_MESSAGES.generic })

  if (formal && isMissing(body.documentId)) errors.push({ field: 'documentId', message: PO_MESSAGES.documentMissing })

  if (typeof body.notes === 'string' && body.notes.trim().length > MAX_PURCHASE_ORDER_NOTES) {
    errors.push({ field: 'notes', message: PO_MESSAGES.generic })
  }

  if (!Array.isArray(body.items)) errors.push({ field: 'items', message: PO_MESSAGES.generic })
  else if (body.items.length === 0) errors.push({ field: 'items', message: PO_MESSAGES.itemsMissing })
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
    return HttpResponse.json(upload.file)
  }),

  // El contrato no fija qué error gana si coinciden varios (duda 10 del
  // analista): el mock valida el cuerpo, después que la cotización exista, lo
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
]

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

  http.get('/api/quotations/:quotationId', ({ request, params }) => {
    const caller = authorize(request, READ_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id
    const row = findQuotationRow(id)
    if (!row) return notFound(request)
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
