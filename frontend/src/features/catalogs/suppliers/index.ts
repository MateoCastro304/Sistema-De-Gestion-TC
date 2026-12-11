export { SuppliersPage } from './pages/SuppliersPage'
export { NewSupplierPage } from './pages/NewSupplierPage'
export { SupplierDetailPage } from './pages/SupplierDetailPage'
// La carga del ítem de cotización (CU-14.1) elige proveedores de un tipo y
// puede registrar uno nuevo sin salir de la carga.
export { useSuppliers } from './api/useSuppliers'
export { useCreateSupplier } from './api/useCreateSupplier'
export { SUPPLIER_TYPE_LABELS } from './types/supplier'
export type { Supplier, SupplierType } from './types/supplier'
