import { Button } from '@/shared/components/ui'
import { FileIcon } from './FileIcon'

const ZOOM_STEP = 1.25
const MAX_ZOOM = 4

/** "Alejar", el porcentaje y "Acercar": del 100 % (entra entero) al 400 %. */
export function ZoomControls({ zoom, onChange }: { zoom: number; onChange: (zoom: number) => void }) {
  return (
    <div className="viewer-tools__group">
      <Button variant="outline" className="viewer-tool" aria-label="Alejar" disabled={zoom <= 1} onClick={() => onChange(Math.max(1, zoom / ZOOM_STEP))}>
        <FileIcon name="zoomOut" />
      </Button>
      <span className="viewer-tool__value">{Math.round(zoom * 100)} %</span>
      <Button variant="outline" className="viewer-tool" aria-label="Acercar" disabled={zoom >= MAX_ZOOM} onClick={() => onChange(Math.min(MAX_ZOOM, zoom * ZOOM_STEP))}>
        <FileIcon name="zoomIn" />
      </Button>
    </div>
  )
}
