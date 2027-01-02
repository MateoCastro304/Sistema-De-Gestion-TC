import type { Page } from '@playwright/test'
import { expect, test } from '../../support/fixtures'
import { detail } from '../../support/routes'

/**
 * HU-20 · Generar documento de cotización (CU-20, DTC-8). Cotizaciones de la semilla (id interno):
 * 1 COT-121-1 (Borrador), 2 COT-120-1 (Cotizada, `dcastro`, sin componentes), 6 COT-117-1 (Vencida),
 * 4 COT-119-1 (Adjudicada), 5 COT-118-1 (Adjudicada parcial), 13 COT-109-1 (Cotizada, `fpaz`, con
 * conjuntos y componentes). El PDF lo arma el backend: con los mocks siempre es el mismo archivo.
 */

const COT_121_BORRADOR = 1
const COT_120 = 2
const COT_119_ADJUDICADA = 4
const COT_118_PARCIAL = 5
const COT_117_VENCIDA = 6
const COT_109 = 13

const FAILURE_KEY = 'castro-mock-report-failure'

const generateButton = (page: Page) => page.getByRole('button', { name: 'Generar documento' })
const form = (page: Page) => page.getByRole('dialog', { name: 'Generar documento' })
const submit = (page: Page) => form(page).getByRole('button', { name: 'Generar PDF' })
const componentsOption = (page: Page, name: RegExp) => form(page).getByRole('radio', { name })
const discountsOption = (page: Page, name: RegExp) => form(page).getByRole('radio', { name })

async function open(page: Page, quotationId: number) {
  await page.goto(detail.quotation(quotationId))
  await expect(generateButton(page)).toBeVisible()
}

async function openForm(page: Page, quotationId: number) {
  await open(page, quotationId)
  await generateButton(page).click()
  await expect(form(page)).toBeVisible()
}

test.describe('[DTC-8][CU-20] Generar documento de cotización', { tag: '@sprint4' }, () => {
  test.describe('Encargado de Cotización', () => {
    test.use({ sessionUser: 'fpaz' })

    test('el formulario ofrece los niveles de detalle y acepta las combinaciones admitidas (esc. 6)', async ({ page }) => {
      await openForm(page, COT_109)
      await expect(form(page).getByText(/El documento nunca muestra costos internos/)).toBeVisible()
      await expect(form(page).getByText('Componentes de conjuntos y reparaciones')).toBeVisible()
      await expect(componentsOption(page, /No mostrarlos/)).toBeVisible()
      await expect(componentsOption(page, /Descripción sin precio/)).toBeVisible()
      await expect(componentsOption(page, /Con precio/)).toBeVisible()
      await expect(form(page).getByText('Descuentos', { exact: true })).toBeVisible()
      await expect(discountsOption(page, /Discriminados/)).toBeVisible()
      await expect(discountsOption(page, /Incluidos/)).toBeVisible()

      // Las 5 combinaciones admitidas por el contrato; el formulario ya está abierto para la primera.
      const combinations: Array<[RegExp, RegExp]> = [
        [/No mostrarlos/, /Discriminados/],
        [/No mostrarlos/, /Incluidos/],
        [/Descripción sin precio/, /Discriminados/],
        [/Descripción sin precio/, /Incluidos/],
        [/Con precio/, /Discriminados/],
      ]
      for (const [index, [components, discounts]] of combinations.entries()) {
        if (index > 0) {
          await generateButton(page).click()
          await expect(form(page)).toBeVisible()
        }
        await componentsOption(page, components).check()
        await discountsOption(page, discounts).check()
        await submit(page).click()
        await expect(page.getByRole('dialog', { name: 'Documento COT-109-1' })).toBeVisible()
        await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click()
        await expect(page.getByRole('dialog')).toHaveCount(0)
      }
    })

    test('una cotización sin componentes no pregunta por ellos y genera el documento (esc. 7)', async ({ page }) => {
      await openForm(page, COT_120)
      await expect(form(page).getByText('Componentes de conjuntos y reparaciones')).toHaveCount(0)
      await discountsOption(page, /Discriminados/).check()
      await submit(page).click()
      await expect(page.getByRole('dialog', { name: 'Documento COT-120-1' })).toBeVisible()
    })

    test('la elección no se conserva: cada documento vuelve a pedir el nivel de detalle (esc. 8)', async ({ page }) => {
      await openForm(page, COT_109)
      await componentsOption(page, /No mostrarlos/).check()
      await discountsOption(page, /Discriminados/).check()
      await submit(page).click()
      await expect(page.getByRole('dialog', { name: 'Documento COT-109-1' })).toBeVisible()
      await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click()

      await generateButton(page).click()
      await expect(form(page)).toBeVisible()
      await expect(componentsOption(page, /No mostrarlos/)).not.toBeChecked()
      await expect(discountsOption(page, /Discriminados/)).not.toBeChecked()
      await expect(discountsOption(page, /Incluidos/)).not.toBeChecked()
    })

    test('con componentes con precio, los descuentos incluidos no se pueden elegir (esc. 13)', async ({ page }) => {
      await openForm(page, COT_109)
      await componentsOption(page, /Con precio/).check()
      await expect(discountsOption(page, /Incluidos/)).toBeDisabled()
      await expect(
        form(page).getByText('No disponible con componentes con precio: esa opción exige descuentos discriminados.'),
      ).toBeVisible()
      await expect(discountsOption(page, /Discriminados/)).toBeEnabled()
    })

    test('sin elegir cómo mostrar los descuentos avisa en el campo y no genera (esc. 14)', async ({ page }) => {
      await openForm(page, COT_120)
      await submit(page).click()
      await expect(form(page).getByText('Elegí cómo mostrar los descuentos')).toBeVisible()
      await expect(page.getByRole('dialog', { name: /Documento COT/ })).toHaveCount(0)
    })

    test('un borrador no ofrece "Generar documento" (esc. 23)', async ({ page }) => {
      await page.goto(detail.quotation(COT_121_BORRADOR))
      await expect(page.getByRole('heading', { name: /COT-121-1/ }).first()).toBeVisible()
      await expect(generateButton(page)).toHaveCount(0)
    })

    test('ve "Generar documento" en una cotización Cotizada, Vencida, Adjudicada y Adjudicada parcial (esc. 24 a 27)', async ({
      page,
    }) => {
      for (const id of [COT_120, COT_117_VENCIDA, COT_119_ADJUDICADA, COT_118_PARCIAL]) {
        await page.goto(detail.quotation(id))
        await expect(generateButton(page)).toBeVisible()
      }
    })

    test('si falla la generación avisa, permite reintentar y la cotización no cambia (esc. 29 y 30)', async ({ page }) => {
      await page.addInitScript((key) => localStorage.setItem(key, '1'), FAILURE_KEY)
      await openForm(page, COT_120)
      await discountsOption(page, /Discriminados/).check()
      await submit(page).click()
      await expect(page.getByText(/No se pudo generar el PDF del documento/).first()).toBeVisible()
      await expect(page.getByRole('dialog', { name: /Documento COT/ })).toHaveCount(0)
      // Sigue en el formulario con lo elegido, y la cotización conserva sus datos.
      await expect(discountsOption(page, /Discriminados/)).toBeChecked()

      // La cotización no cambió: al cancelar, el detalle sigue Cotizado y con "Generar documento".
      await form(page).getByRole('button', { name: 'Cancelar' }).click()
      await expect(form(page)).toHaveCount(0)
      await expect(page.getByText('Cotizado', { exact: true }).first()).toBeVisible()
      await expect(generateButton(page)).toBeVisible()

      await generateButton(page).click()
      await expect(form(page)).toBeVisible()
      await discountsOption(page, /Discriminados/).check()
      await page.evaluate((key) => localStorage.removeItem(key), FAILURE_KEY)
      await submit(page).click()
      await expect(page.getByRole('dialog', { name: 'Documento COT-120-1' })).toBeVisible()
    })

    test('genera el documento, lo muestra con su nombre y ofrece "Descargar PDF", "Imprimir" y "Cerrar" (esc. 33)', async ({
      page,
    }) => {
      await openForm(page, COT_120)
      await discountsOption(page, /Discriminados/).check()
      await submit(page).click()
      const viewer = page.getByRole('dialog', { name: 'Documento COT-120-1' })
      await expect(viewer).toBeVisible()
      await expect(viewer.getByText('Cotización COT-120-1 - Tornería Castro.pdf')).toBeVisible()
      await expect(viewer.getByRole('button', { name: 'Descargar PDF' })).toBeVisible()
      await expect(viewer.getByRole('button', { name: 'Imprimir' })).toBeVisible()
      await viewer.getByRole('button', { name: 'Cerrar' }).click()
      await expect(viewer).toHaveCount(0)
    })
  })

  test.describe('Encargado de Recepción', () => {
    test.use({ sessionUser: 'mrios' })

    test('el ERP ve la cotización emitida sin "Generar documento" (esc. 35)', async ({ page }) => {
      await page.goto(detail.quotation(COT_120))
      await expect(page.getByText(/COT-120-1/).first()).toBeVisible()
      await expect(generateButton(page)).toHaveCount(0)
    })
  })
})
