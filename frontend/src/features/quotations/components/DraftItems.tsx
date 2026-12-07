import { Table, type Column } from '@/shared/components/ui'
import type { Quotation, QuotationItem } from '../types/quotation'
import { formatAmount, formatPercentage, itemCountLabel, partReference } from '../utils/format'

interface DraftItemsProps {
  quotation: Quotation
}

type ItemRow = QuotationItem & { accumulated: number }

/** "Brida ciega 4\" · variante: B". */
function partName(item: QuotationItem): string {
  return item.part.variant ? `${item.part.name} · variante: ${item.part.variant}` : item.part.name
}

/**
 * Los ítems de la cotización, en solo lectura: agregarlos, modificarlos y
 * quitarlos es de HU-14.1 y HU-14.2.
 */
export function DraftItems({ quotation }: DraftItemsProps) {
  const amount = (value: number) => formatAmount(quotation.currency, value)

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
          <span className="quotation-item__detail">
            {item.description} · plazo {item.deliveryDays} d. háb.
          </span>
          {/* El descuento propio del ítem (HU-14.3, prototipo 3.2). */}
          {item.discount && (
            <span className="quotation-item__discount">Desc. − {formatPercentage(item.discount.percentage)}</span>
          )}
        </div>
      ),
    },
    { header: 'Cant.', render: (item) => <span className="quotation-item__quantity">{item.quantity}</span> },
    { header: 'P. unitario', render: (item) => amount(item.unitPrice) },
    { header: 'Total', render: (item) => <span className="quotation-item__total">{amount(item.totalPrice)}</span> },
    { header: 'Acumulado', render: (item) => <span className="quotation-item__accumulated">{amount(item.accumulated)}</span> },
  ]

  return (
    <section className="card">
      <div className="quotation-card__head">
        <h2 className="card__title">Ítems</h2>
        <p className="quotation-items__count">
          {rows.length > 0
            ? `${itemCountLabel(rows.length)} · subtotal acumulado ${amount(quotation.totals.finalPrice)}`
            : 'Todavía no hay ítems.'}
        </p>
      </div>
      {rows.length > 0 && <Table columns={columns} data={rows} rowKey={(item) => item.id} />}
    </section>
  )
}
