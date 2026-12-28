import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { partKeys } from '@/features/parts'
import { requestKeys } from '@/features/requests'
import type {
  CommercialConditionsInput,
  ItemCreate,
  ItemUpdate,
  PurchaseOrderCreate,
  PurchaseOrderDocument,
  Quotation,
  QuotationListParams,
  QuotationUpdate,
  ReportRequest,
} from '../types/quotation'
import {
  confirmPurchaseOrderDocument,
  createItem,
  createQuotation,
  deleteItem,
  deleteQuotation,
  generateReport,
  getQuotation,
  issueQuotation,
  listFactoryOptions,
  listQuotations,
  listResponsibles,
  registerPurchaseOrder,
  requestPurchaseOrderDocumentUpload,
  saveCommercialConditions,
  searchManagerOptions,
  updateItem,
  updateQuotation,
  uploadPurchaseOrderDocumentContent,
} from './quotations.api'
import { quotationKeys } from './quotations.keys'

/**
 * Consulta de cotizaciones (CU-15), filtrada y paginada por el backend.
 * `keepPreviousData` deja la página anterior a la vista mientras llega la nueva.
 */
export function useQuotations(params: QuotationListParams, enabled = true) {
  return useQuery({
    queryKey: quotationKeys.list(params),
    queryFn: () => listQuotations(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Opciones del filtro "Responsable". */
export function useQuotationResponsibles() {
  return useQuery({ queryKey: quotationKeys.responsibles(), queryFn: listResponsibles })
}

/** Opciones del filtro "Fábrica" (con las inactivas). */
export function useFactoryFilterOptions() {
  return useQuery({ queryKey: quotationKeys.factoryOptions(), queryFn: listFactoryOptions })
}

/** Opciones del filtro "Cliente": los encargados que coinciden con lo escrito; se piden solo con la lista abierta. */
export function useManagerFilterOptions(search: string, enabled: boolean) {
  return useQuery({
    queryKey: quotationKeys.managerOptions(search),
    queryFn: () => searchManagerOptions(search),
    enabled,
    placeholderData: keepPreviousData,
  })
}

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
 * se vuelve a pedir. El detalle del borrador eliminado solo se marca como
 * viejo: la pantalla todavía lo está mostrando, y sacarlo de la caché haría que
 * lo pida de nuevo (404).
 */
export function useDeleteQuotation(id: number, requestId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => deleteQuotation(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quotationKeys.detail(id), refetchType: 'none' })
      void queryClient.invalidateQueries({ queryKey: requestKeys.detail(requestId) })
    },
  })
}

/**
 * Después de registrar, modificar o eliminar un ítem: la pieza pudo nacer o
 * desaparecer y sus búsquedas cambian, y la solicitud resume el precio final
 * de sus cotizaciones.
 */
function useAfterItemChange(id: number) {
  const queryClient = useQueryClient()
  return (quotation: Quotation | undefined, requestId: number) => {
    if (quotation) queryClient.setQueryData(quotationKeys.detail(id), quotation)
    else void queryClient.invalidateQueries({ queryKey: quotationKeys.detail(id) })
    void queryClient.invalidateQueries({ queryKey: partKeys.all })
    void queryClient.invalidateQueries({ queryKey: requestKeys.detail(requestId) })
  }
}

/** Alta de un ítem (CU-14.1). La respuesta es la cotización completa. */
export function useCreateItem(id: number) {
  const afterChange = useAfterItemChange(id)
  return useMutation({
    mutationFn: (input: ItemCreate) => createItem(id, input),
    onSuccess: (quotation) => afterChange(quotation, quotation.request.id),
  })
}

/** Modificación de un ítem (CU-14.1, A17). La respuesta es la cotización completa. */
export function useUpdateItem(id: number, itemId: number) {
  const afterChange = useAfterItemChange(id)
  return useMutation({
    mutationFn: (input: ItemUpdate) => updateItem(id, itemId, input),
    onSuccess: (quotation) => afterChange(quotation, quotation.request.id),
  })
}

/** Baja de un ítem: responde `204`, así que el borrador se vuelve a pedir. */
export function useDeleteItem(id: number, requestId: number) {
  const afterChange = useAfterItemChange(id)
  return useMutation({
    mutationFn: (itemId: number) => deleteItem(id, itemId),
    onSuccess: () => afterChange(undefined, requestId),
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

/**
 * Genera el informe de una cotización (CU-20). No toca la cotización ni se guarda
 * nada en la caché: la URL firmada del PDF vence y cada pedido genera uno nuevo.
 */
export function useGenerateReport(id: number) {
  return useMutation({ mutationFn: (input: ReportRequest) => generateReport(id, input) })
}

/**
 * Sube el documento de la orden de compra en los tres pasos del contrato
 * (§3.16): lo registra, sube el contenido a la URL firmada y lo confirma.
 * Devuelve el archivo, cuyo `id` viaja como `documentId` al registrar.
 */
async function uploadPurchaseOrderDocument(id: number, file: File): Promise<PurchaseOrderDocument> {
  const ticket = await requestPurchaseOrderDocumentUpload(id, {
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
  })
  await uploadPurchaseOrderDocumentContent(ticket, file)
  return confirmPurchaseOrderDocument(id, ticket.file.id)
}

/** Adjuntar el documento de la orden de compra (CU-23). No cambia la cotización. */
export function useUploadPurchaseOrderDocument(id: number) {
  return useMutation({
    mutationFn: (file: File) => uploadPurchaseOrderDocument(id, file),
  })
}

/**
 * Registrar la orden de compra (CU-23). La respuesta es la cotización
 * completa; la solicitud se vuelve a pedir, porque puede pasar a Concluida y
 * su listado muestra el estado.
 */
export function useRegisterPurchaseOrder(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PurchaseOrderCreate) => registerPurchaseOrder(id, input),
    onSuccess: (quotation) => {
      queryClient.setQueryData(quotationKeys.detail(id), quotation)
      void queryClient.invalidateQueries({ queryKey: requestKeys.all })
    },
  })
}
