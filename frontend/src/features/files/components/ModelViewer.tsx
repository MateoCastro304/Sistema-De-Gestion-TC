import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Ref } from 'react'
import { isApiError } from '@/shared/api/ApiError'
import { useFilePrintable } from '../api/files.queries'
import type { FileResource } from '../types/file'
import type { ViewerHandle } from '../types/viewer'
import { printImage, printPdf } from '../utils/print'
import type { ModelScene } from '../utils/threeScene'

interface ModelViewerProps {
  file: FileResource
  url: string
  ref?: Ref<ViewerHandle>
  /** El modelo terminó de cargar. */
  onReady: () => void
}

/**
 * Visor 3D (prototipo, `es3D`): el modelo gira solo hasta que se lo toma; se
 * gira arrastrando y se acerca con la rueda. "Imprimir" usa el PDF imprimible
 * si el backend lo generó (`hasPrintable`) y si no, la vista actual. Al cerrar
 * la ventana se libera todo lo que usó la GPU.
 */
export function ModelViewer({ file, url, ref, onReady }: ModelViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<ModelScene | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const printable = useFilePrintable()

  useImperativeHandle(
    ref,
    () => ({
      print: async () => {
        const scene = sceneRef.current
        if (!scene) throw new Error('model not ready')
        // La vista actual se captura antes de frenar el dibujo, que vuelve al terminar.
        // Se captura siempre: si el PDF imprimible no está (`PRINTABLE_NOT_AVAILABLE`),
        // el contrato pide imprimir la vista actual (§3.15).
        const capture = scene.capture()
        scene.pause()
        try {
          if (!file.hasPrintable) {
            await printImage(capture)
            return
          }
          const printableUrl = await printable
            .mutateAsync(file.id)
            .then(({ url: pdfUrl }) => pdfUrl)
            .catch((error: unknown) => {
              if (isApiError(error) && error.code === 'PRINTABLE_NOT_AVAILABLE') return null
              throw error
            })
          if (printableUrl) await printPdf(printableUrl)
          else await printImage(capture)
        } finally {
          sceneRef.current?.resume()
        }
      },
      reset: () => sceneRef.current?.reset(),
    }),
    [file.hasPrintable, file.id, printable],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    import('../utils/threeScene')
      .then(({ createModelScene }) => createModelScene(canvas, url, () => cancelled))
      .then((scene) => {
        if (!scene) return
        sceneRef.current = scene
        setState('ready')
        onReady()
      })
      .catch(() => {
        if (!cancelled) setState('failed')
      })
    return () => {
      cancelled = true
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [url, onReady])

  if (state === 'failed') {
    return <p className="file-viewer__state" role="alert">No se pudo abrir la vista del archivo.</p>
  }

  return (
    <div className="file-viewer__stage file-viewer__stage--model">
      <canvas ref={canvasRef} className="model-viewer__canvas" role="img" aria-label={`Modelo 3D de ${file.fileName}`} />
      {state === 'loading' && <p className="file-viewer__state model-viewer__loading">Cargando…</p>}
      <span className="model-viewer__help">Arrastrá para girar · rueda para acercar</span>
    </div>
  )
}
