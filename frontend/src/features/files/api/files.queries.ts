import { useMutation, useQuery } from '@tanstack/react-query'
import type { FileResource } from '../types/file'
import { getFile, getFileDownload, getFilePreview, getFilePrintable } from './files.api'
import { fileKeys } from './files.keys'

/** Cada cuánto se consulta un archivo que se está procesando (la task no fija el intervalo). */
export const PROCESSING_POLL_MS = 3000

/**
 * El archivo al día: mientras está `PROCESSING` se consulta
 * `GET /files/{fileId}` cada `PROCESSING_POLL_MS` hasta que cambie de estado.
 * Un archivo que ya llegó listo o sin vista previa no se consulta. Varias
 * miniaturas del mismo archivo comparten la consulta.
 */
export function useFileStatus(file: FileResource): FileResource {
  const query = useQuery({
    queryKey: fileKeys.detail(file.id),
    queryFn: () => getFile(file.id),
    enabled: file.status === 'PROCESSING',
    refetchInterval: (current) => (current.state.data?.status === 'READY' || current.state.data?.status === 'NO_PREVIEW' ? false : PROCESSING_POLL_MS),
  })
  return query.data ?? file
}

/**
 * La vista web, recién al abrir la ventana. No se guarda en caché ni se
 * refresca al volver a la pestaña: al cerrar se descarta y la próxima vez se
 * pide una URL nueva (D-84, escenario 31).
 */
export function useFilePreview(fileId: string) {
  return useQuery({
    queryKey: fileKeys.preview(fileId),
    queryFn: () => getFilePreview(fileId),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
}

/** El PDF imprimible de un 3D, al tocar "Imprimir". */
export function useFilePrintable() {
  return useMutation({ mutationFn: getFilePrintable })
}

/** La URL del original, al tocar "Descargar original". */
export function useFileDownload() {
  return useMutation({ mutationFn: getFileDownload })
}
