import { useProcessTypes } from '@/features/catalogs/process-types'
import { useSuppliers, type SupplierType } from '@/features/catalogs/suppliers'

/** Los listados de proveedores y de tipos de proceso admiten hasta 100 por página. */
const LIMIT = 100

/** Los proveedores de un tipo, por razón social (`provOpts` del prototipo). */
export function useSupplierOptions(type: SupplierType) {
  const suppliers = useSuppliers({ type, limit: LIMIT })
  return (suppliers.data?.items ?? [])
    .slice()
    .sort((a, b) => a.legalName.localeCompare(b.legalName, 'es'))
    .map((supplier) => ({ value: String(supplier.id), label: supplier.legalName }))
}

/** Los tipos de proceso del catálogo. */
export function useItemProcessTypes() {
  return useProcessTypes({ limit: LIMIT })
}

/**
 * Pide los catálogos de la carga apenas se abre, para que las listas de
 * proveedores y de tipos de proceso ya estén cuando se agrega una fila.
 */
export function useItemCatalogs() {
  useSupplierOptions('MATERIAL')
  useSupplierOptions('PROCESS')
  useSupplierOptions('PAINT')
  useSupplierOptions('REPLACEMENT')
  useItemProcessTypes()
}
