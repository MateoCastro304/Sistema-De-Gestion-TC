import { useCallback, useEffect, useRef, useState } from 'react'
import { useToast } from '@/app/providers/ToastContext'
import { Button, Modal } from '@/shared/components/ui'
import { useFilePreview } from '../api/files.queries'
import type { FileResource } from '../types/file'
import type { ViewerHandle } from '../types/viewer'
import { previewFooter } from '../utils/fileText'
import { loadPdfjs } from '../utils/pdfjs'
import { DownloadOriginalButton } from './DownloadOriginalButton'
import { FileIcon } from './FileIcon'
import { ImageViewer } from './ImageViewer'
import { ModelViewer } from './ModelViewer'
import { PdfViewer } from './PdfViewer'

interface FileViewerModalProps {
  /** El archivo listo que se muestra; `null` con la ventana cerrada. */
  file: FileResource | null
  onClose: () => void
}

/**
 * La ventana "Ver en grande" (prototipo, `visorPlano`): el visor que
 * corresponde a la vista web, el pie con tamaño, extensión y de dónde sale la
 * vista, y "Descargar original", "Imprimir", "Restablecer vista" (3D) y
 * "Cerrar". La vista se pide cada vez que se abre: la URL firmada no se guarda.
 */
export function FileViewerModal({ file, onClose }: FileViewerModalProps) {
  if (!file) return null
  return <FileViewer key={file.id} file={file} onClose={onClose} />
}

function FileViewer({ file, onClose }: { file: FileResource; onClose: () => void }) {
  const preview = useFilePreview(file.id)
  const viewerRef = useRef<ViewerHandle>(null)
  const [printing, setPrinting] = useState(false)
  // Imprimir y restablecer esperan a que el visor termine de cargar lo que muestra.
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const showToast = useToast()
  const is3D = file.category === 'THREE_D'

  // Un 2D se ve con pdf.js: se empieza a cargar junto con el pedido de la vista, no después.
  useEffect(() => {
    if (file.category === 'TWO_D') void loadPdfjs().catch(() => undefined)
  }, [file.category])

  const onPrint = async () => {
    if (!viewerRef.current) return
    setPrinting(true)
    try {
      await viewerRef.current.print()
    } catch {
      showToast('error', 'No se pudo imprimir el archivo.')
    } finally {
      setPrinting(false)
    }
  }

  const footer = (
    <div className="file-viewer__footer">
      <span className="file-viewer__note">{previewFooter(file)}</span>
      <DownloadOriginalButton fileId={file.id} />
      <Button variant="outline" className="file-action" onClick={onPrint} disabled={!ready || printing}>
        <FileIcon name="print" />
        Imprimir
      </Button>
      {is3D && (
        <Button variant="outline" className="file-action" onClick={() => viewerRef.current?.reset?.()} disabled={!ready}>
          Restablecer vista
        </Button>
      )}
      <Button variant="outline" className="file-action file-action--close" onClick={onClose}>
        Cerrar
      </Button>
    </div>
  )

  return (
    <Modal open onClose={onClose} title={file.fileName} size="xl" closeButton={false} footer={footer}>
      {preview.isPending && <p className="file-viewer__state">Cargando…</p>}
      {preview.isError && (
        <p className="file-viewer__state" role="alert">
          No se pudo abrir la vista del archivo.
        </p>
      )}
      {preview.data?.previewFormat === 'IMAGE' && (
        <ImageViewer ref={viewerRef} onReady={onReady} url={preview.data.url} fileName={file.fileName} />
      )}
      {preview.data?.previewFormat === 'PDF' && (
        <PdfViewer ref={viewerRef} onReady={onReady} url={preview.data.url} fileName={file.fileName} />
      )}
      {preview.data?.previewFormat === 'GLB' && (
        <ModelViewer ref={viewerRef} onReady={onReady} file={file} url={preview.data.url} />
      )}
    </Modal>
  )
}
