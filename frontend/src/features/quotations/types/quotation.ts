import type { ItemPart, Part } from '@/features/parts'
import type { PersonName, QuotationRequest, QuotationRequestStatus, RequestDocument } from '@/features/requests'
import type { WorkOrderStatus } from '@/domain/workOrders'

/**
 * Cotización (CU-14 Registrar), con la forma del contrato vigente (§3.12 a
 * §3.14), y su orden de compra (CU-23, §3.16). Los importes los calcula el
 * backend: la pantalla los muestra tal como llegan.
 */

export type { PersonName }

/** `QuotationStatus`. La orden de compra la lleva a `AWARDED` o `PARTIALLY_AWARDED` (CU-23). */
export type QuotationStatus = 'DRAFT' | 'QUOTED' | 'EXPIRED' | 'AWARDED' | 'PARTIALLY_AWARDED'

/** `Currency`: se elige al crearla y no cambia (RN28). */
export type Currency = 'ARS' | 'USD'

/** `MeasureUnit`: en qué se expresan la cantidad y el precio del material. */
export type MeasureUnit = 'KG' | 'M'

export interface SupplierRef {
  id: number
  legalName: string
  /** Sprint 4: `false` si el proveedor se dio de baja. Avisa la baja al usar el ítem como base (CU-17, D-105). */
  active: boolean
}

/** La pieza del ítem (§3.13): es de la feature de piezas. */
export type { ItemPart, Part }

export interface ItemMaterial {
  materialId: number
  name: string
  quality: string
  /** Sprint 4: `false` si el material se dio de baja del catálogo. Sirve a CU-17 (D-105). */
  active: boolean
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

/** `ItemType` (§2): desde el Sprint 4, también conjunto y reparación (CU-14.2). */
export type ItemType = 'SINGLE_PART' | 'ASSEMBLY' | 'REPAIR'

/**
 * Los costos de un ítem o de un componente (§3.13, "Cálculo de costos y
 * precios"). `ownCost` y `componentsCost` son del Sprint 4: un componente se
 * calcula con su cantidad efectiva y su `totalCost` se suma al de quien lo
 * contiene.
 */
export interface ItemCosts {
  batchCost: number
  unitCost: number
  ownCost: number
  componentsCost: number
  totalCost: number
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
  type: ItemType
  /** La pieza, con cuántos otros ítems la tienen (D-97). */
  part: ItemPart
  description: string
  quantity: number
  deliveryDays: number
  /** Archivos de la solicitud vinculados al ítem (recurso archivo, §3.15). */
  documents: RequestDocument[]
  /** Obligatorio en una pieza individual; `null` en un conjunto o una reparación sin material. */
  material?: ItemMaterial | null
  ownProcesses?: OwnProcess[]
  outsourcedProcesses?: OutsourcedProcess[]
  painting?: Painting | null
  spareParts?: SparePart[]
  costs?: ItemCosts
  discount: Discount | null
  generalDiscountAmount: number
  itemDiscountAmount: number
  grossUnitPrice: number
  grossTotalPrice: number
  unitPrice: number
  totalPrice: number
  /** Componentes de un conjunto o una reparación (Sprint 4). Vacía en una pieza individual. */
  components: QuotationComponent[]
  /** `true` si la orden de compra lo incluyó, `false` si no; `null` antes de la orden (§3.16). */
  awarded: boolean | null
  /** "Precio pactado" por unidad: fijo desde la adjudicación (RN34). `null` si no está adjudicado. */
  agreedUnitPrice: number | null
  /** `agreedUnitPrice × quantity`. `null` si no está adjudicado. */
  agreedTotalPrice: number | null
  /** Su orden de trabajo; `null` si no está adjudicado. */
  workOrder: WorkOrderSummary | null
}

/**
 * Un componente de un conjunto o una reparación (§3.13, "Componentes de un
 * conjunto"): un ítem hijo, sin cantidad ni plazo propios, sin precio ni
 * descuento. Las partidas de costo y `costs` solo viajan para el Encargado de
 * Cotización (D-65).
 */
export interface QuotationComponent {
  id: number
  position: number
  type: ItemType
  part: ItemPart
  description: string
  /** "Cantidad por conjunto". */
  quantityPerAssembly: number
  /** "Cantidad efectiva": `quantityPerAssembly ×` la cantidad del que lo contiene (RN46). */
  effectiveQuantity: number
  documents: RequestDocument[]
  /** Obligatorio si el componente es una pieza individual. */
  material?: ItemMaterial | null
  ownProcesses?: OwnProcess[]
  outsourcedProcesses?: OutsourcedProcess[]
  painting?: Painting | null
  spareParts?: SparePart[]
  /** Sus propios componentes, si es un conjunto o una reparación. */
  components: QuotationComponent[]
  /** Calculados con su `effectiveQuantity`. */
  costs?: ItemCosts
}

/** `WorkOrderStatus` (§2), en `domain/` porque también lo usa la consulta de OT (CU-19). */
export type { WorkOrderStatus }

/** La orden de trabajo de un ítem adjudicado, como viene en la cotización (§3.16). */
export interface WorkOrderSummary {
  id: number
  /** `OT-0051` (D-113). */
  code: string
  status: WorkOrderStatus
  delayed: boolean
  /** "Entrega pactada", `AAAA-MM-DD`. */
  agreedDeliveryDate: string
}

/** `PurchaseOrderType` (§2). */
export type PurchaseOrderType = 'FORMAL' | 'INFORMAL'

/** El documento de una orden de compra: recurso archivo con `type` `PURCHASE_ORDER`; un XLSX es `OTHER`. */
export type PurchaseOrderDocument = Omit<RequestDocument, 'type' | 'category'> & {
  type: 'PURCHASE_ORDER'
  category: RequestDocument['category'] | 'OTHER'
}

/** La orden de compra de una cotización adjudicada (§3.16). */
export interface PurchaseOrder {
  type: PurchaseOrderType
  /** El del cliente; `null` en una informal. */
  number: string | null
  /** Lo que se muestra como número: `number` en una formal, `OCI-COT-123-1` en una informal. */
  reference: string
  /** `AAAA-MM-DD`. */
  date: string
  document: PurchaseOrderDocument | null
  /** "Observaciones": la justificación de los precios ajustados. */
  notes: string | null
  /** "Total pactado". */
  totalAmount: number
  registeredAt: string
  registeredBy: PersonName
}

/** Un cambio de estado de la cotización (§4, "Historial de estados"): como el de la solicitud, sin `quotationCode`. */
export type QuotationHistoryEntry = Omit<QuotationRequest['history'][number], 'quotationCode' | 'from' | 'to'> & {
  /** `null` en la creación. */
  from: QuotationStatus | null
  to: QuotationStatus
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
  /** Solo en `AWARDED` y `PARTIALLY_AWARDED` (§3.16); `null` en los demás estados. */
  purchaseOrder: PurchaseOrder | null
  /** Sus cambios de estado, del más antiguo al más reciente (Sprint 4). */
  history: QuotationHistoryEntry[]
}

/** Cuerpo de `POST /quotations/{quotationId}/purchase-order-documents` (§3.16). */
export interface PurchaseOrderDocumentInput {
  fileName: string
  mimeType: string
  sizeBytes: number
}

/** Respuesta del pedido de subida: el archivo y la URL firmada (§3.15). */
export interface PurchaseOrderUploadTicket {
  file: PurchaseOrderDocument
  upload: {
    method: 'PUT'
    url: string
    headers: Record<string, string>
    expiresAt: string
  }
}

/** Cómo muestra el informe los componentes de los conjuntos (`ReportComponents`, §3.12). */
export type ReportComponents = 'NONE' | 'DESCRIPTION' | 'WITH_PRICE'

/** Cómo muestra el informe los descuentos (`ReportDiscounts`, §3.12). */
export type ReportDiscounts = 'ITEMIZED' | 'INCLUDED'

/** Cuerpo de `POST /quotations/{quotationId}/report` (CU-20). `components` es `NONE` si falta. */
export interface ReportRequest {
  components?: ReportComponents
  discounts: ReportDiscounts
}

/** El informe generado: el PDF se ve con la URL firmada, que vence en 1 hora. */
export interface Report {
  fileName: string
  url: string
  expiresAt: string
}

/** Cuerpo de `POST /quotations/{quotationId}/purchase-order` (§3.16). */
export interface PurchaseOrderCreate {
  type: PurchaseOrderType
  /** Obligatorio en `FORMAL`; `null` en `INFORMAL` (D-111). */
  number: string | null
  date: string
  /** Obligatorio en `FORMAL`; opcional en `INFORMAL`. */
  documentId: string | null
  /** Obligatorias si algún precio pactado difiere del cotizado. */
  notes: string | null
  /** Los ítems adjudicados, al menos uno. */
  items: { itemId: number; agreedUnitPrice: number }[]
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

// ── Consulta de cotizaciones (CU-15, §3.12) ─────────────────────────────

/** Una fila de `GET /quotations`. Los ids de `factory` y `manager` viajan como texto (D-79). */
export interface QuotationListItem {
  id: number
  /** `COT-120-1`. */
  code: string
  status: QuotationStatus
  request: {
    id: number
    code: string
    /** `AAAA-MM-DD`. */
    requestDate: string
    description: string
  }
  manager: { factoryId: string; id: string; firstName: string; lastName: string }
  factory: { id: string; legalName: string; code: string }
  /** El usuario que creó la cotización, no el asignado a la solicitud. */
  responsible: PersonName
  currency: Currency
  itemCount: number
  /** `null` si no tiene ítems; en un borrador es el precio con lo cargado hasta ahora. */
  finalPrice: number | null
  /** `AAAA-MM-DD`; `null` en un borrador. */
  expiresAt: string | null
}

/**
 * Filtros de `GET /quotations`. `managerId` solo viaja con `factoryId`: el
 * encargado se identifica con los dos.
 */
export interface QuotationListParams {
  page?: number
  limit?: number
  factoryId?: number
  managerId?: number
  /** "N.º de plano o código interno": contiene el texto. */
  drawing?: string
  status?: QuotationStatus
  responsibleId?: number
  /** "Descripción": la de la solicitud, contiene el texto. */
  search?: string
  /** `AAAA-MM-DD`, inclusive. */
  requestDateFrom?: string
  /** `AAAA-MM-DD`, inclusive; no anterior a `requestDateFrom`. */
  requestDateTo?: string
}

/** Un elemento de `GET /quotation-responsibles`: el filtro "Responsable". */
export type QuotationResponsible = PersonName

/** Fábrica del filtro "Fábrica" (`GET /factories`, con las inactivas). */
export interface FactoryFilterOption {
  id: string
  legalName: string
  code: string
}

/** Encargado cliente del filtro "Cliente" (`GET /managers`, con los inactivos). */
export interface ManagerFilterOption {
  id: string
  factoryId: string
  firstName: string
  lastName: string
  /** Resumen de su fábrica (solo en `GET /managers`). */
  factory: { id: string; legalName: string }
}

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

/** Las partidas de costo del alta, del ítem y de cada componente. */
interface CostLinesInput {
  /** Archivos de la solicitud de esta cotización; quedan asociados a la pieza. */
  documentIds?: string[]
  /** Obligatorio en una pieza individual; opcional (o `null`) en un conjunto o una reparación. */
  material?: MaterialInput | null
  ownProcesses?: OwnProcessInput[]
  outsourcedProcesses?: OutsourcedProcessInput[]
  painting?: PaintingInput | null
  spareParts?: SparePartInput[]
}

/**
 * Cuerpo de `POST /quotations/{id}/items`. Un conjunto o una reparación viaja
 * con todos sus componentes, al menos uno (CU-14.2, D-106).
 */
export interface ItemCreate extends CostLinesInput {
  type: ItemType
  part: PartInput
  description: string
  quantity: number
  deliveryDays: number
  components?: ComponentCreate[]
}

/** Un componente nuevo: como el ítem, sin cantidad ni plazo y con la cantidad por conjunto. */
export interface ComponentCreate extends CostLinesInput {
  type: ItemType
  part: PartInput
  description: string
  quantityPerAssembly: number
  components?: ComponentCreate[]
}

/**
 * Cuerpo de `PATCH /quotations/{id}/items/{itemId}`: al menos un campo.
 * `type` y `part` no se modifican. Las listas son la lista completa que tiene
 * que quedar; `painting: null` quita la pintura y, en un conjunto o una
 * reparación, `material: null` quita el material.
 */
export type ItemUpdate = Partial<
  Pick<ItemCreate, 'description' | 'quantity' | 'deliveryDays' | 'documentIds' | 'ownProcesses' | 'outsourcedProcesses' | 'spareParts'>
> & {
  material?: Partial<MaterialInput> | null
  painting?: Partial<PaintingInput> | null
  components?: ComponentUpdate[]
}

/**
 * Un elemento de `components` en el `PATCH` (D-107, D-124): con `id` modifica
 * ese componente con las reglas del ítem (solo cambia lo que llega); sin `id`
 * es uno nuevo, con la forma del alta. Los que no figuran se eliminan con sus
 * subcomponentes.
 */
export type ComponentUpdate =
  | ({ id: number } & Partial<Pick<ComponentCreate, 'description' | 'quantityPerAssembly' | 'documentIds' | 'ownProcesses' | 'outsourcedProcesses' | 'spareParts'>> & {
      material?: Partial<MaterialInput> | null
      painting?: Partial<PaintingInput> | null
      components?: ComponentUpdate[]
    })
  | ComponentCreate
