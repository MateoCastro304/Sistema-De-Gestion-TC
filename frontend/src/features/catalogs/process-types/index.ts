export { ProcessTypesPage } from './pages/ProcessTypesPage'
export { NewProcessTypePage } from './pages/NewProcessTypePage'
export { ProcessTypeDetailPage } from './pages/ProcessTypeDetailPage'
// El valor del dólar propuesto al cotizar (CU-14) sale del mismo endpoint y comparte la caché.
export { useExchangeRate } from './api/process-types.queries'
// La carga del ítem de cotización (CU-14.1) elige tipos de proceso y puede
// registrar uno nuevo sin salir de la carga.
export { useProcessTypes, useCreateProcessType } from './api/process-types.queries'
export type { ProcessType } from './types/process-type'
