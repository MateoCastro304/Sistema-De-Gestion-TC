import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dismissQuotationRequest, getQuotationRequest } from './requests.api'
import { requestKeys } from './requests.keys'

export function useQuotationRequest(id: number) {
  return useQuery({
    queryKey: requestKeys.detail(id),
    queryFn: () => getQuotationRequest(id),
    // Con un id inválido (/cotizar/abc) no se pide nada.
    enabled: Number.isInteger(id) && id > 0,
  })
}

/**
 * Desestimar la solicitud (CU-62). Con éxito, el detalle toma la solicitud que
 * devuelve la API y se invalida todo lo de solicitudes: cambia su estado en el
 * listado y se eliminaron sus borradores.
 */
export function useDismissQuotationRequest(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (reason: string) => dismissQuotationRequest(id, reason),
    onSuccess: (result) => {
      if (!result.dismissed) return
      queryClient.setQueryData(requestKeys.detail(id), result.request)
      void queryClient.invalidateQueries({ queryKey: requestKeys.all })
    },
  })
}
