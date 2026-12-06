import { http } from '@/shared/api/http'
import type { Quotation, QuotationCreate, QuotationUpdate } from '../types/quotation'

const QUOTATIONS = '/quotations'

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

/** Emite un borrador: pasa a Cotizado (CU-14, pasos 13 a 15). */
export async function issueQuotation(id: number): Promise<Quotation> {
  const { data } = await http.post<Quotation>(`${QUOTATIONS}/${id}/issue`)
  return data
}
