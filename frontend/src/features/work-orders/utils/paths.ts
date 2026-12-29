/** Las URLs de las órdenes de trabajo (la misma que `MODULE_PATHS` de los paneles). */
export const WORK_ORDERS_PATH = '/ordenes-de-trabajo'

export const workOrderPath = (id: number) => `${WORK_ORDERS_PATH}/${id}`
