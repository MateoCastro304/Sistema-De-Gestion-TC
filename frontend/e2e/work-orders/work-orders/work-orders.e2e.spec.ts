import type { Page } from '@playwright/test'
import { chooseOption, expect, row, rows, test, toast } from '../../support/fixtures'
import { detail, ROUTES } from '../../support/routes'

/**
 * Consultar órdenes de trabajo (HU-19, DTC-7, CU-19).
 *
 * Semilla de los mocks (`work-orders.db.ts`; fechas relativas a hoy, el reloj no se fija):
 *   OT-0001 Brida ciega 4" (COT-119-1, 6 u.)        Pendiente de compra de material
 *   OT-0002 Eje de transmisión Ø 40 × 320 mm (4 u.) Pendiente de construcción
 *   OT-0003 Eje cardánico (2 u.)                    En construcción, demorada
 *   OT-0004 Polea de transmisión / OT-0005 Engranaje recto: En construcción
 *   OT-0006 Acople flexible: Finalizado (se entregó tarde: conserva la marca)
 *   OT-0007 Tapa de rodamiento: Entregado
 *   OT-0008 Eje de bomba: Facturado · OT-0009 Brida de acople: Cancelado
 *   OT-0010 Buje de bronce según pieza patrón (COT-118-1): Material pedido
 * Por defecto la lista trae las ocho que no están facturadas ni canceladas.
 */

const ALL_OPEN = ['OT-0001', 'OT-0002', 'OT-0003', 'OT-0004', 'OT-0005', 'OT-0006', 'OT-0007', 'OT-0010']

const stateFilter = (page: Page) => page.getByRole('combobox', { name: 'Filtrar por estado' })
const orderSelect = (page: Page) => page.getByRole('combobox', { name: 'Orden' })
const searchBox = (page: Page) => page.getByRole('searchbox', { name: /^Buscar/ })
const indicator = (page: Page, label: RegExp) => page.getByRole('button', { name: label })

/** Los códigos de OT de las filas visibles, en el orden en que se muestran. */
async function codes(page: Page): Promise<string[]> {
  const texts = await rows(page).allInnerTexts()
  return texts.map((text) => /OT-\d{4,}/.exec(text)?.[0] ?? '')
}

async function expectCodes(page: Page, expected: string[]) {
  await expect(rows(page)).toHaveCount(expected.length)
  expect([...(await codes(page))].sort()).toEqual([...expected].sort())
}

/** La primera vez que la app pide un recurso de `/work-orders`, su JSON. */
function workOrdersResponse(page: Page, path: RegExp) {
  return page.waitForResponse((r) => path.test(new URL(r.url()).pathname) && r.request().method() === 'GET')
}

const ECONOMIC = /price|discount|cost|precio|descuento|costo/i

test.describe('[DTC-7][CU-19] Consultar órdenes de trabajo', { tag: '@sprint4' }, () => {
  test.use({ sessionUser: 'rsanchez' })

  test('sin filtros muestra las que no están facturadas ni canceladas, de la más reciente a la más antigua', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await expect(page.getByRole('heading', { name: 'Órdenes de trabajo' }).first()).toBeVisible()
    await expectCodes(page, ALL_OPEN)
    await expect(page.getByText('OT-0008')).toHaveCount(0)
    await expect(page.getByText('OT-0009')).toHaveCount(0)
    // La de COT-118-1 es la más nueva; las de COT-119-1 comparten alta y van por número, de mayor a menor.
    expect(await codes(page)).toEqual([
      'OT-0010', 'OT-0007', 'OT-0006', 'OT-0005', 'OT-0004', 'OT-0003', 'OT-0002', 'OT-0001',
    ])
  })

  test('cada fila muestra N.º de OT, cotización, descripción, cantidad, estado, entrega pactada y "Ver"', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    for (const header of ['N.º', 'Cotización', 'Descripción', 'Cant.', 'Estado', 'Entrega pactada']) {
      await expect(page.getByText(header, { exact: true }).first()).toBeVisible()
    }
    const first = row(page, 'OT-0001')
    await expect(first).toContainText('COT-119-1')
    await expect(first).toContainText('Brida ciega 4"')
    await expect(first).toContainText('6')
    await expect(first).toContainText('Pendiente de compra de material')
    await expect(first.getByRole('link', { name: /^Ver/ })).toBeVisible()
    await expect(row(page, 'OT-0010')).toContainText('COT-118-1')
    await expect(row(page, 'OT-0010')).toContainText('Material pedido')
  })

  test('filtra por En construcción', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await chooseOption(stateFilter(page), /^En construcción$/)
    await expectCodes(page, ['OT-0003', 'OT-0004', 'OT-0005'])
  })

  test('filtrando por Facturado muestra las facturadas', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await chooseOption(stateFilter(page), /^Facturado$/)
    await expectCodes(page, ['OT-0008'])
    await expect(row(page, 'OT-0008')).toContainText('Eje de bomba')
  })

  test('filtrando por Cancelado muestra las canceladas', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await chooseOption(stateFilter(page), /^Cancelado$/)
    await expectCodes(page, ['OT-0009'])
    await expect(row(page, 'OT-0009')).toContainText('Brida de acople')
  })

  test('el filtro de estado ofrece "En curso", "Demoradas" y los ocho estados', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await stateFilter(page).click()
    const options = page.getByRole('listbox').getByRole('option')
    await expect(options).toHaveText([
      'En curso',
      'Demoradas',
      'Pendiente de compra de material',
      'Material pedido',
      'Pendiente de construcción',
      'En construcción',
      'Finalizado',
      'Entregado',
      'Facturado',
      'Cancelado',
    ])
  })

  test('busca por descripción en forma parcial y sin distinguir mayúsculas ("eje")', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await searchBox(page).fill('eje')
    await expectCodes(page, ['OT-0002', 'OT-0003'])
    await searchBox(page).fill('EJE')
    await expectCodes(page, ['OT-0002', 'OT-0003'])
  })

  test('la búsqueda no distingue acentos ("transmision")', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await searchBox(page).fill('transmision')
    // "Eje de transmisión" y "Polea de transmisión".
    await expectCodes(page, ['OT-0002', 'OT-0004'])
  })

  test('combina estado Pendiente de construcción y descripción "eje"', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await chooseOption(stateFilter(page), /^Pendiente de construcción$/)
    await searchBox(page).fill('eje')
    await expectCodes(page, ['OT-0002'])
  })

  test('sin resultados avisa "No hay órdenes de trabajo para esos filtros." y "Limpiar filtros" los limpia', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await searchBox(page).fill('zzzz')
    await expect(page.getByText('No hay órdenes de trabajo para esos filtros.')).toBeVisible()
    // La variante clásica de la tabla muestra el aviso dentro de una fila: se verifica que no queda ninguna OT.
    await expect(page.getByText(/OT-\d{4}/)).toHaveCount(0)
    await page.getByRole('button', { name: 'Limpiar filtros' }).first().click()
    await expectCodes(page, ALL_OPEN)
    await expect(searchBox(page)).toHaveValue('')
  })

  test('"Más antiguas primero" invierte el orden', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await chooseOption(orderSelect(page), 'Más antiguas primero')
    await expect(rows(page)).toHaveCount(ALL_OPEN.length)
    expect(await codes(page)).toEqual([
      'OT-0001', 'OT-0002', 'OT-0003', 'OT-0004', 'OT-0005', 'OT-0006', 'OT-0007', 'OT-0010',
    ])
  })

  test('una OT demorada muestra "Demorada · N días de atraso", conserva su estado y su detalle avisa la demora con su estado real', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    const late = row(page, 'OT-0003')
    await expect(late).toContainText('En construcción')
    await expect(late).toContainText(/Demorada · \d+ días?/)
    // Las que no vencieron no llevan la marca.
    await expect(row(page, 'OT-0004')).not.toContainText('Demorada')

    await late.getByRole('link', { name: /^Ver/ }).click()
    await expect(page.getByRole('heading', { name: 'OT-0003' }).first()).toBeVisible()
    await expect(page.getByText(/Demorada · \d+ días? de atraso/).first()).toBeVisible()
    await expect(
      page.getByText(
        /La fecha de entrega pactada \(.+\) ya pasó: el trabajo lleva \d+ días? de atraso\. Sigue En construcción hasta que se registre su finalización\./,
      ),
    ).toBeVisible()
  })

  test('una OT Finalizada que se entregó tarde no se muestra como demorada', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await expect(row(page, 'OT-0006')).toContainText('Finalizado')
    await expect(row(page, 'OT-0006')).not.toContainText('Demorada')

    await row(page, 'OT-0006').getByRole('link', { name: /^Ver/ }).click()
    await expect(page.getByRole('heading', { name: 'OT-0006' }).first()).toBeVisible()
    await expect(page.getByText(/Demorada/)).toHaveCount(0)
    await expect(page.getByText(/ya pasó: el trabajo lleva/)).toHaveCount(0)
  })

  test('muestra los indicadores Por comprar material, Por construir, En construcción y Demorados', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await expect(indicator(page, /Por comprar material/)).toContainText('1')
    await expect(indicator(page, /Por construir/)).toContainText('1')
    await expect(indicator(page, /En construcción/)).toContainText('3')
    await expect(indicator(page, /Demorados/)).toContainText('1')
  })

  test('los indicadores no cambian al filtrar', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await chooseOption(stateFilter(page), /^Facturado$/)
    await searchBox(page).fill('eje')
    await expectCodes(page, ['OT-0008'])
    await expect(indicator(page, /Por comprar material/)).toContainText('1')
    await expect(indicator(page, /Por construir/)).toContainText('1')
    await expect(indicator(page, /En construcción/)).toContainText('3')
    await expect(indicator(page, /Demorados/)).toContainText('1')
  })

  test('"Demoradas" muestra solo las demoradas en curso', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await chooseOption(stateFilter(page), /^Demoradas$/)
    // OT-0006 conserva la marca pero está Finalizada: no cuenta.
    await expectCodes(page, ['OT-0003'])
  })

  test('"Ver" abre el detalle con sus datos, la hoja de ruta, plano y archivos e historial', async ({ page }) => {
    await page.goto(ROUTES.workOrders)
    await row(page, 'OT-0001').getByRole('link', { name: /^Ver/ }).click()
    await expect(page).toHaveURL(/\/ordenes-de-trabajo\/\d+$/)
    await expect(page.getByRole('heading', { name: 'OT-0001' }).first()).toBeVisible()
    await expect(page.getByText('COT-119-1').first()).toBeVisible()
    await expect(page.getByText('Brida ciega 4"').first()).toBeVisible()
    await expect(page.getByText('Pendiente de compra de material').first()).toBeVisible()

    await expect(page.getByRole('heading', { name: 'Hoja de ruta' })).toBeVisible()
    await expect(page.getByText('Torneado de caras').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Plano y archivos' })).toBeVisible()
    await expect(page.getByText('P-450 rev A Brida ciega.pdf').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Historial' })).toBeVisible()
  })

  test('el detalle ofrece las acciones de su estado "A futuro", que avisan que son del próximo sprint', async ({ page }) => {
    await page.goto(detail.workOrder(1))
    await page.getByRole('button', { name: /Registrar compra de material/ }).click()
    await expect(toast(page, 'Registrar compra de material (CU-25) es del próximo sprint.')).toBeVisible()

    await page.goto(detail.workOrder(3))
    await page.getByRole('button', { name: /Registrar finalización/ }).click()
    await expect(toast(page, 'Registrar finalización (CU-30) es del próximo sprint.')).toBeVisible()
  })

  test('la lista no muestra ni recibe precios, descuentos, costos ni precio pactado', async ({ page }) => {
    const response = workOrdersResponse(page, /\/api\/work-orders$/)
    await page.goto(ROUTES.workOrders)
    const body = JSON.stringify(await (await response).json())
    expect(body).not.toMatch(ECONOMIC)
    await expect(rows(page)).toHaveCount(ALL_OPEN.length)
    await expect(page.getByText(/Precio pactado|Descuento|Costo/)).toHaveCount(0)
  })

  test('el detalle no muestra ni recibe importes', async ({ page }) => {
    const response = workOrdersResponse(page, /\/api\/work-orders\/\d+$/)
    await page.goto(detail.workOrder(1))
    const body = JSON.stringify(await (await response).json())
    expect(body).not.toMatch(ECONOMIC)
    await expect(page.getByRole('heading', { name: 'Hoja de ruta' })).toBeVisible()
    await expect(page.getByText(/Precio pactado|Descuento|Costo/)).toHaveCount(0)
  })

  test('en celular, la acción "A futuro" entra entera en el encabezado', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(detail.workOrder(1))
    const action = page.getByRole('button', { name: /Registrar compra de material/ })
    await expect(action).toBeVisible()
    expect(await action.evaluate((button) => button.scrollWidth - button.clientWidth)).toBeLessThanOrEqual(0)
    const box = (await action.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
  })

  test('el detalle de una OT inexistente avisa que no existe', async ({ page }) => {
    await page.goto(detail.workOrder(9999))
    await expect(page.getByText(/no (existe|se encontr)/i).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: /^OT-\d+/ })).toHaveCount(0)
  })
})

test.describe('[DTC-7][CU-19] Acceso a las órdenes de trabajo', { tag: '@sprint4' }, () => {
  test.describe('Jefe de Taller', () => {
    test.use({ sessionUser: 'rsanchez' })

    test('entra a Órdenes de trabajo desde el menú y es su pantalla de inicio', async ({ page }) => {
      await page.goto(ROUTES.home)
      await expect(page).toHaveURL(ROUTES.workOrders)
      await expect(page.getByRole('heading', { name: 'Órdenes de trabajo' }).first()).toBeVisible()

      await page.goto(ROUTES.requests)
      // "Taller" es un título de sección del menú (no clickeable); el ítem es un enlace directo.
      await expect(page.getByText('Taller', { exact: true }).first()).toBeVisible()
      await page.getByRole('link', { name: 'Órdenes de trabajo' }).first().click()
      await expect(page).toHaveURL(ROUTES.workOrders)
      await expect(rows(page)).toHaveCount(ALL_OPEN.length)
    })
  })

  test.describe('Encargado de Recepción de Pedidos', () => {
    test.use({ sessionUser: 'mrios' })

    test('también consulta la lista y el detalle', async ({ page }) => {
      await page.goto(ROUTES.workOrders)
      await expectCodes(page, ALL_OPEN)
      await row(page, 'OT-0001').getByRole('link', { name: /^Ver/ }).click()
      await expect(page.getByRole('heading', { name: 'OT-0001' }).first()).toBeVisible()
    })
  })

  for (const [user, role] of [
    ['fpaz', 'Encargado de Cotización'],
    ['lbenitez', 'Administrativo Técnico'],
    ['gtorres', 'Encargado de Reportes'],
    ['wcastro', 'Administrador del Sistema'],
  ] as const) {
    test.describe(role, () => {
      test.use({ sessionUser: user })

      test('no la ve en el menú y recibe "Acceso denegado" en la lista', async ({ page }) => {
        await page.goto(ROUTES.home)
        await expect(page.getByRole('link', { name: 'Órdenes de trabajo' })).toHaveCount(0)

        await page.goto(ROUTES.workOrders)
        await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
        await expect(page.getByText('OT-0001')).toHaveCount(0)
      })

      test('recibe "Acceso denegado" en el detalle', async ({ page }) => {
        await page.goto(detail.workOrder(1))
        await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
        await expect(page.getByText('Brida ciega')).toHaveCount(0)
      })
    })
  }
})
