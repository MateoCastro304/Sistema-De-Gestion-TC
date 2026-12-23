/** Rutas de la consulta de cotizaciones (CU-15). */
export const QUOTATIONS_PATH = '/cotizaciones'

export const quotationPath = (id: number) => `${QUOTATIONS_PATH}/${id}`

/** "Retomar": seguir cargando un borrador (CU-14). */
export const draftPath = (id: number) => `/cotizar/borrador/${id}`
