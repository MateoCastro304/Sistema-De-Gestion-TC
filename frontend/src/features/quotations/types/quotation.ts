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

/** La pieza del ítem (§3.13). */
export interface Part {
  id: number
  drawingNumber: string | null
  revision: string | null
  variant: string | null
  internalCode: string | null
  name: string
}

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
  part: Part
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
