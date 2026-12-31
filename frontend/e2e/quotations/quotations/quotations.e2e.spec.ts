import type { Page } from '@playwright/test'
import { chooseOption, expect, test, toast } from '../../support/fixtures'
import { ROUTES, detail } from '../../support/routes'

/**
 * Registrar cotización (Sprint 3), para el Encargado de Cotización. Datos de
 * `requests.db.ts` y `quotations.db.ts`:
 *   - Solicitudes: COT-123 Pendiente (EDASA, pedido 4512, con 3 archivos) · COT-122 Pendiente sin pedido ni
 *     archivos · COT-121 y COT-120 En cotización · COT-119 Concretada · COT-115 Desestimada · COT-114 Pendiente asignada a dcastro.
 *   - Cotizaciones (el id sale del orden de la semilla): 1 = COT-121-1 Borrador de fpaz con un ítem y condición de
 *     pago · 2 = COT-120-1 Cotizado · 3 = COT-120-2 Borrador de fpaz con ítems y sin condición de pago ·
 *     7 = COT-116-1 Borrador de dcastro, sin ítems, única de su solicitud.
 *   - El valor del dólar que propone la API es $ 1.385,50 y el plazo propuesto, 7 días hábiles.
 *
 * Escenarios que no se prueban acá (ver `.claude/plans/HU-14/tests-front.md`): 6, 16 a 18, 20, 24 a 28, 34, 36 a 39,
 * 45 a 49, 51, 57 a 59 y 61: son de la API, o de otra HU.
 *
 * "Cancelar", "Salir" y eliminar llevan al detalle de la solicitud, que hace HU-13: acá solo se verifica la URL.
 * Para seguir en la misma sesión de mocks después de eso (un `page.goto` los vuelve a la semilla), `goInApp`
 * navega sin recargar.
 */

/** Navega dentro de la app sin recargar, para no perder lo que el test hizo en los mocks. */
async function goInApp(page: Page, path: string) {
  await page.evaluate((target) => {
    history.pushState({}, '', target)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)
}

/** Las llamadas a la API con ese método y esa ruta que hace la pantalla desde que se llama. */
function apiCalls(page: Page, method: string, pathPattern: RegExp) {
  const calls: string[] = []
  page.on('request', (request) => {
    if (request.method() === method && pathPattern.test(new URL(request.url()).pathname)) calls.push(request.url())
  })
  return calls
}

/** Simula el `502` del valor del dólar (ver `process-types.mocks.ts`). */
async function exchangeRateDown(page: Page) {
  await page.addInitScript(() => localStorage.setItem('castro-mock-exchange-rate-down', '1'))
}

const dialog = (page: Page) => page.getByRole('dialog')

/** Elige la moneda y confirma los datos generales de una cotización nueva. */
async function confirmGeneralData(page: Page, currency: RegExp = /Pesos \(ARS\)/) {
  await chooseOption(page.getByLabel('Moneda'), currency)
  await page.getByRole('button', { name: 'Confirmar datos generales' }).click()
}

test.describe('[DTC-1][CU-14] Registrar cotización: datos generales de una cotización nueva', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'fpaz' })

  test('crea la cotización de una solicitud Pendiente: queda en Borrador, con el EC como responsable, y la solicitud pasa a En cotización (esc. 1 y 2)', async ({ page }) => {
    await page.goto(detail.quote(123))
    await expect(page.getByRole('heading', { name: 'Cotizar COT-123' })).toBeVisible()
    await expect(page.getByText('Datos generales de la nueva cotización · EDASA')).toBeVisible()
    await expect(page.getByText('Al confirmarlos se crea la cotización en estado Borrador y la solicitud pasa a En cotización.')).toBeVisible()

    await confirmGeneralData(page)

    await expect(toast(page, 'Cotización COT-123-1 creada en Borrador. La solicitud pasó a En cotización.')).toBeVisible()
    await expect(page).toHaveURL(/\/cotizar\/borrador\/\d+$/)
    await expect(page.getByRole('heading', { name: 'COT-123-1' })).toBeVisible()
    await expect(page.getByText('Borrador', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Federico Paz').first()).toBeVisible()
    await expect(page.getByText('Todavía no hay ítems.').first()).toBeVisible()
    await expect(page.getByText('Sin observaciones.')).toBeVisible()
    await expect(page.getByText('En cotización', { exact: true })).toBeVisible()
  })

  test('cotizar una solicitud asignada a otro EC: avisa y quedás como responsable (esc. 3)', async ({ page }) => {
    await page.goto(detail.quote(114))
    await expect(
      page.getByText(/La solicitud está asignada a Daniel Castro\. Si la cotizás vos, quedás como responsable de la cotización y la solicitud sigue asignada a Daniel Castro\./),
    ).toBeVisible()

    await confirmGeneralData(page)

    await expect(toast(page, 'Cotización COT-114-1 creada en Borrador.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'COT-114-1' })).toBeVisible()
    await expect(page.getByText('Responsable', { exact: true })).toBeVisible()
    // El responsable es quien cotiza; la solicitud sigue asignada a Daniel Castro.
    await expect(page.getByText('Federico Paz').first()).toBeVisible()
    await expect(page.getByText('Daniel Castro').first()).toBeVisible()
  })

  test('segunda cotización de una solicitud En cotización: se numera con el siguiente número y la solicitud sigue En cotización (esc. 4)', async ({ page }) => {
    await page.goto(detail.quote(121))
    // Ya está En cotización: el aviso no dice que "pasó" a otro estado.
    await confirmGeneralData(page, /Dólares \(USD\)/)

    await expect(toast(page, 'Cotización COT-121-2 creada en Borrador.')).toBeVisible()
    await expect(toast(page, 'La solicitud pasó a En cotización.')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'COT-121-2' })).toBeVisible()
    await expect(page.getByText('En cotización', { exact: true })).toBeVisible()
  })

  test('el número de un borrador eliminado no se reutiliza (esc. 5 y 43)', async ({ page }) => {
    await page.goto(detail.quotationDraft(3))
    await expect(page.getByRole('heading', { name: 'COT-120-2' })).toBeVisible()
    await page.getByRole('button', { name: 'Eliminar borrador' }).click()
    await dialog(page).getByRole('button', { name: 'Eliminar borrador' }).click()
    await expect(page).toHaveURL(detail.request(120))

    await goInApp(page, detail.quote(120))
    await confirmGeneralData(page)
    await expect(toast(page, 'Cotización COT-120-3 creada en Borrador.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'COT-120-3' })).toBeVisible()
  })

  test('una solicitud Concretada no admite nuevas cotizaciones: solo el aviso, sin formulario ni alta (esc. 7)', async ({ page }) => {
    const posts = apiCalls(page, 'POST', /\/api\/quotations$/)
    await page.goto(detail.quote(119))

    await expect(page.getByText('La solicitud está cerrada: no admite nuevas cotizaciones.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Confirmar datos generales' })).toHaveCount(0)
    await expect(page.getByLabel('Moneda')).toHaveCount(0)
    await expect(page).toHaveURL(detail.quote(119))
    expect(posts).toHaveLength(0)
  })

  test('una solicitud Desestimada no admite nuevas cotizaciones: solo el aviso, sin formulario ni alta (esc. 8)', async ({ page }) => {
    const posts = apiCalls(page, 'POST', /\/api\/quotations$/)
    await page.goto(detail.quote(115))

    await expect(page.getByText('La solicitud está cerrada: no admite nuevas cotizaciones.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Confirmar datos generales' })).toHaveCount(0)
    await expect(page.getByLabel('Moneda')).toHaveCount(0)
    await expect(page).toHaveURL(detail.quote(115))
    expect(posts).toHaveLength(0)
  })

  test('datos generales vacíos: marca los campos y no crea la cotización (esc. 9, 10, 13 y 19)', async ({ page }) => {
    const posts = apiCalls(page, 'POST', /\/api\/quotations$/)
    await page.goto(detail.quote(123))
    await page.getByLabel('Valor del dólar').fill('')
    await page.getByLabel('Plazo de validez').fill('')
    await page.getByRole('button', { name: 'Confirmar datos generales' }).click()

    await expect(page.getByText('Elegí la moneda de la cotización')).toBeVisible()
    await expect(page.getByText('Ingresá el valor del dólar')).toBeVisible()
    await expect(page.getByText('Ingresá el plazo de validez')).toBeVisible()
    await expect(toast(page, 'Revisá los campos marcados: la cotización no se creó.')).toBeVisible()
    await expect(page).toHaveURL(detail.quote(123))
    expect(posts).toHaveLength(0)
  })

  test('valor del dólar y plazo inválidos: marca los campos y no crea la cotización (esc. 11, 12, 14, 15 y 19)', async ({ page }) => {
    const posts = apiCalls(page, 'POST', /\/api\/quotations$/)
    await page.goto(detail.quote(123))
    await chooseOption(page.getByLabel('Moneda'), /Pesos \(ARS\)/)
    const rate = page.getByLabel('Valor del dólar')
    const days = page.getByLabel('Plazo de validez')
    const confirm = page.getByRole('button', { name: 'Confirmar datos generales' })
    const rateMessage = 'El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)'
    const daysMessage = 'El plazo de validez tiene que ser un número entero de días hábiles mayor a 0'

    // Cero.
    await rate.fill('0')
    await days.fill('0')
    await confirm.click()
    await expect(page.getByText(rateMessage)).toBeVisible()
    await expect(page.getByText(daysMessage)).toBeVisible()

    // Tres decimales y plazo con decimales.
    await rate.fill('1385,555')
    await days.fill('7,5')
    await confirm.click()
    await expect(page.getByText(rateMessage)).toBeVisible()
    await expect(page.getByText(daysMessage)).toBeVisible()

    // Negativo y plazo negativo.
    await rate.fill('-5')
    await days.fill('-1')
    await confirm.click()
    await expect(page.getByText(rateMessage)).toBeVisible()
    await expect(page.getByText(daysMessage)).toBeVisible()

    // Más de 365 días hábiles (el mensaje no está en el contrato: se verifica que nombre el tope).
    await rate.fill('1385,50')
    await days.fill('366')
    await confirm.click()
    await expect(page.getByText(/365/).first()).toBeVisible()
    await expect(page.getByText(rateMessage)).toHaveCount(0)

    await expect(page).toHaveURL(detail.quote(123))
    expect(posts).toHaveLength(0)
  })

  // El ERP y el JT no tienen el rol EC: un test por usuario, cada uno con su sesión.
  for (const user of ['mrios', 'rsanchez'] as const) {
    test.describe(`sin el rol EC (${user})`, () => {
      test.use({ sessionUser: user })

      test('no se puede cotizar ni cargar un borrador: Acceso denegado (esc. 21, 28, 39, 48 y 60)', async ({ page }) => {
        await page.goto(detail.quote(123))
        await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
        await page.goto(detail.quotationDraft(1))
        await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
      })
    })
  }

  test('al cotizar se ven los datos y la documentación de la solicitud (esc. 62)', async ({ page }) => {
    await page.goto(detail.quote(123))
    const aside = page.getByRole('complementary')
    await expect(aside.getByText('COT-123', { exact: true })).toBeVisible()
    await expect(aside.getByText('19/11/2026')).toBeVisible()
    await expect(aside.getByText('EDASA')).toBeVisible()
    await expect(aside.getByText('Laura Gómez')).toBeVisible()
    await expect(aside.getByText('4512', { exact: true })).toBeVisible()
    await expect(aside.getByText('Federico Paz')).toBeVisible()
    await expect(aside.getByText('Eje de transmisión para la línea de envasado, según plano EDA-PL-1043.')).toBeVisible()
    await expect(aside.getByText('Pedido 4512.pdf')).toBeVisible()
    await expect(aside.getByText('EDA-PL-1043 Eje transmisión.pdf')).toBeVisible()
    await expect(aside.getByText('EDA-PL-1043 Eje transmisión.dwg')).toBeVisible()
    await expect(page.getByText('Sin documentación adjunta.')).toHaveCount(0)
  })

  test('solicitud sin número de pedido ni documentación: avisa y permite cargar (esc. 63)', async ({ page }) => {
    await page.goto(detail.quote(122))
    await expect(
      page.getByText('La solicitud no tiene número de pedido ni documentación adjunta. Podés cargar los datos generales igual.'),
    ).toBeVisible()
    await expect(page.getByRole('complementary').getByText('Sin número de pedido')).toBeVisible()
    await expect(page.getByRole('complementary').getByText('Sin documentación adjunta.')).toBeVisible()

    await confirmGeneralData(page)
    await expect(toast(page, 'Cotización COT-122-1 creada en Borrador.')).toBeVisible()
  })

  test('propone el valor del dólar de la API y 7 días hábiles, y se pueden cambiar (esc. 64)', async ({ page }) => {
    await page.goto(detail.quote(123))
    await expect(page.getByLabel('Valor del dólar')).toHaveValue('1.385,50')
    await expect(page.getByLabel('Plazo de validez')).toHaveValue('7')
    await expect(page.getByText(/Propuesto por la API externa/)).toBeVisible()
    await expect(page.getByText('Después no se puede cambiar.')).toBeVisible()

    await page.getByLabel('Valor del dólar').fill('1400')
    await page.getByLabel('Plazo de validez').fill('10')
    await page.getByLabel('Observaciones').fill('Entrega en planta')
    await confirmGeneralData(page, /Dólares \(USD\)/)

    await expect(page.getByRole('heading', { name: 'COT-123-1' })).toBeVisible()
    await expect(page.getByText('$ 1.400,00').first()).toBeVisible()
    await expect(page.getByText('10 días hábiles', { exact: true })).toBeVisible()
    await expect(page.getByText('Dólares (USD)').first()).toBeVisible()
    await expect(page.getByText('Entrega en planta')).toBeVisible()
  })

  test('sin el valor del dólar de la API, el campo queda vacío y avisa (esc. 65)', async ({ page }) => {
    await exchangeRateDown(page)
    await page.goto(detail.quote(123))
    await expect(page.getByLabel('Valor del dólar')).toHaveValue('')
    await expect(page.getByText('No se pudo obtener el valor del dólar de la API externa: ingresalo manualmente.')).toBeVisible()

    await confirmGeneralData(page)
    await expect(page.getByText('Ingresá el valor del dólar')).toBeVisible()

    await page.getByLabel('Valor del dólar').fill('1390,25')
    await page.getByRole('button', { name: 'Confirmar datos generales' }).click()
    await expect(toast(page, 'Cotización COT-123-1 creada en Borrador.')).toBeVisible()
  })

  test('cancelar antes de confirmar no crea la cotización (esc. 66)', async ({ page }) => {
    const posts = apiCalls(page, 'POST', /\/api\/quotations$/)
    await page.goto(detail.quote(123))
    await chooseOption(page.getByLabel('Moneda'), /Pesos \(ARS\)/)
    await page.getByRole('button', { name: 'Cancelar' }).click()

    await expect(page).toHaveURL(detail.request(123))
    expect(posts).toHaveLength(0)
  })
})

test.describe('[DTC-1][CU-14] Registrar cotización: carga del borrador', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'fpaz' })

  test('retomar un borrador con ítems muestra todo lo registrado (esc. 22)', async ({ page }) => {
    await page.goto(detail.quotationDraft(1))
    await expect(page.getByRole('heading', { name: 'COT-121-1' })).toBeVisible()
    await expect(page.getByText('Borrador', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('1 ítem')).toBeVisible()
    await expect(page.getByText('Camisa de bomba de extracción').first()).toBeVisible()

    await expect(page.getByRole('heading', { name: 'Datos generales' })).toBeVisible()
    await expect(page.getByText('Pesos (ARS)')).toBeVisible()
    await expect(page.getByText('$ 1.385,50')).toBeVisible()
    await expect(page.getByText('7 días hábiles', { exact: true })).toBeVisible()
    await expect(page.getByText('Federico Paz').first()).toBeVisible()

    await expect(page.getByRole('heading', { name: 'Condiciones comerciales' })).toBeVisible()
    await expect(page.getByText('Cheque a 60 días').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Solicitud COT-121' })).toBeVisible()
    await expect(page.getByText('P-4501 Camisa bomba.pdf')).toBeVisible()

    await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible()
    await expect(page.getByText('$ 117.282,00').first()).toBeVisible()
    await expect(page.getByText(/Si se emite hoy, vence el/)).toBeVisible()
  })

  test('salir de la carga deja la cotización en Borrador (esc. 23)', async ({ page }) => {
    await page.goto(detail.quotationDraft(1))
    await page.getByRole('button', { name: 'Salir' }).click()

    await expect(page).toHaveURL(detail.request(121))
    await expect(toast(page, 'La cotización COT-121-1 quedó en Borrador con todo lo registrado.')).toBeVisible()

    await goInApp(page, detail.quotationDraft(1))
    await expect(page.getByRole('heading', { name: 'COT-121-1' })).toBeVisible()
    await expect(page.getByText('Borrador', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Camisa de bomba de extracción').first()).toBeVisible()
  })

  test('modificar los datos generales de un borrador: la moneda no se edita, el número no cambia y los precios tampoco (esc. 29, 30, 33 y 40)', async ({ page }) => {
    await page.goto(detail.quotationDraft(7)) // Borrador de dcastro: cualquier EC lo modifica (D-73).
    await expect(page.getByRole('heading', { name: 'COT-116-1' })).toBeVisible()
    await page.getByRole('button', { name: 'Editar datos generales' }).click()

    const modal = dialog(page)
    await expect(modal.getByText('Estás modificando un borrador: los cambios no se registran en el historial.')).toBeVisible()
    await expect(modal.getByText('Dólares (USD)')).toBeVisible()
    await expect(modal.getByRole('combobox', { name: 'Moneda' })).toHaveCount(0)
    await modal.getByLabel('Valor del dólar').fill('1400')
    await modal.getByLabel('Plazo de validez').fill('10')
    await modal.getByLabel('Observaciones').fill('Entrega en planta')
    await modal.getByRole('button', { name: 'Guardar datos generales' }).click()

    await expect(toast(page, 'Datos generales actualizados. La cotización sigue siendo COT-116-1.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'COT-116-1' })).toBeVisible()
    await expect(page.getByText('$ 1.400,00')).toBeVisible()
    await expect(page.getByText('10 días hábiles', { exact: true })).toBeVisible()
    await expect(page.getByText('Entrega en planta')).toBeVisible()
    await expect(page.getByText('Dólares (USD)')).toBeVisible()
  })

  test('cambiar el valor del dólar de un borrador con ítems no cambia el precio final (esc. 33)', async ({ page }) => {
    await page.goto(detail.quotationDraft(1))
    await expect(page.getByText('$ 117.282,00').first()).toBeVisible()
    await page.getByRole('button', { name: 'Editar datos generales' }).click()
    await dialog(page).getByLabel('Valor del dólar').fill('2000')
    await dialog(page).getByRole('button', { name: 'Guardar datos generales' }).click()

    await expect(toast(page, 'Datos generales actualizados. La cotización sigue siendo COT-121-1.')).toBeVisible()
    await expect(page.getByText('$ 2.000,00').first()).toBeVisible()
    await expect(page.getByText('$ 117.282,00').first()).toBeVisible()
  })

  test('guardar los datos generales sin cambios no llama a la API ni avisa (esc. 31)', async ({ page }) => {
    const patches = apiCalls(page, 'PATCH', /\/api\/quotations\/\d+$/)
    await page.goto(detail.quotationDraft(1))
    await page.getByRole('button', { name: 'Editar datos generales' }).click()
    await dialog(page).getByRole('button', { name: 'Guardar datos generales' }).click()

    await expect(dialog(page)).toHaveCount(0)
    await expect(toast(page, /Datos generales actualizados/)).toHaveCount(0)
    expect(patches).toHaveLength(0)
  })

  test('datos generales inválidos al modificar: marca los campos y no guarda (esc. 32)', async ({ page }) => {
    const patches = apiCalls(page, 'PATCH', /\/api\/quotations\/\d+$/)
    await page.goto(detail.quotationDraft(1))
    await page.getByRole('button', { name: 'Editar datos generales' }).click()
    const modal = dialog(page)

    await modal.getByLabel('Valor del dólar').fill('0')
    await modal.getByLabel('Plazo de validez').fill('0')
    await modal.getByRole('button', { name: 'Guardar datos generales' }).click()
    await expect(modal.getByText('El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)')).toBeVisible()
    await expect(modal.getByText('El plazo de validez tiene que ser un número entero de días hábiles mayor a 0')).toBeVisible()

    await modal.getByLabel('Valor del dólar').fill('1385,555')
    await modal.getByLabel('Plazo de validez').fill('366')
    await modal.getByRole('button', { name: 'Guardar datos generales' }).click()
    await expect(modal.getByText('El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)')).toBeVisible()
    await expect(modal.getByText(/365/)).toBeVisible()

    await expect(modal).toBeVisible()
    expect(patches).toHaveLength(0)
  })

  test('una cotización emitida no ofrece modificar, eliminar ni emitir (esc. 35, 44 y 56)', async ({ page }) => {
    await page.goto(detail.quotationDraft(2)) // COT-120-1, Cotizado
    await expect(page.getByRole('heading', { name: 'COT-120-1' })).toBeVisible()
    await expect(page.getByText('Cotizado', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Editar datos generales' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Eliminar borrador' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Emitir cotización' })).toHaveCount(0)
  })

  test('eliminar el único borrador: la solicitud vuelve a Pendiente (esc. 41 y 40)', async ({ page }) => {
    await page.goto(detail.quotationDraft(7)) // COT-116-1, de dcastro: la elimina fpaz
    await page.getByRole('button', { name: 'Eliminar borrador' }).click()

    const modal = dialog(page)
    await expect(modal.getByText('Es la única cotización de la solicitud: la solicitud vuelve a Pendiente.')).toBeVisible()
    await expect(modal.getByText(/Se eliminan también sus ítems y el número no se vuelve a usar/)).toBeVisible()
    const reads = apiCalls(page, 'GET', /\/api\/quotations\/7$/)
    await modal.getByRole('button', { name: 'Eliminar borrador' }).click()

    await expect(toast(page, 'Borrador COT-116-1 eliminado. La solicitud volvió a Pendiente.')).toBeVisible()
    await expect(page).toHaveURL(detail.request(116))
    await expect(page.getByRole('heading', { name: 'Datos de la solicitud' })).toBeVisible()
    // El borrador ya no existe: no se lo vuelve a pedir.
    expect(reads).toHaveLength(0)
  })

  test('eliminar un borrador que no es el único: la solicitud sigue En cotización (esc. 42)', async ({ page }) => {
    await page.goto(detail.quotationDraft(3)) // COT-120-2; COT-120-1 está Cotizado
    await page.getByRole('button', { name: 'Eliminar borrador' }).click()

    const modal = dialog(page)
    await expect(modal.getByText('La solicitud sigue En cotización porque tiene otras cotizaciones.')).toBeVisible()
    await modal.getByRole('button', { name: 'Eliminar borrador' }).click()

    await expect(toast(page, 'Borrador COT-120-2 eliminado. La solicitud sigue En cotización.')).toBeVisible()
    await expect(page).toHaveURL(detail.request(120))
  })

  test('no confirmar la eliminación conserva el borrador (esc. 67)', async ({ page }) => {
    const deletes = apiCalls(page, 'DELETE', /\/api\/quotations\/\d+$/)
    await page.goto(detail.quotationDraft(1))
    await page.getByRole('button', { name: 'Eliminar borrador' }).click()
    await dialog(page).getByRole('button', { name: 'Cancelar' }).click()

    await expect(dialog(page)).toHaveCount(0)
    await expect(page).toHaveURL(detail.quotationDraft(1))
    await expect(page.getByRole('heading', { name: 'COT-121-1' })).toBeVisible()
    expect(deletes).toHaveLength(0)
  })

  test('emitir el viernes 20/11/2026 con 7 días hábiles: vence el martes 01/12/2026 y pasa a Cotizado (esc. 50 y 52)', async ({ page }) => {
    // Viernes 20/11/2026 al mediodía en Córdoba.
    await page.clock.setFixedTime(new Date('2026-11-20T12:00:00-03:00'))
    await page.goto(detail.quotationDraft(1))
    await page.getByRole('button', { name: 'Emitir cotización' }).click()

    const modal = dialog(page)
    await expect(modal.getByRole('heading', { name: 'Emitir cotización' })).toBeVisible()
    await expect(modal.getByText('Cotizado')).toBeVisible()
    await expect(modal.getByText('viernes 20/11/2026')).toBeVisible()
    await expect(modal.getByText(/martes 01\/12\/2026 · 7 días hábiles/)).toBeVisible()
    await modal.getByRole('button', { name: 'Confirmar emisión' }).click()

    await expect(toast(page, 'COT-121-1 emitida: pasó a Cotizado y vence el martes 01/12/2026.')).toBeVisible()
    await expect(page.getByText('Cotizado', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('viernes 20/11/2026').first()).toBeVisible()
    await expect(page.getByText('martes 01/12/2026').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Emitir cotización' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Editar datos generales' })).toHaveCount(0)
  })

  test('[DTC-318] al emitir se ofrece "Generar documento" y, al cerrar el PDF, queda el detalle', async ({ page }) => {
    await page.goto(detail.quotationDraft(1))
    await page.getByRole('button', { name: 'Emitir cotización' }).click()
    await dialog(page).getByRole('button', { name: 'Confirmar emisión' }).click()

    const form = page.getByRole('dialog', { name: 'Generar documento' })
    await expect(form).toBeVisible()
    await form.getByRole('radio', { name: /Discriminados/ }).check()
    await form.getByRole('button', { name: 'Generar PDF' }).click()
    const viewer = page.getByRole('dialog', { name: 'Documento COT-121-1' })
    await expect(viewer).toBeVisible()
    await viewer.getByRole('button', { name: 'Cerrar' }).click()

    await expect(page).toHaveURL(detail.quotation(1))
    await expect(page.getByRole('button', { name: 'Generar documento' })).toBeVisible()
  })

  test('[DTC-318] cancelar "Generar documento" deja la cotización emitida, y "Volver" no repite el detalle', async ({ page }) => {
    await page.goto(ROUTES.quotations)
    await page.getByText('COT-121-1').first().click()
    await page.getByRole('button', { name: 'Retomar' }).click()
    await page.getByRole('button', { name: 'Emitir cotización' }).click()
    await dialog(page).getByRole('button', { name: 'Confirmar emisión' }).click()
    await page.getByRole('dialog', { name: 'Generar documento' }).getByRole('button', { name: 'Cancelar' }).click()

    await expect(page).toHaveURL(detail.quotation(1))
    await expect(page.getByText('Cotizado', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Generar documento' })).toBeVisible()
    await page.getByRole('link', { name: 'Volver' }).click()
    await expect(page).toHaveURL(ROUTES.quotations)
  })

  test('emitir sin ítems no se permite (esc. 53 y 55)', async ({ page }) => {
    const issues = apiCalls(page, 'POST', /\/issue$/)
    await page.goto(detail.quotationDraft(7))
    await page.getByRole('button', { name: 'Emitir cotización' }).click()

    const modal = dialog(page)
    await expect(modal.getByRole('heading', { name: 'No se puede emitir' })).toBeVisible()
    await expect(modal.getByText('La cotización no tiene ítems. Agregá al menos uno para poder emitirla.')).toBeVisible()
    await modal.getByRole('button', { name: 'Entendido' }).click()

    await expect(dialog(page)).toHaveCount(0)
    await expect(page.getByText('Borrador', { exact: true }).first()).toBeVisible()
    expect(issues).toHaveLength(0)
  })

  test('emitir sin condición de pago no se permite y lo indica (esc. 54)', async ({ page }) => {
    await page.goto(detail.quotationDraft(3)) // COT-120-2: con ítems, sin condiciones comerciales
    await page.getByRole('button', { name: 'Emitir cotización' }).click()

    const modal = dialog(page)
    await expect(modal.getByRole('heading', { name: 'No se puede emitir' })).toBeVisible()
    await expect(
      modal.getByText('Registrá la condición de pago en las condiciones comerciales antes de emitir la cotización.'),
    ).toBeVisible()
    await modal.getByRole('button', { name: 'Volver' }).click()

    await expect(dialog(page)).toHaveCount(0)
    await expect(page.getByText('Borrador', { exact: true }).first()).toBeVisible()
  })

  test('no confirmar la emisión deja la cotización en Borrador (esc. 68)', async ({ page }) => {
    const issues = apiCalls(page, 'POST', /\/issue$/)
    await page.goto(detail.quotationDraft(1))
    await page.getByRole('button', { name: 'Emitir cotización' }).click()
    await dialog(page).getByRole('button', { name: 'Volver' }).click()

    await expect(dialog(page)).toHaveCount(0)
    await expect(page.getByText('Borrador', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Emitir cotización' })).toBeVisible()
    expect(issues).toHaveLength(0)
  })
})
