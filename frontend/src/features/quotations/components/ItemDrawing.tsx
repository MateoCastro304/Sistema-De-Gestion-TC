import type { RequestDocument } from '@/features/requests'
import { formatSize } from '../utils/documents'

interface ItemDrawingProps {
  /** "N.º P-450 rev. B", "P-4501" o vacío si todavía no hay pieza. */
  partText: string
  /** Los archivos vinculados al ítem. */
  documents: RequestDocument[]
  /** En el primer paso los archivos se eligen ahí mismo; en los demás se ofrece volver. */
  onFirstStep: boolean
  onChoose: () => void
  /** El rechazo de un archivo que ya es de otra pieza (`409 FILE_BELONGS_TO_OTHER_PART`). */
  error?: string
}

const isModel = (document: RequestDocument) => document.type === 'MODEL_3D'

/**
 * "Plano del ítem": el plano y los modelos 3D elegidos, a mano en todos los
 * pasos (`itPlano` del prototipo). La vista en grande del prototipo no es de
 * esta historia.
 */
export function ItemDrawing({ partText, documents, onFirstStep, onChoose, error }: ItemDrawingProps) {
  const drawings = documents.filter((document) => document.type === 'DRAWING' || isModel(document))

  return (
    <section className="item-drawing" aria-label="Plano del ítem">
      <div className="item-drawing__head">
        <span className="item-drawing__title">Plano del ítem</span>
        <span className="item-drawing__part">{partText || 'Pieza sin número de plano'}</span>
      </div>
      {drawings.length > 0 ? (
        <ul className="item-drawing__files">
          {drawings.map((document) => (
            <li key={document.id} className="item-drawing__file">
              <span className="item-drawing__kind">
                {isModel(document) ? 'Modelo 3D' : `Plano ${document.extension.toUpperCase()}`}
              </span>
              <span className="item-drawing__text">
                <span className="item-drawing__name">{document.fileName}</span>
                <span className="item-drawing__meta">
                  {formatSize(document.sizeBytes)} · {document.extension.toUpperCase()}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="item-drawing__empty">
          <span>
            {onFirstStep
              ? 'Todavía no elegiste el plano ni el modelo 3D: marcalos en «Archivos de la solicitud».'
              : 'El ítem no tiene un plano vinculado.'}
          </span>
          {!onFirstStep && (
            <button type="button" className="item-drawing__choose" onClick={onChoose}>
              Elegir plano
            </button>
          )}
        </div>
      )}
      {error && (
        <span className="item-error" role="alert">
          <span className="item-error__icon" aria-hidden="true">
            !
          </span>
          {error}
        </span>
      )}
    </section>
  )
}
