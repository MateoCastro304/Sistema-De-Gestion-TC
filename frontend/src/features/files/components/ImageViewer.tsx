import { useImperativeHandle, useRef, useState } from 'react'
import type { CSSProperties, Ref } from 'react'
import { cn } from '@/shared/lib/cn'
import type { ViewerHandle } from '../types/viewer'
import { printImage } from '../utils/print'
import { ZoomControls } from './ZoomControls'

interface ImageViewerProps {
  url: string
  fileName: string
  ref?: Ref<ViewerHandle>
  /** La foto terminó de cargar. */
  onReady: () => void
}

/**
 * Visor de una foto: entra entera en el recuadro y se acerca o se aleja con
 * los botones; acercada, se recorre con las barras de desplazamiento.
 */
export function ImageViewer({ url, fileName, ref, onReady }: ImageViewerProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [fitWidth, setFitWidth] = useState<number | null>(null)
  const [zoom, setZoom] = useState(1)

  useImperativeHandle(ref, () => ({ print: () => printImage(url) }), [url])

  // El ancho con el que la foto entra entera (sin agrandar una foto chica).
  const measure = (image: HTMLImageElement) => {
    const stage = stageRef.current
    if (!stage || !image.naturalWidth) return
    const scale = Math.min(stage.clientWidth / image.naturalWidth, stage.clientHeight / image.naturalHeight, 1)
    setFitWidth(image.naturalWidth * scale)
  }

  const sized = fitWidth !== null
  const style = sized ? ({ '--img-w': `${fitWidth * zoom}px` } as CSSProperties) : undefined

  return (
    <div className="file-viewer__content">
      <div className="file-viewer__tools">
        <ZoomControls zoom={zoom} onChange={setZoom} />
      </div>
      <div className="file-viewer__stage file-viewer__stage--image" ref={stageRef}>
        <img
          className={cn('image-viewer__img', sized && 'image-viewer__img--sized')}
          src={url}
          alt={fileName}
          style={style}
          onLoad={(event) => {
            measure(event.currentTarget)
            onReady()
          }}
        />
      </div>
    </div>
  )
}
