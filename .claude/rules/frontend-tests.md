---
paths:
    - "frontend/e2e/**"
    - "frontend/playwright.config.ts"
---

# Cómo se escriben las pruebas del frontend

La guía completa está en `docs/testing/pruebas-frontend.md`; los mocks que usan, en
`docs/arquitectura/frontend-mocks.md`. El frontend tiene **un solo nivel: E2E con Playwright contra los mocks
de MSW**. No hace falta backend ni Docker.

## Qué se prueba

- **Los criterios de aceptación definen qué está terminado.** Cada escenario de la HU tiene su test, o se dice
  cuál queda sin cubrir y por qué (por ejemplo, porque es solo de la API).
- **Los tests van antes que la pantalla.** Un test nuevo nace en rojo y tiene que fallar porque la pantalla no
  existe, no por un error del propio test.
- Pocos tests por feature: el camino feliz y las reglas que se ven en pantalla (unicidad, bajas bloqueadas,
  validaciones, acceso denegado). La lógica pura (un cálculo, un schema de zod) no va acá.
- Los textos salen del prototipo y del contrato; los datos, de la semilla de los mocks. No se inventan.

## Dónde y cómo

- Un archivo por feature: `frontend/e2e/<area>/<feature>/<feature>.e2e.spec.ts`.
- `describe` con la HU y los CU entre corchetes y la etiqueta del sprint:
  `test.describe('[DTC-33][CU-53] Iniciar sesión', { tag: '@sprint2' }, …)`. Sin etiqueta, el test no corre en
  ningún proyecto. Un sprint nuevo necesita su proyecto en `playwright.config.ts` y su script en
  `package.json`: es un cambio de configuración, se pregunta antes.
- Títulos en castellano, describiendo lo que hace el usuario.
- **Selectores accesibles**, en este orden: `getByRole` (con `name`), `getByLabel`, `getByText`. Nada de clases
  CSS ni `data-testid`, salvo `row()` / `rows()` de `fixtures.ts`. Si un elemento no se encuentra por rol o
  rótulo, primero se revisa la accesibilidad de la pantalla, no el selector.
- Para una opción cuyo texto está contenido en otra ("Acero" y "Acero inoxidable"), regex exacta
  (`/^Acero$/`).
- La sesión se arma con `test.use({ sessionUser })` y un usuario del rol que corresponde; las variantes, con
  `seedSession` y `changeSession` de `e2e/support/session.ts`.
- Las URLs salen de `e2e/support/routes.ts`; una ruta nueva se agrega ahí.
- **Nada de `src/` se importa desde `e2e/`**: los tests ven la app como un usuario.
- Cada test es independiente: cada `page.goto` vuelve a la semilla. Si se cambia una semilla, se revisan los
  tests que la nombran.

## Cuando un test falla

- Si falla la pantalla, se arregla la pantalla. El test se cambia solo si está mal, y se dice por qué citando
  el contrato o el prototipo.
- Los sprints cerrados (`npm run test:e2e:sprint1`, `test:e2e:sprint2`, …) tienen que seguir en verde.
- Si todos fallan en milisegundos con `Executable doesn't exist`, falta el navegador:
  `npx playwright install chromium`. No es un error del código.
- Un test que falla deja `e2e/.report` y `e2e/.results`; mientras existan, `npm run lint` falla. Se borran
  antes del lint.
