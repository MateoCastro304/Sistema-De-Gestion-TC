// Puerta de entrada de la feature Materiales: lo único que se usa desde afuera.
export { MaterialsPage } from './pages/MaterialsPage'
// La carga del ítem de cotización (CU-14.1) elige el material del catálogo y
// puede registrar uno nuevo sin salir de la carga.
export { MaterialFormModal } from './components/MaterialFormModal'
export { useMaterials } from './api/materials.queries'
export type { Material } from './types/material'
