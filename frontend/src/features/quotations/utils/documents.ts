import type { DocumentType } from '@/features/requests'

/**
 * Cómo se muestra un archivo de la solicitud: el grupo, el ícono y el tamaño,
 * como el prototipo (`GRUPOS`, `EXT_ICON`, `fmtTam`). Lo usan el resumen de la
 * solicitud y la carga del ítem.
 */

/** El grupo de la documentación, como lo titula el prototipo (`GRUPOS`). */
export const DOCUMENT_GROUP: Record<DocumentType, string> = {
  REQUEST_PDF: 'PDF de la solicitud',
  DRAWING: 'Planos',
  PATTERN_PHOTO: 'Fotos de pieza patrón',
  MODEL_3D: 'Diseños 3D',
}

/** El ícono sale de la extensión, como en el prototipo (`EXT_ICON`): el de los archivos. */
export { fileTypeIcon as documentIcon } from '@/features/files'

/** "245 KB", "1,2 MB" (prototipo, `fmtTam`): el de los archivos. */
export { formatFileSize as formatSize } from '@/features/files'
