# Plan de tests — HU-67 Consultar Solicitudes de Cotización

Escrito por: principal. Ubica cada escenario de `escenarios-back.md` (65) en un nivel y un archivo. No se quitan ni
se reescriben escenarios.

Archivos de integración (los escribe el autor-tests):
- `backend/test/modules/quoting/list-quotation-requests.int.spec.ts` (existe, de Sprint 3: se adapta al orden por fecha, a `assigneeId` y a `expiredOffersWarning`).
- `backend/test/modules/quoting/get-quotation-request.int.spec.ts` (nuevo: detalle, desestimación e historial). El `describe` de detalle que hoy está en el archivo de listado se mueve acá.

## Escenario → test

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | list-quotation-requests.int › `GET /quotation-requests` › orden por fecha y número desc | ✅ |
| 2 | I | list-quotation-requests.int › elemento resumen (sin `quotations`, `dismissal`, `history`) | ✅ |
| 3-9 | I | list-quotation-requests.int › `search` (código, encargado, fábrica, pedido, descripción, mayúsculas, acentos) | ✅ |
| 10, 11 | I | list-quotation-requests.int › listas vacías | ✅ |
| 12, 13 | I | list-quotation-requests.int › paginación y valores por defecto | ✅ |
| 14-16 | I | list-quotation-requests.int › `assigneeId` y filtros combinados | ✅ |
| 17 | U | `expired-offers-policy.spec.ts` › todas `EXPIRED`, sin umbral | ✅ |
| 17 | I | list-quotation-requests.int › `expiredOffersWarning` true (cableado de punta a punta) | ✅ |
| 18, 19 | U | `expired-offers-policy.spec.ts` › `DRAFT` / `QUOTED` vigente → false | ✅ |
| 20 | U | `expired-offers-policy.spec.ts` › `QUOTED` con `expiresAt` pasado cuenta como vencida (D-117) | ✅ |
| 21 | U | `expired-offers-policy.spec.ts` › estados distintos de `IN_QUOTATION` → false | ✅ |
| 22-29 | I | get-quotation-request.int › recurso completo, documentos, cotizaciones, sin datos, `CONCLUDED`, `DISMISSED` | ✅ |
| 30-33 | I | get-quotation-request.int › `history` (orden, `SYSTEM`, alta, borrador eliminado por cascada) | ✅ |
| 34 | I | get-quotation-request.int › datos vigentes del encargado | ✅ |
| 35 | — | sin test: la abre `GET /quotations/{id}` (otra HU, ya cubierto en `get-quotation-detail.int.spec.ts`) | — |
| 36 | I | list-quotation-requests.int › permisos: EC recibe `403` en `POST /quotation-requests` | ✅ |
| 37 | — | sin test: no hay `PATCH` y el contrato no define la respuesta (D-119, DOC-48) | — |
| 38 | 👀 | rendimiento ≤ 3 s: se verifica el plan de consulta y el índice `request_date, number` a mano | — |
| 39-43 | I | list/get-quotation-request.int › permisos (`ROLES_WITHOUT_ACCESS`) y autenticación | ✅ |
| 44, 45 | I | get-quotation-request.int › `404` y `400 INVALID_PATH_PARAMETER` | ✅ |
| 46-52 | I | list-quotation-requests.int › validación de `page`, `limit`, `search`, `assigneeId` y límites aceptados | ✅ |
| 53 | I | list-quotation-requests.int › `assigneeId` de un usuario que no es EC | ✅ |
| 54-58 | U | `expired-offers-policy.spec.ts` › combinaciones de estados, `expiresAt` de hoy, sin cotizaciones | ✅ |
| 59 | I | list/get-quotation-request.int › mismo aviso para ERP y EC | ✅ |
| 60-64 | I | list-quotation-requests.int › `search` parcial, sin prefijo, nombre y apellido, vacío | ✅ |
| 65 | I | get-quotation-request.int › el aviso del detalle coincide con el del listado | ✅ |

Niveles: **U** unitario · **I** integración · **—** sin test, con motivo · **👀** manual.

Además, unitarios sin escenario propio (los pide la capa): `list-quote-requests.use-case.spec.ts` (filtro `assigneeId` y aviso por solicitud con el reloj fijo), `get-quote-request.use-case.spec.ts` (desestimación e historial armados desde el lector), mapper de respuesta del historial.

## Overrides para el autor-tests

Ninguno nuevo: el reloj (`ClockPort`) ya lo fija el arnés (`test/shared/factories/clock.factory.ts`) y `FileStoragePort` ya se reemplaza en el listado actual. Las filas de historial (`quote_request_status_change`, `quote_status_change`) y las cotizaciones vencidas se siembran directo en la base con factories en `backend/test/shared/factories/` (hoy ningún caso de uso las escribe).

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~22 (política 11, casos de uso 8, mapper 3) | +43 sobre los 1515 de partida (1558 al cerrar el paso 8 bis): política, casos de uso, repositorio (solo el id fuera de rango), DTO y mapper del detalle. Los lectores Prisma no tienen unitario: se prueban en integración |
| Integración | ~45 `it` | 27 bloques (`it` e `it.each`) = **62 casos**, todos en verde: 15 bloques en el listado y 12 en el detalle (suite completa: 742/742) |

Se aparta del 70/30 porque la HU es de lectura: casi toda la regla propia es la política de ofertas vencidas (unitaria) y el resto es proyección de datos, que solo se demuestra contra la base.

## Estado final de los escenarios (2026-12-18)

Los 65 escenarios están cubiertos o justificados como `—` (presentación). Sin evidencia: el **escenario 38** (respuesta en 3 s o menos; no se midió ni hubo `EXPLAIN`; la resolución del encargado y la fábrica elemento por elemento es un posible punto de mejora). Frágil a futuro: el **escenario 33** (ver los límites declarados). Un `dismissal` con `reason` nulo no tiene test: sería un dato inconsistente (C-2).

## Alcance del historial

HU-67 solo consulta `history` y `dismissal`: los tests siembran las filas directo en la base. Escribirlas es de la HU dueña de cada operación (HU-13, HU-14, HU-22, HU-62, HU-23); hasta que se implementen los ajustes de HU-13 y HU-14, `history` puede salir vacío con datos reales. No se prueba escritura de historial en esta HU.

## Ids

Se mantienen como `String` `manager.factoryId`, `manager.id` y `factory.id`, y como `Integer` los ids de la solicitud y `assignee.id`. Los tests de integración no cambian el POST ni sus respuestas.

## Límites declarados de los tests de integración (autor-tests, 2026-12-18)

- **Escenario 23 (archivos):** el test fija `category` en los cuatro grupos (`TWO_D`, `TWO_D`, `IMAGE`, `THREE_D`), tras la segunda corrida del autor-tests.
- **Escenario 33 (borrador eliminado):** el test usa el `DELETE /quotations/{id}` real con la sesión EC y comprueba que la cascada de `quote_status_change` (D-126) deja una sola fila en `history`. **Fragilidad:** cuando se implemente el ajuste de HU-14 (la solicitud registra su `IN_QUOTATION→PENDING`, contrato L4766-4767), habrá una fila más y el test deberá actualizarse.
- **Fechas del historial:** se esperan en ISO 8601 UTC con milisegundos (`2026-11-20T14:40:00.000Z`). Lo respalda el contrato, "Formato de intercambio" (L7645-7647): «ISO 8601 en UTC … `2026-10-15T12:30:00.000Z`».

## Decisiones de diseño que afectan a los tests

- `RequestOffersReader` es un puerto independiente; los dos lectores Prisma se prueban solo de punta a punta en integración (regla: no se simula Prisma; se quitó el unitario del historial, paso 8 bis).
- `dismissal` es `null` en una solicitud `DISMISSED` sin fila de historial (no hay escenario de integración para eso: lo cubre el unitario de `GetQuoteRequest`).

## Resultado del paso 6 (2026-12-18)

Los dos archivos de integración de la HU corren completos: 62 casos, todos en verde (suite completa: 742/742). Las filas de nivel I pasan de ✍️ a ✅. La fragilidad del escenario 33 sigue vigente (ver los límites declarados, más arriba).

## Revisión del paso 5 (2026-12-18, sin correr)

- Cobertura: cada fila de nivel I tiene su test. El 401 del detalle (escenario 43) está en el `describe` de autenticación del listado (`get /quotation-requests/1`).
- Sin contradicciones con el contrato ni con las decisiones aprobadas: ids como texto en `manager.factoryId`, `manager.id` y `factory.id`; `dismissal` exacto sin `deletedQuotationCodes`; fechas UTC con milisegundos; mensajes de `assigneeId` y `requestId` los aprobados.
- **Fragilidad conocida (escenario 33):** el test borra el borrador con `DELETE /quotations/{id}` y espera una sola fila en `history`. El contrato dice que la solicitud registra su propio cambio a `PENDING` (L4766-4767), pero hoy nadie lo escribe (ajuste pendiente de HU-14). Cuando ese ajuste se implemente, el test tiene que esperar esa fila de más.

## Revisión manual

- Escenario 59: que el aviso se vea solo al EC se prueba en el E2E del frontend, no acá.

- Escenario 38: tiempo de respuesta con el conjunto completo.
