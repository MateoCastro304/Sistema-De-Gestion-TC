import { FieldLabel, Input, Select } from '@/shared/components/ui'
import type { SelectOption } from '@/shared/components/ui'
import type {
  FactoryFilterOption,
  QuotationResponsible,
  QuotationStatus,
} from '../types/quotation'
import { fullName, QUOTATION_STATUS } from '../utils/format'
import { ManagerFilter } from './ManagerFilter'
import {
  DRAWING_MAX_LENGTH,
  hasActiveFilters,
  type QuotationFilterState,
} from '../utils/listFilters'

interface QuotationFiltersProps {
  value: QuotationFilterState
  /** Cambia uno o varios filtros a la vez (al elegir un encargado se completa su fábrica). */
  onChange: (patch: Partial<QuotationFilterState>) => void
  onClear: () => void
  factories: FactoryFilterOption[]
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
 * Filtros del listado de cotizaciones: se aplican en vivo. Compactos y con la
 * fábrica antes que el encargado (DTC-318; el prototipo los tenía más grandes).
 * La búsqueda por descripción no está acá sino en el buscador de la barra
 * de herramientas.
 */
export function QuotationFilters({
  value,
  onChange,
  onClear,
  factories,
  responsibles,
  rangeInvalid,
}: QuotationFiltersProps) {
  const factoryOptions: SelectOption[] = [
    { value: '', label: 'Todas las fábricas' },
    ...factories.map((f) => ({ value: f.id, label: f.legalName })),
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
          <FieldLabel htmlFor="filter-factory">Fábrica</FieldLabel>
          <Select
            id="filter-factory"
            value={value.factoryId}
            onChange={(factoryId) => onChange({ factoryId, managerId: '' })}
            options={factoryOptions}
          />
        </div>

        <ManagerFilter
          id="filter-manager"
          value={value.managerId}
          // El contrato pide la fábrica junto con el encargado.
          onSelect={(manager) =>
            onChange(manager ? { managerId: manager.id, factoryId: manager.factoryId } : { managerId: '' })
          }
        />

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

        {/* Las dos fechas van juntas: son un solo rango. */}
        <div className="filters__dates">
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
      </div>
    </section>
  )
}
