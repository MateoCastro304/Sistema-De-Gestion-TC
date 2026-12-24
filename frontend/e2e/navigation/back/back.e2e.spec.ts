import type { Page } from '@playwright/test'
import { chooseOption, expect, row, test, toast } from '../../support/fixtures'
import { detail, ROUTES } from '../../support/routes'

/**
 * El enlace "Volver" (la flecha de arriba a la izquierda), igual en todas las pantallas:
 *   1. si se llegó desde otra pantalla de la app, vuelve a esa pantalla;
 *   2. si se abrió la URL directo, va al destino de siempre de esa pantalla;
 *   3. después de crear o guardar en un formulario, no devuelve al formulario;
 *   4. con cambios sin guardar en un formulario, pide confirmación.
 *
 * Se pide como `link` con nombre exacto "Volver": algunos diálogos tienen un `button` "Volver" y algunas
 * pantallas un enlace "Volver al listado".
 *
 * Datos de la semilla: solicitud COT-123 (encargado 1, Laura Gómez, de la fábrica 1, EDASA); cotizaciones
 * 1 = COT-121-1 (Borrador), 4 = COT-119-1 (Adjudicado, con OT-0001), 8 = COT-113-1 (Borrador sin condiciones,
 * fábrica con condición de pago) y 10 = COT-111-1 (Cotizada vigente).
 */

const backLink = (page: Page) => page.getByRole('link', { name: 'Volver', exact: true })
const goBack = (page: Page) => backLink(page).click()
const dialog = (page: Page) => page.getByRole('dialog')
const heading = (page: Page, name: string) => page.getByRole('heading', { name }).first()

/** Del detalle de un borrador a sus condiciones comerciales, como lo hace el usuario. */
async function openConditions(page: Page, quotationId: number) {
  await page.getByRole('button', { name: 'Cargar condiciones' }).click()
  await expect(page).toHaveURL(detail.commercialConditions(quotationId))
  await expect(heading(page, 'Condiciones comerciales')).toBeVisible()
}

test.describe('[Navegación] El enlace "Volver"', { tag: '@sprint4' }, () => {
  test.describe('con el Encargado de Recepción de Pedidos', () => {
    test.use({ sessionUser: 'mrios' })

    test('desde una solicitud abre el encargado del cliente y "Volver" regresa a la misma solicitud', async ({ page }) => {
      await page.goto(detail.request(123))
      await page.getByText('Ver encargado').click()
      await expect(page).toHaveURL(detail.customer(1, 1))
      await expect(heading(page, 'Laura Gómez')).toBeVisible()

      await goBack(page)

      await expect(page).toHaveURL(detail.request(123))
      await expect(page.getByText('Ver encargado')).toBeVisible()
    })

    test('desde un encargado abre su fábrica y "Volver" regresa al encargado', async ({ page }) => {
      await page.goto(detail.customer(1, 1))
      await page.getByRole('link', { name: /^(Ver fábrica|EDASA)$/ }).first().click()
      await expect(page).toHaveURL(detail.factory(1))
      await expect(heading(page, 'EDASA')).toBeVisible()

      await goBack(page)

      await expect(page).toHaveURL(detail.customer(1, 1))
      await expect(heading(page, 'Laura Gómez')).toBeVisible()
    })

    test('después de recargar la página, "Volver" sigue yendo a la pantalla desde la que se llegó', async ({ page }) => {
      await page.goto(detail.request(123))
      await page.getByText('Ver encargado').click()
      await expect(page).toHaveURL(detail.customer(1, 1))
      await expect(heading(page, 'Laura Gómez')).toBeVisible()

      await page.reload()
      await expect(heading(page, 'Laura Gómez')).toBeVisible()
      await goBack(page)

      await expect(page).toHaveURL(detail.request(123))
    })

    test('después de registrar una fábrica, "Volver" en su detalle va al listado y no al formulario', async ({ page }) => {
      await page.goto(ROUTES.factories)
      await page
        .getByRole('link', { name: '+ Nueva fábrica' })
        .or(page.getByRole('button', { name: '+ Nueva fábrica' }))
        .first()
        .click()
      await expect(page).toHaveURL(ROUTES.newFactory)

      await page.getByLabel('Nombre').fill('Metalúrgica San Justo')
      await page.getByLabel('Código').fill('MSJ')
      await chooseOption(page.getByRole('combobox', { name: 'Rubro' }), 'Metalúrgica')
      await page.getByRole('button', { name: 'Crear fábrica' }).click()
      await expect(toast(page, 'Fábrica creada. Ya podés cargar sus encargados.')).toBeVisible()
      await expect(heading(page, 'Metalúrgica San Justo')).toBeVisible()

      await goBack(page)

      await expect(page).toHaveURL(ROUTES.factories)
    })
  })

  test.describe('con un Encargado de Recepción de Pedidos que además es de Cotización', () => {
    test.use({ sessionUser: 'dcastro' })

    test('listado, cotización y orden de trabajo: dos "Volver" deshacen el camino sin regresar a la orden', async ({ page }) => {
      await page.goto(ROUTES.quotations)
      await row(page, 'COT-119-1').click()
      await expect(page).toHaveURL(detail.quotation(4))

      await page.getByRole('region', { name: 'Orden de compra' }).getByRole('link', { name: 'OT-0001', exact: true }).click()
      await expect(page).toHaveURL(detail.workOrder(1))
      await expect(heading(page, 'OT-0001')).toBeVisible()

      await goBack(page)
      await expect(page).toHaveURL(detail.quotation(4))
      await expect(page.getByRole('region', { name: 'Orden de compra' })).toBeVisible()

      await goBack(page)
      await expect(page).toHaveURL(ROUTES.quotations)
      await expect(row(page, 'COT-119-1')).toBeVisible()
    })

    test('en el registro de la orden de compra sin cambios, "Volver" va al detalle y de ahí al listado', async ({ page }) => {
      await page.goto(ROUTES.quotations)
      await row(page, 'COT-111-1').click()
      await expect(page).toHaveURL(detail.quotation(10))

      await page.getByRole('button', { name: 'Registrar orden de compra' }).click()
      await expect(page).toHaveURL(detail.purchaseOrder(10))
      await expect(heading(page, 'Registrar orden de compra')).toBeVisible()

      await goBack(page)
      await expect(page).toHaveURL(detail.quotation(10))
      await expect(dialog(page)).toHaveCount(0)

      await goBack(page)
      await expect(page).toHaveURL(ROUTES.quotations)
    })

    test('en el registro de la orden de compra con cambios, "Volver" pide confirmación antes de salir', async ({ page }) => {
      await page.goto(detail.quotation(10))
      await page.getByRole('button', { name: 'Registrar orden de compra' }).click()
      await expect(page).toHaveURL(detail.purchaseOrder(10))
      const orderNumber = page.getByLabel(/N\.º de orden de compra/)
      await orderNumber.fill('4587')

      await goBack(page)
      const confirmation = page.getByRole('dialog', { name: 'Salir sin registrar' })
      await confirmation.getByRole('button', { name: 'Seguir cargando' }).click()
      await expect(confirmation).toHaveCount(0)
      await expect(page).toHaveURL(detail.purchaseOrder(10))
      await expect(orderNumber).toHaveValue('4587')

      await goBack(page)
      await confirmation.getByRole('button', { name: 'Salir' }).click()
      await expect(page).toHaveURL(detail.quotation(10))
    })
  })

  test.describe('con el Encargado de Cotización', () => {
    test.use({ sessionUser: 'fpaz' })

    test('"Retomar" un borrador y "Volver" regresa al detalle de la cotización', async ({ page }) => {
      await page.goto(detail.quotation(1))
      await page.getByRole('button', { name: 'Retomar' }).click()
      await expect(page).toHaveURL(detail.quotationDraft(1))
      await expect(heading(page, 'COT-121-1')).toBeVisible()

      await goBack(page)

      await expect(page).toHaveURL(detail.quotation(1))
      await expect(page.getByRole('button', { name: 'Retomar' })).toBeVisible()
    })

    test('después de guardar las condiciones comerciales, "Volver" en el borrador va a donde se estaba antes, no al formulario', async ({
      page,
    }) => {
      await page.goto(detail.quotation(8))
      await page.getByRole('button', { name: 'Retomar' }).click()
      await expect(page).toHaveURL(detail.quotationDraft(8))
      await openConditions(page, 8)

      await page.getByLabel('Condición de pago').fill('Contado')
      await page.getByRole('button', { name: 'Ver resumen y confirmar' }).click()
      await dialog(page).getByRole('button', { name: 'Confirmar condiciones' }).click()
      await expect(page).toHaveURL(detail.quotationDraft(8))
      await expect(page.getByRole('button', { name: 'Editar condiciones' })).toBeVisible()

      await goBack(page)

      await expect(page).toHaveURL(detail.quotation(8))
    })

    test('en las condiciones comerciales, "Volver" con cambios pide confirmación y sin cambios sale directo al borrador', async ({
      page,
    }) => {
      await page.goto(detail.quotationDraft(8))
      await openConditions(page, 8)
      const paymentTerms = page.getByLabel('Condición de pago')
      await paymentTerms.fill('Contado')

      await goBack(page)
      await expect(dialog(page).getByRole('heading', { name: 'Salir sin guardar' })).toBeVisible()
      await dialog(page).getByRole('button', { name: 'Seguir acá' }).click()
      await expect(dialog(page)).toHaveCount(0)
      await expect(page).toHaveURL(detail.commercialConditions(8))
      await expect(paymentTerms).toHaveValue('Contado')

      await goBack(page)
      await dialog(page).getByRole('button', { name: 'Salir sin guardar' }).click()
      await expect(page).toHaveURL(detail.quotationDraft(8))
      await expect(page.getByText('Sin condiciones comerciales registradas.')).toBeVisible()

      // Sin cambios (la condición sugerida no cuenta) no pregunta.
      await openConditions(page, 8)
      await goBack(page)
      await expect(page).toHaveURL(detail.quotationDraft(8))
      await expect(dialog(page)).toHaveCount(0)
    })
  })

  test.describe('abriendo la dirección directo', () => {
    test.use({ sessionUser: 'superadmin' })

    test('"Volver" va al destino de siempre de cada pantalla', async ({ page }) => {
      // Son muchas cargas completas en un solo test.
      test.slow()

      const cases: [screen: string, from: string, to: string][] = [
        ['detalle de proveedor', detail.supplier(1), ROUTES.suppliers],
        ['detalle de encargado', detail.customer(1, 1), ROUTES.customers],
        ['detalle de fábrica', detail.factory(2), ROUTES.factories],
        ['detalle de empleado', detail.employee(1), ROUTES.employees],
        ['detalle de usuario', detail.user(1), ROUTES.users],
        ['detalle de tipo de proceso', detail.processType(1), ROUTES.processTypes],
        ['detalle de solicitud', detail.request(123), ROUTES.requests],
        ['detalle de cotización', detail.quotation(2), ROUTES.quotations],
        ['detalle de orden de trabajo', detail.workOrder(1), ROUTES.workOrders],

        ['alta de proveedor', ROUTES.newSupplier, ROUTES.suppliers],
        ['alta de encargado', ROUTES.newCustomer, ROUTES.customers],
        ['alta de fábrica', ROUTES.newFactory, ROUTES.factories],
        ['alta de empleado', ROUTES.newEmployee, ROUTES.employees],
        ['alta de usuario', ROUTES.newUser, ROUTES.users],
        ['alta de tipo de proceso', ROUTES.newProcessType, ROUTES.processTypes],
        ['alta de solicitud', ROUTES.newRequest, ROUTES.requests],

        ['listado de encargados', ROUTES.customers, ROUTES.customersPanel],
        ['listado de fábricas', ROUTES.factories, ROUTES.customersPanel],
        ['listado de rubros', ROUTES.categories, ROUTES.customersPanel],
        ['listado de proveedores', ROUTES.suppliers, ROUTES.managementPanel],
        ['listado de materiales', ROUTES.materials, ROUTES.managementPanel],
        ['listado de tipos de proceso', ROUTES.processTypes, ROUTES.managementPanel],
        ['listado de empleados', ROUTES.employees, ROUTES.administrationPanel],
        ['listado de usuarios', ROUTES.users, ROUTES.administrationPanel],

        ['borrador', detail.quotationDraft(1), detail.request(121)],
        ['condiciones comerciales', detail.commercialConditions(8), detail.quotationDraft(8)],
        ['registro de la orden de compra', detail.purchaseOrder(10), detail.quotation(10)],
      ]

      for (const [screen, from, to] of cases) {
        await test.step(screen, async () => {
          await page.goto(from)
          await goBack(page)
          await expect(page, `"Volver" desde ${screen}`).toHaveURL(to)
        })
      }
    })
  })
})
