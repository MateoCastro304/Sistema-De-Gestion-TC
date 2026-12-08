import type { ItemPart, Part } from '@/features/parts'
import type { PersonName, QuotationRequestStatus, RequestDocument } from '@/features/requests'

/**
 * Cotización (CU-14 Registrar), con la forma del contrato del Sprint 3
 * (§3.12 a §3.14). Los importes los calcula el backend: la pantalla los
 * muestra tal como llegan.
 */

export type { PersonName }

/** `QuotationStatus`. En este sprint solo se llega a `DRAFT` y `QUOTED`. */
export type QuotationStatus = 'DRAFT' | 'QUOTED' | 'EXPIRED' | 'AWARDED' | 'PARTIALLY_AWARDED'

/** `Currency`: se elige al crearla y no cambia (RN28). */
export type Currency = 'ARS' | 'USD'

/** `MeasureUnit`: en qué se expresan la cantidad y el precio del material. */
export type MeasureUnit = 'KG' | 'M'

export interface SupplierRef {
  id: number
  legalName: string
}

/** La pieza del ítem (§3.13): es de la feature de piezas. */
export type { ItemPart, Part }

export interface ItemMaterial {
  materialId: number
  name: string
  quality: string
  presentation: string
  unit: MeasureUnit
  supplier: SupplierRef
  quantity: number
  unitPrice: number
  cost: number
}

export interface OwnProcess {
  id: number
  processTypeId: number
  processTypeName: string
  description: string
  hoursPerUnit: number
  hourlyRate: number
  costPerUnit: number
}

export interface OutsourcedProcess {
  id: number
  name: string
  description: string
  supplier: SupplierRef
  totalCost: number
}

export interface Painting {
  paintType: string
  supplier: SupplierRef
  liters: number
  pricePerLiter: number
  supplyCost: number
  hoursPerUnit: number
  hourlyRate: number
  laborCostPerUnit: number
}

export interface SparePart {
  id: number
  description: string
  supplier: SupplierRef
  quantityPerUnit: number
  unitPrice: number
  costPerUnit: number
}

export interface Discount {
  percentage: number
  reason: string
}

/**
 * Un ítem. El desglose de costos (`material` a `costs`) solo viaja para el
 * Encargado de Cotización: para el Encargado de Recepción esos campos no
 * están en la respuesta (D-65).
 */
export interface QuotationItem {
  id: number
  position: number
  type: 'SINGLE_PART' | 'ASSEMBLY' | 'REPAIR'
  /** La pieza, con cuántos otros ítems la tienen (D-97). */
  part: ItemPart
  description: string
  quantity: number
  deliveryDays: number
  /** Archivos de la solicitud vinculados al ítem (recurso archivo, §3.15). */
  documents: RequestDocument[]
  material?: ItemMaterial
  ownProcesses?: OwnProcess[]
  outsourcedProcesses?: OutsourcedProcess[]
  painting?: Painting | null
  spareParts?: SparePart[]
  costs?: { batchCost: number; unitCost: number; totalCost: number }
  discount: Discount | null
  generalDiscountAmount: number
  itemDiscountAmount: number
  grossUnitPrice: number
  grossTotalPrice: number
  unitPrice: number
  totalPrice: number
}

export interface CommercialConditions {
  paymentTerms: string
  generalDiscount: Discount | null
  downPaymentPercentage: number | null
}

export interface QuotationTotals {
  subtotal: number
  generalDiscountAmount: number
  itemDiscountsAmount: number
  discountTotal: number
  /** `0` sin ítems. */
  finalPrice: number
  downPaymentAmount: number | null
}

/** Resumen de la solicitud que viaja con la cotización. */
export interface QuotationRequestSummary {
  id: number
  code: string
  status: QuotationRequestStatus
  requestDate: string
  customerReference: string | null
  description: string
  manager: { factoryId: string; id: string; firstName: string; lastName: string }
  factory: { id: string; legalName: string; code: string; paymentTerms: string | null }
  assignee: PersonName
}

export interface Quotation {
  id: number
  /** `COT-120-1` (RN04). */
  code: string
  /** Número de orden dentro de la solicitud. Nunca se reutiliza. */
  sequence: number
  status: QuotationStatus
  request: QuotationRequestSummary
  /** El EC que la creó; puede no ser el asignado a la solicitud (RN48). */
  responsible: PersonName
  currency: Currency
  /** "Valor del dólar": pesos por dólar, con dos decimales. */
  exchangeRate: number
  /** "Plazo de validez", en días hábiles. */
  validityDays: number
  notes: string | null
  createdAt: string
  /** `AAAA-MM-DD`; `null` en `DRAFT`. */
  quotedAt: string | null
  /** `AAAA-MM-DD`; `null` en `DRAFT`. */
  expiresAt: string | null
  /** Solo en `DRAFT`: el vencimiento si se emitiera hoy. */
  projectedExpiresAt: string | null
  items: QuotationItem[]
  commercialConditions: CommercialConditions | null
  totals: QuotationTotals
}

/** Cuerpo de `POST /quotations`. */
export interface QuotationCreate {
  requestId: number
  currency: Currency
  exchangeRate: number
  validityDays: number
  notes?: string | null
}

export interface ItemDiscountInput extends Discount {
  itemId: number
}

/**
 * Cuerpo de `PUT /quotations/{id}/commercial-conditions` (§3.14). Es un
 * reemplazo completo: lo que no viaja queda sin descuento o sin seña.
 */
export interface CommercialConditionsInput {
  paymentTerms: string
  generalDiscount?: Discount | null
  itemDiscounts?: ItemDiscountInput[]
  downPaymentPercentage?: number | null
}

/** Cuerpo de `PATCH /quotations/{id}`: al menos uno. La moneda no se modifica. */
export type QuotationUpdate = Partial<Pick<QuotationCreate, 'exchangeRate' | 'validityDays' | 'notes'>>

// ── Ítems: cuerpos de alta y modificación (§3.13) ───────────────────────

/** `PartMode`: cómo se identifica la pieza al dar de alta el ítem. */
export type PartMode = 'EXISTING' | 'NEW' | 'NEW_REVISION' | 'NEW_VARIANT' | 'NEW_WITHOUT_DRAWING'

/** `part` del alta, según `mode`. En `EXISTING` no viaja el nombre. */
export type PartInput =
  | { mode: 'EXISTING'; partId: number }
  | { mode: 'NEW' | 'NEW_REVISION'; drawingNumber: string; revision?: string | null; name: string }
  | { mode: 'NEW_VARIANT'; drawingNumber: string; revision?: string | null; variant: string; name: string }
  | { mode: 'NEW_WITHOUT_DRAWING'; name: string }

export interface MaterialInput {
  materialId: number
  presentation: string
  unit: MeasureUnit
  supplierId: number
  quantity: number
  unitPrice: number
}

/** En el `PATCH`, con `id` modifica ese componente; sin `id` es uno nuevo. */
export interface OwnProcessInput {
  id?: number
  processTypeId: number
  description: string
  hoursPerUnit: number
  hourlyRate: number
}

export interface OutsourcedProcessInput {
  id?: number
  name: string
  description: string
  supplierId: number
  totalCost: number
}

export interface PaintingInput {
  paintType: string
  supplierId: number
  liters: number
  pricePerLiter: number
  hoursPerUnit: number
  hourlyRate: number
}

export interface SparePartInput {
  id?: number
  description: string
  supplierId: number
  quantityPerUnit: number
  unitPrice: number
}

/** Cuerpo de `POST /quotations/{id}/items`. Solo `SINGLE_PART` en este sprint. */
export interface ItemCreate {
  type: 'SINGLE_PART'
  part: PartInput
  description: string
  quantity: number
  deliveryDays: number
  /** Archivos de la solicitud de esta cotización; quedan asociados a la pieza. */
  documentIds?: string[]
  material: MaterialInput
  ownProcesses?: OwnProcessInput[]
  outsourcedProcesses?: OutsourcedProcessInput[]
  painting?: PaintingInput | null
  spareParts?: SparePartInput[]
}

/**
 * Cuerpo de `PATCH /quotations/{id}/items/{itemId}`: al menos un campo.
 * `type` y `part` no se modifican. Las listas son la lista completa que tiene
 * que quedar; `painting: null` quita la pintura.
 */
export type ItemUpdate = Partial<
  Pick<ItemCreate, 'description' | 'quantity' | 'deliveryDays' | 'documentIds' | 'ownProcesses' | 'outsourcedProcesses' | 'spareParts'>
> & {
  material?: Partial<MaterialInput>
  painting?: Partial<PaintingInput> | null
}
