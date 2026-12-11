import {
  ALLOWED_EXTENSIONS,
  FORMATS_LABEL,
  MAX_FILE_BYTES,
  MAX_FILE_MB,
  SINGLE_FILE_TYPES,
  type DocumentType,
} from '../types/quotation-request'

/** Los archivos elegidos en el formulario, por grupo. */
export type DocumentFiles = Record<DocumentType, File[]>

export function emptyDocumentFiles(): DocumentFiles {
  return { REQUEST_PDF: [], DRAWING: [], PATTERN_PHOTO: [], MODEL_3D: [] }
}

/** Los cuatro grupos de documentación, con los textos del prototipo (`GRUPOS`). */
export const DOCUMENT_GROUP: Record<DocumentType, { title: string; help?: string }> = {
  REQUEST_PDF: { title: 'PDF de la solicitud' },
  DRAWING: { title: 'Planos' },
  PATTERN_PHOTO: { title: 'Fotos de pieza patrón', help: 'Se usan cuando no hay plano.' },
  MODEL_3D: { title: 'Diseños 3D' },
}

export function isSingleFile(type: DocumentType): boolean {
  return SINGLE_FILE_TYPES.includes(type)
}

/** "PDF · un solo archivo", "PDF, DWG o DXF · varios archivos": la línea de formatos del grupo. */
export function formatsLine(type: DocumentType): string {
  return `${FORMATS_LABEL[type]} · ${isSingleFile(type) ? 'un solo archivo' : 'varios archivos'}`
}

/** El `accept` del selector de archivos: ".pdf,.dwg,.dxf". */
export function acceptAttribute(type: DocumentType): string {
  return ALLOWED_EXTENSIONS[type].map((extension) => `.${extension}`).join(',')
}

/** La extensión en minúsculas, sin el punto; `''` si no tiene. */
export function fileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.')
  return dot >= 0 ? fileName.slice(dot + 1).toLowerCase() : ''
}

/** "1,2 MB · PDF": tamaño y extensión, debajo del nombre del archivo. */
export function fileMeta(file: File): string {
  const size =
    file.size >= 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toLocaleString('es-AR', { maximumFractionDigits: 1 })} MB`
      : `${Math.max(1, Math.round(file.size / 1024)).toLocaleString('es-AR')} KB`
  return `${size} · ${fileExtension(file.name).toUpperCase()}`
}

/** "Sin archivos", "1 archivo", "3 archivos": lo que muestra la revisión por grupo. */
export function fileCountLabel(count: number): string {
  if (count === 0) return 'Sin archivos'
  return count === 1 ? '1 archivo' : `${count} archivos`
}

/**
 * Valida los archivos que se eligieron para un grupo, antes de subirlos: el
 * formato y el tope de 50 MB (contrato §3.15). Devuelve los que se aceptan
 * y, si hubo rechazados, el mensaje del grupo. Los textos son los del
 * contrato; la forma en plural, la del prototipo (`agregarArch`).
 */
export function checkFiles(type: DocumentType, files: File[]): { accepted: File[]; error: string | null } {
  const accepted: File[] = []
  const badFormat: string[] = []
  const tooBig: string[] = []
  for (const file of files) {
    if (!ALLOWED_EXTENSIONS[type].includes(fileExtension(file.name))) badFormat.push(`«${file.name}»`)
    else if (file.size > MAX_FILE_BYTES) tooBig.push(`«${file.name}»`)
    else accepted.push(file)
  }

  const messages: string[] = []
  if (badFormat.length > 0) {
    const subject =
      badFormat.length === 1
        ? `El archivo ${badFormat[0]} no tiene un formato permitido.`
        : `Los archivos ${badFormat.join(', ')} no tienen un formato permitido.`
    messages.push(`${subject} Formatos admitidos: ${FORMATS_LABEL[type]}.`)
  }
  if (tooBig.length > 0) {
    messages.push(
      `${tooBig.join(', ')} ${tooBig.length === 1 ? 'supera' : 'superan'} el tamaño máximo permitido: ${MAX_FILE_MB} MB por archivo.`,
    )
  }
  return { accepted, error: messages.length > 0 ? messages.join(' ') : null }
}
