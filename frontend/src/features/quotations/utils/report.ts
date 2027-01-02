import type { Quotation, ReportComponents, ReportDiscounts } from '../types/quotation'

/** Una opción del formulario "Generar documento": su valor, su rótulo y la ayuda del prototipo. */
export interface ReportOption<T> {
  value: T
  label: string
  help: string
}

export const COMPONENT_OPTIONS: ReportOption<ReportComponents>[] = [
  { value: 'NONE', label: 'No mostrarlos', help: 'Sólo el ítem de primer nivel con su precio.' },
  { value: 'DESCRIPTION', label: 'Descripción sin precio', help: 'Cada componente con su descripción y cantidad, sin importes.' },
  {
    value: 'WITH_PRICE',
    label: 'Con precio',
    help: 'Cada componente con su importe y una línea con los trabajos propios del conjunto.',
  },
]

export const DISCOUNT_OPTIONS: ReportOption<ReportDiscounts>[] = [
  { value: 'ITEMIZED', label: 'Discriminados', help: 'Muestra el importe, cada descuento y el total del ítem.' },
  { value: 'INCLUDED', label: 'Incluidos', help: 'Muestra sólo el precio unitario y el total, ya con los descuentos.' },
]

/** Por qué "Incluidos" no se puede elegir con componentes con precio (escenario 9). */
export const INCLUDED_UNAVAILABLE = 'No disponible con componentes con precio: esa opción exige descuentos discriminados.'

export const REPORT_MESSAGES = {
  componentsMissing: 'Elegí cómo mostrar los componentes',
  discountsMissing: 'Elegí cómo mostrar los descuentos',
}

/** El informe pregunta por los componentes solo si algún ítem tiene (conjuntos y reparaciones). */
export const hasComponents = (quotation: Pick<Quotation, 'items'>) =>
  quotation.items.some((item) => item.components.length > 0)

/** Los informes se generan sobre una cotización emitida (`QUOTATION_NOT_ISSUED` en un borrador). */
export const canGenerateReport = (status: Quotation['status']) => status !== 'DRAFT'
