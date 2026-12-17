import { writeFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { expect, row, test, toast } from '../../support/fixtures'
import { detail } from '../../support/routes'

/**
 * HU-23 · Registrar orden de compra (CU-23). Cotizaciones de la semilla (id interno):
 * 2 COT-120-1 (Cotizada, vencida por fecha), 1 COT-121-1 (Borrador), 6 COT-117-1 (Vencido),
 * 4 COT-119-1 (Adjudicado), 5 COT-118-1 (Adjudicado parcial), 10 COT-111-1 (Cotizada vigente,
 * 2 ítems), 11 COT-110-1 (3 ítems), 13 COT-109-1 (un conjunto), 14 COT-108-1 (vence hoy).
 */

const COT_111 = 10
const COT_110 = 11
const COT_109 = 13
const COT_108 = 14
const COT_120_VENCIDA = 2

// ── Fechas (los E2E no fijan el reloj: se calculan desde hoy en Córdoba) ──

const isoOf = (date: Date) => date.toISOString().slice(0, 10)

function todayInCordoba(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Cordoba' }).format(new Date())
}

function shiftBusinessDays(date: string, days: number): string {
  const current = new Date(`${date}T12:00:00.000Z`)
  const step = days < 0 ? -1 : 1
  let moved = 0
  while (moved < Math.abs(days)) {
    current.setUTCDate(current.getUTCDate() + step)
    const weekday = current.getUTCDay()
    if (weekday !== 0 && weekday !== 6) moved++
  }
  return isoOf(current)
}

function shiftDays(date: string, days: number): string {
  const current = new Date(`${date}T12:00:00.000Z`)
  current.setUTCDate(current.getUTCDate() + days)
  return isoOf(current)
}

/** `AAAA-MM-DD` → `dd/mm/aaaa`. */
const display = (iso: string) => iso.split('-').reverse().join('/')

const TODAY = todayInCordoba()
/** La semilla emite las Cotizadas de HU-23 hace 3 días hábiles. */
const ISSUED = shiftBusinessDays(TODAY, -3)

// ── Ayudas de pantalla ────────────────────────────────────────────────

const pdf = (name = 'orden.pdf') => ({ name, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 orden de compra') })

async function open(page: Page, quotationId: number) {
  await page.goto(detail.purchaseOrder(quotationId))
  await expect(page.getByRole('heading', { name: 'Registrar orden de compra' })).toBeVisible()
}

const numberField = (page: Page) => page.getByLabel(/N\.º de orden de compra/)
const dateField = (page: Page) => page.getByLabel('Fecha de la orden')
const notesField = (page: Page) => page.getByLabel('Observaciones')
const priceField = (page: Page, position: number) => page.getByLabel(`Precio pactado del ítem ${position}`)
const itemCheck = (page: Page, position: number) => page.getByRole('checkbox', { name: `Adjudicar el ítem ${position}` })
const registerButton = (page: Page) => page.getByRole('button', { name: 'Registrar orden de compra' })
const summary = (page: Page) => page.getByRole('dialog', { name: 'Registrar orden de compra' })

async function attachDocument(page: Page, name = 'orden.pdf') {
  await page.getByLabel('Adjuntar documento').setInputFiles(pdf(name))
  await expect(page.getByText(name)).toBeVisible()
}

/** Orden formal completa: número, documento y la fecha de hoy que propone la pantalla. */
async function fillFormal(page: Page, number = '4587') {
  await numberField(page).fill(number)
  await attachDocument(page)
}

async function confirmSummary(page: Page) {
  await summary(page).getByRole('button', { name: 'Registrar orden de compra' }).click()
}

const REVIEW_NOTICE = 'Revisá los datos marcados: la orden de compra no se registró.'
const PRICE_ERROR = 'Tiene que ser un número mayor a 0 (hasta dos decimales)'
const ADJUST_ERROR = 'Ajustaste un precio: las observaciones son obligatorias para justificarlo'
const DATE_ERROR = (issued: string) =>
  `La fecha es inválida: tiene que estar entre el ${display(issued)} (emisión de la cotización) y hoy`

test.describe('[DTC-10][CU-23] Registrar orden de compra', { tag: '@sprint4' }, () => {
  test.describe('con el Encargado de Recepción de Pedidos', () => {
    test.use({ sessionUser: 'mrios' })

    test('registra una orden formal con los dos ítems: total 135.800,00, aviso y vuelta al detalle', async ({ page }) => {
      await open(page, COT_111)
      await expect(dateField(page)).toHaveValue(TODAY)

      await fillFormal(page)
      await registerButton(page).click()
      await expect(summary(page)).toBeVisible()
      await confirmSummary(page)

      await expect(toast(page, /Orden de compra registrada\. COT-111-1 pasó a Adjudicado y se crearon las órdenes de trabajo OT-\d{4}, OT-\d{4}\./)).toBeVisible()
      await expect(page).toHaveURL(detail.quotation(COT_111))
    })

    test('una cotización que no está Cotizada no ofrece el formulario y va a su detalle (Borrador, Vencido, Adjudicado y Adjudicado parcial)', async ({
      page,
    }) => {
      for (const quotationId of [1, 6, 4, 5]) {
        await page.goto(detail.purchaseOrder(quotationId))
        await expect(page).toHaveURL(detail.quotation(quotationId))
        await expect(page.getByRole('button', { name: 'Registrar orden de compra' })).toHaveCount(0)
      }
    })

    test('adjudicación parcial: sin el ítem 2 el resumen dice "pasa a Adjudicado parcial" y avisa que el ítem 2 no podrá adjudicarse después', async ({
      page,
    }) => {
      await open(page, COT_110)
      await fillFormal(page)
      await itemCheck(page, 2).uncheck()
      await registerButton(page).click()

      const dialog = summary(page)
      await expect(dialog.getByText('COT-110-1 pasa a Adjudicado parcial')).toBeVisible()
      await expect(dialog.getByText(/Ítem 1, Ítem 3/)).toBeVisible()
      await expect(dialog.getByText(/Los ítems no seleccionados \(ítem 2\) no podrán adjudicarse después/)).toBeVisible()
      await confirmSummary(page)

      await expect(toast(page, /Orden de compra registrada\. COT-110-1 pasó a Adjudicado parcial y se crearon las órdenes de trabajo OT-\d{4}, OT-\d{4}\./)).toBeVisible()
      await expect(page).toHaveURL(detail.quotation(COT_110))
    })

    test('un conjunto se muestra como un solo ítem de primer nivel, sin filas para sus componentes', async ({ page }) => {
      await open(page, COT_109)
      await expect(page.getByText('Reductor de cinta completo')).toBeVisible()
      await expect(page.getByText(/conjunto con 2 componentes/)).toBeVisible()
      await expect(page.getByRole('checkbox', { name: /^Adjudicar el ítem/ })).toHaveCount(1)
      await expect(page.getByText('Carcasa', { exact: true })).toHaveCount(0)
    })

    test('sin ítems tildados avisa "Tiene que adjudicarse al menos un ítem" y no abre el resumen', async ({ page }) => {
      await open(page, COT_111)
      await fillFormal(page)
      await itemCheck(page, 1).uncheck()
      await itemCheck(page, 2).uncheck()
      await registerButton(page).click()

      await expect(page.getByText('Tiene que adjudicarse al menos un ítem').first()).toBeVisible()
      await expect(summary(page)).toHaveCount(0)
    })

    test('el precio pactado se precarga con el precio unitario cotizado, descuentos incluidos', async ({ page }) => {
      await open(page, COT_111)
      await expect(priceField(page, 1)).toHaveValue('87.300,00')
      await expect(priceField(page, 2)).toHaveValue('12.125,00')
      await expect(itemCheck(page, 1)).toBeChecked()
      await expect(itemCheck(page, 2)).toBeChecked()
    })

    test('ajusta el precio del ítem 2 a 12.000,00 con observaciones: total del ítem 48.000,00, de la orden 135.300,00 y se registra', async ({
      page,
    }) => {
      await open(page, COT_111)
      await fillFormal(page)
      await priceField(page, 2).fill('12.000,00')
      await expect(page.getByText(/48\.000,00/).first()).toBeVisible()
      await expect(page.getByText(/135\.300,00/).first()).toBeVisible()
      await expect(page.getByText('El ajuste queda en la orden de compra: no cambia la cotización ni su historial.')).toBeVisible()

      await notesField(page).fill('El cliente negoció un precio menor por la cantidad')
      await registerButton(page).click()
      await expect(summary(page).getByText(/135\.300,00/)).toBeVisible()
      await confirmSummary(page)

      await expect(toast(page, /Orden de compra registrada\. COT-111-1 pasó a Adjudicado/)).toBeVisible()
      await expect(page).toHaveURL(detail.quotation(COT_111))
    })

    test('precio ajustado sin observaciones, o con observaciones de solo espacios: "Ajustaste un precio…"', async ({ page }) => {
      await open(page, COT_111)
      await fillFormal(page)
      await priceField(page, 2).fill('12.000,00')

      await registerButton(page).click()
      await expect(page.getByText(ADJUST_ERROR).first()).toBeVisible()
      await expect(summary(page)).toHaveCount(0)

      await notesField(page).fill('   ')
      await registerButton(page).click()
      await expect(page.getByText(ADJUST_ERROR).first()).toBeVisible()
      await expect(summary(page)).toHaveCount(0)
    })

    for (const [title, value] of [
      ['cero', '0'],
      ['negativo', '-5'],
      ['con tres decimales', '12.000,123'],
    ] as const) {
      test(`precio pactado ${title}: "${PRICE_ERROR}"`, async ({ page }) => {
        await open(page, COT_111)
        await fillFormal(page)
        await priceField(page, 2).fill(value)
        await registerButton(page).click()

        await expect(page.getByText(PRICE_ERROR).first()).toBeVisible()
        await expect(summary(page)).toHaveCount(0)
      })
    }

    test('precio pactado vacío: "Ingresá el precio pactado"', async ({ page }) => {
      await open(page, COT_111)
      await fillFormal(page)
      await priceField(page, 2).fill('')
      await registerButton(page).click()

      await expect(page.getByText('Ingresá el precio pactado').first()).toBeVisible()
      await expect(summary(page)).toHaveCount(0)
    })

    test('orden informal: sin campo de número, con la referencia OCI-COT-111-1 en el formulario y en el resumen, y se registra sin documento', async ({
      page,
    }) => {
      await open(page, COT_111)
      await page.getByRole('button', { name: /^Informal$/ }).click()
      await expect(numberField(page)).toHaveCount(0)
      await expect(page.getByText('OCI-COT-111-1').first()).toBeVisible()

      await registerButton(page).click()
      await expect(summary(page).getByText(/Informal · OCI-COT-111-1/)).toBeVisible()
      await confirmSummary(page)

      await expect(toast(page, /Orden de compra registrada\. COT-111-1 pasó a Adjudicado/)).toBeVisible()
      await expect(page).toHaveURL(detail.quotation(COT_111))
    })

    test('orden informal con documento opcional: se registra', async ({ page }) => {
      await open(page, COT_111)
      await page.getByRole('button', { name: /^Informal$/ }).click()
      await attachDocument(page, 'whatsapp.pdf')
      await registerButton(page).click()
      await confirmSummary(page)

      await expect(toast(page, /Orden de compra registrada/)).toBeVisible()
      await expect(page).toHaveURL(detail.quotation(COT_111))
    })

    test('orden formal sin número: "Ingresá el número de la orden de compra"', async ({ page }) => {
      await open(page, COT_111)
      await attachDocument(page)
      await registerButton(page).click()

      await expect(page.getByText('Ingresá el número de la orden de compra')).toBeVisible()
      await expect(summary(page)).toHaveCount(0)
    })

    test('orden formal sin documento: "Adjuntá el documento de la orden de compra"', async ({ page }) => {
      await open(page, COT_111)
      await numberField(page).fill('4587')
      await registerButton(page).click()

      await expect(page.getByText('Adjuntá el documento de la orden de compra')).toBeVisible()
      await expect(summary(page)).toHaveCount(0)
    })

    test('sin fecha: "Ingresá la fecha de la orden de compra"', async ({ page }) => {
      await open(page, COT_111)
      await fillFormal(page)
      await dateField(page).fill('')
      await registerButton(page).click()

      await expect(page.getByText('Ingresá la fecha de la orden de compra')).toBeVisible()
      await expect(summary(page)).toHaveCount(0)
    })

    test('orden formal sin número, fecha ni documento: los tres mensajes y el aviso "Revisá los datos marcados"', async ({ page }) => {
      await open(page, COT_111)
      await dateField(page).fill('')
      await registerButton(page).click()

      await expect(page.getByText('Ingresá el número de la orden de compra')).toBeVisible()
      await expect(page.getByText('Ingresá la fecha de la orden de compra')).toBeVisible()
      await expect(page.getByText('Adjuntá el documento de la orden de compra')).toBeVisible()
      await expect(toast(page, REVIEW_NOTICE)).toBeVisible()
      await expect(summary(page)).toHaveCount(0)
    })

    test('el número no admite más de 60 caracteres y las observaciones más de 1000', async ({ page }) => {
      await open(page, COT_111)
      await numberField(page).fill('9'.repeat(70))
      await expect(numberField(page)).toHaveValue('9'.repeat(60))
      await notesField(page).fill('a'.repeat(1100))
      await expect(notesField(page)).toHaveValue('a'.repeat(1000))
    })

    test('fecha anterior a la emisión de la cotización: "La fecha es inválida: tiene que estar entre el …"', async ({ page }) => {
      await open(page, COT_111)
      await fillFormal(page)
      await dateField(page).fill(shiftDays(ISSUED, -1))
      await registerButton(page).click()

      await expect(page.getByText(DATE_ERROR(ISSUED)).first()).toBeVisible()
      await expect(summary(page)).toHaveCount(0)
    })

    test('fecha posterior a hoy: el mismo mensaje', async ({ page }) => {
      await open(page, COT_111)
      await fillFormal(page)
      await dateField(page).fill(shiftDays(TODAY, 1))
      await registerButton(page).click()

      await expect(page.getByText(DATE_ERROR(ISSUED)).first()).toBeVisible()
      await expect(summary(page)).toHaveCount(0)
    })

    test('fecha igual a la emisión de la cotización: se acepta', async ({ page }) => {
      await open(page, COT_111)
      await fillFormal(page)
      await dateField(page).fill(ISSUED)
      await registerButton(page).click()
      await expect(summary(page)).toBeVisible()
      await confirmSummary(page)

      await expect(toast(page, /Orden de compra registrada/)).toBeVisible()
      await expect(page).toHaveURL(detail.quotation(COT_111))
    })

    test('documento "orden.doc": formato no admitido, y se conservan los demás datos', async ({ page }) => {
      await open(page, COT_111)
      await numberField(page).fill('4587')
      await notesField(page).fill('Pedido por mail')
      await page.getByLabel('Adjuntar documento').setInputFiles({ name: 'orden.doc', mimeType: 'application/msword', buffer: Buffer.from('doc') })

      await expect(page.getByText('«orden.doc» no es un formato admitido: subí un PDF, XLSX, JPG o PNG.')).toBeVisible()
      await expect(numberField(page)).toHaveValue('4587')
      await expect(notesField(page)).toHaveValue('Pedido por mail')
    })

    test('documento de más de 50 MB: "«orden.pdf» pesa 62,4 MB: el máximo es 50 MB.", y se conservan los demás datos', async ({ page }, testInfo) => {
      // Playwright no acepta buffers de más de 50 MB: el archivo se escribe en disco.
      const bigFile = testInfo.outputPath('orden.pdf')
      writeFileSync(bigFile, Buffer.alloc(65_431_142))
      await open(page, COT_111)
      await numberField(page).fill('4587')
      await page.getByLabel('Adjuntar documento').setInputFiles(bigFile)

      await expect(page.getByText('«orden.pdf» pesa 62,4 MB: el máximo es 50 MB.')).toBeVisible()
      await expect(numberField(page)).toHaveValue('4587')
    })

    test('cotización Cotizada con el vencimiento ya pasado: "La cotización está vencida" y "Entendido" va al detalle', async ({ page }) => {
      await page.goto(detail.purchaseOrder(COT_120_VENCIDA))

      await expect(page.getByText('La cotización está vencida')).toBeVisible()
      await expect(page.getByText(/La oferta de COT-120-1 venció el jueves 26\/11\/2026/)).toBeVisible()
      await expect(
        page.getByText(/Si el cliente sigue interesado, el Encargado de Cotización puede recotizarla\./),
      ).toBeVisible()
      await page.getByRole('button', { name: 'Entendido' }).click()
      await expect(page).toHaveURL(detail.quotation(COT_120_VENCIDA))
    })

    test('cotización Cotizada que vence hoy: todavía muestra el formulario', async ({ page }) => {
      await open(page, COT_108)
      await expect(dateField(page)).toBeVisible()
      await expect(registerButton(page)).toBeVisible()
      await expect(page.getByText('La cotización está vencida')).toHaveCount(0)
    })

    test('"Registrar orden de compra" abre el resumen con orden, fecha, ítems, total y estado; la orden se registra recién al confirmar', async ({
      page,
    }) => {
      await open(page, COT_111)
      await fillFormal(page)
      await registerButton(page).click()

      const dialog = summary(page)
      await expect(dialog.getByText('Revisá el resumen antes de confirmar.')).toBeVisible()
      await expect(dialog.getByText('4587')).toBeVisible()
      await expect(dialog.getByText(display(TODAY))).toBeVisible()
      await expect(dialog.getByText('Ítem 1, Ítem 2')).toBeVisible()
      await expect(dialog.getByText(/135\.800,00/)).toBeVisible()
      await expect(dialog.getByText('COT-111-1 pasa a Adjudicado')).toBeVisible()
      await expect(dialog.getByText(/La orden de compra es única para esta cotización\./)).toBeVisible()
      await expect(dialog.getByText(/Los precios pactados no podrán modificarse\./)).toBeVisible()

      await expect(toast(page, /Orden de compra registrada/)).toHaveCount(0)
      await expect(page).toHaveURL(detail.purchaseOrder(COT_111))
    })

    test('"Cancelar" sin cambios va al detalle', async ({ page }) => {
      await open(page, COT_111)
      await page.getByRole('button', { name: 'Cancelar' }).click()
      await expect(page).toHaveURL(detail.quotation(COT_111))
    })

    test('"Cancelar" con cambios pregunta: "Seguir cargando" conserva los datos y "Salir" va al detalle sin registrar', async ({ page }) => {
      await open(page, COT_111)
      await numberField(page).fill('4587')
      await page.getByRole('button', { name: 'Cancelar' }).click()

      const dialog = page.getByRole('dialog', { name: 'Salir sin registrar' })
      await expect(dialog.getByText('Se descartan los datos cargados: la orden de compra no se registra y la cotización sigue en Cotizado.')).toBeVisible()
      await dialog.getByRole('button', { name: 'Seguir cargando' }).click()
      await expect(dialog).toHaveCount(0)
      await expect(numberField(page)).toHaveValue('4587')
      await expect(page).toHaveURL(detail.purchaseOrder(COT_111))

      await page.getByRole('button', { name: 'Cancelar' }).click()
      await page.getByRole('dialog', { name: 'Salir sin registrar' }).getByRole('button', { name: 'Salir' }).click()
      await expect(page).toHaveURL(detail.quotation(COT_111))
      await expect(toast(page, /Orden de compra registrada/)).toHaveCount(0)
    })

    test('si falla el registro avisa que no se guardó nada, conserva los datos y al reintentar se registra', async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('castro-mock-purchase-order-failure', '1'))
      await open(page, COT_111)
      await fillFormal(page)
      await notesField(page).fill('Observación de prueba')
      await registerButton(page).click()
      await confirmSummary(page)

      await expect(toast(page, 'No se pudo registrar la orden de compra. No se guardó ningún cambio: intentá de nuevo.')).toBeVisible()
      await expect(page).toHaveURL(detail.purchaseOrder(COT_111))
      await expect(numberField(page)).toHaveValue('4587')
      await expect(notesField(page)).toHaveValue('Observación de prueba')

      await page.evaluate(() => localStorage.removeItem('castro-mock-purchase-order-failure'))
      await registerButton(page).click()
      await confirmSummary(page)
      await expect(toast(page, /Orden de compra registrada/)).toBeVisible()
      await expect(page).toHaveURL(detail.quotation(COT_111))
    })

    test('la entrega pactada de cada ítem es la fecha de la orden más el plazo en días hábiles y cambia con la fecha', async ({ page }) => {
      await open(page, COT_111)
      const first = row(page, 'Buje de transportador')
      const second = row(page, 'Eje de transportador')

      await expect(first).toContainText(display(shiftBusinessDays(TODAY, 10)))
      await expect(second).toContainText(display(shiftBusinessDays(TODAY, 5)))

      await dateField(page).fill(ISSUED)
      await expect(first).toContainText(display(shiftBusinessDays(ISSUED, 10)))
      await expect(second).toContainText(display(shiftBusinessDays(ISSUED, 5)))
    })
  })

  test.describe('permisos', () => {
    test.describe('Encargado de Cotización', () => {
      test.use({ sessionUser: 'fpaz' })

      test('el EC abre la URL y ve "Acceso denegado"', async ({ page }) => {
        await page.goto(detail.purchaseOrder(COT_111))
        await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
        await expect(registerButton(page)).toHaveCount(0)
      })
    })

    for (const [user, role] of [
      ['rsanchez', 'JT'],
      ['lbenitez', 'AT'],
      ['gtorres', 'ER'],
      ['wcastro', 'AS'],
    ] as const) {
      test.describe(`${role} (${user})`, () => {
        test.use({ sessionUser: user })

        test(`el ${role} abre la URL y ve "Acceso denegado"`, async ({ page }) => {
          await page.goto(detail.purchaseOrder(COT_111))
          await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
          await expect(registerButton(page)).toHaveCount(0)
        })
      })
    }
  })
})
