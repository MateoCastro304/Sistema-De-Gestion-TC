import { chooseOption, expect, row, rows, test, toast } from '../../support/fixtures'
import { ROUTES, detail } from '../../support/routes'

/**
 * Encargados. Datos de la semilla de `customers.db.ts`: Laura Gómez y Sofía
 * Herrera (EDASA), Martín Pérez (OxyCAM), Carlos Díaz (EDASA, dado de baja por
 * separado) y Rodolfo Vera (Tornería Del Valle, dada de baja, con ella).
 */
test.describe('[CU-01][CU-02][CU-03] Encargados', { tag: '@sprint1' }, () => {
  test.use({ sessionUser: 'mrios' })

  test('registra un encargado en una fábrica', async ({ page }) => {
    await page.goto(ROUTES.newCustomer)
    await page.getByLabel('Nombre', { exact: true }).fill('Ana')
    await page.getByLabel('Apellido', { exact: true }).fill('Ruiz')
    await page.getByLabel('Email').fill('ana.ruiz@edasa.com')
    await chooseOption(page.getByRole('combobox', { name: 'Fábrica' }), 'EDASA')
    await page.getByRole('button', { name: 'Crear encargado' }).click()

    await expect(toast(page, 'Encargado "Ana Ruiz" registrado.')).toBeVisible()
    await expect(page).toHaveURL(ROUTES.customers)
    await expect(row(page, 'Ana Ruiz')).toContainText('EDASA')
  })

  test('pide al menos un medio de contacto y no repite el mail en la fábrica', async ({ page }) => {
    await page.goto(ROUTES.newCustomer)
    await page.getByLabel('Nombre', { exact: true }).fill('Ana')
    await chooseOption(page.getByRole('combobox', { name: 'Fábrica' }), 'EDASA')
    await page.getByRole('button', { name: 'Crear encargado' }).click()
    await expect(page.getByText('Registrá al menos un medio de contacto (mail o teléfono)')).toBeVisible()

    // El mail de Laura Gómez, en mayúsculas: el backend compara sin distinguirlas.
    await page.getByLabel('Email').fill('COMPRAS@edasa.com')
    await page.getByRole('button', { name: 'Crear encargado' }).click()
    await expect(toast(page, 'Ya existe un encargado con ese email en esta fábrica.')).toBeVisible()
    await expect(page).toHaveURL(ROUTES.newCustomer)
  })

  test('modifica los datos de contacto desde el detalle', async ({ page }) => {
    await page.goto(detail.customer(1, 1))
    await expect(page.getByRole('heading', { name: 'Laura Gómez' })).toBeVisible()

    await page.getByRole('button', { name: 'Editar', exact: true }).click()
    await page.getByLabel('Teléfono').fill('+54 9 351 555-9999')
    await page.getByRole('button', { name: 'Guardar cambios' }).first().click()
    await expect(toast(page, 'Encargado actualizado.')).toBeVisible()
    await expect(page.getByText('+54 9 351 555-9999')).toBeVisible()
  })
})

test.describe('[DTC-248][CU-01][CU-02][CU-04] Encargados con el fix de fábricas', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'mrios' })

  test('lista los encargados activos con su fábrica y busca por apellido, mail o fábrica', async ({ page }) => {
    await page.goto(ROUTES.customers)
    await expect(page.getByText('3 encargados activos')).toBeVisible()
    await expect(row(page, 'Laura Gómez')).toContainText('EDASA')
    await expect(row(page, 'Sofía Herrera')).toContainText('EDASA')
    await expect(row(page, 'Martín Pérez')).toContainText('OxyCAM')
    // Ni el dado de baja aparte ni el de la fábrica dada de baja.
    await expect(row(page, 'Carlos Díaz')).toHaveCount(0)
    await expect(row(page, 'Rodolfo Vera')).toHaveCount(0)

    const search = page.getByRole('searchbox', { name: 'Buscar por nombre, apellido, mail o fábrica' })
    await search.fill('gomez')
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'Laura Gómez')).toBeVisible()

    await search.fill('pedidos@oxycam')
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'Martín Pérez')).toBeVisible()

    await search.fill('edasa')
    await expect(rows(page)).toHaveCount(2)
    await expect(row(page, 'Laura Gómez')).toBeVisible()
    await expect(row(page, 'Sofía Herrera')).toBeVisible()
  })

  test('da de baja un encargado y deja de listarse', async ({ page }) => {
    await page.goto(ROUTES.customers)
    await page.getByRole('button', { name: 'Eliminar a Laura Gómez' }).click()
    await page.getByRole('dialog', { name: 'Eliminar encargado' }).getByRole('button', { name: 'Eliminar' }).click()

    await expect(toast(page, 'Encargado "Laura Gómez" eliminado.')).toBeVisible()
    await expect(row(page, 'Laura Gómez')).toHaveCount(0)
    await expect(page.getByText('2 encargados activos')).toBeVisible()
  })

  test('el encargado de una fábrica dada de baja muestra que no se puede reactivar', async ({ page }) => {
    await page.goto(detail.customer(4, 1))

    await expect(page.getByRole('heading', { name: 'Rodolfo Vera' })).toBeVisible()
    await expect(
      page.getByText('Este encargado está inactivo porque su fábrica fue dada de baja: no se puede reactivar.'),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reactivar' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Editar', exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Eliminar', exact: true })).toHaveCount(0)
  })

  test('al registrar un encargado no se ofrecen las fábricas dadas de baja', async ({ page }) => {
    await page.goto(ROUTES.newCustomer)
    await page.getByRole('combobox', { name: 'Fábrica' }).click()

    const listbox = page.getByRole('listbox')
    await expect(listbox.getByRole('option', { name: 'EDASA' })).toBeVisible()
    await expect(listbox.getByRole('option', { name: 'OxyCAM' })).toBeVisible()
    await expect(listbox.getByRole('option', { name: 'Agro Pampa' })).toBeVisible()
    await expect(listbox.getByRole('option', { name: 'Tornería Del Valle' })).toHaveCount(0)
  })
})
