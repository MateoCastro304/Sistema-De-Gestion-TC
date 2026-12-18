# Escenarios — HU-67 Consultar Solicitudes de Cotización

Escrito por: analista-spec · 2026-12-17 · actualizado 2026-12-18 con las decisiones del desarrollador
HU: `docs/dominio/historias-de-usuario/sprint4/hu-67-consultar-solicitudes-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.
> Cotejo con Jira (DTC-252) omitido por indicación del usuario: pendiente.
> "Decisión" = decisión del desarrollador del 2026-12-18; manda sobre el contrato donde lo contradice (ver "Decisiones que difieren del contrato").

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-67-….md` L13-150 | escenarios 1 a 21 |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-67 L1289-1329 | flujo principal y A1 a A9 |
| Reglas de negocio | `02-reglas-de-negocio.md` RN45 (L58-74), RN48 (L76-83) | estados, aviso de vencidas, asignado/responsable |
| Máquina de estados | `06-maquinas-de-estado.md` | no leída: CU-67 no cambia estados (L1302) |
| Permisos | `07-matriz-rbac.md` L39 (CU-67: ERP 👁, EC 👁, resto ⛔); `Matriz de permisos.md` L99 y L111 | ERP y EC permitidos |
| Contrato | `API_CONTRACT_SPRINT_4.md` §3.11 L3455-3562, `GET /quotation-requests` L3749-3844, `GET /quotation-requests/{requestId}` L3848-3942, Historial L7711-7750, D-79, D-99, D-100, D-101, D-103, D-117, D-119, D-121, D-126, D-127 | campos, filtros, orden, errores |
| Inconsistencias | `inconsistencias-documentales.md` DOC-48 | «Modificar» ya registrada |
| Decisiones | desarrollador, 2026-12-18 | ver sección propia |

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; contrato L3751-3754 | solicitudes registradas, de distintas fechas y números | ERP o EC hace `GET /quotation-requests` | lista ordenada por `requestDate` desc y, a igual fecha, por `number` desc | `200` con `items`, `total`, `page`=1, `limit`=20 |
| 2 | HU esc. 1; contrato L3833-3837 | una solicitud | se lista | cada elemento trae número/`code`, `manager` (nombre y apellido), `factory`, `description`, `requestDate`, `status`, `assignee`, `documentCounts`, `expiredOffersWarning`; no trae `quotations`, `dismissal` ni `history` | `200` elemento resumen |
| 3 | HU esc. 2; contrato L3764; Decisión 5 | COT-123 y COT-124 | `search=COT-123` | solo COT-123 | `200`, `total` 1 |
| 4 | HU esc. 3; Decisión 5 | solicitudes de distintos encargados y fábricas | `search` con nombre o apellido de un encargado (por separado) | las que lo contienen | `200` |
| 5 | HU esc. 3 | ídem | `search` con el nombre de una fábrica | las que lo contienen | `200` |
| 6 | HU esc. 3 | ídem | `search` con un N.º de pedido | las que lo contienen | `200` |
| 7 | HU esc. 3 | ídem | `search` con una palabra de la descripción | las que lo contienen | `200` |
| 8 | HU esc. 4 | descripción "Eje de transmisión" | `search=EJE` | la muestra (sin distinguir mayúsculas) | `200` |
| 9 | HU esc. 4 | ídem | `search=transmision` | la muestra (sin distinguir acentos) | `200` |
| 10 | HU esc. 5; contrato L3784, L3836 | ninguna coincide | `search=<texto sin coincidencias>` | lista vacía | `200`, `items` `[]`, `total` 0 |
| 11 | HU esc. 6; contrato L3786 | no hay solicitudes | se lista sin filtros | lista vacía | `200`, `items` `[]`, `total` 0 |
| 12 | HU esc. 7; contrato L3767 | más solicitudes que `limit` | `page=2` con el mismo `search` y orden | mantiene orden y filtro | `200`, `page` 2 |
| 13 | contrato L3762-3763 | sin parámetros | se lista | `page`=1, `limit`=20 por defecto | `200` |
| 14 | HU esc. 18 (aceptado, Decisión 8); contrato L3765, D-99 | solicitudes asignadas a EC A y a EC B | `assigneeId=<id de A>` | solo las de A | `200` |
| 15 | contrato L3765 | `assigneeId` que no es de un usuario | se lista | lista vacía | `200`, `items` `[]`, `total` 0 |
| 16 | contrato L3767 | filtros `search` y `assigneeId` | se envían juntos | se combinan | `200` |
| 17 | HU esc. 19; Decisión 8 (reemplaza el umbral de 5 días) | `IN_QUOTATION`, con al menos una cotización, todas `EXPIRED` (sea cual sea hace cuánto vencieron, incluso ayer) | se lista o se pide el detalle | `expiredOffersWarning` true, sin esperar 5 días | `200` |
| 18 | HU esc. 19; Decisión 8 | `IN_QUOTATION` con una cotización `DRAFT` | se lista | `expiredOffersWarning` false | `200` |
| 19 | HU esc. 19; Decisión 4 | `IN_QUOTATION` con una cotización `QUOTED` vigente (`expiresAt` de hoy o posterior) | se lista | `expiredOffersWarning` false | `200` |
| 20 | HU esc. 19; Decisión 4 y 8, D-117 (reemplaza el umbral) | `IN_QUOTATION`, todas las cotizaciones vencidas, una `QUOTED` con `expiresAt` anterior a hoy y el control diario no la pasó a `EXPIRED` | se lista o se pide el detalle | `expiredOffersWarning` true | `200` |
| 21 | contrato L3540-3542 | solicitud no `IN_QUOTATION` (`PENDING`, `CONCLUDED`, `DISMISSED`) | se lista | `expiredOffersWarning` false | `200` |
| 22 | HU esc. 8; contrato L3848-3862 | una solicitud con cliente, documentos y cotizaciones | `GET /quotation-requests/{requestId}` | trae `code`, `status`, `requestDate`, `customerReference`, `assignee`, `description`, `manager` (con `mail`, `phone`, `active`), `factory` (con `code`, `cuit`, `categoryName`, `paymentTerms`, `active`), `documents`, `quotations`, `dismissal`, `expiredOffersWarning`, `history`, `createdAt` | `200` recurso solicitud |
| 23 | HU esc. 8; contrato L3497-3499 | solicitud con archivos de los cuatro grupos | detalle | `documents` trae el recurso archivo de cada uno (PDF, planos, fotos de pieza patrón, diseños 3D) | `200` |
| 24 | HU esc. 8; contrato L3501-3514 | solicitud con cotizaciones | detalle | cada `quotations[]` trae `id`, `code`, `status`, `responsible`, `itemCount`, `currency`, `finalPrice`, `expiresAt`, por número de orden | `200` |
| 25 | contrato L3513-3514 | cotización sin ítems / borrador sin emitir | detalle | `finalPrice` null; `expiresAt` null | `200` |
| 26 | HU esc. 9; contrato L3863-3864 | sin archivos, sin N.º de pedido, sin cotizaciones | detalle | `documents` `[]`, `customerReference` null, `quotations` `[]` | `200` |
| 27 | HU esc. 14; RN45 | solicitud `CONCLUDED` | detalle | `status` `CONCLUDED`, `dismissal` null | `200` |
| 28 | HU esc. 15; contrato L3524-3533; Decisión 1, D-127 | solicitud `DISMISSED` | detalle | `dismissal` con `at`, `reason`, `by` (`id`, `firstName`, `lastName`) y SIN `deletedQuotationCodes` | `200` |
| 29 | contrato L3487 | solicitud no `DISMISSED` | detalle | `dismissal` null | `200` |
| 30 | contrato L3550-3557, L7711-7728 | solicitud con cambios propios y de sus cotizaciones | detalle | `history` del más antiguo al más reciente; elementos con `at`, `quotationCode`, `from`, `to`, `actor`, `user`, `reason` | `200` |
| 31 | contrato L7721-7724 | cambio automático (vencimiento) | detalle | `actor` `SYSTEM`, `user` null | `200` |
| 32 | contrato L7721 | alta de la solicitud | detalle | primer elemento con `from` null, `to` `PENDING`, `quotationCode` null | `200` |
| 33 | contrato L3554-3557, D-126, D-127 | borrador eliminado | detalle | su creación y cambios no aparecen en `history` | `200` |
| 34 | HU esc. 16; contrato L3492-3493, D-121 | EC o ERP en el detalle | detalle | `manager` con datos vigentes (nombre, mail, teléfono, activo) | `200` |
| 35 | HU esc. 11; contrato L3868 | cotización de la lista | el cliente la abre | usa `GET /quotations/{quotationId}` (fuera de esta HU) | n/a, sin escenario de backend |
| 36 | HU esc. 17; contrato L3468 | usuario EC | intenta registrar una solicitud | no puede | `403 FORBIDDEN` en `POST /quotation-requests` |
| 37 | HU esc. 17; D-119; Decisión 3, DOC-48 | usuario EC o ERP | intenta modificar con `PATCH /quotation-requests/{id}` | no hay endpoint de modificación | sin escenario de backend (respuesta no definida) |
| 38 | HU esc. 20; contrato L3839-3841 | conjunto completo de solicitudes | lista o busca | responde en no más de 3 s | `200` |
| 39 | HU esc. 21; contrato L3843 | usuario Jefe de Taller | `GET /quotation-requests` | denegado | `403 FORBIDDEN` |
| 40 | HU esc. 21; contrato L3940 | usuario Jefe de Taller | `GET /quotation-requests/{id}` | denegado | `403 FORBIDDEN` |
| 41 | contrato L3843 | rol sin ERP ni EC (AT, AD u otros) | `GET /quotation-requests` | denegado | `403 FORBIDDEN` |
| 42 | contrato L3843 | sin sesión | `GET /quotation-requests` | no autenticado | `401` |
| 43 | contrato L3940 | sin sesión | `GET /quotation-requests/{id}` | no autenticado | `401` |
| 44 | contrato L3942 | `requestId` inexistente | detalle | no encontrada | `404 QUOTATION_REQUEST_NOT_FOUND` |
| 45 | contrato L3940; Decisión 7 | `requestId` no numérico | detalle | identificador inválido | `400 INVALID_PATH_PARAMETER`, `details` `[{ "field": "requestId", "message": … }]` (mismo formato que el ejemplo de `employeeId`) |
| 46 | contrato L3762; Decisión 7 | `page=0` | lista | rechazo | `400 VALIDATION_ERROR`, `details` `[{ "field": "page", "message": "Debe ser un número entero mayor o igual a 1." }]` |
| 47 | contrato L3763; Decisión 7 | `limit=0` | lista | rechazo | `400 VALIDATION_ERROR`, `details` con `field` `limit` (mismo formato) |
| 48 | contrato L3763; Decisión 7 | `limit=101` | lista | rechazo | `400 VALIDATION_ERROR`, `details` con `field` `limit` |
| 49 | contrato L3764; Decisión 7 | `search` de 121 caracteres | lista | rechazo | `400 VALIDATION_ERROR`, `details` con `field` `search` |
| 50 | contrato L3765; Decisión 7 | `assigneeId=0` | lista | rechazo | `400 VALIDATION_ERROR`, `details` con `field` `assigneeId` |
| 51 | contrato L3762-3765; Decisión 7 | `page`, `limit` o `assigneeId` no enteros (ej. `abc`) | lista | rechazo | `400 VALIDATION_ERROR`, `details` con `field` del campo |
| 52 | contrato L3763-3764 | `limit=100`, `search` de 120 caracteres | lista | límites aceptados | `200` |
| 53 | Decisión 6 | `assigneeId` de un usuario existente que no es EC | lista | lista vacía, sin error | `200`, `items` `[]`, `total` 0 |
| 54 | Decisión 4 y 8, D-117 | `IN_QUOTATION` con una `QUOTED` de `expiresAt` anterior a hoy y otra `EXPIRED` | lista | `expiredOffersWarning` true | `200` |
| 55 | Decisión 4 y 8 | `IN_QUOTATION` con una `QUOTED` de `expiresAt` anterior a hoy y una `DRAFT` | lista | `expiredOffersWarning` false (no todas vencidas) | `200` |
| 56 | Decisión 4 | `IN_QUOTATION` con una `QUOTED` cuyo `expiresAt` es hoy | lista | `expiredOffersWarning` false (vigente) | `200` |
| 57 | Decisión 4 | `IN_QUOTATION` con una cotización vencida y otra en otro estado (adjudicada u otro distinto de EXPIRED/QUOTED/DRAFT) | lista | `expiredOffersWarning` false (el otro estado no cuenta como vencida) | `200` |
| 58 | Decisión 8 | `IN_QUOTATION` sin ninguna cotización | lista | `expiredOffersWarning` false (exige al menos una) | `200` |
| 59 | Decisión 8; contrato L3883 | EC o ERP, solicitud con todas vencidas | lista o detalle | el backend devuelve `expiredOffersWarning` true para ambos roles; ocultarlo al ERP es de presentación | `200` |
| 60 | Decisión 5 | COT-123 y COT-124 | `search=COT-12` | ambas | `200`, `total` 2 |
| 61 | Decisión 5 | COT-123 | `search=123` | COT-123 (número sin prefijo) | `200` |
| 62 | Decisión 5 | encargado "Laura Gómez" | `search=Laura Gómez` | la encuentra (nombre y apellido juntos) | `200` |
| 63 | Decisión 5 | encargado "Laura Gómez" | `search=gomez` | la encuentra (apellido solo, sin acentos ni mayúsculas) | `200` |
| 64 | Decisión 5 | solicitudes existentes | `search` vacío o solo espacios | se ignora el filtro | `200`, lista sin filtrar |
| 65 | Decisión 4, D-117 | `QUOTED` con `expiresAt` anterior a hoy | detalle | `expiredOffersWarning` coincide con el de la lista (misma regla) | `200` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 (consulta) | Bad Request | VALIDATION_ERROR | `[{ "field": "page", "message": "Debe ser un número entero mayor o igual a 1." }]` (ejemplo L1264-1269); para `limit`, `search`, `assigneeId`: mismo formato (Decisión 7), texto del `message` no definido | "Los parámetros de consulta no son válidos." |
| 400 (ruta) | Bad Request | INVALID_PATH_PARAMETER | `[{ "field": "requestId", "message": "…" }]` (mismo formato que `employeeId`, L1350: "Debe ser un número entero válido.") | |
| 401 | Unauthorized | `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED` (según el caso; ver convenciones) | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_REQUEST_NOT_FOUND | — | |

## Forma del recurso de éxito

Elemento de la lista, claves alfabéticas: `assignee, code, customerReference, description, documentCounts, expiredOffersWarning, factory, id, manager, number, requestDate, status`. Envoltorio: `[items, limit, page, total]`.
`documentCounts`: `DRAWING, MODEL_3D, PATTERN_PHOTO, REQUEST_PDF`. `assignee`: `firstName, id, lastName`. En la lista, `factory`: `code, id, legalName`; `manager`: `factoryId, firstName, id, lastName` (L3810-3816).

Detalle: `[assignee, code, createdAt, customerReference, description, dismissal, documents, expiredOffersWarning, factory, history, id, manager, number, quotations, requestDate, status]`. `manager`: `active, factoryId, firstName, id, lastName, mail, phone`; `factory`: `active, categoryName, code, cuit, id, legalName, paymentTerms`; `dismissal`: `at, by, reason` (sin `deletedQuotationCodes`); `history[]`: `actor, at, from, quotationCode, reason, to, user`; `quotations[]`: `code, currency, expiresAt, finalPrice, id, itemCount, responsible, status`.

Tipo de los ids: Integer (esquema del contrato). `manager.factoryId`, `manager.id` y `factory.id`: **tipo a confirmar (D-79)** (entero o texto).

## Permisos

- Permitidos: `ERP`, `EC` (`07-matriz-rbac.md` L39; contrato L132-133).
- Denegados (`403 FORBIDDEN`): cualquier otro rol (JT, AT, AD, etc.; ejemplo: Jefe de Taller).
- Sin sesión: `401 UNAUTHENTICATED`
- El EC solo consulta: no registra (`POST /quotation-requests` es `ERP`) ni modifica (no hay endpoint, Decisión 3).

## Datos fijos

- Reloj: `expiredOffersWarning` depende de la fecha del día, sin umbral de días (Decisión 8). Ejemplo con hoy 2026-12-18: `QUOTED` con `expiresAt` 2026-12-17 cuenta como vencida; `expiresAt` 2026-12-18 o posterior, no.
- Otros: `code` = `COT-` + `number`; fechas `AAAA-MM-DD`; orden por `requestDate` desc, `number` desc; `limit` por defecto 20, máximo 100.

## Decisiones que difieren del contrato

Para reportar; el contrato es normativo y no se edita.

1. `dismissal` sin `deletedQuotationCodes` (Decisión 1): `API_CONTRACT_SPRINT_4.md` D-103 (L8445) dice "suma `deletedQuotationCodes`"; el esquema (L3524-3533) y D-127 (L8469, que dice modificar D-103) no lo tienen. El contrato ya se contradice; manda D-127.
2. `expiredOffersWarning` sin umbral de 5 días (Decisión 8, aclaración del Product Owner): contrato L3540-3545 y L3488 y D-100 (L8442) exigen todas `EXPIRED` y más de 5 días corridos desde el `expiresAt` más reciente (P-14, L8488). La decisión: true apenas todas estén vencidas. Cierra también P-16 (L8490) para los escenarios 18 y 19 de la HU.
3. `expiredOffersWarning` con `QUOTED` vencida por fecha (Decisión 4): contrato L3541-3542 exige todas en `EXPIRED`; D-117 (L8459) trata la `QUOTED` con `expiresAt` pasado como vencida. La decisión aplica D-117 al aviso.
4. `search` (Decisión 5): contrato L3764 no define coincidencia parcial, número sin prefijo, nombre y apellido juntos ni `search` vacío; la decisión lo define.
5. Mostrar el aviso solo al EC: contrato L3546-3547 y L3883 lo dicen del prototipo/cliente; no hay regla de backend que lo oculte al ERP (escenario 59).

## Dudas e inconsistencias

1. Tipo de `manager.factoryId`, `manager.id`, `factory.id` (abierta para el desarrollador) — contrato L3475 y L3482 definen `id` como Integer y la Decisión 2 manda Integer; pero D-79 (L8421) y L2994, L7639 dicen que los identificadores viajan como texto (`"3"`), y los ejemplos de L3811-3816 y L3906-3907 traen esos tres campos como string mientras `assignee.id` es número (L3817). Misma familia que DOC-37.
2. «Modificar» para el ERP — HU esc. 13 (L93-98) y CU-67 A8 (`04-actores-y-casos-de-uso.md` L1328) lo ofrecen; contrato D-119 (L8461) dice que no hay `PATCH`. Registrada como DOC-48; escenario 37 sin respuesta definida (Decisión 3).
3. Texto de los `message` de `details` para `limit`, `search`, `assigneeId` y `requestId` — no definido en el contrato de solicitudes (solo ejemplos de `page`, L1264-1269, y `employeeId`, L1350); la Decisión 7 fija el formato, no el texto.
4. Escenarios 18 y 19 de la HU marcados "a confirmar" (HU L126, L133) — la HU los marca pendientes; el desarrollador acepta el 18 y redefine el 19 con la aclaración del Product Owner; la HU y el contrato siguen diciendo "a confirmar" y con 5 días (ver "Decisiones que difieren").
