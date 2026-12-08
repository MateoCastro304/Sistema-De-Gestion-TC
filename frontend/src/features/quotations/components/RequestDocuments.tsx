import type { RequestDocument } from '@/features/requests'
import { cn } from '@/shared/lib/cn'
import { DOCUMENT_GROUP, documentIcon, formatSize } from '../utils/documents'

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
              <path d={documentIcon(document)} />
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
