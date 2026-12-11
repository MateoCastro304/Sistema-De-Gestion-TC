import type { QuotationRequestListParams } from '../types/quotation-request'

/**
 * Claves de React Query de solicitudes. Están todas en un lugar para que las
 * mutaciones invaliden exactamente lo que registraron las consultas.
 */
export const quotationRequestKeys = {
  all: ['quotation-requests'] as const,
  lists: () => [...quotationRequestKeys.all, 'list'] as const,
  list: (params?: QuotationRequestListParams) => [...quotationRequestKeys.lists(), params ?? {}] as const,
  assignees: () => [...quotationRequestKeys.all, 'assignees'] as const,
}

/**
 * El buscador del encargado cliente. Cuelga de `['customers']` para que, si
 * la feature Encargados invalida todo lo suyo, el buscador también se
 * refresque.
 */
export const requesterOptionKeys = {
  all: ['customers', 'requester-options'] as const,
  search: (search: string) => [...requesterOptionKeys.all, search] as const,
}
