import { z } from 'zod'
import { cuitDigits, cuitError, formatCuit } from '@/shared/lib/cuit'
import type { Factory, FactoryInput, FactoryUpdateInput } from '../types/factory'

// Se reexporta para lo que ya lo importaba de acá.
export { formatCuit }

/** Mensajes del contrato (§3.9), iguales a los del backend. */
const CODE_FORMAT_MESSAGE =
  'Formato inválido: el código tiene exactamente 3 caracteres, letras, números o ambos (por ejemplo, OXY, 123 o A1B)'
const CUIT_FORMAT_MESSAGE = 'El formato debe ser XX-XXXXXXXX-X'

/**
 * Validación del formulario de fábrica (CU-58/59, contrato del Sprint 3). El
 * nombre, el código y el rubro son obligatorios; CUIT, dirección y condición
 * de pago son opcionales. El CUIT se acepta con o sin guiones.
 */
export const factoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresá el nombre de la fábrica')
    .max(100, 'Hasta 100 caracteres'),
  // En la modificación el campo está bloqueado y trae el código guardado, que ya es válido.
  code: z
    .string()
    .trim()
    .min(1, 'El código es obligatorio')
    .regex(/^[A-Za-z0-9]{3}$/, CODE_FORMAT_MESSAGE),
  cuit: z
    .string()
    .trim()
    .refine((value) => value === '' || cuitError(value) === null, CUIT_FORMAT_MESSAGE),
  categoryId: z.string().min(1, 'Elegí el rubro'),
  address: z.string().trim().max(200, 'Hasta 200 caracteres'),
  paymentTerms: z.string().trim().max(200, 'Hasta 200 caracteres'),
})

export type FactoryFormValues = z.infer<typeof factoryFormSchema>

export const emptyFactoryForm: FactoryFormValues = {
  name: '',
  code: '',
  cuit: '',
  categoryId: '',
  address: '',
  paymentTerms: '',
}

/** Texto opcional: vacío viaja como `null`. */
function optional(value: string): string | null {
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

/** Del formulario al alta: código en mayúsculas, CUIT en dígitos y opcionales vacíos como `null`. */
export function toFactoryInput(values: FactoryFormValues): FactoryInput {
  const cuit = values.cuit.trim()
  return {
    name: values.name.trim(),
    code: values.code.trim().toUpperCase(),
    cuit: cuit === '' ? null : cuitDigits(cuit),
    categoryId: values.categoryId,
    address: optional(values.address),
    paymentTerms: optional(values.paymentTerms),
  }
}

/** Del formulario a la modificación: lo mismo que el alta, sin el código, que no se modifica. */
export function toFactoryUpdateInput(values: FactoryFormValues): FactoryUpdateInput {
  const { code: _code, ...rest } = toFactoryInput(values)
  return rest
}

/** Una fábrica guardada, como valores del formulario de modificación. */
export function toFactoryFormValues(factory: Factory): FactoryFormValues {
  return {
    name: factory.name,
    code: factory.code,
    // Con guiones, igual que se muestra en lectura.
    cuit: factory.cuit ? formatCuit(factory.cuit) : '',
    categoryId: factory.categoryId,
    address: factory.address ?? '',
    paymentTerms: factory.paymentTerms ?? '',
  }
}
