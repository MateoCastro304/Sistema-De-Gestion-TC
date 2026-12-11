import { http } from '@/shared/api/http'
import type { FileDownload, FilePreview, FilePrintable, FileResource } from '../types/file'

const FILES = '/files'

/** El archivo con su estado y su miniatura; se consulta mientras se procesa (§3.15). */
export async function getFile(fileId: string): Promise<FileResource> {
  const { data } = await http.get<FileResource>(`${FILES}/${fileId}`)
  return data
}

/** URL firmada de la vista web y su formato. `409` si se está procesando o no tiene vista. */
export async function getFilePreview(fileId: string): Promise<FilePreview> {
  const { data } = await http.get<FilePreview>(`${FILES}/${fileId}/preview`)
  return data
}

/** URL firmada del PDF imprimible de un 3D. Solo si `hasPrintable`. */
export async function getFilePrintable(fileId: string): Promise<FilePrintable> {
  const { data } = await http.get<FilePrintable>(`${FILES}/${fileId}/printable`)
  return data
}

/** URL firmada del original (vence en 5 minutos). Cada pedido queda en la auditoría del backend. */
export async function getFileDownload(fileId: string): Promise<FileDownload> {
  const { data } = await http.get<FileDownload>(`${FILES}/${fileId}/download`)
  return data
}
