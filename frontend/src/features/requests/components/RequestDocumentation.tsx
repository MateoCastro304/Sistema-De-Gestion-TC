import { useState } from 'react'
import { DownloadOriginalButton, FileViewerModal, fileTypeIcon, formatFileSize, useFileStatus } from '@/features/files'
import type { FileResource } from '@/features/files'
import { DOCUMENT_TYPES } from '../types/quotation-request'
import type { QuotationRequest, RequestDocument } from '../types/request'
import { DOCUMENT_GROUP } from '../utils/documents'
import { attachmentsTotalLabel } from '../utils/requestDetail'

/**
 * Tarjeta "Documentación": los archivos en los cuatro grupos. Uno listo se abre
 * en grande (ahí se descarga el original, también un modelo 3D); uno en
 * procesamiento lo avisa y uno sin vista previa solo se descarga.
 */
export function RequestDocumentation({ request }: { request: QuotationRequest }) {
  const [viewing, setViewing] = useState<FileResource | null>(null)

  return (
    <section className="card">
      <div className="quotation-card__head">
        <h2 className="card__title">Documentación</h2>
      </div>
      <p className="field__value field__value--muted">{attachmentsTotalLabel(request)}</p>
      <div className="request-docs-groups">
        {DOCUMENT_TYPES.map((type) => {
          const documents = request.documents.filter((document) => document.type === type)
          return (
            <div key={type} className="request-docs-group">
              <span className="field__label">
                <span>{DOCUMENT_GROUP[type].title}</span> · {documents.length}
              </span>
              {documents.length === 0 ? (
                <span className="request-docs__empty">Sin archivos.</span>
              ) : (
                <ul className="request-docs request-docs--light">
                  {documents.map((document) => (
                    <li key={document.id}>
                      <DocumentRow document={document} onOpen={setViewing} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
      <FileViewerModal file={viewing} onClose={() => setViewing(null)} />
    </section>
  )
}

function DocumentRow({ document, onOpen }: { document: RequestDocument; onOpen: (file: FileResource) => void }) {
  const file = useFileStatus(document)
  const content = (
    <>
      <span className="request-docs__icon" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={fileTypeIcon(file)} />
        </svg>
      </span>
      <span className="request-docs__file">
        <span className="request-docs__name">{file.fileName}</span>
        <span className="request-docs__meta">
          {formatFileSize(file.sizeBytes)} · {file.extension.toUpperCase()}
        </span>
      </span>
    </>
  )

  if (file.status === 'READY') {
    return (
      <button
        type="button"
        className="request-docs__item request-docs__item--open"
        title={`Ver ${file.fileName} en grande`}
        onClick={() => onOpen(file)}
      >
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
