import { chooseOption, expect, row, rows, test, toast } from '../../support/fixtures'
import { ROUTES, detail } from '../../support/routes'

/**
 * Empleados (Sprint 2), sólo para el Administrador del Sistema. Datos de
 * `employees.db.ts`: 12 activos (incluido Super Administrador, el del
 * superadmin; tres sin usuario: Matías Castro, Ezequiel Moreno y Carla
 * Videla) y Omar Giménez dado de baja.
 *
 * Pantallas esperadas (las del prototipo): listado con "Buscar por nombre,
 * apellido, DNI o puesto" e "Incluir dados de baja"; alta con "Nombre",
 * "Apellido", "DNI", "Puesto", "Dirección", "Email" y "Teléfono".
 */
test.describe('[CU-45][CU-47] Empleados', { tag: '@sprint2' }, () => {
  test.use({ sessionUser: 'wcastro' })

  test('lista los empleados activos, busca por puesto e incluye los dados de baja', async ({ page }) => {
    await page.goto(ROUTES.employees)
    await expect(page.getByText('12 empleados activos')).toBeVisible()
    await expect(row(page, 'Omar')).toHaveCount(0)

    const search = page.getByRole('searchbox', { name: 'Buscar por nombre, apellido, DNI o puesto' })
    await search.fill('jefe de taller')
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'Sánchez')).toBeVisible()

    await search.fill('')
    await page.getByLabel('Incluir dados de baja').check()
    await expect(row(page, 'Giménez')).toContainText('Inactivo')
  })

  test('registra un empleado', async ({ page }) => {
    await page.goto(ROUTES.employees)
    await page.getByRole('link', { name: '+ Nuevo empleado' }).click()
    await expect(page).toHaveURL(ROUTES.newEmployee)

    await page.getByLabel('Nombre').fill('Julián')
    await page.getByLabel('Apellido').fill('Ferreyra')
    await page.getByLabel('DNI').fill('42345678')
    await chooseOption(page.getByRole('combobox', { name: 'Puesto' }), 'Empleado')
    await page.getByLabel('Teléfono').fill('+54 351 555-1013')
    await page.getByRole('button', { name: 'Registrar empleado' }).click()

    await expect(toast(page, 'Empleado registrado correctamente')).toBeVisible()
    await expect(page.getByRole('heading', { name: /Julián Ferreyra/ })).toBeVisible()
    await expect(page.getByText('Este empleado todavía no tiene usuario.')).toBeVisible()
  })

  test('valida los obligatorios y no repite el DNI', async ({ page }) => {
    await page.goto(ROUTES.newEmployee)
    await page.getByRole('button', { name: 'Registrar empleado' }).click()
    await expect(page.getByText('Ingresá el nombre')).toBeVisible()
    await expect(page.getByText('Ingresá el apellido')).toBeVisible()
    await expect(page.getByText('Ingresá el DNI')).toBeVisible()
    await expect(page.getByText('Elegí el puesto')).toBeVisible()

    await page.getByLabel('Nombre').fill('Otro')
    await page.getByLabel('Apellido').fill('Castro')
    await chooseOption(page.getByRole('combobox', { name: 'Puesto' }), /^Jefe$/)
    // El DNI de Walter Castro.
    await page.getByLabel('DNI').fill('20112233')
    await page.getByRole('button', { name: 'Registrar empleado' }).click()
    await expect(page.getByText('Ya existe un empleado con ese DNI')).toBeVisible()
  })

  test('el detalle muestra su usuario o el acceso para crearlo', async ({ page }) => {
    await page.goto(detail.employee(1))
    await expect(page.getByRole('heading', { name: /Walter Castro/ })).toBeVisible()
    await expect(page.getByText('wcastro', { exact: true })).toBeVisible()

    await page.goto(detail.employee(9))
    await expect(page.getByRole('heading', { name: /Matías Castro/ })).toBeVisible()
    await expect(page.getByText('Este empleado todavía no tiene usuario.')).toBeVisible()
    await page.getByRole('link', { name: 'Crear usuario' }).click()
    await expect(page).toHaveURL(new RegExp(`${ROUTES.newUser}`))
    await expect(page.getByText('Matías Castro')).toBeVisible()
  })

  test('[DTC-28] un homónimo con otro DNI se registra sin pedir confirmación', async ({ page }) => {
    await page.goto(ROUTES.newEmployee)
    await page.getByLabel('Nombre').fill('Walter')
    await page.getByLabel('Apellido').fill('Castro')
    await page.getByLabel('DNI').fill('31999888')
    await chooseOption(page.getByRole('combobox', { name: 'Puesto' }), 'Empleado')
    await page.getByRole('button', { name: 'Registrar empleado' }).click()

    await expect(toast(page, 'Empleado registrado correctamente')).toBeVisible()
    await expect(page.getByRole('heading', { name: /Walter Castro/ })).toBeVisible()
  })

  test('[DTC-28] marca los formatos inválidos y no registra', async ({ page }) => {
    await page.goto(ROUTES.newEmployee)
    await page.getByLabel('Nombre').fill('Ana')
    await page.getByLabel('Apellido').fill('Paz')
    await chooseOption(page.getByRole('combobox', { name: 'Puesto' }), 'Empleado')
    await page.getByLabel('DNI').fill('123')
    await page.getByLabel('Email').fill('sin-arroba')
    await page.getByRole('button', { name: 'Registrar empleado' }).click()

    await expect(page.getByText('El DNI tiene que tener 7 u 8 números')).toBeVisible()
    await expect(page.getByText('Revisá el formato del email')).toBeVisible()
    await expect(page).toHaveURL(ROUTES.newEmployee)
  })

  test('[DTC-201] el listado muestra puesto, usuario y roles, ordenado por apellido y nombre', async ({ page }) => {
    await page.goto(ROUTES.employees)
    await expect(page.getByText('12 empleados activos')).toBeVisible()
    await expect(rows(page)).toHaveCount(12)
    // Administrador (Super) abre la lista, después Benítez; entre los Castro, Daniel va antes que Matías y Walter.
    await expect(rows(page).first()).toContainText('Administrador, Super')
    await expect(rows(page).nth(1)).toContainText('Benítez, Lucía')
    await expect(rows(page).nth(2)).toContainText('Castro, Daniel')
    await expect(rows(page).nth(3)).toContainText('Castro, Matías')
    await expect(rows(page).nth(4)).toContainText('Castro, Walter')
    await expect(row(page, 'Walter')).toContainText('wcastro')
    await expect(row(page, 'Walter')).toContainText('Administrador del Sistema')
  })

  test('[DTC-201] busca sin distinguir mayúsculas ni acentos y avisa si no hay resultados', async ({ page }) => {
    await page.goto(ROUTES.employees)
    const search = page.getByRole('searchbox', { name: 'Buscar por nombre, apellido, DNI o puesto' })

    await search.fill('GIMENEZ')
    await expect(page.getByText('No hay empleados que coincidan con la búsqueda.')).toBeVisible()

    await search.fill('MONICA')
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'Ríos')).toBeVisible()

    await search.fill('zzzz')
    await expect(page.getByText('No hay empleados que coincidan con la búsqueda.')).toBeVisible()
  })

  test('[DTC-201] abre el detalle desde el listado', async ({ page }) => {
    await page.goto(ROUTES.employees)
    await row(page, 'Walter').getByRole('link', { name: 'Ver' }).click()
    await expect(page).toHaveURL(detail.employee(1))
    await expect(page.getByRole('heading', { name: /Walter Castro/ })).toBeVisible()
  })

  test('[DTC-201] el detalle de un empleado dado de baja lo avisa', async ({ page }) => {
    await page.goto(detail.employee(12))
    await expect(page.getByRole('heading', { name: /Omar Giménez/ })).toBeVisible()
    await expect(page.getByText('Este empleado está dado de baja.')).toBeVisible()
    await expect(page.getByText('ogimenez', { exact: true })).toBeVisible()
    await expect(page.getByText('Inactivo').first()).toBeVisible()
  })

  test('[DTC-201] el recuadro de usuario muestra el estado', async ({ page }) => {
    await page.goto(detail.employee(1))
    await expect(page.getByText('Estado')).toBeVisible()
    await expect(page.getByText('Activo', { exact: true })).toBeVisible()
  })

  test('[DTC-201] informa si el empleado no existe o el identificador no es un número', async ({ page }) => {
    await page.goto(detail.employee(99))
    await expect(page.getByText('No se encontró el empleado.')).toBeVisible()

    await page.goto(`${ROUTES.employees}/abc`)
    await expect(page.getByText('No se encontró el empleado.')).toBeVisible()
  })

  test.describe('sin rol de Administrador del Sistema', () => {
    test.use({ sessionUser: 'mrios' })

    test('[DTC-201] deniega el acceso al listado', async ({ page }) => {
      await page.goto(ROUTES.employees)
      await expect(page.getByText('No tenés permisos para realizar esta operación.')).toBeVisible()
    })

    test('[DTC-28] deniega el acceso al alta', async ({ page }) => {
      await page.goto(ROUTES.newEmployee)
      await expect(page.getByText('No tenés permisos para realizar esta operación.')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Registrar empleado' })).toHaveCount(0)
    })
  })
})
