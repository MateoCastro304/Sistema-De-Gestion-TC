import { Table, ValueOrDash, type Column } from '@/shared/components/ui'
import type { PlannedStep, PlannedStepKind } from '../types/work-order'

/** El "Tipo" de cada paso, como el prototipo (`hojaDeRuta`); "Repuesto" no figura ahí y sale del contrato. */
const KIND_LABEL: Record<PlannedStepKind, string> = {
  MATERIAL: 'Material',
  OWN_PROCESS: 'Proceso propio',
  OUTSOURCED_PROCESS: 'Tercerizado',
  PAINTING: 'Pintura',
  SPARE_PART: 'Repuesto',
}

const UNIT_LABEL = { KG: 'kg', M: 'm' } as const

const decimals = (value: number) =>
  value.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Horas como el prototipo: "1,50" o "2" (sin ",00"). */
const hours = (value: number) => `${decimals(value).replace(/,00$/, '')} h por unidad`

/** "Tarea": el nombre del paso, con la ruta del componente adelante ("Eje › Torneado"). */
function task(step: PlannedStep): string {
  const name = step.kind === 'MATERIAL' && step.description ? `${step.name} · ${step.description}` : step.name
  return [...step.componentPath, name].join(' › ')
}

/** "Detalle": cantidades, horas y proveedor, sin importes (D-115). */
function detail(step: PlannedStep): string | null {
  const supplier = step.supplier?.legalName
  switch (step.kind) {
    case 'MATERIAL':
      return [step.quantity !== null && `${decimals(step.quantity)} ${step.unit ? UNIT_LABEL[step.unit] : ''}`.trim(), supplier]
        .filter(Boolean)
        .join(' · ')
    case 'OWN_PROCESS':
      return [step.description, step.hoursPerUnit !== null && hours(step.hoursPerUnit)].filter(Boolean).join(' · ')
    case 'OUTSOURCED_PROCESS':
      return [step.description, supplier].filter(Boolean).join(' · ')
    case 'PAINTING':
      return [step.hoursPerUnit !== null && hours(step.hoursPerUnit), supplier].filter(Boolean).join(' · ') || null
    case 'SPARE_PART':
      return [step.quantity !== null && `${decimals(step.quantity).replace(/,00$/, '')} por unidad`, supplier]
        .filter(Boolean)
        .join(' · ')
  }
}

/**
 * "Hoja de ruta": el plan cotizado, paso por paso y sin importes (D-115). No
 * es la hoja de ruta de CU-27: la API no informa el estado de cada paso, así
 * que no lleva la columna "Estado" del prototipo.
 */
export function RouteSheet({ steps }: { steps: PlannedStep[] }) {
  const columns: Column<PlannedStep>[] = [
    { header: 'Paso', render: (s) => <b>{s.position}</b> },
    { header: 'Tarea', render: (s) => <b>{task(s)}</b> },
    { header: 'Tipo', render: (s) => KIND_LABEL[s.kind] },
    { header: 'Detalle', render: (s) => <ValueOrDash value={detail(s)} /> },
  ]

  return (
    <section className="card">
      <h2 className="card__title">Hoja de ruta</h2>
      <Table columns={columns} data={steps} rowKey={(s) => s.position} />
      <p className="form-field__hint">
        Sin precios, costos hora ni precio pactado: esa información no se muestra en el taller.
      </p>
    </section>
  )
}
