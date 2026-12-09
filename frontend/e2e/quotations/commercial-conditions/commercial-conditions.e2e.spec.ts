import type { Page } from '@playwright/test'
import { expect, test, toast } from '../../support/fixtures'
import { detail } from '../../support/routes'

/**
 * Aplicar condiciones comerciales (Sprint 3), para el Encargado de Cotización. Datos de `quotations.db.ts`
 * (el id sale del orden de la semilla):
 *   - 1 = COT-121-1 Borrador con "Cheque a 60 días" registrada · 2 = COT-120-1 Cotizado · 7 = COT-116-1 Borrador sin
 *     ítems · 8 = COT-113-1 Borrador de EDASA ("30 días fecha factura"), sin condiciones, ítem 1 "Buje de rodillo
 *     tensor" (costo 100.000 × 1) e ítem 2 "Eje de rodillo tensor" (costo 50.000 × 4) · 9 = COT-112-1 Borrador de
 *     Metalúrgica Tecnovial (sin condición de pago), un ítem "Separador de chasis" (costo 100.000 × 3).
 *
 * Escenarios que no se prueban acá (ver `.claude/plans/HU-14.3/tests-front.md`): 5, 29, 31 y 32 (son de la API) y la
 * parte del `400` del 23 (el formulario no deja enviar un cuerpo inválido).
 *
 * Dentro de la pantalla, los tres campos "Porcentaje" son, en orden: descuento general, ítem 1 e ítem 2 (los
 * "Motivo", igual); la seña es "Porcentaje de seña".
 */

const PCT_MESSAGE = 'El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)'
const REASON_MESSAGE = 'El motivo del descuento es obligatorio'
const NO_PERCENTAGE_MESSAGE = 'Ingresá el porcentaje del descuento'
const PAYMENT_MESSAGE = 'La condición de pago es obligatoria'
const INVALID_TOAST = 'Revisá los datos marcados: las condiciones no se registraron.'

type PutBody = {
  paymentTerms: string
  generalDiscount?: { percentage: number; reason: string } | null
  itemDiscounts?: { itemId: number; percentage: number; reason: string }[]
  downPaymentPercentage?: number | null
}

/** Los cuerpos de los `PUT` de condiciones comerciales que hace la pantalla desde que se llama. */
function putBodies(page: Page) {
  const bodies: PutBody[] = []
  page.on('request', (request) => {
    if (request.method() === 'PUT' && /\/api\/quotations\/\d+\/commercial-conditions$/.test(new URL(request.url()).pathname)) {
      bodies.push(request.postDataJSON() as PutBody)
    }
  })
  return bodies
}

const dialog = (page: Page) => page.getByRole('dialog')
const paymentField = (page: Page) => page.getByLabel('Condición de pago')
const percentage = (page: Page, index: number) => page.getByLabel('Porcentaje', { exact: true }).nth(index)
const reason = (page: Page, index: number) => page.getByLabel('Motivo').nth(index)
const downPayment = (page: Page) => page.getByLabel('Porcentaje de seña')
const summary = (page: Page) => page.getByRole('button', { name: 'Ver resumen y confirmar' })
const aside = (page: Page) => page.getByRole('complementary')

/** Abre la pantalla de condiciones de un borrador desde el borrador, como lo hace el usuario. */
async function openConditions(page: Page, quotationId: number, button: 'Cargar condiciones' | 'Editar condiciones') {
  await page.goto(detail.quotationDraft(quotationId))
  await page.getByRole('button', { name: button }).click()
  await expect(page).toHaveURL(detail.commercialConditions(quotationId))
  await expect(page.getByRole('heading', { name: 'Condiciones comerciales' })).toBeVisible()
}

/** Los datos del escenario 1: descuento general 3 %, ítem 1 con 10 % y seña 30 %. */
async function fillFullConditions(page: Page) {
  await percentage(page, 0).fill('3')
  await reason(page, 0).fill('Cliente frecuente')
  await percentage(page, 1).fill('10')
  await reason(page, 1).fill('Volumen')
  await downPayment(page).fill('30')
}

async function confirmSummary(page: Page) {
  await summary(page).click()
  await expect(dialog(page).getByRole('heading', { name: 'Confirmar condiciones' })).toBeVisible()
}

test.describe('[DTC-229][CU-14.3] Aplicar condiciones comerciales', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'fpaz' })

  test('carga completa: condición sugerida, descuento general, de ítem y seña; la vista previa y el resumen calculan y recién al confirmar se registra (esc. 1, 25, 26, 40 y 42)', async ({ page }) => {
    const puts = putBodies(page)
    await page.goto(detail.quotationDraft(8))
    await expect(page.getByText('Sin condiciones comerciales registradas.')).toBeVisible()
    await page.getByRole('button', { name: 'Cargar condiciones' }).click()

    await expect(page).toHaveURL(detail.commercialConditions(8))
    await expect(page.getByRole('heading', { name: 'Condiciones comerciales' })).toBeVisible()
    await expect(page.getByText(/COT-113-1 · EDASA · Pesos/)).toBeVisible()
    await expect(paymentField(page)).toHaveValue('30 días fecha factura')
    await expect(page.getByText('Ítem 1 · Buje de rodillo tensor')).toBeVisible()
    await expect(page.getByText('Ítem 2 · Eje de rodillo tensor')).toBeVisible()
    await expect(page.getByText('Vista previa: se registra recién al confirmar el resumen.')).toBeVisible()

    await fillFullConditions(page)

    // Vista previa: el ítem 1 lleva general y de ítem; el ítem 2, solo el general.
    await expect(
      page.getByText('$ 100.000,00 − 3 % = $ 97.000,00 − 10 % = $ 87.300,00 ÷ 1 = $ 87.300,00 c/u · total $ 87.300,00'),
    ).toBeVisible()
    await expect(page.getByText('$ 50.000,00 − 3 % = $ 48.500,00 ÷ 4 = $ 12.125,00 c/u · total $ 48.500,00')).toBeVisible()
    const side = aside(page)
    const exact = (text: string) => side.getByText(text, { exact: true })
    await expect(exact('Buje de rodillo tensor')).toBeVisible()
    await expect(exact('1 u. × $ 87.300,00')).toBeVisible()
    await expect(exact('$ 87.300,00')).toBeVisible()
    await expect(exact('Descuento 10 % · − $ 9.700,00')).toBeVisible()
    await expect(exact('Eje de rodillo tensor')).toBeVisible()
    await expect(exact('4 u. × $ 12.125,00')).toBeVisible()
    await expect(exact('$ 48.500,00')).toBeVisible()
    await expect(exact('Sin descuento propio')).toBeVisible()
    // Descuento general y descuentos por ítem separados; la seña sale del precio final.
    await expect(exact('Subtotal sin descuentos')).toBeVisible()
    await expect(exact('$ 150.000,00')).toBeVisible()
    await expect(exact('Descuento general · 3 %')).toBeVisible()
    await expect(exact('− $ 4.500,00')).toBeVisible()
    await expect(exact('Descuentos por ítem')).toBeVisible()
    await expect(exact('− $ 9.700,00')).toBeVisible()
    await expect(exact('Total de descuentos')).toBeVisible()
    await expect(exact('− $ 14.200,00')).toBeVisible()
    await expect(exact('Precio final')).toBeVisible()
    await expect(exact('$ 135.800,00')).toBeVisible()
    await expect(exact('Seña · 30 %')).toBeVisible()
    await expect(exact('A cobrar por adelantado')).toBeVisible()
    await expect(exact('$ 40.740,00')).toBeVisible()
    expect(puts).toHaveLength(0)

    await confirmSummary(page)
    const modal = dialog(page)
    await expect(modal.getByText('Revisá el resumen. Recién al confirmar se registran la condición de pago, los descuentos, la seña y los precios.')).toBeVisible()
    await expect(modal.getByText('30 días fecha factura')).toBeVisible()
    await expect(modal.getByText('3 % · Cliente frecuente')).toBeVisible()
    await expect(modal.getByText('Ítem 1 · Buje de rodillo tensor · desc. 10 % (Volumen)')).toBeVisible()
    await expect(modal.getByText('$ 87.300,00 + $ 48.500,00 = $ 135.800,00')).toBeVisible()
    await expect(modal.getByText('$ 135.800,00 × 30 % = $ 40.740,00')).toBeVisible()
    expect(puts).toHaveLength(0)

    await modal.getByRole('button', { name: 'Confirmar condiciones' }).click()

    await expect(toast(page, 'Condiciones comerciales registradas. Precio final: $ 135.800,00.')).toBeVisible()
    await expect(page).toHaveURL(detail.quotationDraft(8))
    expect(puts).toHaveLength(1)
    expect(puts[0]).toEqual({
      paymentTerms: '30 días fecha factura',
      generalDiscount: { percentage: 3, reason: 'Cliente frecuente' },
      itemDiscounts: [{ itemId: expect.any(Number), percentage: 10, reason: 'Volumen' }],
      downPaymentPercentage: 30,
    })
    // La cotización muestra lo que devolvió el PUT.
    await expect(page.getByText('30 días fecha factura').first()).toBeVisible()
    await expect(page.getByText('Cliente frecuente').first()).toBeVisible()
    await expect(page.getByText('$ 135.800,00').first()).toBeVisible()
    await expect(page.getByText('Sin condiciones comerciales registradas.')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Editar condiciones' })).toBeVisible()
  })

  test('la condición de pago de la fábrica viene sugerida con su ayuda, se modifica y queda la modificada (esc. 2)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')
    await expect(paymentField(page)).toHaveValue('30 días fecha factura')
    await expect(page.getByText('Sugerida según la condición de pago de EDASA. La podés modificar.')).toBeVisible()

    await paymentField(page).fill('50 % anticipado, saldo a 15 días')
    await confirmSummary(page)
    await dialog(page).getByRole('button', { name: 'Confirmar condiciones' }).click()

    await expect(page).toHaveURL(detail.quotationDraft(8))
    expect(puts).toHaveLength(1)
    expect(puts[0].paymentTerms).toBe('50 % anticipado, saldo a 15 días')
    await expect(page.getByText('50 % anticipado, saldo a 15 días').first()).toBeVisible()
  })

  test('fábrica sin condición de pago: campo vacío con la ayuda para ingresarla a mano, y se registra la ingresada (esc. 3)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 9, 'Cargar condiciones')
    await expect(paymentField(page)).toHaveValue('')
    await expect(page.getByText('Metalúrgica Tecnovial no tiene condición de pago registrada: ingresala manualmente.')).toBeVisible()

    await paymentField(page).fill('Contado contra entrega')
    await confirmSummary(page)
    await dialog(page).getByRole('button', { name: 'Confirmar condiciones' }).click()

    await expect(page).toHaveURL(detail.quotationDraft(9))
    expect(puts).toHaveLength(1)
    expect(puts[0].paymentTerms).toBe('Contado contra entrega')
    await expect(page.getByText('Contado contra entrega').first()).toBeVisible()
  })

  test('condición de pago vacía o solo con espacios: avisa que es obligatoria y no envía nada (esc. 4)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 9, 'Cargar condiciones')

    await summary(page).click()
    await expect(page.getByText(PAYMENT_MESSAGE)).toBeVisible()
    await expect(toast(page, INVALID_TOAST)).toBeVisible()

    await paymentField(page).fill('    ')
    await summary(page).click()
    await expect(page.getByText(PAYMENT_MESSAGE)).toBeVisible()

    // También con una condición sugerida que se borra.
    await page.goto(detail.commercialConditions(8))
    await paymentField(page).fill('')
    await summary(page).click()
    await expect(page.getByText(PAYMENT_MESSAGE)).toBeVisible()

    await expect(dialog(page)).toHaveCount(0)
    expect(puts).toHaveLength(0)
  })

  test('descuento general y de ítem sin motivo: pide el motivo en cada uno y no envía nada (esc. 6, 7 y 8)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')
    await percentage(page, 0).fill('3')
    await percentage(page, 1).fill('10')
    await summary(page).click()

    await expect(page.getByText(REASON_MESSAGE)).toHaveCount(2)
    await expect(toast(page, INVALID_TOAST)).toBeVisible()
    await expect(dialog(page)).toHaveCount(0)
    expect(puts).toHaveLength(0)
  })

  test('descuento con motivo y sin porcentaje: pide el porcentaje en el general y en el ítem (esc. 15 y 16)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')
    await reason(page, 0).fill('Cliente frecuente')
    await reason(page, 1).fill('Volumen')
    await summary(page).click()

    await expect(page.getByText(NO_PERCENTAGE_MESSAGE)).toHaveCount(2)
    await expect(dialog(page)).toHaveCount(0)
    expect(puts).toHaveLength(0)
  })

  test('sin descuentos ni seña: solo la condición de pago, con precios sin descuento y redondeo (esc. 9, 27 y 28)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 9, 'Cargar condiciones')
    await paymentField(page).fill('Contado')

    await expect(page.getByText('$ 100.000,00 ÷ 3 = $ 33.333,33 c/u · total $ 99.999,99')).toBeVisible()
    const side = aside(page)
    const exact = (text: string) => side.getByText(text, { exact: true })
    await expect(exact('3 u. × $ 33.333,33')).toBeVisible()
    // Contrato Sprint 3: el subtotal es la suma de los precios totales de los ítems sin descuentos (l. 3696) y
    // grossTotalPrice = r2(grossUnitPrice × quantity) = r2(33.333,33 × 3) = 99.999,99 (l. 4479).
    // Con ese único ítem, $ 99.999,99 aparece 3 veces: total del ítem, "Subtotal sin descuentos" y precio final.
    await expect(exact('$ 99.999,99')).toHaveCount(3)
    await expect(exact('Sin descuento propio')).toBeVisible()
    await expect(exact('Descuento general')).toBeVisible()
    await expect(exact('Sin descuento')).toBeVisible()
    await expect(exact('Descuentos por ítem')).toBeVisible()
    await expect(exact('Sin descuentos')).toBeVisible()
    await expect(exact('Total de descuentos')).toBeVisible()
    await expect(exact('$ 0,00')).toBeVisible()
    await expect(exact('Seña')).toBeVisible()
    await expect(exact('Sin seña')).toBeVisible()

    // Con seña de 30 %, la seña del precio final 99.999,99 es 30.000,00; se quita después.
    await downPayment(page).fill('30')
    await expect(aside(page).getByText('Seña · 30 %')).toBeVisible()
    await expect(aside(page).getByText('$ 30.000,00')).toBeVisible()
    await page.getByRole('button', { name: 'Quitar' }).click()
    await expect(downPayment(page)).toHaveValue('')

    await confirmSummary(page)
    const modal = dialog(page)
    await expect(modal.getByText('Sin descuento general')).toBeVisible()
    await expect(modal.getByText('Sin seña')).toBeVisible()
    await modal.getByRole('button', { name: 'Confirmar condiciones' }).click()

    await expect(toast(page, 'Condiciones comerciales registradas. Precio final: $ 99.999,99.')).toBeVisible()
    expect(puts).toHaveLength(1)
    expect(puts[0].paymentTerms).toBe('Contado')
    expect(puts[0].generalDiscount ?? null).toBeNull()
    expect(puts[0].itemDiscounts ?? []).toEqual([])
    expect(puts[0].downPaymentPercentage ?? null).toBeNull()
  })

  test('porcentajes fuera de rango (0, 100, -5 y 150) en descuento general, de ítem y seña: mensaje de rango en cada campo y no envía nada (esc. 10, 11 y 12)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')
    await reason(page, 0).fill('Cliente frecuente')
    await reason(page, 1).fill('Volumen')

    for (const value of ['0', '100', '-5', '150']) {
      await percentage(page, 0).fill(value)
      await percentage(page, 1).fill(value)
      await downPayment(page).fill(value)
      await summary(page).click()

      await expect(page.getByText(PCT_MESSAGE)).toHaveCount(3)
      await expect(dialog(page)).toHaveCount(0)
    }
    expect(puts).toHaveLength(0)
  })

  test('0,01 y 99,99 se aceptan en descuento general, de ítem y seña (esc. 13)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')
    await reason(page, 0).fill('Cliente frecuente')
    await reason(page, 1).fill('Volumen')

    await percentage(page, 0).fill('0,01')
    await percentage(page, 1).fill('0,01')
    await downPayment(page).fill('0,01')
    await confirmSummary(page)
    await expect(page.getByText(PCT_MESSAGE)).toHaveCount(0)
    await dialog(page).getByRole('button', { name: 'Volver a editar' }).click()
    await expect(dialog(page)).toHaveCount(0)

    await percentage(page, 0).fill('99,99')
    await percentage(page, 1).fill('99,99')
    await downPayment(page).fill('99,99')
    await confirmSummary(page)
    await expect(page.getByText(PCT_MESSAGE)).toHaveCount(0)
    await dialog(page).getByRole('button', { name: 'Confirmar condiciones' }).click()

    await expect(page).toHaveURL(detail.quotationDraft(8))
    expect(puts).toHaveLength(1)
    expect(puts[0].generalDiscount).toEqual({ percentage: 99.99, reason: 'Cliente frecuente' })
    expect(puts[0].itemDiscounts).toEqual([{ itemId: expect.any(Number), percentage: 99.99, reason: 'Volumen' }])
    expect(puts[0].downPaymentPercentage).toBe(99.99)
  })

  test('un porcentaje con tres decimales muestra el mensaje de rango y no envía nada (esc. 14)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')
    await percentage(page, 0).fill('10,123')
    await reason(page, 0).fill('Cliente frecuente')
    await summary(page).click()

    await expect(page.getByText(PCT_MESSAGE)).toBeVisible()
    await expect(dialog(page)).toHaveCount(0)
    expect(puts).toHaveLength(0)
  })

  test('cambiar un descuento recalcula la seña en la vista previa y al registrar (esc. 17)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')
    await percentage(page, 0).fill('10')
    await reason(page, 0).fill('Cliente frecuente')
    await downPayment(page).fill('30')
    // 90.000 + 45.000 = 135.000; seña 30 % = 40.500.
    await expect(aside(page).getByText('$ 135.000,00')).toBeVisible()
    await expect(aside(page).getByText('$ 40.500,00')).toBeVisible()

    await percentage(page, 0).fill('20')
    // 80.000 + 40.000 = 120.000; seña 30 % = 36.000.
    await expect(aside(page).getByText('$ 120.000,00')).toBeVisible()
    await expect(aside(page).getByText('$ 36.000,00')).toBeVisible()
    await expect(aside(page).getByText('$ 40.500,00')).toHaveCount(0)

    await confirmSummary(page)
    await expect(dialog(page).getByText('$ 120.000,00 × 30 % = $ 36.000,00', { exact: false })).toBeVisible()
    await dialog(page).getByRole('button', { name: 'Confirmar condiciones' }).click()

    await expect(toast(page, 'Condiciones comerciales registradas. Precio final: $ 120.000,00.')).toBeVisible()
    expect(puts).toHaveLength(1)
    expect(puts[0].generalDiscount).toEqual({ percentage: 20, reason: 'Cliente frecuente' })
    expect(puts[0].downPaymentPercentage).toBe(30)
  })

  test('modificar el descuento de un ítem ya registrado deja uno solo, con el porcentaje nuevo (esc. 18 y 30)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')
    await percentage(page, 1).fill('10')
    await reason(page, 1).fill('Volumen')
    await confirmSummary(page)
    await dialog(page).getByRole('button', { name: 'Confirmar condiciones' }).click()
    await expect(page).toHaveURL(detail.quotationDraft(8))
    // La tabla de ítems marca solo el ítem con descuento propio.
    await expect(page.getByText('Desc. − 10 %', { exact: true })).toHaveCount(1)
    await expect(page.getByText(/^Desc\. −/)).toHaveCount(1)

    await page.getByRole('button', { name: 'Editar condiciones' }).click()
    await expect(percentage(page, 1)).toHaveValue('10')
    await expect(reason(page, 1)).toHaveValue('Volumen')
    await percentage(page, 1).fill('5')
    await expect(page.getByText('$ 100.000,00 − 5 % = $ 95.000,00 ÷ 1 = $ 95.000,00 c/u · total $ 95.000,00')).toBeVisible()
    await confirmSummary(page)
    await dialog(page).getByRole('button', { name: 'Confirmar condiciones' }).click()

    await expect(page).toHaveURL(detail.quotationDraft(8))
    expect(puts).toHaveLength(2)
    expect(puts[1].itemDiscounts).toEqual([{ itemId: expect.any(Number), percentage: 5, reason: 'Volumen' }])
    await expect(page.getByText('Desc. − 5 %', { exact: true })).toHaveCount(1)
    await expect(page.getByText('Desc. − 10 %', { exact: true })).toHaveCount(0)
  })

  test('"Quitar" el descuento general, el de un ítem y la seña: el cuerpo no los trae y la cotización queda sin ellos (esc. 19, 20, 21 y 30)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')
    await fillFullConditions(page)
    await confirmSummary(page)
    await dialog(page).getByRole('button', { name: 'Confirmar condiciones' }).click()
    await expect(page).toHaveURL(detail.quotationDraft(8))

    await page.getByRole('button', { name: 'Editar condiciones' }).click()
    const remove = page.getByRole('button', { name: 'Quitar' })
    await expect(remove).toHaveCount(3)
    await remove.first().click()
    await remove.first().click()
    await remove.first().click()
    await expect(remove).toHaveCount(0)
    await expect(percentage(page, 0)).toHaveValue('')
    await expect(reason(page, 0)).toHaveValue('')
    await expect(percentage(page, 1)).toHaveValue('')
    await expect(reason(page, 1)).toHaveValue('')
    await expect(downPayment(page)).toHaveValue('')
    await expect(aside(page).getByText('$ 150.000,00').first()).toBeVisible()

    await confirmSummary(page)
    await expect(dialog(page).getByText('Sin descuento general')).toBeVisible()
    await expect(dialog(page).getByText('Sin seña')).toBeVisible()
    await dialog(page).getByRole('button', { name: 'Confirmar condiciones' }).click()

    await expect(page).toHaveURL(detail.quotationDraft(8))
    expect(puts).toHaveLength(2)
    expect(puts[1].paymentTerms).toBe('30 días fecha factura')
    expect(puts[1].generalDiscount ?? null).toBeNull()
    expect(puts[1].itemDiscounts ?? []).toEqual([])
    expect(puts[1].downPaymentPercentage ?? null).toBeNull()
    await expect(page.getByText('Cliente frecuente')).toHaveCount(0)
    await expect(page.getByText('$ 150.000,00').first()).toBeVisible()
  })

  test('primera vez: cancelar, o "Volver a editar" en el resumen, no envía nada y la cotización sigue sin condiciones (esc. 22)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')

    await paymentField(page).fill('Contado')
    await confirmSummary(page)
    await dialog(page).getByRole('button', { name: 'Volver a editar' }).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(page).toHaveURL(detail.commercialConditions(8))
    await expect(paymentField(page)).toHaveValue('Contado')

    // Sin cambios (condición sugerida) no pide confirmación.
    await page.goto(detail.quotationDraft(8))
    await page.getByRole('button', { name: 'Cargar condiciones' }).click()
    await page.getByRole('button', { name: 'Cancelar' }).click()
    await expect(page).toHaveURL(detail.quotationDraft(8))
    await expect(page.getByText('Sin condiciones comerciales registradas.')).toBeVisible()
    expect(puts).toHaveLength(0)
  })

  test('con condiciones anteriores, cancelar con cambios pide confirmación y conserva las anteriores (esc. 23)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 1, 'Editar condiciones')
    await expect(paymentField(page)).toHaveValue('Cheque a 60 días')
    await paymentField(page).fill('Contado')
    await percentage(page, 0).fill('5')
    await reason(page, 0).fill('Promoción')

    await page.getByRole('button', { name: 'Cancelar' }).click()
    const modal = dialog(page)
    await expect(modal.getByRole('heading', { name: 'Salir sin guardar' })).toBeVisible()
    await expect(modal.getByText('Se descartan los cambios y se conservan las condiciones comerciales anteriores.')).toBeVisible()

    // "Seguir acá" mantiene lo escrito.
    await modal.getByRole('button', { name: 'Seguir acá' }).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(paymentField(page)).toHaveValue('Contado')

    await page.getByRole('button', { name: 'Cancelar' }).click()
    await dialog(page).getByRole('button', { name: 'Salir sin guardar' }).click()

    await expect(page).toHaveURL(detail.quotationDraft(1))
    await expect(page.getByText('Cheque a 60 días').first()).toBeVisible()
    await expect(page.getByText('Promoción')).toHaveCount(0)
    expect(puts).toHaveLength(0)
  })

  test('cotización sin ítems: la opción de condiciones se ve deshabilitada con su nota y la URL no muestra el formulario (esc. 24)', async ({ page }) => {
    const puts = putBodies(page)
    await page.goto(detail.quotationDraft(7)) // COT-116-1
    await expect(page.getByRole('heading', { name: 'COT-116-1' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cargar condiciones' })).toBeDisabled()
    await expect(page.getByText('Disponible cuando la cotización tenga al menos un ítem.')).toBeVisible()

    await page.goto(detail.commercialConditions(7))
    await expect(paymentField(page)).toHaveCount(0)
    await expect(summary(page)).toHaveCount(0)
    expect(puts).toHaveLength(0)
  })

  test('condición de pago y motivo admiten 200 caracteres y no dejan escribir el 201 (esc. 33, 34 y 35)', async ({ page }) => {
    const puts = putBodies(page)
    await openConditions(page, 8, 'Cargar condiciones')
    const max = 'a'.repeat(200)

    // Se carga de golpe casi todo el texto y se tipean solo las últimas 3 teclas (hasta llegar a 201).
    await paymentField(page).fill('a'.repeat(198))
    await paymentField(page).pressSequentially('aaa')
    await expect(paymentField(page)).toHaveValue(max)

    await percentage(page, 0).fill('3')
    await reason(page, 0).fill('b'.repeat(198))
    await reason(page, 0).pressSequentially('bbb')
    await expect(reason(page, 0)).toHaveValue('b'.repeat(200))

    await percentage(page, 1).fill('10')
    await reason(page, 1).fill('c'.repeat(198))
    await reason(page, 1).pressSequentially('ccc')
    await expect(reason(page, 1)).toHaveValue('c'.repeat(200))

    await confirmSummary(page)
    await dialog(page).getByRole('button', { name: 'Confirmar condiciones' }).click()
    await expect(page).toHaveURL(detail.quotationDraft(8))
    expect(puts).toHaveLength(1)
    expect(puts[0].paymentTerms).toBe(max)
    expect(puts[0].generalDiscount?.reason).toBe('b'.repeat(200))
    expect(puts[0].itemDiscounts?.[0].reason).toBe('c'.repeat(200))
  })

  test('una cotización emitida no ofrece cargar condiciones y su URL de condiciones no muestra el formulario (esc. 36)', async ({ page }) => {
    const puts = putBodies(page)
    await page.goto(detail.quotationDraft(2)) // COT-120-1, Cotizado
    await expect(page.getByRole('heading', { name: 'COT-120-1' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cargar condiciones' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Editar condiciones' })).toHaveCount(0)

    await page.goto(detail.commercialConditions(2))
    await expect(paymentField(page)).toHaveCount(0)
    await expect(summary(page)).toHaveCount(0)
    expect(puts).toHaveLength(0)
  })

  test('cotización inexistente: avisa que no se encontró (esc. 37)', async ({ page }) => {
    await page.goto(detail.commercialConditions(999))
    await expect(page.getByText('No encontramos la cotización que buscabas.')).toBeVisible()
    await expect(paymentField(page)).toHaveCount(0)
  })
})

test.describe('[DTC-229][CU-14.3] Aplicar condiciones comerciales: sin el rol EC', { tag: '@sprint3' }, () => {
  // Un test por usuario, cada uno con su sesión: ERP, JT, ER, AT y AS.
  for (const user of ['mrios', 'rsanchez', 'gtorres', 'lbenitez', 'wcastro'] as const) {
    test.describe(`usuario ${user}`, () => {
      test.use({ sessionUser: user })

      test('la pantalla de condiciones muestra Acceso denegado (esc. 38 y 39)', async ({ page }) => {
        await page.goto(detail.commercialConditions(8))
        await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
        await expect(paymentField(page)).toHaveCount(0)
      })
    })
  }
})
