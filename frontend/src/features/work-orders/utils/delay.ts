import { isOpenWorkOrder, WORK_ORDER_STATUS_LABEL } from '@/domain/workOrders'
import type { WorkOrder } from '../types/work-order'
import { formatWeekdayDay } from './dates'

/**
 * La marca de demorada (RN38; contrato §3.17). Solo se muestra en los cuatro
 * estados abiertos: una OT finalizada que se entregó tarde conserva `delayed`
 * pero ya no se ve como demorada.
 */
export function showsAsDelayed(workOrder: Pick<WorkOrder, 'delayed' | 'status'>): boolean {
  return workOrder.delayed && isOpenWorkOrder(workOrder.status)
}

const days = (n: number) => (n === 1 ? '1 día' : `${n} días`)

/** La etiqueta del estado: "Demorada · 3 días de atraso" (prototipo). */
export function delayLabel(delayDays: number): string {
  return `Demorada · ${days(delayDays)} de atraso`
}

/**
 * El aviso del detalle, con el estado real de la OT (decisión del
 * desarrollador, 2026-12-21; el prototipo dice siempre "En construcción").
 */
export function delayNotice(workOrder: Pick<WorkOrder, 'agreedDeliveryDate' | 'delayDays' | 'status'>): string {
  return (
    `La fecha de entrega pactada (${formatWeekdayDay(workOrder.agreedDeliveryDate)}) ya pasó: ` +
    `el trabajo lleva ${days(workOrder.delayDays)} de atraso. ` +
    `Sigue ${WORK_ORDER_STATUS_LABEL[workOrder.status]} hasta que se registre su finalización.`
  )
}
