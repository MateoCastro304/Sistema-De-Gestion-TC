import type { RequestDocument } from '@/features/requests'
import { cn } from '@/shared/lib/cn'
import type { ItemType } from '../types/quotation'
import { DOCUMENT_GROUP, documentIcon, formatSize } from '../utils/documents'
import { ITEM_TYPE_LABELS } from '../utils/itemText'
import { OptionCard } from './OptionCard'

interface ItemTypeAndFilesProps {
  /** Por omisión, pieza individual. */
  type?: ItemType
  /**
   * Elegir otro tipo; quien lo usa decide si se puede (por ejemplo, sin
   * componentes para «Pieza individual»). Sin él, el tipo no se cambia.
   */
  onTypeChange?: (type: ItemType) => void
  documents: RequestDocument[]
  selectedIds: string[]
  onToggle: (documentId: string) => void
  /** En la edición el tipo de ítem no se modifica. */
  editing: boolean
}

/** "1 archivo vinculado. El ítem no tiene archivo principal." (prototipo, `archTxt`). */
function linkedText(count: number): string {
  if (count === 0) return 'Ningún archivo vinculado todavía (es opcional).'
  const files = count === 1 ? '1 archivo vinculado' : `${count} archivos vinculados`
  return `${files}. El ítem no tiene archivo principal.`
}

const TYPES: ItemType[] = ['SINGLE_PART', 'ASSEMBLY', 'REPAIR']

/** La ayuda debajo del tipo elegido (prototipo, `tipoAyuda`). */
const TYPE_HELP: Partial<Record<ItemType, string>> = {
  ASSEMBLY: 'Un conjunto se cotiza con sus componentes, en cualquier nivel. Después de esta pantalla cargás los componentes.',
  REPAIR: 'Una reparación se cotiza como un conjunto: con sus componentes, y el material es opcional.',
}

/**
 * "Tipo de ítem" y "Archivos de la solicitud" (CU-14.1, pasos 2 y 3): pieza
 * individual, conjunto o reparación (CU-14.2). En la edición el tipo no cambia.
 */
export function ItemTypeAndFiles({ type = 'SINGLE_PART', onTypeChange, documents, selectedIds, onToggle, editing }: ItemTypeAndFilesProps) {
  const help = TYPE_HELP[type]
  return (
    <>
      <div className="item-section-title">
        <h3>Tipo de ítem</h3>
      </div>
      <div className="item-types">
        {TYPES.map((option) => (
          <button
            key={option}
            type="button"
            className={cn('item-types__type', option === type && 'item-types__type--selected')}
            aria-pressed={option === type}
            onClick={() => !editing && option !== type && onTypeChange?.(option)}
          >
            {ITEM_TYPE_LABELS[option]}
          </button>
        ))}
      </div>
      {help && <p className="item-muted">{help}</p>}
      {editing && <span className="item-locked">El tipo de ítem no se puede modificar.</span>}

      <div className="item-section-title">
        <h3>Archivos de la solicitud</h3>
        <span className="item-section-title__text">
          Elegí el plano y los demás archivos que corresponden a este ítem. El plano elegido queda a mano arriba en
          todos los pasos. {linkedText(selectedIds.length)}
        </span>
      </div>
      {documents.length > 0 ? (
        <div className="item-files">
          {documents.map((document) => (
            <OptionCard key={document.id} selected={selectedIds.includes(document.id)} onClick={() => onToggle(document.id)}>
              <span className="item-files__icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={documentIcon(document)} />
                </svg>
              </span>
              <span className="option-card__text">
                <span className="option-card__title">{document.fileName}</span>
                <span className="option-card__meta">
                  {DOCUMENT_GROUP[document.type]} · {formatSize(document.sizeBytes)}
                </span>
              </span>
            </OptionCard>
          ))}
        </div>
      ) : (
        <div className="form-notice">
          <p>La solicitud no tiene documentación: el ítem queda sin archivos vinculados.</p>
        </div>
      )}
    </>
  )
}
