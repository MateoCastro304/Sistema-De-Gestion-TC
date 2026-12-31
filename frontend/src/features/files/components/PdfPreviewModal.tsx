import { useCallback, useRef, useState } from 'react'
import { useToast } from '@/app/providers/ToastContext'
import { Button, Modal } from '@/shared/components/ui'
import type { ViewerHandle } from '../types/viewer'
import { downloadPdf } from '../utils/download'
import { FileIcon } from './FileIcon'
import { PdfViewer } from './PdfViewer'

interface PdfPreviewModalProps {
  /** Título de la ventana (el de una cotización: "Documento COT-120-1"). */
  title: string
  /** Nombre con el que se descarga y que se muestra al pie. */
  fileName: string
  /** URL firmada del PDF (vence en 1 hora). */
  url: string
  onClose: () => void
}

/**
 * La ventana de un PDF que no es un archivo de `/files` sino una URL firmada,
 * como el informe de una cotización (CU-20): el visor, "Descargar PDF",
 * "Imprimir" y "Cerrar". "Imprimir" espera a que el visor termine de cargar.
 */
export function PdfPreviewModal({ title, fileName, url, onClose }: PdfPreviewModalProps) {
  const viewerRef = useRef<ViewerHandle>(null)
  const [ready, setReady] = useState(false)
  const [printing, setPrinting] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const showToast = useToast()

  const print = async () => {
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
      <span className="file-viewer__note">{fileName}</span>
      <Button variant="primary" className="file-action" onClick={() => void downloadPdf(url, fileName)}>
        <FileIcon name="download" />
        Descargar PDF
      </Button>
      <Button variant="outline" className="file-action" onClick={print} disabled={!ready || printing}>
        <FileIcon name="print" />
        Imprimir
      </Button>
      <Button variant="outline" className="file-action file-action--close" onClick={onClose}>
        Cerrar
      </Button>
    </div>
  )

  return (
    <Modal open onClose={onClose} title={title} size="xl" closeButton={false} footer={footer}>
      <PdfViewer ref={viewerRef} onReady={onReady} url={url} fileName={fileName} />
    </Modal>
  )
}
