import { useWatch, type UseFormReturn } from 'react-hook-form'
import { CheckBox, FieldLabel, Input, Table, ValueOrDash, type Column } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import { roundMoney } from '@/shared/lib/money'
import {
  MAX_PURCHASE_ORDER_NOTES,
  agreedPrice,
  isAdjusted,
  type PurchaseOrderContext,
  type PurchaseOrderValues,
} from '../schemas/purchase-order.schema'
import type { Quotation, QuotationItem } from '../types/quotation'
import { formatAmount, formatWeekdayDate, partReference } from '../utils/format'
import { agreedDeliveryDate, countComponents } from '../utils/purchaseOrder'

interface PurchaseOrderItemsProps {
  form: UseFormReturn<PurchaseOrderValues>
  quotation: Quotation
  context: PurchaseOrderContext
}

interface ItemRow {
  item: QuotationItem
  index: number
  selected: boolean
  price: string
}

/** "Buje · plazo 10 d. háb." y, en un conjunto, cuántos componentes lleva (prototipo, `desc`). */
function itemDetail(item: QuotationItem): string {
  const components = countComponents(item.components)
  const assembly = components
    ? ` · conjunto con ${components === 1 ? '1 componente' : `${components} componentes`}`
    : ''
  return `${item.description}${assembly} · plazo ${item.deliveryDays} d. háb.`
}

/**
 * La tarjeta "Ítems a adjudicar" (CU-23, pasos 5 a 7): los ítems de primer
 * nivel con su casillero, el precio pactado (precargado con el cotizado), el
 * total y la entrega pactada; debajo, las observaciones, obligatorias si se
 * ajustó un precio.
 */
export function PurchaseOrderItems({ form, quotation, context }: PurchaseOrderItemsProps) {
  const { register, setValue, formState } = form
  const { errors } = formState
  const values = useWatch({ control: form.control, name: 'items' })
  const date = useWatch({ control: form.control, name: 'date' })
  const amount = (value: number) => formatAmount(quotation.currency, value)
  const anyAdjusted = values.some((item) => isAdjusted(item, context))

  const rows: ItemRow[] = quotation.items.map((item, index) => ({
    item,
    index,
    selected: values[index]?.selected ?? false,
    price: values[index]?.price ?? '',
  }))

  // La tabla no pinta clases por fila: el ítem sin tildar se apaga celda por
  // celda, menos el casillero (prototipo, `table__row--off`).
  const off = (selected: boolean) => cn(!selected && 'oc-items__cell--off')

  const columns: Column<ItemRow>[] = [
    {
      header: '',
      render: ({ item, index, selected }) => (
        <label className="check-label">
          <CheckBox
            checked={selected}
            onChange={() => setValue(`items.${index}.selected`, !selected, { shouldDirty: true })}
            label={`Adjudicar el ítem ${item.position}`}
          />
        </label>
      ),
    },
    {
      header: 'Ítem',
      render: ({ item, selected }) => (
        <div className={cn('quotation-item', !selected && 'oc-items__cell--off')}>
          <span className="quotation-item__part">
            {item.position} · {partReference(item)}
          </span>
          <span className="quotation-item__detail">{itemDetail(item)}</span>
        </div>
      ),
    },
    {
      header: 'Cant.',
      render: ({ item, selected }) => (
        <span className={cn('quotation-item__quantity', !selected && 'oc-items__cell--off')}>{item.quantity}</span>
      ),
    },
    {
      header: 'Precio pactado c/u',
      render: ({ item, index, selected, price }) => {
        const quoted = amount(item.unitPrice)
        const adjusted = isAdjusted({ itemId: item.id, selected, price }, context)
        return (
          <div className={cn('oc-price', off(selected))}>
            <Input
              prefix={quotation.currency === 'USD' ? 'US$' : '$'}
              inputMode="decimal"
              disabled={!selected}
              aria-label={`Precio pactado del ítem ${item.position}`}
              error={errors.items?.[index]?.price?.message}
              hint={adjusted ? `Ajustado · cotizado ${quoted}` : `Cotizado ${quoted}`}
              {...register(`items.${index}.price`)}
            />
          </div>
        )
      },
    },
    {
      header: 'Total',
      render: ({ item, selected, price }) => {
        const unit = agreedPrice(price)
        return (
          <span className={off(selected)}>
            <ValueOrDash
              value={selected && unit !== null ? amount(roundMoney(unit * item.quantity)) : null}
              className="quotation-item__total"
            />
          </span>
        )
      },
    },
    {
      header: 'Entrega pactada',
      render: ({ item, selected }) => (
        <span className={off(selected)}>
          <ValueOrDash value={selected && date ? formatWeekdayDate(agreedDeliveryDate(date, item)) : null} />
        </span>
      ),
    },
  ]

  // La validación lo deja en `items.root`; un rechazo de la API, en `items`.
  const selectionError = errors.items?.root?.message ?? errors.items?.message
  const notesError = errors.notes?.message

  return (
    <section className="card">
      <h2 className="card__title">Ítems a adjudicar</h2>
      <p className="card__subtitle">
        Se muestran los ítems de primer nivel: un conjunto se adjudica completo, con sus componentes. El precio pactado
        se precarga con el cotizado, descuentos incluidos.
      </p>
      {selectionError && (
        <p className="field-alert" role="alert">
          {selectionError}
        </p>
      )}
      <div className="oc-items">
        <Table
          columns={columns}
          data={rows}
          rowKey={(row) => row.item.id}
        />
      </div>
      <div className={cn('form-field card__full', notesError && 'form-field--error')}>
        <FieldLabel htmlFor="purchase-order-notes" required={anyAdjusted} optional={!anyAdjusted}>
          Observaciones
        </FieldLabel>
        <textarea
          id="purchase-order-notes"
          className="form-field__textarea"
          rows={3}
          maxLength={MAX_PURCHASE_ORDER_NOTES}
          placeholder="Si ajustás un precio, explicá lo que se negoció con el cliente."
          aria-invalid={notesError ? true : undefined}
          {...register('notes')}
        />
        {notesError && <span className="form-field__error">{notesError}</span>}
        {anyAdjusted && (
          <span className="form-field__hint">
            El ajuste queda en la orden de compra: no cambia la cotización ni su historial.
          </span>
        )}
      </div>
    </section>
  )
}
