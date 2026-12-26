# Escenarios — HU-16 Consultar Historial de Cotizaciones de una Pieza

Escrito por: analista-spec · 2026-12-23
HU: `docs/dominio/historias-de-usuario/sprint4/hu-16-consultar-historial-de-cotizaciones-de-una-pieza.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-16-….md` líneas 13-107 | escenarios 1 a 15 |
| Caso de uso | `04-actores-y-casos-de-uso.md` línea 135 (catálogo CU-16), línea 201 (`extend`), CU-14.1 A5 (línea 683) | alcance del CU-16 y punto de extensión. El CU-16 no tiene descripción propia (sin flujo principal ni alternativos en §5) |
| Reglas de negocio | `02-reglas-de-negocio.md` RN06 (111-119), RN07 (121-127), RN08 (129-141), RN31 (356-369), RN32 (372-379), RN33 (381-388), RN40 (440-456); RN47 según el contrato (5061-5064) | identidad de la pieza, contenido del historial, estados, adjudicación, desvío |
| Máquina de estados | `06-maquinas-de-estado.md` §1 (15-51) | estados de la cotización. La consulta no cambia estados: no hay transiciones ilegales propias |
| Permisos | `07-matriz-rbac.md` líneas 12 y 43, `Matriz de permisos.md` línea 56, contrato línea 7581 | solo `EC` |
| Contrato | §3.13 (5032-5093, 5209-5342), §4 Sesión y Autorización (7467-7581), Formato e historial (7648-7698), §5 (7808-7962, 7991, 8031-8032), §8 (D-104, D-105, D-118; P-11) | endpoint, parámetros, forma, errores |
| Inconsistencias | `inconsistencias-documentales.md` DOC-44 (340-342), DOC-47 (354-358) | ya registradas |
| Decisiones del desarrollador | 2026-12-23, recibidas en la tarea (citadas como "Decisión 1" a "Decisión 6"; todavía no figuran en la documentación) | filas repetidas, fila de componente, orden, `quotationStatus` vencida, `notes`, `drawing` vacío al normalizar |

Endpoint: `GET /factories/{factoryId}/parts/history?drawing=`

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; contrato 5224-5227 | Cotización COT-123-1 en carga, plano P-450 ingresado | El EC consulta el historial con la fábrica de la solicitud | Trae el historial de ese plano en esa fábrica | `200` `{ items }` |
| 2 | HU esc. 2; contrato 5302-5303 | Piezas P-450 rev. A, rev. B y rev. B variante "con chaveta", las tres de la misma fábrica | Se consulta `drawing=P-450` | Un grupo por pieza con plano, revisión, variante y nombre; dentro de cada grupo, cotizaciones de la más reciente a la más antigua por `quotedAt` | `200`, 3 elementos en `items` |
| 3 | HU esc. 3; contrato 5306-5309; Decisión 5 | P-450 rev. A cotizada en COT-98-2 | Se consulta | De cada cotización: plano, revisión y variante (en `part`), `quotedAt`, `quotationCode`, `awarded`, `exchangeRate`, `costDeviation`, `notes` (las observaciones de la cotización); además `currency`, `quantity`, `unitPrice` | `200` |
| 4 | HU esc. 4 | Ítem de P-450 rev. A adjudicado en COT-98-2 y no adjudicado en COT-120-1 (vencida) | Se consulta | COT-98-2 con `awarded: true`; COT-120-1 con `awarded: false` | `200` |
| 5 | HU esc. 5; contrato 5312-5315 (D-118) | Trabajo de COT-98-2 finalizado con desvío; el de COT-120-1 nunca realizado | Se consulta | Rige D-118: hasta que exista la finalización del trabajo (CU-30), `costDeviation` es `null` en las dos ("Sin desvío") | `200`, `costDeviation: null` |
| 6 | HU esc. 6; contrato 5229-5232 | La pieza está en un ítem de una cotización `DRAFT` y en otro de una `QUOTED`; hay además vencidas y no adjudicadas | Se consulta | No aparece la `DRAFT`; sí la emitida, las vencidas y las no adjudicadas | `200` |
| 7 | HU esc. 7; contrato 4430-4463, 5333-5335 | Una cotización del historial | El EC abre su detalle | Se abre en solo lectura con ítems, costos y condiciones comerciales (`GET /quotations/{quotationId}` como `EC`, con `quotationId` del historial). Volver sin perder la consulta es del cliente | `200` cotización |
| 8 | HU esc. 8; contrato 5316-5318 (D-104) | El ítem de COT-98-2 generó una OT y el de COT-120-1 ninguna | Se consulta | COT-98-2 trae `workOrderId` con la OT; COT-120-1 trae `workOrderId: null`. La hoja de ruta queda "a futuro" (D-104) | `200` |
| 9 | HU esc. 9; contrato 5222 | Existe la pieza P-450 en la fábrica | Se busca `p450`, `P 450` o `P-450 ` (y en minúsculas) | Mismo historial en todos los casos | `200` |
| 10 | HU esc. 10; contrato 5085-5087 | P-450 existe también en otra fábrica, con sus cotizaciones | Se consulta con la fábrica de la solicitud | No trae piezas ni cotizaciones de la otra fábrica | `200` |
| 11 | HU esc. 11; contrato 5224-5226 | Pieza sin plano con código interno OXY-0001, con cotizaciones emitidas | Se consulta `drawing=OXY-0001` | Trae sus cotizaciones igual que para un plano; `part.drawingNumber: null`, `part.internalCode: "OXY-0001"` | `200` |
| 12 | HU esc. 12; contrato 5322-5324 | Un plano sin cotizaciones emitidas | Se consulta | `items` vacío (sin piezas) o grupos con `quotations` vacía. El aviso y la vuelta a la carga del ítem son del cliente | `200` |
| 13 | HU esc. 13; contrato 5336, 5348-5356 (D-105) | El historial de una pieza | El EC elige "Usar como base" | Sin endpoint propio: el cliente usa `quotationId` e `itemId` del historial y pide `GET /quotations/{quotationId}` (la precarga es de DTC-5) | Sin petición nueva al historial |
| 14 | HU esc. 14; contrato 5337-5338 | El EC consultó el historial | Vuelve sin elegir base | Regresa al paso de la carga con lo ingresado. Es del cliente; la consulta no registra ni modifica nada | — |
| 15 | HU esc. 15; contrato 5216, 5340-5342 | Usuario sin rol `EC` (p. ej. `JT`) | Consulta el historial | No se le permite y no recibe datos | `403 FORBIDDEN` |
| 16 | RN08; HU esc. 2 | Un plano con varias revisiones y variantes, con cotizaciones en más de una | Se consulta el plano (sin parámetro de revisión) | Reúne todas las revisiones y variantes, agrupadas por pieza, cada cotización en el grupo de su pieza | `200` |
| 17 | RN07 | Misma revisión, dos piezas que difieren en la variante; y otra revisión del mismo plano | Se consulta | Son piezas distintas: un grupo por cada una, sin mezclar cotizaciones | `200` |
| 18 | RN06; contrato 5061-5064 | Dos piezas sin plano de la fábrica (OXY-0001 y OXY-0002) con cotizaciones | Se consulta `drawing=OXY-0001` | Solo el grupo de OXY-0001 | `200` |
| 19 | RN31; contrato 5229-5231 | Una cotización vencida y su recotización emitida de la misma solicitud, ambas con la pieza | Se consulta | Aparecen las dos; la vencida no cambia | `200` |
| 20 | RN33; contrato 5310-5311 | Cotización `PARTIALLY_AWARDED` con un ítem adjudicado y otro no, de dos piezas del mismo plano | Se consulta | `awarded` es por ítem: `true` en el adjudicado (con `workOrderId`), `false` en el otro (`workOrderId: null`) | `200` |
| 21 | RN47; contrato 5063-5064 | Un borrador con el único ítem de una pieza se elimina | Se consulta su plano | La pieza se eliminó con su último ítem: no hay grupo | `200`, sin ese grupo |
| 22 | Estados: `DRAFT` (RN32; contrato 5231-5232, 5304-5305) | La pieza solo figura en borradores | Se consulta | El grupo de la pieza viene con `quotations: []` | `200` |
| 23 | Estados: `QUOTED` | Cotización emitida vigente con la pieza | Se consulta | Aparece con `quotationStatus: "QUOTED"`, `awarded: false`, `workOrderId: null` | `200` |
| 24 | Estados: `EXPIRED` | Cotización vencida con la pieza | Se consulta | Aparece con `quotationStatus: "EXPIRED"`, `awarded: false` | `200` |
| 25 | Estados: `AWARDED` | Cotización adjudicada con la pieza | Se consulta | Aparece con `quotationStatus: "AWARDED"`, `awarded: true`, `workOrderId` de la OT | `200` |
| 26 | Estados: `PARTIALLY_AWARDED` | Cotización adjudicada parcialmente con la pieza | Se consulta | Aparece con `quotationStatus: "PARTIALLY_AWARDED"` | `200` |
| 27 | Permisos: `EC` | Usuario con `EC` (solo o junto con otros roles) | Consulta | Permitido | `200` |
| 28 | Permisos: `ERP` (07-matriz 43) | Usuario solo `ERP` | Consulta | Denegado | `403 FORBIDDEN` |
| 29 | Permisos: `AT` (07-matriz 43; el `AT` no hereda del `EC`) | Usuario solo `AT` | Consulta | Denegado | `403 FORBIDDEN` |
| 30 | Permisos: `ER` | Usuario solo `ER` | Consulta | Denegado | `403 FORBIDDEN` |
| 31 | Permisos: `AS` | Usuario solo `AS` | Consulta | Denegado | `403 FORBIDDEN` |
| 32 | Contrato 7454-7460, 7961 | Sin token, token adulterado, sesión cerrada o usuario inactivo | Consulta | Sin datos | `401 UNAUTHENTICATED` |
| 33 | Contrato 5222, 5340 | Sin `drawing` | Consulta | Rechazo | `400 VALIDATION_ERROR`, `details` en `drawing` |
| 34 | Contrato 5222, 5340 | `drawing` de 61 caracteres | Consulta | Rechazo | `400 VALIDATION_ERROR`, `details` en `drawing` |
| 35 | Contrato 5222 | `drawing` de 60 caracteres | Consulta | Se acepta | `200` |
| 36 | Contrato 7661-7662 | Un parámetro de consulta no declarado (p. ej. `revision`) | Consulta | Rechazo | `400 VALIDATION_ERROR` |
| 37 | Contrato 5340-5341, 7957 | `factoryId` que no es un entero | Consulta | Rechazo | `400 INVALID_PATH_PARAMETER` |
| 38 | Contrato 5342, 8031-8032 | `factoryId` entero de una fábrica inexistente | Consulta | Rechazo | `404 FACTORY_NOT_FOUND` |
| 39 | Contrato 5222 | Existe P-450 | Se busca `P-45` o `P-4500` | La comparación es completa, no parcial: no trae P-450 | `200` `items: []` |
| 40 | Contrato 5079-5080 | Un plano con letras acentuadas en la pieza o en la búsqueda | Se busca sin acentos (o con) | Los acentos no distinguen | `200` |
| 41 | Contrato 5302-5303; Decisión 3 | Varias piezas del plano, algunas sin revisión o sin variante | Se consulta | `items` ordenado por revisión y variante, con las vacías primero | `200` |
| 42 | Contrato 5229-5231, 5319-5321; Decisión 2 | La pieza es componente (de cualquier nivel) de un conjunto de una cotización emitida | Se consulta | Aparece con `isComponent: true`, `quantity` = cantidad efectiva, `unitPrice: null`, e `itemPosition` del ítem de primer nivel que lo contiene | `200` |
| 43 | Contrato 5310; Decisión 2 | La pieza es componente de un conjunto adjudicado | Se consulta | `awarded: true` y `workOrderId` de la OT del ítem de primer nivel que lo contiene | `200` |
| 44 | Contrato 5251-5266, 5319 | La pieza es un ítem de primer nivel | Se consulta | `isComponent: false`, `itemId` e `itemPosition` del ítem, `quantity` del ítem y `unitPrice` con descuentos (contrato 5417) | `200` |
| 45 | Contrato 5305, 7859 | Cualquier consulta con resultados | Se consulta | Colección no paginada: `items` sin `total`, `page` ni `limit` | `200` |
| 46 | Decisión 1 | La pieza aparece dos veces en una misma cotización emitida (dos ítems, dos componentes, o un ítem y un componente) | Se consulta | Una fila por aparición en el grupo de la pieza, cada una con sus datos (`itemId`, `isComponent`, `quantity`, `unitPrice`) | `200`, dos elementos en `quotations` |
| 47 | Decisión 3 | Cotizaciones con igual `quotedAt`, de solicitudes distintas y dos de una misma solicitud | Se consulta | Primero la de la solicitud de número más alto y, dentro de una solicitud, la cotización de número de orden más alto | `200` |
| 48 | Decisión 3 | La pieza está en dos ítems de primer nivel (o en componentes de dos ítems) de una misma cotización | Se consulta | Las filas de esa cotización van por la posición del ítem de primer nivel | `200` |
| 49 | Estados: `QUOTED` vencida sin control diario; Decisión 4 | Cotización en `QUOTED` con `expiresAt` anterior a la fecha del día, antes de que corra el control diario | Se consulta | Aparece con el estado guardado: `quotationStatus: "QUOTED"` | `200` |
| 50 | Decisión 5 | Cotización adjudicada cuyas observaciones difieren de las de su orden de compra (o no tiene observaciones y la orden sí) | Se consulta | `notes` trae las observaciones de la cotización (`null` si no tiene), nunca las de la orden de compra | `200` |
| 51 | Decisión 6 | `drawing` con solo espacios o guiones (p. ej. `- -`), que queda vacío al normalizar; fábrica existente | Consulta | Se rechaza como validación de entrada | `400 VALIDATION_ERROR`, `details` en `drawing`: "Ingresá el número de plano o el código interno." |
| 52 | Decisión 6 | `drawing` con solo espacios o guiones y `factoryId` de una fábrica inexistente | Consulta | La validación de entrada responde antes que la fábrica inexistente | `400 VALIDATION_ERROR`, `details` en `drawing`: "Ingresá el número de plano o el código interno." |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 (falta o pasa de 60) | Bad Request | VALIDATION_ERROR | `[{ "field": "drawing", "message": "…" }]` (el contrato no fija el texto) | — |
| 400 (solo espacios o guiones) | Bad Request | VALIDATION_ERROR | `[{ "field": "drawing", "message": "Ingresá el número de plano o el código interno." }]` (Decisión 6, no está en el contrato) | — |
| 400 | Bad Request | INVALID_PATH_PARAMETER | El contrato no fija `details` para `factoryId` (el ejemplo de la línea 1345 es de empleados) | — |
| 401 | Unauthorized | UNAUTHENTICATED | — | — |
| 401 | Unauthorized | ACCESS_TOKEN_EXPIRED | — | "El token de acceso expiró." |
| 401 | Unauthorized | SESSION_EXPIRED | — | — |
| 403 | Forbidden | FORBIDDEN | — | — |
| 404 | Not Found | FACTORY_NOT_FOUND | — | — |

## Forma del recurso de éxito

Sobre: `{ "items": [ { "part": {…}, "quotations": [ {…} ] } ] }`

Claves, ordenadas alfabéticamente:

- Grupo: `["part", "quotations"]`
- `part`: `["drawingNumber", "id", "internalCode", "name", "revision", "variant"]`
- Cada cotización: `["awarded", "costDeviation", "currency", "exchangeRate", "isComponent", "itemId", "itemPosition", "notes", "quantity", "quotationCode", "quotationId", "quotationStatus", "quotedAt", "unitPrice", "workOrderId"]`

Tipos según el contrato: `quotedAt` `AAAA-MM-DD`; montos y `exchangeRate` números con hasta dos decimales; identificadores enteros.

## Permisos

- Permitidos: `EC`
- Denegados (`403 FORBIDDEN`): `ERP`, `AT`, `JT`, `ER`, `AS`
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: el resultado no depende de la fecha del día. En el escenario 49, `expiresAt` anterior a la fecha del día y estado guardado `QUOTED`: se informa `QUOTED`.
- Ejemplo del contrato (5238-5299): P-450 rev. A con COT-120-1 (`EXPIRED`, `2026-11-12`, ARS, 1380, `unitPrice` 54565.5, `awarded` false, `workOrderId` null) y COT-98-2 (`AWARDED`, `2026-09-30`, USD, 1350, `unitPrice` 41.2, `awarded` true, `workOrderId` 33); P-450 rev. B "con chaveta" con `quotations: []`.
- `costDeviation`: siempre `null` en el Sprint 4.

## Dudas e inconsistencias

Resueltas:

- Desvío de costo (HU esc. 5): rige D-118, `null`. Registrada como DOC-44.
- Hoja de ruta (HU esc. 8): rige D-104, solo `workOrderId`. Registrada como DOC-47.
- Acentos en la comparación: rige el contrato (5079-5080).
- Pieza repetida, fila de componente, orden, `QUOTED` vencida, `notes` y `drawing` vacío al normalizar: Decisiones 1 a 6 del desarrollador (2026-12-23).

Abiertas (menores):

1. Orden entre dos filas de la misma cotización con el mismo ítem de primer nivel (p. ej. dos componentes del mismo conjunto): la Decisión 3 ordena por la posición del ítem de primer nivel y la Decisión 1 pide una fila por aparición; no hay desempate.
2. Cómo se comparan entre sí las revisiones o variantes no vacías para ordenar (p. ej. `2` y `10`, mayúsculas): `API_CONTRACT_SPRINT_4.md:5302-5303` solo dice "ordenado por revisión y variante"; la Decisión 3 agrega las vacías primero.
3. `drawing` ausente o de más de 60 caracteres con una fábrica inexistente: la Decisión 6 fija el `400` antes del `404` para el de solo espacios o guiones y no nombra estos dos casos; `API_CONTRACT_SPRINT_4.md:5340-5342` no da el orden.
4. El CU-16 no tiene descripción propia (`04-actores-y-casos-de-uso.md:135` y `:683`): no hay flujo que cotejar.
