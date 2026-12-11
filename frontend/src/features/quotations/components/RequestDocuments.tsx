import { useState } from 'react'
import { DownloadOriginalButton, FileViewerModal, useFileStatus } from '@/features/files'
import type { FileResource } from '@/features/files'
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

/**
 * La documentación de la solicitud: ícono, nombre, grupo y tamaño de cada
 * archivo. Uno listo abre la ventana "Ver en grande" (desde ahí se descarga y
 * se imprime); uno en procesamiento muestra "Procesando…" y uno sin vista
 * previa solo ofrece "Descargar original" (DTC-245, decisión del desarrollador).
 */
export function RequestDocuments({ documents, tone, emptyText }: RequestDocumentsProps) {
  const [viewing, setViewing] = useState<FileResource | null>(null)

  if (documents.length === 0) return <span className="request-docs__empty">{emptyText}</span>

  return (
    <>
      <ul className={cn('request-docs', `request-docs--${tone}`)}>
        {documents.map((document) => (
          <li key={document.id}>
            <DocumentRow document={document} onOpen={setViewing} />
          </li>
        ))}
      </ul>
      <FileViewerModal file={viewing} onClose={() => setViewing(null)} />
    </>
  )
}

function DocumentRow({ document, onOpen }: { document: RequestDocument; onOpen: (file: FileResource) => void }) {
  const file = useFileStatus(document)
  const content = (
    <>
      <span className="request-docs__icon" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={documentIcon(file)} />
        </svg>
      </span>
      <span className="request-docs__file">
        <span className="request-docs__name">{file.fileName}</span>
        <span className="request-docs__meta">
          {DOCUMENT_GROUP[file.type]} · {formatSize(file.sizeBytes)}
        </span>
      </span>
    </>
  )

  if (file.status === 'READY') {
    return (
      <button type="button" className="request-docs__item request-docs__item--open" title={`Ver ${file.fileName} en grande`} onClick={() => onOpen(file)}>
        {content}
      </button>
    )
  }

  return (
    <div className="request-docs__item">
      {content}
      {file.status === 'PROCESSING' ? (
        <span className="request-docs__processing" role="status">
          <span className="file-thumb__spinner" aria-hidden="true" />
          Procesando…
        </span>
      ) : (
        <DownloadOriginalButton fileId={file.id} compact />
      )}
    </div>
  )
}
