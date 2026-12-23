import type { WorkOrderStatus } from '@/domain/workOrders'
import type { FileResource } from '@/features/files'
import type { Part } from '@/features/parts'
import type { PersonName } from '@/features/requests'

/**
 * Orden de trabajo (CU-19), con la forma del contrato vigente (§3.17). No
 * tiene importes de ningún tipo, para ningún rol (RN42, D-115): esos campos no
 * existen en el recurso.
 */

/** "Cotización de origen": la cotización y el ítem del que salió la OT. */
export interface WorkOrderQuotation {
  id: number
  /** `COT-123-1`. */
  code: string
  itemId: number
  itemPosition: number
}

export interface WorkOrderFactory {
  id: string
  legalName: string
  code: string
}

export interface WorkOrderManager {
  factoryId: string
  id: string
  firstName: string
  lastName: string
}

/** Un elemento de `GET /work-orders`. */
export interface WorkOrder {
  id: number
  /** "N.º de OT": `OT-0031` (D-113). */
  code: string
  status: WorkOrderStatus
  /** Marca de demorada (RN38). Solo se muestra en los cuatro estados abiertos. */
  delayed: boolean
  /** Cuándo la marcó el control diario; `null` si no está demorada. */
  delayedAt: string | null
  /** "Días de atraso": días corridos desde la entrega pactada si está demorada; `0` si no. */
  delayDays: number
  /** "Descripción del trabajo": la del ítem. */
  description: string
  /** "Cantidad de piezas". */
  quantity: number
  /** "Entrega pactada", `AAAA-MM-DD`. */
  agreedDeliveryDate: string
  /** "Alta de la orden": cuándo se registró la orden de compra. */
  createdAt: string
  quotation: WorkOrderQuotation
  factory: WorkOrderFactory
  manager: WorkOrderManager
  part: Part
}

/** `ItemType` (§2): el tipo del ítem del que salió la OT. */
export type WorkOrderItemType = 'SINGLE_PART' | 'ASSEMBLY' | 'REPAIR'

/** Qué es cada paso del plan cotizado (D-115). */
export type PlannedStepKind = 'MATERIAL' | 'OWN_PROCESS' | 'OUTSOURCED_PROCESS' | 'PAINTING' | 'SPARE_PART'

/** Un paso del plan cotizado: información de producción, sin importes (D-115). */
export interface PlannedStep {
  position: number
  kind: PlannedStepKind
  /** Descripciones de los componentes desde el ítem; vacía si es del ítem. */
  componentPath: string[]
  /** Material, tipo de proceso, nombre del tercerizado, tipo de pintura o repuesto. */
  name: string
  description: string | null
  /** En procesos propios y pintura. */
  hoursPerUnit: number | null
  /** Material (para todo el lote) o repuestos por unidad. */
  quantity: number | null
  /** `MeasureUnit` (§2), solo en el material. */
  unit: 'KG' | 'M' | null
  /** `null` en un proceso propio. */
  supplier: { id: number; legalName: string } | null
}

/** Un archivo del ítem o de uno de sus componentes (D-123). */
export interface WorkOrderDocument extends FileResource {
  /** Descripciones de los componentes desde el ítem; vacía si es del ítem. */
  componentPath: string[]
}

/** Un cambio de estado (contrato, "Historial de estados"). */
export interface WorkOrderHistoryEntry {
  at: string
  /** `null` en la creación. */
  from: WorkOrderStatus | null
  to: WorkOrderStatus
  actor: 'USER' | 'SYSTEM'
  /** `null` con `actor` `SYSTEM`. */
  user: PersonName | null
  reason: string | null
}

/** `GET /work-orders/{workOrderId}`. */
export interface WorkOrderDetail extends WorkOrder {
  itemType: WorkOrderItemType
  /** Componentes del ítem en todos los niveles; `0` en una pieza individual. */
  componentCount: number
  /** "Plazo cotizado", en días hábiles. */
  deliveryDays: number
  /** El plan cotizado (no es la hoja de ruta de CU-27). */
  plannedSteps: PlannedStep[]
  /** "Plano y archivos": primero los del ítem, después los de cada componente. */
  documents: WorkOrderDocument[]
  /** Motivo de la cancelación (CU-24, posterior). */
  cancellationReason: string | null
  /** Del más antiguo al más reciente. */
  history: WorkOrderHistoryEntry[]
}

/** Los indicadores (`summary`), sobre todas las OT, sin los filtros de la consulta. */
export interface WorkOrderSummaryCounts {
  pendingMaterialPurchase: number
  pendingConstruction: number
  inConstruction: number
  delayed: number
}

/** `GET /work-orders`: la colección paginada más los indicadores. */
export interface WorkOrderPage {
  items: WorkOrder[]
  total: number
  page: number
  limit: number
  summary: WorkOrderSummaryCounts
}

/** Los filtros de `GET /work-orders`. */
export interface WorkOrderListParams {
  page?: number
  limit?: number
  status?: WorkOrderStatus
  /** La pantalla solo envía `true` ("Demoradas"). */
  delayed?: boolean
  search?: string
  order?: 'desc' | 'asc'
}
