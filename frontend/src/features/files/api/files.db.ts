import { requestsDb } from '@/features/requests/api/requests.db'
import type { RequestDocument } from '@/features/requests/types/request'
import type { PurchaseOrderDocument } from '@/features/quotations/types/quotation'
import type { PreviewFormat } from '../types/file'
import camisaGlb from './mock-assets/camisa.glb?url'
import camisaDracoGlb from './mock-assets/camisa-draco.glb?url'
import camisaPrintable from './mock-assets/camisa-imprimible.pdf?url'
import camisaThumb from './mock-assets/camisa-thumb.png?url'
import orderPdf from './mock-assets/pedido.pdf?url'
import orderThumb from './mock-assets/pedido-thumb.png?url'
import photoJpg from './mock-assets/pieza-patron.jpg?url'
import photoThumb from './mock-assets/pieza-patron-thumb.png?url'
import drawingPdf from './mock-assets/plano.pdf?url'
import drawingThumb from './mock-assets/plano-thumb.png?url'

/**
 * El almacenamiento simulado de los archivos (contrato del Sprint 3, §3.15,
 * DTC-245). Los archivos son los de la documentación de las solicitudes
 * (`requests.db.ts`) y los de las órdenes de compra; acá se decide qué derivados tiene cada uno y cómo se
 * arman sus URLs "firmadas".
 *
 * Los derivados son ejemplos de `mock-assets/`, uno por clase de archivo:
 * todos los planos muestran el mismo plano y todos los 3D, la misma camisa.
 * Las URLs apuntan al archivo que sirve Vite con una firma inventada distinta
 * en cada respuesta, para que la pantalla nunca reutilice una (D-84). Vite
 * responde también los pedidos parciales (`Range`), como S3.
 *
 * Se resetea al recargar la página.
 */

/** Vencimientos de las URLs firmadas (§3.15; plazos a validar, P-06). */
const HOUR_SECONDS = 3600
const DOWNLOAD_SECONDS = 300

/** Consultas de `GET /files/{id}` que tarda un archivo `PROCESSING` en quedar `READY`. */
const POLLS_UNTIL_READY = 2

/** Un archivo guardado: de una solicitud o el documento de una orden de compra (§3.16). */
export type StoredFile = RequestDocument | PurchaseOrderDocument

interface Derivatives {
  thumbnail: string
  preview: string
  previewFormat: PreviewFormat
}

const CAD_3D = ['step', 'stp', 'iges', 'igs', 'sldprt']

/**
 * Los derivados de un archivo, según su grupo y su extensión (tabla
 * "Procesamiento en segundo plano" de §3.15): un PDF o un DWG/DXF → PDF; un
 * CAD → GLB con Draco; un STL/OBJ → GLB; una imagen → la imagen.
 * `brida-p450.step` usa el GLB sin Draco para que el visor pruebe los dos
 * caminos (para la pantalla, la diferencia no se ve).
 */
function derivativesOf(file: StoredFile): Derivatives {
  if (file.category === 'IMAGE') return { thumbnail: photoThumb, preview: photoJpg, previewFormat: 'IMAGE' }
  if (file.category === 'THREE_D') {
    const draco = CAD_3D.includes(file.extension) && file.fileName !== 'brida-p450.step'
    return { thumbnail: camisaThumb, preview: draco ? camisaDracoGlb : camisaGlb, previewFormat: 'GLB' }
  }
  if (file.type === 'REQUEST_PDF') return { thumbnail: orderThumb, preview: orderPdf, previewFormat: 'PDF' }
  return { thumbnail: drawingThumb, preview: drawingPdf, previewFormat: 'PDF' }
}

let signatureSeq = 0

/** Una URL "firmada" nueva: el archivo de ejemplo con los parámetros de S3 y una firma distinta cada vez. */
export function signedUrl(assetUrl: string, seconds: number): { url: string; expiresAt: string } {
  signatureSeq += 1
  const query = `X-Amz-Expires=${seconds}&X-Amz-Signature=mock${String(signatureSeq).padStart(6, '0')}`
  return { url: `${assetUrl}?${query}`, expiresAt: new Date(Date.now() + seconds * 1000).toISOString() }
}

export const filesDb = {
  /** Consultas de `GET /files/{id}` hechas sobre cada archivo `PROCESSING`. */
  polls: new Map<string, number>(),
  /** Documentos de órdenes de compra confirmados, por id (CU-23): los carga el mock de cotizaciones. */
  purchaseOrderDocuments: new Map<string, PurchaseOrderDocument>(),
}

/** Un archivo confirmado de cualquier solicitud u orden de compra, por su id (UUID). */
export function findFile(fileId: string): StoredFile | undefined {
  for (const request of requestsDb.requests) {
    const found = request.documents.find((document) => document.id === fileId)
    if (found) return found
  }
  return filesDb.purchaseOrderDocuments.get(fileId)
}

/**
 * El recurso archivo como lo devuelve la API: con la miniatura firmada si está
 * `READY` y `null` si no. Lo usan los mocks de archivos, solicitudes e ítems.
 */
export function presentFile<T extends StoredFile>(file: T): T {
  const thumbnailUrl = file.status === 'READY' ? signedUrl(derivativesOf(file).thumbnail, HOUR_SECONDS).url : null
  return { ...file, thumbnailUrl }
}

/**
 * Simula el worker: un archivo `PROCESSING` queda `READY` a la
 * `POLLS_UNTIL_READY`-ésima consulta de `GET /files/{id}`.
 */
export function pollFile(file: StoredFile): void {
  if (file.status !== 'PROCESSING') return
  const polls = (filesDb.polls.get(file.id) ?? 0) + 1
  filesDb.polls.set(file.id, polls)
  if (polls >= POLLS_UNTIL_READY) file.status = 'READY'
}

/** El PDF de ejemplo con que los mocks responden al informe de una cotización (CU-20): siempre el mismo. */
export const reportSamplePdf = orderPdf

/** La vista web de un archivo `READY`. */
export function previewOf(file: StoredFile) {
  const derivatives = derivativesOf(file)
  return {
    fileId: file.id,
    category: file.category,
    previewFormat: derivatives.previewFormat,
    ...signedUrl(derivatives.preview, HOUR_SECONDS),
  }
}

/** El PDF imprimible de un 3D con `hasPrintable`. */
export function printableOf(file: StoredFile) {
  return { fileId: file.id, ...signedUrl(camisaPrintable, HOUR_SECONDS) }
}

/**
 * La descarga del original. No hay originales guardados: un PDF o una imagen
 * se descargan con el archivo de ejemplo de su clase; un DWG, DXF o 3D, con un
 * texto que lo explica. La URL es un `blob:` para que el navegador lo guarde
 * con el nombre original (en S3 lo hace `response-content-disposition`).
 */
export async function downloadOf(file: StoredFile) {
  const sample = file.extension === 'pdf' ? derivativesOf(file).preview : file.category === 'IMAGE' ? photoJpg : null
  const blob = sample
    ? await fetch(sample).then((response) => response.blob())
    : new Blob([`Archivo original de ejemplo de los mocks: ${file.fileName}\n`], { type: 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  // Como la URL firmada de S3, deja de servir cuando vence.
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_SECONDS * 1000)
  return {
    fileId: file.id,
    url,
    expiresAt: new Date(Date.now() + DOWNLOAD_SECONDS * 1000).toISOString(),
    fileName: file.fileName,
  }
}
