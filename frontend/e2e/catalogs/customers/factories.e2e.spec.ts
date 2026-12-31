import { chooseOption, expect, row, rows, test, toast } from '../../support/fixtures'
import { ROUTES, detail } from '../../support/routes'

/**
 * Fábricas (fix del Sprint 3: código, CUIT opcional, condición de pago, baja en
 * cascada y reactivación). Están en el feature `customers` porque es el mismo
 * módulo del frontend. Datos de la semilla de `customers.db.ts`:
 *  - 1 EDASA / EDA: Laura Gómez y Sofía Herrera activas, Carlos Díaz dado de baja aparte.
 *  - 2 OxyCAM / OXY: Martín Pérez y 2 cotizaciones en curso (COT-12-1, COT-15-2).
 *  - 3 Agro Pampa / AGP: sin encargados y sin condición de pago.
 *  - 4 Tornería Del Valle / TDV: dada de baja con su CUIT 30-72222333-7 y Rodolfo Vera.
 */
const INCLUDE_INACTIVE_FACTORIES = /Incluir dadas de baja/
const INCLUDE_INACTIVE_MANAGERS = /Incluir (dados de baja|eliminados)/

async function fillNewFactory(
  page: import('@playwright/test').Page,
  data: { name?: string; code?: string; cuit?: string; category?: string },
) {
  if (data.name !== undefined) await page.getByLabel('Nombre').fill(data.name)
  if (data.code !== undefined) await page.getByLabel('Código').fill(data.code)
  if (data.cuit !== undefined) await page.getByLabel('CUIT').fill(data.cuit)
  if (data.category) await chooseOption(page.getByRole('combobox', { name: 'Rubro' }), data.category)
}

test.describe('[DTC-248][CU-58] Alta de fábrica', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'mrios' })

  test('registra una fábrica con el código en minúsculas, sin CUIT ni dirección ni condición de pago', async ({ page }) => {
    await page.goto(ROUTES.newFactory)
    await fillNewFactory(page, { name: 'Metalúrgica San Justo', code: 'msj', category: 'Metalúrgica' })
    await page.getByRole('button', { name: 'Crear fábrica' }).click()

    await expect(toast(page, 'Fábrica creada. Ya podés cargar sus encargados.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Metalúrgica San Justo' })).toBeVisible()
    await expect(page.getByText(/Código MSJ/)).toBeVisible()
    await expect(page.getByText(/Sin CUIT/).first()).toBeVisible()
  })

  test('rechaza códigos con otro formato ("OX", "OXYC" y "O-X")', async ({ page }) => {
    await page.goto(ROUTES.newFactory)
    await fillNewFactory(page, { name: 'Otra fábrica', category: 'Metalúrgica' })
    const message = page.getByText(/Formato inválido: el código tiene exactamente 3 caracteres/)

    for (const code of ['OX', 'OXYC', 'O-X']) {
      await page.getByLabel('Código').fill(code)
      await page.getByRole('button', { name: 'Crear fábrica' }).click()
      await expect(message).toBeVisible()
      await expect(page).toHaveURL(ROUTES.newFactory)
    }
  })

  test('marca como obligatorios el nombre, el código y el rubro, y el CUIT queda opcional', async ({ page }) => {
    await page.goto(ROUTES.newFactory)
    await page.getByRole('button', { name: 'Crear fábrica' }).click()

    await expect(page.getByText('Ingresá el nombre de la fábrica')).toBeVisible()
    await expect(page.getByText('El código es obligatorio')).toBeVisible()
    // "Elegí el rubro" aparece dos veces: el valor vacío del selector y el mensaje de error del campo.
    await expect(page.getByText('Elegí el rubro', { exact: true })).toHaveCount(2)
    await expect(page.getByText(/CUIT.*obligatorio/i)).toHaveCount(0)
    await expect(page).toHaveURL(ROUTES.newFactory)
  })

  test('informa el código, el CUIT y el nombre ya usados', async ({ page }) => {
    await page.goto(ROUTES.newFactory)

    // Código de OxyCAM, en minúsculas: no distingue mayúsculas.
    await fillNewFactory(page, { name: 'Fábrica nueva', code: 'oxy', category: 'Metalúrgica' })
    await page.getByRole('button', { name: 'Crear fábrica' }).click()
    await expect(page.getByText('El código ya está en uso').first()).toBeVisible()

    // CUIT de OxyCAM, con código libre.
    await fillNewFactory(page, { code: 'ZZ1', cuit: '30-79876543-0' })
    await page.getByRole('button', { name: 'Crear fábrica' }).click()
    await expect(page.getByText('Ya existe una fábrica registrada con ese CUIT 30-79876543-0.').first()).toBeVisible()

    // Nombre de OxyCAM, sin CUIT.
    await fillNewFactory(page, { name: 'OxyCAM', cuit: '' })
    await page.getByRole('button', { name: 'Crear fábrica' }).click()
    await expect(page.getByText('Ya existe una fábrica activa con ese nombre').first()).toBeVisible()
    await expect(page).toHaveURL(ROUTES.newFactory)
  })

  test('no reutiliza el código de una fábrica dada de baja (TDV)', async ({ page }) => {
    await page.goto(ROUTES.newFactory)
    await fillNewFactory(page, { name: 'Torneado Norte', code: 'TDV', category: 'Metalúrgica' })
    await page.getByRole('button', { name: 'Crear fábrica' }).click()

    await expect(page.getByText('El código ya está en uso').first()).toBeVisible()
    await expect(page).toHaveURL(ROUTES.newFactory)
  })

  test('valida el formato del CUIT, también con el último dígito mal', async ({ page }) => {
    await page.goto(ROUTES.newFactory)
    await fillNewFactory(page, { name: 'Otra fábrica', code: 'ZZ2', category: 'Metalúrgica' })

    for (const cuit of ['30-71234567-2', '123']) {
      await page.getByLabel('CUIT').fill(cuit)
      await page.getByRole('button', { name: 'Crear fábrica' }).click()
      await expect(page.getByText('El formato debe ser XX-XXXXXXXX-X')).toBeVisible()
      await expect(page).toHaveURL(ROUTES.newFactory)
    }
  })
})

test.describe('[DTC-248][CU-58] Reactivación al registrar de nuevo una fábrica', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'mrios' })

  test('registrar con su CUIT una fábrica dada de baja la reactiva junto con los encargados de su baja', async ({ page }) => {
    await page.goto(ROUTES.newFactory)
    await fillNewFactory(page, {
      name: 'Tornería Del Valle',
      code: 'tdv',
      cuit: '30-72222333-7',
      category: 'Metalúrgica',
    })
    await page.getByRole('button', { name: 'Crear fábrica' }).click()

    await expect(toast(page, /Fábrica reactivada/)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Tornería Del Valle' })).toBeVisible()
    await expect(page.getByText(/Código TDV/)).toBeVisible()
    await expect(page.getByText(/está dada de baja/)).toHaveCount(0)
    await expect(row(page, 'Rodolfo Vera')).toBeVisible()
  })

  test('con el CUIT de una fábrica dada de baja y otro código informa que no coincide y no reactiva', async ({ page }) => {
    await page.goto(ROUTES.newFactory)
    await fillNewFactory(page, {
      name: 'Tornería Del Valle',
      code: 'ABC',
      cuit: '30-72222333-7',
      category: 'Metalúrgica',
    })
    await page.getByRole('button', { name: 'Crear fábrica' }).click()

    await expect(page.getByText('El código no coincide con el de la fábrica dada de baja').first()).toBeVisible()
    await expect(page).toHaveURL(ROUTES.newFactory)
  })
})

test.describe('[DTC-248][CU-60] Listado de fábricas', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'mrios' })

  test('muestra solo las activas, con su código, y cuenta las fábricas activas', async ({ page }) => {
    await page.goto(ROUTES.factories)

    await expect(page.getByText('3 fábricas activas')).toBeVisible()
    await expect(rows(page)).toHaveCount(3)
    await expect(row(page, 'EDASA')).toContainText('EDA')
    await expect(row(page, 'OxyCAM')).toContainText('OXY')
    await expect(row(page, 'Agro Pampa')).toContainText('AGP')
    await expect(row(page, 'Tornería Del Valle')).toHaveCount(0)
  })

  test('"Incluir dadas de baja" muestra las de baja con la etiqueta "Dada de baja"', async ({ page }) => {
    await page.goto(ROUTES.factories)
    await page.getByText(INCLUDE_INACTIVE_FACTORIES).click()

    await expect(rows(page)).toHaveCount(4)
    await expect(row(page, 'Tornería Del Valle')).toContainText('Dada de baja')
    await expect(row(page, 'Tornería Del Valle')).toContainText('TDV')
    await expect(row(page, 'EDASA')).not.toContainText('Dada de baja')
  })

  test('busca por nombre, código y CUIT (con guiones) y filtra por rubro', async ({ page }) => {
    await page.goto(ROUTES.factories)
    const search = page.getByRole('searchbox', { name: 'Buscar por nombre, código o CUIT' })

    await search.fill('edasa')
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'EDASA')).toBeVisible()

    // "AGP" es el código de Agro Pampa y no está en su nombre.
    await search.fill('agp')
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'Agro Pampa')).toBeVisible()

    await search.fill('30-79876543-0')
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'OxyCAM')).toBeVisible()

    await search.fill('')
    await chooseOption(page.getByRole('combobox', { name: 'Filtrar por rubro' }), 'Autopartes')
    await expect(rows(page)).toHaveCount(1)
    await expect(row(page, 'EDASA')).toBeVisible()
  })
})

test.describe('[DTC-248][CU-60] Detalle de fábrica', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'mrios' })

  test('una fábrica dada de baja muestra el aviso, sin acciones, y sus encargados dados de baja', async ({ page }) => {
    await page.goto(detail.factory(4))

    await expect(page.getByRole('heading', { name: 'Tornería Del Valle' })).toBeVisible()
    await expect(
      page.getByText('Esta fábrica está dada de baja, igual que sus encargados. Su código TDV no se puede volver a usar.'),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Eliminar', exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Editar', exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Agregar encargado' })).toHaveCount(0)

    // Sus encargados solo se ven al incluir los dados de baja.
    await expect(row(page, 'Rodolfo Vera')).toHaveCount(0)
    await page.getByText(INCLUDE_INACTIVE_MANAGERS).click()
    await expect(row(page, 'Rodolfo Vera')).toBeVisible()
  })

  test('una fábrica sin condición de pago muestra "Sin condición de pago registrada."', async ({ page }) => {
    await page.goto(detail.factory(3))

    await expect(page.getByRole('heading', { name: 'Agro Pampa' })).toBeVisible()
    await expect(page.getByText('Sin condición de pago registrada.')).toBeVisible()
  })

  test('una fábrica que no existe muestra "No encontramos la fábrica que buscabas."', async ({ page }) => {
    await page.goto(detail.factory(99))

    await expect(page.getByText('No encontramos la fábrica que buscabas.')).toBeVisible()
  })
})

test.describe('[DTC-248][CU-59] Modificación de fábrica', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'mrios' })

  test('el código se muestra bloqueado y se modifican la dirección y la condición de pago', async ({ page }) => {
    await page.goto(detail.factory(2))
    await expect(page.getByRole('heading', { name: 'OxyCAM' })).toBeVisible()

    await page.getByRole('button', { name: 'Editar', exact: true }).click()
    await expect(page.getByLabel('Código')).toHaveValue('OXY')
    await expect(page.getByLabel('Código')).not.toBeEditable()
    await page.getByLabel('Dirección', { exact: true }).fill('Parque Industrial Ferreyra, Córdoba')
    await page.getByLabel('Condición de pago').fill('Transferencia a 30 días')
    await page.getByRole('button', { name: 'Guardar cambios' }).first().click()

    await expect(toast(page, 'Fábrica actualizada.')).toBeVisible()
    await expect(page.getByText('Parque Industrial Ferreyra, Córdoba')).toBeVisible()
    await expect(page.getByText('Transferencia a 30 días')).toBeVisible()
    await expect(page.getByText(/Código OXY/)).toBeVisible()
  })

  test('borra y agrega el CUIT, y no acepta el de otra fábrica', async ({ page }) => {
    await page.goto(detail.factory(3))
    await expect(page.getByRole('heading', { name: 'Agro Pampa' })).toBeVisible()

    // Borra el CUIT.
    await page.getByRole('button', { name: 'Editar', exact: true }).click()
    await page.getByLabel('CUIT').fill('')
    await page.getByRole('button', { name: 'Guardar cambios' }).first().click()
    await expect(toast(page, 'Fábrica actualizada.')).toBeVisible()
    await expect(page.getByText(/Sin CUIT/).first()).toBeVisible()

    // El CUIT de OxyCAM no se acepta.
    await page.getByRole('button', { name: 'Editar', exact: true }).click()
    await page.getByLabel('CUIT').fill('30-79876543-0')
    await page.getByRole('button', { name: 'Guardar cambios' }).first().click()
    await expect(page.getByText('Ya existe una fábrica registrada con ese CUIT 30-79876543-0.').first()).toBeVisible()

    // Uno libre sí.
    await page.getByLabel('CUIT').fill('30-70987654-2')
    await page.getByRole('button', { name: 'Guardar cambios' }).first().click()
    await expect(page.getByText(/CUIT 30-70987654-2/).first()).toBeVisible()
  })
})

test.describe('[DTC-248][CU-61] Baja de fábrica', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'mrios' })

  test('elimina una fábrica sin encargados activos, con motivo', async ({ page }) => {
    await page.goto(detail.factory(3))
    await page.getByRole('button', { name: 'Eliminar', exact: true }).click()

    const dialog = page.getByRole('dialog', { name: 'Eliminar fábrica' })
    await expect(dialog.getByText('La fábrica no tiene encargados activos.')).toBeVisible()
    await dialog.getByLabel('Motivo de la baja').fill('Dejó de operar')
    await dialog.getByRole('button', { name: 'Eliminar' }).click()

    await expect(toast(page, 'Fábrica eliminada.')).toBeVisible()
    await expect(dialog).toHaveCount(0)
  })

  test('elimina una fábrica junto con sus encargados activos, y cancelar no cambia nada', async ({ page }) => {
    await page.goto(detail.factory(1))
    await page.getByRole('button', { name: 'Eliminar', exact: true }).click()

    const dialog = page.getByRole('dialog', { name: 'Eliminar fábrica' })
    await expect(dialog.getByText(/Su código EDA no se va a poder volver a usar\./)).toBeVisible()
    await expect(dialog.getByText('Laura Gómez')).toBeVisible()
    await expect(dialog.getByText('Sofía Herrera')).toBeVisible()
    // Carlos Díaz ya estaba dado de baja por separado: no se lista.
    await expect(dialog.getByText('Carlos Díaz')).toHaveCount(0)
    await expect(dialog.getByText('También se eliminan sus 2 encargados (los de la lista).')).toBeVisible()

    // Cancelar: se cierra y la fábrica sigue activa.
    await dialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Eliminar', exact: true })).toBeVisible()
    await expect(page.getByText(/está dada de baja/)).toHaveCount(0)

    // Confirmar.
    await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
    await dialog.getByRole('button', { name: 'Eliminar' }).click()
    await expect(toast(page, 'Fábrica eliminada junto con sus 2 encargados.')).toBeVisible()
  })

  test('no elimina una fábrica con cotizaciones en curso y las lista', async ({ page }) => {
    await page.goto(detail.factory(2))
    await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
    await page
      .getByRole('dialog', { name: 'Eliminar fábrica' })
      .getByRole('button', { name: 'Eliminar' })
      .click()

    await expect(page.getByText('No se puede eliminar la fábrica: tiene 2 cotizaciones en curso.').first()).toBeVisible()
    await expect(page.getByText('COT-12-1').first()).toBeVisible()
    await expect(page.getByText('COT-15-2').first()).toBeVisible()
    await expect(page).toHaveURL(detail.factory(2))
    // Ni la fábrica ni sus encargados cambian.
    await expect(page.getByText(/está dada de baja/)).toHaveCount(0)
    await expect(row(page, 'Martín Pérez')).toBeVisible()
  })
})

test.describe('[DTC-318][CU-58][CU-41] Registrar un rubro desde "Nueva fábrica"', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'mrios' })

  test('el rubro nuevo queda elegido, se conserva lo cargado y la fábrica se crea con él', async ({ page }) => {
    await page.goto(ROUTES.newFactory)
    await fillNewFactory(page, { name: 'Fundidora Norte', code: 'FNT', cuit: '30-70987654-2' })
    await page.getByLabel('Dirección').fill('Ruta 9 Km 10')

    await page.getByRole('button', { name: '+ Registrar nuevo rubro' }).click()
    const dialog = page.getByRole('dialog', { name: 'Nuevo rubro' })
    await dialog.getByLabel('Nombre del rubro').fill('Siderurgia')
    await dialog.getByRole('button', { name: 'Crear rubro' }).click()

    await expect(toast(page, 'Rubro "Siderurgia" creado.')).toBeVisible()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByRole('combobox', { name: 'Rubro' })).toContainText('Siderurgia')
    // El alta del rubro no envía la fábrica ni borra sus datos.
    await expect(page).toHaveURL(ROUTES.newFactory)
    await expect(page.getByLabel('Nombre')).toHaveValue('Fundidora Norte')
    await expect(page.getByLabel('Código')).toHaveValue('FNT')
    await expect(page.getByLabel('CUIT')).toHaveValue('30-70987654-2')
    await expect(page.getByLabel('Dirección')).toHaveValue('Ruta 9 Km 10')

    await page.getByRole('button', { name: 'Crear fábrica' }).click()
    await expect(page.getByRole('heading', { name: 'Fundidora Norte' })).toBeVisible()
    await expect(page.getByText('Siderurgia').first()).toBeVisible()
  })

  test('con "Nueva fábrica" abierta desde un encargado, Escape cierra solo la ventana del rubro', async ({ page }) => {
    await page.goto(ROUTES.newCustomer)
    await page.getByRole('button', { name: '+ Registrar nueva fábrica' }).click()
    const factoryDialog = page.getByRole('dialog', { name: 'Nueva fábrica' })
    await factoryDialog.getByLabel('Nombre').fill('Fundidora Norte')

    await factoryDialog.getByRole('button', { name: '+ Registrar nuevo rubro' }).click()
    const categoryDialog = page.getByRole('dialog', { name: 'Nuevo rubro' })
    await categoryDialog.getByLabel('Nombre del rubro').fill('Siderurgia')
    await page.keyboard.press('Escape')
    await expect(categoryDialog).toHaveCount(0)
    await expect(factoryDialog.getByLabel('Nombre')).toHaveValue('Fundidora Norte')

    // Registrarlo también conserva lo cargado; después, Escape cierra la fábrica.
    await factoryDialog.getByRole('button', { name: '+ Registrar nuevo rubro' }).click()
    await categoryDialog.getByLabel('Nombre del rubro').fill('Siderurgia')
    await categoryDialog.getByRole('button', { name: 'Crear rubro' }).click()
    await expect(categoryDialog).toHaveCount(0)
    await expect(factoryDialog.getByRole('combobox', { name: 'Rubro' })).toContainText('Siderurgia')
    await expect(factoryDialog.getByLabel('Nombre')).toHaveValue('Fundidora Norte')
    await page.keyboard.press('Escape')
    await expect(factoryDialog).toHaveCount(0)
  })

  test('al editar una fábrica no se ofrece registrar un rubro', async ({ page }) => {
    await page.goto(detail.factory(1))
    await page.getByRole('button', { name: 'Editar', exact: true }).click()
    await expect(page.getByRole('combobox', { name: 'Rubro' })).toBeVisible()
    await expect(page.getByRole('button', { name: '+ Registrar nuevo rubro' })).toHaveCount(0)
  })
})
