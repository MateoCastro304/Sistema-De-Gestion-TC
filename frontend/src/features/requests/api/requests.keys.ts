/**
 * Claves de React Query de solicitudes. Las exporta el `index.ts`: la
 * cotización las invalida, porque crear o eliminar una cotización cambia el
 * estado de su solicitud y la lista de sus cotizaciones.
 */
export const requestKeys = {
  all: ['quotation-requests'] as const,
  detail: (id: number) => [...requestKeys.all, 'detail', id] as const,
}
