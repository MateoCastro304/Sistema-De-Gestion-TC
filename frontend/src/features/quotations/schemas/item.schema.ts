import { z } from 'zod'
import { formatMoney, parseMoney } from '@/shared/lib/money'
import type {
  ComponentCreate,
  ComponentUpdate,
  ItemCreate,
  ItemType,
  ItemUpdate,
  MeasureUnit,
  Part,
  PartInput,
  QuotationComponent,
  QuotationItem,
} from '../types/quotation'
import type { ItemBase } from '../utils/itemBase'

/**
 * La carga guiada de un ítem (CU-14.1) y de cada componente de un conjunto o
 * una reparación (CU-14.2): un componente se carga como un ítem, con la misma
 * forma, salvo la cantidad y el plazo (lleva la cantidad por conjunto). Un
 * solo formulario para todos los pasos de cada nivel; cada paso se valida al avanzar con su esquema, como `validarPaso` del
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

/**
 * "Componentes" (CU-14.2): solo en un conjunto o una reparación, después del
 * primero. No está en `ITEM_STEPS`: lleva su propio número, el mismo que usan
 * los errores de la API (`COMPONENTS_ERROR_STEP`).
 */
export const COMPONENTS_STEP = 7

export const isAssemblyType = (type: ItemType) => type === 'ASSEMBLY' || type === 'REPAIR'

/** El orden de los pasos según el tipo (`itOrden` del prototipo): un conjunto suma "Componentes" después del primero. */
export function stepOrder(type: ItemType): number[] {
  const rest = ITEM_STEPS.map((_, step) => step).slice(1)
  return isAssemblyType(type) ? [0, COMPONENTS_STEP, ...rest] : [0, ...rest]
}

/** El nombre de un paso; el primero de un componente es "Pieza y cantidad por conjunto". */
export function stepLabel(step: number, component = false): string {
  if (step === 0 && component) return 'Pieza y cantidad por conjunto'
  if (step === COMPONENTS_STEP) return 'Componentes'
  return ITEM_STEPS[step]
}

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

/**
 * Los valores de un ítem o de un componente (CU-14.2). Un ítem usa
 * `quantity` y `deliveryDays`; un componente, `quantityPerAssembly`.
 */
export interface ItemFormValues {
  /** El número de un componente ya guardado (en la edición); los nuevos no lo tienen. */
  id?: number
  type: ItemType
  documentIds: string[]
  part: PartFormValues
  /**
   * Solo para mostrar: la pieza ya guardada (bloqueada) o la existente que se
   * eligió. No viaja en los cuerpos de la API.
   */
  chosenPart: Part | null
  description: string
  /** El nombre de pieza con el que se precargó la descripción (escenario 5); `''` si no se precargó. */
  prefilledDescription: string
  quantity: string
  deliveryDays: string
  /** "Cantidad por conjunto": solo en un componente. */
  quantityPerAssembly: string
  /** Vacío en una pieza individual. En un conjunto o una reparación el material es opcional. */
  material: MaterialFormValues
  ownProcesses: OwnProcessFormValues[]
  outsourcedProcesses: OutsourcedFormValues[]
  painting: PaintingFormValues | null
  spareParts: SparePartFormValues[]
  /** Los componentes de un conjunto o una reparación, con esta misma forma. */
  components: ItemFormValues[]
  /**
   * Solo para mostrar: la cotización anterior que se usó como base (CU-17), o
   * `null`. Va con los valores, como `f.base` del prototipo, para que siga al
   * volver de un componente y para que cancelar pregunte. No viaja en los
   * cuerpos de la API (D-105: el ítem nuevo no queda vinculado a la base).
   */
  base: ItemBase | null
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
    type: 'SINGLE_PART',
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
    chosenPart: null,
    description: '',
    prefilledDescription: '',
    quantity: '',
    deliveryDays: '',
    quantityPerAssembly: '',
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
    components: [],
    base: null,
  }
}

/** Un componente nuevo: arranca con los archivos del que lo contiene (prototipo; RN47). */
export function emptyComponent(parent: ItemFormValues): ItemFormValues {
  return { ...emptyItem(), documentIds: [...parent.documentIds] }
}

/**
 * Lo que comparten un ítem y un componente guardados, para editarlos: los
 * importes con formato ("1.385,50"), como `itIni` del prototipo. La pieza no
 * se modifica.
 */
function nodeToValues(item: QuotationItem | QuotationComponent): ItemFormValues {
  const money = (value: number) => formatMoney(value)
  const material = item.material
  return {
    ...emptyItem(),
    type: item.type,
    documentIds: item.documents.map((document) => document.id),
    part: { ...emptyItem().part, choice: 'EXISTING', partId: item.part.id },
    chosenPart: item.part,
    description: item.description,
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
    components: (item.components ?? []).map(componentToValues),
  }
}

function componentToValues(component: QuotationComponent): ItemFormValues {
  return { ...nodeToValues(component), id: component.id, quantityPerAssembly: String(component.quantityPerAssembly) }
}

/** Un ítem guardado, para editarlo, con sus componentes en todos los niveles. */
export function itemToValues(item: QuotationItem): ItemFormValues {
  return { ...nodeToValues(item), quantity: String(item.quantity), deliveryDays: String(item.deliveryDays) }
}

/**
 * Un componente de la base (CU-17, escenario 3), como componente nuevo: con su
 * pieza, su descripción, su cantidad por conjunto y sus partidas tal como se
 * cotizaron, sin los números de lo guardado. Los archivos de la base son de
 * otra solicitud: arranca con los del ítem que se carga, como un componente
 * nuevo (RN47).
 */
function baseComponentToValues(component: QuotationComponent, documentIds: string[]): ItemFormValues {
  const values = nodeToValues(component)
  return {
    ...values,
    documentIds: [...documentIds],
    quantityPerAssembly: String(component.quantityPerAssembly),
    ownProcesses: values.ownProcesses.map(({ id: _id, ...process }) => process),
    outsourcedProcesses: values.outsourcedProcesses.map(({ id: _id, ...process }) => process),
    spareParts: values.spareParts.map(({ id: _id, ...sparePart }) => sparePart),
    components: component.components.map((child) => baseComponentToValues(child, documentIds)),
  }
}

/**
 * Lo que se precarga de un ítem de una cotización anterior (CU-17): el tipo, el
 * material, los procesos propios, los tercerizados, la pintura, los repuestos y
 * los componentes en todos los niveles, con los importes tal como se cotizaron
 * (escenario 4). Lo demás queda como estaba en `current`: la pieza que se cotiza
 * (escenario 2), la descripción, los archivos, la cantidad y el plazo, que no se
 * copian (escenario 5). Sin números de partida: todo se registra como nuevo.
 */
export function valuesFromBase(current: ItemFormValues, base: QuotationItem, described: ItemBase): ItemFormValues {
  const copied = baseComponentToValues({ ...base, quantityPerAssembly: 0, effectiveQuantity: 0 }, current.documentIds)
  return {
    ...current,
    base: described,
    type: base.type,
    material: copied.material,
    ownProcesses: copied.ownProcesses,
    outsourcedProcesses: copied.outsourcedProcesses,
    painting: copied.painting,
    spareParts: copied.spareParts,
    components: copied.components,
  }
}

/**
 * "Quitar la base" (CU-17, escenario 10): el ítem sigue sin datos precargados.
 * Vuelve a "Pieza individual", sin componentes ni partidas; la pieza, la
 * descripción, los archivos, la cantidad y el plazo quedan como estaban
 * (prototipo).
 */
export function valuesWithoutBase(current: ItemFormValues): ItemFormValues {
  const empty = emptyItem()
  return {
    ...current,
    base: null,
    type: empty.type,
    material: empty.material,
    ownProcesses: [],
    outsourcedProcesses: [],
    painting: null,
    spareParts: [],
    components: [],
  }
}

// ── Árbol de componentes ───────────────────────────────────────────────

/** Algo con componentes: los valores del formulario o un ítem guardado. */
interface WithComponents {
  components?: WithComponents[]
}

/** Cuántos componentes tiene, en todos los niveles (`contarComps` del prototipo). */
export function countComponents(node: WithComponents): number {
  return (node.components ?? []).reduce((total, component) => total + 1 + countComponents(component), 0)
}

/** El componente en esa ubicación (un índice por nivel, como en los errores de la API), o `null`. */
export function componentAt(values: ItemFormValues, route: number[]): ItemFormValues | null {
  let node: ItemFormValues | undefined = values
  for (const index of route) node = node?.components[index]
  return node ?? null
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
  componentDescription: 'Ingresá la descripción del componente',
  quantityPerAssemblyMissing: 'Ingresá la cantidad por conjunto',
  quantityPerAssemblyInvalid: 'La cantidad por conjunto tiene que ser un número entero mayor a 0',
  quantityMissing: 'Ingresá la cantidad',
  quantityInvalid: 'La cantidad tiene que ser un número entero mayor a 0',
  deliveryMissing: 'Ingresá el plazo de entrega',
  deliveryInvalid: 'El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0',
  materialMissing: 'El material es obligatorio: elegilo de la lista o registrá uno nuevo',
  materialUnknown: (text: string) =>
    `No hay un material «${text}» en el catálogo: elegilo de la lista o registralo como nuevo`,
  withoutComponents: (type: ItemType) =>
    `Un ${type === 'REPAIR' ? 'trabajo de reparación' : 'conjunto'} tiene que tener al menos un componente: agregalo para continuar`,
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

/**
 * Paso 1: "Tipo, pieza y cantidad" o, en un componente, "Pieza y cantidad por
 * conjunto" (sin plazo: es el del conjunto).
 */
export function firstStepSchema(status: PartLookupStatus, component = false) {
  return anyValues.superRefine((values, ctx) => {
    checkPart(values.part, status, ctx)
    if (component) {
      checkRequired(values.description, ['description'], ITEM_MESSAGES.componentDescription, ctx)
      if (blank(values.quantityPerAssembly)) {
        checkRequired('', ['quantityPerAssembly'], ITEM_MESSAGES.quantityPerAssemblyMissing, ctx)
      } else if (parsePositiveInteger(values.quantityPerAssembly) === null) {
        ctx.addIssue({ code: 'custom', path: ['quantityPerAssembly'], message: ITEM_MESSAGES.quantityPerAssemblyInvalid })
      }
      return
    }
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

/** "Componentes": un conjunto o una reparación tiene al menos uno (cada uno se validó al agregarlo). */
export const componentsStepSchema = anyValues.superRefine(({ type, components }, ctx) => {
  if (isAssemblyType(type) && components.length === 0) {
    ctx.addIssue({ code: 'custom', path: ['components'], message: ITEM_MESSAGES.withoutComponents(type) })
  }
})

/** El material sin nada cargado: en un conjunto o una reparación no se valida ni viaja (prototipo). */
export function isMaterialEmpty(material: MaterialFormValues): boolean {
  return (
    material.materialId === null &&
    blank(material.materialText) &&
    blank(material.presentation) &&
    material.unit === '' &&
    material.supplierId === null &&
    blank(material.quantity) &&
    blank(material.unitPrice)
  )
}

/** Paso 2: "Material". Opcional en un conjunto o una reparación; si se empezó a cargar, completo. */
export const materialStepSchema = anyValues.superRefine(({ type, material }, ctx) => {
  if (isAssemblyType(type) && isMaterialEmpty(material)) return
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

/** El esquema de cada paso; "Costos" no tiene campos. */
export function stepSchema(step: number, status: PartLookupStatus, component = false) {
  if (step === COMPONENTS_STEP) return componentsStepSchema
  const schemas = [
    firstStepSchema(status, component),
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

/** Las partidas de costo. El material es `null` si un conjunto o una reparación no lo lleva. */
function costLinesOf(values: ItemFormValues) {
  const { material, painting } = values
  return {
    material:
      isAssemblyType(values.type) && isMaterialEmpty(material)
        ? null
        : {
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

/**
 * Lo que comparten el alta de un ítem y la de un componente: la pieza, los
 * archivos, las partidas y, en un conjunto o una reparación, sus componentes.
 * La pintura y el material viajan solo si se cargaron; las listas vacías no
 * viajan.
 */
function nodeCreate(values: ItemFormValues) {
  const lines = costLinesOf(values)
  return {
    type: values.type,
    part: toPartInput(values.part),
    description: values.description.trim(),
    ...(values.documentIds.length > 0 && { documentIds: values.documentIds }),
    ...(lines.material && { material: lines.material }),
    ...(lines.ownProcesses.length > 0 && { ownProcesses: lines.ownProcesses }),
    ...(lines.outsourcedProcesses.length > 0 && { outsourcedProcesses: lines.outsourcedProcesses }),
    ...(lines.painting && { painting: lines.painting }),
    ...(lines.spareParts.length > 0 && { spareParts: lines.spareParts }),
    ...(isAssemblyType(values.type) && { components: values.components.map(toComponentCreate) }),
  }
}

/** Un componente nuevo, con sus componentes (D-106). */
export function toComponentCreate(values: ItemFormValues): ComponentCreate {
  return { ...nodeCreate(values), quantityPerAssembly: integer(values.quantityPerAssembly) }
}

/** Cuerpo del alta: un conjunto o una reparación viaja con todos sus componentes (D-106). */
export function toItemCreate(values: ItemFormValues): ItemCreate {
  return {
    ...nodeCreate(values),
    quantity: integer(values.quantity),
    deliveryDays: integer(values.deliveryDays),
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Lo que cambió en un ítem o un componente respecto de lo guardado (D-95):
 * el material y la pintura van completos si cambió algo (`null` si se
 * quitaron); las listas, como la lista completa que tiene que quedar.
 */
function nodeChanges(values: ItemFormValues, saved: ItemFormValues) {
  const next = costLinesOf(values)
  const before = costLinesOf(saved)
  const changes: Omit<ItemUpdate, 'quantity' | 'deliveryDays'> = {}
  if (values.description.trim() !== saved.description.trim()) changes.description = values.description.trim()
  if (!same([...values.documentIds].sort(), [...saved.documentIds].sort())) changes.documentIds = values.documentIds
  if (!same(next.material, before.material)) changes.material = next.material
  if (!same(next.painting, before.painting)) changes.painting = next.painting
  if (!same(next.ownProcesses, before.ownProcesses)) changes.ownProcesses = next.ownProcesses
  if (!same(next.outsourcedProcesses, before.outsourcedProcesses)) changes.outsourcedProcesses = next.outsourcedProcesses
  if (!same(next.spareParts, before.spareParts)) changes.spareParts = next.spareParts
  const components = componentsUpdate(values.components, saved.components)
  if (components) changes.components = components
  return changes
}

/**
 * `components` del `PATCH` (D-107, D-124): la lista completa de ese nivel.
 * Un componente guardado viaja con su `id` y solo lo que cambió (`{ id }`
 * solo, si nada); uno nuevo, con la forma del alta. Los que se quitaron no
 * figuran. `null` si la lista no cambió.
 */
function componentsUpdate(list: ItemFormValues[], savedList: ItemFormValues[]): ComponentUpdate[] | null {
  const updates = list.map((component): ComponentUpdate => {
    const saved = component.id === undefined ? undefined : savedList.find((s) => s.id === component.id)
    if (!saved) return toComponentCreate(component)
    const changes = nodeChanges(component, saved)
    const quantityPerAssembly = integer(component.quantityPerAssembly)
    return {
      id: saved.id!,
      ...changes,
      ...(quantityPerAssembly !== integer(saved.quantityPerAssembly) && { quantityPerAssembly }),
    }
  })
  const unchanged =
    list.length === savedList.length &&
    list.every((component, index) => component.id !== undefined && component.id === savedList[index].id) &&
    updates.every((update) => Object.keys(update).length === 1)
  return unchanged ? null : updates
}

/** Cuerpo del `PATCH`: solo lo que cambió respecto de lo guardado, en todos los niveles. `null` si no cambió nada. */
export function toItemUpdate(values: ItemFormValues, saved: ItemFormValues): ItemUpdate | null {
  const update: ItemUpdate = nodeChanges(values, saved)
  if (integer(values.quantity) !== integer(saved.quantity)) update.quantity = integer(values.quantity)
  if (integer(values.deliveryDays) !== integer(saved.deliveryDays)) update.deliveryDays = integer(values.deliveryDays)
  return Object.keys(update).length > 0 ? update : null
}
