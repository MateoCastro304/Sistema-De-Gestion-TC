import { Button } from '@/shared/components/ui'
import type { Quotation } from '../types/quotation'
import { BASE_TEXTS, type ItemBase } from '../utils/itemBase'

interface ItemBaseNoticeProps {
  base: ItemBase
  /** La cotización que se carga: su moneda y su dólar, para el aviso de otra moneda. */
  quotation: Pick<Quotation, 'currency' | 'exchangeRate'>
  onRemove: () => void
  /** El aviso de los costos de lote: desde el paso Material, como en el prototipo (`hayLote`). */
  showBatch: boolean
}

/**
 * El ítem basado en una cotización anterior (CU-17), como en el prototipo: el
 * aviso destacado con "Quitar la base" y la revisión de los importes y de los
 * costos de lote (escenarios 4 y 5), el aviso de otra moneda (escenario 13) y
 * los datos dados de baja que hay que reemplazar antes de confirmar
 * (escenario 12).
 */
export function ItemBaseNotice({ base, quotation, onRemove, showBatch }: ItemBaseNoticeProps) {
  return (
    <>
      <div className="item-base-banner" role="status">
        <span className="item-base-banner__icon" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 3.5h8.5V12M12.5 3.5 4 12M3.5 8v8.5H12" />
          </svg>
        </span>
        <div className="item-base-banner__text">
          <span className="item-base-banner__kicker">Ítem basado en una cotización anterior</span>
          <strong className="item-base-banner__title">{BASE_TEXTS.title(base)}</strong>
          <p>{BASE_TEXTS.copied}</p>
          {showBatch && <p className="item-base-banner__lote">{BASE_TEXTS.batch(base)}</p>}
        </div>
        <Button variant="secondary" className="item-base-banner__quitar" onClick={onRemove}>
          Quitar la base
        </Button>
      </div>

      {base.otherCurrency && (
        <div className="form-notice form-notice--warning" role="alert">
          <WarningIcon />
          <p>{BASE_TEXTS.currency(base, quotation)}</p>
        </div>
      )}

      {base.inactive.length > 0 && (
        <div className="form-notice form-notice--warning" role="alert">
          <WarningIcon />
          <div>
            <p>La base usa datos que ya no están en el catálogo: elegí otros antes de confirmar el ítem.</p>
            <ul>
              {base.inactive.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  )
}

function WarningIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 3 18 17H2zM10 8.5v3.5M10 14.6v.01" />
    </svg>
  )
}
