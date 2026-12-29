import { http } from '@/shared/api/http'
import type { Page } from '@/shared/api/pagination'
import { uploadToSignedUrl } from '@/shared/api/signedUpload'
import type {
  CommercialConditionsInput,
  FactoryFilterOption,
  ItemCreate,
  ItemUpdate,
  ManagerFilterOption,
  PurchaseOrderCreate,
  PurchaseOrderDocument,
  PurchaseOrderDocumentInput,
  PurchaseOrderUploadTicket,
  Quotation,
  QuotationCreate,
  QuotationListItem,
  QuotationListParams,
  QuotationResponsible,
  QuotationUpdate,
  Report,
  ReportRequest,
} from '../types/quotation'

const QUOTATIONS = '/quotations'
const RESPONSIBLES = '/quotation-responsibles'

/**
 * Consulta de cotizaciones (CU-15): incluye los borradores, de la solicitud más
 * reciente a la más antigua. Los filtros sin valor no viajan.
 */
export async function listQuotations(params?: QuotationListParams): Promise<Page<QuotationListItem>> {
  const { data } = await http.get<Page<QuotationListItem>>(QUOTATIONS, { params })
  return data
}

/** Quienes crearon alguna cotización, para el filtro "Responsable" (CU-15). Sin paginar. */
export async function listResponsibles(): Promise<QuotationResponsible[]> {
  const { data } = await http.get<{ items: QuotationResponsible[] }>(RESPONSIBLES)
  return data.items
}

/** Fábricas con las inactivas, para el filtro "Fábrica" (CU-15): una cotización puede ser de una fábrica dada de baja. */
export async function listFactoryOptions(): Promise<FactoryFilterOption[]> {
  const { data } = await http.get<Page<FactoryFilterOption>>('/factories', {
    params: { includeInactive: true, limit: 100 },
  })
  return data.items
}

/**
 * Encargados de todas las fábricas, con los inactivos, para el filtro "Cliente" (CU-15):
 * se busca por lo escrito y cada uno trae su fábrica, que viaja junto con `managerId`.
 */
export async function searchManagerOptions(search: string): Promise<ManagerFilterOption[]> {
  const { data } = await http.get<Page<ManagerFilterOption>>('/managers', {
    params: { includeInactive: true, search: search || undefined, limit: 20 },
  })
  return data.items
}

/** Crea la cotización en Borrador con sus datos generales (CU-14, pasos 1 a 6). */
export async function createQuotation(input: QuotationCreate): Promise<Quotation> {
  const { data } = await http.post<Quotation>(QUOTATIONS, input)
  return data
}

export async function getQuotation(id: number): Promise<Quotation> {
  const { data } = await http.get<Quotation>(`${QUOTATIONS}/${id}`)
  return data
}

/** Datos generales de un borrador; la moneda no viaja (CU-14, A4). */
export async function updateQuotation(id: number, input: QuotationUpdate): Promise<Quotation> {
  const { data } = await http.patch<Quotation>(`${QUOTATIONS}/${id}`, input)
  return data
}

/** Elimina un borrador (CU-14, A10). Responde `204` sin cuerpo. */
export async function deleteQuotation(id: number): Promise<void> {
  await http.delete(`${QUOTATIONS}/${id}`)
}

/**
 * Registra o reemplaza las condiciones comerciales de un borrador (CU-14.3).
 * Responde la cotización completa, con los precios recalculados.
 */
export async function saveCommercialConditions(id: number, input: CommercialConditionsInput): Promise<Quotation> {
  const { data } = await http.put<Quotation>(`${QUOTATIONS}/${id}/commercial-conditions`, input)
  return data
}

/**
 * Agrega un ítem al borrador y registra la pieza si es nueva (CU-14.1).
 * Responde la cotización completa, con los totales recalculados.
 */
export async function createItem(id: number, input: ItemCreate): Promise<Quotation> {
  const { data } = await http.post<Quotation>(`${QUOTATIONS}/${id}/items`, input)
  return data
}

/** Modifica un ítem de un borrador: solo cambia lo que viaja. Responde la cotización completa. */
export async function updateItem(id: number, itemId: number, input: ItemUpdate): Promise<Quotation> {
  const { data } = await http.patch<Quotation>(`${QUOTATIONS}/${id}/items/${itemId}`, input)
  return data
}

/** Elimina un ítem de un borrador. Responde `204` sin cuerpo. */
export async function deleteItem(id: number, itemId: number): Promise<void> {
  await http.delete(`${QUOTATIONS}/${id}/items/${itemId}`)
}

/** Emite un borrador: pasa a Cotizado (CU-14, pasos 13 a 15). */
export async function issueQuotation(id: number): Promise<Quotation> {
  const { data } = await http.post<Quotation>(`${QUOTATIONS}/${id}/issue`)
  return data
}

/**
 * Genera el informe en PDF de una cotización emitida (CU-20, §3.12). La elección
 * del nivel de detalle no se guarda: cada pedido trae la suya. No cambia la cotización.
 */
export async function generateReport(id: number, input: ReportRequest): Promise<Report> {
  const { data } = await http.post<Report>(`${QUOTATIONS}/${id}/report`, input)
  return data
}

/**
 * Primer paso de la subida del documento de la orden de compra (§3.16):
 * registra el archivo y devuelve la URL firmada. Rechaza un formato o un
 * tamaño no admitidos con `400`, y una cotización que no admite la orden con `409`.
 */
export async function requestPurchaseOrderDocumentUpload(
  id: number,
  input: PurchaseOrderDocumentInput,
): Promise<PurchaseOrderUploadTicket> {
  const { data } = await http.post<PurchaseOrderUploadTicket>(`${QUOTATIONS}/${id}/purchase-order-documents`, input)
  return data
}

/** Segundo paso: el contenido va directo a la URL firmada. */
export async function uploadPurchaseOrderDocumentContent(ticket: PurchaseOrderUploadTicket, file: Blob): Promise<void> {
  await uploadToSignedUrl(ticket.upload, file)
}

/** Último paso: confirma que el contenido ya está subido. */
export async function confirmPurchaseOrderDocument(id: number, fileId: string): Promise<PurchaseOrderDocument> {
  const { data } = await http.post<PurchaseOrderDocument>(
    `${QUOTATIONS}/${id}/purchase-order-documents/${fileId}/confirm`,
  )
  return data
}

/**
 * Registra la orden de compra (CU-23): adjudica los ítems, crea una orden de
 * trabajo por cada uno y pasa la cotización a Adjudicado o Adjudicado parcial.
 * Responde la cotización completa.
 */
export async function registerPurchaseOrder(id: number, input: PurchaseOrderCreate): Promise<Quotation> {
  const { data } = await http.post<Quotation>(`${QUOTATIONS}/${id}/purchase-order`, input)
  return data
}
