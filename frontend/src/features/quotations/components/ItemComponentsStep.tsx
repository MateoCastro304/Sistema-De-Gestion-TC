import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { Table, TrashButton, type Column } from '@/shared/components/ui'
import type { ItemFormValues } from '../schemas/item.schema'
import type { Currency } from '../types/quotation'
import type { ComponentCosts } from '../utils/itemCosts'
import { formatAmount } from '../utils/format'
import { ITEM_TYPE_LABELS } from '../utils/itemText'

interface ItemComponentsStepProps {
  /** Los componentes del ítem (o del componente) que se está cargando, con su costo. */
  components: ComponentCosts[]
  /** Σ costo total de los componentes. */
  componentsCost: number
  currency: Currency
  /** La cantidad que multiplica la cantidad por conjunto (la del ítem, o la efectiva de este componente). */
  quantity: number | null
  /** Si lo que se carga es un componente: el texto lo aclara. */
  component: boolean
  /** "P-210 · Eje" o "Pieza nueva": la pieza de un componente, para la tabla. */
  partText: (component: ItemFormValues) => string
  /** "Un conjunto tiene que tener al menos un componente…", al intentar avanzar sin ninguno. */
  error?: string
  /** En la edición, si cambió la cantidad con componentes cargados: de cuánto a cuánto. */
  quantityChange: { from: number; to: number } | null
  onAdd: () => void
  onEdit: (index: number) => void
  onDelete: (index: number) => void
}

/** Una fila de la tabla: un componente en cualquier nivel, o la suma. */
type Row =
  | { kind: 'component'; key: string; level: number; index: number; entry: ComponentCosts }
  | { kind: 'total'; key: string }

/** Los componentes en todos los niveles, cada subcomponente debajo del que lo contiene. */
function flatten(components: ComponentCosts[], level = 0, prefix = ''): Row[] {
  return components.flatMap((entry, index) => {
    const key = `${prefix}${index}`
    return [
      { kind: 'component' as const, key, level, index, entry },
      ...flatten(entry.costs.components, level + 1, `${key}.`),
    ]
  })
}

/**
 * "Componentes" (CU-14.2): la lista de componentes con su cantidad por
 * conjunto, su cantidad efectiva y su costo total, en todos los niveles; la
 * suma; "+ Agregar componente". Solo los del primer nivel se editan o se
 * eliminan desde acá (prototipo, `cv`).
 */
export function ItemComponentsStep({
  components,
  componentsCost,
  currency,
  quantity,
  component,
  partText,
  error,
  quantityChange,
  onAdd,
  onEdit,
  onDelete,
}: ItemComponentsStepProps) {
  const money = (value: number) => formatAmount(currency, value)
  const rows: Row[] = [...flatten(components), { kind: 'total', key: 'total' }]

  const columns: Column<Row>[] = [
    {
      header: 'Componente',
      render: (row) =>
        row.kind === 'total' ? (
          <b>Suma de los componentes</b>
        ) : (
          <div className="quotation-item">
            <span className="quotation-item__part">
              {'↳ '.repeat(row.level)}
              {partText(row.entry.values)}
            </span>
            <span className="quotation-item__detail">
              {row.entry.values.description}
              {row.entry.values.type !== 'SINGLE_PART' && ` · ${ITEM_TYPE_LABELS[row.entry.values.type].toLowerCase()}`}
            </span>
          </div>
        ),
    },
    {
      header: 'Por conjunto',
      render: (row) =>
        row.kind === 'component' && <span className="quotation-item__quantity">{row.entry.values.quantityPerAssembly}</span>,
    },
    { header: 'Cantidad efectiva', render: (row) => row.kind === 'component' && `${row.entry.effectiveQuantity} u.` },
    {
      header: 'Costo total',
      render: (row) => (
        <span className="quotation-item__total">
          {money(row.kind === 'total' ? componentsCost : row.entry.costs.totalCost)}
        </span>
      ),
    },
    {
      header: '',
      render: (row) =>
        row.kind === 'component' &&
        row.level === 0 && (
          <span className="quotation-item__actions">
            <button
              type="button"
              className="quotation-item__edit"
              title={`Editar ${row.entry.values.description}`}
              aria-label={`Editar ${row.entry.values.description}`}
              onClick={() => onEdit(row.index)}
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M13.5 3.5l3 3L7 16H4v-3zM11.5 5.5l3 3" />
              </svg>
            </button>
            <TrashButton label={`Eliminar ${row.entry.values.description}`} onClick={() => onDelete(row.index)} />
          </span>
        ),
    },
  ]

  return (
    <>
      <div className="item-section-title">
        <h3>Componentes</h3>
        <span className="item-section-title__text">
          {`Cada componente se carga como un ítem: pieza, cantidad por conjunto y sus costos. Su cantidad efectiva es la cantidad por conjunto × ${quantity || '—'}${component ? ' (la cantidad efectiva de este componente)' : ''}. No tiene precio propio frente al cliente.`}
        </span>
      </div>
      {quantityChange && (
        <div className="form-notice form-notice--warning" role="alert">
          <p>
            {`Cambiaste la cantidad de ${quantityChange.from} a ${quantityChange.to}: se recalcularon las cantidades efectivas y los costos por unidad de los componentes, pero no los de lote. Revisá el material, los tercerizados y el insumo de pintura de cada componente.`}
          </p>
        </div>
      )}
      {components.length > 0 ? (
        <Table
          columns={columns}
          data={rows}
          rowKey={(row) => row.key}
          rowClassName={(row) =>
            row.kind === 'total' ? 'table__row--total' : row.level > 0 ? 'table__row--sub' : undefined
          }
        />
      ) : (
        <EmptyState title="Todavía no hay componentes.">
          Agregá al menos uno: cada componente se carga con su pieza, su cantidad por conjunto y sus costos.
        </EmptyState>
      )}
      {error && (
        <p className="field-alert" role="alert">
          {error}
        </p>
      )}
      <div className="item-list-actions">
        <button type="button" className="item-add" onClick={onAdd}>
          + Agregar componente
        </button>
      </div>
    </>
  )
}
