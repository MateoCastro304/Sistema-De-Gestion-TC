import type { FileResource } from '../types/file'

/**
 * Los textos de un archivo en la ventana "Ver en grande", como el prototipo
 * (`visorPlano`, `visor`, `fmtTam`).
 */

/** Los íconos de tipo de archivo del prototipo (`IC`): PDF, plano, foto y 3D (20×20, trazo). */
const TYPE_ICON = {
  pdf: 'M5 2.5h6.5L15 6v11.5H5zM11.5 2.5V6H15M7.5 10.5h5M7.5 13.5h5',
  drawing: 'M3 3.5h14v13H3zM3 7.5h14M7.5 7.5v9M10.5 10.5h4M10.5 13.5h4',
  photo: 'M2.5 4.5h15v11h-15zM7.3 8.3a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0M2.5 13l4-3.5 3 2.5 3-3 5 4.5',
  model: 'M6.5 3.5h10v10h-10zM3.5 6.5h10v10h-10zM3.5 6.5l3-3M13.5 6.5l3-3M13.5 16.5l3-3',
}

/** El trazo del ícono de un archivo: sale de la extensión, como en el prototipo (`EXT_ICON`). */
export function fileTypeIcon(file: Pick<FileResource, 'extension'>): string {
  const extension = file.extension.toLowerCase()
  if (extension === 'dwg') return TYPE_ICON.drawing
  if (['jpg', 'jpeg', 'png'].includes(extension)) return TYPE_ICON.photo
  if (['step', 'stp', 'sldprt'].includes(extension)) return TYPE_ICON.model
  return TYPE_ICON.pdf
}

/** "245 KB", "1,2 MB" (prototipo, `fmtTam`). */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1048576) {
    return `${(bytes / 1048576).toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/**
 * De dónde sale la vista: del PDF original, de un PDF generado (DWG, DXF) o de
 * un formato liviano generado (3D). Una foto se ve tal cual y no lleva nota.
 */
export function previewNote(file: FileResource): string | null {
  const extension = file.extension.toUpperCase()
  if (file.category === 'IMAGE') return null
  if (file.category === 'THREE_D') {
    return `Vista generada por el sistema a partir del ${extension} (convertido a un formato liviano para la web).`
  }
  if (file.extension.toLowerCase() === 'pdf') return 'Vista del PDF original.'
  return `Vista generada por el sistema a partir del ${extension} (convertido a PDF).`
}

/** El pie de la ventana: "245 KB · DWG · Vista generada…". */
export function previewFooter(file: FileResource): string {
  const note = previewNote(file)
  return [formatFileSize(file.sizeBytes), file.extension.toUpperCase(), note].filter(Boolean).join(' · ')
}
