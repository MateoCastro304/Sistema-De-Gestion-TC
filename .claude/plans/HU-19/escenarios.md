# Escenarios — HU-19 Consultar Órdenes de Trabajo (CU-19)

Escrito por: analista-spec · 2026-12-21
HU: `docs/dominio/historias-de-usuario/sprint4/hu-19-consultar-ordenes-de-trabajo.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-19-….md` L11-88 | escenarios 1…12 (no tiene secciones "Reglas del contrato" ni "Fuera de alcance") |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-19 L151 (catálogo; sin descripción detallada, §5 L505), diagrama L330/L348 | objetivo, actor principal JT, filtros, columnas |
| Reglas de negocio | `02-reglas-de-negocio.md` RN37 L418-426, RN38 L428-433, RN42 L472-483 | estados, marca de demora, niveles de información |
| Máquina de estados | `06-maquinas-de-estado.md` §3 L126-202 (marca ortogonal L186-190) | estados y marca de demora; CU-19 es solo lectura: sin transiciones propias |
| Permisos | `07-matriz-rbac.md` L51, L94, L98-109; `Matriz de permisos.md` L66 | CU-19 solo JT; campos prohibidos |
| Contrato | `API_CONTRACT_SPRINT_4.md` §3.17 L7161-7427, `WorkOrderStatus` L404-426, permisos L7575/L7586/L7622, errores L7870-7940 y L8028, D-114 L8456, D-125 L8467 | endpoints, parámetros, campos, errores |
| Inconsistencias | `docs/seguimiento/inconsistencias-documentales.md` L312, L354 (DOC-49) | roles y datos económicos ya registrados |

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; contrato L7276 | OT en los ocho estados | `GET /work-orders` sin parámetros | Devuelve solo las que no son `INVOICED` ni `CANCELLED`, de la más reciente a la más antigua | `200`, `items` sin esos estados, `page` 1, `limit` 20 |
| 2 | HU esc. 1; contrato L7185-7200 | Una OT en la lista | Se consulta la lista | Cada elemento trae `code` (N.º de OT), `quotation.code` (`COT-123-1`), `description`, `quantity`, `status` y `agreedDeliveryDate` | `200`, claves del recurso |
| 3 | HU esc. 2; contrato L7276 | OT en distintos estados | `?status=IN_CONSTRUCTION` | Solo las OT `IN_CONSTRUCTION` | `200` |
| 4 | HU esc. 3; contrato L7276 | OT `INVOICED` | `?status=INVOICED` | Las trae | `200` |
| 5 | HU esc. 3; contrato L7276 | OT `CANCELLED` | `?status=CANCELLED` | Las trae | `200` |
| 6 | Contrato L7276; L404-418 | OT de cada estado | `?status=` con cada uno de los ocho `WorkOrderStatus` | Cada valor se acepta y filtra por ese estado | `200` por valor |
| 7 | HU esc. 4; contrato L7278 | OT "Eje de transmisión" | `?search=eje` | La devuelve (parcial, sin distinguir mayúsculas) | `200` |
| 8 | Contrato L7278 | OT "Eje de transmisión" | `?search=EJE` y `?search=transmision` (sin acento) | La devuelve: sin distinguir mayúsculas ni acentos | `200` |
| 9 | HU esc. 5; contrato L7281 | OT de distintos estados y descripciones | `?status=PENDING_CONSTRUCTION&search=eje` | Solo las que cumplen ambos filtros | `200` |
| 10 | HU esc. 6; contrato L7297-7299 | Ninguna OT cumple los filtros | Se consulta | Lista vacía; la pantalla muestra "No hay órdenes de trabajo para esos filtros." con "Limpiar filtros" | `200`, `items: []`, `total: 0` |
| 11 | HU esc. 7; contrato L7279 | Lista de OT | `?order=asc` | Orden invertido: de la más antigua a la más reciente | `200` |
| 12 | Contrato L7279 | Dos OT con la misma alta | Sin `order` o `?order=desc` | Orden `desc` por alta de la orden y, a igual alta, por número | `200` |
| 13 | HU esc. 8; RN38; contrato L7192, L7214-7219 | OT `IN_CONSTRUCTION` con `agreedDeliveryDate` anterior a hoy y marcada | Se consulta lista o detalle | `delayed` true, `delayDays` > 0 (días corridos desde `agreedDeliveryDate` hasta hoy); `status` sigue `IN_CONSTRUCTION`; la pantalla muestra "Demorada · N días de atraso" | `200` |
| 14 | RN38; contrato L7217-7218 | OT abierta con `agreedDeliveryDate` igual a hoy | Se consulta | No está demorada: `delayed` false, `delayDays` 0 | `200` |
| 15 | Contrato L7219-7223, L7296-7297 | OT `FINISHED` con `delayed` true | Se consulta | `delayed` true, pero el cliente no la muestra como demorada (solo se rotula en los cuatro estados abiertos) | `200` |
| 16 | HU esc. 9; contrato L7339-7344 | 1 `PENDING_MATERIAL_PURCHASE`, 1 `PENDING_CONSTRUCTION`, 3 `IN_CONSTRUCTION`, 1 demorada abierta | Se consulta | `summary` con `pendingMaterialPurchase` 1, `pendingConstruction` 1, `inConstruction` 3, `delayed` 1 | `200` |
| 17 | Contrato L7342-7343 | OT en varios estados | Se consulta con `status` o `search` | `summary` se calcula sobre todas las OT, sin aplicar los filtros | `200` |
| 18 | Contrato L7277; D-125 | OT demoradas abiertas y no demoradas | `?delayed=true` | Solo las demoradas en uno de los cuatro estados abiertos | `200` |
| 19 | Contrato L7277; D-125 | OT sin marca y una `FINISHED` marcada | `?delayed=false` | Las que no cuentan como demoradas (sin marca, o marcada en estado no abierto) | `200` |
| 20 | Contrato L7281-7283; D-125 | OT `INVOICED` y `CANCELLED` | `?delayed=true` o `false` sin `status` | Siguen excluidas; ambos filtros reparten la lista sin `delayed` | `200` |
| 21 | Contrato L7274-7275 | Más OT que `limit` | `?page=2&limit=1` | Pagina y devuelve `total` | `200` |
| 22 | HU esc. 10; contrato L7352-7418 | OT existente | `GET /work-orders/{id}` | Detalle con los campos de la lista más `itemType`, `componentCount`, `deliveryDays`, `plannedSteps`, `documents`, `cancellationReason`, `history` | `200` |
| 23 | HU esc. 10; contrato L7372-7376 | OT en un estado | Se abre el detalle | Muestra las acciones que admite el estado; las del Sprint 5 aparecen "A futuro", sin endpoint | `200` (UI) |
| 24 | HU esc. 11; RN42; contrato L7178-7181 | JT consulta la lista | `GET /work-orders` | Ni la pantalla ni la respuesta traen precios, descuentos, costo hora ni precio pactado | `200`, sin claves económicas |
| 25 | HU esc. 11; contrato L7421 | JT abre el detalle | `GET /work-orders/{id}` | Ídem; `plannedSteps` sin importes | `200`, sin claves económicas |
| 26 | HU esc. 12; D-114 | Usuario `JT` | `GET /work-orders` y `GET /work-orders/{id}` | Acceso permitido | `200` |
| 27 | HU esc. 12; D-114 | Usuario `ERP` | Ídem | Acceso permitido, misma respuesta que el JT | `200` |
| 28 | HU esc. 12; contrato L7347-7348 | Usuario `EC`, `AT`, `ER` o `AS` | `GET /work-orders` | Acceso denegado | `403 FORBIDDEN` |
| 29 | HU esc. 12; contrato L7425 | Usuario `EC`, `AT`, `ER` o `AS` | `GET /work-orders/{id}` | Acceso denegado, sin datos de la OT | `403 FORBIDDEN` |
| 30 | Contrato L7543-7547 | Usuario con roles `JT` y `EC` | Consulta | Tiene la suma de permisos: acceso permitido | `200` |
| 31 | Contrato L7347, L7425 | Sin token o token inválido | `GET /work-orders` y detalle | Rechazo | `401 UNAUTHENTICATED` |
| 32 | Contrato L7510 | `accessToken` vencido, sesión abierta | Consulta | El cliente renueva con refresh y repite | `401 ACCESS_TOKEN_EXPIRED` |
| 33 | Contrato L8028 | `workOrderId` entero inexistente | `GET /work-orders/{id}` | No existe | `404 WORK_ORDER_NOT_FOUND` |
| 34 | Contrato L7425, L7947 | `workOrderId` no entero | `GET /work-orders/abc` | Rechazo | `400 INVALID_PATH_PARAMETER` |
| 35 | Contrato L7274, L7946 | — | `?page=0` | Rechazo | `400 VALIDATION_ERROR`, `details` en `page` |
| 36 | Contrato L7275, L7946 | — | `?limit=0` y `?limit=101` | Rechazo | `400 VALIDATION_ERROR`, `details` en `limit` |
| 37 | Contrato L7276, L7346 | — | `?status=INVALIDO` | Rechazo | `400 VALIDATION_ERROR`, `details` en `status` |
| 38 | Contrato L7279, L7346 | — | `?order=up` | Rechazo | `400 VALIDATION_ERROR`, `details` en `order` |
| 39 | Contrato L7278 | — | `?search=` de 121 caracteres | Rechazo | `400 VALIDATION_ERROR`, `details` en `search` |
| 40 | Contrato L7277 | — | `?delayed=si` | Rechazo | `400 VALIDATION_ERROR`, `details` en `delayed` |
| 41 | CU-19; contrato L7168-7171 | Cualquier rol permitido | `POST`, `PATCH` o `DELETE` sobre `/work-orders` | Solo lectura: sin endpoints de escritura | `404 RESOURCE_NOT_FOUND` (ruta inexistente; el contrato no lista otra respuesta) |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "<param>", "message": "…" }]` (el contrato no da los textos por parámetro) | |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — (se omite) | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 401 | Unauthorized | ACCESS_TOKEN_EXPIRED | — | "El token de acceso expiró." |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | WORK_ORDER_NOT_FOUND | — | |
| 404 | Not Found | RESOURCE_NOT_FOUND | — | |

## Forma del recurso de éxito

Lista (`GET /work-orders`): claves de primer nivel ordenadas alfabéticamente: `[items, limit, page, summary, total]`.
`summary`: `[delayed, inConstruction, pendingConstruction, pendingMaterialPurchase]`.
Elemento de `items`: `[agreedDeliveryDate, code, createdAt, delayDays, delayed, delayedAt, description, factory, id, manager, part, quantity, quotation, status]`.
Detalle: las del elemento más `[cancellationReason, componentCount, deliveryDays, documents, history, itemType, plannedSteps]`.
Sin ninguna clave de precio, descuento, costo, costo hora ni precio pactado, para ningún rol.

## Permisos

- Permitidos: `JT`, `ERP` (D-114, HU esc. 12).
- Denegados (`403 FORBIDDEN`): `EC`, `AT`, `ER`, `AS` (sin ninguno de los dos roles).
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: ejemplo del contrato (L7337): martes 23/12/2026; OT con `agreedDeliveryDate` 2026-12-21, marcada el 22/12 (`delayedAt` 2026-12-22T03:05:00.000Z) y `delayDays` 2. Una OT con entrega 2026-12-23 ese día no está demorada.
- Otros: defaults `page` 1, `limit` 20, `order` desc. Código de OT `OT-` + al menos 4 dígitos (`OT-0052`). Estados abiertos: `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION`. Fuera de la lista por defecto: `INVOICED`, `CANCELLED`. En el Sprint 4 una OT solo nace en `PENDING_MATERIAL_PURCHASE` o `PENDING_CONSTRUCTION`; los otros estados existen en el filtro pero no hay forma de llegar a ellos por API.

## Dudas e inconsistencias

1. Roles de CU-19: JT y ERP o solo JT — `hu-19-….md:85` y `API_CONTRACT_SPRINT_4.md:7173` (D-114) dicen JT y ERP; `04-actores-y-casos-de-uso.md:151`, `07-matriz-rbac.md:51` y `Matriz de permisos.md:66` dan CU-19 solo al JT. Ya registrada: `inconsistencias-documentales.md:312` (propone sumar al ERP en las matrices).
2. Datos económicos del JT — `07-matriz-rbac.md:104-108` deja ver al JT precio de material y costos de tercerizados/pintura/repuestos (nivel b de RN42); `hu-19-….md:80` y `API_CONTRACT_SPRINT_4.md:7178-7181` (D-115) dicen que la OT no trae ningún importe, para ningún rol. Ya registrada: `inconsistencias-documentales.md:354` (DOC-49), decidida en el contrato.
3. Búsqueda por descripción — `hu-19-….md:37` dice "parcial y no distingue mayúsculas"; `API_CONTRACT_SPRINT_4.md:7278` agrega "ni acentos". No registrada.
4. Acciones del detalle — `hu-19-….md:74` dice que el detalle abre "con las acciones que admite su estado"; `API_CONTRACT_SPRINT_4.md:7372-7376` dice que las acciones del Sprint 5 aparecen "A futuro", sin endpoint. No queda claro qué acciones debe ofrecer el cliente en este sprint. No registrada.
5. Textos del `400` por parámetro — `API_CONTRACT_SPRINT_4.md:7346` solo da "por ejemplo, un `status` u `order` inválido"; no hay `message` de `details` para `page`, `limit`, `status`, `order`, `search` ni `delayed` (L7946 y L7900 solo fijan la forma). Falta el dato para escenarios 35-40.
6. Filtro "Demorados" y criterio de "demorada" — `hu-19-….md:59-62` solo habla de OT `En construcción` demorada; `API_CONTRACT_SPRINT_4.md:7216-7217` y `06-maquinas-de-estado.md:190` la marcan en cuatro estados abiertos y el filtro `delayed` (L7277, D-125) no figura en la HU. Se sigue el contrato; la HU no lo pide.
7. Días de atraso — `hu-19-….md:61` no define la unidad; `API_CONTRACT_SPRINT_4.md:7192` dice días corridos (no hábiles), mientras la entrega pactada se calcula en días hábiles (L7195, RN38 `02-reglas-de-negocio.md:430`). No es contradicción, pero la HU no lo fija.
8. Columnas de la lista — `04-actores-y-casos-de-uso.md:151` enumera descripción, cotización de origen, estado, fecha de entrega y cantidad de piezas (sin N.º de OT); `hu-19-….md:18` suma número de OT. Se sigue la HU.
9. Respuesta ante `POST`/`PATCH`/`DELETE` sobre `/work-orders` (escenario 41) — el contrato no lo define; se asumió `404 RESOURCE_NOT_FOUND` (L7958, "Ruta inexistente"). Confirmar o descartar el escenario.
10. HU sin "Reglas del contrato" ni "Fuera de alcance" (`hu-19-….md`, L1-88) y el CU-19 sin descripción detallada (`04-actores-y-casos-de-uso.md:505`): no hay precondiciones ni alternativas de CU para cotejar.
