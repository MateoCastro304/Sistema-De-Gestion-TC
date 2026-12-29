import { useState } from 'react'
import { DownloadOriginalButton, FileIcon, FileThumbnail, FileViewerModal, useFileStatus } from '@/features/files'
import type { FileResource } from '@/features/files'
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
  /** "Plano del componente" mientras se carga un componente (CU-14.2); por omisión, "Plano del ítem". */
  title?: string
}

const isModel = (document: RequestDocument) => document.type === 'MODEL_3D'

/**
 * "Plano del ítem": el plano y los modelos 3D elegidos, a mano en todos los
 * pasos (`itPlano` del prototipo), con su miniatura. Uno listo se abre con
 * "Ver en grande"; uno en procesamiento muestra "Procesando…" hasta que queda
 * listo, y uno sin vista previa solo se descarga (DTC-245).
 */
export function ItemDrawing({
  partText,
  documents,
  onFirstStep,
  onChoose,
  error,
  title = 'Plano del ítem',
}: ItemDrawingProps) {
  const drawings = documents.filter((document) => document.type === 'DRAWING' || isModel(document))
  const [viewing, setViewing] = useState<FileResource | null>(null)

  return (
    <section className="item-drawing" aria-label={title}>
      <div className="item-drawing__head">
        <span className="item-drawing__title">{title}</span>
        <span className="item-drawing__part">{partText || 'Pieza sin número de plano'}</span>
      </div>
      {drawings.length > 0 ? (
        <ul className="item-drawing__files">
          {drawings.map((document) => (
            <li key={document.id}>
              <DrawingFile document={document} onOpen={setViewing} />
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
      <FileViewerModal file={viewing} onClose={() => setViewing(null)} />
    </section>
  )
}

/** Una tarjeta del plano: miniatura, nombre, tamaño y lo que se puede hacer según el estado. */
function DrawingFile({ document, onOpen }: { document: RequestDocument; onOpen: (file: FileResource) => void }) {
  const file = useFileStatus(document)
  const label = isModel(file) ? 'Modelo 3D' : `Plano ${file.extension.toUpperCase()}`
  const text = (
    <span className="item-drawing__text">
      <span className="item-drawing__name">{file.fileName}</span>
      <span className="item-drawing__meta">
        {formatSize(file.sizeBytes)} · {file.extension.toUpperCase()}
      </span>
      {file.status === 'READY' && (
        <span className="item-drawing__open">
          <FileIcon name="expand" />
          Ver en grande
        </span>
      )}
    </span>
  )

  if (file.status === 'READY') {
    return (
      <button type="button" className="item-drawing__file item-drawing__file--open" title={`Ver ${file.fileName} en grande`} onClick={() => onOpen(file)}>
        <FileThumbnail file={file} label={label} />
        {text}
      </button>
    )
  }

  return (
    <div className="item-drawing__file">
      <FileThumbnail file={file} label={label} />
      {text}
      {file.status === 'NO_PREVIEW' && <DownloadOriginalButton fileId={file.id} compact />}
    </div>
  )
}
