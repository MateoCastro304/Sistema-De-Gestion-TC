import { http } from '@/shared/api/http'
import type { WorkOrderDetail, WorkOrderListParams, WorkOrderPage } from '../types/work-order'

/**
 * Órdenes de trabajo (CU-19), según el contrato vigente (§3.17). Solo lectura:
 * el listado con sus indicadores y el detalle.
 */

const WORK_ORDERS = '/work-orders'

/** Listado con filtros, orden e indicadores (`summary`, sobre todas las OT). */
export async function listWorkOrders(params?: WorkOrderListParams): Promise<WorkOrderPage> {
  const { data } = await http.get<WorkOrderPage>(WORK_ORDERS, { params })
  return data
}

/** Detalle: plan cotizado, archivos e historial (escenario 10). */
export async function getWorkOrder(id: number): Promise<WorkOrderDetail> {
  const { data } = await http.get<WorkOrderDetail>(`${WORK_ORDERS}/${id}`)
  return data
}
