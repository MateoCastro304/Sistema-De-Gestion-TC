import type { Page } from '@playwright/test'
import { chooseOption, expect, row, test, toast } from '../../support/fixtures'
import { detail } from '../../support/routes'

/**
 * Registrar componentes de conjunto (Sprint 4, HU-14.2), para el Encargado de Cotización. Datos de
 * `quotations.db.ts`, `parts.db.ts` y `requests.db.ts`:
 *   - 15 = COT-107-1 Borrador de fpaz (Agro Pampa, pesos), con dos conjuntos:
 *       · "Reductor de velocidad" (RED-100 rev. A, 3 u., plazo 20): proceso propio Armado 1 h × 2.000; componentes
 *         "Eje" (P-210, 2 por conjunto: 6 u., costo total $ 18.000,00) y "Carcasa" (P-211, 1 por conjunto: 3 u., $ 15.000,00).
 *         Costo total $ 39.000,00 (precio unitario $ 13.000,00). Archivo vinculado: "RED-100 rev A Reductor.pdf".
 *       · "Transmisión de tolva" (TRA-300, 2 u.): proceso propio Armado 1 h × 2.000; componentes "Caja de engranajes"
 *         (conjunto, 1 por conjunto: 2 u., $ 10.000,00) con su subcomponente "Tapa de la caja" (4 por conjunto: 8 u.,
 *         $ 8.000,00), y "Piñón" (2 por conjunto: 4 u., $ 14.000,00). Suma de los componentes $ 24.000,00; costo total $ 28.000,00.
 *     Archivos de la solicitud: "RED-100 rev A Reductor.pdf" y "P-210 Eje.pdf".
 *
 * Escenarios que no se prueban acá (ver `.claude/plans/HU-14.2/tests-front.md`): los de la API y los que la
 * pantalla arma sin que el usuario los vea.
 */

const DRAFT = 15
const NEXT = 'Siguiente'
const ADD_COMPONENT = '+ Agregar componente'
const NO_COMPONENTS_ASSEMBLY = 'Un conjunto tiene que tener al menos un componente: agregalo para continuar'
const NO_COMPONENTS_REPAIR = 'Un trabajo de reparación tiene que tener al menos un componente: agregalo para continuar'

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

/** Abre "Editar" del ítem del borrador cuya descripción contiene ese texto. */
async function openEdit(page: Page, desc: string | RegExp) {
  await page.goto(detail.quotationDraft(DRAFT))
  await row(page, desc).getByRole('button', { name: /^Editar ítem/ }).click()
  await expect(page.getByRole('heading', { name: /Editar ítem/ })).toBeVisible()
}

/** Elige el tipo de ítem ("Pieza individual", "Conjunto" o "Reparación"). */
async function chooseType(page: Page, type: 'Conjunto' | 'Reparación') {
  await page.getByText(type, { exact: true }).first().click()
}

/** Pieza nueva con plano + descripción, cantidad y plazo del ítem, en el primer paso. */
async function fillItemGeneral(page: Page, data: { plan: string; pieceName: string; quantity: string }) {
  await page.getByLabel('N.º de plano').fill(data.plan)
  await page.getByLabel('Nombre de la pieza').fill(data.pieceName)
  await page.getByLabel('Descripción del ítem').fill(data.pieceName)
  await page.getByLabel(/^Cantidad/).fill(data.quantity)
  await page.getByLabel(/^Plazo de entrega/).fill('20')
}

/** Un conjunto (o reparación) nuevo con el primer paso completo, hasta dejar abierto el paso "Componentes". */
async function reachComponents(
  page: Page,
  data: { type: 'Conjunto' | 'Reparación'; plan: string; name: string; quantity: string },
) {
  await openNewItem(page)
  await chooseType(page, data.type)
  await fillItemGeneral(page, { plan: data.plan, pieceName: data.name, quantity: data.quantity })
  await next(page).click()
  await expect(page.getByRole('button', { name: ADD_COMPONENT })).toBeVisible()
}

type MaterialData = { name: string; presentation: string; unit: 'Kilogramo (kg)'; supplier: string; quantity: string; price: string }

const STEEL: MaterialData = {
  name: 'Acero 1045',
  presentation: 'Barra redonda Ø 2"',
  unit: 'Kilogramo (kg)',
  supplier: 'Hierros Ferreyra',
  quantity: '12',
  price: '1000',
}

async function fillMaterial(page: Page, material: MaterialData = STEEL) {
  await page.getByLabel(/^Material/).fill(material.name)
  await page.getByLabel('Presentación').fill(material.presentation)
  await chooseOption(page.getByRole('combobox', { name: /Unidad de medida/ }), material.unit)
  await chooseOption(page.getByRole('combobox', { name: /Proveedor/ }), material.supplier)
  await page.getByLabel(/^Cantidad/).fill(material.quantity)
  await page.getByLabel(/^Precio por/).fill(material.price)
}

async function addOwnProcess(page: Page, process: { type: string; desc: string; hours: string; rate: string }) {
  await page.getByRole('button', { name: '+ Agregar proceso propio' }).click()
  await chooseOption(page.getByRole('combobox', { name: /Tipo de proceso/ }).first(), process.type)
  await page.getByLabel('Descripción').first().fill(process.desc)
  await page.getByLabel(/^Horas por unidad/).first().fill(process.hours)
  await page.getByLabel(/^Costo hora/).first().fill(process.rate)
}

type ComponentData = { plan: string; name: string; perAssembly: string }

/** Abre "+ Agregar componente" y completa el primer paso del componente (pieza nueva). */
async function startComponent(page: Page, data: ComponentData) {
  await page.getByRole('button', { name: ADD_COMPONENT }).click()
  await expect(page.getByText(/Agregando un componente a/)).toBeVisible()
  await page.getByLabel('N.º de plano').fill(data.plan)
  await page.getByLabel('Nombre de la pieza').fill(data.name)
  await page.getByLabel('Descripción del componente').fill(data.name)
  await page.getByLabel('Cantidad por conjunto').fill(data.perAssembly)
}

/**
 * Termina un componente pieza individual: material (12 × 1.000) y torneado 0,5 h × 2.000, y "Agregar al conjunto".
 * Con 2 por conjunto en un conjunto de 3 (6 u.): lote 12.000 + 6 × 1.000 = 18.000.
 */
async function finishPartComponent(page: Page) {
  await next(page).click()
  await fillMaterial(page)
  await next(page).click()
  await addOwnProcess(page, { type: 'Mecanizado Torno CNC', desc: 'Torneado', hours: '0,5', rate: '2000' })
  await advance(page, 4)
  await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toBeVisible()
  await page.getByRole('button', { name: 'Agregar al conjunto', exact: true }).click()
}

/** Agrega un componente pieza individual completo. */
async function addPartComponent(page: Page, data: ComponentData) {
  await startComponent(page, data)
  await finishPartComponent(page)
}

/** "Confirmar ítem" de un alta y la respuesta "No" a la pregunta por tercerizaciones. */
async function confirmNewItem(page: Page) {
  await page.getByRole('button', { name: 'Confirmar ítem', exact: true }).click()
  await expect(dialog(page).getByText('Antes de confirmar el ítem')).toBeVisible()
  await dialog(page).getByRole('button', { name: 'No, confirmar ítem' }).click()
}

/** Desde el paso "Componentes" de un conjunto o una reparación, hasta el resumen de costos. */
async function goToCostsFromComponents(page: Page) {
  await advance(page, 6)
  await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toBeVisible()
}

test.describe('[DTC-230][CU-14.2] Componentes de conjunto', { tag: '@sprint4' }, () => {
  test.use({ sessionUser: 'fpaz' })

  // ── Alta del conjunto con sus componentes ───────────────────────────────

  test('agrega un componente de 2 por conjunto a un conjunto de 3: la lista muestra cantidad efectiva 6 y al confirmar el conjunto queda registrado con su componente (esc. 1)', async ({ page }) => {
    await reachComponents(page, { type: 'Conjunto', plan: 'RED-200', name: 'Reductor chico', quantity: '3' })
    await addPartComponent(page, { plan: 'EJE-200', name: 'Eje de salida', perAssembly: '2' })

    await expect(page.getByText(/Agregando un componente a/)).toHaveCount(0)
    await expect(row(page, 'Eje de salida')).toContainText('6 u.')
    await expect(row(page, 'Eje de salida')).toContainText('$ 18.000,00')

    await goToCostsFromComponents(page)
    await confirmNewItem(page)

    await expect(toast(page, /Ítem registrado/)).toBeVisible()
    await expect(page).toHaveURL(detail.quotationDraft(DRAFT))
    await expect(page.getByText('3 ítems')).toBeVisible()
    await expect(row(page, 'Reductor chico')).toContainText('Conjunto · 1 componente')
  })

  test('el componente pide "Cantidad por conjunto" con la ayuda de la cantidad efectiva, y no pide cantidad ni plazo (esc. 2)', async ({ page }) => {
    await openEdit(page, 'Reductor de velocidad')
    await next(page).click()
    await page.getByRole('button', { name: ADD_COMPONENT }).click()

    await expect(page.getByLabel('Cantidad por conjunto')).toBeVisible()
    await expect(page.getByLabel(/^Cantidad(?! por conjunto)/)).toHaveCount(0)
    await expect(page.getByLabel(/^Plazo de entrega/)).toHaveCount(0)

    await page.getByLabel('Cantidad por conjunto').fill('2')
    await expect(page.getByText('Cantidad efectiva: 2 × 3 = 6 unidades. No lleva plazo: es el del conjunto.')).toBeVisible()
  })

  test('un componente nuevo arranca con los archivos del conjunto vinculados y se pueden cambiar (esc. 5)', async ({ page }) => {
    await openEdit(page, 'Reductor de velocidad')
    await next(page).click()
    await page.getByRole('button', { name: ADD_COMPONENT }).click()

    await expect(page.getByText(/1 archivo vinculado/)).toBeVisible()
    await page.getByText('P-210 Eje.pdf').first().click()
    await expect(page.getByText(/2 archivos vinculados/)).toBeVisible()
  })

  test('cantidad por conjunto vacía, 0, negativa o decimal: el mensaje del campo y no avanza (esc. 6, 7, 8 y 9)', async ({ page }) => {
    await openEdit(page, 'Reductor de velocidad')
    await next(page).click()
    await startComponent(page, { plan: 'EJE-300', name: 'Eje de prueba', perAssembly: '' })

    await next(page).click()
    await expect(page.getByText('Ingresá la cantidad por conjunto')).toBeVisible()
    await expect(page.getByLabel(/^Material/)).toHaveCount(0)

    for (const value of ['0', '-1', '1,5']) {
      await page.getByLabel('Cantidad por conjunto').fill(value)
      await next(page).click()
      await expect(page.getByText('La cantidad por conjunto tiene que ser un número entero mayor a 0')).toBeVisible()
      await expect(page.getByLabel(/^Material/)).toHaveCount(0)
    }
  })

  test('cantidad por conjunto 1.000.001: el rechazo del API se muestra y el conjunto no se registra (esc. 11)', async ({ page }) => {
    await reachComponents(page, { type: 'Conjunto', plan: 'RED-210', name: 'Reductor enorme', quantity: '3' })
    await addPartComponent(page, { plan: 'EJE-210', name: 'Eje enorme', perAssembly: '1000001' })
    await goToCostsFromComponents(page)
    await confirmNewItem(page)

    await expect(page.getByText(/La cantidad por conjunto puede ser de hasta 1\.000\.000/).first()).toBeVisible()
    await expect(toast(page, /Ítem registrado/)).toHaveCount(0)
    await expect(page).toHaveURL(detail.newItem(DRAFT))
  })

  // ── Lista de componentes y costos ───────────────────────────────────────

  test('la lista de componentes muestra pieza, por conjunto, cantidad efectiva y costo total de cada uno, también los subcomponentes, y la suma (esc. 12)', async ({ page }) => {
    await openEdit(page, 'Transmisión de tolva')
    await next(page).click()

    await expect(page.getByRole('columnheader', { name: 'Por conjunto' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Cantidad efectiva' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Costo total' })).toBeVisible()

    const box = row(page, 'Caja de engranajes · conjunto')
    await expect(box).toContainText('CAJ-310')
    await expect(box).toContainText('1')
    await expect(box).toContainText('2 u.')
    await expect(box).toContainText('$ 10.000,00')

    const lid = row(page, 'Tapa de la caja')
    await expect(lid).toContainText('TAP-311')
    await expect(lid).toContainText('4')
    await expect(lid).toContainText('8 u.')
    await expect(lid).toContainText('$ 8.000,00')

    const pinion = row(page, 'Piñón')
    await expect(pinion).toContainText('PIN-312')
    await expect(pinion).toContainText('4 u.')
    await expect(pinion).toContainText('$ 14.000,00')

    await expect(row(page, 'Suma de los componentes')).toContainText('$ 24.000,00')
  })

  test('el reductor: Eje $ 18.000,00, Carcasa $ 15.000,00, costo total $ 39.000,00 y precio unitario $ 13.000,00 en el resumen y en el borrador (esc. 13)', async ({ page }) => {
    await openEdit(page, 'Reductor de velocidad')
    await next(page).click()

    await expect(row(page, 'Eje')).toContainText('$ 18.000,00')
    await expect(row(page, 'Carcasa')).toContainText('$ 15.000,00')
    await expect(row(page, 'Suma de los componentes')).toContainText('$ 33.000,00')

    await goToCostsFromComponents(page)
    await expect(page.getByText('$ 39.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 13.000,00').first()).toBeVisible()

    await page.goto(detail.quotationDraft(DRAFT))
    await expect(row(page, 'Reductor de velocidad')).toContainText('$ 39.000,00')
    await expect(row(page, 'Reductor de velocidad')).toContainText('$ 13.000,00')
  })

  test('un componente que es un conjunto con su subcomponente (Caja 1 por conjunto y Tapa 4 por conjunto): cantidades efectivas 3 y 12, con la ruta y el nivel en el recuadro (esc. 14)', async ({ page }) => {
    await reachComponents(page, { type: 'Conjunto', plan: 'MEC-100', name: 'Mecanismo', quantity: '3' })

    await startComponent(page, { plan: 'CAJ-100', name: 'Caja', perAssembly: '1' })
    await chooseType(page, 'Conjunto')
    await expect(page.getByText('Cantidad efectiva: 1 × 3 = 3 unidades. No lleva plazo: es el del conjunto.')).toBeVisible()
    await next(page).click()
    await expect(page.getByRole('button', { name: ADD_COMPONENT })).toBeVisible()

    await page.getByRole('button', { name: ADD_COMPONENT }).click()
    await expect(page.getByText(/Agregando un componente a «Caja»/)).toBeVisible()
    await expect(page.getByText(/Nuevo componente · nivel 2/)).toBeVisible()
    await expect(page.getByText(/Mecanismo\s+›\s+Caja\s+›\s+nuevo componente/)).toBeVisible()
    await page.getByLabel('N.º de plano').fill('TAP-100')
    await page.getByLabel('Nombre de la pieza').fill('Tapa')
    await page.getByLabel('Descripción del componente').fill('Tapa')
    await page.getByLabel('Cantidad por conjunto').fill('4')
    await expect(page.getByText('Cantidad efectiva: 4 × 3 = 12 unidades. No lleva plazo: es el del conjunto.')).toBeVisible()
    await finishPartComponent(page)

    await expect(row(page, 'Tapa')).toContainText('12 u.')
    await goToCostsFromComponents(page)
    await page.getByRole('button', { name: 'Agregar al conjunto', exact: true }).click()

    await expect(row(page, 'Caja · conjunto')).toContainText('3 u.')
    await expect(row(page, 'Tapa')).toContainText('12 u.')
  })

  // ── Editar ──────────────────────────────────────────────────────────────

  test('editar el reductor de 3 a 5: efectivas 10 y 5, costo $ 51.000,00 y el aviso de revisar los costos de lote (esc. 16)', async ({ page }) => {
    await openEdit(page, 'Reductor de velocidad')
    await page.getByLabel(/^Cantidad/).fill('5')
    await next(page).click()

    await expect(
      page.getByText(
        'Cambiaste la cantidad de 3 a 5: se recalcularon las cantidades efectivas y los costos por unidad de los componentes, pero no los de lote. Revisá el material, los tercerizados y el insumo de pintura de cada componente.',
      ),
    ).toBeVisible()
    await expect(row(page, 'Eje')).toContainText('10 u.')
    await expect(row(page, 'Eje')).toContainText('$ 22.000,00')
    await expect(row(page, 'Carcasa')).toContainText('5 u.')
    await expect(row(page, 'Carcasa')).toContainText('$ 19.000,00')

    await goToCostsFromComponents(page)
    await expect(page.getByText('$ 51.000,00').first()).toBeVisible()
  })

  test('editar la cantidad por conjunto de un componente con subcomponentes: se recalculan las efectivas y avisa "revisá los costos de lote" (esc. 17)', async ({ page }) => {
    await openEdit(page, 'Transmisión de tolva')
    await next(page).click()
    await row(page, 'Caja de engranajes · conjunto').getByRole('button', { name: 'Editar Caja de engranajes' }).click()

    await expect(page.getByText(/Editando componente/)).toBeVisible()
    await expect(page.getByText(/Componente de «Transmisión de tolva»/)).toBeVisible()
    await page.getByLabel('Cantidad por conjunto').fill('3')
    await expect(page.getByText('Cantidad efectiva: 3 × 2 = 6 unidades. No lleva plazo: es el del conjunto.')).toBeVisible()
    await advance(page, 7)
    await page.getByRole('button', { name: 'Guardar componente', exact: true }).click()

    await expect(
      toast(page, 'Componente actualizado. Se recalculó su cantidad efectiva y la de sus subcomponentes: revisá los costos de lote.'),
    ).toBeVisible()
    await expect(row(page, 'Caja de engranajes · conjunto')).toContainText('6 u.')
    await expect(row(page, 'Tapa de la caja')).toContainText('24 u.')
  })

  // ── Eliminar ────────────────────────────────────────────────────────────

  test('eliminar un componente con subcomponentes: la confirmación los cuenta, se quitan y se recalcula la suma (esc. 19)', async ({ page }) => {
    await openEdit(page, 'Transmisión de tolva')
    await next(page).click()
    await row(page, 'Caja de engranajes · conjunto').getByRole('button', { name: 'Eliminar Caja de engranajes' }).click()

    const modal = dialog(page)
    await expect(modal.getByText(/Caja de engranajes/)).toBeVisible()
    await expect(modal.getByText(/También se elimina su subcomponente y se recalculan los totales\./)).toBeVisible()
    await expect(modal.getByText(/se recalculan los totales/)).toBeVisible()
    await modal.getByRole('button', { name: 'Eliminar componente', exact: true }).click()

    await expect(toast(page, 'Componente «Caja de engranajes» eliminado.')).toBeVisible()
    await expect(row(page, 'Caja de engranajes · conjunto')).toHaveCount(0)
    await expect(row(page, 'Tapa de la caja')).toHaveCount(0)
    await expect(row(page, 'Suma de los componentes')).toContainText('$ 14.000,00')

    await advance(page, 6)
    await page.getByRole('button', { name: 'Confirmar ítem', exact: true }).click()
    await expect(page).toHaveURL(detail.quotationDraft(DRAFT))
    await expect(row(page, 'Transmisión de tolva')).toContainText('Conjunto · 1 componente')
    await expect(row(page, 'Transmisión de tolva')).toContainText('$ 18.000,00')
  })

  test('"Eliminar componente" sin confirmar conserva todo (esc. 21)', async ({ page }) => {
    await openEdit(page, 'Transmisión de tolva')
    await next(page).click()
    await row(page, 'Caja de engranajes · conjunto').getByRole('button', { name: 'Eliminar Caja de engranajes' }).click()
    await dialog(page).getByRole('button', { name: 'Cancelar', exact: true }).click()

    await expect(dialog(page)).toHaveCount(0)
    await expect(row(page, 'Caja de engranajes · conjunto')).toBeVisible()
    await expect(row(page, 'Tapa de la caja')).toBeVisible()
    await expect(row(page, 'Suma de los componentes')).toContainText('$ 24.000,00')
  })

  test('eliminar un conjunto desde el borrador: se va con sus componentes y se recalculan los totales (esc. 64)', async ({ page }) => {
    await page.goto(detail.quotationDraft(DRAFT))
    await row(page, 'Transmisión de tolva').getByRole('button', { name: /^Eliminar ítem/ }).click()
    await dialog(page).getByRole('button', { name: 'Eliminar ítem', exact: true }).click()

    await expect(toast(page, 'Ítem y pieza eliminados.')).toBeVisible()
    await expect(page.getByText(/^1 ítem · subtotal acumulado/)).toBeVisible()
    await expect(row(page, 'Transmisión de tolva')).toHaveCount(0)
    await expect(row(page, 'Reductor de velocidad')).toContainText('$ 39.000,00')
  })

  // ── Cancelar ────────────────────────────────────────────────────────────

  test('"Cancelar componente" vuelve a la lista sin agregarlo, y cancelar el conjunto no registra ni el conjunto ni sus componentes (esc. 22)', async ({ page }) => {
    const posts = apiCalls(page, 'POST', /\/api\/quotations\/\d+\/items$/)
    await reachComponents(page, { type: 'Conjunto', plan: 'RED-220', name: 'Reductor cancelado', quantity: '3' })
    await addPartComponent(page, { plan: 'EJE-220', name: 'Eje que queda', perAssembly: '2' })

    await startComponent(page, { plan: 'EJE-221', name: 'Eje descartado', perAssembly: '1' })
    await page.getByRole('button', { name: 'Cancelar componente', exact: true }).click()
    await expect(dialog(page).getByText('Cancelar el componente')).toBeVisible()
    await expect(
      dialog(page).getByText('Se descarta el componente: no se registra y volvés a la lista de componentes.'),
    ).toBeVisible()
    await dialog(page).getByRole('button', { name: 'Descartar' }).click()

    await expect(page.getByRole('button', { name: ADD_COMPONENT })).toBeVisible()
    await expect(row(page, 'Eje descartado')).toHaveCount(0)
    await expect(row(page, 'Eje que queda')).toBeVisible()

    await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
    await expect(
      dialog(page).getByText('Se descarta el ítem: no se registran ni el ítem ni la pieza nueva, ni sus componentes.'),
    ).toBeVisible()
    await dialog(page).getByRole('button', { name: 'Descartar' }).click()

    await expect(page).toHaveURL(detail.quotationDraft(DRAFT))
    await expect(page.getByText('2 ítems')).toBeVisible()
    await expect(row(page, 'Reductor cancelado')).toHaveCount(0)
    expect(posts).toHaveLength(0)
  })

  // ── Conjunto o reparación sin componentes ───────────────────────────────

  test('conjunto sin componentes: pide al menos un componente y no avanza ni confirma (esc. 24)', async ({ page }) => {
    await reachComponents(page, { type: 'Conjunto', plan: 'RED-230', name: 'Reductor vacío', quantity: '3' })
    await next(page).click()

    await expect(page.getByText(NO_COMPONENTS_ASSEMBLY).first()).toBeVisible()
    await expect(page.getByLabel(/^Material/)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Confirmar ítem', exact: true })).toHaveCount(0)
  })

  test('reparación sin componentes: el mensaje de la reparación (esc. 25)', async ({ page }) => {
    await reachComponents(page, { type: 'Reparación', plan: 'REP-100', name: 'Reparación vacía', quantity: '1' })
    await next(page).click()

    await expect(page.getByText(NO_COMPONENTS_REPAIR).first()).toBeVisible()
    await expect(page.getByLabel(/^Material/)).toHaveCount(0)
  })

  test('un componente de tipo conjunto sin subcomponentes no se puede agregar al conjunto (esc. 26)', async ({ page }) => {
    await reachComponents(page, { type: 'Conjunto', plan: 'RED-240', name: 'Reductor con caja vacía', quantity: '3' })
    await startComponent(page, { plan: 'CAJ-240', name: 'Caja vacía', perAssembly: '1' })
    await chooseType(page, 'Conjunto')
    await next(page).click()
    await next(page).click()

    await expect(page.getByText(NO_COMPONENTS_ASSEMBLY).first()).toBeVisible()
    await expect(page.getByText(/Agregando un componente a/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Agregar al conjunto', exact: true })).toHaveCount(0)
    await expect(row(page, 'Caja vacía')).toHaveCount(0)
  })

  // ── Reparación, partidas del conjunto y costo ───────────────────────────

  test('una reparación con componentes se confirma sin material propio (esc. 30)', async ({ page }) => {
    await reachComponents(page, { type: 'Reparación', plan: 'REP-200', name: 'Reparación de reductor', quantity: '3' })
    await addPartComponent(page, { plan: 'EJE-250', name: 'Eje nuevo', perAssembly: '2' })
    await goToCostsFromComponents(page)
    await confirmNewItem(page)

    await expect(toast(page, /Ítem registrado/)).toBeVisible()
    await expect(row(page, 'Reparación de reductor')).toContainText('Reparación · 1 componente')
  })

  test('después de "Componentes", el conjunto carga material, procesos propios, tercerizados, pintura y repuestos propios, y el resumen los suma a los componentes (esc. 31)', async ({ page }) => {
    await reachComponents(page, { type: 'Conjunto', plan: 'RED-260', name: 'Reductor completo', quantity: '3' })
    await addPartComponent(page, { plan: 'EJE-260', name: 'Eje del reductor', perAssembly: '2' })
    await next(page).click()

    // Material: 1 × 1.000 (lote 1.000)
    await fillMaterial(page, { ...STEEL, quantity: '1', price: '1000' })
    await next(page).click()
    // Proceso propio: 0,5 h × 2.000 = 1.000 por unidad
    await addOwnProcess(page, { type: 'Mecanizado Torno CNC', desc: 'Armado', hours: '0,5', rate: '2000' })
    await next(page).click()
    // Tercerizado: 5.000 (lote)
    await page.getByRole('button', { name: '+ Agregar tercerizado' }).click()
    await page.getByLabel('Nombre').first().fill('Galvanizado')
    await page.getByLabel('Descripción').first().fill('Galvanizado en caliente')
    await chooseOption(page.getByRole('combobox', { name: /Proveedor/ }).first(), 'Cromados San Vicente')
    await page.getByLabel(/^Costo total/).first().fill('5000')
    await next(page).click()
    // Pintura: insumo 2 × 8.000 (lote) y pintado 0,5 h × 1.000 por unidad
    await page.getByRole('button', { name: '+ Agregar pintura' }).click()
    await page.getByLabel('Tipo de pintura').fill('Epoxi gris RAL 7035')
    await chooseOption(page.getByRole('combobox', { name: /Proveedor/ }), 'Metalúrgica Rivadavia')
    await page.getByLabel(/^Litros/).fill('2')
    await page.getByLabel(/^Precio por litro/).fill('8000')
    await page.getByLabel(/^Horas por unidad/).fill('0,5')
    await page.getByLabel(/^Precio hora/).fill('1000')
    await next(page).click()
    // Repuesto: 2 × 1.000 por unidad
    await page.getByRole('button', { name: '+ Agregar repuesto' }).click()
    await page.getByLabel('Descripción').first().fill('Rodamiento 6205 2RS')
    await chooseOption(page.getByRole('combobox', { name: /Proveedor/ }).first(), 'Rodamientos Córdoba')
    await page.getByLabel(/^Cantidad por unidad/).first().fill('2')
    await page.getByLabel(/^Precio unitario/).first().fill('1000')
    await next(page).click()

    // Propio: lote 22.000 + 3 × 3.500; componente $ 18.000,00; total $ 50.500,00.
    await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toBeVisible()
    await expect(
      page.getByText('lote $ 22.000,00 + 3 × $ 3.500,00 por unidad + componentes $ 18.000,00').first(),
    ).toBeVisible()
    await expect(page.getByText('$ 18.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 50.500,00').first()).toBeVisible()
  })

  test('un conjunto sin costos propios se confirma: su costo es el de los componentes (esc. 32)', async ({ page }) => {
    await reachComponents(page, { type: 'Conjunto', plan: 'RED-270', name: 'Reductor sin partidas', quantity: '3' })
    await addPartComponent(page, { plan: 'EJE-270', name: 'Eje único', perAssembly: '2' })
    await goToCostsFromComponents(page)

    await expect(page.getByText('$ 18.000,00').first()).toBeVisible()
    await confirmNewItem(page)

    await expect(toast(page, /Ítem registrado/)).toBeVisible()
    await expect(row(page, 'Reductor sin partidas')).toContainText('$ 18.000,00')
  })

  test('un componente pieza individual sin material: "El material es obligatorio" y no se agrega (esc. 42)', async ({ page }) => {
    await reachComponents(page, { type: 'Conjunto', plan: 'RED-280', name: 'Reductor sin material', quantity: '3' })
    await startComponent(page, { plan: 'EJE-280', name: 'Eje sin material', perAssembly: '2' })
    await next(page).click()
    await next(page).click()

    await expect(page.getByText('El material es obligatorio: elegilo de la lista o registrá uno nuevo')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Resumen de costos' })).toHaveCount(0)
    await expect(row(page, 'Eje sin material')).toHaveCount(0)
  })

  // ── Precios y descuentos ────────────────────────────────────────────────

  test('en las condiciones comerciales y en el borrador, solo el conjunto tiene precio y descuento; los componentes no (esc. 34)', async ({ page }) => {
    await page.goto(detail.commercialConditions(DRAFT))
    await expect(page.getByLabel('Porcentaje', { exact: true })).toHaveCount(3)
    await expect(page.getByText('Sin descuento propio', { exact: true })).toHaveCount(2)
    for (const name of ['Eje', 'Carcasa', 'Piñón', 'Caja de engranajes', 'Tapa de la caja']) {
      await expect(page.getByText(name, { exact: true })).toHaveCount(0)
    }

    await page.goto(detail.quotationDraft(DRAFT))
    await expect(page.getByRole('button', { name: /^Editar ítem/ })).toHaveCount(2)
    await expect(page.getByRole('button', { name: /^Eliminar ítem/ })).toHaveCount(2)
    await expect(row(page, 'Reductor de velocidad')).toContainText('Conjunto · 2 componentes')
    await expect(row(page, 'Transmisión de tolva')).toContainText('Conjunto · 3 componentes')
  })

  // ── Pieza existente como componente ─────────────────────────────────────

  test('la misma pieza existente (P-210) como componente de un segundo conjunto: no pide nombre y el ítem se registra (esc. 36)', async ({ page }) => {
    await reachComponents(page, { type: 'Conjunto', plan: 'RED-290', name: 'Segundo reductor', quantity: '3' })

    await page.getByRole('button', { name: ADD_COMPONENT }).click()
    await page.getByLabel('N.º de plano').fill('P-210')
    await page.getByRole('button', { name: /P-210.*Eje.*cotizaci/ }).first().click()
    await expect(page.getByLabel('Nombre de la pieza')).toHaveCount(0)
    await expect(page.getByLabel('Descripción del componente')).toHaveValue('Eje')
    await page.getByLabel('Cantidad por conjunto').fill('2')
    await finishPartComponent(page)

    await expect(row(page, 'Eje')).toContainText('P-210')
    await expect(row(page, 'Eje')).toContainText('$ 18.000,00')

    await goToCostsFromComponents(page)
    await confirmNewItem(page)

    await expect(toast(page, /Ítem registrado/)).toBeVisible()
    await expect(page.getByText('3 ítems')).toBeVisible()
    await expect(row(page, 'Segundo reductor')).toContainText('Conjunto · 1 componente')
    await expect(row(page, 'Reductor de velocidad')).toContainText('Conjunto · 2 componentes')
  })
})
