# Escenarios — HU-67 Consultar solicitudes de cotización (CU-67)

Escrito por: analista-spec · 2026-12-18
HU: `docs/dominio/historias-de-usuario/sprint4/hu-67-consultar-solicitudes-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-67-…md` 11-150 | escenarios 1…21 |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-67, 1289-1339 (catálogo 144; extensiones 199-200) | flujo principal 1-8, alternativas A1-A9, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN45 (58-74), RN48 (76-83), RN42 (472-483) | estados, aviso de vencidas, asignado, nivel de información |
| Máquina de estados | `06-maquinas-de-estado.md` §2.1-2.3 (88-122) | estados finales, aviso (113). La consulta no cambia estado |
| Permisos | `07-matriz-rbac.md:39`, `Matriz de permisos.md:99,111` | CU-67: ERP y EC (lectura); resto denegado |
| Contrato | `API_CONTRACT_SPRINT_4.md` §3.11 (3455-3562), `GET /quotation-requests` (3749-3844), `GET /quotation-requests/{requestId}` (3848-3942), §5.1-5.3 (7798-7957), D-99, D-100, D-101, D-103, D-121, D-126, D-127 (8441-8442) | campos, filtros, errores |
| Inconsistencias | `inconsistencias-documentales.md:51,348-352` (DOC-48) | «Modificar» del ERP ya registrado |

## Escenarios

Rutas: `GET /quotation-requests` (lista, L) y `GET /quotation-requests/{requestId}` (detalle, D). Los escenarios
de HU solo de pantalla (12, 13, 14 en cuanto a botones; 10 visor/descarga; 5, 6 textos) se cubren aquí en lo
que el backend aporta (`status`, `dismissal`, `documents`, `total`, `items`). Los endpoints de archivos son de §3.15.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; CU-67 p.2; contrato L | Solicitudes registradas, sesión EC | `GET /quotation-requests` | Paginadas; cada ítem: `id`, `number`, `code`, `status`, `requestDate`, `customerReference`, `description`, `manager`, `factory`, `assignee`, `documentCounts`, `expiredOffersWarning` | `200` `{ items, total, page:1, limit:20 }` |
| 2 | HU esc. 1; contrato L (3751-3754) | Solicitudes con distinta `requestDate` y número | L | Orden por `requestDate` desc y, a igual fecha, por `number` desc | `200` |
| 3 | HU esc. 1 | Sesión ERP | L | Igual que 1 | `200` |
| 4 | Contrato L (3833-3837) | Solicitudes existentes | L | El ítem no trae `quotations`, `dismissal`, `history` ni `documents`; trae `documentCounts` con las 4 claves `REQUEST_PDF`, `DRAWING`, `PATTERN_PHOTO`, `MODEL_3D` | `200` |
| 5 | HU esc. 2 | COT-123 y COT-124 | `search=COT-123` | Solo COT-123 | `200`, `total` 1 |
| 6 | HU esc. 3 | Encargados distintos | `search` = nombre del encargado | Las que lo contienen (contrato: nombre y apellido) | `200` |
| 7 | HU esc. 3 | Fábricas distintas | `search` = nombre de la fábrica | Las que la contienen | `200` |
| 8 | HU esc. 3 | Distintos N.º de pedido | `search` = N.º de pedido | Las que lo contienen | `200` |
| 9 | HU esc. 3 | Descripciones distintas | `search` = palabra de la descripción | Las que la contienen | `200` |
| 10 | HU esc. 4; CU p.4 | Descripción "Eje de transmisión" | `search=EJE` | La incluye (sin distinguir mayúsculas) | `200` |
| 11 | HU esc. 4; CU p.4 | Igual | `search=transmision` | La incluye (sin distinguir acentos) | `200` |
| 12 | HU esc. 5; CU A2; contrato L (3784) | Ninguna coincide | `search` sin coincidencias | Lista vacía | `200` `{ items: [], total: 0, page, limit }` |
| 13 | HU esc. 6; CU A1; contrato L (3785) | Sin solicitudes | L sin filtros | `total` 0 | `200` `{ items: [], total: 0, … }` |
| 14 | HU esc. 7; contrato L (3767) | Más solicitudes que `limit` | `page=2&limit=…&search=…` | Mantiene el orden y el filtro; `page` y `limit` repiten lo aplicado | `200` |
| 15 | Contrato L (3767) | Varias solicitudes | `search` y `assigneeId` juntos | Los filtros se combinan | `200` |
| 16 | HU esc. 18; D-99 | Solicitudes de EC "A" y "B" | `assigneeId=<A>` | Solo las de A | `200` |
| 17 | HU esc. 18; contrato L (3765) | — | `assigneeId` de un id que no es usuario | Lista vacía | `200` `items: []`, `total` 0 |
| 18 | HU esc. 18; contrato L (3780) | EC sin asignadas | `assigneeId=<id>&limit=1` | `total` 0 | `200` |
| 19 | HU esc. 19; D-100; D-117; RN45 | `IN_QUOTATION` con al menos una cotización y todas vencidas (`EXPIRED`, o `QUOTED` con `expiresAt` anterior a hoy) | L o D | `expiredOffersWarning: true` | `200` |
| 20 | HU esc. 19 | Una cotización `DRAFT` | L o D | `false` | `200` |
| 21 | HU esc. 19 | Una cotización `QUOTED` vigente (`expiresAt` de hoy o posterior) | L o D | `false` | `200` |
| 22 | HU esc. 19; D-117 | Todas `EXPIRED`, vencimiento más reciente ayer (sin días de gracia, D-117) | L o D | `true` | `200` |
| 23 | HU esc. 19; D-117 | `IN_QUOTATION`, una `QUOTED` con `expiresAt` anterior a hoy que el control diario todavía no pasó a `EXPIRED`, y las demás `EXPIRED` | L o D | `true` | `200` |
| 24 | HU esc. 19; contrato (3541) | Estado distinto de `IN_QUOTATION` | L o D | `false` | `200` |
| 25 | Contrato 5.1; HU esc. 20; RNF05 | Conjunto completo | L con y sin `search` | Responde en no más de 3 s | `200` |
| 26 | HU esc. 8; contrato D | Solicitud existente | `GET /quotation-requests/{id}` | Recurso solicitud completo | `200` |
| 27 | HU esc. 8; contrato D | Solicitud con cliente | D | `manager` (`factoryId`, `id`, `firstName`, `lastName`, `mail`, `phone`, `active`) y `factory` (`id`, `legalName`, `code`, `cuit`, `categoryName`, `paymentTerms`, `active`), con datos vigentes | `200` |
| 28 | HU esc. 16; contrato D (3870) | Detalle | D | `manager` trae nombre, mail, teléfono y `active` | `200` |
| 29 | HU esc. 8; contrato (3497-3499) | Archivos de los 4 grupos | D | `documents` con el recurso archivo de cada uno | `200` |
| 30 | HU esc. 8, 11; contrato (3501-3514) | Solicitud con cotizaciones | D | `quotations` por número de orden; cada una: `id`, `code`, `status`, `responsible`, `itemCount`, `currency`, `finalPrice`, `expiresAt` | `200` |
| 31 | Contrato (3513-3514) | Cotización sin ítems / sin emitir | D | `finalPrice: null` / `expiresAt: null` | `200` |
| 32 | HU esc. 9; contrato D (3863) | Sin archivos, sin pedido, sin cotizaciones | D | `documents: []`, `customerReference: null`, `quotations: []` | `200` |
| 33 | HU esc. 14; RN45 | `CONCLUDED` | D | `status: "CONCLUDED"`, `dismissal: null` | `200` |
| 34 | HU esc. 15; CU A4; D-103 | `DISMISSED` | D | `dismissal` con `at`, `reason` y `by` (`id`, `firstName`, `lastName`) | `200` |
| 35 | Contrato (3487) | Estado distinto de `DISMISSED` | D | `dismissal: null` | `200` |
| 36 | HU esc. 12, 13; contrato D (3875-3881) | `PENDING` o `IN_QUOTATION`, sesión EC o ERP | D | Devuelve `status`; la oferta de acciones la decide el cliente | `200` |
| 37 | D-101; contrato (3550-3557) | Solicitud con cotizaciones | D | `history` del más antiguo al más reciente, con `quotationCode` (`null` si es de la solicitud) | `200` |
| 38 | D-126, D-127 | Borrador eliminado | D | No aparece en `history` | `200` |
| 39 | HU esc. 17; contrato 3468; matriz | Sesión EC | `POST /quotation-requests` | No puede registrar | `403` `FORBIDDEN` |
| 40 | HU esc. 21; matriz | Rol sin EC ni ERP (Jefe de Taller) | L | Rechazada | `403` `FORBIDDEN` |
| 41 | HU esc. 21 | Jefe de Taller | D | Rechazada | `403` `FORBIDDEN` |
| 42 | Contrato 5.3 | Sin token | L | — | `401` `UNAUTHENTICATED` |
| 43 | Contrato 5.3 | Sin token | D | — | `401` `UNAUTHENTICATED` |
| 44 | Contrato D (3942) | Id inexistente | D | — | `404` `QUOTATION_REQUEST_NOT_FOUND` |
| 45 | Contrato D (3940), 5.3 | `requestId` no entero | D | — | `400` `INVALID_PATH_PARAMETER` |
| 46 | Contrato L (3762) | — | `page=0` | Inválido | `400` `VALIDATION_ERROR`, `details` en `page` |
| 47 | Contrato L (3763) | — | `limit=0` y `limit=101` | Inválido | `400` `VALIDATION_ERROR`, `details` en `limit` |
| 48 | Contrato L (3764) | — | `search` de 121 caracteres | Inválido | `400` `VALIDATION_ERROR`, `details` en `search` |
| 49 | Contrato L (3765) | — | `assigneeId=0` | Inválido | `400` `VALIDATION_ERROR`, `details` en `assigneeId` |
| 50 | Contrato L (3764) | — | `search` de exactamente 120 caracteres | Válido | `200` |
| 51 | Contrato L (3763) | — | `limit=1` y `limit=100` | Válido | `200` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "<param>", "message": "…" }]`; el contrato de esta ruta no fija el texto de cada `message` (ver dudas) | — |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — (se omite) | — |
| 401 | Unauthorized | UNAUTHENTICATED | — | — |
| 403 | Forbidden | FORBIDDEN | — | — |
| 404 | Not Found | QUOTATION_REQUEST_NOT_FOUND | — | — |

Sobre de error: `statusCode`, `error`, `code`, `message`, `path`, `timestamp`, `details` (solo en los `400` de validación y los `409` de unicidad) (§5.2).

## Forma del recurso de éxito

Ítem de la lista, claves ordenadas alfabéticamente: `[assignee, code, customerReference, description, documentCounts, expiredOffersWarning, factory, id, manager, number, requestDate, status]`. Envoltorio: `[items, limit, page, total]`.

Detalle, claves ordenadas alfabéticamente: `[assignee, code, createdAt, customerReference, description, dismissal, documents, expiredOffersWarning, factory, history, id, manager, number, quotations, requestDate, status]`.

## Permisos

- Permitidos: `ERP` y `EC`, en lista y detalle.
- Denegados (`403 FORBIDDEN`): cualquier otro rol (por ejemplo el Jefe de Taller). `POST /quotation-requests` para `EC` también es `403`.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: `expiredOffersWarning` se calcula contra la fecha del día. No hay días de gracia (D-117): `expiresAt` anterior a hoy es vencida y `expiresAt` de hoy sigue vigente.
- Otros: `code` es `COT-` + `number`. Valores por defecto: `page=1`, `limit=20`.

## Dudas e inconsistencias

1. Visibilidad del `finalPrice` para el ERP — `04-actores-y-casos-de-uso.md:1339` dice "Pendiente de relevamiento (visibilidad por rol, RN42): hoy el ERP ve el precio final de las cotizaciones"; `API_CONTRACT_SPRINT_4.md:3513` lo devuelve sin distinguir rol y `02-reglas-de-negocio.md:478` clasifica el precio final como información al cliente. Se escribió el escenario 30 asumiendo que se devuelve a ERP y EC.
2. «Modificar» del ERP (HU esc. 13) — `hu-67-…md:97` dice que el sistema ofrece modificarla; `04-actores-y-casos-de-uso.md:1328` (A8) dice que el prototipo no tiene la opción; `API_CONTRACT_SPRINT_4.md:3879` la marca "A futuro: sin endpoint" (D-119). Ya registrado como DOC-48 (`inconsistencias-documentales.md:51`). No hay escenario de backend.
3. Mensajes de `details` del `400` de la lista — `API_CONTRACT_SPRINT_4.md:3843` dice solo `VALIDATION_ERROR`; los textos de `page`, `limit`, `search` y `assigneeId` no están. Solo se ve el de `page` en otra ruta (`:1266-1267`, "Debe ser un número entero mayor o igual a 1."). Los escenarios 46-49 fijan el `field`, no el texto.
4. Orden — `hu-67-…md:17` dice "de la más reciente a la más antigua" sin criterio; `API_CONTRACT_SPRINT_4.md:3751-3754` fija `requestDate` desc y luego `number` desc, y dice que el Sprint 3 ordenaba solo por número. Se tomó el contrato; hay que confirmar que es lo esperado.
5. Búsqueda por encargado — `hu-67-…md:29` dice "nombre de un encargado"; `API_CONTRACT_SPRINT_4.md:3764` dice "nombre y apellido". No queda claro si "Laura Gómez" (nombre y apellido juntos) debe coincidir. Tampoco si "fábrica" es `legalName` o también `code` (`:3764` dice "nombre de la fábrica"; la HU `:29` dice "el de una fábrica").
6. `expiredOffersWarning` para el ERP — `hu-67-…md:136` (esc. 19) lo plantea cuando "el EC abre Solicitudes"; `API_CONTRACT_SPRINT_4.md:3488` y `:3835` lo devuelven siempre, en lista y detalle, sin distinguir rol (`:3546` dice que el prototipo lo muestra solo al EC). Sin definir si el ERP lo recibe en `true` o en `false`.
7. Tipos de ids — `API_CONTRACT_SPRINT_4.md:3811-3816` (ejemplo de lista) usa `"id": "1"` y `"factoryId": "1"` como cadenas en `manager` y `factory`, y `:3817` usa `"id": 3` como número en `assignee`; el ejemplo del detalle (`:3906-3907`) también usa cadenas. Relacionado con DOC-37 (`inconsistencias-documentales.md:40`), abierta. No se fijó el tipo exacto.
8. Escenarios "a confirmar" — `hu-67-…md:126,133` (esc. 18 y 19) siguen "a confirmar"; el contrato los incluye por decisión del equipo (D-99, D-100, `API_CONTRACT_SPRINT_4.md:8441-8442`). Se escribieron como vigentes.
9. Alcance de zona horaria de `expiredOffersWarning` — `API_CONTRACT_SPRINT_4.md:3541-3544` dice "la fecha del día" sin indicar zona (el alta usa "la fecha del día en Córdoba", `:3593`).
