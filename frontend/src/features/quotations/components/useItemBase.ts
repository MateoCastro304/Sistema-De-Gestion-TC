import { useEffect, useRef } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { useToast } from '@/app/providers/ToastContext'
import { useQuotation } from '../api/quotations.queries'
import { valuesFromBase, valuesWithoutBase, type ItemFormValues } from '../schemas/item.schema'
import type { Quotation } from '../types/quotation'
import { quotationErrorMessage } from '../utils/errorMessages'
import { BASE_TEXTS, describeBase } from '../utils/itemBase'

const LOAD_FAILED = 'No se pudo cargar la cotización.'

/** El ítem de una cotización anterior elegido con "Usar como base". Cada pedido es un objeto nuevo. */
export interface BaseRequest {
  quotationId: number
  itemId: number
}

/**
 * Usar una cotización anterior como base del ítem que se carga (CU-17, D-105):
 * es una precarga del cliente. `request` es el ítem elegido con "Usar como
 * base" del historial de la pieza (HU-16): se pide con `GET /quotations/{id}`,
 * se copia lo que dice `valuesFromBase` y se avisa con `onApplied`, para que
 * no se vuelva a aplicar. `removeBase` es "Quitar la base". Ninguno registra
 * nada: el ítem se registra recién con "Confirmar ítem", con un `POST` normal.
 */
export function useItemBase(
  form: UseFormReturn<ItemFormValues>,
  quotation: Quotation,
  request: BaseRequest | null,
  onApplied?: () => void,
) {
  const showToast = useToast()
  // El último pedido ya aplicado (o fallido): cada "Usar como base" se aplica una sola vez.
  const handled = useRef<BaseRequest | null>(null)
  // Sin una base pedida, el id 0 no pide nada.
  const source = useQuotation(request?.quotationId ?? 0)

  useEffect(() => {
    if (!request || handled.current === request) return
    if (source.isError) {
      handled.current = request
      showToast('error', quotationErrorMessage(source.error, LOAD_FAILED))
      onApplied?.()
      return
    }
    if (source.data?.id !== request.quotationId) return
    handled.current = request
    const item = source.data.items.find((candidate) => candidate.id === request.itemId)
    if (!item) {
      showToast('error', LOAD_FAILED)
      onApplied?.()
      return
    }
    const described = describeBase(source.data, item, quotation)
    form.reset(valuesFromBase(form.getValues(), item, described), { keepDefaultValues: true })
    showToast('success', BASE_TEXTS.loaded(described))
    onApplied?.()
  }, [request, source.data, source.isError, source.error, form, quotation, showToast, onApplied])

  const removeBase = () => {
    form.reset(valuesWithoutBase(form.getValues()), { keepDefaultValues: true })
    showToast('info', BASE_TEXTS.removed)
  }

  return { removeBase }
}
