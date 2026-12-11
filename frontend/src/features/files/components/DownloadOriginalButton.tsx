import { useToast } from '@/app/providers/ToastContext'
import { Button } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import { useFileDownload } from '../api/files.queries'
import { saveFile } from '../utils/download'
import { FileIcon } from './FileIcon'

/**
 * "Descargar original": pide la URL firmada en el momento (vence en 5 minutos,
 * D-84) y baja el archivo tal como se subió, aunque se vea un PDF generado.
 */
interface DownloadOriginalButtonProps {
  fileId: string
  /** Más chico, para la fila de un archivo sin vista previa. */
  compact?: boolean
}

export function DownloadOriginalButton({ fileId, compact = false }: DownloadOriginalButtonProps) {
  const download = useFileDownload()
  const showToast = useToast()

  const onClick = () => {
    download.mutate(fileId, {
      onSuccess: (data) => saveFile(data.url, data.fileName),
      onError: () => showToast('error', 'No se pudo descargar el archivo.'),
    })
  }

  return (
    <Button variant="primary" className={cn('file-action', compact && 'file-action--compact')} onClick={onClick} disabled={download.isPending}>
      <FileIcon name="download" />
      Descargar original
    </Button>
  )
}
