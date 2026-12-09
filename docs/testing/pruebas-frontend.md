# Testing del frontend

Tests **E2E con Playwright** del frontend, separados por feature y por sprint.
Corren contra la app real (Vite en modo dev) con los **mocks de MSW** prendidos:
no hace falta backend, base de datos ni Docker.

> Esta suite prueba **el frontend**: pantallas, navegación, validaciones y cómo
> se muestran las respuestas de la API. La integración con el backend real la
> cubren las pruebas de integración del backend, descriptas en
> [`docs/testing/pruebas-backend.md`](pruebas-backend.md).

## Cómo se corre

Desde `frontend/`:

```bash
npm install
npx playwright install chromium   # una sola vez por máquina
```

| Comando                    | Qué hace                                                          |
| -------------------------- | ----------------------------------------------------------------- |
| `npm run test:e2e`         | Todos los tests                                                   |
| `npm run test:e2e:sprint1` | Sólo el Sprint 1                                                  |
| `npm run test:e2e:sprint2` | Sólo el Sprint 2                                                  |
| `npm run test:e2e:sprint3` | Sólo el Sprint 3                                                  |

Los sprints cerrados (hoy el 1 y el 2) **tienen que estar siempre en verde**. Los
tests de una historia en curso nacen en rojo y pasan a verde con su pantalla.
| `npm run test:e2e:ui`      | Modo interactivo de Playwright (ver, pausar, repetir cada test)   |
| `npm run test:e2e:report`  | Abre el último reporte HTML                                       |

Algunas variantes útiles:

```bash
npx playwright test e2e/catalogs/suppliers          # un feature
npx playwright test -g "CU-41"                      # por caso de uso
npx playwright test --project=sprint-1 --headed     # viendo el navegador
```

Playwright levanta solo el dev server en el puerto **5180** con
`VITE_USE_MOCKS=true` (gana sobre lo que diga `.env.local`). Si ya hay uno
corriendo en ese puerto lo reutiliza. El reporte queda en `e2e/.report/` y los
traces de los tests que fallan en `e2e/.results/` (los dos en `.gitignore`).
Ese servidor reutilizado puede ser de otro proyecto que use el mismo puerto:
en ese caso los tests corren contra otra app y fallan o se cuelgan, así que
hay que liberar el 5180 antes de correrlos.

En algunas máquinas, con la cantidad de workers que Playwright elige por
defecto, el dev server no da abasto y muchos tests se cortan por tiempo en
`page.goto` (fallan tests de cualquier feature, no de una sola). Se corre con
menos workers: `npx playwright test --workers=1` (o `--workers=2`), y para la
verificación, `node scripts/verificar.mjs --front --workers 1`, que también
vale con `--rapido --e2e <ruta>`. Con 1 worker la suite entera tarda unos 25
minutos.

## Estructura

Los tests siguen la misma estructura de `src/features/`: un archivo por feature.

```
frontend/
├── playwright.config.ts           # proyectos sprint-1 / sprint-2 / sprint-3, dev server con mocks
├── tsconfig.e2e.json              # TypeScript de los tests (lo chequea `npm run build`)
└── e2e/
    ├── support/                   # lo compartido por todos los tests
    │   ├── fixtures.ts            # `test` con la opción `sessionUser` + helpers de UI
    │   ├── session.ts             # usuarios de ejemplo y sesión precargada
    │   └── routes.ts              # todas las URLs que usan los tests
    ├── auth/
    │   ├── session.e2e.spec.ts            # Sprint 2: ingreso, cierre de sesión, acceso por rol
    │   └── change-password/change-password.e2e.spec.ts # Sprint 3: cambiar contraseña
    └── catalogs/
        ├── categories/categories.e2e.spec.ts      # Sprint 1: rubros
        ├── customers/customers.e2e.spec.ts        # Sprint 1: encargados
        ├── customers/factories.e2e.spec.ts        # Sprint 1: fábricas (mismo feature que encargados)
        ├── suppliers/suppliers.e2e.spec.ts        # Sprint 1: proveedores
        ├── employees/employees.e2e.spec.ts        # Sprint 2: empleados
        ├── users/users.e2e.spec.ts                # Sprint 2: usuarios
        ├── process-types/process-types.e2e.spec.ts # Sprint 2: tipos de proceso
        └── materials/materials.e2e.spec.ts        # Sprint 2: materiales
    └── quotations/
        ├── quotations/quotations.e2e.spec.ts      # Sprint 3: registrar cotización
        └── commercial-conditions/commercial-conditions.e2e.spec.ts # Sprint 3: condiciones comerciales
```

## Convenciones

- **Nombre de archivo:** `<feature>.e2e.spec.ts` (convención del repo:
  `<tema>.<nivel>.spec.ts`). Playwright sólo toma esos archivos.
- **`describe` con los casos de uso entre corchetes** y la etiqueta del sprint:

  ```ts
  test.describe('[CU-41][CU-42][CU-43][CU-44] Rubros', { tag: '@sprint1' }, () => { ... })
  ```

  La etiqueta decide en qué proyecto corre (`@sprint1` → `sprint-1`). Un test
  sin etiqueta no corre en ningún proyecto.
- **Títulos en castellano**, describiendo lo que hace el usuario: "registra un
  rubro nuevo y valida el largo mínimo".
- **Pocos tests por feature** (4 a 6): el camino feliz de cada CU y las reglas de
  negocio que se ven en pantalla (unicidad, bajas bloqueadas, validaciones). Lo
  que es lógica pura (un cálculo, un schema de zod) no va acá.
- **Selectores accesibles**, en este orden: `getByRole` (con `name`),
  `getByLabel`, `getByText`. Nada de clases CSS ni `data-testid`, salvo la
  fila de un listado (`row()` en `fixtures.ts`), porque el `Table` en modo
  tarjetas no tiene roles. Si un test no encuentra un campo por su rótulo,
  casi siempre es un problema de accesibilidad de la pantalla, no del test.
- **Cada test es independiente.** Cada `page.goto` recarga la app y los mocks
  vuelven a su semilla, así que el orden no importa y corren en paralelo.
- **Los datos se nombran como están en la semilla** ("EDASA", "Laura Gómez",
  "wcastro"). Si se cambia la semilla de un mock, hay que revisar sus tests.

### Helpers (`e2e/support/fixtures.ts`)

| Helper                          | Para qué                                                                |
| ------------------------------- | ----------------------------------------------------------------------- |
| `test.use({ sessionUser })`     | Arranca el test con la sesión de ese usuario (ver abajo)                |
| `toast(page, texto)`            | El aviso flotante con ese texto                                          |
| `chooseOption(combobox, op)`    | Elige una opción del `Select` propio de la app (o de un `<select>`)     |
| `chooseOptions(combobox, ops)`  | Varias opciones de un desplegable múltiple ("Permisos")                 |
| `rows(page)` / `row(page, txt)` | Las filas de un listado / la que contiene ese texto                     |

## Datos y sesión

Los tests usan los mocks de la API: cómo funcionan, qué datos traen y cómo se
agregan está en [frontend-mocks.md](../arquitectura/frontend-mocks.md). Lo que importa para escribir un test:

- **Cada `page.goto` vuelve a la semilla.** Los datos que crea un test no los ve
  otro, y si un test crea algo y navega con un link (sin recargar), lo sigue viendo.
- **Los usuarios de ejemplo** y su rol están en [frontend-mocks.md](../arquitectura/frontend-mocks.md#sesión-simulada).
- **`test.use({ sessionUser: 'mrios' })`** arranca el test logueado: escribe la
  sesión simulada en `localStorage` antes de que cargue la app, y cuando la app
  pide `POST /auth/refresh` al arrancar, el mock la reconoce. Sin `sessionUser`
  el test arranca sin sesión. Para una sesión vencida por inactividad,
  `seedSession(page, usuario, { expiredByInactivity: true })` de
  `e2e/support/session.ts`.
- **`changeSession(page, cambios)`** cambia la sesión ya abierta en medio del
  test, sin esperar los tiempos reales: `accessTokenExpired` (venció el token de
  15 minutos), `maxDurationReached` (pasaron los 7 días) y `refreshRevoked` (el
  refresh token ya fue reemplazado). Se usa después de que la app arrancó.
- Los tests del Sprint 1 ya usan el usuario del rol que les corresponde
  (`mrios` para clientes, `lbenitez` para proveedores), así que no hay que
  tocarlos cuando los mocks empiecen a pedir sesión.

## Cobertura

### Sprint 1 — 21 tests, en verde

| Feature     | Archivo                                     | Casos de uso    | Qué cubre                                                                                     |
| ----------- | ------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------- |
| Rubros      | `catalogs/categories/categories.e2e.spec.ts`  | CU-41 a CU-44   | Listado y búsqueda sin acentos, alta y mínimo de 3, nombre repetido, reactivación (el alta de un dado de baja se ve como un alta), edición, baja bloqueada por fábricas activas |
| Encargados  | `catalogs/customers/customers.e2e.spec.ts`    | CU-01 a CU-04   | Listado con fábrica, búsqueda, alta, "al menos un contacto", mail repetido en la fábrica, edición, baja |
| Fábricas    | `catalogs/customers/factories.e2e.spec.ts`    | CU-58 a CU-61   | Búsqueda por CUIT y filtro por rubro, alta que abre "Agregar encargado", CUIT inválido y repetido, edición sin CUIT, baja bloqueada con encargados y baja permitida |
| Proveedores | `catalogs/suppliers/suppliers.e2e.spec.ts`    | CU-33 a CU-36   | Listado sin dados de baja, búsqueda por CUIT, filtro por tipo, alta, razón social repetida, edición, baja múltiple |

### Sprint 2 — 78 tests, en verde

Se escribieron antes que las pantallas, a partir del prototipo y del contrato,
y cada feature se dio por terminada al llevar su archivo a verde.

| Feature          | Archivo                                           | Casos de uso       | Qué cubre                                                                                    |
| ---------------- | ------------------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------- |
| Sesión           | `auth/session.e2e.spec.ts`                          | CU-53, CU-52, RNF09 | Redirección al ingreso, campos vacíos, credenciales malas, usuario dado de baja, bloqueo al 5.º intento, usuario bloqueado, pantalla inicial por rol y recarga, inicio vacío (JT), sesión expirada, acceso denegado, cerrar sesión, confirmación con datos sin guardar. Con la sesión abierta (`[DTC-33][CU-53]`): token vencido renovado con un solo refresh, sesión vencida a los 7 días y refresh token reusado. Detalle en [`src/features/auth/README.md`](../../frontend/src/features/auth/README.md) |
| Empleados        | `catalogs/employees/employees.e2e.spec.ts`          | CU-45, CU-47       | Listado, búsqueda por puesto, dados de baja, alta, obligatorios, DNI repetido, detalle con y sin usuario |
| Usuarios         | `catalogs/users/users.e2e.spec.ts`                  | CU-05, CU-07       | Listado con bloqueados, filtro por rol, dados de baja, alta con nombre propuesto, validaciones, usuario repetido, empleado que ya tiene usuario, aviso de bloqueado. Con `[DTC-129]`: buscador de empleado que se abre al hacer clic, "+ Registrar empleado" sin perder lo cargado y llegada con `?employeeId=`. Con `[DTC-131]`: orden por nombre de usuario, búsqueda sin acentos, sin resultados, detalle desde el listado, inactivo, inexistente y acceso denegado (`mrios`) |
| Tipos de proceso | `catalogs/process-types/process-types.e2e.spec.ts`  | CU-09, CU-10, CU-11 | Un `describe` por historia (DTC-203/204/205). Listado ordenado, búsqueda y sin resultados; detalle con historial; alta con precios vinculados, cotización precargada y "Restablecer", sin cotización (502), obligatorios, precios inválidos y nombre repetido; modificación por dólar y por pesos con "Confirmar cambios", sólo descripción, nombre de otro tipo y "No hay cambios para guardar"; acceso denegado a JT, ER, ERP y AS |
| Materiales       | `catalogs/materials/materials.e2e.spec.ts`          | CU-37, CU-39       | Filtro por material con orden natural, búsqueda por calidad, alta con la grafía existente, obligatorios y combinación repetida. Con `[DTC-116]`: nombre nuevo escrito a mano que entra al filtro y sugerencias del campo "Material" (`<datalist>`). Con `[DTC-118]`: filtro y búsqueda combinados, orden del catálogo, sin resultados, opciones del filtro y acceso denegado (`wcastro`) |

### Sprint 3

| Feature      | Archivo                                       | Casos de uso | Qué cubre |
| ------------ | --------------------------------------------- | ------------ | --------- |
| Cotizaciones | `quotations/quotations/quotations.e2e.spec.ts` | CU-14 (DTC-1) | 29 tests. Datos generales: alta desde una solicitud Pendiente, asignada a otro EC, segunda cotización, número no reutilizado, solicitud cerrada, campos vacíos e inválidos, valor del dólar propuesto o caído (502), cancelar, datos y documentación de la solicitud, acceso denegado (ERP y JT, un test por usuario). Carga del borrador: retomar, salir, editar datos generales (con y sin cambios, inválidos), emitida sin acciones, eliminar (única o no, cancelar), emitir (vencimiento en días hábiles con el reloj fijo en el viernes 20/11/2026, sin ítems, sin condición de pago, cancelar). Escenarios sin test, en `.claude/plans/HU-14/tests-front.md` |
| Cambiar contraseña | `auth/change-password/change-password.e2e.spec.ts` | CU-54 (DTC-214) | 12 tests. Cambio exitoso con aviso, la anterior deja de servir y la nueva sí (cierra sesión y reingresa sin recargar), la sesión sigue abierta, actual incorrecta, confirmación distinta y campos vacíos sin llamar a la API, cada mensaje de la política (8 caracteres, número, los dos, máximo 72), nueva igual a la actual y un rol sin módulos (JT). Escenarios sin test, en `.claude/plans/HU-54/tests-front.md` |
| Condiciones comerciales | `quotations/commercial-conditions/commercial-conditions.e2e.spec.ts` | CU-14.3 (DTC-229) | 24 tests. Condición sugerida de la fábrica o a mano, carga completa con vista previa y resumen (escenario 1), sin descuentos ni seña con redondeo, validaciones (obligatoria, solo espacios, motivo y porcentaje juntos, rango, 0,01 y 99,99, tres decimales, tope de 200), recálculo de la seña, modificar y quitar descuentos, cancelar con y sin cambios, sin ítems (botón deshabilitado), emitida, inexistente y acceso denegado (ERP, JT, ER, AT y AS, un test por usuario). Escenarios sin test, en `.claude/plans/HU-14.3/tests-front.md` |

- Los mocks vuelven a la semilla con cada `page.goto`. Para seguir en la misma
  sesión de mocks después de navegar (por ejemplo, eliminar y volver a cotizar),
  el test navega dentro de la app sin recargar (`goInApp`).

## Tests antes que la pantalla

Los tests de una historia se escriben **antes** que su pantalla y son su
especificación ejecutable: nacen en rojo y la historia está terminada cuando su
archivo pasa a verde (así se hicieron los del Sprint 2).

- Cada criterio de aceptación de la historia tiene su test, o se dice por qué no
  se puede probar en el navegador (ver "Pendientes y observaciones").
- Los textos (títulos, rótulos, botones, mensajes) salen del **prototipo**
  (`docs/prototipo/`) y del **contrato**; los datos, de la semilla de los mocks.
- Las URLs nuevas se agregan en `e2e/support/routes.ts`, el único lugar donde
  los tests las nombran.
- Un test nuevo tiene que fallar porque la pantalla no existe, no por un error
  del propio test.
- Si al implementar se decide otra cosa que lo que espera el test, se cambia el
  test en el mismo PR y se dice por qué.

## Pendientes y observaciones

- Lo que no está mockeado (los tiempos reales de la sesión y la tolerancia de
  30 segundos del refresh token) tampoco se puede probar acá: ver
  [frontend-mocks.md](../arquitectura/frontend-mocks.md#lo-que-no-está-mockeado).
- Los tests corren sólo en Chromium y en escritorio. El menú de celular no está
  cubierto.
- **Timeouts por paralelismo:** en algunas máquinas, con la cantidad de workers
  por defecto (también dentro de `node scripts/verificar.mjs --front`) el dev
  server no da abasto y muchos tests se cortan en `page.goto`. Con
  `npx playwright test --workers=1` la suite entera pasa (167 tests, unos 24
  minutos).
- **Paginación sin probar** en Empleados, Usuarios y Materiales: las semillas
  tienen menos de 20 registros y no llegan a una segunda página.
- **Sólo de la API, sin test de pantalla:** el rol inexistente en `GET /users`
  (400) y los filtros de más de 60 caracteres en `GET /materials` (400). La
  pantalla nunca los manda; los rechazan el mock y el backend.
- Al elegir una opción cuyo texto está contenido en otra ("Acero" y "Acero
  inoxidable", "Jefe" y "Jefe de taller"), usar una regex exacta (`/^Acero$/`):
  `getByRole('option', { name })` busca por "contiene".
- No están en CI. Para sumarlos, en el job `frontend` de `.github/workflows/ci.yaml`
  alcanza con `npx playwright install --with-deps chromium` y
  `npm run test:e2e:sprint1`.
