import type { WorkOrderListParams } from '../types/work-order'

/** Claves de React Query de las órdenes de trabajo. */
export const workOrderKeys = {
  all: ['work-orders'] as const,
  lists: () => [...workOrderKeys.all, 'list'] as const,
  list: (params?: WorkOrderListParams) => [...workOrderKeys.lists(), params ?? {}] as const,
  details: () => [...workOrderKeys.all, 'detail'] as const,
  detail: (id: number) => [...workOrderKeys.details(), id] as const,
}
