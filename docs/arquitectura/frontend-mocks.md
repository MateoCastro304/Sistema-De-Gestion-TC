# Mocks de la API

El frontend puede funcionar sin backend: con **MSW** (Mock Service Worker), un
Service Worker responde las peticiones a `/api/*` con datos en memoria. Sirve
para trabajar en una pantalla antes de que su endpoint exista en el backend (el
frontend de una historia se hace contra el contrato, muchas veces antes que el
backend) y es lo que usan los tests E2E (ver [pruebas-frontend.md](../testing/pruebas-frontend.md)).

## Cómo se prenden

En `frontend/.env.local`:

```bash
VITE_USE_MOCKS=true
```

y `npm run dev`. Con `false` (o sin definir) las peticiones van al backend real
por el proxy de Vite. En la consola del navegador aparece `[MSW] Mocking enabled`
y cada petición respondida por un mock.

Los mocks **nunca llegan a producción**: `main.tsx` los carga sólo en dev y con
esa variable, y el código está en un `import()` dinámico que el build descarta.
Los E2E usan un build aparte, en modo desarrollo (`npm run build:e2e`), que sí
los lleva: ver `docs/testing/pruebas-frontend.md`.

Si ese `import()` falla, `main.tsx` recarga la página **una sola vez**; si vuelve
a fallar, la app arranca sin mocks y lo avisa en la consola (`[mocks] No se
pudieron iniciar…`). La recarga existe porque Chrome corta los pedidos en curso
cuando Windows avisa un cambio de red (`net::ERR_NETWORK_CHANGED`), aunque vayan
a `localhost`, y recuerda el `import()` que falló: reintentarlo sin recargar no
sirve. Sin la recarga, los E2E fallaban al azar en las corridas largas.

## Dónde están

Cada feature tiene sus mocks en su carpeta `api/`, y `src/app/mocks/handlers.ts`
los junta todos:

| Archivo             | Qué tiene                                                                       |
| ------------------- | ------------------------------------------------------------------------------- |
| `api/<feature>.db.ts`    | La "tabla" del feature: la semilla en memoria que los handlers modifican    |
| `api/<feature>.mocks.ts` | Los handlers de MSW: mismas reglas, códigos y mensajes que el backend      |
| `src/shared/mocks/`      | Lo común a todos (ver [Helpers](#helpers))                                 |
| `src/app/mocks/handlers.ts` | La lista de todos los handlers, y el control de sesión del Sprint 1     |

| Feature            | Archivos                                                       | Endpoints                                     |
| ------------------ | -------------------------------------------------------------- | --------------------------------------------- |
| Rubros             | `catalogs/categories/api/categories.{db,mocks}.ts`             | `/categories`                                 |
| Encargados y fábricas | `catalogs/customers/api/customers.{db,mocks}.ts`            | `/managers`, `/factories`, `/factories/{id}/managers` |
| Proveedores        | `catalogs/suppliers/api/suppliers.{db,mocks}.ts`               | `/suppliers`                                  |
| Sesión             | `auth/api/auth.mocks.ts`                                       | `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/change-password` |
| Empleados          | `catalogs/employees/api/employees.{db,mocks}.ts`               | `/employees`                                  |
| Usuarios           | `catalogs/users/api/users.{db,mocks}.ts`                       | `/users`                                      |
| Tipos de proceso   | `catalogs/process-types/api/process-types.{db,mocks}.ts`       | `/process-types`, `/exchange-rate`            |
| Materiales         | `catalogs/materials/api/materials.{db,mocks}.ts`               | `/materials`, `/materials/names`              |
| Solicitudes        | `requests/api/requests.{db,mocks}.ts` y `requests/api/quotation-requests.mocks.ts` | `/quotation-requests` (listado, alta y detalle), `/quotation-requests/{id}/dismissal`, `/quotation-requests/{id}/documents` (y `…/{fileId}/confirm`), `/quotation-assignees` |
| Piezas             | `parts/api/parts.{db,mocks}.ts`                                | `/factories/{id}/parts`, `/factories/{id}/parts/without-drawing`, `/factories/{id}/parts/history` |
| Archivos           | `files/api/files.{db,mocks}.ts` y `files/api/mock-assets/`     | `/files/{id}`, `/files/{id}/preview`, `/files/{id}/printable`, `/files/{id}/download` |
| Órdenes de trabajo | `work-orders/api/work-orders.{db,mocks}.ts` (las OT salen de los ítems de `quotations.db.ts`) | `/work-orders`, `/work-orders/{id}` |

## Reglas

- **Los mocks copian al contrato, no al revés.** La fuente es el contrato vigente
  (`docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto), que
  también registra los cambios a endpoints de sprints anteriores (§7). Lo que el
  contrato no documenta de los endpoints del Sprint 1 (mensajes, normalizaciones)
  se copia del backend, `backend/src/subsystems/` (`customers/`: rubros, fábricas y
  encargados; `supplier/`: proveedores). Si el contrato o el backend cambian, se
  actualiza el mock **en el mismo PR**.
- **Los mensajes que la pantalla interpreta tienen que ser idénticos.** Por
  ejemplo, el `409 FACTORY_HAS_ACTIVE_QUOTATIONS` de la baja de una fábrica se
  muestra tal cual en la ventana, y los `details` de un `400` o un `409` se
  muestran en su campo: si el mock manda otro texto, la pantalla muestra otro
  mensaje que el del backend.
- **Los datos se guardan como los guarda el backend:** CUIT de proveedor con
  guiones, CUIT de fábrica en 11 dígitos, mails en minúsculas, teléfonos sin
  separadores (`+5493515550001`), textos recortados y opcionales vacíos como
  `null` (desde el Sprint 2; encargados y fábricas, desde el Sprint 3).
- **Un mock puede leer la tabla de otro feature** (`import ... from
  '@/features/<otro>/api/<otro>.db'`), como un JOIN del backend: una fábrica
  necesita que su rubro exista; un usuario, su empleado. ESLint lo permite sólo
  en `*.mocks.ts` y `*.db.ts`, y sólo hacia `api/*.db.ts` y `types/` de otro
  feature. El código de la app sigue entrando a otro feature únicamente por su
  `index.ts`.
- **Las tablas no se importan entre sí en círculo:** un `*.db.ts` puede leer otro
  `*.db.ts` (por ejemplo `users.db.ts` lee `employees.db.ts`), pero no los dos a la vez.
- **Los datos se resetean al recargar la página.** Cada recarga vuelve a la
  semilla: es lo que hace independientes a los tests.
- **La semilla es la del prototipo** (`semilla()` en el prototipo vigente:
  `node scripts/lib/fuentes.mjs prototipo buscar "semilla()"`), con las fechas
  pasadas de la hora de Córdoba a UTC. Si se cambia una semilla, revisar los tests
  que nombran esos datos.

## Cómo agregar el mock de un feature

1. **Tipos.** En `src/features/<feature>/types/<entidad>.ts`, la forma del recurso
   según el contrato (lo que se recibe, lo que se envía y los filtros del listado).
2. **Tabla.** `api/<feature>.db.ts` con la semilla y, si otros mocks la necesitan,
   funciones de búsqueda (`findX(id)`):

   ```ts
   export const materialsDb = {
     materials: [ /* semilla */ ] as Material[],
     nextId: 14,
   }
   ```

3. **Handlers.** `api/<feature>.mocks.ts`. La forma habitual de un handler:

   ```ts
   http.get('/api/materials', ({ request }) => {
     const caller = authorize(request, ['AT', 'EC'])       // 401 / 403
     if (caller instanceof Response) return caller
     const pageParams = readPageOrError(request)           // 400 de page/limit
     if (pageParams instanceof Response) return pageParams

     const quality = new URL(request.url).searchParams.get('quality') ?? ''
     const matching = materialsDb.materials.filter((m) => containsText(m.quality, quality))
     return HttpResponse.json(paginate(matching, pageParams))
   }),
   ```

   - Rutas siempre con `/api` adelante: es la URL que pide el navegador.
   - Las rutas más específicas van **antes**: `/factories/:id/deactivate` antes que
     `/factories/:id`, `/materials/names` antes que un futuro `/materials/:id`.
   - Validar en el mismo orden que el backend: sesión, parámetros, cuerpo (400),
     existencia (404), reglas de negocio (409 / 422).
   - Un `204` se responde con `new HttpResponse(null, { status: 204 })`.
   - `delay()` de MSW sólo si se quiere ver un estado de carga; demora los tests.
4. **Registrarlo** en `src/app/mocks/handlers.ts`, en el bloque de su sprint.
5. **Probarlo**: `npm run lint`, y `npm run test:e2e` si el feature tiene tests.

## Helpers

En `src/shared/mocks/`:

| Helper                                       | Archivo      | Para qué                                                                           |
| -------------------------------------------- | ------------ | ---------------------------------------------------------------------------------- |
| `apiError(request, status, message, opts)`   | `errors.ts`  | Cualquier error con la forma del backend (`statusCode`, `error`, `message`, `path`, `timestamp`). `opts`: `code`, `details`, `extra` |
| `validationError(request, details, message?)` | `errors.ts` | El `400 VALIDATION_ERROR` con un `{ field, message }` por campo                    |
| `authorize(request, roles)`                  | `session.ts` | Verifica sesión y rol. Devuelve quién llama o el `401` / `403` a devolver          |
| `openSession`, `currentSession`, `saveSession`, `closeSession`, `issueAccessToken` | `session.ts` | La sesión simulada (ver [Sesión simulada](#sesión-simulada)) |
| `readPageOrError(request)`                   | `paging.ts`  | `page` y `limit` (defaults 1 y 20, máximo 100) o el `400 VALIDATION_ERROR`         |
| `readPageParams(url)` + `PAGE_LIMIT_ERROR`   | `paging.ts`  | Lo mismo con el mensaje del backend del Sprint 1                                   |
| `paginate(items, pageParams)`                | `paging.ts`  | El sobre `{ items, total, page, limit }`                                           |
| `readPathId(request, raw, field, message)`   | `paging.ts`  | El id de la ruta como entero, o el `400 INVALID_PATH_PARAMETER`                     |
| `sameText(a, b)` / `containsText(a, b)` / `comparable(texto)` | `text.ts` | Comparar sin mayúsculas, acentos ni espacios repetidos (contrato §4) |

`authorize` recibe los roles de `MODULE_ROLES` (`@/domain/roles`), así los mocks
usan la misma matriz de permisos que la app. Las lecturas que el contrato abre a
más roles (`GET /factories`, `GET /factories/{id}` y `GET /managers`, que también
lee el `EC`) toman sus roles de `API_READ_ROLES`: `rolesFor` en
`app/mocks/handlers.ts` elige cuál de las dos listas usar según el método y la ruta. Un endpoint que el contrato deja
usar a cualquier usuario con sesión, sin importar el rol (por ejemplo
`POST /auth/change-password`), recibe `ROLE_ORDER`: los seis roles.

Los errores de los endpoints del Sprint 1 no llevan `code` (su backend no lo
manda); los del contrato sí, con los códigos de su catálogo (§5).

## Sesión simulada

En el backend la sesión vive en el servidor y el refresh token viaja en la cookie
`refresh_token`. Acá (`src/shared/mocks/session.ts`):

- La "cookie" es la clave `castro-mock-session` de `localStorage`: así recargar
  no cierra la sesión, igual que con la cookie real.
- `POST /auth/login` la crea y devuelve un `accessToken` que lleva adentro la
  sesión, el usuario y sus roles. `POST /auth/refresh` la lee y entrega otro
  token. `POST /auth/logout` la borra: desde la petición siguiente ese token
  responde `401 UNAUTHENTICATED`.
- `authorize(request, roles)` responde `401 UNAUTHENTICATED` sin token o con la
  sesión cerrada, `401 SESSION_EXPIRED` si pasaron los 7 días o si la sesión está
  marcada como vencida por inactividad, `401 ACCESS_TOKEN_EXPIRED` si está marcada
  con el token vencido, y `403 FORBIDDEN` sin el rol.
- Marcas de la sesión simulada que usan los tests E2E (`changeSession` y
  `seedSession` de `e2e/support/session.ts`):
  - `expiredByInactivity`: la sesión se cerró por 30 minutos sin actividad.
  - `accessTokenExpired`: el token venció; el próximo `POST /auth/refresh` la borra.
  - `refreshRevoked`: el refresh token ya fue reemplazado; el próximo
    `POST /auth/refresh` cierra la sesión con `401 UNAUTHENTICATED` (D-47).
- El login cuenta los intentos fallidos y bloquea al quinto (`423`), mientras no
  se recargue la página.

**Usuarios de ejemplo** (`users.db.ts`), todos con la contraseña `Castro1977` salvo `superadmin`:

| Usuario    | Rol      | Notas                     |
| ---------- | -------- | ------------------------- |
| `wcastro`  | AS       | Administrador del Sistema |
| `mrios`    | ERP      |                           |
| `fpaz`     | EC       |                           |
| `lbenitez` | AT       |                           |
| `rsanchez` | JT       | Órdenes de trabajo (su inicio) |
| `gtorres`  | ER       | Sin módulos               |
| `dcastro`  | ERP + EC | Dos roles                 |
| `hfunes`   | AT       | Bloqueado                 |
| `ogimenez` | EC       | Dado de baja (no aparece entre los Encargados de Cotización asignables) |
| `superadmin` | Los seis | Contraseña `superadmin123`, como en la semilla del backend. Su empleado es "Super Administrador". Para recorrer todas las pantallas con un solo usuario |

### El Sprint 1 pide sesión

El contrato hace que todo el Sprint 1 pida sesión y rol (§7.2). Desde el login
(DTC-33), `src/app/mocks/handlers.ts` tiene `SPRINT_1_REQUIRES_SESSION = true` y
una tabla con el rol de cada catálogo. Los tests del Sprint 1 siguen en verde
porque ya arrancan con el usuario del rol que les toca.

## Decisiones de los mocks

Lo que no es obvio leyendo el contrato y conviene saber antes de tocar un mock.

### Endpoints del Sprint 1 (siguen al backend)

- **Rubros:** el alta con el nombre de un rubro dado de baja lo reactiva y
  responde `201` con ese rubro. Al modificar, el nombre no puede ser el de otro
  rubro, activo o dado de baja. La baja con fábricas activas se calcula con la
  tabla de fábricas.
- **Proveedores:** el CUIT vuelve con guiones; el `404` lleva el mensaje y el `id`
  del backend.
- **Paginación:** el tope de `limit` es `100` en todos los listados.

### Fábricas y encargados (contrato del Sprint 3, DTC-248)

- **Nombres:** el backend llama `Manager` al encargado (`/managers` y
  `/factories/{factoryId}/managers`), aunque el feature se llame `customers`. La
  fábrica viaja con `legalName`; `customers.api.ts` la traduce a `name`, y
  `errorMessages.ts` marca en `name` el error de `legalName`.
- **Código:** 3 letras o números, guardado en mayúsculas y único entre todas las
  fábricas, también las dadas de baja: el código de una fábrica dada de baja no se
  reutiliza. No se modifica (`400` si viene en el `PATCH`).
- **CUIT opcional y reactivación:** el alta con el CUIT de una fábrica dada de baja
  la reactiva (`200`, no `201`) junto con los encargados que se dieron de baja con
  ella; si el código no coincide, `409 FACTORY_CODE_TAKEN`. Con el CUIT de una
  activa, `409 FACTORY_CUIT_TAKEN`.
- **Baja en cascada:** `DELETE /factories/{id}` (motivo opcional) da de baja a sus
  encargados activos y los marca con `FACTORY_DEACTIVATED`. Con cotizaciones en
  curso responde `409 FACTORY_HAS_ACTIVE_QUOTATIONS` con `blockingQuotations`
  (`customers.api.ts` lo lee con `validateStatus`, porque `ApiError` no guarda ese
  dato). Las cotizaciones que bloquean están en `blockingQuotations` de
  `customers.db.ts`: OxyCAM tiene dos.
- **Semilla:** EDASA (EDA, dos encargados activos y uno dado de baja por
  separado), OxyCAM (OXY, un encargado y cotizaciones en curso), Agro Pampa (AGP,
  sin encargados, dirección ni condición de pago) y Tornería Del Valle (TDV, dada
  de baja con su encargado en la cascada).

### Endpoints del contrato

- **Historial de tipos de proceso, en dólares:** hay un registro cada vez que
  cambia alguno de los dos precios, con `previousValueUsd`, `newValueUsd` y
  `exchangeRate`, que son las columnas de la tabla "Historial de precios" del
  prototipo (D-32). Los cambios de nombre o descripción no quedan en el historial.
- **El tipo de cambio de un tipo de proceso** sólo se guarda junto con un cambio
  de precio: si el `PATCH` lo manda sin que cambie ningún precio, se ignora (D-52).
- **El tipo de cambio** (`GET /exchange-rate`) es fijo: $ 1.385,50 al 15/10/2026
  09:30, el del prototipo. Con la clave `castro-mock-exchange-rate-down` en
  `localStorage` responde el `502 EXCHANGE_RATE_UNAVAILABLE`, como si el backend
  nunca hubiera podido obtener la cotización (lo usan los tests E2E).

### Solicitudes y cotizaciones (Sprint 3)

- **Una sola tabla de solicitudes:** `requests.db.ts`. La leen la cotización
  (`requests.mocks.ts`, `GET /quotation-requests/{id}`) y el alta y el listado de
  HU-13 (`quotation-requests.mocks.ts`). El alta toma el número siguiente al más
  alto (la próxima es COT-124) y guarda el encargado y la fábrica copiados, como la
  semilla. Lo que el contrato no define (los topes de 60 y 1000 caracteres, entre
  otros) responde el `400 VALIDATION_ERROR` genérico en el campo.
- **Subida de archivos (HU-13):** `POST …/documents` valida formato, tamaño y "un
  solo PDF", y devuelve una URL firmada de un host ficticio,
  `https://mock-storage.local`, que también responde MSW: el `PUT` guarda cuántos
  bytes llegaron y `…/confirm` los compara con los declarados y agrega el archivo
  a la solicitud.
- **Sin Encargados de Cotización activos:** con la clave
  `castro-mock-no-active-assignees` en `localStorage`, `GET /quotation-assignees`
  responde la lista vacía (lo usan los tests E2E).
- **Sin solicitudes (HU-67):** con la clave `castro-mock-no-quotation-requests`,
  `GET /quotation-requests` responde la lista vacía (lo usan los tests E2E).
- **Listado y detalle (HU-67):** el listado ordena por fecha de solicitud y después
  por número, los dos de mayor a menor, filtra por `assigneeId` y calcula
  `expiredOffersWarning` (todas vencidas, sin días de gracia: `EXPIRED`, o `QUOTED` con
  el vencimiento anterior a la fecha de Córdoba, D-117). El detalle arma `history` con la solicitud y sus cotizaciones: la
  registra `createdByUserId` (Mónica Ríos en la semilla), el vencimiento lo hace el
  sistema y la adjudicación, quien registró la orden de compra.
- **Semilla de HU-67:** COT-103 a COT-106, Pendientes, de Daniel Castro, sin
  archivos ni cotizaciones y las más antiguas, para que el listado tenga una
  segunda página. COT-98 y COT-99 (OxyCAM, también Pendientes y de Daniel
  Castro) son todavía más antiguas y su código no contiene "COT-1": buscar
  "COT-1" deja 21 de 23 y la segunda página cambia con la búsqueda. COT-117 es
  la de ofertas vencidas y COT-119, Concretada.

- **Semilla del prototipo:** solicitudes COT-123 a COT-114 (`requests.db.ts`) y
  siete cotizaciones (`quotations.db.ts`; el id sale del orden de la semilla:
  1 = COT-121-1 Borrador con un ítem y condición de pago, 2 = COT-120-1 Cotizado,
  3 = COT-120-2 Borrador sin condición de pago, 7 = COT-116-1 Borrador sin ítems).
  Los archivos de la documentación vienen procesados (`READY`), salvo los que
  prueban otro estado (ver "Archivos").
- **Agregados para las condiciones comerciales (HU-14.3), que no están en el
  prototipo:** las solicitudes COT-113 (EDASA, "30 días fecha factura") y COT-112
  (Metalúrgica Tecnovial, sin condición de pago), cada una con un borrador sin
  condiciones: 8 = COT-113-1, con los ítems del escenario 1 (costo total 100.000 × 1
  y 50.000 × 4), y 9 = COT-112-1, con un ítem de 100.000 × 3 (redondeo a 33.333,33).
- **El estado de la solicitud no se guarda:** se calcula con sus cotizaciones (RN45):
  sin cotizaciones, Pendiente; todas en estado final y al menos una adjudicada,
  Concretada; si no, En cotización. Desestimada cuando la solicitud tiene
  `dismissal` (COT-115 en la semilla, o al desestimarla, CU-62).
- **Desestimar (HU-62):** `POST /quotation-requests/{id}/dismissal`
  (`requests.mocks.ts`) valida el motivo (vacío o más de 500 caracteres), responde
  `409 QUOTATION_REQUEST_CLOSED` si ya está Concretada o Desestimada y
  `409 QUOTATION_REQUEST_NOT_DISMISSABLE` con `blockingQuotations` si tiene una
  adjudicada o una Cotizada vigente (vence hoy o después en Córdoba). Si se
  admite, elimina los borradores y las piezas que quedan sin ítems (sus archivos
  quedan sin pieza) y guarda `dismissal`. Si el borrador eliminado era el que
  pasó la solicitud a En cotización, la desestimación guarda ese cambio
  (`dismissal.inQuotation`) para que el historial lo conserve (D-126).
  Con la clave `castro-mock-dismissal-failure` en `localStorage` responde `500`
  y no cambia nada (lo usan los tests E2E).
- **Semilla de HU-62:** COT-118-2, Cotizada vigente (fechas relativas a hoy) junto
  a COT-118-1 Adjudicado parcial: COT-118 queda En cotización y no se puede
  desestimar. Va al final de `quotations.db.ts` para no correr los ids de
  cotizaciones e ítems, y usa OXY-PL-210 para no cambiar las cotizaciones
  emitidas de OXY-0001 que cuenta HU-14.1.
- **Semilla de HU-17** (ítem a partir de una cotización anterior): COT-117-2 a
  COT-117-5, vencidas, de `fpaz`, con piezas propias (P-710 rev. A, rev. B y su
  variante "Con chavetero", P-711 y P-712) para no cambiar los conteos de P-450
  ni de OXY-0001. COT-117-2 tiene todos los componentes de costo; COT-117-3 está
  en dólares; COT-117-4 tiene un material que no está en el catálogo y un
  tercerizado de Aluminios Pampa (proveedor dado de baja); COT-117-5 es un
  conjunto con un componente y un subcomponente. Van después de COT-118-2.
- **`active` del material y de los proveedores** (D-105): no se guarda en la
  semilla; `breakdownOf` lo calcula con los catálogos de materiales y de
  proveedores al responder (`StoredSupplier` es el proveedor sin `active`).
- **El número de la cotización** sale del último número usado de la solicitud
  (`lastSequence`), que nunca baja: eliminar un borrador no libera su número.
- **Precios:** los ítems se calculan como dice D-71, redondeando a dos decimales
  en cada paso. El desglose de costos solo viaja si quien pide tiene `EC` (D-65).
- **Fechas:** "hoy" es la fecha de Córdoba; el vencimiento suma días hábiles
  saltando sábados y domingos (los feriados cuentan como hábiles).
- **Condiciones comerciales** (`PUT /quotations/{id}/commercial-conditions`):
  reemplazo completo; los precios se recalculan al responder. El contrato no fija qué
  error gana si coinciden varios: el mock valida el cuerpo, después que la cotización
  exista, que cada `itemId` sea suyo y sin repetir, que sea un borrador (`409`) y que
  tenga ítems (`422`). Un porcentaje con más de dos decimales usa el mensaje de rango
  (decisión del desarrollador).
- **Ítems (HU-14.1, §3.13):** el alta, el `PATCH` y la baja validan en el orden
  que fija el contrato ("Orden de las validaciones"). Los mensajes de los campos
  que el contrato resume con "…" son los del prototipo 3.2; los que no están en
  ninguno de los dos llevan "(mock)" en el código. Los costos se calculan en el
  orden del contrato ("Cálculo de costos y precios") y un ítem con costo total
  0,00 se rechaza con `ITEM_WITHOUT_COST`. Los números de los componentes
  (proceso propio, tercerizado, repuesto) no se reutilizan aunque se eliminen
  (D-95).
- **Piezas** (`parts.db.ts`): la semilla del prototipo con la fábrica de cada
  pieza, más la variante de P-450 rev. B (HU-14.1, escenario 5) y las piezas de los
  borradores de HU-14.3, y P-710 a P-712 de HU-17. La lee el mock de cotizaciones: un ítem con una pieza
  nueva la registra, y al eliminar el último ítem de una pieza, la pieza también
  se elimina (RN47). Cada ítem trae `part.otherItemCount` (D-97), contado sobre
  todas las cotizaciones de la semilla. Las búsquedas van antes de la guardia de
  `/api/factories*` del Sprint 1, que es para el `ERP` (`app/mocks/handlers.ts`).
  El historial de una pieza (HU-16) sale de las cotizaciones emitidas del mock de
  cotizaciones (`issuedAppearancesOf`, en `quotations.db.ts`): ítems y componentes,
  sin borradores; `costDeviation` siempre `null` (D-118) y `workOrderId` el de la
  orden del ítem, si la tiene.
- **Archivos de los ítems:** al registrar un ítem, sus archivos pasan a ser de su
  pieza (§3.15, "Archivo y pieza"). Los de los ítems de la semilla ya son de la
  pieza de su ítem: "P-450 rev B Brida ciega.pdf" de COT-120 no se puede vincular
  a otra pieza (escenario 59).
- **Archivos (DTC-245, §3.15):** los archivos son los de `requests.db.ts`;
  `files.db.ts` decide sus derivados y arma las URLs. No hay conversión: los
  derivados son ejemplos de `files/api/mock-assets/`, uno por clase (todos los
  planos muestran el mismo plano de dos hojas, todos los PDF de pedido el mismo
  pedido, todos los 3D la misma camisa y todas las fotos la misma pieza). Los CAD
  (STEP, IGES, SLDPRT) usan el GLB con Draco, salvo `brida-p450.step`, que usa el
  GLB sin Draco, como STL y OBJ: así el visor prueba los dos caminos.
  - **URLs "firmadas":** el archivo de ejemplo que sirve Vite con los parámetros de
    S3 y una firma distinta en cada respuesta, para que la pantalla nunca reutilice
    una (D-84). Las miniaturas también se firman en cada respuesta (`presentFile`,
    que usan los mocks de solicitudes y cotizaciones).
  - **Estados de la semilla:** COT-121 tiene "P-4501 Camisa bomba.pdf" en
    `PROCESSING` (pasa a `READY` a la segunda consulta de `GET /files/{id}`) y el
    `.step` de la camisa, vinculado al ítem de COT-121-1; COT-120 tiene
    `brida-p450.step` con PDF imprimible (`hasPrintable`); COT-119 y COT-116 tienen
    un archivo `NO_PREVIEW` (la conversión falló).
  - **Descarga del original:** no hay originales guardados. Un PDF o una imagen se
    descargan con el archivo de ejemplo de su clase; un DWG, DXF o 3D, con un texto
    que lo explica. La URL es un `blob:` para que el navegador lo guarde con el
    nombre original (en S3 lo hace `response-content-disposition`).
  - **Errores:** quien no tiene `ERP` ni `EC` recibe `404 FILE_NOT_FOUND` (D-88);
    `/preview` responde `409 PREVIEW_NOT_READY` o `PREVIEW_NOT_AVAILABLE` según el
    estado. Los `message` son propios: la pantalla decide por `code`.
- **Materiales y proveedores:** `materials.db.ts` existe porque el mock de ítems
  valida el material y devuelve su nombre y calidad. En `suppliers.db.ts`, los
  proveedores 7 a 12 son los del prototipo (`semilla().prov`), con un solo tipo
  cada uno, para que cada paso del ítem tenga a quién elegir.
- **Mensajes que el contrato no tiene** (el tope de 365 días hábiles, las 1000
  letras de las observaciones, la moneda inválida, los 200 caracteres de la
  condición de pago y del motivo, el `409` de las condiciones): son propios, en el
  estilo del contrato.

### Consulta de cotizaciones (HU-15)

- **Endpoints:** `GET /quotations` (ERP y EC, con borradores; orden por fecha de solicitud, número de solicitud y secuencia, de más nuevo a más viejo) y `GET /quotation-responsibles` (quienes crearon alguna cotización, ordenados por nombre, sin paginar). Los registra `quotations.mocks.ts`.
- **Filtros:** `factoryId`, `managerId` (pide `factoryId`), `drawing` (contiene, sin distinguir mayúsculas, espacios ni guiones; sobre el número de plano o el código interno de las piezas de los ítems, de cualquier revisión o variante), `status`, `responsibleId` (el que creó la cotización, no el asignado a la solicitud), `search` (descripción, sin distinguir mayúsculas ni acentos) y `requestDateFrom` / `requestDateTo` inclusivos. El rango invertido responde `400 VALIDATION_ERROR` con el mensaje del contrato en `requestDateTo`.
- **Mensajes propios:** los de los parámetros mal formados (entero, estado, fecha y largos máximos) no están en el contrato y llevan "(mock)" en el código; los del rango invertido sí son los del contrato, letra por letra.
- **Encargados del filtro "Cliente":** lee `GET /managers?includeInactive=true&search=` (también de `customers.db.ts`) y al elegir uno se completa la fábrica con la del encargado. Por el desvío de abajo, los ids de esas fábricas pueden no coincidir con los de las cotizaciones; los E2E eligen primero la fábrica EDASA.
- **Fábricas del filtro:** el filtro "Fábrica" lee `GET /factories`, que sirve `customers.db.ts`, y ese catálogo solo tiene EDASA, OxyCAM, Agro Pampa y Tornería Del Valle. Las cotizaciones se arman sobre las fábricas de `requests.db.ts`, con otros ids (Lácteos Sierras y Metalúrgica Tecnovial no están en `customers.db.ts`, y el id 4 es otra fábrica en cada uno). Los E2E filtran con EDASA y OxyCAM. Desvío conocido, sin corregir.

### Orden de compra (Sprint 4)

- **Endpoints (§3.16):** `POST /quotations/{id}/purchase-order-documents`, el
  `PUT` al almacenamiento ficticio (`https://mock-storage.local/purchase-orders/…`,
  aparte del de la solicitud), `…/confirm` y `POST /quotations/{id}/purchase-order`.
  Solo el `ERP` (`MODULE_ROLES.purchaseOrders`). Un XLSX confirmado queda
  `NO_PREVIEW`; un PDF o una imagen, `PROCESSING`.
- **Orden de los errores del registro:** el contrato no lo fija; es el del backend. El mock valida el
  cuerpo, después que la cotización exista, lo que depende de ella (fecha entre la
  emisión y hoy, ítems de primer nivel sin repetir, documento confirmado de esa
  cotización, observaciones si un precio difiere del cotizado) y al final que la
  admita: `409 QUOTATION_NOT_QUOTED` si no está en Cotizado y
  `409 QUOTATION_EXPIRED` si su vencimiento ya pasó (el día del vencimiento
  todavía se admite).
- **Lo que registra** (`registerPurchaseOrder` de `quotations.db.ts`, que usan la
  semilla y el handler): marca cada ítem adjudicado o no, guarda el precio pactado,
  crea una OT por ítem adjudicado con el número correlativo global (`OT-0001`…),
  en `PENDING_MATERIAL_PURCHASE` si el ítem o un componente tiene material y si no
  en `PENDING_CONSTRUCTION`, con la entrega pactada en días hábiles desde la fecha
  de la orden; pasa la cotización a `AWARDED` o `PARTIALLY_AWARDED`.
- **Historial de la cotización:** no se guarda; `quotationHistory` lo arma con la
  creación, la emisión, el vencimiento (sistema) y la adjudicación, con la fecha y el
  usuario del registro de la orden. El `history` de la solicitud usa el mismo.
- **Documento de la orden:** al confirmarlo queda en `filesDb.purchaseOrderDocuments`,
  así que `/files/{id}` y `/files/{id}/download` lo encuentran.
- **OT demoradas:** `GET /quotations/{id}` corre `runDailyControl` antes de responder.
- **Falla del registro:** con la clave `castro-mock-purchase-order-failure` en
  `localStorage`, `POST …/purchase-order` responde `500` y no cambia nada (lo
  usan los tests E2E).
- **Informe de la cotización (HU-20, §3.12):** `POST /quotations/{id}/report` valida
  el cuerpo (falta `discounts`, valor fuera del enumerado, `WITH_PRICE` con
  `INCLUDED`), después que la cotización exista (`404`) y esté emitida (`409
  QUOTATION_NOT_ISSUED`); el contrato no fija ese orden. Responde con
  `Cotización COT-n-m - Tornería Castro.pdf` y una URL firmada de 1 hora de un PDF
  de ejemplo (`reportSamplePdf` de `files.db.ts`): siempre el mismo, así que el
  contenido del informe no se prueba. Con la clave `castro-mock-report-failure` en
  `localStorage` responde `502 REPORT_GENERATION_FAILED` y no cambia nada (lo usan
  los tests E2E).
- **Semilla:** COT-119-1 y COT-118-1 ya tienen su orden informal (OT-0001 en
  adelante; las fechas son relativas a hoy, ver [Órdenes de trabajo](#órdenes-de-trabajo-sprint-4)). Para HU-23 se agregaron las solicitudes COT-108 a COT-111, sus piezas
  (Lácteos Sierras, Agro Pampa y dos de EDASA con plano) y cotizaciones Cotizadas
  con fechas relativas a hoy, porque los E2E no fijan el reloj: 10 = COT-111-1
  (dos ítems, total 135.800,00), 11 y 12 = COT-110-1 y COT-110-2 (tres ítems y otra
  Cotizada de la misma solicitud), 13 = COT-109-1 (un conjunto con dos
  componentes) y 14 = COT-108-1 (vence hoy). COT-120-1 es la Cotizada ya vencida.
- **Conjuntos (HU-14.2, §3.13):** un componente tiene la misma forma que un
  ítem (`NodeRow`: tipo, pieza, archivos, partidas y sus propios componentes) más
  la cantidad por conjunto (`ComponentRow`); comparte la numeración de los ítems.
  Su costo se calcula como el de un ítem con su cantidad efectiva y se suma al del
  que lo contiene (`ownCost` + `componentsCost`), en todos los niveles; solo el
  ítem de primer nivel tiene precio. El alta recibe el árbol entero (D-106) y el
  `PATCH`, en `components`, la lista completa de cada nivel (D-124: con `id`
  cambia solo lo que llega; sin `id` es nuevo; el que falta se elimina con sus
  subcomponentes). Los errores de un componente llevan su ruta
  (`components[1].components[0].material.unitPrice`). Lo que el contrato no
  fija lo decidió el desarrollador (DOC-53 de
  `docs/seguimiento/inconsistencias-documentales.md`): el orden 400 → 404 → 409
  de pieza → 409 de archivos → 422 sin componentes → 422 sin costo; un conjunto o
  una reparación sin componentes en cualquier nivel es `422
  ASSEMBLY_WITHOUT_COMPONENTS`; la cantidad por conjunto, hasta 1.000.000. Las
  piezas nuevas se registran recién cuando el alta pasa todas las validaciones;
  dos componentes que declaran la misma pieza nueva usan una sola. Un componente
  puede vincular los archivos de las piezas de su mismo árbol, y al quitar o
  eliminar componentes se eliminan las piezas que quedaron sin uso (RN47).
- **Semilla de HU-14.2:** la solicitud COT-107 (Agro Pampa, con los planos
  "RED-100 rev A Reductor.pdf" y "P-210 Eje.pdf") y su borrador 15 = COT-107-1,
  de fpaz, con dos conjuntos: "Reductor de velocidad" (3 u., componentes Eje
  2 por conjunto y Carcasa 1 por conjunto; costo total 39.000,00) y "Transmisión
  de tolva" (2 u., con la Caja de engranajes, que es un conjunto con la Tapa
  adentro, y el Piñón; costo total 28.000,00). Sus piezas (RED-100, P-210,
  P-211, TRA-300, CAJ-310, TAP-311 y PIN-312) están en `parts.db.ts`.

### Órdenes de trabajo (Sprint 4)

- **Endpoints (§3.17):** `GET /work-orders` y `GET /work-orders/{id}`, para el `JT` y
  el `ERP` (`MODULE_ROLES.workOrders`). Sin `status` excluye Facturado y
  Cancelado; `delayed=true` cuenta solo los cuatro estados abiertos (D-125);
  `search` (hasta 120 caracteres) busca en la descripción sin distinguir mayúsculas
  ni acentos; `order` va por alta de la orden y, a igual alta, por número.
  `summary` se calcula sobre todas las OT, sin los filtros. No hay importes en
  ningún campo (D-115).
- **De dónde salen:** no hay tabla propia. Una OT es un ítem adjudicado de
  `quotations.db.ts` con su `workOrder` (número y estado inicial de
  `registerPurchaseOrder`); `work-orders.db.ts` guarda aparte los cambios de
  estado sembrados y la marca de demorada. El alta es la fecha de registro de la
  orden de compra y el historial empieza con quien la registró.
- **Control diario simulado:** cada lectura corre `runDailyControl()`, que marca
  demoradas las OT abiertas cuya entrega pactada ya pasó, con fecha del día
  siguiente a las 00:05 de Córdoba (03:05Z). Los días de atraso son corridos desde
  la entrega pactada.
- **Semilla** (fechas relativas a hoy, porque los E2E no fijan el reloj): COT-119-1
  tiene nueve ítems (OT-0001 a OT-0009) y COT-118-1 genera OT-0010. Los
  estados quedan: OT-0001 Pendiente de compra de material; OT-0002 Pendiente de
  construcción (sin material); OT-0003 a
  OT-0005 En construcción (OT-0003 demorada); OT-0006 Finalizado (demorada antes
  de finalizar: no se muestra como demorada); OT-0007 Entregado; OT-0008
  Facturado; OT-0009 Cancelado; OT-0010 Material pedido.
- **Archivos de una OT:** el `JT` no lee la documentación de las solicitudes. El
  mock de archivos le deja leer solo los archivos del ítem de una OT y de sus
  componentes (`isWorkOrderFile`, D-110/D-123); el resto responde `404`, como un
  archivo que no puede ver.

### Lo que no está mockeado

- Los tiempos reales de la sesión (15 minutos, 30 minutos, 7 días) y la
  tolerancia de 30 segundos después de rotar el refresh token (D-47): el mock
  no los mide, se simulan con las marcas de la [sesión simulada](#sesión-simulada).
