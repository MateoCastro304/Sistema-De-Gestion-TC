import type { Page } from '@playwright/test'
import { chooseOption, expect, row, test, toast } from '../../support/fixtures'
import { detail } from '../../support/routes'

/**
 * Registrar ítem de cotización (Sprint 3, HU-14.1), para el Encargado de Cotización. Datos de `quotations.db.ts`,
 * `parts.db.ts` y `suppliers.db.ts` (el id de cada cotización sale del orden de la semilla):
 *   - 1 = COT-121-1 Borrador de fpaz (OxyCAM, pesos), un ítem "Camisa de bomba de extracción" (pieza P-4501, 2 u.,
 *     material Acero inoxidable AISI 304 de 1,2 m a $ 85.000, torneado CNC de 3 h a $ 2.547; costo total $ 117.282,00).
 *     Archivos de la solicitud: "P-4501 Camisa bomba.pdf" (ya es de la pieza P-4501) y "P-4501 Camisa bomba.dwg" (libre).
 *   - 2 = COT-120-1 Cotizado · 3 = COT-120-2 Borrador de fpaz (OxyCAM), ítem con la pieza sin plano OXY-0002.
 *   - 7 = COT-116-1 Borrador de dcastro en dólares (Lácteos Sierras), sin ítems.
 *   - 8 = COT-113-1 Borrador de EDASA con dos ítems ("Buje de rodillo tensor" y "Eje de rodillo tensor"); EDASA no
 *     tiene piezas sin plano.
 * Piezas de OxyCAM: P-450 rev. A (1 emitida), P-450 rev. B (2 emitidas) y su variante "Con agujero roscado central"
 * (0), P-4501 (0, solo en borradores), OXY-0001 "Buje de bronce" (1) y OXY-0002 "Tapa de inspección" (0).
 *
 * Escenarios que no se prueban acá (ver `.claude/plans/HU-14.1/tests-front.md`): los de la API, los de orden de
 * validaciones y los que arma la pantalla sin que el usuario los vea.
 */

const NEXT = 'Siguiente'

const dialog = (page: Page) => page.getByRole('dialog')
const next = (page: Page) => page.getByRole('button', { name: NEXT, exact: true })

/** Las llamadas a la API con ese método y esa ruta que hace la pantalla desde que se llama. */
function apiCalls(page: Page, method: string, pathPattern: RegExp) {
  const calls: string[] = []
  page.on('request', (request) => {
    if (request.method() === method && pathPattern.test(new URL(request.url()).pathname)) calls.push(request.url())
  })
  return calls
}

/** Abre la carga de un ítem nuevo desde el borrador, como lo hace el usuario. */
async function openNewItem(page: Page, quotationId: number) {
  await page.goto(detail.quotationDraft(quotationId))
  await page.getByRole('button', { name: /Agregar ítem/ }).first().click()
  await expect(page).toHaveURL(detail.newItem(quotationId))
  await expect(page.getByRole('heading', { name: /Nuevo ítem/ })).toBeVisible()
}

/** El plano (y la revisión) que se busca en el paso "Tipo, pieza y cantidad". */
async function searchPlan(page: Page, plan: string, revision?: string) {
  await page.getByLabel('N.º de plano').fill(plan)
  if (revision !== undefined) await page.getByLabel('Revisión').fill(revision)
}

/** Descripción, cantidad y plazo del ítem (el resto del paso "Tipo, pieza y cantidad"). */
async function fillGeneral(page: Page, data: { desc: string; quantity: string; days?: string }) {
  await page.getByLabel('Descripción del ítem').fill(data.desc)
  await page.getByLabel(/^Cantidad/).fill(data.quantity)
  await page.getByLabel(/^Plazo de entrega/).fill(data.days ?? '10')
}

type MaterialData = {
  name: string
  presentation: string
  unit: 'Kilogramo (kg)' | 'Metro (m)'
  supplier: string
  quantity: string
  price: string
}

const STEEL: MaterialData = {
  name: 'Acero 1045',
  presentation: 'Barra redonda Ø 2"',
  unit: 'Kilogramo (kg)',
  supplier: 'Hierros Ferreyra',
  quantity: '10',
  price: '1000',
}

/** El paso "Material": un solo material, con su presentación, unidad, proveedor, cantidad y precio. */
async function fillMaterial(page: Page, material: MaterialData = STEEL) {
  await page.getByLabel(/^Material/).fill(material.name)
  await page.getByLabel('Presentación').fill(material.presentation)
  await chooseOption(page.getByRole('combobox', { name: /Unidad de medida/ }), material.unit)
  await chooseOption(page.getByRole('combobox', { name: /Proveedor/ }), material.supplier)
  await page.getByLabel(/^Cantidad/).fill(material.quantity)
  await page.getByLabel(/^Precio por/).fill(material.price)
}

/** Pieza nueva con plano + datos del ítem, hasta dejar el paso "Material" abierto. */
async function reachMaterial(
  page: Page,
  quotationId: number,
  data: { plan: string; revision?: string; pieceName: string; desc: string; quantity?: string },
) {
  await openNewItem(page, quotationId)
  await searchPlan(page, data.plan, data.revision)
  await page.getByLabel('Nombre de la pieza').fill(data.pieceName)
  await fillGeneral(page, { desc: data.desc, quantity: data.quantity ?? '1' })
  await next(page).click()
  await expect(page.getByLabel(/^Material/)).toBeVisible()
}

async function addOwnProcess(
  page: Page,
  index: number,
  process: { type: string; desc: string; hours: string; rate?: string },
) {
  await page.getByRole('button', { name: '+ Agregar proceso propio' }).click()
  await chooseOption(page.getByRole('combobox', { name: /Tipo de proceso/ }).nth(index), process.type)
  await page.getByLabel('Descripción').nth(index).fill(process.desc)
  await page.getByLabel(/^Horas por unidad/).nth(index).fill(process.hours)
  if (process.rate) await page.getByLabel(/^Costo hora/).nth(index).fill(process.rate)
}

async function addOutsourced(
  page: Page,
  index: number,
  data: { name: string; desc: string; supplier: string; cost: string },
) {
  await page.getByRole('button', { name: '+ Agregar tercerizado' }).click()
  await page.getByLabel('Nombre').nth(index).fill(data.name)
  await page.getByLabel('Descripción').nth(index).fill(data.desc)
  await chooseOption(page.getByRole('combobox', { name: /Proveedor/ }).nth(index), data.supplier)
  await page.getByLabel(/^Costo total/).nth(index).fill(data.cost)
}

async function addPainting(
  page: Page,
  data: { type: string; supplier: string; liters: string; pricePerLiter: string; hours: string; hourPrice: string },
) {
  await page.getByRole('button', { name: '+ Agregar pintura' }).click()
  await page.getByLabel('Tipo de pintura').fill(data.type)
  await chooseOption(page.getByRole('combobox', { name: /Proveedor/ }), data.supplier)
  await page.getByLabel(/^Litros/).fill(data.liters)
  await page.getByLabel(/^Precio por litro/).fill(data.pricePerLiter)
  await page.getByLabel(/^Horas por unidad/).fill(data.hours)
  await page.getByLabel(/^Precio hora/).fill(data.hourPrice)
}

async function addSparePart(
  page: Page,
  index: number,
  data: { desc: string; supplier: string; quantity: string; price: string },
) {
  await page.getByRole('button', { name: '+ Agregar repuesto' }).click()
  await page.getByLabel('Descripción').nth(index).fill(data.desc)
  await chooseOption(page.getByRole('combobox', { name: /Proveedor/ }).nth(index), data.supplier)
  await page.getByLabel(/^Cantidad por unidad/).nth(index).fill(data.quantity)
  await page.getByLabel(/^Precio unitario/).nth(index).fill(data.price)
}

/** Avanza `times` pasos con "Siguiente". */
async function advance(page: Page, times: number) {
  for (let i = 0; i < times; i++) await next(page).click()
}

/** Desde el paso "Material", hasta el de "Costos" (cinco "Siguiente"). */
async function goToCosts(page: Page) {
  await advance(page, 5)
  await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toBeVisible()
}

/** "Confirmar ítem" y la respuesta "No" a la pregunta por tercerizaciones. */
async function confirmNewItem(page: Page) {
  await page.getByRole('button', { name: 'Confirmar ítem', exact: true }).click()
  await expect(dialog(page).getByText('Antes de confirmar el ítem')).toBeVisible()
  await dialog(page).getByRole('button', { name: 'No, confirmar ítem' }).click()
}

/** Guarda la edición: el mismo "Confirmar ítem" del alta, sin pregunta por tercerizaciones. */
async function saveEdit(page: Page) {
  await page.getByRole('button', { name: 'Confirmar ítem', exact: true }).click()
}

/** Abre "Editar" del ítem de un borrador cuya descripción contiene ese texto. */
async function openEdit(page: Page, quotationId: number, desc: string | RegExp) {
  await page.goto(detail.quotationDraft(quotationId))
  await row(page, desc).getByRole('button', { name: /^Editar ítem/ }).click()
  await expect(page.getByRole('heading', { name: /Editar ítem/ })).toBeVisible()
}

test.describe('[DTC-228][CU-14.1] Registrar ítem de cotización', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'fpaz' })

  // ── Búsqueda de la pieza ────────────────────────────────────────────────

  test('busca la pieza sin distinguir mayúsculas ni guiones: "p450" encuentra P-450 rev. B (esc. 1)', async ({ page }) => {
    await openNewItem(page, 3)
    await expect(page.getByText('Ingresá el número de plano para buscar la pieza.')).toBeVisible()
    await expect(
      page.getByText('Se busca por número de plano y revisión entre las piezas de OxyCAM, sin distinguir mayúsculas, espacios ni guiones.'),
    ).toBeVisible()

    await searchPlan(page, 'p450', 'b')
    await expect(page.getByRole('button', { name: /P-450 rev\. B.*Brida ciega 4"/ }).first()).toBeVisible()
    await expect(page.getByText(/ya existe en OxyCAM\. Confirmá que el ítem corresponde a esa pieza/)).toBeVisible()
  })

  test('coincidencia exacta: muestra el nombre y las cotizaciones emitidas, y la pieza con su variante juntas (esc. 2 y 5)', async ({ page }) => {
    await openNewItem(page, 3)
    await searchPlan(page, 'P-450', 'B')

    await expect(page.getByRole('button', { name: /P-450 rev\. B.*Brida ciega 4".*2 cotizaciones emitidas anteriores/ })).toBeVisible()
    await expect(
      page.getByRole('button', { name: /Brida ciega 4" roscada.*variante: Con agujero roscado central.*0 cotizaciones emitidas anteriores/ }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: /^Es una variante nueva/ })).toBeVisible()
  })

  test('pieza que solo figura en borradores y plano sin revisión: "0 cotizaciones emitidas anteriores" (esc. 3 y 8)', async ({ page }) => {
    await openNewItem(page, 1)
    await searchPlan(page, 'P-4501')

    await expect(
      page.getByRole('button', { name: /P-4501.*Camisa de bomba de extracción.*0 cotizaciones emitidas anteriores/ }),
    ).toBeVisible()
    await expect(page.getByText(/La pieza P-4501 \(sin revisión\) ya existe en OxyCAM/)).toBeVisible()

    await page.getByLabel('Revisión').fill('')
    await expect(page.getByText(/P-4501 \(sin revisión\) ya existe/)).toBeVisible()
  })

  test('el plano existe con otras revisiones: pregunta si es una revisión nueva y no deja seguir sin responder (esc. 4)', async ({ page }) => {
    await openNewItem(page, 3)
    await searchPlan(page, 'P-450', 'C')

    await expect(page.getByText('El plano existe en OxyCAM con otras revisiones o variantes. ¿Es una revisión nueva?')).toBeVisible()
    await expect(page.getByRole('button', { name: /Registrar como revisión nueva/ })).toBeVisible()

    await fillGeneral(page, { desc: 'Brida ciega 4" rev. C', quantity: '2' })
    await next(page).click()
    await expect(page.getByText('Ese plano ya existe con otra revisión: indicá si es una revisión nueva')).toBeVisible()
    await expect(page.getByLabel(/^Material/)).toHaveCount(0)
  })

  test('plano que no existe en la fábrica: ofrece registrar la pieza nueva y pide su nombre (esc. 6)', async ({ page }) => {
    await openNewItem(page, 3)
    await searchPlan(page, 'P-777')

    await expect(
      page.getByText('No hay ninguna pieza con ese plano en OxyCAM: al confirmar el ítem se registra como pieza nueva de esta fábrica.'),
    ).toBeVisible()
    await expect(page.getByLabel('Nombre de la pieza')).toBeVisible()
  })

  // ── Piezas sin plano ────────────────────────────────────────────────────

  test('sin número de plano: lista "código · nombre" de las piezas sin plano de la fábrica y propone el próximo código (esc. 12)', async ({ page }) => {
    await openNewItem(page, 3)
    await page.getByText('Sin número de plano', { exact: true }).click()

    await expect(page.getByText('Pieza sin plano de OxyCAM')).toBeVisible()
    await expect(page.getByText('OXY-0001 · Buje de bronce')).toBeVisible()
    await expect(page.getByText('OXY-0002 · Tapa de inspección')).toBeVisible()

    await page.getByRole('button', { name: /Nueva pieza sin plano/ }).click()
    await expect(page.getByText('Pieza nueva: se le asigna el código interno OXY-0003. Completá el nombre abajo.')).toBeVisible()
  })

  test('fábrica sin piezas sin plano: solo ofrece "Nueva pieza sin plano" (esc. 14)', async ({ page }) => {
    await openNewItem(page, 8)
    await page.getByText('Sin número de plano', { exact: true }).click()

    await expect(page.getByText('EDASA no tiene piezas sin plano registradas.')).toBeVisible()
    await expect(page.getByRole('button', { name: /Nueva pieza sin plano/ })).toBeVisible()
    await expect(page.getByText('OXY-0001 · Buje de bronce')).toHaveCount(0)
  })

  test('elige una pieza sin plano de la lista y registra el ítem (esc. 30)', async ({ page }) => {
    await openNewItem(page, 3)
    await page.getByText('Sin número de plano', { exact: true }).click()
    await page.getByText('OXY-0001 · Buje de bronce').click()
    await expect(page.getByText('Seleccionada: OXY-0001 · Buje de bronce · 1 cotización emitida anterior')).toBeVisible()

    await fillGeneral(page, { desc: 'Buje de bronce según patrón', quantity: '4' })
    await next(page).click()
    await fillMaterial(page)
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado.')).toBeVisible()
    await expect(page).toHaveURL(detail.quotationDraft(3))
    await expect(row(page, 'Buje de bronce según patrón')).toContainText('OXY-0001')
  })

  test('pieza nueva sin plano: el ítem queda con el código propuesto (esc. 31)', async ({ page }) => {
    await openNewItem(page, 8)
    await page.getByText('Sin número de plano', { exact: true }).click()
    await page.getByRole('button', { name: /Nueva pieza sin plano/ }).click()
    await expect(page.getByText('Pieza nueva: se le asigna el código interno EDA-0001. Completá el nombre abajo.')).toBeVisible()

    await page.getByLabel('Nombre de la pieza').fill('Casquillo guía')
    await fillGeneral(page, { desc: 'Casquillo guía sin plano', quantity: '6' })
    await next(page).click()
    await fillMaterial(page)
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado junto con la pieza nueva EDA-0001.')).toBeVisible()
    await expect(row(page, 'Casquillo guía sin plano')).toContainText('EDA-0001')
  })

  // ── Alta del ítem ───────────────────────────────────────────────────────

  test('pieza nueva con plano y un archivo de la solicitud: vuelve al borrador con el aviso y el ítem al final (esc. 16 y 70)', async ({ page }) => {
    await openNewItem(page, 1)
    await searchPlan(page, 'P-900', 'A')
    await page.getByLabel('Nombre de la pieza').fill('Camisa de bomba reforzada')
    await page.getByText('P-4501 Camisa bomba.dwg').first().click()
    await expect(page.getByText('Plano del ítem')).toBeVisible()
    await expect(page.getByText(/1 archivo vinculado\. El ítem no tiene archivo principal\./)).toBeVisible()

    await fillGeneral(page, { desc: 'Camisa de bomba reforzada', quantity: '3' })
    await next(page).click()
    await fillMaterial(page)
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado junto con la pieza nueva P-900 rev. A.')).toBeVisible()
    await expect(page).toHaveURL(detail.quotationDraft(1))
    await expect(page.getByText('2 ítems')).toBeVisible()
    await expect(row(page, 'Camisa de bomba reforzada')).toContainText('P-900 rev. A')
  })

  test('ítem sin archivos, plano sin revisión y solo con material: se registra (esc. 17, 18 y 54)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-920', pieceName: 'Eje liso', desc: 'Eje liso sin revisión', quantity: '2' })
    await goBackToFirstStep(page)
    await expect(page.getByText('Ningún archivo vinculado todavía (es opcional).')).toBeVisible()
    await next(page).click()
    await fillMaterial(page)
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, /Ítem registrado junto con la pieza nueva P-920\./)).toBeVisible()
    await expect(row(page, 'Eje liso sin revisión')).toContainText('P-920')
  })

  test('elige la pieza existente: no pide nombre, precarga la descripción y el ítem queda con esa pieza (esc. 20)', async ({ page }) => {
    await openNewItem(page, 3)
    await searchPlan(page, 'P-450', 'B')
    await page.getByRole('button', { name: /P-450 rev\. B.*2 cotizaciones emitidas anteriores/ }).click()

    await expect(page.getByLabel('Nombre de la pieza')).toHaveCount(0)
    await expect(page.getByLabel('Descripción del ítem')).toHaveValue('Brida ciega 4"')
    await expect(page.getByText('Precargada con el nombre de la pieza. La podés cambiar.')).toBeVisible()

    await page.getByLabel(/^Cantidad/).fill('3')
    await page.getByLabel(/^Plazo de entrega/).fill('12')
    await next(page).click()
    await fillMaterial(page)
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado.')).toBeVisible()
    await expect(page.getByText('2 ítems')).toBeVisible()
    await expect(row(page, 'Brida ciega 4"')).toContainText('P-450 rev. B')
  })

  test('revisión nueva de un plano que ya existe: registra una pieza distinta (esc. 21)', async ({ page }) => {
    await openNewItem(page, 3)
    await searchPlan(page, 'P-450', 'C')
    await page.getByRole('button', { name: /Registrar como revisión nueva/ }).click()
    await page.getByLabel('Nombre de la pieza').fill('Brida ciega 4" reforzada')
    await fillGeneral(page, { desc: 'Brida ciega 4" rev. C', quantity: '2' })
    await next(page).click()
    await fillMaterial(page)
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado junto con la pieza nueva P-450 rev. C.')).toBeVisible()
    await expect(row(page, 'Brida ciega 4" rev. C')).toContainText('P-450 rev. C')
  })

  test('variante nueva con su descripción: registra una pieza distinta con el mismo plano y revisión (esc. 25)', async ({ page }) => {
    await openNewItem(page, 3)
    await searchPlan(page, 'P-450', 'B')
    await page.getByRole('button', { name: /^Es una variante nueva/ }).click()
    await page.getByLabel('En qué se diferencia de la pieza existente').fill('Seis agujeros pasantes de 18 mm')
    await page.getByLabel('Nombre de la pieza').fill('Brida ciega 4" con agujeros')
    await fillGeneral(page, { desc: 'Brida ciega 4" con agujeros', quantity: '2' })
    await next(page).click()
    await fillMaterial(page)
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, /Ítem registrado junto con la pieza nueva P-450 rev\. B · variante\./)).toBeVisible()
    await expect(page.getByText('2 ítems')).toBeVisible()
  })

  test('misma pieza en dos ítems con cantidades distintas, y al eliminar uno la pieza se conserva (esc. 33 y 100)', async ({ page }) => {
    await openNewItem(page, 1)
    await searchPlan(page, 'P-4501')
    await page.getByRole('button', { name: /P-4501.*Camisa de bomba de extracción/ }).click()
    await fillGeneral(page, { desc: 'Camisa de bomba, segundo lote', quantity: '7' })
    await next(page).click()
    await fillMaterial(page)
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado.')).toBeVisible()
    await expect(page.getByText('2 ítems')).toBeVisible()
    await expect(row(page, /Camisa de bomba de extracción · plazo/)).toContainText('P-4501')
    await expect(row(page, /Camisa de bomba, segundo lote · plazo/)).toContainText('P-4501')

    await row(page, /Camisa de bomba de extracción · plazo/).getByRole('button', { name: /^Eliminar ítem/ }).click()
    const modal = dialog(page)
    await expect(modal.getByText(/La pieza P-4501 se conserva porque figura en otros ítems\./)).toBeVisible()
    await expect(modal.getByText(/no figura en ningún otro ítem/)).toHaveCount(0)
    await modal.getByRole('button', { name: 'Eliminar ítem' }).click()

    await expect(toast(page, 'Ítem eliminado. La pieza se conserva.')).toBeVisible()
    await expect(page.getByText(/^1 ítem · subtotal acumulado/)).toBeVisible()
    await expect(row(page, 'Camisa de bomba, segundo lote')).toBeVisible()
  })

  test('un archivo que ya es de otra pieza: el rechazo se muestra en "Plano del ítem" y no se registra nada (esc. 59)', async ({ page }) => {
    const posts = apiCalls(page, 'POST', /\/api\/quotations\/\d+\/items$/)
    await openNewItem(page, 1)
    await searchPlan(page, 'P-910')
    await page.getByLabel('Nombre de la pieza').fill('Camisa distinta')
    await page.getByText('P-4501 Camisa bomba.pdf').first().click()
    await fillGeneral(page, { desc: 'Camisa distinta', quantity: '1' })
    await next(page).click()
    await fillMaterial(page)
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(page.getByText(/P-4501 Camisa bomba\.pdf.*ya es de la pieza P-4501/).first()).toBeVisible()
    await expect(page).toHaveURL(detail.newItem(1))
    await expect(toast(page, /Ítem registrado/)).toHaveCount(0)
    expect(posts.length).toBeGreaterThan(0)
  })

  test('costo total en cero por redondeo: avisa que el ítem necesita al menos un costo y no lo registra (esc. 69)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-690', pieceName: 'Pieza sin costo', desc: 'Pieza sin costo', quantity: '1' })
    await fillMaterial(page, { ...STEEL, quantity: '0,01', price: '0,01' })
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(page.getByText(/El ítem tiene que tener al menos un costo/).first()).toBeVisible()
    await expect(page).toHaveURL(detail.newItem(3))
    await expect(toast(page, /Ítem registrado/)).toHaveCount(0)
  })

  test('"Cancelar" un ítem nuevo con datos cargados: pide confirmar, vuelve al borrador y no registra nada (HU esc. 30)', async ({ page }) => {
    const posts = apiCalls(page, 'POST', /\/api\/quotations\/\d+\/items$/)
    await openNewItem(page, 1)
    await searchPlan(page, 'P-800')
    await page.getByRole('button', { name: 'Cancelar', exact: true }).click()

    const modal = dialog(page)
    await expect(modal.getByText('Cancelar el ítem')).toBeVisible()
    await expect(modal.getByText('Se descarta el ítem: no se registran ni el ítem ni la pieza nueva.')).toBeVisible()
    await modal.getByRole('button', { name: 'Descartar' }).click()

    await expect(page).toHaveURL(detail.quotationDraft(1))
    await expect(page.getByText(/^1 ítem · subtotal acumulado/)).toBeVisible()
    expect(posts).toHaveLength(0)
  })

  // ── Validación de lo cargado ────────────────────────────────────────────

  test('paso "Tipo, pieza y cantidad" vacío: plano, nombre, descripción, cantidad y plazo con sus mensajes (esc. 35, 37, 38 y 39)', async ({ page }) => {
    await openNewItem(page, 3)
    await next(page).click()

    await expect(toast(page, 'Revisá los datos marcados.')).toBeVisible()
    await expect(page.getByText('Ingresá el número de plano o indicá que la pieza no tiene plano')).toBeVisible()
    await expect(page.getByText('Ingresá la descripción del ítem')).toBeVisible()
    await expect(page.getByText('Ingresá la cantidad')).toBeVisible()
    await expect(page.getByText('Ingresá el plazo de entrega')).toBeVisible()

    await searchPlan(page, 'P-555')
    await page.getByLabel(/^Cantidad/).fill('2,5')
    await page.getByLabel(/^Plazo de entrega/).fill('0')
    await next(page).click()
    await expect(page.getByText('Ingresá el nombre de la pieza')).toBeVisible()
    await expect(page.getByText('La cantidad tiene que ser un número entero mayor a 0')).toBeVisible()
    await expect(page.getByText('El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0')).toBeVisible()
    await expect(page.getByLabel(/^Material/)).toHaveCount(0)
  })

  test('variante sin descripción: pide confirmar la pieza y luego describir la diferencia (esc. 26)', async ({ page }) => {
    await openNewItem(page, 3)
    await searchPlan(page, 'P-450', 'B')
    await fillGeneral(page, { desc: 'Brida variante', quantity: '1' })
    await next(page).click()
    await expect(
      page.getByText('Confirmá si el ítem corresponde a la pieza existente o si es una variante nueva'),
    ).toBeVisible()

    await page.getByRole('button', { name: /^Es una variante nueva/ }).click()
    await page.getByLabel('Nombre de la pieza').fill('Brida variante')
    await next(page).click()
    await expect(
      page.getByText('Describí en qué se diferencia la variante: sin esa descripción no se puede registrar'),
    ).toBeVisible()
    await expect(page.getByLabel(/^Material/)).toHaveCount(0)
  })

  test('paso "Material" vacío: material obligatorio, presentación, unidad, proveedor, cantidad y precio (esc. 40, 43 y 44)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-401', pieceName: 'Pieza uno', desc: 'Pieza uno', quantity: '1' })
    await next(page).click()

    await expect(toast(page, 'El material es obligatorio.')).toBeVisible()
    await expect(page.getByText('El material es obligatorio: elegilo de la lista o registrá uno nuevo')).toBeVisible()
    await expect(page.getByText('Ingresá la presentación')).toBeVisible()
    await expect(page.getByText('Elegí la unidad de medida')).toBeVisible()
    // Placeholder del select y mensaje de error comparten el texto: se ven los dos.
    await expect(page.getByText('Elegí el proveedor')).toHaveCount(2)
    await expect(page.getByText('Ingresá la cantidad')).toBeVisible()
    await expect(page.getByText('Ingresá el precio')).toBeVisible()

    await page.getByLabel(/^Material/).fill('Titanio 99')
    await next(page).click()
    await expect(
      page.getByText('No hay un material «Titanio 99» en el catálogo: elegilo de la lista o registralo como nuevo'),
    ).toBeVisible()
  })

  test('importe en cero o con tres decimales: "Tiene que ser un número mayor a 0 (hasta dos decimales)" (esc. 49 y 50)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-402', pieceName: 'Pieza dos', desc: 'Pieza dos', quantity: '1' })
    await fillMaterial(page, { ...STEEL, quantity: '0', price: '1,234' })
    await next(page).click()

    await expect(page.getByText('Tiene que ser un número mayor a 0 (hasta dos decimales)')).toHaveCount(2)
    await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toHaveCount(0)
  })

  test('proceso propio, tercerizado, pintura y repuesto incompletos: un mensaje por campo en cada paso (esc. 45, 46, 47 y 48)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-403', pieceName: 'Pieza tres', desc: 'Pieza tres', quantity: '1' })
    await fillMaterial(page)
    await next(page).click()

    // Procesos propios
    await page.getByRole('button', { name: '+ Agregar proceso propio' }).click()
    await next(page).click()
    // Placeholder del select y mensaje de error comparten el texto: se ven los dos.
    await expect(page.getByText('Elegí el tipo de proceso')).toHaveCount(2)
    await expect(page.getByText('Ingresá la descripción')).toBeVisible()
    await expect(page.getByText('Ingresá las horas por unidad')).toBeVisible()
    await expect(page.getByText('Ingresá el costo hora')).toBeVisible()
    await page.getByRole('button', { name: 'Quitar Proceso propio 1', exact: true }).click()
    await next(page).click()

    // Tercerizados
    await page.getByRole('button', { name: '+ Agregar tercerizado' }).click()
    await next(page).click()
    await expect(page.getByText('Ingresá el nombre')).toBeVisible()
    await expect(page.getByText('Ingresá la descripción')).toBeVisible()
    await expect(page.getByText('Elegí el proveedor')).toHaveCount(2)
    await expect(page.getByText('Ingresá el costo total')).toBeVisible()
    await page.getByRole('button', { name: 'Quitar Proceso tercerizado 1', exact: true }).click()
    await next(page).click()

    // Pintura
    await page.getByRole('button', { name: '+ Agregar pintura' }).click()
    await next(page).click()
    await expect(page.getByText('Ingresá el tipo de pintura')).toBeVisible()
    await expect(page.getByText('Elegí el proveedor')).toHaveCount(2)
    await expect(page.getByText('Ingresá los litros')).toBeVisible()
    await expect(page.getByText('Ingresá el precio por litro')).toBeVisible()
    await expect(page.getByText('Ingresá las horas de pintado por unidad')).toBeVisible()
    await expect(page.getByText(/Ingresá el precio hora/)).toBeVisible()
    await page.getByRole('button', { name: 'Quitar pintura' }).click()
    await next(page).click()

    // Repuestos
    await page.getByRole('button', { name: '+ Agregar repuesto' }).click()
    await next(page).click()
    await expect(page.getByText('Ingresá la descripción')).toBeVisible()
    await expect(page.getByText('Elegí el proveedor')).toHaveCount(2)
    await expect(page.getByText('Ingresá la cantidad por unidad')).toBeVisible()
    await expect(page.getByText('Ingresá el precio unitario')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toHaveCount(0)
  })

  // ── Material, procesos y costos ─────────────────────────────────────────

  test('la unidad del material se elige (Kilogramo o Metro) y no se deduce de la presentación (esc. 42)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-404', pieceName: 'Pieza cuatro', desc: 'Pieza cuatro', quantity: '1' })
    await page.getByLabel('Presentación').fill('Barra redonda Ø 2"')

    await chooseOption(page.getByRole('combobox', { name: /Unidad de medida/ }), 'Metro (m)')
    await expect(page.getByLabel(/^Precio por metro/)).toBeVisible()
    await chooseOption(page.getByRole('combobox', { name: /Unidad de medida/ }), 'Kilogramo (kg)')
    await expect(page.getByLabel(/^Precio por kilogramo/)).toBeVisible()
    await expect(page.getByLabel('Presentación')).toHaveValue('Barra redonda Ø 2"')
  })

  test('propone el costo hora del catálogo en pesos y deja cambiarlo (esc. 55)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-405', pieceName: 'Pieza cinco', desc: 'Pieza cinco', quantity: '1' })
    await fillMaterial(page)
    await next(page).click()

    await page.getByRole('button', { name: '+ Agregar proceso propio' }).click()
    await chooseOption(page.getByRole('combobox', { name: /Tipo de proceso/ }), 'Mecanizado Torno CNC')
    await expect(page.getByLabel(/^Costo hora/)).toHaveValue(/^2\.?547(,00)?$/)

    await page.getByLabel(/^Costo hora/).fill('20000')
    await expect(page.getByLabel(/^Costo hora/)).toHaveValue(/^20\.?000(,00)?$/)
  })

  test.describe('con una cotización en dólares', () => {
    test.use({ sessionUser: 'dcastro' })

    test('propone el costo hora del catálogo en dólares (esc. 55)', async ({ page }) => {
      await reachMaterial(page, 7, { plan: 'LSI-100', pieceName: 'Rodillo', desc: 'Rodillo de cinta', quantity: '1' })
      await fillMaterial(page)
      await next(page).click()

      await page.getByRole('button', { name: '+ Agregar proceso propio' }).click()
      await chooseOption(page.getByRole('combobox', { name: /Tipo de proceso/ }), 'Mecanizado Torno CNC')
      await expect(page.getByLabel(/^Costo hora/)).toHaveValue('1,85')
    })
  })

  test('lote 15.000 + 5 × 10.000 por unidad = 65.000; precio unitario 13.000 (esc. 62)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-620', pieceName: 'Pieza costos', desc: 'Pieza costos', quantity: '5' })
    await fillMaterial(page, { ...STEEL, quantity: '10', price: '1000' })
    await next(page).click()
    await addOwnProcess(page, 0, { type: 'Mecanizado Torno CNC', desc: 'Torneado', hours: '0,5', rate: '20000' })
    await next(page).click()
    await addOutsourced(page, 0, {
      name: 'Galvanizado',
      desc: 'Galvanizado en caliente',
      supplier: 'Cromados San Vicente',
      cost: '5000',
    })
    await advance(page, 3)

    await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toBeVisible()
    await expect(page.getByText('$ 15.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 10.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 65.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 13.000,00').first()).toBeVisible()

    await confirmNewItem(page)
    await expect(toast(page, 'Ítem registrado junto con la pieza nueva P-620.')).toBeVisible()
    await expect(row(page, 'Pieza costos')).toContainText('$ 65.000,00')
  })

  test('pintura y repuestos: el insumo es costo de lote y el pintado y los repuestos son costo por unidad (esc. 63)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-630', pieceName: 'Pieza pintada', desc: 'Pieza pintada', quantity: '5' })
    await fillMaterial(page, { ...STEEL, quantity: '1', price: '1000' })
    await advance(page, 3)
    await addPainting(page, {
      type: 'Epoxi gris RAL 7035',
      supplier: 'Metalúrgica Rivadavia',
      liters: '2',
      pricePerLiter: '8000',
      hours: '0,5',
      hourPrice: '1000',
    })
    await next(page).click()
    await addSparePart(page, 0, { desc: 'Rodamiento 6205 2RS', supplier: 'Rodamientos Córdoba', quantity: '2', price: '1000' })
    await next(page).click()

    await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toBeVisible()
    await expect(page.getByText('$ 17.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 2.500,00').first()).toBeVisible()
    await expect(page.getByText('$ 29.500,00').first()).toBeVisible()
    await expect(page.getByText('$ 5.900,00').first()).toBeVisible()
  })

  test('costo total 100.000 en 3 unidades: unitario 33.333,33 y, al registrar, total 99.999,99 en la fila (esc. 64)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-640', pieceName: 'Pieza tres u.', desc: 'Pieza tres u.', quantity: '3' })
    await fillMaterial(page, { ...STEEL, quantity: '1', price: '100000' })
    await goToCosts(page)

    await expect(page.getByText('$ 100.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 33.333,33').first()).toBeVisible()

    await confirmNewItem(page)
    await expect(row(page, 'Pieza tres u.')).toContainText('$ 99.999,99')
  })

  test('antes de confirmar pregunta por tercerizaciones: "Sí, falta cargar" vuelve a Tercerizados y "No" registra (HU esc. 23)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-230', pieceName: 'Pieza tratada', desc: 'Pieza tratada', quantity: '1' })
    await fillMaterial(page, { ...STEEL, quantity: '1', price: '1000' })
    await goToCosts(page)

    await page.getByRole('button', { name: 'Confirmar ítem', exact: true }).click()
    const modal = dialog(page)
    await expect(modal.getByText('Antes de confirmar el ítem')).toBeVisible()
    await expect(
      modal.getByText('¿El ítem requiere tratamiento térmico, tratamiento superficial u otra tercerización que todavía no cargaste?'),
    ).toBeVisible()
    await modal.getByRole('button', { name: 'Sí, falta cargar' }).click()

    await expect(page.getByRole('button', { name: '+ Agregar tercerizado' })).toBeVisible()
    await addOutsourced(page, 0, {
      name: 'Temple',
      desc: 'Temple y revenido',
      supplier: 'Tratamientos Térmicos del Centro',
      cost: '3000',
    })
    await advance(page, 3)
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado junto con la pieza nueva P-230.')).toBeVisible()
    await expect(row(page, 'Pieza tratada')).toContainText('$ 4.000,00')
  })

  test('material, proveedor y tipo de proceso nuevos durante la carga, sin perder lo cargado (HU esc. 27)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-270', pieceName: 'Pieza alta rápida', desc: 'Pieza alta rápida', quantity: '2' })

    await page.getByRole('button', { name: '+ Registrar nuevo' }).first().click()
    await page.getByLabel('Material').last().fill('Bronce')
    await page.getByLabel('Calidad').fill('SAE 40')
    await page.getByRole('button', { name: 'Registrar material' }).click()
    await expect(toast(page, 'Material registrado y seleccionado en el ítem.')).toBeVisible()
    await expect(page.getByLabel(/^Material/)).toHaveValue('Bronce SAE 40')

    await page.getByLabel('Presentación').fill('Barra Ø 50')
    await page.getByRole('button', { name: '+ Nuevo proveedor' }).click()
    await dialog(page).getByLabel('Razón social').fill('Bronces del Norte S.R.L.')
    await dialog(page).getByRole('button', { name: 'Registrar y seleccionar' }).click()
    await expect(toast(page, 'Proveedor registrado y seleccionado. Lo ya cargado se conserva.')).toBeVisible()
    await expect(page.getByLabel('Presentación')).toHaveValue('Barra Ø 50')
    await expect(page.getByRole('combobox', { name: /Proveedor/ })).toContainText('Bronces del Norte S.R.L.')

    await chooseOption(page.getByRole('combobox', { name: /Unidad de medida/ }), 'Kilogramo (kg)')
    await page.getByLabel(/^Cantidad/).fill('4')
    await page.getByLabel(/^Precio por/).fill('900')
    await next(page).click()

    await page.getByRole('button', { name: '+ Agregar proceso propio' }).click()
    await page.getByRole('button', { name: '+ Nuevo tipo' }).click()
    await dialog(page).getByLabel('Nombre').fill('Brochado')
    await dialog(page).getByLabel('Precio hora en pesos').fill('1500')
    await dialog(page).getByRole('button', { name: 'Registrar y seleccionar' }).click()
    await expect(toast(page, 'Tipo de proceso registrado y seleccionado.')).toBeVisible()
    await expect(page.getByRole('combobox', { name: /Tipo de proceso/ })).toContainText('Brochado')
  })

  // ── Edición ─────────────────────────────────────────────────────────────

  test('editar un ítem: la pieza y el tipo se ven bloqueados y los datos vienen cargados (esc. 78)', async ({ page }) => {
    await openEdit(page, 1, 'Camisa de bomba de extracción')
    await expect(page).toHaveURL(detail.item(1, 1))

    await expect(page.getByText('La pieza vinculada no se puede modificar.')).toBeVisible()
    await expect(page.getByLabel('N.º de plano')).toHaveCount(0)
    await expect(page.getByLabel('Descripción del ítem')).toHaveValue('Camisa de bomba de extracción')
    await expect(page.getByLabel(/^Cantidad/)).toHaveValue('2')
  })

  test('cambia la cantidad de 2 a 5: avisa que los costos de lote no se recalculan y el costo total es 140.205 (esc. 79)', async ({ page }) => {
    await openEdit(page, 1, 'Camisa de bomba de extracción')
    await page.getByLabel(/^Cantidad/).fill('5')
    await expect(
      page.getByText(/Cambiaste la cantidad de 2 a 5: se recalcularon los costos por unidad, pero no los de lote\. Revisá el material, los procesos tercerizados y el insumo de pintura\./),
    ).toBeVisible()

    await advance(page, 6)
    await expect(page.getByText('$ 140.205,00').first()).toBeVisible()
    await saveEdit(page)

    await expect(toast(page, 'Ítem actualizado.')).toBeVisible()
    await expect(page).toHaveURL(detail.quotationDraft(1))
    await expect(row(page, 'Camisa de bomba de extracción')).toContainText('$ 140.205,00')
  })

  test('cambia solo la descripción: el resto del ítem queda igual (esc. 80)', async ({ page }) => {
    await openEdit(page, 1, 'Camisa de bomba de extracción')
    await page.getByLabel('Descripción del ítem').fill('Camisa de bomba reforzada')
    await advance(page, 6)
    await saveEdit(page)

    await expect(toast(page, 'Ítem actualizado.')).toBeVisible()
    const edited = row(page, 'Camisa de bomba reforzada')
    await expect(edited).toBeVisible()
    await expect(edited).toContainText('P-4501')
    await expect(edited).toContainText('$ 117.282,00')
  })

  test('modifica un proceso, agrega uno y quita otro: el costo total refleja el cambio (esc. 82)', async ({ page }) => {
    await openEdit(page, 1, 'Camisa de bomba de extracción')
    await advance(page, 2)

    await expect(page.getByRole('combobox', { name: /Tipo de proceso/ })).toContainText('Mecanizado Torno CNC')
    await page.getByLabel(/^Horas por unidad/).fill('2')
    await addOwnProcess(page, 1, { type: 'Fresado', desc: 'Fresado de alojamiento', hours: '1', rate: '1890' })
    await addOwnProcess(page, 2, { type: 'Rectificado', desc: 'Rectificado final', hours: '1', rate: '2210' })
    await page.getByRole('button', { name: 'Quitar Proceso propio 3', exact: true }).click()
    await expect(page.getByLabel('Descripción')).toHaveCount(2)

    await advance(page, 4)
    await expect(page.getByText('$ 115.968,00').first()).toBeVisible()
    await saveEdit(page)

    await expect(toast(page, 'Ítem actualizado.')).toBeVisible()
    await expect(row(page, 'Camisa de bomba de extracción')).toContainText('$ 115.968,00')
  })

  test('quita la pintura de un ítem: el costo total baja lo que costaba (esc. 86)', async ({ page }) => {
    await reachMaterial(page, 3, { plan: 'P-860', pieceName: 'Soporte', desc: 'Soporte pintado', quantity: '2' })
    await fillMaterial(page, { ...STEEL, quantity: '1', price: '1000' })
    await advance(page, 3)
    await addPainting(page, {
      type: 'Esmalte negro',
      supplier: 'Insumos Técnicos del Litoral',
      liters: '2',
      pricePerLiter: '500',
      hours: '1',
      hourPrice: '100',
    })
    await advance(page, 2)
    await confirmNewItem(page)
    await expect(toast(page, 'Ítem registrado junto con la pieza nueva P-860.')).toBeVisible()
    await expect(row(page, 'Soporte pintado')).toContainText('$ 2.200,00')

    await row(page, 'Soporte pintado').getByRole('button', { name: /^Editar ítem/ }).click()
    await advance(page, 4)
    await page.getByRole('button', { name: 'Quitar pintura' }).click()
    await expect(page.getByRole('button', { name: '+ Agregar pintura' })).toBeVisible()
    await advance(page, 2)
    await saveEdit(page)

    await expect(toast(page, 'Ítem actualizado.')).toBeVisible()
    await expect(row(page, 'Soporte pintado')).toContainText('$ 1.000,00')
  })

  test('"Cancelar" la edición no guarda: el ítem conserva sus datos (esc. 93)', async ({ page }) => {
    const patches = apiCalls(page, 'PATCH', /\/api\/quotations\/\d+\/items\/\d+$/)
    await openEdit(page, 1, 'Camisa de bomba de extracción')
    await page.getByLabel('Descripción del ítem').fill('Descripción que se descarta')
    await page.getByRole('button', { name: 'Cancelar', exact: true }).click()

    const modal = dialog(page)
    await expect(modal.getByText('Cancelar la edición')).toBeVisible()
    await expect(modal.getByText('Se descartan los cambios: el ítem conserva los datos que tenía.')).toBeVisible()
    await modal.getByRole('button', { name: 'Descartar' }).click()

    await expect(page).toHaveURL(detail.quotationDraft(1))
    await expect(row(page, 'Camisa de bomba de extracción')).toBeVisible()
    await expect(page.getByText('Descripción que se descarta')).toHaveCount(0)
    expect(patches).toHaveLength(0)
  })

  // ── Baja ────────────────────────────────────────────────────────────────

  test('eliminar un ítem cuya pieza no está en otro: la confirmación avisa que también se elimina y la pieza deja de existir (esc. 99)', async ({ page }) => {
    await page.goto(detail.quotationDraft(1))
    await row(page, 'Camisa de bomba de extracción').getByRole('button', { name: /^Eliminar ítem/ }).click()

    const modal = dialog(page)
    await expect(modal.getByText('Eliminar ítem').first()).toBeVisible()
    await expect(modal.getByText(/¿Seguro que querés eliminar el ítem/)).toBeVisible()
    await expect(modal.getByText(/Camisa de bomba de extracción/)).toBeVisible()
    await expect(modal.getByText(/La pieza P-4501 no figura en ningún otro ítem: también se elimina/)).toBeVisible()
    await modal.getByRole('button', { name: 'Eliminar ítem' }).click()

    await expect(toast(page, 'Ítem y pieza eliminados.')).toBeVisible()
    await expect(page.getByText('Todavía no hay ítems.').first()).toBeVisible()

    await page.getByRole('button', { name: /Agregar ítem/ }).first().click()
    await searchPlan(page, 'P-4501')
    await expect(page.getByText(/No hay ninguna pieza con ese plano en OxyCAM/)).toBeVisible()
  })

  test('eliminar un ítem: los demás se renumeran y quedan los que no se eliminaron (esc. 101)', async ({ page }) => {
    await page.goto(detail.quotationDraft(8))
    await expect(page.getByText('2 ítems')).toBeVisible()
    await row(page, 'Buje de rodillo tensor').getByRole('button', { name: /^Eliminar ítem/ }).click()
    await dialog(page).getByRole('button', { name: 'Eliminar ítem' }).click()

    await expect(toast(page, 'Ítem y pieza eliminados.')).toBeVisible()
    await expect(page.getByText(/^1 ítem · subtotal acumulado/)).toBeVisible()
    await expect(row(page, 'Buje de rodillo tensor')).toHaveCount(0)
    await expect(row(page, 'Eje de rodillo tensor')).toBeVisible()
  })

  // ── Que nada se salga de su cuadro (revisión general del front) ─────────

  test('el nombre del plano se lee entero en la columna del costado y en celular', async ({ page }) => {
    await openNewItem(page, 1)
    await searchPlan(page, 'P-901', 'A')
    await page.getByLabel('Nombre de la pieza').fill('Camisa de bomba larga')
    await page.getByText('P-4501 Camisa bomba.dwg').first().click()
    await fillGeneral(page, { desc: 'Camisa de bomba larga', quantity: '1' })
    await next(page).click()
    await expect(page.getByLabel(/^Material/)).toBeVisible()

    const drawing = page.getByRole('region', { name: 'Plano del ítem' })
    const name = drawing.getByText('P-4501 Camisa bomba.dwg')
    for (const width of [1366, 820, 390]) {
      await page.setViewportSize({ width, height: 900 })
      const nameBox = (await name.boundingBox())!
      const drawingBox = (await drawing.boundingBox())!
      // Angosto, el nombre quedaba con una letra por renglón.
      expect(nameBox.width, `ancho del nombre a ${width}px`).toBeGreaterThan(100)
      expect(nameBox.x + nameBox.width).toBeLessThanOrEqual(drawingBox.x + drawingBox.width)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    }
  })

  test('un importe de millones no se sale del cuadro "Costo del ítem"', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 })
    await reachMaterial(page, 1, { plan: 'P-902', pieceName: 'Eje pesado', desc: 'Eje pesado', quantity: '125' })
    await fillMaterial(page, { ...STEEL, quantity: '1500', price: '12500,50' })

    const card = page.getByRole('complementary', { name: 'Costo del ítem' })
    const amounts = card.getByText('$ 18.750.750,00')
    await expect(amounts).toHaveCount(2) // "Costos de lote" y "Costo total"
    const cardBox = (await card.boundingBox())!
    for (const amount of await amounts.all()) {
      const box = (await amount.boundingBox())!
      expect(box.x + box.width).toBeLessThanOrEqual(cardBox.x + cardBox.width)
    }
  })

  test('si la búsqueda de materiales falla, lo avisa debajo del campo', async ({ page }) => {
    await reachMaterial(page, 1, { plan: 'P-903', pieceName: 'Eje corto', desc: 'Eje corto' })
    const failed = page.getByText('No se pudieron buscar los materiales. Intentá de nuevo.')
    await page.getByLabel(/^Material/).fill('Acero')
    await expect(page.getByRole('button', { name: 'Acero 1045', exact: true })).toBeVisible()
    await expect(failed).toHaveCount(0)

    // La API rechaza una búsqueda de más de 120 caracteres (contrato §3.6).
    await page.getByLabel(/^Material/).fill('A'.repeat(121))
    await expect(failed).toBeVisible()
  })

  // ── Estado y permisos ───────────────────────────────────────────────────

  test('una cotización emitida no ofrece agregar, editar ni eliminar ítems (esc. 71)', async ({ page }) => {
    await page.goto(detail.quotationDraft(2)) // COT-120-1, Cotizado
    await expect(page.getByRole('heading', { name: 'COT-120-1' })).toBeVisible()
    await expect(page.getByText('Brida ciega 4" galvanizada').first()).toBeVisible()

    await expect(page.getByRole('button', { name: /Agregar ítem/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Editar ítem/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Eliminar ítem/ })).toHaveCount(0)
  })

  test.describe('sin el rol EC (mrios)', () => {
    test.use({ sessionUser: 'mrios' })

    test('no entra a la carga ni a la edición de un ítem: Acceso denegado (esc. 75)', async ({ page }) => {
      await page.goto(detail.newItem(1))
      await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
      await page.goto(detail.item(1, 1))
      await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
    })
  })
})

/** Vuelve al paso "Tipo, pieza y cantidad" desde "Material" con "Anterior". */
async function goBackToFirstStep(page: Page) {
  await page.getByRole('button', { name: 'Anterior', exact: true }).click()
  await expect(page.getByLabel('Descripción del ítem')).toBeVisible()
}
