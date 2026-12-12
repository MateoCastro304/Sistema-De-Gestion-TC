import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { CSSProperties, Ref } from 'react'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { Button } from '@/shared/components/ui'
import type { ViewerHandle } from '../types/viewer'
import { loadPdfjs } from '../utils/pdfjs'
import { printPdf } from '../utils/print'
import { FileIcon } from './FileIcon'
import { ZoomControls } from './ZoomControls'

interface PdfViewerProps {
  url: string
  fileName: string
  ref?: Ref<ViewerHandle>
  /** El documento terminó de cargar. */
  onReady: () => void
}

/**
 * Visor de un PDF (el original o el generado desde un DWG o DXF): una hoja por
 * vez, entera en el recuadro, con "Página anterior" / "Página siguiente" y
 * zoom. Se dibuja en un canvas con la densidad de la pantalla.
 */
export function PdfViewer({ url, fileName, ref, onReady }: PdfViewerProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [failed, setFailed] = useState(false)
  const [pageNumber, setPageNumber] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [pageWidth, setPageWidth] = useState<number | null>(null)

  useImperativeHandle(ref, () => ({ print: () => printPdf(url) }), [url])

  // Abre el documento; al cerrar la ventana se libera (y su worker).
  useEffect(() => {
    let cancelled = false
    let destroy: (() => Promise<void>) | undefined
    loadPdfjs()
      .then((pdfjs) => {
        if (cancelled) return null
        const task = pdfjs.getDocument({ url })
        destroy = () => task.destroy()
        return task.promise
      })
      .then((loaded) => {
        if (!cancelled && loaded) {
          setPdf(loaded)
          onReady()
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
      void destroy?.()
    }
  }, [url, onReady])

  // Dibuja la hoja: a zoom 1 entra entera en el recuadro.
  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!pdf || !stage || !canvas) return
    let cancelled = false
    let renderTask: RenderTask | undefined

    pdf
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return
        const natural = page.getViewport({ scale: 1 })
        const padding = parseFloat(getComputedStyle(stage).paddingLeft) * 2
        const fit = Math.min((stage.clientWidth - padding) / natural.width, (stage.clientHeight - padding) / natural.height)
        const scale = fit * zoom
        const density = window.devicePixelRatio || 1
        const viewport = page.getViewport({ scale: scale * density })
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        setPageWidth(natural.width * scale)
        renderTask = page.render({ canvas, viewport })
        return renderTask.promise
      })
      .catch((error: unknown) => {
        // Cambiar de hoja o de zoom cancela el dibujo anterior: no es una falla.
        if (!cancelled && !(error instanceof Error && error.name === 'RenderingCancelledException')) setFailed(true)
      })
    return () => {
      cancelled = true
      renderTask?.cancel()
    }
  }, [pdf, pageNumber, zoom])

  if (failed) {
    return <p className="file-viewer__state" role="alert">No se pudo abrir la vista del archivo.</p>
  }

  const pages = pdf?.numPages ?? 0
  const style = pageWidth !== null ? ({ '--pdf-w': `${pageWidth}px` } as CSSProperties) : undefined

  return (
    <div className="file-viewer__content">
      <div className="file-viewer__tools">
        {pages > 1 && (
          <div className="viewer-tools__group">
            <Button variant="outline" className="viewer-tool" aria-label="Página anterior" disabled={pageNumber <= 1} onClick={() => setPageNumber((n) => n - 1)}>
              <FileIcon name="previous" />
            </Button>
            <span className="viewer-tool__value">{pageNumber} / {pages}</span>
            <Button variant="outline" className="viewer-tool" aria-label="Página siguiente" disabled={pageNumber >= pages} onClick={() => setPageNumber((n) => n + 1)}>
              <FileIcon name="next" />
            </Button>
          </div>
        )}
        <ZoomControls zoom={zoom} onChange={setZoom} />
      </div>
      <div className="file-viewer__stage file-viewer__stage--pdf" ref={stageRef}>
        {!pdf && <p className="file-viewer__state">Cargando…</p>}
        <canvas
          ref={canvasRef}
          className="pdf-viewer__page"
          style={style}
          hidden={!pdf}
          role="img"
          aria-label={pages ? `${fileName}, página ${pageNumber} de ${pages}` : fileName}
        />
      </div>
    </div>
  )
}
