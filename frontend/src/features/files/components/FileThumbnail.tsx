import { cn } from '@/shared/lib/cn'
import type { FileResource } from '../types/file'
import { fileTypeIcon } from '../utils/fileText'

/**
 * La miniatura de un archivo: la imagen generada si está listo, "Procesando…"
 * mientras se convierte y, si no tiene vista previa, el ícono de su tipo con
 * la extensión. Recibe el
 * archivo al día (`useFileStatus`), así quien la usa decide también si se abre.
 */
interface FileThumbnailProps {
  file: FileResource
  /** Rótulo arriba a la izquierda ("Modelo 3D", "Plano DWG"), como el prototipo. */
  label?: string
  className?: string
}

export function FileThumbnail({ file, label, className }: FileThumbnailProps) {
  const tone = file.category === 'THREE_D' ? 'file-thumb--dark' : 'file-thumb--light'

  return (
    <span className={cn('file-thumb', tone, className)}>
      {file.status === 'READY' && file.thumbnailUrl ? (
        <img className="file-thumb__img" src={file.thumbnailUrl} alt="" />
      ) : file.status === 'PROCESSING' ? (
        <span className="file-thumb__processing" role="status">
          <span className="file-thumb__spinner" aria-hidden="true" />
          Procesando…
        </span>
      ) : (
        <span className="file-thumb__type">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={fileTypeIcon(file)} />
          </svg>
          <span className="file-thumb__ext">{file.extension.toUpperCase()}</span>
        </span>
      )}
      {label && <span className="file-thumb__label">{label}</span>}
    </span>
  )
}
