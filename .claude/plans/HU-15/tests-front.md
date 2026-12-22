# Plan de tests del front — HU-15 Consultar cotizaciones

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

## Escenario → test

La numeración es la de `escenarios.md` (50 escenarios). Cada escenario va **una sola vez** (`rules/frontend-tests.md`). Los que solo se ven en el backend (una regla
que la pantalla no puede provocar con los mocks, una escritura en la base) van con `—` y el motivo.

Archivo único: `e2e/quotations/consult/consult.e2e.spec.ts`, con los `describe`
`[DTC-3][CU-15] Consultar cotizaciones: …` (listado y filtros, detalle y "Retomar", acceso).

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `consult.e2e.spec.ts` › listado › consulta inicial: todas, con borradores, de la más reciente a la más antigua y las columnas | ✅ |
| 2 | E2E | ídem (la semilla tiene empates de fecha: COT-120-2 / COT-120-1 y COT-110-2 / COT-110-1) | ✅ |
| 3 | — | Sin test: la semilla tiene 15 cotizaciones y la página es de 20; el `Pagination` es compartido y no se ejercita acá | — |
| 4 | — | Sin test: ídem 3 (no hay segunda página con la semilla) | — |
| 5 | E2E | ídem › filtros › por fábrica y encargado cliente | ✅ |
| 6 | E2E | ídem › filtros › por fábrica | ✅ |
| 7 | E2E | ídem › filtros › por número de plano: parcial, todas las revisiones, sin distinguir mayúsculas, espacios ni guiones | ✅ |
| 8 | E2E | ídem (mismo test que 7) | ✅ |
| 9 | E2E | ídem › filtros › por código interno de las piezas sin plano | ✅ |
| 10 | E2E | ídem › filtros › por cada estado | ✅ |
| 11 | E2E | ídem › filtros › por responsable: el que creó la cotización, no el asignado a la solicitud | ✅ |
| 12 | E2E | ídem › filtros › por descripción, sin distinguir mayúsculas ni acentos | ✅ |
| 13 | E2E | ídem › filtros › por fechas de solicitud con los límites inclusivos | ✅ |
| 14 | E2E | Parcial: «solo desde» lo recorre el test del rango invertido; «solo hasta» no tiene test | ✅ |
| 15 | E2E | ídem › filtros › con el rango invertido avisa en el campo "hasta" y no busca (el 400 no se provoca desde la pantalla) | ✅ |
| 16 | — | Sin test: no hay un caso con «desde» igual a «hasta»; la pantalla solo marca error si «desde» es posterior | — |
| 17 | E2E | ídem › filtros › combina fábrica y estado | ✅ |
| 18 | E2E | `consult.e2e.spec.ts` › listado › sin resultados avisa "No hay cotizaciones para esos filtros." y "Limpiar filtros" las vuelve a mostrar | ✅ |
| 19 | — | Sin test: el precio final sin ítems se muestra como guion y no se verifica | — |
| 20 | — | Sin test: el listado no muestra el vencimiento | — |
| 21 | — | Sin test: la pantalla no puede mandar `managerId` sin `factoryId` (`toListParams` lo descarta; el «Cliente» siempre completa la fábrica) | — |
| 22 | — | Sin test: el estado se elige de una lista cerrada | — |
| 23 | — | Sin test: `page` y `limit` los arma la pantalla (20 por página) | — |
| 24 | — | Sin test: los campos tienen `maxLength` (60 y 120) | — |
| 25 | — | Sin test: las fechas salen de `<input type="date">` | — |
| 26 | — | Sin test: la pantalla no manda parámetros que el contrato no declara | — |
| 27 | — | Sin test: el `401` lo trata `shared/api` igual en todas las pantallas; no es propio de esta HU | — |
| 28 | E2E | ídem › acceso › el Jefe de Taller abre el listado y ve "Acceso denegado" | ✅ |
| 29 | — | Sin test: el acceso lo decide `canAccess()` con `MODULE_ROLES`; el test del JT cubre el mecanismo y no se repite por cada rol | — |
| 30 | — | Sin test: ídem 29 | — |
| 31 | — | Sin test: ningún test abre el listado como ERP (solo su detalle, escenario 40) | — |
| 32 | E2E | ídem (los tests de listado corren como EC) | ✅ |
| 33 | E2E | ídem › detalle › abre el detalle desde el listado en solo lectura, con solicitud, datos generales, ítems, condiciones, precios, estado y fechas | ✅ |
| 34 | — | Sin test: el detalle del ERP sin desglose de costos no se verifica; el test del ERP (40) solo mira estado y "Retomar" | — |
| 35 | — | Sin test: es una regla del backend (quién recibe la versión EC) | — |
| 36 | — | Sin test: ningún test mira las fechas de un borrador (vencimiento proyectado) | — |
| 37 | E2E | ídem › detalle (emitida el 12/11/2026, vence el 26/11/2026) | ✅ |
| 38 | E2E | ídem › detalle › "Retomar" de un borrador lleva a la carga del borrador | ✅ |
| 39 | E2E | ídem › detalle › no ofrece "Retomar" en una cotización Cotizada, Vencida, Adjudicada ni Adjudicada parcial | ✅ |
| 40 | E2E | ídem › detalle › el ERP ve un borrador sin "Retomar" | ✅ |
| 41 | — | Sin test: el detalle de una cotización inexistente no tiene test | — |
| 42 | — | Sin test: un id no numérico no pide nada (`useQuotation` queda deshabilitado) y no tiene test | — |
| 43 | — | Sin test: ídem 27 | — |
| 44 | — | Sin test: el test de acceso abre el listado, no el detalle | — |
| 45 | E2E | ídem › filtros › por responsable (las opciones salen de `GET /quotation-responsibles`) | ✅ |
| 46 | — | Sin test: ningún test elige el filtro «Responsable» como ERP | — |
| 47 | — | Sin test: es una regla del backend (responsable dado de baja) | — |
| 48 | — | Sin test: la semilla siempre tiene cotizaciones | — |
| 49 | — | Sin test: ídem 27 | — |
| 50 | — | Sin test: ídem 29 | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/consult/consult.e2e.spec.ts`
- Etiqueta: `@sprint3` · Jira: `DTC-3` (subtarea de frontend `DTC-243`) · CU: `CU-15`
- Mocks de la feature: `frontend/src/features/quotations/api/quotations.db.ts` y `quotations.mocks.ts`
- Usuarios de prueba por rol: EC → `fpaz` o `ogimenez`; ERP → `mrios`; EC y ERP → `dcastro`; JT → ver `e2e/support/session.ts`
- Ruta nueva: `/cotizaciones` (listado) y `/cotizaciones/:id` (detalle); `detail.quotation` ya está en `e2e/support/routes.ts`, falta `ROUTES.quotations`
- "Retomar" lleva a `/cotizar/borrador/:id` (`detail.quotationDraft`), que ya existe
- Texto de las pantallas: el prototipo V4.0 (filtros en vivo, "Limpiar filtros", error del rango "La fecha «hasta» es anterior a la fecha «desde».", sin resultados "No hay cotizaciones para esos filtros." con "Probá con otros filtros o limpialos.")

## Faltan en los mocks

Nada: el paso 1 agregó `GET /quotations` y `GET /quotation-responsibles`, y la semilla de `quotations.db.ts` tiene los datos de los escenarios con test.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 17 | 17 (17 en verde) |
| Escenarios con test (E2E) | 23 (uno, el 14, parcial) | 23 |
| Escenarios sin test (—) | 27 | 27 |

## Revisión manual

- Que el listado y la pantalla de detalle se vean como el prototipo V4.0 (columnas, filtros, avisos por estado).
