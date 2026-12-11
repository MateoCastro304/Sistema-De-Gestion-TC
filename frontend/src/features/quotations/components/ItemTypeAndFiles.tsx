import type { RequestDocument } from '@/features/requests'
import { DOCUMENT_GROUP, documentIcon, formatSize } from '../utils/documents'
import { OptionCard } from './OptionCard'

interface ItemTypeAndFilesProps {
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

/**
 * "Tipo de ítem" y "Archivos de la solicitud" (CU-14.1, pasos 2 y 3). En este
 * sprint solo se cotiza la pieza individual: los otros tipos no se muestran.
 */
export function ItemTypeAndFiles({ documents, selectedIds, onToggle, editing }: ItemTypeAndFilesProps) {
  return (
    <>
      <div className="item-section-title">
        <h3>Tipo de ítem</h3>
      </div>
      <div className="item-types">
        <span className="item-types__type item-types__type--selected">Pieza individual</span>
      </div>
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
