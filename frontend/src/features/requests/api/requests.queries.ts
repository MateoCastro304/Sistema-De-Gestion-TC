import { useQuery } from '@tanstack/react-query'
import { getQuotationRequest } from './requests.api'
import { requestKeys } from './requests.keys'

export function useQuotationRequest(id: number) {
  return useQuery({
    queryKey: requestKeys.detail(id),
    queryFn: () => getQuotationRequest(id),
    // Con un id inválido (/cotizar/abc) no se pide nada.
    enabled: Number.isInteger(id) && id > 0,
  })
}
