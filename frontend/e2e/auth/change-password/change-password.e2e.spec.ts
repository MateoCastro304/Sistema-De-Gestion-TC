import { expect, test, toast } from '../../support/fixtures'
import { ROUTES } from '../../support/routes'
import { changeSession, DEMO_PASSWORD } from '../../support/session'
import type { Page } from '@playwright/test'

/**
 * Cambiar contraseña (HU-54, CU-54, Sprint 3). Usuarios de `users.db.ts`
 * (contraseña Castro1977): fpaz (EC) para el flujo principal y rsanchez (JT,
 * un rol sin módulos) para el acceso de cualquier rol.
 *
 * Pantalla esperada (la del prototipo): en el menú de usuario de la topbar,
 * "Cambiar contraseña" abre la ventana "Cambiar contraseña" con los campos
 * "Contraseña actual", "Nueva contraseña" y "Repetir nueva contraseña", y el
 * botón "Cambiar contraseña". La política de la nueva, la actual incorrecta
 * y la reutilizada vienen de la API; los vacíos y la confirmación distinta
 * se validan en el cliente, sin llamar a la API.
 */

const NEW_PASSWORD = 'Torneria2027'
const CHANGED_TOAST = 'Contraseña actualizada. La anterior ya no sirve para ingresar.'

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Cambiar contraseña' })

/** Abre la ventana desde el menú de usuario. */
async function openChangePassword(page: Page) {
  await page.getByRole('button', { name: 'Menú de usuario' }).click()
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click()
  await expect(dialog(page)).toBeVisible()
}

/** Completa la ventana y toca "Cambiar contraseña". `repeat` por defecto repite la nueva. */
async function submitChange(page: Page, current: string, next: string, repeat: string = next) {
  const form = dialog(page)
  await form.getByLabel('Contraseña actual', { exact: true }).fill(current)
  await form.getByLabel('Nueva contraseña', { exact: true }).fill(next)
  await form.getByLabel('Repetir nueva contraseña', { exact: true }).fill(repeat)
  await form.getByRole('button', { name: 'Cambiar contraseña', exact: true }).click()
}

async function login(page: Page, username: string, password: string) {
  await page.getByLabel('Nombre de usuario').fill(username)
  await page.getByLabel('Contraseña', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click()
}

/** Cuenta los pedidos a `POST /api/auth/change-password`. */
function countChangeRequests(page: Page) {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/api/auth/change-password')) {
      requests.push(request.url())
    }
  })
  return requests
}

test.describe('[DTC-214][CU-54] Cambiar contraseña', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'fpaz' })

  test.beforeEach(async ({ page }) => {
    await page.goto(ROUTES.home)
    await openChangePassword(page)
  })

  test('cambia la contraseña, cierra la ventana y avisa que la anterior ya no sirve', async ({ page }) => {
    await submitChange(page, DEMO_PASSWORD, NEW_PASSWORD)
    await expect(toast(page, CHANGED_TOAST)).toBeVisible()
    await expect(dialog(page)).toHaveCount(0)
  })

  test('después del cambio, la anterior no sirve para ingresar y la nueva sí', async ({ page }) => {
    await submitChange(page, DEMO_PASSWORD, NEW_PASSWORD)
    await expect(dialog(page)).toHaveCount(0)

    // Sin recargar: los mocks vuelven a la semilla con cada `goto`.
    await page.getByRole('button', { name: 'Menú de usuario' }).click()
    await page.getByRole('button', { name: 'Cerrar sesión' }).click()
    await expect(page.getByRole('heading', { name: 'Ingresar' })).toBeVisible()

    await login(page, 'fpaz', DEMO_PASSWORD)
    await expect(page.getByRole('alert').filter({ hasText: 'Usuario o contraseña incorrectos' })).toBeVisible()

    await login(page, 'fpaz', NEW_PASSWORD)
    await expect(page.getByRole('heading', { name: 'Ingresar' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Menú de usuario' })).toBeVisible()
  })

  test('la sesión que hizo el cambio sigue abierta y puede volver a cambiar la contraseña', async ({ page }) => {
    await submitChange(page, DEMO_PASSWORD, NEW_PASSWORD)
    await expect(dialog(page)).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Ingresar' })).toHaveCount(0)

    // La misma sesión, con su mismo token, sigue siendo aceptada.
    await openChangePassword(page)
    await submitChange(page, NEW_PASSWORD, 'Otra2028clave')
    await expect(toast(page, CHANGED_TOAST)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Ingresar' })).toHaveCount(0)
  })

  test('con la contraseña actual incorrecta marca el campo y no cierra la ventana', async ({ page }) => {
    await submitChange(page, 'no-es-esta1', NEW_PASSWORD)
    await expect(dialog(page).getByText('La contraseña actual es incorrecta')).toBeVisible()
    await expect(dialog(page)).toBeVisible()
    await expect(toast(page, CHANGED_TOAST)).toHaveCount(0)
  })

  test('si la confirmación no coincide avisa y no llama a la API', async ({ page }) => {
    const requests = countChangeRequests(page)
    await submitChange(page, DEMO_PASSWORD, NEW_PASSWORD, 'Distinta2027')
    await expect(dialog(page).getByText('Las contraseñas nuevas no coinciden')).toBeVisible()
    await expect(dialog(page)).toBeVisible()
    expect(requests).toHaveLength(0)
  })

  test('con los campos vacíos marca cada uno y no llama a la API', async ({ page }) => {
    const requests = countChangeRequests(page)
    await dialog(page).getByRole('button', { name: 'Cambiar contraseña', exact: true }).click()
    await expect(dialog(page).getByText('Ingresá tu contraseña actual')).toBeVisible()
    await expect(dialog(page).getByText('Ingresá la nueva contraseña')).toBeVisible()
    await expect(dialog(page).getByText('Repetí la nueva contraseña')).toBeVisible()
    expect(requests).toHaveLength(0)
  })

  test('nueva corta y sin número: dice qué falta', async ({ page }) => {
    await submitChange(page, DEMO_PASSWORD, 'abc')
    await expect(
      dialog(page).getByText(
        'La contraseña no cumple con los requisitos establecidos. Falta: mínimo 8 caracteres y al menos un número.',
      ),
    ).toBeVisible()
    await expect(dialog(page)).toBeVisible()
  })

  test('nueva sin número: dice que falta un número', async ({ page }) => {
    await submitChange(page, DEMO_PASSWORD, 'abcdefghij')
    await expect(
      dialog(page).getByText('La contraseña no cumple con los requisitos establecidos. Falta: al menos un número.'),
    ).toBeVisible()
  })

  test('nueva corta con número: dice que falta el largo mínimo', async ({ page }) => {
    await submitChange(page, DEMO_PASSWORD, 'abc1')
    await expect(
      dialog(page).getByText('La contraseña no cumple con los requisitos establecidos. Falta: mínimo 8 caracteres.'),
    ).toBeVisible()
  })

  test('nueva de 73 caracteres: admite como máximo 72', async ({ page }) => {
    const tooLong = 'a'.repeat(72) + '1'
    await submitChange(page, DEMO_PASSWORD, tooLong)
    await expect(dialog(page).getByText('La contraseña admite como máximo 72 caracteres')).toBeVisible()
    await expect(dialog(page)).toBeVisible()
  })

  test('nueva igual a la actual: pide elegir otra', async ({ page }) => {
    await submitChange(page, DEMO_PASSWORD, DEMO_PASSWORD)
    await expect(
      dialog(page).getByText('La nueva contraseña tiene que ser distinta de la actual. Elegí otra.'),
    ).toBeVisible()
    await expect(dialog(page)).toBeVisible()
  })
})

/** Observaciones del equipo sobre la ventana y sobre otra sesión abierta del mismo usuario. */
test.describe('[DTC-214][CU-54] Cambiar contraseña: uso de la ventana y otras sesiones', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'fpaz' })

  const loginHeading = (page: Page) => page.getByRole('heading', { name: 'Ingresar' })

  test.beforeEach(async ({ page }) => {
    await page.goto(ROUTES.home)
    await openChangePassword(page)
  })

  test('seleccionar texto adentro y soltar el mouse afuera no cierra la ventana; un click en el fondo sí', async ({
    page,
  }) => {
    const field = dialog(page).getByLabel('Contraseña actual', { exact: true })
    await field.fill(DEMO_PASSWORD)
    const box = await field.boundingBox()
    if (!box) throw new Error('El campo no está en pantalla')

    await page.mouse.move(box.x + box.width - 10, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(5, 5, { steps: 5 })
    await page.mouse.up()
    await expect(dialog(page)).toBeVisible()

    await page.mouse.click(5, 5)
    await expect(dialog(page)).toHaveCount(0)
  })

  test('cada ojo muestra solo su contraseña', async ({ page }) => {
    const form = dialog(page)
    const current = form.getByLabel('Contraseña actual', { exact: true })
    const next = form.getByLabel('Nueva contraseña', { exact: true })
    const repeat = form.getByLabel('Repetir nueva contraseña', { exact: true })

    // Los ojos van en el orden de los campos: actual, nueva y repetir.
    await form.getByRole('button', { name: 'Mostrar contraseña' }).nth(1).click()
    await expect(next).toHaveAttribute('type', 'text')
    await expect(current).toHaveAttribute('type', 'password')
    await expect(repeat).toHaveAttribute('type', 'password')

    await form.getByRole('button', { name: 'Ocultar contraseña' }).click()
    await expect(next).toHaveAttribute('type', 'password')
  })

  test('Tab pasa de un campo al siguiente sin detenerse en el ojo', async ({ page }) => {
    const form = dialog(page)
    await form.getByLabel('Contraseña actual', { exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(form.getByLabel('Nueva contraseña', { exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(form.getByLabel('Repetir nueva contraseña', { exact: true })).toBeFocused()
  })

  test('si cambiaron la contraseña desde otra sesión, al enviar lleva al ingreso', async ({ page }) => {
    await changeSession(page, { closedElsewhere: true })
    await submitChange(page, DEMO_PASSWORD, NEW_PASSWORD)
    await expect(loginHeading(page)).toBeVisible()
    await expect(toast(page, 'La autenticación es requerida.')).toHaveCount(0)
  })
})

test.describe('[DTC-214][CU-54] Cerrar sesión con la sesión cerrada desde otro lado', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'fpaz' })

  test('cerrar sesión lleva al ingreso aunque la sesión ya no exista', async ({ page }) => {
    await page.goto(ROUTES.home)
    await expect(page.getByRole('button', { name: 'Menú de usuario' })).toBeVisible()
    await changeSession(page, { closedElsewhere: true })
    await page.getByRole('button', { name: 'Menú de usuario' }).click()
    await page.getByRole('button', { name: 'Cerrar sesión' }).click()
    await expect(page.getByRole('heading', { name: 'Ingresar' })).toBeVisible()
  })
})

test.describe('[DTC-214][CU-54] Cambiar contraseña con un rol sin módulos', { tag: '@sprint3' }, () => {
  test.use({ sessionUser: 'rsanchez' })

  test('un Jefe de Taller también cambia su contraseña desde el menú', async ({ page }) => {
    await page.goto(ROUTES.home)
    await openChangePassword(page)
    await submitChange(page, DEMO_PASSWORD, NEW_PASSWORD)
    await expect(toast(page, CHANGED_TOAST)).toBeVisible()
    await expect(dialog(page)).toHaveCount(0)
  })
})
