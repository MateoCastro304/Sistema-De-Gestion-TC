import { loadPdfjs } from './pdfjs'

/**
 * Impresión sin salir de la pantalla: lo que se imprime se carga en un iframe
 * oculto y se llama a `print()` de ese iframe, así el diálogo del navegador
 * imprime solo el archivo y no la página.
 */

const FRAME_CLASS = 'print-frame'

/** Un iframe oculto nuevo; el de una impresión anterior se quita. */
function hiddenFrame(): HTMLIFrameElement {
  document.querySelectorAll(`iframe.${FRAME_CLASS}`).forEach((frame) => frame.remove())
  const frame = document.createElement('iframe')
  frame.className = FRAME_CLASS
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  document.body.append(frame)
  return frame
}

/** Carga el iframe (con `src` o con `srcdoc`) y espera a que termine, imágenes incluidas. */
function loadFrame(frame: HTMLIFrameElement, source: { src: string } | { srcdoc: string }): Promise<void> {
  return new Promise((resolve) => {
    frame.addEventListener('load', () => resolve(), { once: true })
    if ('src' in source) frame.src = source.src
    else frame.srcdoc = source.srcdoc
  })
}

/** Imprime el contenido del iframe y lo quita cuando se cierra el diálogo. */
function printFrame(frame: HTMLIFrameElement, onDone?: () => void): void {
  const view = frame.contentWindow
  if (!view) throw new Error('print frame unavailable')
  view.addEventListener(
    'afterprint',
    () => {
      onDone?.()
      frame.remove()
    },
    { once: true },
  )
  view.focus()
  view.print()
}

/** Para poner una URL (`blob:` o `data:`) dentro de un atributo del HTML del iframe. */
const attribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/**
 * Carga en el iframe un documento con imágenes y lo imprime. Se carga como
 * página (`srcdoc`) y se imprime recién cuando terminó: un iframe vacío
 * recién creado todavía no tiene su documento listo para imprimir.
 */
async function printImages(css: string, images: string, onDone?: () => void): Promise<void> {
  const frame = hiddenFrame()
  try {
    await loadFrame(frame, { srcdoc: `<!doctype html><html><head><style>${css}</style></head><body>${images}</body></html>` })
    const loaded = Array.from(frame.contentDocument?.images ?? [])
    if (loaded.length === 0 || loaded.some((image) => !image.complete || image.naturalWidth === 0)) {
      throw new Error('image failed to load')
    }
    printFrame(frame, onDone)
  } catch (error) {
    frame.remove()
    throw error
  }
}

/**
 * Imprime una imagen (una foto o la captura del visor 3D) ajustada a la hoja.
 * Se resuelve cuando se abrió el diálogo; falla si la imagen no carga.
 */
export function printImage(url: string): Promise<void> {
  return printImages(
    '@page { margin: 12mm } html, body { margin: 0; height: 100% } body { display: flex; align-items: center; justify-content: center } img { max-width: 100%; max-height: 100%; object-fit: contain }',
    `<img src="${attribute(url)}" alt="">`,
  )
}

/**
 * Imprime un PDF a escala (task, "Imprimir" de un 2D): se carga en el iframe
 * oculto y lo imprime el visor de PDF del navegador, con el tamaño de hoja del
 * archivo. Se baja antes como `blob:`: el `print()` de un iframe de otro
 * origen (S3) lo bloquea el navegador.
 *
 * Si el navegador no tiene visor de PDF (lo apagó el usuario, o el Chromium
 * sin ventana de los E2E), el iframe nunca carga y el PDF se descargaría. En
 * ese caso pdf.js dibuja las hojas y se imprimen como imágenes de su tamaño real.
 */
export async function printPdf(url: string): Promise<void> {
  if (!navigator.pdfViewerEnabled) {
    await printPdfAsImages(url)
    return
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error(`pdf failed to load: ${response.status}`)
  const blob = new Blob([await response.arrayBuffer()], { type: 'application/pdf' })
  const blobUrl = URL.createObjectURL(blob)
  const frame = hiddenFrame()
  await loadFrame(frame, { src: blobUrl })
  printFrame(frame, () => URL.revokeObjectURL(blobUrl))
}

/** Puntos PDF (1/72 de pulgada) a milímetros. */
const POINT_MM = 25.4 / 72
/** Resolución de las hojas dibujadas (150 ppp)… */
const PRINT_SCALE = 150 / 72
/** …sin pasar de 16 megapíxeles por hoja (un plano A1 a 150 ppp tiene 17: baja a unos 144). */
const MAX_PIXELS = 16_000_000

interface Sheet {
  src: string
  width: number
  height: number
}

/** Las hojas del PDF dibujadas con pdf.js, cada una con su tamaño en milímetros. */
async function drawSheets(url: string, sheets: Sheet[]): Promise<void> {
  const pdfjs = await loadPdfjs()
  const task = pdfjs.getDocument({ url })
  try {
    const pdf = await task.promise
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number)
      const natural = page.getViewport({ scale: 1 })
      const scale = Math.min(PRINT_SCALE, Math.sqrt(MAX_PIXELS / (natural.width * natural.height)))
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      await page.render({ canvas, viewport }).promise
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('page could not be drawn')
      sheets.push({ src: URL.createObjectURL(blob), width: natural.width * POINT_MM, height: natural.height * POINT_MM })
    }
  } finally {
    void task.destroy()
  }
}

async function printPdfAsImages(url: string): Promise<void> {
  const sheets: Sheet[] = []
  const release = () => sheets.forEach((sheet) => URL.revokeObjectURL(sheet.src))
  try {
    await drawSheets(url, sheets)
    const [first] = sheets
    await printImages(
      `@page { size: ${first.width}mm ${first.height}mm; margin: 0 } html, body { margin: 0 } img { display: block; break-after: page }`,
      sheets.map((sheet) => `<img src="${attribute(sheet.src)}" alt="" style="width: ${sheet.width}mm; height: ${sheet.height}mm">`).join(''),
      release,
    )
  } catch (error) {
    release()
    throw error
  }
}
