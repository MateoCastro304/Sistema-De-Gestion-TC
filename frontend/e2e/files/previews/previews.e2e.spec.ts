import type { Page } from '@playwright/test'
import { expect, test } from '../../support/fixtures'
import { detail } from '../../support/routes'

/**
 * Archivos y previsualizaciones (task DTC-245, CU-13 y CU-14.1), para el Encargado de Cotización. Datos de
 * `requests.db.ts`, `quotations.db.ts` y `files.db.ts` (el id de cada cotización sale del orden de la semilla):
 *   - 1 = COT-121-1 Borrador de fpaz. Documentación de la solicitud 121: "P-4501 Camisa bomba.dwg" (listo),
 *     "P-4501 Camisa bomba.pdf" (PROCESSING: pasa a READY a la 2.ª consulta de `GET /files/{id}`) y
 *     "P-4501 Camisa bomba.step" (listo, sin PDF imprimible). El ítem 1 es el de este borrador y tiene vinculados
 *     el .pdf y el .step (en "Plano del ítem" solo salen planos y modelos 3D, nunca fotos).
 *   - 3 = COT-120-2 Borrador de fpaz. Documentación de la solicitud 120: "P-450 rev B Brida ciega.pdf" (listo),
 *     "tapa-inspeccion.png" (foto lista; el ítem 3 ya no se usa en los tests) y "brida-p450.step" (listo, con PDF imprimible).
 *   - 7 = COT-116-1 Borrador de dcastro, con "Pedido LS-2290.pdf" en NO_PREVIEW.
 * Los derivados son ejemplos de `mock-assets/`: el plano de 2 hojas, la camisa en 3D y la foto de la pieza patrón.
 *
 * Escenarios que no se prueban acá (ver `.claude/plans/DTC-245/tests-front.md`): los de la subida (HU-13), los de
 * la API y lo que no se ve en el navegador (impresión real a escala, memoria liberada al cerrar el visor 3D,
 * three.js y pdf.js fuera del bundle inicial: revisión manual). El 68 (el ERP) no tiene pantalla: el detalle de la
 * solicitud todavía no existe y el ERP no accede a la cotización.
 */

const ROUTE_PREVIEW = /\/api\/files\/[^/]+\/preview/
const ROUTE_PRINTABLE = /\/api\/files\/[^/]+\/printable/
/** Los módulos de three.js y de pdf.js: bajo node_modules con el servidor de desarrollo, o como chunks `/assets/three…js` y `/assets/pdf…js` en el build (no el bundle `index-…js` ni otros chunks). */
const LIBRARY_MODULE = /node_modules\/[^?]*(three|pdfjs)|\/assets\/(three|pdf)[^/]*\.js$/i

const dialog = (page: Page) => page.getByRole('dialog')

/** Lleva el nombre de un archivo a una regex que lo busca tal cual. */
const exactName = (name: string) => new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

/** El archivo de la documentación de la solicitud, por su nombre. */
const fileEntry = (page: Page, name: string) => page.getByText(exactName(name)).first()

/** Las llamadas a la API que cumplen el patrón, desde que se llama. */
function apiCalls(page: Page, pathPattern: RegExp) {
  const calls: string[] = []
  page.on('request', (request) => {
    if (pathPattern.test(new URL(request.url()).pathname)) calls.push(request.url())
  })
  return calls
}

/** Los módulos de three.js y pdf.js pedidos al servidor, desde que se llama. */
function libraryRequests(page: Page) {
  const calls: string[] = []
  page.on('request', (request) => {
    if (LIBRARY_MODULE.test(new URL(request.url()).pathname)) calls.push(request.url())
  })
  return calls
}

/**
 * Cuenta las veces que la pantalla llama a `print()` (en la página o en un iframe): el diálogo de impresión del
 * navegador no se puede ver, así que se reemplaza `print` por un contador en `window.top`.
 */
async function trackPrints(page: Page) {
  await page.addInitScript(() => {
    window.print = () => {
      const top = window.top as unknown as { __prints?: number }
      top.__prints = (top.__prints ?? 0) + 1
    }
  })
}

const printCount = (page: Page) =>
  page.evaluate(() => (window as unknown as { __prints?: number }).__prints ?? 0)

/** Abre la ventana de un archivo listo de la documentación de la solicitud, desde el borrador. */
async function openViewer(page: Page, quotationId: number, fileName: string) {
  await page.goto(detail.quotationDraft(quotationId))
  await fileEntry(page, fileName).click()
  await expect(dialog(page)).toBeVisible()
}

test.describe('[DTC-245][CU-13][CU-14.1] Archivos y previsualizaciones', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'fpaz' })

  test('un archivo que se está procesando muestra el indicador, no abre la ventana y al quedar listo se puede ver (esc. 1 y 19)', async ({ page }) => {
    const previews = apiCalls(page, ROUTE_PREVIEW)
    await page.goto(detail.quotationDraft(1))
    await expect(page.getByText('P-4501 Camisa bomba.pdf')).toBeVisible()
    const processing = page.getByText(/Procesando/i).first()
    await expect(processing).toBeVisible()

    await fileEntry(page, 'P-4501 Camisa bomba.pdf').click()
    await expect(dialog(page)).toHaveCount(0)
    expect(previews).toHaveLength(0)

    // La consulta periódica (la 2.ª respuesta lo da por listo): el indicador se va y el archivo se abre.
    await expect(processing).toBeHidden({ timeout: 20_000 })
    await fileEntry(page, 'P-4501 Camisa bomba.pdf').click()
    await expect(dialog(page)).toBeVisible()
    await expect(dialog(page).getByText('Vista del PDF original.')).toBeVisible()
  })

  test('un PDF listo abre la ventana con su vista y el pie "Vista del PDF original." (esc. 11)', async ({ page }) => {
    await openViewer(page, 3, 'P-450 rev B Brida ciega.pdf')
    await expect(dialog(page).getByText('Vista del PDF original.')).toBeVisible()
    await expect(dialog(page).getByRole('button', { name: 'Descargar original' })).toBeVisible()
    await expect(dialog(page).getByRole('button', { name: 'Imprimir' })).toBeVisible()
    await expect(dialog(page).getByRole('button', { name: 'Restablecer vista' })).toHaveCount(0)

    await dialog(page).getByRole('button', { name: 'Cerrar' }).click()
    await expect(dialog(page)).toHaveCount(0)
  })

  test('un DWG listo abre la vista del PDF generado, con su pie, y se cambia de hoja (esc. 12)', async ({ page }) => {
    await openViewer(page, 1, 'P-4501 Camisa bomba.dwg')
    await expect(dialog(page).getByText('Vista generada por el sistema a partir del DWG (convertido a PDF).')).toBeVisible()

    // El plano de ejemplo tiene 2 hojas.
    await expect(dialog(page).getByText(/1\s*(\/|de)\s*2/)).toBeVisible({ timeout: 15_000 })
    await dialog(page).getByRole('button', { name: /Página siguiente|Siguiente/ }).click()
    await expect(dialog(page).getByText(/2\s*(\/|de)\s*2/)).toBeVisible()
  })

  test('un STEP listo abre el visor 3D con su pie, la ayuda para girar y "Restablecer vista" (esc. 13 y 20)', async ({ page }) => {
    const previews = apiCalls(page, ROUTE_PREVIEW)
    const libraries = libraryRequests(page)
    await page.goto(detail.quotationDraft(1))
    // three.js no está en el bundle inicial: no se pide hasta abrir la ventana.
    await expect(page.getByText('P-4501 Camisa bomba.step')).toBeVisible()
    expect(libraries).toHaveLength(0)
    expect(previews).toHaveLength(0)

    await fileEntry(page, 'P-4501 Camisa bomba.step').click()
    await expect(dialog(page)).toBeVisible()
    await expect(
      dialog(page).getByText('Vista generada por el sistema a partir del STEP (convertido a un formato liviano para la web).'),
    ).toBeVisible()
    await expect(dialog(page).getByText('Arrastrá para girar · rueda para acercar')).toBeVisible()
    expect(previews).toHaveLength(1)
    await expect.poll(() => libraries.length).toBeGreaterThan(0)

    await dialog(page).getByRole('button', { name: 'Restablecer vista' }).click()
    await expect(dialog(page)).toBeVisible()
  })

  test('una foto lista abre el visor de imagen y se puede acercar (esc. 15)', async ({ page }) => {
    await openViewer(page, 3, 'tapa-inspeccion.png')
    const image = dialog(page).getByRole('img').first()
    await expect(image).toBeVisible()
    const before = (await image.boundingBox())!.width
    await dialog(page).getByRole('button', { name: /Acercar|Ampliar|Zoom/ }).first().click()
    await expect.poll(async () => (await image.boundingBox())!.width).toBeGreaterThan(before)
  })

  test('un archivo sin vista previa no abre la ventana y solo ofrece "Descargar original" (esc. 16, 17 y 18)', async ({ page }) => {
    const previews = apiCalls(page, ROUTE_PREVIEW)
    await page.goto(detail.quotationDraft(7))
    await expect(page.getByText('Pedido LS-2290.pdf')).toBeVisible()
    // El archivo no se ofrece para abrir: ningún botón (salvo "Descargar original") lleva su nombre
    await expect(page.getByRole('button', { name: /^(?!Descargar).*Pedido LS-2290\.pdf/ })).toHaveCount(0)

    await fileEntry(page, 'Pedido LS-2290.pdf').click()
    await expect(dialog(page)).toHaveCount(0)
    expect(previews).toHaveLength(0)

    const downloading = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Descargar original' }).click()
    const download = await downloading
    expect(download.suggestedFilename()).toBe('Pedido LS-2290.pdf')
  })

  test('"Descargar original" de un DWG listo baja el DWG con su nombre, no el PDF de la vista (esc. 21)', async ({ page }) => {
    await openViewer(page, 1, 'P-4501 Camisa bomba.dwg')
    const downloading = page.waitForEvent('download')
    await dialog(page).getByRole('button', { name: 'Descargar original' }).click()
    const download = await downloading
    expect(download.suggestedFilename()).toBe('P-4501 Camisa bomba.dwg')
  })

  test('"Imprimir" de un 3D con PDF imprimible pide /printable y lo imprime (esc. 24)', async ({ page }) => {
    await trackPrints(page)
    const printables = apiCalls(page, ROUTE_PRINTABLE)
    await openViewer(page, 3, 'brida-p450.step')
    expect(printables).toHaveLength(0)

    await dialog(page).getByRole('button', { name: 'Imprimir' }).click()
    await expect.poll(() => printables.length).toBe(1)
    await expect.poll(() => printCount(page)).toBeGreaterThan(0)
  })

  test('"Imprimir" de un 3D sin PDF imprimible imprime la vista del visor y no pide /printable (esc. 25)', async ({ page }) => {
    await trackPrints(page)
    const printables = apiCalls(page, ROUTE_PRINTABLE)
    await openViewer(page, 1, 'P-4501 Camisa bomba.step')

    await dialog(page).getByRole('button', { name: 'Imprimir' }).click()
    await expect.poll(() => printCount(page)).toBeGreaterThan(0)
    expect(printables).toHaveLength(0)
  })

  test('"Imprimir" de un plano 2D carga el PDF de la vista en un iframe oculto y no pide /printable (esc. 26)', async ({ page }) => {
    await trackPrints(page)
    const printables = apiCalls(page, ROUTE_PRINTABLE)
    await openViewer(page, 1, 'P-4501 Camisa bomba.dwg')
    await expect(page.locator('iframe')).toHaveCount(0)

    await dialog(page).getByRole('button', { name: 'Imprimir' }).click()
    await expect(page.locator('iframe')).toBeAttached()
    await expect(page.locator('iframe')).toBeHidden()
    await expect.poll(() => printCount(page)).toBeGreaterThan(0)
    expect(printables).toHaveLength(0)
  })

  test('abrir dos veces el mismo archivo pide la vista dos veces: no reutiliza la URL firmada (esc. 31)', async ({ page }) => {
    const previews = apiCalls(page, ROUTE_PREVIEW)
    const isPreview = (response: { url(): string }) => ROUTE_PREVIEW.test(new URL(response.url()).pathname)

    const firstResponse = page.waitForResponse(isPreview)
    await openViewer(page, 3, 'P-450 rev B Brida ciega.pdf')
    const first = (await (await firstResponse).json()) as { url: string }
    await dialog(page).getByRole('button', { name: 'Cerrar' }).click()
    await expect(dialog(page)).toHaveCount(0)

    // La URL firmada es del cuerpo de la respuesta: cada apertura tiene que pedir una nueva.
    const secondResponse = page.waitForResponse(isPreview)
    await fileEntry(page, 'P-450 rev B Brida ciega.pdf').click()
    await expect(dialog(page)).toBeVisible()
    const second = (await (await secondResponse).json()) as { url: string }

    expect(previews).toHaveLength(2)
    expect(second.url).not.toBe(first.url)
  })

  test('en la carga de un ítem, "Plano del ítem" muestra los archivos con "Ver en grande" y abre la ventana (esc. 69)', async ({ page }) => {
    await page.goto(detail.item(1, 1))
    await expect(page.getByText('Plano del ítem')).toBeVisible()
    await page.getByRole('button', { name: /P-4501 Camisa bomba\.step.*Ver en grande/ }).click()
    await expect(dialog(page)).toBeVisible()
    await expect(dialog(page).getByRole('button', { name: 'Descargar original' })).toBeVisible()
    await expect(dialog(page).getByRole('button', { name: 'Restablecer vista' })).toBeVisible()
    await dialog(page).getByRole('button', { name: 'Cerrar' }).click()
    await expect(dialog(page)).toHaveCount(0)
  })
})
