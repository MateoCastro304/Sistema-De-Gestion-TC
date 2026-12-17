import { mkdtemp, open } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { FileChooser, Locator, Page } from '@playwright/test'
import { chooseOption, expect, row, rows, test, toast } from '../../support/fixtures'
import { ROUTES } from '../../support/routes'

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
