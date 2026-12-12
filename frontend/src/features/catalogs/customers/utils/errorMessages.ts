import { isApiError, type FieldError } from '@/shared/api/ApiError'
import type { FactoryFormValues } from '../schemas/factory.schema'

/**
 * Mensajes para el usuario cuando falla una operación de fábricas o
 * encargados. Se decide por el `code` del contrato (§3.9, §3.10); los errores
 * de un campo (`details` del 400 y del 409 de unicidad) se marcan en el campo.
 */

/** Sin red, backend caído, error 500 o sin permisos: `http.ts` ya arma el mensaje en español. */
function transportMessage(error: unknown): string | null {
  if (!isApiError(error)) return null
  return error.isNetworkError || error.isServer || error.isAuth ? error.message : null
}

/** Campo de la API → campo del formulario de fábrica (el nombre viaja como `legalName`). */
const FACTORY_FIELDS: Record<string, keyof FactoryFormValues> = {
  legalName: 'name',
  code: 'code',
  cuit: 'cuit',
  categoryId: 'categoryId',
  address: 'address',
  paymentTerms: 'paymentTerms',
}

/** Error de un campo del formulario de fábrica. */
export interface FactoryFieldError {
  field: keyof FactoryFormValues
  message: string
}

/**
 * Errores de campo que informa la API al registrar o modificar una fábrica:
 * formato (400 `VALIDATION_ERROR`) y unicidad del código, el CUIT o el nombre
 * (409 `FACTORY_CODE_TAKEN`, `FACTORY_CUIT_TAKEN`, `FACTORY_NAME_TAKEN`).
 */
export function factoryFieldErrors(error: unknown): FactoryFieldError[] {
  if (!isApiError(error)) return []
  return error.details
    .filter((detail: FieldError) => detail.field in FACTORY_FIELDS)
    .map((detail) => ({ field: FACTORY_FIELDS[detail.field], message: detail.message }))
}

/** Mensaje de aviso (toast) de una fábrica cuando el error no es de un campo. */
export function factoryErrorMessage(error: unknown, fallback: string): string {
  const transport = transportMessage(error)
  if (transport) return transport
  if (isApiError(error)) {
    switch (error.code) {
      case 'FACTORY_INACTIVE':
        return 'La fábrica está dada de baja: no se puede modificar.'
      case 'FACTORY_NOT_FOUND':
        return 'La fábrica ya no existe.'
    }
  }
  return fallback
}

export function customerErrorMessage(error: unknown, fallback: string): string {
  const transport = transportMessage(error)
  if (transport) return transport
  if (isApiError(error)) {
    switch (error.code) {
      case 'FACTORY_INACTIVE':
        return 'La fábrica está dada de baja: no se le pueden agregar ni modificar encargados.'
      case 'MANAGER_MAIL_TAKEN':
        return 'Ya existe un encargado con ese email en esta fábrica.'
      case 'MANAGER_INACTIVE':
        return 'El encargado ya estaba dado de baja.'
      case 'MANAGER_NOT_FOUND':
      case 'FACTORY_NOT_FOUND':
        return 'El encargado o su fábrica ya no existen.'
    }
  }
  return fallback
}

/** Nombre y apellido juntos. El apellido es opcional: sin él no queda un espacio suelto. */
export function customerFullName(customer: { firstName: string; lastName: string }): string {
  return `${customer.firstName} ${customer.lastName}`.trim()
}

/**
 * Aviso del alta cuando el backend reactivó una fábrica dada de baja con ese
 * CUIT (200, D-96), junto con los encargados que se habían dado de baja con ella.
 */
export function reactivatedMessage(activeManagerCount: number): string {
  if (activeManagerCount === 0) return 'Fábrica reactivada.'
  if (activeManagerCount === 1) return 'Fábrica reactivada junto con su encargado.'
  return `Fábrica reactivada junto con sus ${activeManagerCount} encargados.`
}
