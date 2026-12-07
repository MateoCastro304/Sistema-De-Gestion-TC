# Plan de tests del front — HU-13 Registrar Solicitud de Cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

Archivo de todos los E2E: `e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts` (abajo, "spec").
Describe: `[DTC-2][CU-13] Registrar solicitud de cotización` (`@sprint3`).

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | spec › T1 registra una solicitud con PDF y planos: aviso con el número, vuelve al listado y la ve Pendiente, asignada al EC elegido | ✅ |
| 2 | → | spec › T1 (el aviso dice "Número: COT-n" y el listado muestra el mismo código) | — |
| 3 | → | spec › T1 (el listado muestra el encargado y su fábrica) | — |
| 4 | → | spec › T1 (columna "Asignada a") | — |
| 5 | E2E | spec › T2 registra sin N.º de pedido | ✅ |
| 6 | → | spec › T2 (el campo vacío se envía como `null`) | — |
| 7 | — | sin test en el navegador: el campo limita a 60 caracteres y el contrato no define el mensaje del exceso (duda 7) | — |
| 8 | E2E | spec › T3 registra sin documentación | ✅ |
| 9 | E2E | spec › T4 registra con una fecha anterior a la propuesta | ✅ |
| 10 | → | spec › T1 (registra con la fecha del día que propone el formulario) | — |
| 11 | E2E | spec › T5 no registra con fecha futura y lo marca en el campo | ✅ |
| 12 | → | spec › T6 (encargado cliente marcado) | — |
| 13 | → | spec › T6 (fecha marcada) | — |
| 14 | → | spec › T6 (descripción marcada) | — |
| 15 | — | sin test en el navegador: el campo limita a 1000 caracteres y el contrato no define el mensaje (duda 7); el vacío es el #14 | — |
| 16 | → | spec › T6 (Encargado de Cotización marcado) | — |
| 17 | — | sin test en el navegador: `factoryId` lo arma el formulario a partir del encargado elegido, no se puede omitir | — |
| 18 | E2E | spec › T6 confirmar con los obligatorios vacíos marca los cuatro campos y no registra | ✅ |
| 19 | — | sin test en el navegador: la pantalla solo envía encargados elegidos en el buscador (regla de la API) | — |
| 20 | E2E | spec › T7 un encargado dado de baja no aparece en el buscador (HU esc. 4, por `GET /managers`) | ✅ |
| 21 | → | spec › T7 (un encargado activo siempre es de una fábrica activa: baja en cascada, contrato §3.10 `GET /managers`) | — |
| 22 | E2E | spec › T8 el desplegable ofrece solo los Encargados de Cotización activos | ✅ |
| 23 | → | spec › T8 (la lista sale de `GET /quotation-assignees`: solo rol EC) | — |
| 24 | — | sin test en el navegador: un id inexistente no se puede elegir en el desplegable (regla de la API, duda 4) | — |
| 25 | — | sin test en el navegador: concurrencia del correlativo, regla del backend | — |
| 26 | — | sin test en el navegador: el número inicial es del backend; la semilla del mock sigue la del prototipo | — |
| 27 | → | spec › T5 y T6 (no se registra: el formulario sigue abierto y el listado no cambia) | — |
| 28 | E2E | spec › T9 cancelar con datos cargados pide confirmación y, al descartar, no registra | ✅ |
| 29 | E2E | spec › T10 el Encargado de Cotización ve el listado sin "Registrar" y no puede abrir el alta | ✅ |
| 30 | E2E | spec › T11 otro rol (AT) ve "Acceso denegado" en Solicitudes | ✅ |
| 31 | — | sin test en el navegador: sesión, cubierto por `e2e/auth/session.e2e.spec.ts` | — |
| 32 | — | sin test en el navegador: sesión, cubierto por `e2e/auth/session.e2e.spec.ts` | — |
| 33 | → | spec › T1 (estado "Pendiente" en el listado) | — |
| 34 | → | spec › T8 | — |
| 35 | — | sin test en el navegador: la semilla no tiene un EC bloqueado; regla del backend | — |
| 36 | — | sin test en el navegador: forma de la respuesta, la valida el backend | — |
| 37 | E2E | spec › T12 sin Encargados de Cotización activos: avisa y solo ofrece "Salir sin registrar" | ✅ |
| 38 | — | sin test en el navegador: el EC no usa el desplegable (no registra solicitudes) | — |
| 39 | — | sin test en el navegador: permisos de la API; la pantalla ya está denegada (T11) | — |
| 40 | — | sin test en el navegador: sesión, cubierto por `e2e/auth/session.e2e.spec.ts` | — |
| 41 | → | spec › T1 (cada archivo se pide, se sube y se confirma después del alta) | — |
| 42 | E2E | spec › T13 registra con varios archivos de varios grupos (planos, foto de pieza patrón y diseño 3D) | ✅ |
| 43 | → | spec › T13 (foto JPG/PNG y 3D STEP; HU esc. 7) | — |
| 44 | E2E | spec › T14 un archivo con formato no permitido se rechaza en su grupo y se conservan los datos y los archivos válidos | ✅ |
| 45 | E2E | spec › T15 un archivo de más de 50 MB se rechaza en su grupo y se conservan los datos y los archivos válidos | ✅ |
| 46 | — | sin test en el navegador: bordes exactos de tamaño (lógica pura del validador) | — |
| 47 | → | spec › T3 | — |
| 48 | — | sin test en el navegador: el grupo "PDF de la solicitud" admite un solo archivo (elegir otro lo reemplaza, como el prototipo) | — |
| 49 | — | sin test en el navegador: el cliente siempre envía los cuatro campos | — |
| 50 | — | sin test en el navegador: regla de la API | — |
| 51 | — | sin test en el navegador: regla de la API | — |
| 52 | — | sin test en el navegador: regla de la API | — |
| 53 | — | sin test en el navegador: en el alta la solicitud siempre está `PENDING` | — |
| 54 | → | spec › T1 | — |
| 55 | — | sin test en el navegador: permisos de la API; el EC no llega al alta (T10) | — |
| 56 | — | sin test en el navegador: sesión, cubierto por `e2e/auth/session.e2e.spec.ts` | — |
| 57 | → | spec › T1 | — |
| 58 | — | sin test en el navegador: regla del backend | — |
| 59 | — | sin test en el navegador: falla de S3, el reintento es del detalle (fuera de alcance) | — |
| 60 | — | sin test en el navegador: regla del backend | — |
| 61 | — | sin test en el navegador: regla de la API | — |
| 62 | — | sin test en el navegador: regla de la API | — |
| 63 | — | sin test en el navegador: permisos de la API; el EC no llega al alta (T10) | — |
| 64 | — | sin test en el navegador: tarea de limpieza del backend | — |
| B | E2E | spec › T16 el listado muestra las solicitudes de la semilla y busca por cliente o descripción (decisión B, sin escenario en la HU) | ✅ |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts`
- Etiqueta: `@sprint3` · Jira: `DTC-2` · CU: `CU-13`
- Mocks de la feature: `src/features/requests/api/quotation-requests.{db,mocks}.ts`; además
  `catalogs/customers/api/customers.{db,mocks}.ts` (`GET /managers`) y `catalogs/users/api/users.db.ts`
  (Encargados de Cotización).
- Usuarios de prueba por rol: ERP → `mrios`; EC → `fpaz`; otro rol → `lbenitez` (AT). `ogimenez` pasa a ser
  EC dado de baja, como en el prototipo: actualizar su rol en `e2e/support/session.ts`.
- Sin EC activos (T12): clave `castro-mock-no-active-assignees` en `localStorage` (como
  `castro-mock-exchange-rate-down`).
- Rutas nuevas (`e2e/support/routes.ts`): `requests: '/solicitudes'`, `newRequest: '/solicitudes/nueva'`.
- Datos de la semilla (prototipo): encargados activos Laura Gómez (EDASA) y Martín Pérez (OxyCAM); dado de
  baja Carlos Díaz (EDASA). EC activos: Daniel Castro y Federico Paz; dado de baja: Omar Giménez. Solicitudes
  COT-117 a COT-121 y COT-123 (las de los encargados de la semilla); la próxima es COT-124.
- Textos de pantalla: del prototipo (`defsSol`, `agregarArch`, `cancelarSol`, `crear` de `sol`, `sinECSalir`).

## Faltan en los mocks

Ninguno: los mocks cubren todo lo que piden los 16 tests.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 16 | 16 (todos ✅; suite completa 118/118 con `--workers=1`) |
| Escenarios sin test (—) | 33 | 30 |

## Revisión manual

- La subida real a S3 (URL firmada, CORS): solo con el backend y el almacenamiento levantados.
- Sin test propio (agregados en el paso 10, verificados a mano en el código y por el revisor): "‹ Solicitudes"
  con datos cargados pide confirmar; el aviso de una subida que falla nombra el archivo; los vacíos del
  listado ("Limpiar búsqueda", "+ Registrar solicitud").
