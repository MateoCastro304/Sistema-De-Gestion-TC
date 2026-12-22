import type { QuotationListParams } from '../types/quotation'

/**
 * Claves de React Query de cotizaciones. El listado (HU-15) cuelga de `all`, así
 * que las mutaciones que invalidan `all` también lo refrescan.
 */
export const quotationKeys = {
  all: ['quotations'] as const,
  detail: (id: number) => [...quotationKeys.all, 'detail', id] as const,
  list: (params: QuotationListParams) => [...quotationKeys.all, 'list', params] as const,
  responsibles: () => [...quotationKeys.all, 'responsibles'] as const,
  factoryOptions: () => [...quotationKeys.all, 'factory-options'] as const,
  managerOptions: (factoryId: string, search: string) =>
    [...quotationKeys.all, 'manager-options', factoryId, search] as const,
}
