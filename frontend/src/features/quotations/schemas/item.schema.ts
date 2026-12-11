import { z } from 'zod'
import { formatMoney, parseMoney } from '@/shared/lib/money'
import type {
  ItemCreate,
  ItemUpdate,
  MeasureUnit,
  PartInput,
  QuotationItem,
} from '../types/quotation'

/**
 * La carga guiada de un ítem (CU-14.1). Un solo formulario para todos los
 * pasos; cada paso se valida al avanzar con su esquema, como `validarPaso` del
 * prototipo 3.2. Los números son texto porque el usuario los escribe con coma
 * decimal; se pasan a número al armar el cuerpo. Los mensajes son los del
 * prototipo y coinciden con los del contrato (§3.13).
 */

// ── Pasos ──────────────────────────────────────────────────────────────

/** Los pasos visibles. El prototipo muestra "Tipo y archivos", "Pieza" y "Cantidad y plazo" como uno solo. */
export const ITEM_STEPS = [
  'Tipo, pieza y cantidad',
  'Material',
  'Procesos propios',
  'Tercerizados',
  'Pintura',
  'Repuestos',
  'Costos',
] as const

export const COSTS_STEP = ITEM_STEPS.length - 1

// ── Valores del formulario ─────────────────────────────────────────────

/** Qué eligió el EC en el bloque "Pieza". `''`: todavía nada (o una pieza nueva con plano). */
export type PartChoice = '' | 'EXISTING' | 'NEW_VARIANT' | 'NEW_REVISION' | 'NEW_WITHOUT_DRAWING'

export interface PartFormValues {
  withDrawing: boolean
  drawingNumber: string
  revision: string
  choice: PartChoice
  /** La pieza existente elegida (con plano o sin plano). */
  partId: number | null
  name: string
  variant: string
  /** El texto del buscador de piezas sin plano. */
  filter: string
}

export interface MaterialFormValues {
  materialId: number | null
  /** Lo escrito en "Material" ("Acero 1045"); si coincide con uno del catálogo, `materialId` lo toma. */
  materialText: string
  presentation: string
  unit: MeasureUnit | ''
  supplierId: number | null
  quantity: string
  unitPrice: string
}

export interface OwnProcessFormValues {
  /** El número del componente, en la edición; los nuevos no lo tienen. */
  id?: number
  processTypeId: number | null
  description: string
  hoursPerUnit: string
  hourlyRate: string
}

export interface OutsourcedFormValues {
  id?: number
  name: string
  description: string
  supplierId: number | null
  totalCost: string
}

export interface PaintingFormValues {
  paintType: string
  supplierId: number | null
  liters: string
  pricePerLiter: string
  hoursPerUnit: string
  hourlyRate: string
}

export interface SparePartFormValues {
  id?: number
  description: string
  supplierId: number | null
  quantityPerUnit: string
  unitPrice: string
}

export interface ItemFormValues {
  documentIds: string[]
  part: PartFormValues
  description: string
  /** El nombre de pieza con el que se precargó la descripción (escenario 5); `''` si no se precargó. */
  prefilledDescription: string
  quantity: string
  deliveryDays: string
  material: MaterialFormValues
  ownProcesses: OwnProcessFormValues[]
  outsourcedProcesses: OutsourcedFormValues[]
  painting: PaintingFormValues | null
  spareParts: SparePartFormValues[]
}

export const emptyOwnProcess = (): OwnProcessFormValues => ({
  processTypeId: null,
  description: '',
  hoursPerUnit: '',
  hourlyRate: '',
})

export const emptyOutsourced = (): OutsourcedFormValues => ({ name: '', description: '', supplierId: null, totalCost: '' })

export const emptyPainting = (): PaintingFormValues => ({
  paintType: '',
  supplierId: null,
  liters: '',
  pricePerLiter: '',
  hoursPerUnit: '',
  hourlyRate: '',
})

export const emptySparePart = (): SparePartFormValues => ({
  description: '',
  supplierId: null,
  quantityPerUnit: '',
  unitPrice: '',
})

export function emptyItem(): ItemFormValues {
  return {
    documentIds: [],
    part: {
      withDrawing: true,
      drawingNumber: '',
      revision: '',
      choice: '',
      partId: null,
      name: '',
      variant: '',
      filter: '',
    },
    description: '',
    prefilledDescription: '',
    quantity: '',
    deliveryDays: '',
    material: {
      materialId: null,
      materialText: '',
      presentation: '',
      unit: '',
      supplierId: null,
      quantity: '',
      unitPrice: '',
    },
    ownProcesses: [],
    outsourcedProcesses: [],
    painting: null,
    spareParts: [],
  }
}

/** Un ítem guardado, para editarlo: los importes con formato ("1.385,50"), como `itIni` del prototipo. */
export function itemToValues(item: QuotationItem): ItemFormValues {
  const money = (value: number) => formatMoney(value)
  const material = item.material
  return {
    ...emptyItem(),
    documentIds: item.documents.map((document) => document.id),
    part: { ...emptyItem().part, choice: 'EXISTING', partId: item.part.id },
    description: item.description,
    quantity: String(item.quantity),
    deliveryDays: String(item.deliveryDays),
    material: material
      ? {
          materialId: material.materialId,
          materialText: `${material.name} ${material.quality}`,
          presentation: material.presentation,
          unit: material.unit,
          supplierId: material.supplier.id,
          quantity: money(material.quantity),
          unitPrice: money(material.unitPrice),
        }
      : emptyItem().material,
    ownProcesses: (item.ownProcesses ?? []).map((process) => ({
      id: process.id,
      processTypeId: process.processTypeId,
      description: process.description,
      hoursPerUnit: money(process.hoursPerUnit),
      hourlyRate: money(process.hourlyRate),
    })),
    outsourcedProcesses: (item.outsourcedProcesses ?? []).map((process) => ({
      id: process.id,
      name: process.name,
      description: process.description,
      supplierId: process.supplier.id,
      totalCost: money(process.totalCost),
    })),
    painting: item.painting
      ? {
          paintType: item.painting.paintType,
          supplierId: item.painting.supplier.id,
          liters: money(item.painting.liters),
          pricePerLiter: money(item.painting.pricePerLiter),
          hoursPerUnit: money(item.painting.hoursPerUnit),
          hourlyRate: money(item.painting.hourlyRate),
        }
      : null,
    spareParts: (item.spareParts ?? []).map((sparePart) => ({
      id: sparePart.id,
      description: sparePart.description,
      supplierId: sparePart.supplier.id,
      quantityPerUnit: money(sparePart.quantityPerUnit),
      unitPrice: money(sparePart.unitPrice),
    })),
  }
}

// ── Validación ─────────────────────────────────────────────────────────

export const ITEM_MESSAGES = {
  positive: 'Tiene que ser un número mayor a 0 (hasta dos decimales)',
  drawingNumber: 'Ingresá el número de plano o indicá que la pieza no tiene plano',
  confirmExact: 'Confirmá si el ítem corresponde a la pieza existente o si es una variante nueva',
  confirmRevision: 'Ese plano ya existe con otra revisión: indicá si es una revisión nueva',
  chooseWithoutDrawing: 'Elegí una pieza sin plano de la fábrica o registrá una nueva',
  partName: 'Ingresá el nombre de la pieza',
  variant: 'Describí en qué se diferencia la variante: sin esa descripción no se puede registrar',
  description: 'Ingresá la descripción del ítem',
  quantityMissing: 'Ingresá la cantidad',
  quantityInvalid: 'La cantidad tiene que ser un número entero mayor a 0',
  deliveryMissing: 'Ingresá el plazo de entrega',
  deliveryInvalid: 'El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0',
  materialMissing: 'El material es obligatorio: elegilo de la lista o registrá uno nuevo',
  materialUnknown: (text: string) =>
    `No hay un material «${text}» en el catálogo: elegilo de la lista o registralo como nuevo`,
}

/**
 * Qué encontró la búsqueda de la pieza (`pzEstado` del prototipo):
 *   - `empty`: con plano, todavía sin número;
 *   - `exact`: hay piezas con ese plano y esa revisión;
 *   - `other`: el plano existe solo con otras revisiones;
 *   - `new`: ninguna pieza de la fábrica tiene ese plano;
 *   - `withoutDrawing`: el EC marcó "Sin número de plano";
 *   - `loading`: la búsqueda todavía no respondió (el servidor valida igual);
 *   - `locked`: edición, la pieza no se modifica.
 */
export type PartLookupStatus = 'empty' | 'exact' | 'other' | 'new' | 'withoutDrawing' | 'loading' | 'locked'

const blank = (text: string) => text.trim() === ''

/** Un entero mayor a 0 escrito por el usuario ("12"), o `null`. */
export function parsePositiveInteger(text: string): number | null {
  const raw = text.trim()
  return /^\d+$/.test(raw) && Number(raw) > 0 ? Number(raw) : null
}

/** Un importe del ítem: falta → el mensaje del campo; inválido o con más de dos decimales → `positive`. */
function checkAmount(value: string, path: (string | number)[], missing: string, ctx: z.RefinementCtx) {
  const parsed = parseMoney(value)
  if (parsed.ok) return
  ctx.addIssue({ code: 'custom', path, message: parsed.problem === 'missing' ? missing : ITEM_MESSAGES.positive })
}

function checkRequired(value: string | number | null, path: (string | number)[], message: string, ctx: z.RefinementCtx) {
  if (value === null || (typeof value === 'string' && blank(value))) ctx.addIssue({ code: 'custom', path, message })
}

const anyValues = z.custom<ItemFormValues>()

/** "Pieza" (con o sin plano). En la edición la pieza no se toca. */
function checkPart(part: PartFormValues, status: PartLookupStatus, ctx: z.RefinementCtx) {
  const issue = (field: keyof PartFormValues, message: string) =>
    ctx.addIssue({ code: 'custom', path: ['part', field], message })
  const needsName = () => blank(part.name) && issue('name', ITEM_MESSAGES.partName)

  if (status === 'locked' || status === 'loading') return
  if (part.withDrawing) {
    if (status === 'empty') return issue('drawingNumber', ITEM_MESSAGES.drawingNumber)
    if (status === 'exact') {
      if (part.choice === 'NEW_VARIANT') {
        if (blank(part.variant)) issue('variant', ITEM_MESSAGES.variant)
        needsName()
      } else if (part.choice !== 'EXISTING' || part.partId === null) issue('choice', ITEM_MESSAGES.confirmExact)
      return
    }
    if (status === 'other') {
      if (part.choice !== 'NEW_REVISION') issue('choice', ITEM_MESSAGES.confirmRevision)
      else needsName()
      return
    }
    needsName()
    return
  }
  if (part.choice === 'NEW_WITHOUT_DRAWING') needsName()
  else if (part.choice !== 'EXISTING' || part.partId === null) issue('choice', ITEM_MESSAGES.chooseWithoutDrawing)
}

/** Paso 1: "Tipo, pieza y cantidad". */
export function firstStepSchema(status: PartLookupStatus) {
  return anyValues.superRefine((values, ctx) => {
    checkPart(values.part, status, ctx)
    checkRequired(values.description, ['description'], ITEM_MESSAGES.description, ctx)
    if (blank(values.quantity)) checkRequired('', ['quantity'], ITEM_MESSAGES.quantityMissing, ctx)
    else if (parsePositiveInteger(values.quantity) === null) {
      ctx.addIssue({ code: 'custom', path: ['quantity'], message: ITEM_MESSAGES.quantityInvalid })
    }
    if (blank(values.deliveryDays)) checkRequired('', ['deliveryDays'], ITEM_MESSAGES.deliveryMissing, ctx)
    else if (parsePositiveInteger(values.deliveryDays) === null) {
      ctx.addIssue({ code: 'custom', path: ['deliveryDays'], message: ITEM_MESSAGES.deliveryInvalid })
    }
  })
}

/** Paso 2: "Material". */
export const materialStepSchema = anyValues.superRefine(({ material }, ctx) => {
  if (material.materialId === null) {
    const text = material.materialText.trim()
    ctx.addIssue({
      code: 'custom',
      path: ['material', 'materialId'],
      message: text ? ITEM_MESSAGES.materialUnknown(text) : ITEM_MESSAGES.materialMissing,
    })
  }
  checkRequired(material.presentation, ['material', 'presentation'], 'Ingresá la presentación', ctx)
  checkRequired(material.unit, ['material', 'unit'], 'Elegí la unidad de medida', ctx)
  checkRequired(material.supplierId, ['material', 'supplierId'], 'Elegí el proveedor', ctx)
  checkAmount(material.quantity, ['material', 'quantity'], 'Ingresá la cantidad', ctx)
  checkAmount(material.unitPrice, ['material', 'unitPrice'], 'Ingresá el precio', ctx)
})

/** Paso 3: "Procesos propios". */
export const ownProcessesStepSchema = anyValues.superRefine(({ ownProcesses }, ctx) => {
  ownProcesses.forEach((process, index) => {
    const path = (field: string) => ['ownProcesses', index, field]
    checkRequired(process.processTypeId, path('processTypeId'), 'Elegí el tipo de proceso', ctx)
    checkRequired(process.description, path('description'), 'Ingresá la descripción', ctx)
    checkAmount(process.hoursPerUnit, path('hoursPerUnit'), 'Ingresá las horas por unidad', ctx)
    checkAmount(process.hourlyRate, path('hourlyRate'), 'Ingresá el costo hora', ctx)
  })
})

/** Paso 4: "Tercerizados". */
export const outsourcedStepSchema = anyValues.superRefine(({ outsourcedProcesses }, ctx) => {
  outsourcedProcesses.forEach((process, index) => {
    const path = (field: string) => ['outsourcedProcesses', index, field]
    checkRequired(process.name, path('name'), 'Ingresá el nombre', ctx)
    checkRequired(process.description, path('description'), 'Ingresá la descripción', ctx)
    checkRequired(process.supplierId, path('supplierId'), 'Elegí el proveedor', ctx)
    checkAmount(process.totalCost, path('totalCost'), 'Ingresá el costo total', ctx)
  })
})

/** Paso 5: "Pintura" (opcional; si se agregó, completa). */
export const paintingStepSchema = anyValues.superRefine(({ painting }, ctx) => {
  if (!painting) return
  const path = (field: string) => ['painting', field]
  checkRequired(painting.paintType, path('paintType'), 'Ingresá el tipo de pintura', ctx)
  checkRequired(painting.supplierId, path('supplierId'), 'Elegí el proveedor', ctx)
  checkAmount(painting.liters, path('liters'), 'Ingresá los litros', ctx)
  checkAmount(painting.pricePerLiter, path('pricePerLiter'), 'Ingresá el precio por litro', ctx)
  checkAmount(painting.hoursPerUnit, path('hoursPerUnit'), 'Ingresá las horas de pintado por unidad', ctx)
  checkAmount(painting.hourlyRate, path('hourlyRate'), 'Ingresá el precio hora', ctx)
})

/** Paso 6: "Repuestos". */
export const sparePartsStepSchema = anyValues.superRefine(({ spareParts }, ctx) => {
  spareParts.forEach((sparePart, index) => {
    const path = (field: string) => ['spareParts', index, field]
    checkRequired(sparePart.description, path('description'), 'Ingresá la descripción', ctx)
    checkRequired(sparePart.supplierId, path('supplierId'), 'Elegí el proveedor', ctx)
    checkAmount(sparePart.quantityPerUnit, path('quantityPerUnit'), 'Ingresá la cantidad por unidad', ctx)
    checkAmount(sparePart.unitPrice, path('unitPrice'), 'Ingresá el precio unitario', ctx)
  })
})

/** El esquema de cada paso visible; "Costos" no tiene campos. */
export function stepSchema(step: number, status: PartLookupStatus) {
  const schemas = [
    firstStepSchema(status),
    materialStepSchema,
    ownProcessesStepSchema,
    outsourcedStepSchema,
    paintingStepSchema,
    sparePartsStepSchema,
  ]
  return schemas[step] ?? null
}

// ── Cuerpos de la API ──────────────────────────────────────────────────

/** Un importe ya validado. */
const amount = (text: string) => {
  const parsed = parseMoney(text)
  return parsed.ok ? parsed.value : 0
}
const integer = (text: string) => parsePositiveInteger(text) ?? 0
const optionalText = (text: string) => (blank(text) ? null : text.trim())

/** `part` del alta, según lo que encontró la búsqueda y lo que eligió el EC. */
export function toPartInput(part: PartFormValues): PartInput {
  if (part.choice === 'EXISTING' && part.partId !== null) return { mode: 'EXISTING', partId: part.partId }
  if (!part.withDrawing) return { mode: 'NEW_WITHOUT_DRAWING', name: part.name.trim() }
  const drawing = { drawingNumber: part.drawingNumber.trim(), revision: optionalText(part.revision), name: part.name.trim() }
  if (part.choice === 'NEW_VARIANT') return { mode: 'NEW_VARIANT', ...drawing, variant: part.variant.trim() }
  return { mode: part.choice === 'NEW_REVISION' ? 'NEW_REVISION' : 'NEW', ...drawing }
}

function componentsOf(values: ItemFormValues) {
  const { material, painting } = values
  return {
    material: {
      materialId: material.materialId ?? 0,
      presentation: material.presentation.trim(),
      unit: material.unit as MeasureUnit,
      supplierId: material.supplierId ?? 0,
      quantity: amount(material.quantity),
      unitPrice: amount(material.unitPrice),
    },
    ownProcesses: values.ownProcesses.map((process) => ({
      ...(process.id !== undefined && { id: process.id }),
      processTypeId: process.processTypeId ?? 0,
      description: process.description.trim(),
      hoursPerUnit: amount(process.hoursPerUnit),
      hourlyRate: amount(process.hourlyRate),
    })),
    outsourcedProcesses: values.outsourcedProcesses.map((process) => ({
      ...(process.id !== undefined && { id: process.id }),
      name: process.name.trim(),
      description: process.description.trim(),
      supplierId: process.supplierId ?? 0,
      totalCost: amount(process.totalCost),
    })),
    painting: painting
      ? {
          paintType: painting.paintType.trim(),
          supplierId: painting.supplierId ?? 0,
          liters: amount(painting.liters),
          pricePerLiter: amount(painting.pricePerLiter),
          hoursPerUnit: amount(painting.hoursPerUnit),
          hourlyRate: amount(painting.hourlyRate),
        }
      : null,
    spareParts: values.spareParts.map((sparePart) => ({
      ...(sparePart.id !== undefined && { id: sparePart.id }),
      description: sparePart.description.trim(),
      supplierId: sparePart.supplierId ?? 0,
      quantityPerUnit: amount(sparePart.quantityPerUnit),
      unitPrice: amount(sparePart.unitPrice),
    })),
  }
}

/** Cuerpo del alta. La pintura viaja solo si se agregó; las listas vacías no viajan. */
export function toItemCreate(values: ItemFormValues): ItemCreate {
  const components = componentsOf(values)
  return {
    type: 'SINGLE_PART',
    part: toPartInput(values.part),
    description: values.description.trim(),
    quantity: integer(values.quantity),
    deliveryDays: integer(values.deliveryDays),
    ...(values.documentIds.length > 0 && { documentIds: values.documentIds }),
    material: components.material,
    ...(components.ownProcesses.length > 0 && { ownProcesses: components.ownProcesses }),
    ...(components.outsourcedProcesses.length > 0 && { outsourcedProcesses: components.outsourcedProcesses }),
    ...(components.painting && { painting: components.painting }),
    ...(components.spareParts.length > 0 && { spareParts: components.spareParts }),
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Cuerpo del `PATCH`: solo lo que cambió respecto de lo guardado (D-95). El
 * material y la pintura van completos si cambió algo; las listas, como la
 * lista completa que tiene que quedar. `null` si no cambió nada.
 */
export function toItemUpdate(values: ItemFormValues, saved: ItemFormValues): ItemUpdate | null {
  const next = componentsOf(values)
  const before = componentsOf(saved)
  const update: ItemUpdate = {}
  if (values.description.trim() !== saved.description.trim()) update.description = values.description.trim()
  if (integer(values.quantity) !== integer(saved.quantity)) update.quantity = integer(values.quantity)
  if (integer(values.deliveryDays) !== integer(saved.deliveryDays)) update.deliveryDays = integer(values.deliveryDays)
  if (!same([...values.documentIds].sort(), [...saved.documentIds].sort())) update.documentIds = values.documentIds
  if (!same(next.material, before.material)) update.material = next.material
  if (!same(next.painting, before.painting)) update.painting = next.painting
  if (!same(next.ownProcesses, before.ownProcesses)) update.ownProcesses = next.ownProcesses
  if (!same(next.outsourcedProcesses, before.outsourcedProcesses)) update.outsourcedProcesses = next.outsourcedProcesses
  if (!same(next.spareParts, before.spareParts)) update.spareParts = next.spareParts
  return Object.keys(update).length > 0 ? update : null
}
