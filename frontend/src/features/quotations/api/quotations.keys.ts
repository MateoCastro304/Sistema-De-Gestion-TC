/**
 * Claves de React Query de cotizaciones. El listado (`GET /quotations`) es de
 * HU-15: cuando llegue, cuelga de `all` y las mutaciones lo invalidan.
 */
export const quotationKeys = {
  all: ['quotations'] as const,
  detail: (id: number) => [...quotationKeys.all, 'detail', id] as const,
}
