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
| `npm run test:e2e:sprint4` | Sólo el Sprint 4                                                  |

Los sprints cerrados (hoy del 1 al 3) **tienen que estar siempre en verde**. Los
tests de una historia en curso nacen en rojo y pasan a verde con su pantalla.
| `npm run test:e2e:ui`      | Modo interactivo de Playwright (ver, pausar, repetir cada test)   |
| `npm run test:e2e:report`  | Abre el último reporte HTML                                       |

Algunas variantes útiles:

```bash
npx playwright test e2e/catalogs/suppliers          # un feature
npx playwright test -g "CU-41"                      # por caso de uso
npx playwright test --project=sprint-1 --headed     # viendo el navegador
```

Playwright arma un build con mocks (`npm run build:e2e`, ~8 s) y lo sirve con
`vite preview` en el puerto **5180**, con `VITE_USE_MOCKS=true` (gana sobre lo
que diga `.env.local`). El build es en modo desarrollo porque los mocks solo
arrancan con `import.meta.env.DEV`, y queda en `node_modules/.cache/dist-e2e`
(git y ESLint ya lo ignoran). Contra un build cada página carga un bundle en vez
de cientos de módulos sueltos del dev server, y la suite completa tarda un tercio
menos (~3,5 min). Como cada corrida reconstruye, **no reutiliza** un servidor que ya
esté en el 5180 (serviría un build viejo): si el puerto está ocupado, la corrida
falla al arrancar. Tampoco ve los cambios en vivo: para eso se vuelve a correr.
El reporte queda en `e2e/.report/` y los traces de los tests que fallan en
`e2e/.results/` (los dos en `.gitignore`).

Ajustes de la configuración que hacen a la velocidad y a la estabilidad:

- **Chromium completo, no el "headless shell"** (`channel: 'chromium'` en cada
  proyecto de `playwright.config.ts`): en Windows el shell tarda de 2 a 6 s en
  abrir cada pestaña, y cada test abre la suya; el Chromium completo, 0,3 s. Lo
  instala el mismo `npx playwright install chromium`. Trae visor de PDF
  (`navigator.pdfViewerEnabled`), como el navegador de los usuarios.
- **Vite no vigila `e2e/`** (`server.watch.ignored` en `vite.config.ts`):
  Playwright guarda trazas con archivos `.html` en `e2e/.results/`, y si Vite los
  viera recargaría todas las páginas abiertas; con varios tests en paralelo, el
  que justo estaba cargando quedaría con la pantalla en blanco. (Con el build
  servido por `vite preview` ya no hay vigilancia, pero el ajuste sigue sirviendo
  para `npm run dev`.)
- **Workers por defecto** (Playwright usa la mitad de los núcleos): en una máquina
  de 16 núcleos son 8; con 12 los navegadores se disputan la CPU y la suite tarda
  más. Por eso no se fija un número en `playwright.config.ts`.
- **ESLint con caché** (`--cache` en `npm run lint`, en `node_modules/.cache/eslint/`):
  sin cambios tarda ~7 s (sin caché, ~26). `verificar.mjs --front` (la completa) lo
  corre sin caché, porque las reglas con tipos pueden no notar que un archivo
  cambió por un cambio en otro; la rápida, con caché.

Si en alguna máquina los E2E igual se cortan por tiempo (fallan tests de
cualquier feature, no de una sola), se corren con menos workers:
`npx playwright test --workers=1` (o `--workers=2`), y para la verificación,
`node scripts/verificar.mjs --front --workers 1`, que también vale con
`--rapido --e2e <ruta>`.

## Estructura

Los tests siguen la misma estructura de `src/features/`: un archivo por feature.

```
frontend/
├── playwright.config.ts           # proyectos sprint-1 a sprint-4, build con mocks (vite preview)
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
        ├── customers/customers.e2e.spec.ts        # Sprint 1 y 3: encargados
        ├── customers/factories.e2e.spec.ts        # Sprint 3: fábricas (mismo feature que encargados)
        ├── suppliers/suppliers.e2e.spec.ts        # Sprint 1: proveedores
        ├── employees/employees.e2e.spec.ts        # Sprint 2: empleados
        ├── users/users.e2e.spec.ts                # Sprint 2: usuarios
        ├── process-types/process-types.e2e.spec.ts # Sprint 2: tipos de proceso
        └── materials/materials.e2e.spec.ts        # Sprint 2: materiales
    └── quotations/
        ├── quotations/quotations.e2e.spec.ts      # Sprint 3: registrar cotización
        ├── consult/consult.e2e.spec.ts            # Sprint 3: consultar cotizaciones
        ├── items/items.e2e.spec.ts                # Sprint 3: registrar ítem de cotización
        ├── assembly-components/assembly-components.e2e.spec.ts # Sprint 4: componentes de conjunto
        ├── item-base/item-base.e2e.spec.ts        # Sprint 4: ítem a partir de una cotización anterior
        ├── commercial-conditions/commercial-conditions.e2e.spec.ts # Sprint 3: condiciones comerciales
        ├── purchase-order/purchase-order.e2e.spec.ts # Sprint 4: registrar orden de compra
        └── report/report.e2e.spec.ts              # Sprint 4: generar documento de cotización
    └── navigation/
        └── back/back.e2e.spec.ts                  # El enlace "Volver" de todas las pantallas
    └── files/
        └── previews/previews.e2e.spec.ts          # Sprint 3: miniaturas, visores, descarga e impresión (DTC-245)
    └── work-orders/
        └── work-orders/work-orders.e2e.spec.ts    # Sprint 4: consultar órdenes de trabajo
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

### Sprint 1 — 13 tests, en verde

| Feature     | Archivo                                     | Casos de uso    | Qué cubre                                                                                     |
| ----------- | ------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------- |
| Rubros      | `catalogs/categories/categories.e2e.spec.ts`  | CU-41 a CU-44   | Listado y búsqueda sin acentos, alta y mínimo de 3, nombre repetido, reactivación (el alta de un dado de baja se ve como un alta), edición, eliminar uno libre y no poder eliminar uno con fábricas activas |
| Encargados  | `catalogs/customers/customers.e2e.spec.ts`    | CU-01 a CU-03   | Alta, "al menos un contacto" y mail repetido en la fábrica, edición desde el detalle. Lo demás pasó al Sprint 3 (DTC-248) |
| Proveedores | `catalogs/suppliers/suppliers.e2e.spec.ts`    | CU-33 a CU-36   | Listado sin dados de baja, búsqueda por CUIT, filtro por tipo, alta, razón social repetida, edición, baja múltiple |

### Sprint 2 — 78 tests, en verde

Se escribieron antes que las pantallas, a partir del prototipo y del contrato,
y cada feature se dio por terminada al llevar su archivo a verde.

| Feature          | Archivo                                           | Casos de uso       | Qué cubre                                                                                    |
| ---------------- | ------------------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------- |
| Sesión           | `auth/session.e2e.spec.ts`                          | CU-53, CU-52, RNF09 | Redirección al ingreso, campos vacíos, credenciales malas, usuario dado de baja, bloqueo al 5.º intento, usuario bloqueado, pantalla inicial por rol y recarga, inicio vacío (JT), sesión expirada, acceso denegado, cerrar sesión, confirmación con datos sin guardar, menú de usuario sin los roles (DTC-318). Con la sesión abierta (`[DTC-33][CU-53]`): token vencido renovado con un solo refresh, sesión vencida a los 7 días y refresh token reusado. Detalle en [`src/features/auth/README.md`](../../frontend/src/features/auth/README.md) |
| Empleados        | `catalogs/employees/employees.e2e.spec.ts`          | CU-45, CU-47       | Listado, búsqueda por puesto, dados de baja, alta, obligatorios, DNI repetido, detalle con y sin usuario |
| Usuarios         | `catalogs/users/users.e2e.spec.ts`                  | CU-05, CU-07       | Listado con bloqueados, filtro por rol, dados de baja, alta con nombre propuesto, validaciones, usuario repetido, empleado que ya tiene usuario, aviso de bloqueado. Con `[DTC-129]`: buscador de empleado que se abre al hacer clic, "+ Registrar empleado" sin perder lo cargado y llegada con `?employeeId=`. Con `[DTC-131]`: orden por nombre de usuario, búsqueda sin acentos, sin resultados, detalle desde el listado, inactivo, inexistente y acceso denegado (`mrios`) |
| Tipos de proceso | `catalogs/process-types/process-types.e2e.spec.ts`  | CU-09, CU-10, CU-11 | Un `describe` por historia (DTC-203/204/205). Listado ordenado, búsqueda y sin resultados; detalle con historial; alta con precios vinculados, cotización precargada y "Restablecer", sin cotización (502), obligatorios, precios inválidos y nombre repetido; modificación por dólar y por pesos con "Confirmar cambios", sólo descripción, nombre de otro tipo y "No hay cambios para guardar"; acceso denegado a JT, ER, ERP y AS |
| Materiales       | `catalogs/materials/materials.e2e.spec.ts`          | CU-37, CU-39       | Filtro por material con orden natural, búsqueda por calidad, alta con la grafía existente, obligatorios y combinación repetida. Con `[DTC-116]`: nombre nuevo escrito a mano que entra al filtro y sugerencias del campo "Material" (`<datalist>`). Con `[DTC-118]`: filtro y búsqueda combinados, orden del catálogo, sin resultados, opciones del filtro y acceso denegado (`wcastro`) |

### Sprint 3

| Feature      | Archivo                                       | Casos de uso | Qué cubre |
| ------------ | --------------------------------------------- | ------------ | --------- |
| Solicitudes | `requests/quotation-requests/quotation-requests.e2e.spec.ts` | CU-13 (DTC-2) | 16 tests. Alta con PDF y planos (aviso con el número COT-n, vuelve al listado y la ve Pendiente), sin N.º de pedido, sin documentación, con fecha anterior y rechazo de fecha futura, obligatorios vacíos, encargado cliente dado de baja fuera del buscador, solo Encargados de Cotización activos, sin Encargados de Cotización activos, cancelar con datos cargados, varios archivos de varios grupos (subida en 3 pasos), formato no permitido y más de 50 MB en su grupo, listado y búsqueda. Permisos: el EC ve el listado sin "Registrar" y no abre el alta; el AT ve acceso denegado |
| Consultar cotizaciones | `quotations/consult/consult.e2e.spec.ts` | CU-15 (DTC-3) | 18 tests, con el EC `dcastro` y la semilla de 16 cotizaciones. Listado sin filtros (con borradores, de la más reciente a la más antigua, con sus columnas); filtros por encargado cliente, fábrica, número de plano (parcial, todas las revisiones, sin distinguir mayúsculas, espacios ni guiones), código interno, estado, responsable (el que creó la cotización), descripción y fechas con límites inclusivos; rango invertido (avisa en el campo y no busca); fábrica y estado combinados; sin resultados y "Limpiar filtros"; orden de los filtros y fechas juntas (DTC-318). Detalle desde el listado en solo lectura; "Retomar" de un borrador (EC) lleva a la carga; sin "Retomar" en Cotizado, Vencido, Adjudicado ni Adjudicado parcial; el ERP no lo ve; acceso denegado al JT. Escenarios sin test (27 de 50: paginación, validaciones de parámetros que la pantalla no puede mandar, `401`/`404`, roles ER/AT/AS y el ERP en el listado), en `.claude/plans/HU-15/tests-front.md` |
| Cotizaciones | `quotations/quotations/quotations.e2e.spec.ts` | CU-14 (DTC-1) | 31 tests. Datos generales: alta desde una solicitud Pendiente, asignada a otro EC, segunda cotización, número no reutilizado, solicitud cerrada, campos vacíos e inválidos, valor del dólar propuesto o caído (502), cancelar, datos y documentación de la solicitud, acceso denegado (ERP y JT, un test por usuario). Carga del borrador: retomar, salir, editar datos generales (con y sin cambios, inválidos), emitida sin acciones, eliminar (única o no, cancelar), emitir (vencimiento en días hábiles con el reloj fijo en el viernes 20/11/2026, sin ítems, sin condición de pago, cancelar) y, al emitir, "Generar documento", con PDF o cancelando (DTC-318). Escenarios sin test, en `.claude/plans/HU-14/tests-front.md` |
| Cambiar contraseña | `auth/change-password/change-password.e2e.spec.ts` | CU-54 (DTC-214) | 17 tests. Cambio exitoso con aviso, la anterior deja de servir y la nueva sí (cierra sesión y reingresa sin recargar), la sesión sigue abierta, actual incorrecta, confirmación distinta y campos vacíos sin llamar a la API, cada mensaje de la política (8 caracteres, número, los dos, máximo 72), nueva igual a la actual y un rol sin módulos (JT). También el uso de la ventana: soltar el mouse afuera al seleccionar texto no la cierra, un ojo por campo y Tab de campo en campo; y con la sesión cerrada desde otro lado, cambiar la contraseña o cerrar sesión llevan al ingreso. Escenarios sin test, en `.claude/plans/HU-54/tests-front.md` |
| Condiciones comerciales | `quotations/commercial-conditions/commercial-conditions.e2e.spec.ts` | CU-14.3 (DTC-229) | 24 tests. Condición sugerida de la fábrica o a mano, carga completa con vista previa y resumen (escenario 1), sin descuentos ni seña con redondeo, validaciones (obligatoria, solo espacios, motivo y porcentaje juntos, rango, 0,01 y 99,99, tres decimales, tope de 200), recálculo de la seña, modificar y quitar descuentos, cancelar con y sin cambios, sin ítems (botón deshabilitado), emitida, inexistente y acceso denegado (ERP, JT, ER, AT y AS, un test por usuario). Escenarios sin test, en `.claude/plans/HU-14.3/tests-front.md` |
| Ítems | `quotations/items/items.e2e.spec.ts` | CU-14.1 (DTC-228) | 41 tests. Búsqueda de la pieza por número de plano (sin distinguir mayúsculas ni guiones, existente, revisión nueva, variante, plano inexistente) y sin plano (lista y código propuesto); alta con pieza nueva o existente, con y sin archivos, misma pieza en dos ítems; archivo de otra pieza y costo total en cero rechazados; validaciones de cada paso e importes inválidos; costo hora propuesto del catálogo en pesos y en dólares; costos de lote y por unidad, y redondeo del unitario; la pregunta por tercerizaciones antes de confirmar; material, proveedor y tipo de proceso nuevos sin salir de la carga; cancelar; editar (bloqueados, cantidad, solo descripción, procesos, quitar pintura, cancelar); eliminar (la pieza se conserva o también se elimina, renumeración); emitida sin acciones y acceso denegado (ERP). Escenarios sin test, en `.claude/plans/HU-14.1/tests-front.md` |
| Componentes de conjunto | `quotations/assembly-components/assembly-components.e2e.spec.ts` | CU-14.2 (DTC-230) | 23 tests, sobre el borrador COT-107-1. Alta de un conjunto con un componente y su cantidad efectiva; el componente con cantidad por conjunto y sin plazo, con los archivos del conjunto; cantidad por conjunto vacía, 0, negativa, decimal y mayor a 1.000.000 (rechazo de la API); la lista con subcomponentes y la suma; costos del conjunto con y sin partidas propias; un componente que es un conjunto (nivel 2, ruta); editar la cantidad del conjunto (aviso de lote) y la de un componente con subcomponentes; eliminar un componente (con y sin confirmar) y un conjunto desde el borrador; cancelar el componente y el conjunto sin registrar nada; conjunto, reparación y componente conjunto sin componentes; reparación sin material; componente sin material; solo el conjunto tiene precio y descuento; pieza existente como componente de otro conjunto. Escenarios sin test, en `.claude/plans/HU-14.2/tests-front.md` |
| Archivos | `files/previews/previews.e2e.spec.ts` | DTC-245 (task de CU-13 y CU-14.1) | 12 tests. Archivo procesando (indicador, no abre, se habilita solo), PDF, DWG (cambio de hoja), STEP (visor 3D con "Restablecer vista") e imagen (acercar) listos, sin vista previa (solo "Descargar original"), la descarga del DWG baja el original, imprimir un 3D con y sin PDF imprimible y un plano 2D (con `window.print` reemplazado por el test), la URL firmada no se reutiliza, y "Ver en grande" desde "Plano del ítem". Escenarios sin test, en `.claude/plans/DTC-245/tests-front.md` |
| Fábricas | `catalogs/customers/factories.e2e.spec.ts` | CU-58 a CU-61 (DTC-248) | 22 tests. Alta con el código en minúsculas y sin CUIT, dirección ni condición de pago; código con otro formato, obligatorios, código, CUIT y nombre ya usados, código de una dada de baja, formato del CUIT; reactivación con el CUIT de una dada de baja y código que no coincide; listado de activas con código, "Incluir dadas de baja", búsqueda por nombre, código y CUIT y filtro por rubro; detalle de una dada de baja, sin condición de pago e inexistente; edición con el código bloqueado y el CUIT borrado, agregado o ajeno; baja con motivo, en cascada con sus encargados, cancelar, y bloqueada por cotizaciones en curso; registrar un rubro desde "Nueva fábrica" sin perder lo cargado, también con la ventana encimada, y no al editar (DTC-318) |
| Encargados | `catalogs/customers/customers.e2e.spec.ts` | CU-01, CU-02 y CU-04 (DTC-248) | 4 tests. Listado de activos con su fábrica y búsqueda por apellido, mail o fábrica; baja; encargado de una fábrica dada de baja sin reactivar; las fábricas dadas de baja no se ofrecen en el alta |

### Sprint 4

| Feature      | Archivo                                       | Casos de uso | Qué cubre |
| ------------ | --------------------------------------------- | ------------ | --------- |
| Consultar solicitudes | `requests/quotation-requests/quotation-requests.e2e.spec.ts` (los `[DTC-252]`) | CU-67 (DTC-252) | 35 tests. Listado ordenado por fecha, colores de los estados y formato del prototipo, búsqueda por cliente, fábrica, pedido y descripción, sin resultados, paginación y sin solicitudes (ERP y EC); "Sólo las asignadas a mí" (arranca marcada con asignadas, sin asignadas, "Ver todas"); "Ofertas vencidas" solo para el EC; detalle (datos, cliente, "Ver encargado" solo ERP, documentación con visor y descarga, cotizaciones con precio y vencimiento, sin pedido ni archivos ni cotizaciones, historial en orden, inexistente e id inválido); acciones por estado y rol (Concretada, Desestimada, "Cotizar"/"Nueva cotización", "Desestimar" habilitado, y el ERP sin acciones) y acceso denegado al JT. Escenarios sin test, en `.claude/plans/HU-67/tests-front.md` |
| Desestimar solicitud | `requests/quotation-requests/quotation-requests.e2e.spec.ts` (los `[DTC-231]`) | CU-62 (DTC-231) | 14 tests. Desestimar una Pendiente (aviso, estado, datos de la desestimación, sin acciones), con borrador (se elimina y el aviso lo nombra), con todas vencidas y con una Cotizada ya vencida por fecha (se conservan), la confirmación (definitiva, borradores y vencidas), motivo vacío o con espacios, hasta 500 caracteres, cancelar, falla de la API y reintento, historial (la desestimación y sin la creación del borrador eliminado); "No se puede desestimar" con una Cotizada vigente, una que vence hoy y una adjudicada. Las fechas son relativas a hoy. Escenarios sin test, en `.claude/plans/HU-62/tests-front.md` |
| Orden de compra | `quotations/purchase-order/purchase-order.e2e.spec.ts` | CU-23 (DTC-10) | 47 tests. Orden formal (número y documento obligatorios) e informal (referencia `OCI-`, documento opcional), fecha propuesta y fuera de rango, todos o algunos ítems (Adjudicada / Parcialmente adjudicada), ninguno tildado, precio pactado ajustado con observaciones obligatorias, conjunto con sus componentes, entrega pactada en días hábiles que cambia con la fecha, total del resumen, topes de 60 y 1000 caracteres, documento con formato o tamaño no admitidos conservando lo cargado, confirmación y aviso con las OT creadas, cotización que vence hoy, ya vencida (diálogo "Entendido") y que no está en Cotizado, falla de la API sin perder lo cargado, cancelar con y sin cambios, y acceso denegado (un test por rol sin `ERP`). En el detalle de la cotización: el botón (solo ERP y Cotizado, y el aviso si venció), la tarjeta de la orden con la descarga y sus OT (con enlace solo para el ERP), "Adjudicado" / "No adjudicado" por ítem y el historial de estados. Las fechas son relativas a hoy: el reloj no se fija. Escenarios sin test, en `.claude/plans/HU-23/tests-front.md` |
| Enlace "Volver" | `navigation/back/back.e2e.spec.ts` | — (todas las pantallas) | 11 tests. Vuelve a la pantalla desde la que se llegó (también en dos niveles y después de recargar), no regresa a un formulario ya guardado, pide confirmación con cambios (condiciones comerciales y orden de compra) y, con la URL directa, va al destino de siempre de 27 pantallas |
| Órdenes de trabajo | `work-orders/work-orders/work-orders.e2e.spec.ts` | CU-19 (DTC-7) | 31 tests. Listado por defecto (sin Facturado ni Cancelado, de la más reciente a la más antigua) y sus columnas, filtro por estado (En construcción, Facturado, Cancelado, "Demoradas" y las opciones del filtro), búsqueda parcial sin mayúsculas ni acentos, combinada con el estado, sin resultados con "Limpiar filtros", "Más antiguas primero", la marca "Demorada · N días de atraso" que conserva el estado y el aviso del detalle con el estado real, una Finalizada entregada tarde que no se ve demorada, los cuatro indicadores (no cambian al filtrar), el detalle (datos, hoja de ruta, plano y archivos, historial), las acciones "A futuro" con su aviso, sin importes en la pantalla ni en las respuestas, OT inexistente, el JT entra desde el menú y es su inicio, el ERP también la consulta y acceso denegado (lista y detalle, un test por rol sin acceso). Las fechas son relativas a hoy. Con varios workers algunos pueden pasar el tiempo de carga: correr con `--workers 1`. Escenarios sin test, en `.claude/plans/HU-19/tests-front.md` |
| Historial de una pieza | `quotations/part-history/part-history.e2e.spec.ts` | CU-16 (DTC-4) | 13 tests, con el EC `fpaz`, desde la carga de un ítem del borrador COT-120-2. Abre el historial en la fábrica de la solicitud; un grupo por pieza (revisión y variante) con sus cotizaciones de la más reciente a la más antigua y sus columnas; Adjudicado / No adjudicado y Adjudicado parcial; "Sin desvío"; solo cotizaciones emitidas (sin borradores, con vencidas); "Ver" y "Volver" al historial; "Hoja de ruta" solo con orden de trabajo y su aviso; comparación del plano sin distinguir mayúsculas, espacios ni guiones; pieza sin plano por código interno; pieza sin cotizaciones; sin antecedentes y "Volver a la carga del ítem" conservando lo ingresado. Escenarios sin test (31 de 52), en `.claude/plans/HU-16/tests-front.md` |
| Documento de cotización | `quotations/report/report.e2e.spec.ts` | CU-20 (DTC-8) | 10 tests, con el EC `fpaz` y el ERP `mrios`. El formulario "Generar documento" ofrece los niveles de detalle (componentes solo si hay conjuntos, descuentos siempre) y acepta las combinaciones admitidas; una cotización sin componentes no pregunta por ellos; la elección no se conserva; con componentes con precio "Incluidos" no se puede elegir; sin elegir los descuentos avisa en el campo; el botón no aparece en un borrador ni para el ERP y sí en Cotizada, Vencida, Adjudicada y Adjudicada parcial; la falla del servicio de PDF avisa, deja reintentar y no cambia la cotización; el documento se muestra con su nombre, "Descargar PDF", "Imprimir" y "Cerrar". El contenido del PDF lo arma el backend: 26 de 41 escenarios sin test, en `.claude/plans/HU-20/tests-front.md` |
| Ítem a partir de una cotización anterior | `quotations/item-base/item-base.e2e.spec.ts` | CU-17 (DTC-5) | 12 tests, con el EC `fpaz`, desde el historial de P-710 en la carga de un ítem del borrador COT-120-2. "Usar como base" precarga material, procesos propios, tercerizados, pintura y repuestos con sus avisos; el costo hora cotizado y no el del catálogo; el costo total con la cantidad nueva y el aviso de los costos de lote; base de otra revisión y de otra variante; conjunto con sus componentes en todos los niveles y la cantidad efectiva recalculada; cantidad y plazo vacíos y obligatorios; lo modificado no cambia la base; "Quitar la base"; cancelar sin registrar; material y proveedor de tercerizado dados de baja (no deja confirmar hasta cambiarlos); base en dólares en una cotización en pesos. Escenarios sin test, en `.claude/plans/HU-17/tests-front.md` |

- Cada test que falla se reintenta una vez, también fuera de CI (`retries: 1` en
  `playwright.config.ts`): Chrome corta los pedidos en curso cuando Windows avisa
  un cambio de red (`net::ERR_NETWORK_CHANGED`) y eso hacía fallar un test al azar
  en las corridas largas. Un test que pasa recién al reintentarse sale como
  "flaky" en el informe: si se repite, se investiga.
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

- `quotations/consult` (HU-15) compara el listado completo y sus filtros con
  códigos fijos y no incluye COT-117-2 a COT-117-5 (semilla de HU-17): sus 12
  tests de listado y filtros fallan hasta que se actualice.

- Lo que no está mockeado (los tiempos reales de la sesión y la tolerancia de
  30 segundos del refresh token) tampoco se puede probar acá: ver
  [frontend-mocks.md](../arquitectura/frontend-mocks.md#lo-que-no-está-mockeado).
- `auth/change-password` ("Cambiar contraseña con un rol sin módulos") sigue usando a `rsanchez` (JT), que tiene Órdenes de trabajo. El test pasa igual (cambia la contraseña desde el menú del usuario), pero su título quedó viejo; `auth/session` ya usa a `gtorres` (ER) para el rol sin módulos.
- Los tests corren sólo en Chromium y en escritorio. El menú de celular no está
  cubierto.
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
