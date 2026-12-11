# Escenarios — HU-15 Consultar cotizaciones

Escrito por: analista-spec · 2026-12-08
HU: `docs/dominio/historias-de-usuario/sprint3/hu-15-consultar-cotizaciones.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-15-consultar-cotizaciones.md` L13-119 | escenarios 1 a 17, "Fuera de alcance" (L119) |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-15 (L104) | objetivo, orden, filtros, roles EC y ERP. CU-15 no tiene descripción detallada (L318) |
| Reglas de negocio | `02-reglas-de-negocio.md` RN48 (L76-83), RN04 (L89-100), RN31 (L353-368), RN42 (L453-464) | responsable = quien crea; número `COT-123-1`; estados; niveles de información |
| Máquina de estados | `06-maquinas-de-estado.md` | no leída: la consulta no cambia estados (la tabla de RN31 cubre los valores) |
| Permisos | `07-matriz-rbac.md` L39, L77-83; `Matriz de permisos.md` L55 | CU-15: ERP y EC; JT, ER, AT, AS denegados |
| Contrato | `API_CONTRACT_SPRINT_3.md` §3.12 L3708-3791 (recurso), `GET /quotations` L3883-4021, `GET /quotations/{quotationId}` L4025-4264, `GET /quotation-responsibles` L4412-4438; §4 Autorización L5785-5852 y formatos L5854-5914; §5 L5938-6152; enumerados `QuotationStatus` L244-258; D-65, D-66, D-67, D-73, D-79 | endpoints, parámetros, respuestas, errores |
| Inconsistencias | `docs/seguimiento/inconsistencias-documentales.md` DOC-16 (L131-133) | desglose para ERP, ya decidido (D-65) |

## Escenarios

`GET /quotations` = lista. `GET /quotations/{id}` = detalle. `GET /quotation-responsibles` = responsables.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; RN31; contrato L3885 | Cotizaciones en DRAFT, QUOTED, etc., de distintos responsables | ERP o EC consulta la lista sin filtros | Devuelve todas, incluidos borradores, de la fecha de solicitud más reciente a la más antigua. Cada elemento trae número, fábrica, encargado cliente, fecha de solicitud, estado, responsable, moneda, precio final y vencimiento | `200` colección paginada |
| 2 | Contrato L3885-3887 | Cotizaciones con igual fecha de solicitud | Consulta la lista | Desempata por número de solicitud y luego número de orden, ambos descendentes | `200` |
| 3 | Contrato L3895-3896, L5966-5969 | Más de 20 cotizaciones | Consulta sin `page` ni `limit` | `page` = 1, `limit` = 20, `items` con a lo sumo 20, `total` = total de las que cumplen | `200` con `page: 1`, `limit: 20` |
| 4 | Contrato L3895-3896, L5966 | Más de una página de resultados | Consulta con `page=2&limit=N` (N entre 1 y 100) | Devuelve la segunda página; `total` cuenta todas las que cumplen los filtros; `page` y `limit` repiten lo aplicado | `200` |
| 5 | HU esc. 2; contrato L3898 | Cotizaciones de solicitudes de distintos encargados | Filtra con `factoryId` + `managerId` | Solo las de solicitudes de ese encargado | `200` |
| 6 | HU esc. 3; contrato L3897 | Cotizaciones de distintas fábricas | Filtra con `factoryId` | Solo las de solicitudes de esa fábrica | `200` |
| 7 | HU esc. 4; contrato L3899 | COT-1 con ítem P-450 rev. A, COT-2 con P-450 rev. B, COT-3 con P-4501, COT-4 con otros planos | Filtra `drawing=p45` | COT-1, COT-2 y COT-3; no COT-4 | `200` |
| 8 | HU esc. 4; contrato L3899, L5912-5914 | Cotización con ítem de pieza P-450 | Filtra `drawing` con "p450", "P 450", "P-450" y "p-4 50" | Cada variante la encuentra: no distingue mayúsculas, espacios ni guiones | `200` |
| 9 | HU esc. 5; contrato L3899 | Cotizaciones con piezas sin plano OXY-0001 y OXY-0002 | Filtra `drawing=OXY-00` | Las que tienen al menos un ítem con esas piezas | `200` |
| 10 | HU esc. 6; contrato L3900 | Cotizaciones en DRAFT, QUOTED, EXPIRED, AWARDED y PARTIALLY_AWARDED | Filtra por cada `status` | Solo las de ese estado (cinco casos) | `200` |
| 11 | HU esc. 7; RN48; contrato L3901 | Solicitud asignada al EC "A" y su cotización creada por el EC "B" | Filtra `responsibleId` = id de "B" | Devuelve esa cotización; con el id de "A" no la devuelve | `200` |
| 12 | HU esc. 8; contrato L3902 | Solicitud con descripción "Eje de transmisión" | Filtra `search=eje` (también "EJE") | Devuelve esa cotización: coincidencia parcial sobre la descripción de la solicitud, sin distinguir mayúsculas ni acentos | `200` |
| 13 | HU esc. 9; contrato L3903-3904 | Solicitudes con fecha 2026-11-01, 2026-11-15 y 2026-11-30 | Filtra `requestDateFrom=2026-11-15&requestDateTo=2026-11-30` | Las de 15/11 y 30/11 (límites inclusivos); no la del 01/11 | `200` |
| 14 | Contrato L3903-3904 | Idem escenario 13 | Filtra solo `requestDateFrom=2026-11-15`, y luego solo `requestDateTo=2026-11-15` | Desde: 15/11 y 30/11. Hasta: 01/11 y 15/11 | `200` |
| 15 | HU esc. 10; contrato L3999-4016 | El usuario manda `requestDateFrom=2026-11-30&requestDateTo=2026-11-15` | Consulta la lista | No busca. Responde rango inválido | `400 VALIDATION_ERROR`, `details`: `[{ "field": "requestDateTo", "message": "El rango de fechas es inválido: la fecha «desde» es posterior a la fecha «hasta»." }]` |
| 16 | Contrato L3904 ("no anterior a") | `requestDateFrom` = `requestDateTo` | Consulta la lista | Es válido: devuelve las de ese día | `200` |
| 17 | HU esc. 11; contrato L3906-3910 | Cotizaciones de distintas fábricas y estados | Filtra `factoryId` + `status=QUOTED` (y también con `drawing` y fechas) | Solo las que cumplen todos los filtros | `200` |
| 18 | HU esc. 12; contrato L5968-5969 | Ninguna cotización cumple los filtros | Consulta la lista | `items` vacío, `total` 0 | `200` `{ "items": [], "total": 0, "page": 1, "limit": 20 }` |
| 19 | Contrato L3994-3995 | Cotización sin ítems | Consulta la lista | `finalPrice` es `null`. En un borrador con ítems es el precio con lo cargado | `200` |
| 20 | Contrato L3985, L3743-3744 | Cotización en DRAFT | Consulta la lista | `expiresAt` es `null` | `200` |
| 21 | Contrato L3898, L4018 | Se manda `managerId` sin `factoryId` | Consulta la lista | Rechaza | `400 VALIDATION_ERROR` |
| 22 | Contrato L3900 | `status` no es uno de los cinco valores | Consulta la lista | Rechaza | `400 VALIDATION_ERROR` |
| 23 | Contrato L3895-3896 | `page=0`, `limit=0` o `limit=101` | Consulta la lista | Rechaza | `400 VALIDATION_ERROR` |
| 24 | Contrato L3899, L3902 | `drawing` de 61 caracteres o `search` de 121 | Consulta la lista | Rechaza | `400 VALIDATION_ERROR` |
| 25 | Contrato L3903-3904 | Fechas que no son `AAAA-MM-DD` | Consulta la lista | Rechaza | `400 VALIDATION_ERROR` |
| 26 | Contrato L5881-5882 | Parámetro de consulta no declarado | Consulta la lista | Rechaza | `400 VALIDATION_ERROR` |
| 27 | Contrato §6, L6081 | Sin sesión válida | Consulta la lista | Rechaza | `401 UNAUTHENTICATED` |
| 28 | HU esc. 17; contrato L4020-4021 | Usuario con rol JT (Jefe de Taller) | Consulta la lista | No se lo permite | `403 FORBIDDEN` |
| 29 | Contrato L4020-4021, L5813 | Usuario solo con rol ER | Consulta la lista | No se lo permite | `403 FORBIDDEN` |
| 30 | Contrato L4020-4021, L5813 | Usuario solo con AT, o solo con AS | Consulta la lista | No se lo permite: AT no equivale a EC | `403 FORBIDDEN` |
| 31 | HU esc. 1; contrato L5813 | Usuario con rol ERP | Consulta la lista | Permitido | `200` |
| 32 | HU esc. 1; contrato L5813 | Usuario con rol EC | Consulta la lista | Permitido | `200` |
| 33 | HU esc. 13; contrato L4025-4036 | Cotización existente | EC pide el detalle | Datos generales, solicitud, ítems con desglose de costos, condiciones comerciales, totales, estado y fechas | `200` recurso cotización (versión EC) |
| 34 | HU esc. 13; RN42; contrato L3778-3786, L4205-4258 | Cotización con ítems | ERP (sin EC) pide el detalle | Mismo recurso; en cada ítem **no viajan** `material`, `ownProcesses`, `outsourcedProcesses`, `painting`, `spareParts` ni `costs` (ausentes, no `null`). Datos generales, condiciones comerciales y totales son iguales | `200` (versión ERP) |
| 35 | Contrato L4260 | Usuario con roles ERP y EC | Pide el detalle | Recibe la versión del EC | `200` (versión EC) |
| 36 | RN31; contrato L3743-3745 | Cotización en DRAFT | ERP o EC pide el detalle | `quotedAt` y `expiresAt` `null`; `projectedExpiresAt` con fecha; cualquier EC puede verla (D-73) | `200` |
| 37 | RN31; contrato L3745 | Cotización en QUOTED | Pide el detalle | `quotedAt` y `expiresAt` con fecha; `projectedExpiresAt` `null` | `200` |
| 38 | HU esc. 14; contrato L4037-4040 | Cotización en DRAFT con ítems y condiciones | EC pide el detalle para "Retomar" | El detalle trae todo lo registrado. Retomar no usa otro endpoint | `200` (versión EC) |
| 39 | HU esc. 15; contrato L4037-4040 | Cotización en QUOTED, EXPIRED, AWARDED o PARTIALLY_AWARDED | Pide el detalle | Devuelve `status` con ese valor; el recurso no trae ningún indicador de "retomar": lo decide el cliente por rol y estado | `200` |
| 40 | HU esc. 16; contrato L4037-4041 | Cotización en DRAFT | ERP pide el detalle | Devuelve el detalle sin desglose; no hay indicador de "retomar" | `200` (versión ERP) |
| 41 | Contrato L4264, L6130 | `quotationId` inexistente (o borrador eliminado) | Pide el detalle | No existe | `404 NOT_FOUND`, `code` `QUOTATION_NOT_FOUND` |
| 42 | Contrato L4262, L6077 | `quotationId` no es un entero | Pide el detalle | Rechaza | `400 INVALID_PATH_PARAMETER` |
| 43 | Contrato §6, L6081 | Sin sesión válida | Pide el detalle | Rechaza | `401 UNAUTHENTICATED` |
| 44 | HU esc. 17; contrato L4262 | Usuario sin ERP ni EC (JT, ER, AT, AS) | Pide el detalle | No se lo permite | `403 FORBIDDEN` |
| 45 | HU esc. 7; contrato L4414-4436 | Dos usuarios con cotizaciones creadas | ERP o EC pide los responsables | Cada usuario responsable de al menos una cotización, una vez, con `id`, `firstName`, `lastName`, ordenados por nombre y apellido; sin paginar | `200` `{ "items": [...] }` sin `total`, `page` ni `limit` |
| 46 | Contrato L4417 (D-66) | Usuario solo con ERP | Pide los responsables | Permitido | `200` |
| 47 | Contrato L4434-4436 | Usuario que creó una cotización y hoy está dado de baja o ya no tiene el rol EC | Pide los responsables | Aparece igual | `200` |
| 48 | Contrato L4414 | Ninguna cotización creada todavía | Pide los responsables | Lista vacía | `200` `{ "items": [] }` |
| 49 | Contrato §6, L6081 | Sin sesión válida | Pide los responsables | Rechaza | `401 UNAUTHENTICATED` |
| 50 | Contrato L4438, L5852 | Usuario sin ERP ni EC | Pide los responsables | No se lo permite | `403 FORBIDDEN` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 (rango de fechas) | Bad Request | VALIDATION_ERROR | `[{ "field": "requestDateTo", "message": "El rango de fechas es inválido: la fecha «desde» es posterior a la fecha «hasta»." }]` | "Los parámetros de consulta no son válidos." |
| 400 (otros parámetros) | Bad Request | VALIDATION_ERROR | `field` y `message` no definidos por el contrato (ver Dudas 1) | "Los parámetros de consulta no son válidos." |
| 400 (ruta) | Bad Request | INVALID_PATH_PARAMETER | no definido | — |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND | — | |

## Forma del recurso de éxito

Elemento de la lista (claves ordenadas alfabéticamente): `code`, `currency`, `expiresAt`, `factory` (`code`, `id`, `legalName`), `finalPrice`, `id`, `itemCount`, `manager` (`factoryId`, `firstName`, `id`, `lastName`), `request` (`code`, `description`, `id`, `requestDate`), `responsible` (`firstName`, `id`, `lastName`), `status`. Envoltorio: `items`, `limit`, `page`, `total`. Los ids de `factory`, `manager` y `manager.factoryId` viajan como texto (D-79); los demás como entero (L3944-3954).

Detalle (claves ordenadas): `code`, `commercialConditions`, `createdAt`, `currency`, `exchangeRate`, `expiresAt`, `id`, `items`, `notes`, `projectedExpiresAt`, `quotedAt`, `request`, `responsible`, `sequence`, `status`, `totals`, `validityDays`. Ítem para ERP: `deliveryDays`, `description`, `discount`, `documents`, `generalDiscountAmount`, `grossTotalPrice`, `grossUnitPrice`, `id`, `itemDiscountAmount`, `part`, `position`, `quantity`, `totalPrice`, `type`, `unitPrice`. Para EC se suman `costs`, `material`, `outsourcedProcesses`, `ownProcesses`, `painting`, `spareParts`.

Responsables: `{ items: [{ firstName, id, lastName }] }`.

## Permisos

- Permitidos (`GET /quotations`, `GET /quotations/{id}`, `GET /quotation-responsibles`): `ERP` o `EC`. ERP sin desglose de costos en el detalle (D-65); con ERP y EC, versión EC.
- Denegados (`403 FORBIDDEN`): JT, ER, AT y AS sin ERP ni EC.
- Sin sesión: `401 UNAUTHENTICATED`.

## Datos fijos

- Reloj: la consulta no depende de la fecha del día. Las fechas son `AAAA-MM-DD` en Córdoba (L5883-5886).
- Otros: orden por fecha de solicitud desc, luego número de solicitud desc y número de orden desc. Paginación por defecto `page=1`, `limit=20`, máximo `limit=100`. Los cinco valores de `QuotationStatus` se filtran, aunque el contrato dice que en este sprint solo se llega a DRAFT y QUOTED (L257-258).

## Dudas e inconsistencias

1. Contrato incompleto en los `400` de la consulta: `details` exacto no definido para `managerId` sin `factoryId` (solo dice "también es VALIDATION_ERROR", `API_CONTRACT_SPRINT_3.md`:4018), `status` inválido, `page`/`limit` fuera de rango, `drawing`/`search` demasiado largos, fecha mal formada y parámetro desconocido (L3893-3904, L5881-5882). El único `details` textual es el del rango de fechas (L4009-4014). Tampoco hay `details` ni `message` para `INVALID_PATH_PARAMETER` (L4262).
2. Filtros con identificadores inexistentes no definidos: `factoryId`, `managerId` o `responsibleId` que no existen, o `managerId` que no pertenece a `factoryId`. El contrato no dice si responde `200` con lista vacía, `404` o `400` — `API_CONTRACT_SPRINT_3.md`:3897-3901 no lo dice; la HU esc. 12 (hu-15:83-87) solo define "sin resultados".
3. Acentos en la descripción: HU esc. 8 dice "no distingue mayúsculas" (hu-15:62); el contrato dice "sin distinguir mayúsculas ni acentos" (`API_CONTRACT_SPRINT_3.md`:3902 y L5905). Se sigue el contrato.
4. Detalle para el ERP: HU esc. 13 dice que el detalle muestra "todos sus datos" a "el usuario" (hu-15:89-93), sin distinguir rol; el contrato no entrega el desglose de costos al ERP (`API_CONTRACT_SPRINT_3.md`:3778-3786, D-65); `07-matriz-rbac.md`:81 asigna el nivel (c) al ERP "según su operación" (supuesto) y CU-14.1 lo limita (`04-actores-y-casos-de-uso.md`:521). Ya registrado como DOC-16 (`inconsistencias-documentales.md`:131-133), decidido en el contrato.
5. "Retomar" (HU esc. 14 a 16, hu-15:95-111): el contrato lo deja como lógica del cliente, sin campo en la respuesta (`API_CONTRACT_SPRINT_3.md`:4037-4040). No hay comportamiento del backend para probar más allá de lo que devuelve el detalle (escenarios 38 a 40).
