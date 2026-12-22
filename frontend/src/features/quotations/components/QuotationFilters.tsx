import { FieldLabel, Input, Select } from '@/shared/components/ui'
import type { SelectOption } from '@/shared/components/ui'
import type {
  FactoryFilterOption,
  ManagerFilterOption,
  QuotationResponsible,
  QuotationStatus,
} from '../types/quotation'
import { fullName, QUOTATION_STATUS } from '../utils/format'
import {
  DRAWING_MAX_LENGTH,
  hasActiveFilters,
  type QuotationFilterState,
} from '../utils/listFilters'

interface QuotationFiltersProps {
  value: QuotationFilterState
  /** Cambia uno o varios filtros a la vez (al cambiar de fábrica se limpia el encargado). */
  onChange: (patch: Partial<QuotationFilterState>) => void
  onClear: () => void
  factories: FactoryFilterOption[]
  managers: ManagerFilterOption[]
  responsibles: QuotationResponsible[]
  /** El rango "desde / hasta" está al revés: el aviso va en el campo "hasta". */
  rangeInvalid: boolean
}

const STATUS_OPTIONS: SelectOption<QuotationStatus | ''>[] = [
  { value: '', label: 'Todos los estados' },
  ...(Object.keys(QUOTATION_STATUS) as QuotationStatus[]).map((status) => ({
    value: status,
    label: QUOTATION_STATUS[status].label,
  })),
]

/**
 * Filtros del listado de cotizaciones (prototipo V4.0): se aplican en vivo.
 * La búsqueda por descripción no está acá sino en el buscador de la barra
 * de herramientas.
 */
export function QuotationFilters({
  value,
  onChange,
  onClear,
  factories,
  managers,
  responsibles,
  rangeInvalid,
}: QuotationFiltersProps) {
  const factoryOptions: SelectOption[] = [
    { value: '', label: 'Todas las fábricas' },
    ...factories.map((f) => ({ value: f.id, label: f.legalName })),
  ]
  const managerOptions: SelectOption[] = [
    { value: '', label: 'Todos los encargados' },
    ...managers.map((m) => ({ value: m.id, label: `${m.firstName} ${m.lastName}`.trim() })),
  ]
  const responsibleOptions: SelectOption[] = [
    { value: '', label: 'Todos los responsables' },
    ...responsibles.map((r) => ({ value: String(r.id), label: fullName(r) })),
  ]

  return (
    <section className="card filters" aria-label="Filtros de cotizaciones">
      <div className="filters__head">
        <h2 className="filters__title">Filtros</h2>
        {hasActiveFilters(value) && (
          <button type="button" className="link-inline" onClick={onClear}>
            Limpiar filtros
          </button>
        )}
      </div>

      <div className="filters__grid">
        <div className="form-field">
          <FieldLabel htmlFor="filter-manager">Cliente</FieldLabel>
          <Select
            id="filter-manager"
            value={value.managerId}
            onChange={(managerId) => onChange({ managerId })}
            options={managerOptions}
            // El contrato pide la fábrica junto con el encargado.
            disabled={value.factoryId === ''}
          />
        </div>

        <div className="form-field">
          <FieldLabel htmlFor="filter-factory">Fábrica</FieldLabel>
          <Select
            id="filter-factory"
            value={value.factoryId}
            onChange={(factoryId) => onChange({ factoryId, managerId: '' })}
            options={factoryOptions}
          />
        </div>

        <Input
          id="filter-drawing"
          type="search"
          label="Plano o código"
          title="N.º de plano o código interno de la pieza"
          placeholder="Ej: P-450"
          maxLength={DRAWING_MAX_LENGTH}
          value={value.drawing}
          onChange={(event) => onChange({ drawing: event.target.value })}
        />

        <div className="form-field">
          <FieldLabel htmlFor="filter-status">Estado</FieldLabel>
          <Select
            id="filter-status"
            value={value.status}
            onChange={(status) => onChange({ status })}
            options={STATUS_OPTIONS}
          />
        </div>

        <div className="form-field">
          <FieldLabel htmlFor="filter-responsible">Responsable</FieldLabel>
          <Select
            id="filter-responsible"
            value={value.responsibleId}
            onChange={(responsibleId) => onChange({ responsibleId })}
            options={responsibleOptions}
          />
        </div>

        <Input
          id="filter-date-from"
          type="date"
          label="Solicitud desde"
          value={value.requestDateFrom}
          aria-invalid={rangeInvalid || undefined}
          onChange={(event) => onChange({ requestDateFrom: event.target.value })}
        />

        <Input
          id="filter-date-to"
          type="date"
          label="Solicitud hasta"
          value={value.requestDateTo}
          error={rangeInvalid ? 'La fecha «hasta» es anterior a la fecha «desde».' : undefined}
          onChange={(event) => onChange({ requestDateTo: event.target.value })}
        />
      </div>
    </section>
  )
}
