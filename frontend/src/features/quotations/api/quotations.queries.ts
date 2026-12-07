import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { requestKeys } from '@/features/requests'
import type { CommercialConditionsInput, QuotationUpdate } from '../types/quotation'
import {
  createQuotation,
  deleteQuotation,
  getQuotation,
  issueQuotation,
  saveCommercialConditions,
  updateQuotation,
} from './quotations.api'
import { quotationKeys } from './quotations.keys'

export function useQuotation(id: number) {
  return useQuery({
    queryKey: quotationKeys.detail(id),
    queryFn: () => getQuotation(id),
    // Con un id inválido (/cotizar/borrador/abc) no se pide nada.
    enabled: Number.isInteger(id) && id > 0,
  })
}

/**
 * Alta (CU-14). La solicitud cambia: puede pasar a En cotización y suma una
 * cotización a su lista.
 */
export function useCreateQuotation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createQuotation,
    onSuccess: (quotation) => {
      queryClient.setQueryData(quotationKeys.detail(quotation.id), quotation)
      void queryClient.invalidateQueries({ queryKey: requestKeys.detail(quotation.request.id) })
    },
  })
}

/** Datos generales de un borrador. La respuesta es la cotización completa. */
export function useUpdateQuotation(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: QuotationUpdate) => updateQuotation(id, input),
    onSuccess: (quotation) => {
      queryClient.setQueryData(quotationKeys.detail(id), quotation)
      void queryClient.invalidateQueries({ queryKey: requestKeys.detail(quotation.request.id) })
    },
  })
}

/**
 * Condiciones comerciales de un borrador (CU-14.3). La respuesta es la
 * cotización completa; la solicitud se refresca porque resume el precio final
 * de sus cotizaciones.
 */
export function useSaveCommercialConditions(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CommercialConditionsInput) => saveCommercialConditions(id, input),
    onSuccess: (quotation) => {
      queryClient.setQueryData(quotationKeys.detail(id), quotation)
      void queryClient.invalidateQueries({ queryKey: requestKeys.detail(quotation.request.id) })
    },
  })
}

/**
 * Eliminación de un borrador. La solicitud puede volver a Pendiente, así que
 * se vuelve a pedir; el detalle del borrador eliminado se descarta.
 */
export function useDeleteQuotation(id: number, requestId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => deleteQuotation(id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: quotationKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: requestKeys.detail(requestId) })
    },
  })
}

/** Emisión: la cotización pasa a Cotizado con su fecha y su vencimiento. */
export function useIssueQuotation(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => issueQuotation(id),
    onSuccess: (quotation) => {
      queryClient.setQueryData(quotationKeys.detail(id), quotation)
      void queryClient.invalidateQueries({ queryKey: requestKeys.detail(quotation.request.id) })
    },
  })
}
