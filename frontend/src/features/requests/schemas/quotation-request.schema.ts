import { z } from 'zod'
import type { QuotationRequestInput, RequesterOption } from '../types/quotation-request'
import { todayInCordoba } from '../utils/dates'

/** Topes del contrato (§3.11, `POST /quotation-requests`). Los marca el `maxLength` del campo. */
export const CUSTOMER_REFERENCE_MAX_LENGTH = 60
export const DESCRIPTION_MAX_LENGTH = 1000

/**
 * Formulario de alta de la solicitud (CU-13). Los mensajes son los del
 * contrato y del prototipo. La documentación no está acá: se elige aparte y
 * se sube después del alta (D-57).
 *
 * Lo que solo la API sabe NO se valida acá: que el encargado siga activo
 * (422 REQUESTER_INACTIVE) o que el Encargado de Cotización siga
 * disponible (422 ASSIGNEE_NOT_AVAILABLE).
 */
export const quotationRequestFormSchema = z.object({
  /** El id del encargado elegido en el buscador; `null` mientras no se eligió nadie. */
  managerId: z
    .string()
    .nullable()
    .refine((id) => id !== null, 'Elegí el encargado cliente solicitante'),
  requestDate: z
    .string()
    .min(1, 'Ingresá la fecha de solicitud')
    // `AAAA-MM-DD` se compara bien como texto.
    .refine((date) => date <= todayInCordoba(), 'La fecha de solicitud no puede ser futura'),
  customerReference: z.string(),
  description: z.string().trim().min(1, 'Describí el trabajo solicitado'),
  /** El id del Encargado de Cotización como texto (el valor del `Select`); `''` sin elegir. */
  assigneeId: z.string().min(1, 'Elegí el Encargado de Cotización al que se asigna'),
})

export type QuotationRequestFormValues = z.input<typeof quotationRequestFormSchema>

/** Formulario vacío del alta: propone la fecha del día. */
export function emptyQuotationRequestForm(): QuotationRequestFormValues {
  return { managerId: null, requestDate: todayInCordoba(), customerReference: '', description: '', assigneeId: '' }
}

/** Cuerpo del alta. La fábrica sale del encargado elegido. */
export function toQuotationRequestInput(
  values: QuotationRequestFormValues,
  manager: RequesterOption,
): QuotationRequestInput {
  const reference = values.customerReference.trim()
  return {
    factoryId: Number(manager.factoryId),
    managerId: Number(manager.id),
    requestDate: values.requestDate,
    customerReference: reference === '' ? null : reference,
    description: values.description.trim(),
    assigneeId: Number(values.assigneeId),
  }
}
