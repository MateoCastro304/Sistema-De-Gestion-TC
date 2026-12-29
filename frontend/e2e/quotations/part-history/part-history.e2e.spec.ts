import type { Page } from '@playwright/test'
import { expect, row, rows, test, toast } from '../../support/fixtures'
import { detail } from '../../support/routes'

/**
 * Consultar historial de cotizaciones de una pieza (Sprint 4, HU-16, CU-16), para el Encargado de Cotización.
 * El historial se abre desde el paso "Pieza" de la carga de un ítem. Datos de `quotations.db.ts` y `parts.db.ts`
 * (el id de cada cotización sale del orden de la semilla):
 *   - 3 = COT-120-2 Borrador de fpaz (OxyCAM), desde donde se abre la carga del ítem.
 * Piezas de OxyCAM y sus cotizaciones emitidas:
 *   - P-450 rev. A: COT-119-1 (Adjudicado, 9 ítems con la pieza, cada uno con su orden de trabajo).
 *   - P-450 rev. B: COT-120-1 (Cotizado, id 2) y COT-117-1 (Vencido); su variante "Con agujero roscado central": ninguna.
 *   - OXY-0001 (sin plano): COT-118-1 (Adjudicado parcial, solo el primer ítem adjudicado).
 *   - P-4501 y OXY-0002: solo en borradores (COT-121-1 y COT-120-2).
 * Las fechas de COT-119-1 y COT-118-1 son relativas a hoy: no se afirman por valor.
 *
 * "Usar como base" es de HU-17 y no se prueba acá. Escenarios sin test: ver `.claude/plans/HU-16/tests-front.md`.
 */

const QUOTATION_120_1 = 2 // COT-120-1, Cotizado

const history = (page: Page, plan: string) => page.getByRole('heading', { name: `Historial de ${plan}` })
const consult = (page: Page) => page.getByRole('button', { name: 'Consultar historial', exact: true })

/** Abre la carga de un ítem nuevo desde el borrador, como lo hace el usuario. */
async function openNewItem(page: Page, quotationId = 3) {
  await page.goto(detail.quotationDraft(quotationId))
  await page.getByRole('button', { name: /Agregar ítem/ }).first().click()
  await expect(page).toHaveURL(detail.newItem(quotationId))
  await expect(page.getByRole('heading', { name: /Nuevo ítem/ })).toBeVisible()
}

/** Ingresa el plano (y la revisión) en el paso "Pieza" y consulta el historial. */
async function openHistory(page: Page, plan: string, revision?: string) {
  await openNewItem(page)
  await page.getByLabel('N.º de plano').fill(plan)
  if (revision !== undefined) await page.getByLabel('Revisión').fill(revision)
  await consult(page).click()
}

test.describe('[DTC-4][CU-16] Consultar historial de cotizaciones de una pieza', { tag: '@sprint4' }, () => {
  test.use({ sessionUser: 'fpaz' })

  test('abre el historial desde la carga del ítem, en la fábrica de la solicitud (esc. 1)', async ({ page }) => {
    await openNewItem(page)
    await page.getByLabel('N.º de plano').fill('P-450')
    await expect(
      page.getByText(/Historial: \d+ cotizaci\w+ emitidas? de P-450 en OxyCAM, con todas sus revisiones y variantes\./),
    ).toBeVisible()

    await consult(page).click()
    await expect(history(page, 'P-450')).toBeVisible()
    await expect(
      page.getByText('OxyCAM · todas las revisiones y variantes · sólo cotizaciones emitidas, vigentes o no'),
    ).toBeVisible()
  })

  test('un grupo por pieza, ordenados por revisión y variante, con las cotizaciones de la más reciente a la más antigua (esc. 2 y 41)', async ({ page }) => {
    await openHistory(page, 'P-450')
    await expect(history(page, 'P-450')).toBeVisible()

    // Título de cada grupo: plano + " rev. X" + (" · variante" · nombre de la variante).
    const titleA = page.getByRole('heading', { level: 2, name: /^P-450 rev\. A$/ })
    const titleB = page.getByRole('heading', { level: 2, name: /^P-450 rev\. B$/ })
    const titleVariant = page.getByRole('heading', {
      level: 2,
      name: 'P-450 rev. B · variante · Con agujero roscado central',
      exact: true,
    })
    await expect(titleA).toHaveCount(1)
    await expect(titleB).toHaveCount(1)
    await expect(titleVariant).toHaveCount(1)
    const yA = (await titleA.boundingBox())!.y
    const yB = (await titleB.boundingBox())!.y
    const yVariant = (await titleVariant.boundingBox())!.y
    expect(yA).toBeLessThan(yB)
    expect(yB).toBeLessThan(yVariant)
    await expect(page.getByText(/ · 9 cotizaciones$/).locator('visible=true')).toHaveCount(1)
    await expect(page.getByText(/ · 2 cotizaciones$/).locator('visible=true')).toHaveCount(1)

    // 9 de COT-119-1 (rev. A) y, en la rev. B, COT-120-1 (12/11) antes que COT-117-1 (28/10).
    await expect(rows(page)).toHaveCount(11)
    const texts = await rows(page).allTextContents()
    const at120 = texts.findIndex((t) => t.includes('COT-120-1'))
    const at117 = texts.findIndex((t) => t.includes('COT-117-1'))
    expect(at120).toBeGreaterThan(-1)
    expect(at117).toBeGreaterThan(at120)
  })

  test('cada cotización muestra fecha, número, estado, ítem (cantidad y precio), dólar y observaciones (esc. 3, 27 y 44)', async ({ page }) => {
    await openHistory(page, 'P-450')
    for (const column of ['Fecha', 'Cotización', 'Ítem', 'Dólar', 'Desvío de costo', 'Observaciones']) {
      await expect(page.getByRole('columnheader', { name: column }).first()).toBeVisible()
    }

    const cot120 = row(page, 'COT-120-1')
    await expect(cot120).toContainText(/12\/11\/2026|12-11-2026|2026-11-12/)
    await expect(cot120).toContainText('Cotizado')
    await expect(cot120).toContainText('No adjudicado')
    await expect(cot120).toContainText(/c\/u/)
    await expect(cot120).toContainText(/4 u\./)
    await expect(cot120).toContainText(/1\.380/)

    const cot117 = row(page, 'COT-117-1')
    await expect(cot117).toContainText(/28\/10\/2026|28-10-2026|2026-10-28/)
    await expect(cot117).toContainText('Vencido')
    await expect(cot117).toContainText(/1\.360/)
  })

  test('Adjudicado y No adjudicado (esc. 4, 20, 25 y 26)', async ({ page }) => {
    await openHistory(page, 'P-450')
    await expect(row(page, 'COT-119-1')).toHaveCount(9)
    await expect(row(page, 'COT-119-1').first()).toContainText(/Adjudicado/)
    await expect(row(page, 'COT-119-1').first()).not.toContainText('No adjudicado')
    await expect(row(page, 'COT-120-1')).toContainText('No adjudicado')

    // Adjudicado parcial: la pieza OXY-0001 es del ítem adjudicado de COT-118-1.
    await openNewItem(page)
    await page.getByText('Sin número de plano', { exact: true }).click()
    await page.getByText('OXY-0001 · Buje de bronce').click()
    await consult(page).click()
    await expect(history(page, 'OXY-0001')).toBeVisible()
    await expect(row(page, 'COT-118-1')).toContainText('Adjudicado parcial')
    await expect(row(page, 'COT-118-1')).toContainText('Adjudicado')
    await expect(row(page, 'COT-118-1')).not.toContainText('No adjudicado')
  })

  test('desvío de costo: "Sin desvío" (esc. 5)', async ({ page }) => {
    await openHistory(page, 'P-450')
    await expect(row(page, 'COT-120-1')).toContainText('Sin desvío')
    await expect(row(page, 'COT-117-1')).toContainText('Sin desvío')
    await expect(row(page, 'COT-119-1').first()).toContainText('Sin desvío')
  })

  test('solo cotizaciones emitidas: sin borradores, con vencidas y no adjudicadas (esc. 6, 23, 24, 25 y 26)', async ({ page }) => {
    await openHistory(page, 'P-450')
    await expect(row(page, 'COT-120-1')).toContainText('Cotizado')
    await expect(row(page, 'COT-117-1')).toContainText('Vencido')
    await expect(row(page, 'COT-119-1').first()).toContainText('Adjudicado')
    // Acotado a las filas del historial: COT-120-2 también figura en el encabezado de la pantalla.
    await expect(row(page, 'COT-121-1')).toHaveCount(0)
    await expect(row(page, 'COT-120-2')).toHaveCount(0)

    // P-4501 solo figura en el borrador COT-121-1: ninguna fila.
    await openHistory(page, 'P-4501')
    await expect(rows(page)).toHaveCount(0)
    await expect(row(page, 'COT-121-1')).toHaveCount(0)
  })

  test('"Ver" abre la cotización en solo lectura y "Volver" regresa al historial con la consulta (esc. 7)', async ({ page }) => {
    await openHistory(page, 'P-450')
    await row(page, 'COT-120-1').getByRole('button', { name: 'Ver', exact: true }).click()

    await expect(page).toHaveURL(detail.quotation(QUOTATION_120_1))
    await expect(page.getByRole('heading', { name: 'COT-120-1' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Agregar ítem/ })).toHaveCount(0)

    await page
      .getByRole('button', { name: /^Volver/ })
      .or(page.getByRole('link', { name: /^Volver/ }))
      .first()
      .click()
    await expect(history(page, 'P-450')).toBeVisible()
    await expect(row(page, 'COT-120-1')).toBeVisible()
  })

  test('"Hoja de ruta" solo en la cotización con orden de trabajo, y avisa que se incorpora más adelante (esc. 8)', async ({ page }) => {
    await openHistory(page, 'P-450')
    await expect(row(page, 'COT-120-1').getByRole('button', { name: 'Hoja de ruta', exact: true })).toHaveCount(0)
    await expect(row(page, 'COT-117-1').getByRole('button', { name: 'Hoja de ruta', exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Hoja de ruta', exact: true })).toHaveCount(9)

    await row(page, 'COT-119-1').first().getByRole('button', { name: 'Hoja de ruta', exact: true }).click()
    await expect(toast(page, 'La hoja de ruta todavía no está disponible: se incorpora más adelante.')).toBeVisible()
  })

  test('comparación del plano sin distinguir mayúsculas, espacios ni guiones (esc. 9)', async ({ page }) => {
    for (const typed of ['p450', 'P 450', 'p-450 ']) {
      await openHistory(page, typed)
      await expect(history(page, 'P-450')).toBeVisible()
      await expect(rows(page)).toHaveCount(11)
      await expect(row(page, 'COT-120-1')).toBeVisible()
    }
  })

  test('pieza sin plano: se consulta por código interno (esc. 11 y 18)', async ({ page }) => {
    await openNewItem(page)
    await page.getByText('Sin número de plano', { exact: true }).click()
    await page.getByText('OXY-0001 · Buje de bronce').click()
    await consult(page).click()

    await expect(history(page, 'OXY-0001')).toBeVisible()
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'COT-118-1')).toContainText('Adjudicado')
    await expect(row(page, 'COT-118-1')).toContainText(/c\/u/)
    await expect(row(page, 'COT-118-1')).toContainText(/\d+ u\./)
    await expect(page.getByText(/OXY-0002/)).toHaveCount(0)
  })

  test('una pieza sin cotizaciones emitidas indica que no tiene (esc. 22)', async ({ page }) => {
    await openHistory(page, 'P-450')
    await expect(page.getByText('Esta pieza no tiene cotizaciones emitidas.').locator('visible=true')).toHaveCount(1)
    await expect(page.getByText(/Con agujero roscado central/).locator('visible=true').first()).toBeVisible()
  })

  test('sin antecedentes: avisa que no hay cotizaciones anteriores y vuelve a la carga (esc. 12)', async ({ page }) => {
    await openNewItem(page)
    await page.getByLabel('N.º de plano').fill('P-777')
    await expect(page.getByText('Historial: todavía no hay cotizaciones emitidas de P-777 en OxyCAM.')).toBeVisible()

    await consult(page).click()
    await expect(page.getByText('No hay cotizaciones anteriores de P-777 en OxyCAM.')).toBeVisible()
    await expect(page.getByText('Seguí con la carga del ítem sin base: no se cambió nada.')).toBeVisible()

    await page.getByRole('button', { name: 'Volver a la carga del ítem', exact: true }).click()
    await expect(page).toHaveURL(detail.newItem(3))
    await expect(page.getByLabel('N.º de plano')).toHaveValue('P-777')
  })

  test('"Volver a la carga del ítem" conserva lo ya ingresado (esc. 14)', async ({ page }) => {
    await openNewItem(page)
    await page.getByLabel('N.º de plano').fill('P-450')
    await page.getByLabel('Revisión').fill('B')
    await page.getByLabel('Descripción del ítem').fill('Brida para la consulta')
    await page.getByLabel(/^Cantidad/).fill('3')
    await consult(page).click()
    await expect(history(page, 'P-450')).toBeVisible()

    await page.getByRole('link', { name: 'Volver a la carga del ítem' }).click()
    await expect(page).toHaveURL(detail.newItem(3))
    await expect(page.getByLabel('N.º de plano')).toHaveValue('P-450')
    await expect(page.getByLabel('Revisión')).toHaveValue('B')
    await expect(page.getByLabel('Descripción del ítem')).toHaveValue('Brida para la consulta')
    await expect(page.getByLabel(/^Cantidad/)).toHaveValue('3')
  })
})
