import type { DocumentType, RequestDocument } from '@/features/requests'
import { cn } from '@/shared/lib/cn'

/** El grupo de la documentación, como lo titula el prototipo (`GRUPOS`). */
const DOCUMENT_GROUP: Record<DocumentType, string> = {
  REQUEST_PDF: 'PDF de la solicitud',
  DRAWING: 'Planos',
  PATTERN_PHOTO: 'Fotos de pieza patrón',
  MODEL_3D: 'Diseños 3D',
}

/** Los íconos del prototipo (`IC`): PDF, plano, foto y 3D. */
const ICON = {
  pdf: 'M5 2.5h6.5L15 6v11.5H5zM11.5 2.5V6H15M7.5 10.5h5M7.5 13.5h5',
  drawing: 'M3 3.5h14v13H3zM3 7.5h14M7.5 7.5v9M10.5 10.5h4M10.5 13.5h4',
  photo: 'M2.5 4.5h15v11h-15zM7.3 8.3a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0M2.5 13l4-3.5 3 2.5 3-3 5 4.5',
  model: 'M6.5 3.5h10v10h-10zM3.5 6.5h10v10h-10zM3.5 6.5l3-3M13.5 6.5l3-3M13.5 16.5l3-3',
}

/** El ícono sale de la extensión, como en el prototipo (`EXT_ICON`). */
function iconOf(document: RequestDocument): string {
  const extension = document.extension.toLowerCase()
  if (extension === 'dwg') return ICON.drawing
  if (['jpg', 'jpeg', 'png'].includes(extension)) return ICON.photo
  if (['step', 'stp', 'sldprt'].includes(extension)) return ICON.model
  return ICON.pdf
}

/** "245 KB", "1,2 MB" (prototipo, `fmtTam`). */
function formatSize(bytes: number): string {
  if (bytes >= 1048576) {
    return `${(bytes / 1048576).toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

interface RequestDocumentsProps {
  documents: RequestDocument[]
  /** `dark` en el costado oscuro; `light` en una sección blanca. */
  tone: 'dark' | 'light'
  /** Texto cuando no hay archivos; cambia según la pantalla del prototipo. */
  emptyText: string
}

/** La documentación de la solicitud: ícono, nombre, grupo y tamaño de cada archivo. */
export function RequestDocuments({ documents, tone, emptyText }: RequestDocumentsProps) {
  if (documents.length === 0) return <span className="request-docs__empty">{emptyText}</span>

  return (
    <ul className={cn('request-docs', `request-docs--${tone}`)}>
      {documents.map((document) => (
        <li key={document.id} className="request-docs__item">
          <span className="request-docs__icon" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={iconOf(document)} />
            </svg>
          </span>
          <span className="request-docs__file">
            <span className="request-docs__name">{document.fileName}</span>
            <span className="request-docs__meta">
              {DOCUMENT_GROUP[document.type]} · {formatSize(document.sizeBytes)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}
