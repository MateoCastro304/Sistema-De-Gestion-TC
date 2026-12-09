import type { RequestDocument } from '@/features/requests'

/**
 * Archivos de la documentación de las solicitudes (contrato del Sprint 3,
 * §3.15, DTC-245): el recurso archivo y lo que devuelven sus endpoints de
 * lectura (vista web, PDF imprimible y descarga del original).
 */

/**
 * El recurso archivo. Es el mismo que viaja en `documents` de la solicitud y
 * de cada ítem, por eso se toma de `requests`.
 */
export type FileResource = RequestDocument

/** `PreviewFormat`: qué visor usa la vista web. */
export type PreviewFormat = 'PDF' | 'GLB' | 'IMAGE'

/** `GET /files/{fileId}/preview`: URL firmada de la vista web (vence en 1 hora). */
export interface FilePreview {
  fileId: string
  category: FileResource['category']
  previewFormat: PreviewFormat
  url: string
  expiresAt: string
}

/** `GET /files/{fileId}/printable`: URL firmada del PDF imprimible de un 3D (vence en 1 hora). */
export interface FilePrintable {
  fileId: string
  url: string
  expiresAt: string
}

/** `GET /files/{fileId}/download`: URL firmada del original (vence en 5 minutos). */
export interface FileDownload {
  fileId: string
  url: string
  expiresAt: string
  fileName: string
}
