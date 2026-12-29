import { useState } from 'react'
import { DownloadOriginalButton, FileViewerModal, fileTypeIcon, formatFileSize, useFileStatus } from '@/features/files'
import type { FileResource } from '@/features/files'
import type { DocumentType } from '@/features/requests'
import type { WorkOrderDocument } from '../types/work-order'

/** El grupo de la documentación, como lo titula el prototipo (`GRUPOS`). */
const DOCUMENT_GROUP: Record<DocumentType, string> = {
  REQUEST_PDF: 'PDF de la solicitud',
  DRAWING: 'Planos',
  PATTERN_PHOTO: 'Fotos de pieza patrón',
  MODEL_3D: 'Diseños 3D',
}

/**
 * "Plano y archivos": los archivos del ítem y de sus componentes (D-123). El
 * Jefe de Taller solo los lee (D-110): uno listo abre "Ver en grande", uno en
 * procesamiento muestra "Procesando…" y uno sin vista previa ofrece la descarga.
 */
export function WorkOrderDocuments({ documents }: { documents: WorkOrderDocument[] }) {
  const [viewing, setViewing] = useState<FileResource | null>(null)

  return (
    <section className="card card--dark">
      <h2 className="card__title">Plano y archivos</h2>
      {documents.length === 0 ? (
        <p className="request-summary__text">El ítem no tiene archivos vinculados.</p>
      ) : (
        <ul className="request-docs request-docs--dark">
          {documents.map((document) => (
            <li key={document.id}>
              <DocumentRow document={document} onOpen={setViewing} />
            </li>
          ))}
        </ul>
      )}
      <FileViewerModal file={viewing} onClose={() => setViewing(null)} />
    </section>
  )
}

function DocumentRow({ document, onOpen }: { document: WorkOrderDocument; onOpen: (file: FileResource) => void }) {
  const file = useFileStatus(document)
  const meta = [...document.componentPath, DOCUMENT_GROUP[file.type], formatFileSize(file.sizeBytes)]
  const content = (
    <>
      <span className="request-docs__icon" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={fileTypeIcon(file)} />
        </svg>
      </span>
      <span className="request-docs__file">
        <span className="request-docs__name">{file.fileName}</span>
        <span className="request-docs__meta">{meta.join(' · ')}</span>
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
