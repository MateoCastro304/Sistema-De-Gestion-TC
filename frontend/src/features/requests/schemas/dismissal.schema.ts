import { z } from 'zod'

/** Largo máximo del motivo (contrato §3.11, `POST …/dismissal`). */
export const DISMISSAL_REASON_MAX_LENGTH = 500

/**
 * El formulario de "Desestimar solicitud" (CU-62): el motivo es obligatorio y
 * admite hasta 500 caracteres. Los mensajes son los del contrato.
 */
export const dismissalFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Ingresá el motivo de la desestimación')
    .max(DISMISSAL_REASON_MAX_LENGTH, 'El motivo admite hasta 500 caracteres'),
})

export type DismissalFormValues = z.infer<typeof dismissalFormSchema>

export const emptyDismissalForm: DismissalFormValues = { reason: '' }
