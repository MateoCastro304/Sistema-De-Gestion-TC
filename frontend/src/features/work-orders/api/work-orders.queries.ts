import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { WorkOrderListParams } from '../types/work-order'
import { getWorkOrder, listWorkOrders } from './work-orders.api'
import { workOrderKeys } from './work-orders.keys'

/**
 * Listado con filtros. `keepPreviousData` deja la tabla anterior mientras
 * llega la nueva, así no parpadea al tipear o cambiar un filtro.
 */
export function useWorkOrders(params: WorkOrderListParams) {
  return useQuery({
    queryKey: workOrderKeys.list(params),
    queryFn: () => listWorkOrders(params),
    placeholderData: keepPreviousData,
  })
}

/** Detalle de una OT. Sin un id válido no consulta: la pantalla muestra que no existe. */
export function useWorkOrder(id: number) {
  return useQuery({
    queryKey: workOrderKeys.detail(id),
    queryFn: () => getWorkOrder(id),
    enabled: Number.isInteger(id) && id > 0,
  })
}
