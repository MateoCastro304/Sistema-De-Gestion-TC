import { mkdtemp, open } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { FileChooser, Locator, Page } from '@playwright/test'
import { chooseOption, expect, row, rows, test, toast } from '../../support/fixtures'
import { detail, ROUTES } from '../../support/routes'

/**
 * Registrar solicitud de cotización (HU-13, solo para el Encargado de
 * Recepción). Datos de `requests.db.ts`: COT-123 a COT-108 (16
 * solicitudes); la próxima es COT-124. Encargados cliente activos: Laura Gómez
 * (EDASA) y Martín Pérez (OxyCAM); dado de baja: Carlos Díaz (EDASA).
 * Encargados de Cotización activos: Daniel Castro, Federico Paz y
 * Super Administrador (tiene todos los roles); dado de baja: Omar Giménez.
 *
 * Pantallas esperadas (las del prototipo, `defsSol`): listado "Solicitudes"
 * con "Buscar por cliente, fábrica, N.º de pedido o descripción" y
 * "+ Registrar solicitud"; alta "Registrar solicitud de cotización" con
 * "Encargado cliente", "Fecha de solicitud", "N.º de pedido o nota del
 * cliente", "Descripción del trabajo solicitado", "Encargado de cotización
 * asignado" y los cuatro grupos de documentación. "Confirmar" abre la
 * ventana "Confirmar solicitud" con "Confirmar registro".
 */

const NO_ACTIVE_ASSIGNEES_KEY = 'castro-mock-no-active-assignees'

/** Hoy en Córdoba, `AAAA-MM-DD` (el día que propone el formulario). */
function todayInCordoba(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Cordoba' }).format(new Date())
}

/** `AAAA-MM-DD` → `DD/MM/AAAA`, como lo muestra el listado. */
function shortDate(iso: string): string {
  const [year, month, day] = iso.split('-')
  return `${day}/${month}/${year}`
}

/** Un archivo en memoria para `setInputFiles`. */
function file(name: string, mimeType: string, content = 'contenido de prueba') {
  return { name, mimeType, buffer: Buffer.from(content) }
}

/** Abre el selector de archivos de un grupo y elige los archivos. */
async function chooseFiles(page: Page, button: Locator, files: Parameters<FileChooser['setFiles']>[0]) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button.click()])
  await chooser.setFiles(files)
}

/** Los botones de elegir archivos, uno por grupo, en el orden del formulario. */
const pdfButton = (page: Page) => page.getByRole('button', { name: /^Elegir archivo$/ })
const plansButton = (page: Page) => page.getByRole('button', { name: /^Elegir archivos$/ }).nth(0)
const photosButton = (page: Page) => page.getByRole('button', { name: /^Elegir archivos$/ }).nth(1)
const models3dButton = (page: Page) => page.getByRole('button', { name: /^Elegir archivos$/ }).nth(2)

/** Cuenta las confirmaciones de subida (`POST …/documents/<id>/confirm`) que responden 200. */
function countConfirmedUploads(page: Page) {
  const confirmed: string[] = []
  page.on('response', (response) => {
    if (
      response.request().method() === 'POST' &&
      /\/api\/quotation-requests\/\d+\/documents\/[^/]+\/confirm$/.test(response.url()) &&
      response.status() === 200
    ) {
      confirmed.push(response.url())
    }
  })
  return confirmed
}

/** Elige un encargado cliente en el buscador. */
async function chooseManager(page: Page, search: string, option: RegExp) {
  await page.getByLabel('Encargado cliente').fill(search)
  await page.getByRole('option', { name: option }).click()
}

/** Completa lo obligatorio: Laura Gómez, la descripción y Federico Paz. */
async function fillRequired(page: Page, description = 'Eje de transmisión según plano EDA-PL-2001.') {
  await chooseManager(page, 'Laura', /Laura Gómez/)
  await page.getByLabel('Descripción del trabajo solicitado').fill(description)
  await chooseOption(page.getByRole('combobox', { name: 'Encargado de cotización asignado' }), /Federico Paz/)
}

/** "Confirmar" del formulario y "Confirmar registro" de la ventana de revisión. */
async function submitAndConfirm(page: Page) {
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Confirmar solicitud' })
  await dialog.getByRole('button', { name: 'Confirmar registro' }).click()
  return dialog
}

test.describe('[DTC-2][CU-13] Registrar solicitud de cotización', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'mrios' })

  test('registra una solicitud con PDF y planos: avisa con el número, vuelve al listado y la ve Pendiente, asignada al encargado elegido', async ({
    page,
  }) => {
    const confirmed = countConfirmedUploads(page)
    await page.goto(ROUTES.newRequest)
    await expect(page.getByRole('heading', { name: 'Registrar solicitud de cotización' })).toBeVisible()
    // El formulario propone la fecha del día.
    await expect(page.getByLabel('Fecha de solicitud')).toHaveValue(todayInCordoba())

    await fillRequired(page)
    await page.getByLabel('N.º de pedido o nota del cliente').fill('PED-9001')
    await chooseFiles(page, pdfButton(page), [file('pedido-9001.pdf', 'application/pdf')])
    await chooseFiles(page, plansButton(page), [
      file('plano-eje.pdf', 'application/pdf'),
      file('plano-eje.dwg', 'application/acad'),
    ])
    await expect(page.getByText('pedido-9001.pdf')).toBeVisible()
    await expect(page.getByText('plano-eje.dwg')).toBeVisible()

    const dialog = await submitAndConfirm(page)
    await expect(dialog).toHaveCount(0)

    await expect(toast(page, 'Solicitud registrada correctamente. Número: COT-124.')).toBeVisible()
    await expect(page).toHaveURL(ROUTES.requests)
    const created = row(page, 'COT-124')
    await expect(created).toContainText('Laura Gómez')
    await expect(created).toContainText('EDASA')
    await expect(created).toContainText('Pendiente')
    await expect(created).toContainText('Federico Paz')
    await expect(created).toContainText(shortDate(todayInCordoba()))
    // Cada archivo se pide, se sube y se confirma después del alta.
    await expect.poll(() => confirmed.length).toBe(3)
  })

  test('registra sin N.º de pedido: la ventana de revisión lo dice y la solicitud queda registrada', async ({ page }) => {
    await page.goto(ROUTES.newRequest)
    await fillRequired(page)
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()

    const dialog = page.getByRole('dialog', { name: 'Confirmar solicitud' })
    await expect(dialog).toContainText('Sin número')
    await dialog.getByRole('button', { name: 'Confirmar registro' }).click()

    await expect(toast(page, /Solicitud registrada correctamente\. Número: COT-124\./)).toBeVisible()
    await expect(row(page, 'COT-124')).toBeVisible()
  })

  test('registra sin documentación: la ventana de revisión muestra los cuatro grupos sin archivos', async ({ page }) => {
    const confirmed = countConfirmedUploads(page)
    await page.goto(ROUTES.newRequest)
    await expect(page.getByText('Opcional. Podés registrar la solicitud sin archivos. Hasta 50 MB por archivo.')).toBeVisible()
    await fillRequired(page)
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()

    const dialog = page.getByRole('dialog', { name: 'Confirmar solicitud' })
    await expect(dialog.getByText('Sin archivos')).toHaveCount(4)
    await dialog.getByRole('button', { name: 'Confirmar registro' }).click()

    await expect(toast(page, /Solicitud registrada correctamente\. Número: COT-124\./)).toBeVisible()
    await expect(row(page, 'COT-124')).toBeVisible()
    expect(confirmed).toHaveLength(0)
  })

  test('registra con una fecha anterior a la propuesta', async ({ page }) => {
    await page.goto(ROUTES.newRequest)
    await fillRequired(page)
    await page.getByLabel('Fecha de solicitud').fill('2026-01-15')
    await submitAndConfirm(page)

    await expect(toast(page, /Solicitud registrada correctamente\. Número: COT-124\./)).toBeVisible()
    // El listado ordena por fecha descendente: con fecha 15/01/2026 la solicitud es la más antigua
    // y queda en la página 2 (hay más de 20), así que se la busca.
    await page
      .getByRole('searchbox', { name: 'Buscar por cliente, fábrica, N.º de pedido o descripción' })
      .fill('COT-124')
    await expect(row(page, 'COT-124')).toContainText('15/01/2026')
  })

  test('no registra con una fecha futura y lo marca en el campo', async ({ page }) => {
    await page.goto(ROUTES.newRequest)
    await fillRequired(page)
    await page.getByLabel('Fecha de solicitud').fill('2099-01-01')
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()

    await expect(page.getByText('La fecha de solicitud no puede ser futura')).toBeVisible()
    // El formulario sigue abierto, sin ventana de revisión, y no se registró nada.
    await expect(page).toHaveURL(ROUTES.newRequest)
    await expect(page.getByRole('dialog', { name: 'Confirmar solicitud' })).toHaveCount(0)
    await page.goto(ROUTES.requests)
    await expect(row(page, 'COT-124')).toHaveCount(0)
  })

  test('confirmar con los obligatorios vacíos marca los cuatro campos y no registra', async ({ page }) => {
    await page.goto(ROUTES.newRequest)
    await page.getByLabel('Fecha de solicitud').fill('')
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()

    await expect(page.getByText('Elegí el encargado cliente solicitante')).toBeVisible()
    await expect(page.getByText('Ingresá la fecha de solicitud')).toBeVisible()
    await expect(page.getByText('Describí el trabajo solicitado')).toBeVisible()
    await expect(page.getByText('Elegí el Encargado de Cotización al que se asigna')).toBeVisible()
    await expect(toast(page, 'Revisá los campos marcados.')).toBeVisible()
    await expect(page).toHaveURL(ROUTES.newRequest)
    await expect(page.getByRole('dialog', { name: 'Confirmar solicitud' })).toHaveCount(0)
  })

  test('un encargado cliente dado de baja no aparece en el buscador', async ({ page }) => {
    await page.goto(ROUTES.newRequest)
    const search = page.getByLabel('Encargado cliente')
    // Control: el buscador sí ofrece a los encargados activos.
    await search.fill('Gómez')
    await expect(page.getByRole('option', { name: /Laura Gómez/ })).toBeVisible()
    await search.fill('Martín')
    await expect(page.getByRole('option', { name: /Martín Pérez/ })).toBeVisible()

    await search.fill('Carlos')
    await expect(page.getByRole('option', { name: /Carlos Díaz/ })).toHaveCount(0)
    await search.fill('Díaz')
    await expect(page.getByRole('option', { name: /Carlos Díaz/ })).toHaveCount(0)
  })

  test('el desplegable de asignación ofrece solo a los Encargados de Cotización activos', async ({ page }) => {
    await page.goto(ROUTES.newRequest)
    await page.getByRole('combobox', { name: 'Encargado de cotización asignado' }).click()
    const options = page.getByRole('listbox').getByRole('option')
    await expect(options).toHaveCount(3)
    await expect(options.nth(0)).toContainText('Daniel Castro')
    await expect(options.nth(1)).toContainText('Federico Paz')
    await expect(options.nth(2)).toContainText('Super Administrador')
    await expect(page.getByRole('option', { name: /Omar Giménez/ })).toHaveCount(0)
  })

  test('cancelar con datos cargados pide confirmación y, al descartar, no registra', async ({ page }) => {
    await page.goto(ROUTES.newRequest)
    await page.getByLabel('Descripción del trabajo solicitado').fill('Pedido que se va a descartar')
    await page.getByRole('button', { name: 'Cancelar', exact: true }).click()

    const dialog = page.getByRole('dialog', { name: 'Cancelar solicitud' })
    await expect(dialog).toContainText('Se van a perder los datos y archivos cargados.')
    // "Seguir cargando" vuelve al formulario con lo cargado.
    await dialog.getByRole('button', { name: 'Seguir cargando' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByLabel('Descripción del trabajo solicitado')).toHaveValue('Pedido que se va a descartar')

    await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
    await page.getByRole('dialog', { name: 'Cancelar solicitud' }).getByRole('button', { name: 'Descartar' }).click()
    await expect(page).toHaveURL(ROUTES.requests)
    await expect(row(page, 'COT-123')).toBeVisible()
    await expect(row(page, 'COT-124')).toHaveCount(0)
  })

  test('sin Encargados de Cotización activos avisa y solo ofrece salir sin registrar', async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, '1'), NO_ACTIVE_ASSIGNEES_KEY)
    await page.goto(ROUTES.newRequest)

    await expect(
      page.getByText(
        'No hay ningún usuario activo con rol Encargado de Cotización: no es posible asignar la solicitud, así que no se puede registrar.',
      ),
    ).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Encargado de cotización asignado' })).toBeDisabled()

    await page.getByRole('button', { name: 'Salir sin registrar' }).click()
    await expect(page).toHaveURL(ROUTES.requests)
    await expect(toast(page, 'El registro se canceló: la solicitud no se registró.')).toBeVisible()
    await expect(row(page, 'COT-124')).toHaveCount(0)
  })

  test('registra con varios archivos de varios grupos: planos, foto de pieza patrón y diseño 3D', async ({ page }) => {
    const confirmed = countConfirmedUploads(page)
    await page.goto(ROUTES.newRequest)
    await fillRequired(page)
    await chooseFiles(page, plansButton(page), [
      file('plano-a.pdf', 'application/pdf'),
      file('plano-b.dwg', 'application/acad'),
    ])
    await chooseFiles(page, photosButton(page), [
      file('pieza.jpg', 'image/jpeg'),
      file('pieza-lateral.png', 'image/png'),
    ])
    await chooseFiles(page, models3dButton(page), [file('pieza.step', 'application/step')])
    for (const name of ['plano-a.pdf', 'plano-b.dwg', 'pieza.jpg', 'pieza-lateral.png', 'pieza.step']) {
      await expect(page.getByText(name)).toBeVisible()
    }

    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Confirmar solicitud' })
    await expect(dialog.getByText('2 archivos')).toHaveCount(2)
    await expect(dialog.getByText('1 archivo', { exact: true })).toHaveCount(1)
    await dialog.getByRole('button', { name: 'Confirmar registro' }).click()

    await expect(toast(page, /Solicitud registrada correctamente\. Número: COT-124\./)).toBeVisible()
    await expect.poll(() => confirmed.length).toBe(5)
  })

  test('un archivo con formato no permitido se rechaza en su grupo y se conservan los datos y los archivos válidos', async ({
    page,
  }) => {
    await page.goto(ROUTES.newRequest)
    await fillRequired(page, 'Descripción que no se tiene que perder')
    await chooseFiles(page, plansButton(page), [
      file('nota.doc', 'application/msword'),
      file('plano-valido.pdf', 'application/pdf'),
    ])

    await expect(
      page.getByText('El archivo «nota.doc» no tiene un formato permitido. Formatos admitidos: PDF, DWG o DXF.'),
    ).toBeVisible()
    await expect(page.getByText('plano-valido.pdf')).toBeVisible()
    await expect(page.getByText('nota.doc', { exact: true })).toHaveCount(0)
    await expect(page.getByLabel('Descripción del trabajo solicitado')).toHaveValue('Descripción que no se tiene que perder')
    await expect(page).toHaveURL(ROUTES.newRequest)
  })

  test('un archivo de más de 50 MB se rechaza en su grupo y se conservan los datos y los archivos válidos', async ({
    page,
  }) => {
    // Playwright no admite buffers de más de 50 MB: el archivo grande es un archivo temporal.
    const dir = await mkdtemp(join(tmpdir(), 'castro-e2e-'))
    const bigPath = join(dir, 'brida-grande.step')
    const handle = await open(bigPath, 'w')
    await handle.truncate(51 * 1024 * 1024)
    await handle.close()

    await page.goto(ROUTES.newRequest)
    await fillRequired(page, 'Descripción que no se tiene que perder')
    await chooseFiles(page, models3dButton(page), [file('brida-chica.step', 'application/step')])
    await chooseFiles(page, models3dButton(page), bigPath)

    await expect(page.getByText('«brida-grande.step» supera el tamaño máximo permitido: 50 MB por archivo.')).toBeVisible()
    await expect(page.getByText('brida-chica.step')).toBeVisible()
    await expect(page.getByLabel('Descripción del trabajo solicitado')).toHaveValue('Descripción que no se tiene que perder')
    await expect(page).toHaveURL(ROUTES.newRequest)
  })

  test('el listado muestra las solicitudes de la semilla y busca por cliente o descripción', async ({ page }) => {
    await page.goto(ROUTES.requests)
    await expect(page.getByRole('heading', { name: 'Solicitudes' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: '+ Registrar solicitud' }).first()).toBeVisible()
    // Las más nuevas primero.
    await expect(rows(page).first()).toContainText('COT-123')
    await expect(row(page, 'COT-123')).toContainText('Laura Gómez')
    await expect(row(page, 'COT-123')).toContainText('EDASA')
    await expect(row(page, 'COT-123')).toContainText('Pendiente')
    await expect(row(page, 'COT-121')).toContainText('Martín Pérez')
    await expect(row(page, 'COT-121')).toContainText('OxyCAM')

    const search = page.getByRole('searchbox', { name: 'Buscar por cliente, fábrica, N.º de pedido o descripción' })
    await search.fill('4512')
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'COT-123')).toBeVisible()

    await search.fill('camisa')
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'COT-121')).toBeVisible()
  })
})

test.describe('[DTC-2][CU-13] Solicitudes: permisos por rol', { tag: '@sprint3' }, () => {
  test.describe('Encargado de Cotización', () => {
    test.use({ sessionUser: 'fpaz' })

    test('ve el listado sin "Registrar" y no puede abrir el alta', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await expect(row(page, 'COT-123')).toBeVisible()
      await expect(page.getByRole('button', { name: /Registrar solicitud/ })).toHaveCount(0)

      await page.goto(ROUTES.newRequest)
      await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
    })
  })

  test.describe('otro rol', () => {
    test.use({ sessionUser: 'lbenitez' })

    test('el Administrativo Técnico ve acceso denegado en Solicitudes', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
    })
  })
})

/**
 * Consultar solicitudes de cotización (HU-67, CU-67). Datos de `requests.db.ts` y `quotations.db.ts`
 * (23 solicitudes, COT-98, COT-99 y COT-103 a COT-123; la próxima registrada es COT-124):
 *   - asignadas a fpaz (Federico Paz): 123, 122, 121, 120, 119, 117, 113, 112, 109, 108, 107; el resto,
 *     a dcastro (Daniel Castro). superadmin (EC y los demás roles) no tiene ninguna asignada.
 *   - COT-103 a COT-106: Pendientes, de dcastro, sin archivos ni cotizaciones, las más antiguas
 *     (02/09 a 24/09/2026). COT-106 Valeria Ortiz (Lácteos Sierras), COT-105 Sofía Herrera (EDASA),
 *     COT-104 Ricardo Molina (Agro Pampa), COT-103 Gustavo Ferreyra (Metalúrgica Tecnovial).
 *   - COT-99 (26/08/2026) y COT-98 (19/08/2026): Pendientes, de dcastro, sin archivos ni cotizaciones,
 *     de Martín Pérez (OxyCAM), pedidos OX-0871 y OX-0844. Son las más antiguas.
 *   - Por fecha descendente, la página 1 (20 filas) termina en COT-104; sin filtro la página 2 tiene COT-103,
 *     COT-99 y COT-98. Con la búsqueda "COT-1" (21 coincidencias) la página 2 tiene solo COT-103.
 *   - COT-123 Pendiente, con N.º de pedido 4512, PDF de la solicitud y dos planos. COT-122 Pendiente, sin
 *     pedido, sin archivos ni cotizaciones. COT-121 y COT-120 En cotización (COT-120-1 Cotizada y COT-120-2
 *     Borrador; COT-121-1 Borrador con ítems). COT-119 Concretada. COT-117 En cotización con su única
 *     cotización vencida (aviso "Ofertas vencidas"). COT-116 En cotización con un borrador sin ítems.
 *     COT-115 Desestimada por Daniel Castro el 08/10/2026.
 *   - Los ids de cotización siguen el orden de la semilla: COT-121-1 = 1, COT-120-1 = 2, COT-120-2 = 3.
 * Usuarios: EC con asignadas `fpaz`, EC sin asignadas `superadmin`, ERP `mrios`, sin acceso `rsanchez` (JT).
 */

const NO_QUOTATION_REQUESTS_KEY = 'castro-mock-no-quotation-requests'
const SEARCH_LABEL = 'Buscar por cliente, fábrica, N.º de pedido o descripción'

const searchBox = (page: Page) => page.getByRole('searchbox', { name: SEARCH_LABEL })
const onlyMine = (page: Page) => page.getByRole('checkbox', { name: 'Sólo las asignadas a mí' })

/** Un botón o enlace de acción de la pantalla de detalle, por su rótulo exacto. */
const action = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' }).or(page.getByRole('link', { name, exact: typeof name === 'string' })).first()

/** La primera aparición de un texto (algunos datos se repiten en el encabezado y en el cuerpo). */
const shown = (page: Page, text: string | RegExp) => page.getByText(text).first()

const viewerDialog = (page: Page) => page.getByRole('dialog')

test.describe('[DTC-252][CU-67] Consultar solicitudes', { tag: '@sprint4' }, () => {
  test.describe('Encargado de Cotización', () => {
    test.use({ sessionUser: 'fpaz' })

    test('el EC ve el listado con número, cliente (encargado y fábrica), descripción, fecha, estado y asignado', async ({
      page,
    }) => {
      await page.goto(ROUTES.requests)
      await expect(page.getByRole('heading', { name: 'Solicitudes' }).first()).toBeVisible()
      const cot123 = row(page, 'COT-123')
      await expect(cot123).toBeVisible()
      await expect(cot123).toContainText('Laura Gómez')
      await expect(cot123).toContainText('EDASA')
      await expect(cot123).toContainText('Eje de transmisión')
      await expect(cot123).toContainText('19/11/2026')
      await expect(cot123).toContainText('Pendiente')
      await expect(cot123).toContainText('Federico Paz')
      await expect(row(page, 'COT-121')).toContainText('En cotización')
      await expect(row(page, 'COT-119')).toContainText('Concretada')
    })
  })

  test.describe('Encargado de Recepción de Pedidos', () => {
    test.use({ sessionUser: 'mrios' })

    test('cada estado tiene su color en el listado', async ({ page }) => {
      await page.goto(ROUTES.requests)
      // Los del prototipo (`status-badge--*`): ámbar, azul, verde y gris.
      await expect(row(page, 'COT-123').getByText('Pendiente', { exact: true })).toHaveCSS('color', 'rgb(122, 90, 18)')
      await expect(row(page, 'COT-121').getByText('En cotización', { exact: true })).toHaveCSS('color', 'rgb(15, 52, 131)')
      await expect(row(page, 'COT-119').getByText('Concretada', { exact: true })).toHaveCSS('color', 'rgb(31, 122, 69)')
      await expect(row(page, 'COT-115').getByText('Desestimada', { exact: true })).toHaveCSS('color', 'rgb(85, 91, 102)')
    })

    test('el listado destaca el número, el cliente, la descripción y "Ver" como en el prototipo', async ({ page }) => {
      await page.goto(ROUTES.requests)
      const cot123 = row(page, 'COT-123')
      // Los del prototipo (`main--lista`): azul para el número y "Ver", texto oscuro para el resto.
      const number = cot123.getByText('COT-123', { exact: true })
      await expect(number).toHaveCSS('color', 'rgb(15, 52, 131)')
      await expect(number).toHaveCSS('font-size', '15px')
      await expect(number).toHaveCSS('font-weight', '800')

      const manager = cot123.getByText('Laura Gómez', { exact: true })
      await expect(manager).toHaveCSS('color', 'rgb(23, 38, 69)')
      await expect(manager).toHaveCSS('font-size', '15px')
      await expect(manager).toHaveCSS('font-weight', '700')

      const description = cot123.getByText('Eje de transmisión para la línea de envasado, según plano EDA-PL-1043.', {
        exact: true,
      })
      await expect(description).toHaveCSS('color', 'rgb(23, 38, 69)')
      await expect(description).toHaveCSS('font-size', '15.5px')
      await expect(description).toHaveCSS('font-weight', '600')

      const assignee = cot123.getByText('Federico Paz', { exact: true })
      await expect(assignee).toHaveCSS('color', 'rgb(23, 38, 69)')
      await expect(assignee).toHaveCSS('font-size', '14px')
      await expect(assignee).toHaveCSS('font-weight', '600')

      const view = cot123.getByRole('link', { name: 'Ver', exact: true })
      await expect(view).toHaveCSS('color', 'rgb(15, 52, 131)')
      await expect(view).toHaveCSS('background-color', 'rgb(238, 241, 247)')
      await expect(view).toHaveCSS('font-size', '13px')
    })

    test('el listado ordena por fecha de solicitud, de la más reciente a la más antigua', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await expect(row(page, 'COT-123')).toBeVisible()
      // Por fecha, no por número: COT-116 (16/11) va antes que COT-121 (13/11) y COT-120 (10/11).
      const expected = ['COT-123', 'COT-122', 'COT-116', 'COT-121', 'COT-120', 'COT-114']
      for (const [index, code] of expected.entries()) {
        await expect(rows(page).nth(index)).toContainText(code)
      }
      // COT-117 (27/10) es posterior a COT-119 (20/10) aunque su número sea menor.
      const order = await rows(page).allTextContents()
      const at = (code: string) => order.findIndex((text) => text.includes(code))
      expect(at('COT-117')).toBeGreaterThan(-1)
      expect(at('COT-117')).toBeLessThan(at('COT-119'))
      expect(at('COT-119')).toBeLessThan(at('COT-118'))
      expect(at('COT-118')).toBeLessThan(at('COT-115'))
    })

    test('buscar "COT-123" muestra solo esa solicitud', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await searchBox(page).fill('COT-123')
      await expect(rows(page)).toHaveCount(1)
      await expect(row(page, 'COT-123')).toBeVisible()
    })

    test('busca por el nombre de un encargado cliente', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await searchBox(page).fill('Valeria')
      await expect(rows(page)).toHaveCount(3)
      for (const code of ['COT-116', 'COT-110', 'COT-106']) {
        await expect(row(page, code)).toContainText('Valeria Ortiz')
      }
    })

    test('busca por el nombre de una fábrica', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await searchBox(page).fill('Tecnovial')
      await expect(rows(page)).toHaveCount(4)
      for (const code of ['COT-115', 'COT-112', 'COT-108', 'COT-103']) {
        await expect(row(page, code)).toContainText('Metalúrgica Tecnovial')
      }
    })

    test('la búsqueda no distingue mayúsculas ni acentos y se actualiza a medida que se escribe ("EJE", "transmision")', async ({
      page,
    }) => {
      await page.goto(ROUTES.requests)
      await expect(row(page, 'COT-122')).toBeVisible()

      // Sin pulsar Enter: la lista se acota al escribir.
      await searchBox(page).pressSequentially('EJE')
      await expect(row(page, 'COT-123')).toBeVisible()
      await expect(row(page, 'COT-122')).toHaveCount(0)

      await searchBox(page).fill('transmision')
      await expect(row(page, 'COT-123')).toBeVisible()
      await expect(row(page, 'COT-122')).toHaveCount(0)
    })

    test('sin coincidencias avisa y "Limpiar búsqueda" vuelve a mostrar todas', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await searchBox(page).fill('zzzzzz')
      await expect(page.getByText('No hay solicitudes que coincidan con la búsqueda.')).toBeVisible()
      await expect(row(page, 'COT-')).toHaveCount(0)

      await page.getByRole('button', { name: 'Limpiar búsqueda' }).click()
      await expect(searchBox(page)).toHaveValue('')
      await expect(row(page, 'COT-123')).toBeVisible()
      await expect(row(page, 'COT-107')).toBeVisible()
    })

    test('al pasar de página mantiene el orden y la búsqueda', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await searchBox(page).fill('COT-1')
      // "COT-1" coincide con 21 de las 23 (no con COT-99 ni COT-98). Sin filtro el pie diría "de 23":
      // esperar "de 21" asegura que la búsqueda ya se aplicó antes del clic.
      const pagination = page.getByRole('navigation', { name: 'Paginación' })
      await expect(page.getByText(/Mostrando\s+1–20\s+de\s+21/)).toBeVisible()
      await expect(rows(page).first()).toContainText('COT-123')
      await expect(row(page, 'COT-103')).toHaveCount(0)

      await pagination.getByRole('button', { name: 'Página siguiente' }).click()
      // La página 2 filtrada tiene solo COT-103; sin filtro tendría también COT-99 y COT-98.
      await expect(row(page, 'COT-103')).toBeVisible()
      await expect(rows(page)).toHaveCount(1)
      await expect(row(page, 'COT-99')).toHaveCount(0)
      await expect(row(page, 'COT-98')).toHaveCount(0)
      await expect(page.getByText(/Mostrando\s+21–21\s+de\s+21/)).toBeVisible()
      await expect(searchBox(page)).toHaveValue('COT-1')

      await pagination.getByRole('button', { name: 'Página anterior' }).click()
      await expect(rows(page).first()).toContainText('COT-123')
      await expect(row(page, 'COT-103')).toHaveCount(0)
      await expect(row(page, 'COT-99')).toHaveCount(0)
      await expect(row(page, 'COT-98')).toHaveCount(0)
      await expect(page.getByText(/Mostrando\s+1–20\s+de\s+21/)).toBeVisible()
      await expect(searchBox(page)).toHaveValue('COT-1')
    })

    test('sin solicitudes registradas lo informa y al ERP le ofrece registrar la primera', async ({ page }) => {
      await page.addInitScript((key) => localStorage.setItem(key, '1'), NO_QUOTATION_REQUESTS_KEY)
      await page.goto(ROUTES.requests)
      await expect(page.getByText('Todavía no hay solicitudes registradas.')).toBeVisible()
      await expect(page.getByText('Cuando registres la primera va a aparecer acá.')).toBeVisible()
      await expect(row(page, 'COT-')).toHaveCount(0)
      await expect(page.getByRole('button', { name: '+ Registrar solicitud' }).first()).toBeVisible()
    })
  })

  test.describe('Encargado de Cotización sin solicitudes registradas', () => {
    test.use({ sessionUser: 'fpaz' })

    test('el EC no ve la opción de registrar la primera', async ({ page }) => {
      await page.addInitScript((key) => localStorage.setItem(key, '1'), NO_QUOTATION_REQUESTS_KEY)
      await page.goto(ROUTES.requests)
      // Sin ninguna registrada no tiene asignadas: arranca con todas y ve el aviso de lista vacía.
      await expect(page.getByText('Todavía no hay solicitudes registradas.')).toBeVisible()
      await expect(row(page, 'COT-')).toHaveCount(0)
      await expect(page.getByRole('button', { name: /Registrar solicitud/ })).toHaveCount(0)
    })
  })
})

test.describe('[DTC-252][CU-67] Sólo las asignadas a mí', { tag: '@sprint4' }, () => {
  test.describe('EC con solicitudes asignadas', () => {
    test.use({ sessionUser: 'fpaz' })

    test('el EC con solicitudes asignadas arranca viendo solo las suyas y puede quitar el filtro', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await expect(onlyMine(page)).toBeChecked()
      await expect(row(page, 'COT-123')).toBeVisible()
      // COT-118 está asignada a Daniel Castro.
      await expect(row(page, 'COT-118')).toHaveCount(0)
      await expect(row(page, 'COT-114')).toHaveCount(0)

      await onlyMine(page).uncheck()
      await expect(row(page, 'COT-118')).toBeVisible()
      await expect(row(page, 'COT-114')).toBeVisible()
      await expect(row(page, 'COT-123')).toBeVisible()
    })

    test('la búsqueda se combina con el filtro de asignadas', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await expect(onlyMine(page)).toBeChecked()
      await searchBox(page).fill('Martín')
      // Martín Pérez (OxyCAM): las de Federico Paz, sin la COT-118 que es de Daniel Castro.
      for (const code of ['COT-121', 'COT-120', 'COT-119', 'COT-117']) {
        await expect(row(page, code)).toBeVisible()
      }
      await expect(row(page, 'COT-118')).toHaveCount(0)

      await onlyMine(page).uncheck()
      await expect(row(page, 'COT-118')).toBeVisible()
    })
  })

  test.describe('EC sin solicitudes asignadas', () => {
    test.use({ sessionUser: 'superadmin' })

    test('el EC sin solicitudes asignadas arranca viendo todas', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await expect(row(page, 'COT-123')).toBeVisible()
      await expect(row(page, 'COT-118')).toBeVisible()
      await expect(onlyMine(page)).not.toBeChecked()
    })
  })
})

test.describe('[DTC-252][CU-67] Ofertas vencidas', { tag: '@sprint4' }, () => {
  test.describe('Encargado de Cotización', () => {
    test.use({ sessionUser: 'fpaz' })

    test('el EC ve la etiqueta en el listado y el aviso en el detalle', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await expect(row(page, 'COT-117')).toContainText('Ofertas vencidas')
      await expect(row(page, 'COT-123')).not.toContainText('Ofertas vencidas')
      await expect(row(page, 'COT-120')).not.toContainText('Ofertas vencidas')

      await page.goto(detail.request(117))
      await expect(shown(page, /Todas las cotizaciones de esta solicitud vencieron hace \d+ días\./)).toBeVisible()
      await expect(shown(page, /Decidí si creás una nueva cotización o si la desestimás\./)).toBeVisible()

      await page.goto(detail.request(120))
      await expect(shown(page, /vencieron hace/)).toHaveCount(0)
    })
  })

  test.describe('Encargado de Recepción de Pedidos', () => {
    test.use({ sessionUser: 'mrios' })

    test('el ERP no ve la etiqueta ni el aviso', async ({ page }) => {
      await page.goto(ROUTES.requests)
      await expect(row(page, 'COT-117')).toBeVisible()
      await expect(page.getByText('Ofertas vencidas')).toHaveCount(0)

      await page.goto(detail.request(117))
      await expect(shown(page, /COT-117/)).toBeVisible()
      await expect(page.getByText(/vencieron hace/)).toHaveCount(0)
    })
  })
})

test.describe('[DTC-252][CU-67] Detalle de la solicitud', { tag: '@sprint4' }, () => {
  test.describe('Encargado de Cotización', () => {
    test.use({ sessionUser: 'fpaz' })

    test('al elegir una solicitud del listado abre su detalle con número, estado, fecha, N.º de pedido, asignado y descripción', async ({
      page,
    }) => {
      await page.goto(ROUTES.requests)
      await row(page, 'COT-123').click()
      await expect(page).toHaveURL(detail.request(123))

      // El título es "fábrica · descripción"; el número, el pedido, la fecha y el asignado van en el subtítulo.
      await expect(page.getByRole('heading', { name: /EDASA · Eje de transmisión/ }).first()).toBeVisible()
      await expect(shown(page, /COT-123 · Pedido 4512 · 19\/11\/2026 · asignada a Federico Paz/)).toBeVisible()
      await expect(shown(page, 'Pendiente')).toBeVisible()
      await expect(shown(page, '19/11/2026')).toBeVisible()
      await expect(page.getByText('N.º de pedido del cliente')).toBeVisible()
      await expect(shown(page, '4512')).toBeVisible()
      await expect(page.getByText('Encargado de cotización asignado')).toBeVisible()
      await expect(shown(page, 'Federico Paz')).toBeVisible()
      await expect(page.getByText('Descripción del trabajo solicitado')).toBeVisible()
      await expect(
        page.getByText('Eje de transmisión para la línea de envasado, según plano EDA-PL-1043.'),
      ).toBeVisible()
    })

    test('el recuadro "Cliente" muestra encargado, contacto, fábrica y código, rubro, CUIT y condición de pago', async ({
      page,
    }) => {
      await page.goto(detail.request(123))
      await expect(page.getByText('Cliente', { exact: true }).first()).toBeVisible()
      await expect(shown(page, 'Laura Gómez')).toBeVisible()
      await expect(shown(page, /compras@edasa\.com/)).toBeVisible()
      await expect(shown(page, /EDASA\s*·\s*EDA/)).toBeVisible()
      await expect(shown(page, 'Autopartes')).toBeVisible()
      await expect(shown(page, /30-?71234567-?1/)).toBeVisible()
      await expect(shown(page, '30 días fecha factura')).toBeVisible()
    })

    test('el EC no tiene el acceso "Ver encargado"', async ({ page }) => {
      await page.goto(detail.request(123))
      await expect(shown(page, 'Laura Gómez')).toBeVisible()
      await expect(page.getByText('Ver encargado')).toHaveCount(0)
    })

    test('la documentación se ve agrupada; un PDF y una foto se abren en el visor y un STEP se descarga', async ({
      page,
    }) => {
      await page.goto(detail.request(123))
      await expect(page.getByText('PDF de la solicitud')).toBeVisible()
      await expect(page.getByText('Planos', { exact: true }).first()).toBeVisible()
      await expect(page.getByText('Pedido 4512.pdf')).toBeVisible()
      await expect(page.getByText('EDA-PL-1043 Eje transmisión.pdf')).toBeVisible()
      await expect(page.getByText('EDA-PL-1043 Eje transmisión.dwg')).toBeVisible()

      // PDF de la solicitud: abre el visor.
      await page.getByText('Pedido 4512.pdf').first().click()
      await expect(viewerDialog(page)).toBeVisible()
      await expect(viewerDialog(page).getByText('Vista del PDF original.')).toBeVisible()
      await viewerDialog(page).getByRole('button', { name: 'Cerrar' }).click()
      await expect(viewerDialog(page)).toHaveCount(0)

      // Foto de pieza patrón: abre el visor de imagen.
      await page.goto(detail.request(120))
      await expect(page.getByText('Fotos de pieza patrón')).toBeVisible()
      await page.getByText('tapa-inspeccion.png').first().click()
      await expect(viewerDialog(page)).toBeVisible()
      await expect(viewerDialog(page).getByRole('img').first()).toBeVisible()
      await viewerDialog(page).getByRole('button', { name: 'Cerrar' }).click()
      await expect(viewerDialog(page)).toHaveCount(0)

      // Modelo 3D: se pide la descarga del original, con su nombre.
      await page.goto(detail.request(121))
      await page.getByText('P-4501 Camisa bomba.step').first().click()
      await expect(viewerDialog(page)).toBeVisible()
      const downloading = page.waitForEvent('download')
      await viewerDialog(page).getByRole('button', { name: 'Descargar original' }).click()
      const download = await downloading
      expect(download.suggestedFilename()).toBe('P-4501 Camisa bomba.step')
    })

    test('las cotizaciones muestran número, estado, responsable, ítems, precio final y vencimiento, y "Ver" abre la cotización', async ({
      page,
    }) => {
      await page.goto(detail.request(120))
      const emitted = row(page, 'COT-120-1')
      await expect(emitted).toBeVisible()
      await expect(emitted).toContainText(/Cotizad[ao]/)
      await expect(emitted).toContainText('Daniel Castro')
      await expect(emitted).toContainText('1 ítem')
      // 4 × (Acero 48 kg × 2.900 + galvanizado 60.000) + horas propias: 218.262,00.
      await expect(emitted).toContainText(/\$\s*218\.262,00/)
      await expect(emitted).toContainText(/vence/i)

      const draft = row(page, 'COT-120-2')
      await expect(draft).toContainText('Borrador')
      await expect(draft).toContainText('Federico Paz')
      await expect(draft).toContainText('1 ítem')

      await emitted.getByText('Ver', { exact: true }).click()
      // COT-120-1 es la segunda cotización de la semilla.
      await expect(page).toHaveURL(detail.quotation(2))
    })

    test('una cotización sin ítems dice "sin precio" y una sin emitir no muestra vencimiento', async ({ page }) => {
      await page.goto(detail.request(116))
      const withoutItems = row(page, 'COT-116-1')
      await expect(withoutItems).toContainText('sin precio')
      await expect(withoutItems).not.toContainText(/vence/i)

      await page.goto(detail.request(121))
      const notIssued = row(page, 'COT-121-1')
      await expect(notIssued).toContainText('1 ítem')
      await expect(notIssued).not.toContainText('sin precio')
      await expect(notIssued).not.toContainText(/vence/i)
    })

    test('sin documentación, N.º de pedido ni cotizaciones lo indica', async ({ page }) => {
      await page.goto(detail.request(122))
      await expect(page.getByRole('heading', { name: /Agro Pampa · Pedido por WhatsApp/ }).first()).toBeVisible()
      await expect(shown(page, /COT-122 · 18\/11\/2026 · asignada a Federico Paz/)).toBeVisible()
      await expect(page.getByText('Sin número')).toBeVisible()
      await expect(page.getByText('La solicitud no tiene planos, fotos ni modelos 3D.')).toBeVisible()
      await expect(
        page.getByText('Todavía no tiene cotizaciones. La primera se crea cuando un Encargado de Cotización la cotiza.'),
      ).toBeVisible()
    })

    test('el historial muestra los cambios de la solicitud y de sus cotizaciones, del más antiguo al más reciente', async ({
      page,
    }) => {
      await page.goto(detail.request(120))
      await expect(page.getByRole('heading', { name: 'Historial', exact: true })).toBeVisible()
      // La solicitud la registró Mónica (ERP); después, COT-120-1 y COT-120-2.
      const registered = page.getByRole('listitem').filter({ hasText: 'Mónica' }).first()
      const first = page.getByRole('listitem').filter({ hasText: 'COT-120-1' }).first()
      const second = page.getByRole('listitem').filter({ hasText: 'COT-120-2' }).first()
      await expect(registered).toBeVisible()
      await expect(first).toBeVisible()
      await expect(second).toBeVisible()
      const y = async (locator: typeof first) => (await locator.boundingBox())!.y
      expect(await y(registered)).toBeLessThan(await y(first))
      expect(await y(first)).toBeLessThan(await y(second))
    })

    test('una solicitud que no existe muestra que no se encontró', async ({ page }) => {
      await page.goto(detail.request(9999))
      await expect(page.getByText(/No se encontr/).first()).toBeVisible()
      // No se dibuja ninguna ficha de solicitud: ni subtítulo con el asignado ni cotizaciones.
      await expect(page.getByText(/asignada a /)).toHaveCount(0)
      await expect(page.getByText('Datos de la solicitud')).toHaveCount(0)
    })

    test('una URL con un identificador no válido muestra que no se encontró', async ({ page }) => {
      await page.goto(`${ROUTES.requests}/abc`)
      await expect(page.getByText(/No se encontr/).first()).toBeVisible()
    })
  })

  test.describe('Encargado de Recepción de Pedidos', () => {
    test.use({ sessionUser: 'mrios' })

    test('el ERP abre la ficha del encargado con "Ver encargado"', async ({ page }) => {
      await page.goto(detail.request(123))
      await expect(shown(page, 'Laura Gómez')).toBeVisible()
      await page.getByText('Ver encargado').click()
      // Laura Gómez: encargado 1 de la fábrica 1 (EDASA).
      await expect(page).toHaveURL(detail.customer(1, 1))
    })

    test('el ERP también ve el precio final de las cotizaciones', async ({ page }) => {
      await page.goto(detail.request(120))
      await expect(row(page, 'COT-120-1')).toContainText(/\$\s*218\.262,00/)
      await expect(row(page, 'COT-120-1')).not.toContainText('sin precio')
    })
  })
})

test.describe('[DTC-252][CU-67] Acciones según el estado', { tag: '@sprint4' }, () => {
  test.describe('Encargado de Cotización', () => {
    test.use({ sessionUser: 'fpaz' })

    test('una solicitud Concretada avisa que no admite nuevas cotizaciones y no ofrece acciones', async ({ page }) => {
      await page.goto(detail.request(119))
      await expect(
        page.getByText(
          'Solicitud concretada: todas sus cotizaciones están en un estado final y al menos una fue adjudicada. No admite nuevas cotizaciones.',
        ),
      ).toBeVisible()
      await expect(action(page, 'Cotizar')).toHaveCount(0)
      await expect(action(page, /Nueva cotización/)).toHaveCount(0)
      await expect(action(page, 'Desestimar')).toHaveCount(0)
    })

    test('una solicitud Desestimada muestra fecha, usuario y motivo, y no ofrece acciones', async ({ page }) => {
      await page.goto(detail.request(115))
      await expect(shown(page, /Solicitud desestimada el 08\/10\/2026/)).toBeVisible()
      await expect(shown(page, /por Daniel Castro/)).toBeVisible()
      await expect(shown(page, /Motivo: El cliente resolvió el trabajo por su cuenta\./)).toBeVisible()
      await expect(shown(page, /No admite nuevas cotizaciones/)).toBeVisible()
      await expect(action(page, 'Cotizar')).toHaveCount(0)
      await expect(action(page, /Nueva cotización/)).toHaveCount(0)
      await expect(action(page, 'Desestimar')).toHaveCount(0)
    })

    test('el EC ve "Cotizar" sin cotizaciones o "+ Nueva cotización" con cotizaciones, y "Desestimar" habilitado', async ({
      page,
    }) => {
      await page.goto(detail.request(123))
      await expect(action(page, 'Cotizar')).toBeVisible()
      await expect(action(page, /Nueva cotización/)).toHaveCount(0)
      await expect(action(page, 'Desestimar')).toBeVisible()
      await expect(action(page, 'Desestimar')).toBeEnabled()
      await expect(action(page, 'Modificar')).toHaveCount(0)

      await page.goto(detail.request(120))
      await expect(action(page, /Nueva cotización/)).toBeVisible()
      await expect(action(page, 'Cotizar')).toHaveCount(0)
      await expect(action(page, 'Desestimar')).toBeEnabled()
      await expect(action(page, 'Modificar')).toHaveCount(0)
    })
  })

  test.describe('Encargado de Recepción de Pedidos', () => {
    test.use({ sessionUser: 'mrios' })

    test('[DTC-318] el ERP no ve acciones: ni "Modificar" (a futuro), ni "Cotizar", ni "Desestimar"', async ({ page }) => {
      await page.goto(detail.request(123))
      await expect(page.getByRole('heading', { level: 1 })).toContainText('·')
      await expect(action(page, 'Modificar')).toHaveCount(0)
      await expect(page.getByText('A futuro')).toHaveCount(0)
      await expect(action(page, 'Cotizar')).toHaveCount(0)
      await expect(action(page, 'Desestimar')).toHaveCount(0)
      await expect(action(page, /Nueva cotización/)).toHaveCount(0)

      await page.goto(detail.request(120))
      await expect(page.getByRole('heading', { level: 1 })).toContainText('·')
      await expect(action(page, 'Modificar')).toHaveCount(0)
      await expect(action(page, /Nueva cotización/)).toHaveCount(0)
    })
  })
})

/**
 * Desestimar solicitud (HU-62, CU-62, solo el Encargado de Cotización). Datos de la semilla, con fechas
 * relativas a hoy (el reloj no se fija): COT-123 Pendiente sin cotizaciones; COT-121 con su único borrador
 * COT-121-1; COT-120 con COT-120-1 (Cotizada, vencimiento ya pasado) y el borrador COT-120-2; COT-117 con su
 * única cotización Vencida; COT-111 y COT-108 con una Cotizada vigente (COT-108-1 vence hoy); COT-118 con
 * COT-118-1 Adjudicado parcial y COT-118-2 Cotizada vigente.
 */
const DISMISSAL_FAILURE_KEY = 'castro-mock-dismissal-failure'
const FAILURE_TEXT = 'No se pudo desestimar la solicitud. No se guardó ningún cambio: intentá de nuevo.'
const REASON_REQUIRED = 'Ingresá el motivo de la desestimación'

const dismissDialog = (page: Page) => page.getByRole('dialog', { name: 'Desestimar solicitud' })
const confirmDismissal = (page: Page) => dismissDialog(page).getByRole('button', { name: 'Desestimar solicitud' })

/** Abre la confirmación desde el encabezado de la solicitud. */
async function openDismissal(page: Page, requestId: number) {
  await page.goto(detail.request(requestId))
  await action(page, 'Desestimar').click()
  await expect(dismissDialog(page)).toBeVisible()
}

/** Abre la confirmación, escribe el motivo y desestima. */
async function dismiss(page: Page, requestId: number, reason = 'El cliente canceló el pedido') {
  await openDismissal(page, requestId)
  await dismissDialog(page).getByLabel('Motivo').fill(reason)
  await confirmDismissal(page).click()
}

test.describe('[DTC-231][CU-62] Desestimar solicitud', { tag: '@sprint4' }, () => {
  test.use({ sessionUser: 'fpaz' })

  test('el EC desestima COT-123 (Pendiente): avisa, queda Desestimada con fecha, usuario y motivo, y sin acciones', async ({
    page,
  }) => {
    await dismiss(page, 123)

    await expect(toast(page, 'Solicitud COT-123 desestimada.')).toBeVisible()
    await expect(dismissDialog(page)).toHaveCount(0)
    await expect(shown(page, 'Desestimada')).toBeVisible()
    await expect(shown(page, new RegExp(`Solicitud desestimada el ${shortDate(todayInCordoba())}`))).toBeVisible()
    await expect(shown(page, /por Federico Paz/)).toBeVisible()
    await expect(shown(page, /Motivo: El cliente canceló el pedido/)).toBeVisible()
    await expect(action(page, 'Desestimar')).toHaveCount(0)
    await expect(action(page, 'Cotizar')).toHaveCount(0)
    await expect(action(page, /Nueva cotización/)).toHaveCount(0)
  })

  test('desestimar COT-121 elimina su borrador: el aviso lo nombra y ya no figura en Cotizaciones', async ({ page }) => {
    await page.goto(detail.request(121))
    await expect(row(page, 'COT-121-1')).toBeVisible()
    await action(page, 'Desestimar').click()
    await dismissDialog(page).getByLabel('Motivo').fill('El cliente ya no necesita la camisa')
    await confirmDismissal(page).click()

    await expect(toast(page, /Solicitud COT-121 desestimada\. Se eliminó el borrador COT-121-1\./)).toBeVisible()
    await expect(row(page, 'COT-121-1')).toHaveCount(0)
  })

  test('con todas las cotizaciones vencidas (COT-117) se desestima y COT-117-1 sigue Vencida', async ({ page }) => {
    await page.goto(detail.request(117))
    await expect(row(page, 'COT-117-1')).toContainText(/Vencid[ao]/)
    await action(page, 'Desestimar').click()
    await dismissDialog(page).getByLabel('Motivo').fill('El cliente no respondió la oferta')
    await confirmDismissal(page).click()

    await expect(toast(page, 'Solicitud COT-117 desestimada.')).toBeVisible()
    await expect(row(page, 'COT-117-1')).toContainText(/Vencid[ao]/)
  })

  test('sin motivo, o con solo espacios, marca "Ingresá el motivo de la desestimación" y no desestima', async ({ page }) => {
    await openDismissal(page, 123)
    await confirmDismissal(page).click()
    await expect(dismissDialog(page).getByText(REASON_REQUIRED)).toBeVisible()
    await expect(dismissDialog(page)).toBeVisible()

    await dismissDialog(page).getByLabel('Motivo').fill('   ')
    await confirmDismissal(page).click()
    await expect(dismissDialog(page).getByText(REASON_REQUIRED)).toBeVisible()
    await expect(toast(page, /desestimada\./)).toHaveCount(0)

    await dismissDialog(page).getByRole('button', { name: 'Cancelar' }).click()
    await expect(dismissDialog(page)).toHaveCount(0)
    await expect(shown(page, 'Pendiente')).toBeVisible()
    await expect(action(page, 'Desestimar')).toBeVisible()
  })

  test('la confirmación advierte que es definitiva y lista el borrador que se elimina y la vencida que se conserva (COT-120)', async ({
    page,
  }) => {
    await openDismissal(page, 120)
    const dialog = dismissDialog(page)
    await expect(dialog).toContainText('¿Seguro que querés desestimar la solicitud COT-120?')
    await expect(dialog).toContainText('La desestimación es definitiva')
    await expect(dialog).toContainText('COT-120-2 · Borrador')
    await expect(dialog).toContainText('Se elimina con sus ítems')
    // COT-120-1 es Cotizada con el vencimiento ya pasado: la confirmación la rotula como vencida.
    await expect(dialog).toContainText('COT-120-1 · Vencido')
    await expect(dialog).toContainText('Se conserva sin cambios')
    await expect(dialog).toContainText('Se elimina el borrador COT-120-2 y las piezas que existen sólo por sus ítems.')
    await expect(dialog.getByLabel('Motivo')).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeVisible()
    await expect(confirmDismissal(page)).toBeVisible()
  })

  test('una Cotizada cuyo vencimiento ya pasó no impide desestimar y se conserva como está (COT-120-1)', async ({ page }) => {
    await page.goto(detail.request(120))
    await action(page, 'Desestimar').click()
    await dismissDialog(page).getByLabel('Motivo').fill('El cliente compró en otro taller')
    await confirmDismissal(page).click()

    await expect(toast(page, /Solicitud COT-120 desestimada\. Se eliminó el borrador COT-120-2\./)).toBeVisible()
    await expect(row(page, 'COT-120-2')).toHaveCount(0)
    await expect(row(page, 'COT-120-1')).toBeVisible()
    await expect(row(page, 'COT-120-1')).toContainText(/Cotizad[ao]/)
  })

  test('"Cancelar" no cambia nada: la solicitud y su borrador quedan como estaban', async ({ page }) => {
    await openDismissal(page, 121)
    await dismissDialog(page).getByLabel('Motivo').fill('Motivo que no se registra')
    await dismissDialog(page).getByRole('button', { name: 'Cancelar' }).click()

    await expect(dismissDialog(page)).toHaveCount(0)
    await expect(toast(page, /desestimada\./)).toHaveCount(0)
    await expect(row(page, 'COT-121-1')).toBeVisible()
    await expect(shown(page, 'En cotización')).toBeVisible()
    await expect(action(page, 'Desestimar')).toBeVisible()
    await expect(page.getByText(/Solicitud desestimada el/)).toHaveCount(0)
  })

  test('si falla al registrar avisa que no se guardó ningún cambio, la solicitud queda igual y se puede reintentar', async ({
    page,
  }) => {
    await page.addInitScript((key) => localStorage.setItem(key, '1'), DISMISSAL_FAILURE_KEY)
    await page.goto(detail.request(123))
    await action(page, 'Desestimar').click()
    await dismissDialog(page).getByLabel('Motivo').fill('El cliente canceló el pedido')
    await confirmDismissal(page).click()

    await expect(toast(page, FAILURE_TEXT)).toBeVisible()
    await expect(page.getByText(/Solicitud desestimada el/)).toHaveCount(0)

    // Reintento: sin la falla, la misma confirmación desestima.
    await page.evaluate((key) => localStorage.removeItem(key), DISMISSAL_FAILURE_KEY)
    if ((await dismissDialog(page).count()) === 0) {
      await action(page, 'Desestimar').click()
      await dismissDialog(page).getByLabel('Motivo').fill('El cliente canceló el pedido')
    }
    await confirmDismissal(page).click()
    await expect(toast(page, 'Solicitud COT-123 desestimada.')).toBeVisible()
  })

  test('el historial suma "Desestimada" con el usuario, la fecha y el motivo', async ({ page }) => {
    await dismiss(page, 123, 'El cliente canceló el pedido')
    await expect(toast(page, 'Solicitud COT-123 desestimada.')).toBeVisible()

    await expect(page.getByRole('heading', { name: 'Historial', exact: true })).toBeVisible()
    const entry = page.getByRole('listitem').filter({ hasText: 'Desestimada' }).filter({ hasText: 'Federico Paz' }).first()
    await expect(entry).toBeVisible()
    await expect(entry).toContainText('El cliente canceló el pedido')
    await expect(entry).toContainText(shortDate(todayInCordoba()))
  })

  test('el historial ya no muestra la creación del borrador eliminado (COT-121-1)', async ({ page }) => {
    await page.goto(detail.request(121))
    // Control: antes de desestimar, el historial nombra al borrador.
    await expect(page.getByRole('listitem').filter({ hasText: 'COT-121-1' }).first()).toBeVisible()

    await action(page, 'Desestimar').click()
    await dismissDialog(page).getByLabel('Motivo').fill('El cliente ya no necesita la camisa')
    await confirmDismissal(page).click()
    await expect(toast(page, /Solicitud COT-121 desestimada\./)).toBeVisible()

    await expect(page.getByRole('listitem').filter({ hasText: 'COT-121-1' })).toHaveCount(0)
    await expect(page.getByRole('listitem').filter({ hasText: 'Desestimada' }).first()).toBeVisible()
  })

  test('el motivo admite hasta 500 caracteres: no deja escribir más y con 500 desestima', async ({ page }) => {
    await openDismissal(page, 123)
    const reason = dismissDialog(page).getByLabel('Motivo')
    await reason.fill('x'.repeat(501))
    await expect(reason).toHaveValue('x'.repeat(500))

    await confirmDismissal(page).click()
    await expect(toast(page, 'Solicitud COT-123 desestimada.')).toBeVisible()
  })
})

test.describe('[DTC-231][CU-62] No se puede desestimar', { tag: '@sprint4' }, () => {
  test.use({ sessionUser: 'fpaz' })

  const blockedDialog = (page: Page) => page.getByRole('dialog', { name: 'No se puede desestimar' })

  test('con una cotización Cotizada vigente (COT-111) lo informa con la cotización y "Entendido", sin pedir motivo', async ({
    page,
  }) => {
    await page.goto(detail.request(111))
    await action(page, 'Desestimar').click()

    const dialog = blockedDialog(page)
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('La solicitud COT-111 tiene cotizaciones vigentes. Se podrá cerrar cuando venzan.')
    await expect(dialog).toContainText('COT-111-1')
    await expect(dismissDialog(page)).toHaveCount(0)
    await expect(dialog.getByLabel('Motivo')).toHaveCount(0)

    await dialog.getByRole('button', { name: 'Entendido' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(toast(page, /desestimada\./)).toHaveCount(0)
    await expect(action(page, 'Desestimar')).toBeVisible()
  })

  test('con una adjudicada (COT-118: Adjudicado parcial y Cotizada vigente) explica el motivo y lista las dos cotizaciones', async ({
    page,
  }) => {
    await page.goto(detail.request(118))
    await action(page, 'Desestimar').click()

    const dialog = blockedDialog(page)
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('La solicitud COT-118 tiene cotizaciones adjudicadas')
    await expect(dialog).toContainText('el cliente aprobó un trabajo')
    await expect(dialog).toContainText('Se cierra como Concretada cuando todas sus cotizaciones lleguen a un estado final.')
    await expect(dialog).toContainText('COT-118-1')
    await expect(dialog).toContainText('COT-118-2')
    await expect(dialog.getByRole('button', { name: 'Entendido' })).toBeVisible()
    await expect(dialog.getByLabel('Motivo')).toHaveCount(0)
  })

  test('una Cotizada que vence hoy cuenta como vigente y bloquea (COT-108)', async ({ page }) => {
    await page.goto(detail.request(108))
    await action(page, 'Desestimar').click()

    const dialog = blockedDialog(page)
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('La solicitud COT-108 tiene cotizaciones vigentes')
    await expect(dialog).toContainText('COT-108-1')
    await expect(dismissDialog(page)).toHaveCount(0)
  })
})

test.describe('[DTC-252][CU-67] Acceso restringido', { tag: '@sprint4' }, () => {
  test.use({ sessionUser: 'rsanchez' })

  test('el Jefe de Taller ve acceso denegado en el listado', async ({ page }) => {
    await page.goto(ROUTES.requests)
    await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
    await expect(rows(page)).toHaveCount(0)
  })

  test('el Jefe de Taller ve acceso denegado en el detalle', async ({ page }) => {
    await page.goto(detail.request(123))
    await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
    await expect(page.getByText('Eje de transmisión para la línea de envasado')).toHaveCount(0)
  })
})
