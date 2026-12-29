import { isOpenWorkOrder, type WorkOrderStatus } from '@/domain/workOrders'
import { partsDb } from '@/features/parts/api/parts.db'
import { presentFile } from '@/features/files/api/files.db'
import { findRequestDocument, findRequestRow, personName } from '@/features/requests/api/requests.db'
import {
  addBusinessDays,
  nodesOf,
  quotationCode,
  quotationsDb,
  todayInCordoba,
  type ItemRow,
  type NodeRow,
  type QuotationRow,
} from '@/features/quotations/api/quotations.db'
import type {
  PlannedStep,
  WorkOrder,
  WorkOrderDetail,
  WorkOrderDocument,
  WorkOrderHistoryEntry,
} from '../types/work-order'

/**
 * Órdenes de trabajo del mock (contrato vigente, §3.17). No tienen tabla
 * propia: cada OT es la de un ítem adjudicado de una cotización
 * (`it.workOrder` de `quotations.db.ts`, la crea `registerPurchaseOrder`), así
 * la cotización y la consulta de OT dicen siempre lo mismo. Acá se guarda lo
 * que la cotización no tiene: los cambios de estado posteriores a la creación
 * y cuándo el control diario la marcó como demorada.
 *
 * Semilla (HU-19): COT-119-1 trae un ítem por estado (OT-0001 a OT-0009) y
 * COT-118-1 el Buje de bronce (OT-0010), con fechas relativas a hoy porque los
 * E2E no fijan el reloj. Indicadores: 1 por comprar material, 1 por construir,
 * 3 en construcción y 1 demorada (HU-19, escenario 9).
 */

interface WorkOrderState {
  /** Cambios de estado después de la creación, del más antiguo al más reciente. */
  transitions: WorkOrderHistoryEntry[]
  /** Cuándo la marcó el control diario (`null` si no está marcada). */
  delayedAt: string | null
}

/** Una OT con la cotización y el ítem de los que salió. */
interface WorkOrderRef {
  quotation: QuotationRow
  item: ItemRow
  position: number
  workOrder: NonNullable<ItemRow['workOrder']>
}

export const workOrdersDb = {
  states: new Map<number, WorkOrderState>(),
}

const RSANCHEZ = 5

function stateOf(id: number): WorkOrderState {
  let state = workOrdersDb.states.get(id)
  if (!state) {
    state = { transitions: [], delayedAt: null }
    workOrdersDb.states.set(id, state)
  }
  return state
}

/** Todas las OT, con su cotización y su ítem. */
function allRefs(): WorkOrderRef[] {
  return quotationsDb.quotations.flatMap((quotation) =>
    quotation.items.flatMap((item, index) =>
      item.workOrder ? [{ quotation, item, position: index + 1, workOrder: item.workOrder }] : [],
    ),
  )
}

export function findWorkOrderRef(id: number): WorkOrderRef | undefined {
  return allRefs().find((ref) => ref.workOrder.id === id)
}

// ── Fechas ─────────────────────────────────────────────────────────────

/** Días corridos de `from` a `to` (`AAAA-MM-DD`). */
function calendarDaysBetween(from: string, to: string): number {
  const ms = Date.parse(`${to}T12:00:00.000Z`) - Date.parse(`${from}T12:00:00.000Z`)
  return Math.round(ms / 86_400_000)
}

/** El día siguiente (`AAAA-MM-DD`). */
function nextDay(date: string): string {
  const d = new Date(`${date}T12:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** Las 00:05 de Córdoba de ese día, en UTC: la hora del control diario (§ "Procesos programados"). */
const dailyRunAt = (date: string) => `${date}T03:05:00.000Z`

// ── Control diario (CU-29, RN38) ───────────────────────────────────────

/**
 * Simula el control diario: marca cada OT abierta, sin la marca, cuya entrega
 * pactada es anterior a hoy. Recupera los días omitidos: la marca queda con la
 * corrida del día siguiente a la entrega. No cambia el estado. Se corre antes
 * de cada respuesta, porque los E2E no fijan el reloj.
 */
export function runDailyControl(): void {
  const today = todayInCordoba()
  for (const { workOrder } of allRefs()) {
    if (workOrder.delayed || !isOpenWorkOrder(workOrder.status)) continue
    if (workOrder.agreedDeliveryDate >= today) continue
    workOrder.delayed = true
    stateOf(workOrder.id).delayedAt = dailyRunAt(nextDay(workOrder.agreedDeliveryDate))
  }
}

// ── Recurso ────────────────────────────────────────────────────────────

/** Cuenta como demorada: con la marca y en un estado abierto (D-125). */
export function countsAsDelayed(workOrder: { delayed: boolean; status: WorkOrderStatus }): boolean {
  return workOrder.delayed && isOpenWorkOrder(workOrder.status)
}

export function toWorkOrder({ quotation, item, position, workOrder }: WorkOrderRef): WorkOrder {
  const request = findRequestRow(quotation.requestId)!
  const state = stateOf(workOrder.id)
  return {
    id: workOrder.id,
    code: workOrder.code,
    status: workOrder.status,
    delayed: workOrder.delayed,
    delayedAt: workOrder.delayed ? state.delayedAt : null,
    delayDays: countsAsDelayed(workOrder) ? calendarDaysBetween(workOrder.agreedDeliveryDate, todayInCordoba()) : 0,
    description: item.description,
    quantity: item.quantity,
    agreedDeliveryDate: workOrder.agreedDeliveryDate,
    createdAt: quotation.purchaseOrder!.registeredAt,
    quotation: { id: quotation.id, code: quotationCode(quotation), itemId: item.id, itemPosition: position },
    factory: { id: request.factory.id, legalName: request.factory.legalName, code: request.factory.code },
    manager: {
      factoryId: request.manager.factoryId,
      id: request.manager.id,
      firstName: request.manager.firstName,
      lastName: request.manager.lastName ?? '',
    },
    part: { ...item.part },
  }
}

/** Los pasos de un nodo, en el orden de D-115: material, procesos propios, tercerizados, pintura y repuestos. */
function stepsOf(node: NodeRow, componentPath: string[]): Omit<PlannedStep, 'position'>[] {
  const base = { componentPath, hoursPerUnit: null, quantity: null, unit: null, supplier: null }
  return [
    ...(node.material
      ? [{
          ...base,
          kind: 'MATERIAL' as const,
          name: `${node.material.name} ${node.material.quality}`,
          description: node.material.presentation,
          quantity: node.material.quantity,
          unit: node.material.unit,
          supplier: node.material.supplier,
        }]
      : []),
    ...node.ownProcesses.map((p) => ({
      ...base,
      kind: 'OWN_PROCESS' as const,
      name: p.processTypeName,
      description: p.description,
      hoursPerUnit: p.hoursPerUnit,
    })),
    ...node.outsourcedProcesses.map((p) => ({
      ...base,
      kind: 'OUTSOURCED_PROCESS' as const,
      name: p.name,
      description: p.description,
      supplier: p.supplier,
    })),
    ...(node.painting
      ? [{
          ...base,
          kind: 'PAINTING' as const,
          name: node.painting.paintType,
          description: null,
          hoursPerUnit: node.painting.hoursPerUnit,
          supplier: node.painting.supplier,
        }]
      : []),
    ...node.spareParts.map((s) => ({
      ...base,
      kind: 'SPARE_PART' as const,
      // El repuesto se carga solo con su descripción: es su nombre en el plan.
      name: s.description,
      description: null,
      quantity: s.quantityPerUnit,
      supplier: s.supplier,
    })),
  ]
}

/** El nodo y sus componentes, en profundidad, con la ruta de descripciones desde el ítem. */
function withPaths(node: NodeRow, path: string[] = []): { node: NodeRow; path: string[] }[] {
  return [
    { node, path },
    ...node.components.flatMap((c) => withPaths(c, [...path, c.description])),
  ]
}

function plannedStepsOf(item: ItemRow): PlannedStep[] {
  return withPaths(item)
    .flatMap(({ node, path }) => stepsOf(node, path))
    .map((step, index) => ({ ...step, position: index + 1 }))
}

/** Los archivos del ítem y de cada componente, uno por vínculo (D-123). */
function documentsOf(quotation: QuotationRow, item: ItemRow): WorkOrderDocument[] {
  return withPaths(item).flatMap(({ node, path }) =>
    node.documentNames
      .map((name) => findRequestDocument(quotation.requestId, name))
      .filter((doc) => doc !== undefined)
      .map((doc) => ({
        ...presentFile({ ...doc, partId: partsDb.fileParts.get(doc.id) ?? node.part.id }),
        componentPath: path,
      })),
  )
}

function historyOf({ quotation, workOrder }: WorkOrderRef): WorkOrderHistoryEntry[] {
  const order = quotation.purchaseOrder!
  const transitions = stateOf(workOrder.id).transitions
  // El estado inicial es el `from` del primer avance, o el actual si no avanzó.
  const initial = transitions[0]?.from ?? workOrder.status
  return [
    {
      at: order.registeredAt,
      from: null,
      to: initial,
      actor: 'USER',
      user: order.registeredBy,
      reason: null,
    },
    ...transitions,
  ]
}

export function toWorkOrderDetail(ref: WorkOrderRef): WorkOrderDetail {
  return {
    ...toWorkOrder(ref),
    itemType: ref.item.type,
    componentCount: nodesOf(ref.item).length - 1,
    deliveryDays: ref.item.deliveryDays,
    plannedSteps: plannedStepsOf(ref.item),
    documents: documentsOf(ref.quotation, ref.item),
    cancellationReason: null,
    history: historyOf(ref),
  }
}

/** Todas las OT como recurso, después del control diario. */
export function listWorkOrders(): WorkOrder[] {
  runDailyControl()
  return allRefs().map(toWorkOrder)
}

/**
 * El archivo está vinculado al ítem de una OT o a uno de sus componentes: el
 * Jefe de Taller lo puede leer (D-110, D-123).
 */
export function isWorkOrderFile(fileId: string): boolean {
  return allRefs().some((ref) => documentsOf(ref.quotation, ref.item).some((doc) => doc.id === fileId))
}

// ── Semilla ────────────────────────────────────────────────────────────

/**
 * Los avances de la semilla, que en el Sprint 4 no se pueden hacer por la API
 * (CU-24 a CU-32 son posteriores). Cada paso es `[estado, días hábiles desde
 * la orden de compra]`; los registra el Jefe de Taller a las 11:00 de Córdoba.
 */
function advance(code: string, steps: [WorkOrderStatus, number][], delayedBeforeStep?: number): void {
  const ref = allRefs().find((r) => r.workOrder.code === code)!
  const state = stateOf(ref.workOrder.id)
  const orderDate = ref.quotation.purchaseOrder!.date
  let from = ref.workOrder.status
  steps.forEach(([to, days], index) => {
    if (index === delayedBeforeStep) {
      // Estaba abierta cuando venció la entrega: el control diario la marcó.
      ref.workOrder.delayed = true
      state.delayedAt = dailyRunAt(nextDay(ref.workOrder.agreedDeliveryDate))
    }
    state.transitions.push({
      at: `${addBusinessDays(orderDate, days)}T14:00:00.000Z`,
      from,
      to,
      actor: 'USER',
      user: personName(RSANCHEZ),
      reason: null,
    })
    from = to
  })
  ref.workOrder.status = from
}

// COT-119-1, orden de compra de hace 10 días hábiles. Los ítems de plazo 5 ya
// vencieron; los de 20 a 30, no.
advance('OT-0003', [['IN_CONSTRUCTION', 2]]) // Eje cardánico: vencida y abierta → demorada
advance('OT-0004', [['IN_CONSTRUCTION', 2]]) // Polea de transmisión
advance('OT-0005', [['IN_CONSTRUCTION', 3]]) // Engranaje recto
// Acople flexible: se terminó tarde. Conserva la marca, pero ya no se muestra como demorada.
advance('OT-0006', [['IN_CONSTRUCTION', 1], ['FINISHED', 7]], 1)
advance('OT-0007', [['IN_CONSTRUCTION', 1], ['FINISHED', 3], ['DELIVERED', 4]]) // Tapa de rodamiento
advance('OT-0008', [['IN_CONSTRUCTION', 1], ['FINISHED', 2], ['DELIVERED', 3], ['INVOICED', 4]]) // Eje de bomba
advance('OT-0009', [['CANCELLED', 1]]) // Brida de acople
// COT-118-1, orden de compra de hace 2 días hábiles: el material ya se pidió.
advance('OT-0010', [['MATERIAL_ORDERED', 1]]) // Buje de bronce
