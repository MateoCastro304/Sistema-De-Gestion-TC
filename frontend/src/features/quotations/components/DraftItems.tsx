import { useState } from 'react'
import { useNavigate } from 'react-router'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { Badge, Button, Table, TrashButton, type Column } from '@/shared/components/ui'
import { countComponents } from '../schemas/item.schema'
import type { Quotation, QuotationItem } from '../types/quotation'
import { formatAmount, formatPercentage, itemCountLabel, partReference } from '../utils/format'
import { itemTypeText } from '../utils/itemText'
import { DeleteItemModal } from './DeleteItemModal'

interface DraftItemsProps {
  /** El detalle de la consulta (CU-15): se ven los ítems, sin acciones de carga ni siquiera en un borrador. */
  readOnly?: boolean
  quotation: Quotation
}

type ItemRow = QuotationItem & { accumulated: number }

/** "Brida ciega 4\" · variante: B". */
function partName(item: QuotationItem): string {
  return item.part.variant ? `${item.part.name} · variante: ${item.part.variant}` : item.part.name
}

const itemPath = (quotationId: number, itemId: number | 'nuevo') => `/cotizar/borrador/${quotationId}/items/${itemId}`

/**
 * Los ítems de la cotización. En un borrador se agregan, se modifican y se
 * eliminan (HU-14.1); emitida, solo se ven.
 */
export function DraftItems({ quotation, readOnly = false }: DraftItemsProps) {
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState<QuotationItem | null>(null)
  const isAwarded = quotation.status === 'AWARDED' || quotation.status === 'PARTIALLY_AWARDED'
  const isDraft = quotation.status === 'DRAFT' && !readOnly
  const amount = (value: number) => formatAmount(quotation.currency, value)
  const addItem = () => void navigate(itemPath(quotation.id, 'nuevo'))

  // Cada fila suma su total a los de las anteriores.
  const rows: ItemRow[] = quotation.items.map((item, index) => ({
    ...item,
    accumulated: quotation.items.slice(0, index + 1).reduce((sum, previous) => sum + previous.totalPrice, 0),
  }))

  const columns: Column<ItemRow>[] = [
    { header: 'N.º', render: (item) => <span className="quotation-item__number">{item.position}</span> },
    {
      header: 'Pieza y descripción',
      render: (item) => (
        <div className="quotation-item">
          <span className="quotation-item__part">{partReference(item)}</span>
          <span className="quotation-item__part-name">{partName(item)}</span>
          {/* Un conjunto o una reparación, con cuántos componentes tiene en todos los niveles (CU-14.2). */}
          {item.type !== 'SINGLE_PART' && (
            <span className="quotation-item__discount">{itemTypeText(item.type, countComponents(item))}</span>
          )}
          <span className="quotation-item__detail">
            {item.description} · plazo {item.deliveryDays} d. háb.
          </span>
          {/* El descuento propio del ítem (HU-14.3, prototipo 3.2). */}
          {item.discount && (
            <span className="quotation-item__discount">Desc. − {formatPercentage(item.discount.percentage)}</span>
          )}
          {/* Con la orden de compra registrada (CU-23), si el ítem entró o no. */}
          {isAwarded && (
            <span>
              <Badge variant={item.awarded ? 'verde' : 'neutral'}>{item.awarded ? 'Adjudicado' : 'No adjudicado'}</Badge>
            </span>
          )}
        </div>
      ),
    },
    { header: 'Cant.', render: (item) => <span className="quotation-item__quantity">{item.quantity}</span> },
    { header: 'P. unitario', render: (item) => amount(item.unitPrice) },
    { header: 'Total', render: (item) => <span className="quotation-item__total">{amount(item.totalPrice)}</span> },
    { header: 'Acumulado', render: (item) => <span className="quotation-item__accumulated">{amount(item.accumulated)}</span> },
  ]
  if (isDraft) {
    columns.push({
      header: '',
      render: (item) => (
        <span className="quotation-item__actions">
          <button
            type="button"
            className="quotation-item__edit"
            title={`Editar ítem ${item.position}`}
            aria-label={`Editar ítem ${item.position}`}
            onClick={() => void navigate(itemPath(quotation.id, item.id))}
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13.5 3.5l3 3L7 16H4v-3zM11.5 5.5l3 3" />
            </svg>
          </button>
          <TrashButton label={`Eliminar ítem ${item.position}`} onClick={() => setDeleting(item)} />
        </span>
      ),
    })
  }

  return (
    <section className="card">
      <div className="quotation-card__head quotation-items__head">
        <div className="quotation-items__title">
          <h2 className="card__title">Ítems</h2>
          <p className="quotation-items__count">
            {rows.length > 0
              ? `${itemCountLabel(rows.length)} · subtotal acumulado ${amount(quotation.totals.finalPrice)}`
              : 'Todavía no hay ítems.'}
          </p>
        </div>
        {isDraft && <Button onClick={addItem}>+ Agregar ítem</Button>}
      </div>
      {rows.length > 0 ? (
        <Table columns={columns} data={rows} rowKey={(item) => item.id} />
      ) : (
        <EmptyState
          title="Todavía no hay ítems."
          action={isDraft && <Button onClick={addItem}>+ Agregar el primer ítem</Button>}
        >
          Una cotización necesita al menos un ítem para cargar las condiciones comerciales y emitirse.
        </EmptyState>
      )}
      {deleting && <DeleteItemModal quotation={quotation} item={deleting} onClose={() => setDeleting(null)} />}
    </section>
  )
}
