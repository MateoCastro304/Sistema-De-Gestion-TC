import type { Page } from '@playwright/test'
import { chooseOption, expect, row, rows, test } from '../../support/fixtures'
import { detail, ROUTES } from '../../support/routes'

/**
 * HU-15 · Consultar cotizaciones (CU-15). Semilla de `quotations.db.ts` (id interno · cotización · fecha de la
 * solicitud · fábrica · estado · responsable que la creó), de la más reciente a la más antigua en el listado:
 *   7 COT-116-1 · 16/11 · Lácteos Sierras · Borrador · Daniel Castro
 *   1 COT-121-1 · 13/11 · OxyCAM · Borrador · Federico Paz
 *   3 COT-120-2 · 10/11 · OxyCAM · Borrador · Federico Paz
 *   2 COT-120-1 · 10/11 · OxyCAM · Cotizado · Daniel Castro (la solicitud está asignada a Federico Paz)
 *   8 COT-113-1 · 04/11 · EDASA (Laura Gómez) · Borrador · Federico Paz
 *   9 COT-112-1 · 03/11 · Metalúrgica Tecnovial · Borrador · Federico Paz
 *  10 COT-111-1 · 02/11 · EDASA (Sofía Herrera) · Cotizado · Daniel Castro
 *  12 COT-110-2 y 11 COT-110-1 · 30/10 · Lácteos Sierras · Cotizado · Daniel Castro
 *  13 COT-109-1 · 29/10 · Agro Pampa · Cotizado · Federico Paz
 *  14 COT-108-1 · 28/10 · Metalúrgica Tecnovial · Cotizado · Federico Paz
 *  20 COT-117-5, 19 COT-117-4, 18 COT-117-3 y 17 COT-117-2 · 27/10 · OxyCAM · Vencido · Federico Paz (HU-17)
 *   6 COT-117-1 · 27/10 · OxyCAM · Vencido · Federico Paz
 *  15 COT-107-1 · 26/10 · Agro Pampa · Borrador · Federico Paz
 *   4 COT-119-1 · 20/10 · OxyCAM · Adjudicado · Federico Paz
 *  16 COT-118-2 · 15/10 · OxyCAM · Cotizado · Daniel Castro (misma solicitud que COT-118-1, número de orden mayor)
 *   5 COT-118-1 · 15/10 · OxyCAM · Adjudicado parcial · Daniel Castro
 * Las fechas de emisión de las cotizaciones son relativas a hoy en la semilla: ningún test las afirma.
 */

const ALL_CODES = [
  'COT-116-1', 'COT-121-1', 'COT-120-2', 'COT-120-1', 'COT-113-1', 'COT-112-1', 'COT-111-1', 'COT-110-2',
  'COT-110-1', 'COT-109-1', 'COT-108-1', 'COT-117-5', 'COT-117-4', 'COT-117-3', 'COT-117-2', 'COT-117-1',
  'COT-107-1', 'COT-119-1', 'COT-118-2', 'COT-118-1',
]

const COT_121_1 = 1 // Borrador de fpaz
const COT_120_1 = 2 // Cotizado, creado por dcastro
const COT_119_1 = 4 // Adjudicado
const COT_118_1 = 5 // Adjudicado parcial
const COT_117_1 = 6 // Vencido

async function openList(page: Page) {
  await page.goto(ROUTES.quotations)
  await expect(rows(page)).toHaveCount(ALL_CODES.length)
}

/** Los códigos que quedan en el listado, en orden. */
async function expectCodes(page: Page, codes: string[]) {
  await expect(rows(page)).toHaveCount(codes.length)
  await expect(rows(page)).toContainText(codes)
}

const searchField = (page: Page) => page.getByLabel('Buscar cotizaciones')
const planField = (page: Page) => page.getByLabel('Plano o código', { exact: true })

test.describe('[DTC-3][CU-15] Consultar cotizaciones: listado y filtros', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'dcastro' })

  test('la consulta inicial trae todas las cotizaciones, con borradores, de la solicitud más reciente a la más antigua', async ({
    page,
  }) => {
    await openList(page)
    await expectCodes(page, ALL_CODES)

    const draft = row(page, 'COT-121-1')
    await expect(draft).toContainText('OxyCAM')
    await expect(draft).toContainText('13/11/2026')
    await expect(draft).toContainText('Borrador')
    await expect(draft).toContainText('Federico Paz')
    await expect(row(page, 'COT-120-1')).toContainText('Cotizado')
    await expect(row(page, 'COT-120-1')).toContainText('Daniel Castro')
  })

  test('[DTC-318] "Fábrica" va antes que "Cliente", y las dos fechas, juntas en el mismo renglón', async ({ page }) => {
    await openList(page)
    const filters = page.getByRole('region', { name: 'Filtros de cotizaciones' })
    await expect(filters.locator('label')).toHaveText([
      'Fábrica', 'Cliente', 'Plano o código', 'Estado', 'Responsable', 'Solicitud desde', 'Solicitud hasta',
    ])
    const from = (await filters.getByLabel('Solicitud desde', { exact: true }).boundingBox())!
    const to = (await filters.getByLabel('Solicitud hasta', { exact: true }).boundingBox())!
    expect(to.y).toBe(from.y)
    expect(to.x - (from.x + from.width)).toBeLessThanOrEqual(10)
  })

  test('filtra por fábrica y encargado cliente', async ({ page }) => {
    await openList(page)
    await chooseOption(page.getByLabel('Fábrica', { exact: true }), /^EDASA$/)
    await expectCodes(page, ['COT-113-1', 'COT-111-1'])

    await chooseOption(page.getByLabel('Cliente', { exact: true }), /Sofía Herrera/)
    await expectCodes(page, ['COT-111-1'])
  })

  test('filtra por fábrica', async ({ page }) => {
    await openList(page)
    await chooseOption(page.getByLabel('Fábrica', { exact: true }), /^OxyCAM$/)
    await expectCodes(page, [
      'COT-121-1', 'COT-120-2', 'COT-120-1', 'COT-117-5', 'COT-117-4', 'COT-117-3', 'COT-117-2', 'COT-117-1',
      'COT-119-1', 'COT-118-2', 'COT-118-1',
    ])
  })

  test('filtra por número de plano: parcial, todas las revisiones, sin distinguir mayúsculas, espacios ni guiones', async ({
    page,
  }) => {
    await openList(page)
    // "p45" encuentra P-450 rev. A y B y P-4501; no encuentra las demás piezas.
    const withP450 = ['COT-121-1', 'COT-120-1', 'COT-117-1', 'COT-119-1']
    await planField(page).fill('p45')
    await expectCodes(page, withP450)

    for (const variant of ['p450', 'P 450', 'P-450', 'p-4 50']) {
      await planField(page).fill(variant)
      await expectCodes(page, withP450)
    }
  })

  test('filtra por código interno de las piezas sin plano', async ({ page }) => {
    await openList(page)
    await planField(page).fill('OXY-00')
    await expectCodes(page, ['COT-120-2', 'COT-118-1'])
  })

  test('filtra por cada estado', async ({ page }) => {
    await openList(page)
    const status = page.getByLabel('Estado', { exact: true })

    await chooseOption(status, /^Borrador$/)
    await expectCodes(page, ['COT-116-1', 'COT-121-1', 'COT-120-2', 'COT-113-1', 'COT-112-1', 'COT-107-1'])

    await chooseOption(status, /^Cotizado$/)
    await expectCodes(page, ['COT-120-1', 'COT-111-1', 'COT-110-2', 'COT-110-1', 'COT-109-1', 'COT-108-1', 'COT-118-2'])

    await chooseOption(status, /^Vencido$/)
    await expectCodes(page, ['COT-117-5', 'COT-117-4', 'COT-117-3', 'COT-117-2', 'COT-117-1'])

    await chooseOption(status, /^Adjudicado$/)
    await expectCodes(page, ['COT-119-1'])

    await chooseOption(status, /^Adjudicado parcial$/)
    await expectCodes(page, ['COT-118-1'])
  })

  test('filtra por responsable: el que creó la cotización, no el asignado a la solicitud', async ({ page }) => {
    await openList(page)
    // COT-120-1 la creó Daniel Castro aunque la solicitud COT-120 está asignada a Federico Paz.
    await chooseOption(page.getByLabel('Responsable', { exact: true }), /Daniel Castro/)
    await expectCodes(page, ['COT-116-1', 'COT-120-1', 'COT-111-1', 'COT-110-2', 'COT-110-1', 'COT-118-2', 'COT-118-1'])
    await expect(row(page, 'COT-120-2')).toHaveCount(0)
  })

  test('filtra por descripción de la solicitud, sin distinguir mayúsculas ni acentos', async ({ page }) => {
    await openList(page)
    await searchField(page).fill('EJE')
    await expectCodes(page, ['COT-113-1', 'COT-111-1', 'COT-110-2', 'COT-110-1', 'COT-118-2', 'COT-118-1'])

    await searchField(page).fill('transmision')
    await expectCodes(page, ['COT-107-1'])
  })

  test('filtra por fechas de solicitud con los límites inclusivos', async ({ page }) => {
    await openList(page)
    await page.getByLabel('Solicitud desde', { exact: true }).fill('2026-11-10')
    await page.getByLabel('Solicitud hasta', { exact: true }).fill('2026-11-13')
    // Las solicitudes del 10/11 y del 13/11 entran; la del 16/11 y la del 04/11 no.
    await expectCodes(page, ['COT-121-1', 'COT-120-2', 'COT-120-1'])
  })

  test('con el rango invertido avisa en el campo "hasta" y no busca', async ({ page }) => {
    await openList(page)
    await page.getByLabel('Solicitud desde', { exact: true }).fill('2026-11-16')
    await expectCodes(page, ['COT-116-1'])

    await page.getByLabel('Solicitud hasta', { exact: true }).fill('2026-11-10')
    await expect(page.getByText('La fecha «hasta» es anterior a la fecha «desde».')).toBeVisible()
    // No se buscó con el rango invertido: sigue el resultado anterior y no aparece "sin resultados".
    await expectCodes(page, ['COT-116-1'])
    await expect(page.getByText('No hay cotizaciones para esos filtros.')).toHaveCount(0)
  })

  test('combina fábrica y estado', async ({ page }) => {
    await openList(page)
    await chooseOption(page.getByLabel('Fábrica', { exact: true }), /OxyCAM/)
    await chooseOption(page.getByLabel('Estado', { exact: true }), /^Cotizado$/)
    await expectCodes(page, ['COT-120-1', 'COT-118-2'])
  })

  test('sin resultados avisa "No hay cotizaciones para esos filtros." y "Limpiar filtros" las vuelve a mostrar', async ({
    page,
  }) => {
    await openList(page)
    await searchField(page).fill('zzzzzz')
    await expect(page.getByText('No hay cotizaciones para esos filtros.')).toBeVisible()
    await expect(page.getByText('Probá con otros filtros o limpialos.')).toBeVisible()
    await expect(rows(page)).toHaveCount(0)

    await page.getByRole('button', { name: 'Limpiar filtros' }).click()
    await expectCodes(page, ALL_CODES)
  })
})

test.describe('[DTC-3][CU-15] Consultar cotizaciones: detalle y "Retomar"', { tag: '@sprint3' }, () => {
  test.describe('Encargado de Cotización', () => {
    test.use({ sessionUser: 'fpaz' })

    test('abre el detalle desde el listado en solo lectura, con solicitud, datos generales, ítems, condiciones, precios, estado y fechas', async ({
      page,
    }) => {
      await page.goto(ROUTES.quotations)
      await row(page, 'COT-120-1').click()
      await expect(page).toHaveURL(detail.quotation(COT_120_1))

      await expect(page.getByText('COT-120-1').first()).toBeVisible()
      await expect(page.getByText('Cotizado', { exact: true }).first()).toBeVisible()
      // Solicitud
      await expect(page.getByText('Bridas ciegas de 4" para cabezal de pozo')).toBeVisible()
      await expect(page.getByText('OxyCAM').first()).toBeVisible()
      await expect(page.getByText('Martín Pérez').first()).toBeVisible()
      await expect(page.getByText('10/11/2026').first()).toBeVisible()
      // Datos generales y fechas: emitida el 12/11/2026, con 10 días hábiles de validez vence el 26/11/2026
      await expect(page.getByText('Datos generales').first()).toBeVisible()
      await expect(page.getByText('Daniel Castro').first()).toBeVisible()
      await expect(page.getByText('12/11/2026').first()).toBeVisible()
      await expect(page.getByText('26/11/2026').first()).toBeVisible()
      // Ítems, condiciones y precio final
      await expect(page.getByText('Brida ciega 4" galvanizada').first()).toBeVisible()
      await expect(page.getByText('Condiciones comerciales').first()).toBeVisible()
      await expect(page.getByText('Cheque a 60 días').first()).toBeVisible()
      await expect(page.getByText('Precio final').first()).toBeVisible()
      // Solo lectura: una cotización emitida no ofrece acciones de carga.
      await expect(page.getByRole('button', { name: 'Retomar' })).toHaveCount(0)
    })

    test('"Retomar" de un borrador lleva a la carga del borrador', async ({ page }) => {
      await page.goto(detail.quotation(COT_121_1))
      await page.getByRole('button', { name: 'Retomar' }).click()
      await expect(page).toHaveURL(detail.quotationDraft(COT_121_1))
    })

    test('no ofrece "Retomar" en una cotización Cotizada, Vencida, Adjudicada ni Adjudicada parcial', async ({ page }) => {
      for (const [quotationId, code] of [
        [COT_120_1, 'COT-120-1'],
        [COT_117_1, 'COT-117-1'],
        [COT_119_1, 'COT-119-1'],
        [COT_118_1, 'COT-118-1'],
      ] as const) {
        await page.goto(detail.quotation(quotationId))
        await expect(page.getByText(code).first()).toBeVisible()
        await expect(page.getByRole('button', { name: 'Retomar' })).toHaveCount(0)
      }
    })
  })

  test.describe('Encargado de Recepción de Pedidos', () => {
    test.use({ sessionUser: 'mrios' })

    test('el ERP ve un borrador sin "Retomar"', async ({ page }) => {
      await page.goto(detail.quotation(COT_121_1))
      await expect(page.getByText('COT-121-1').first()).toBeVisible()
      await expect(page.getByText('Borrador', { exact: true }).first()).toBeVisible()
      await expect(page.getByRole('button', { name: 'Retomar' })).toHaveCount(0)
    })
  })
})

test.describe('[DTC-3][CU-15] Consultar cotizaciones: acceso', { tag: '@sprint3' }, () => {
  test.describe('Jefe de Taller', () => {
    test.use({ sessionUser: 'rsanchez' })

    test('el Jefe de Taller abre el listado y ve "Acceso denegado"', async ({ page }) => {
      await page.goto(ROUTES.quotations)
      await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
      await expect(rows(page)).toHaveCount(0)
    })
  })
})
