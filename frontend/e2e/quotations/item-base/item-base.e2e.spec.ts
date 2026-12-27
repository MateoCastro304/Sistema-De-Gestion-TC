import type { Page } from '@playwright/test'
import { chooseOption, expect, row, test, toast } from '../../support/fixtures'
import { detail } from '../../support/routes'

/**
 * Registrar ítem a partir de una cotización anterior (Sprint 4, HU-17, CU-17), para el Encargado de Cotización.
 * La base se elige con "Usar como base" en el historial de la pieza (HU-16) y vuelve a la carga del ítem con los
 * datos precargados. Datos de `quotations.db.ts` y `parts.db.ts`:
 *   - Borrador destino: COT-120-2 de fpaz (OxyCAM, pesos), id 3.
 *   - Bases de P-710 (vencidas, solicitud 117):
 *     · COT-117-2, ítem 1, P-710 rev. A, 5 u.: material Acero 1045 (8 kg a $ 1.000), "Torneado y roscado" 0,4 h a
 *       $ 20.000 la hora (el catálogo propone 2.547), tercerizado "Cromado duro" $ 4.000, pintura "Epoxi gris"
 *       (2 l a $ 1.500, 0,05 h a $ 20.000) y repuesto "Chaveta 8 × 7" (2 por unidad a $ 500).
 *       Lote 15.000 y por unidad 10.000: con 10 unidades, 15.000 + 10 × 10.000 = 115.000.
 *     · COT-117-3: en dólares, con el dólar a $ 1.350.
 *     · COT-117-4: material "Latón" que ya no está en el catálogo y tercerizado "Anodizado" de Aluminios Pampa S.R.L.
 *       (proveedor dado de baja).
 *     · COT-117-5: conjunto de la variante "Con chavetero" de P-710 rev. B, 2 u., con "Soporte de eje" (P-711, 1 por
 *       conjunto) que lleva "Buje de soporte" (P-712, 2 por soporte).
 *
 * Los textos de los avisos salen del prototipo. Escenarios sin test: ver `.claude/plans/HU-17/tests-front.md`.
 */

const DRAFT = 3
const NEXT = 'Siguiente'

const dialog = (page: Page) => page.getByRole('dialog')
const next = (page: Page) => page.getByRole('button', { name: NEXT, exact: true })
const consult = (page: Page) => page.getByRole('button', { name: 'Consultar historial', exact: true })
const removeBase = (page: Page) => page.getByRole('button', { name: 'Quitar la base', exact: true })
const banner = (page: Page) => page.getByText('Ítem basado en una cotización anterior', { exact: true })

/** Las llamadas a la API con ese método y esa ruta que hace la pantalla desde que se llama. */
function apiCalls(page: Page, method: string, pathPattern: RegExp) {
  const calls: string[] = []
  page.on('request', (request) => {
    if (request.method() === method && pathPattern.test(new URL(request.url()).pathname)) calls.push(request.url())
  })
  return calls
}

async function advance(page: Page, times: number) {
  for (let i = 0; i < times; i++) await next(page).click()
}

/** Abre la carga de un ítem nuevo desde el borrador, como lo hace el usuario. */
async function openNewItem(page: Page) {
  await page.goto(detail.quotationDraft(DRAFT))
  await page.getByRole('button', { name: /Agregar ítem/ }).first().click()
  await expect(page).toHaveURL(detail.newItem(DRAFT))
  await expect(page.getByRole('heading', { name: /Nuevo ítem/ })).toBeVisible()
}

/** Ingresa el plano (y la revisión) y consulta el historial. */
async function openHistory(page: Page, plan: string, revision?: string) {
  await openNewItem(page)
  await page.getByLabel('N.º de plano').fill(plan)
  if (revision !== undefined) await page.getByLabel('Revisión').fill(revision)
  await consult(page).click()
  await expect(page.getByRole('heading', { name: `Historial de ${plan}` })).toBeVisible()
}

/** Abre el historial de P-710 y usa esa cotización como base: vuelve a la carga con el aviso de la base. */
async function useAsBase(page: Page, quotation: string, revision = 'A') {
  await openHistory(page, 'P-710', revision)
  await row(page, quotation).getByRole('button', { name: 'Usar como base', exact: true }).click()
  await expect(page).toHaveURL(detail.newItem(DRAFT))
  await expect(banner(page)).toBeVisible()
}

/** Elige la pieza existente de la lista que aparece al buscar el plano. */
async function choosePiece(page: Page, name: RegExp) {
  await page.getByRole('button', { name }).filter({ hasNotText: /Es una variante nueva/ }).first().click()
}

const PIECE_REV_A = /P-710 rev\. A.*Eje de bomba/
const PIECE_REV_B = /P-710 rev\. B.*Eje de bomba/
const PIECE_VARIANT = /variante: Con chavetero/

/** Descripción, cantidad y plazo del ítem (el primer paso). */
async function fillGeneral(page: Page, data: { desc: string; quantity: string; days?: string }) {
  await page.getByLabel('Descripción del ítem').fill(data.desc)
  await page.getByLabel(/^Cantidad/).fill(data.quantity)
  await page.getByLabel(/^Plazo de entrega/).fill(data.days ?? '10')
}

/** Desde el paso "Material", hasta el resumen de costos (cinco "Siguiente"). */
async function goToCosts(page: Page) {
  await advance(page, 5)
  await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toBeVisible()
}

/** "Confirmar ítem" de un alta y la respuesta "No" a la pregunta por tercerizaciones. */
async function confirmNewItem(page: Page) {
  await page.getByRole('button', { name: 'Confirmar ítem', exact: true }).click()
  await expect(dialog(page).getByText('Antes de confirmar el ítem')).toBeVisible()
  await dialog(page).getByRole('button', { name: 'No, confirmar ítem' }).click()
}

/** Base COT-117-2, pieza rev. A, con el primer paso completo y el paso "Material" abierto. */
async function baseWithGeneral(page: Page, quantity = '10') {
  await useAsBase(page, 'COT-117-2')
  await choosePiece(page, PIECE_REV_A)
  await fillGeneral(page, { desc: 'Eje de bomba desde la base', quantity })
  await next(page).click()
  await expect(page.getByLabel(/^Material/)).toBeVisible()
}

test.describe('[DTC-5][CU-17] Registrar ítem a partir de cotización anterior', { tag: '@sprint4' }, () => {
  test.use({ sessionUser: 'fpaz' })

  test('desde el historial, "Usar como base" vuelve a la carga con el aviso y precarga material, procesos, tercerizados, pintura y repuestos (esc. 1 y 13)', async ({ page }) => {
    await useAsBase(page, 'COT-117-2')

    await expect(toast(page, /Datos precargados de COT-117-2 \(ítem 1\)/)).toBeVisible()
    await expect(page.getByText(/Usando como base COT-117-2 · ítem 1/)).toBeVisible()
    await expect(
      page.getByText(/Se copiaron material, procesos propios, tercerizados, pintura y repuestos tal como se cotizaron/),
    ).toBeVisible()
    await expect(page.getByText(/La cantidad y el plazo no se copian\./)).toBeVisible()
    await expect(removeBase(page)).toBeVisible()
    // La marca y el aviso de los costos de lote aparecen recién desde "Material" (prototipo).
    await expect(page.getByText('Precargado de COT-117-2')).toHaveCount(0)
    await expect(page.getByText(/La base era para 5 unidades/)).toHaveCount(0)

    await choosePiece(page, PIECE_REV_A)
    await fillGeneral(page, { desc: 'Eje de bomba desde la base', quantity: '10' })
    await next(page).click()

    // Material
    await expect(page.getByText('Precargado de COT-117-2')).toBeVisible()
    await expect(page.getByText(/La base era para 5 unidades/)).toBeVisible()
    await expect(page.getByLabel(/^Material/)).toHaveValue(/Acero.*1045/)
    await expect(page.getByLabel('Presentación')).toHaveValue('Barra redonda')
    await expect(page.getByLabel(/^Cantidad/)).toHaveValue('8,00')
    await expect(page.getByLabel(/^Precio por/)).toHaveValue(/^1\.?000/)
    await next(page).click()

    // Procesos propios
    await expect(page.getByLabel('Descripción')).toHaveValue('Torneado y roscado')
    await expect(page.getByLabel(/^Horas por unidad/)).toHaveValue(/^0[,.]4/)
    await next(page).click()

    // Tercerizados
    await expect(page.getByLabel('Nombre')).toHaveValue('Cromado duro')
    await expect(page.getByLabel(/^Costo total/)).toHaveValue(/^4\.?000/)
    await next(page).click()

    // Pintura
    await expect(page.getByLabel('Tipo de pintura')).toHaveValue('Epoxi gris')
    await expect(page.getByLabel(/^Litros/)).toHaveValue('2,00')
    await next(page).click()

    // Repuestos
    await expect(page.getByLabel('Descripción')).toHaveValue('Chaveta 8 × 7')
    await expect(page.getByLabel(/^Cantidad por unidad/)).toHaveValue('2,00')
    await expect(page.getByLabel(/^Precio unitario/)).toHaveValue(/^500/)
  })

  test('el costo hora precargado es el cotizado, $ 20.000, y no el del catálogo (esc. 6)', async ({ page }) => {
    await baseWithGeneral(page)
    await next(page).click()

    await expect(page.getByLabel(/^Costo hora/)).toHaveValue(/^20\.?000/)
    await expect(page.getByLabel(/^Costo hora/)).not.toHaveValue(/2\.?547/)
  })

  test('con cantidad 10, el costo total es 15.000 + 10 × 10.000 = $ 115.000, y avisa que se revisen importes y costos de lote (esc. 8, 22 y 7)', async ({ page }) => {
    await baseWithGeneral(page)
    await goToCosts(page)

    await expect(page.getByText('$ 15.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 10.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 115.000,00').first()).toBeVisible()
    await expect(page.getByText('Precargado de COT-117-2').first()).toBeVisible()
    await expect(
      page.getByText('La base era para 5 unidades: revisá los costos de lote (material, tercerizados e insumo de pintura).'),
    ).toBeVisible()
  })

  test('base de otra revisión: el ítem confirmado queda con la pieza que se cotiza (rev. B) y el costo hora cotizado (esc. 2 y 7)', async ({ page }) => {
    await useAsBase(page, 'COT-117-2', 'B')
    await choosePiece(page, PIECE_REV_B)
    await fillGeneral(page, { desc: 'Eje de bomba rev. B desde la base', quantity: '10' })
    await next(page).click()
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado.')).toBeVisible()
    await expect(page).toHaveURL(detail.quotationDraft(DRAFT))
    // El total 115.000 solo da con el costo hora de la base (20.000) y no con el del catálogo.
    await expect(row(page, 'Eje de bomba rev. B desde la base')).toContainText('P-710 rev. B')
    await expect(row(page, 'Eje de bomba rev. B desde la base')).toContainText('$ 115.000,00')
  })

  test('base de otra variante del mismo plano: el ítem queda con la variante que se cotiza (esc. 3)', async ({ page }) => {
    await useAsBase(page, 'COT-117-2', 'B')
    await choosePiece(page, PIECE_VARIANT)
    await fillGeneral(page, { desc: 'Eje con chavetero desde la base', quantity: '10' })
    await next(page).click()
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado.')).toBeVisible()
    await expect(row(page, 'Eje con chavetero desde la base')).toContainText('P-710 rev. B')
    await expect(row(page, 'Eje con chavetero desde la base')).toContainText('variante: Con chavetero')
  })

  test('un conjunto precarga sus componentes en todos los niveles y recalcula la cantidad efectiva con la del ítem nuevo (esc. 4 y 5)', async ({ page }) => {
    await useAsBase(page, 'COT-117-5', 'B')
    await choosePiece(page, PIECE_VARIANT)
    // La base es de 2 unidades; el ítem nuevo, de 3.
    await fillGeneral(page, { desc: 'Conjunto de bomba desde la base', quantity: '3', days: '20' })
    await next(page).click()

    await expect(page.getByRole('columnheader', { name: 'Por conjunto' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Cantidad efectiva' })).toBeVisible()

    const support = row(page, 'Soporte de eje')
    await expect(support).toContainText('P-711')
    await expect(support).toContainText('3 u.')

    const bushing = row(page, 'Buje de soporte')
    await expect(bushing).toContainText('P-712')
    await expect(bushing).toContainText('2')
    await expect(bushing).toContainText('6 u.')
  })

  test('cantidad y plazo quedan vacíos y son obligatorios para avanzar (esc. 9)', async ({ page }) => {
    await useAsBase(page, 'COT-117-2')
    await choosePiece(page, PIECE_REV_A)

    await expect(page.getByLabel(/^Cantidad/)).toHaveValue('')
    await expect(page.getByLabel(/^Plazo de entrega/)).toHaveValue('')

    await next(page).click()
    await expect(page.getByText('Ingresá la cantidad').first()).toBeVisible()
    await expect(page.getByText('Ingresá el plazo de entrega').first()).toBeVisible()
    await expect(page.getByLabel(/^Material/)).toHaveCount(0)
  })

  test('lo modificado queda en el ítem nuevo y la cotización base sigue igual (esc. 10)', async ({ page }) => {
    await baseWithGeneral(page)
    // Material y procesos propios se dejan; se quitan el tercerizado y la pintura.
    await advance(page, 2)
    await page.getByRole('button', { name: 'Quitar Proceso tercerizado 1', exact: true }).click()
    await next(page).click()
    await page.getByRole('button', { name: 'Quitar pintura' }).click()
    await advance(page, 2)
    await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toBeVisible()
    // Lote: 8 × 1.000 = 8.000. Por unidad: 0,4 h × 20.000 + 2 × 500 = 9.000. Con 10 u.: 8.000 + 10 × 9.000 = 98.000.
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado.')).toBeVisible()
    await expect(row(page, 'Eje de bomba desde la base')).toContainText('$ 98.000,00')

    // La base no cambió: se abre desde el historial, sin recargar.
    await page.getByRole('button', { name: /Agregar ítem/ }).first().click()
    await page.getByLabel('N.º de plano').fill('P-710')
    await consult(page).click()
    await row(page, 'COT-117-2').getByRole('button', { name: 'Ver', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'COT-117-2' })).toBeVisible()
    await expect(page.getByText('$ 65.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 98.000,00')).toHaveCount(0)
  })

  test('"Quitar la base" deja el ítem como pieza individual sin datos precargados (esc. 14)', async ({ page }) => {
    await useAsBase(page, 'COT-117-2')
    await removeBase(page).click()

    await expect(toast(page, 'Se quitó la base: el ítem sigue sin datos precargados.')).toBeVisible()
    await expect(banner(page)).toHaveCount(0)
    await expect(removeBase(page)).toHaveCount(0)

    await choosePiece(page, PIECE_REV_A)
    await fillGeneral(page, { desc: 'Eje sin base', quantity: '2' })
    await next(page).click()
    await expect(page.getByLabel(/^Material/)).toHaveValue('')
    await advance(page, 1)
    await expect(page.getByRole('button', { name: 'Quitar Proceso propio 1', exact: true })).toHaveCount(0)
  })

  test('cancelar un ítem precargado pregunta y no registra nada (esc. 15)', async ({ page }) => {
    const posts = apiCalls(page, 'POST', /\/api\/quotations\/\d+\/items$/)
    await useAsBase(page, 'COT-117-2')
    await page.getByRole('button', { name: 'Cancelar', exact: true }).click()

    const modal = dialog(page)
    await expect(modal.getByText('Cancelar el ítem')).toBeVisible()
    await modal.getByRole('button', { name: 'Descartar' }).click()

    await expect(page).toHaveURL(detail.quotationDraft(DRAFT))
    expect(posts).toHaveLength(0)
    await expect(toast(page, /Ítem registrado/)).toHaveCount(0)
  })

  test('material y proveedor de tercerizado dados de baja: los señala, marca el proveedor al avanzar y no deja confirmar hasta elegir otros (esc. 16 y 17)', async ({ page }) => {
    const posts = apiCalls(page, 'POST', /\/api\/quotations\/\d+\/items$/)
    await useAsBase(page, 'COT-117-4')

    const warning = 'La base usa datos que ya no están en el catálogo: elegí otros antes de confirmar el ítem.'
    await expect(page.getByText(warning)).toBeVisible()
    await expect(page.getByText('El material ya no está en el catálogo.')).toBeVisible()
    await expect(page.getByText(/Anodizado.*Aluminios Pampa S\.R\.L\..*dado de baja/)).toBeVisible()

    await choosePiece(page, PIECE_REV_A)
    await fillGeneral(page, { desc: 'Eje de latón desde la base', quantity: '3' })
    await next(page).click()

    // El proveedor dado de baja del tercerizado se marca en su campo y no deja avanzar (prototipo, `validarPaso`).
    await advance(page, 2)
    await next(page).click()
    await expect(page.getByText('El proveedor Aluminios Pampa S.R.L. fue dado de baja: elegí otro')).toBeVisible()
    await expect(page.getByLabel('Nombre')).toHaveValue('Anodizado')
    await chooseOption(page.getByRole('combobox', { name: /Proveedor/ }).first(), 'Cromados San Vicente')
    await expect(page.getByText('El proveedor Aluminios Pampa S.R.L. fue dado de baja: elegí otro')).toHaveCount(0)
    await advance(page, 3)
    await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toBeVisible()

    // Con el material que ya no está en el catálogo, "Confirmar ítem" no registra y repite el aviso.
    await page.getByRole('button', { name: 'Confirmar ítem', exact: true }).click()
    await expect(page.getByText(warning).first()).toBeVisible()
    await expect(toast(page, /Ítem registrado/)).toHaveCount(0)
    await expect(page).toHaveURL(detail.newItem(DRAFT))
    expect(posts).toHaveLength(0)

    // Elige otro material: ahora sí se registra.
    await goBackTo(page, 'Material')
    await page.getByLabel(/^Material/).fill('Acero 1045')
    await page.getByLabel('Presentación').fill('Barra redonda Ø 2"')
    await chooseOption(page.getByRole('combobox', { name: /Unidad de medida/ }), 'Kilogramo (kg)')
    await chooseOption(page.getByRole('combobox', { name: /Proveedor/ }), 'Hierros Ferreyra')
    await goToCosts(page)
    await confirmNewItem(page)

    await expect(toast(page, 'Ítem registrado.')).toBeVisible()
    expect(posts).toHaveLength(1)
  })

  test('base en dólares en una cotización en pesos: indica la moneda y el dólar de la base, y avisa que los importes no están convertidos (esc. 20 y 21)', async ({ page }) => {
    await useAsBase(page, 'COT-117-3')

    const alert = page.getByRole('alert').filter({ hasText: /La base está en dólares/ })
    await expect(alert).toBeVisible()
    await expect(alert).toContainText(/dólar de la base: \$ 1\.350/)
    await expect(alert).toContainText('esta cotización en pesos')
    await expect(alert).toContainText('Los importes no están convertidos')
  })
})

/** Vuelve con "Anterior" hasta el paso con ese título (o rótulo de campo) visible. */
async function goBackTo(page: Page, label: 'Material') {
  const back = page.getByRole('button', { name: 'Anterior', exact: true })
  for (let i = 0; i < 6; i++) {
    if (await page.getByLabel(new RegExp(`^${label}`)).first().isVisible()) return
    await back.click()
  }
  await expect(page.getByLabel(new RegExp(`^${label}`)).first()).toBeVisible()
}
