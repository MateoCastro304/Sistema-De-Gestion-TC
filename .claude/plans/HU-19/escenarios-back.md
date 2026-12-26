# Escenarios — HU-19 Consultar Órdenes de Trabajo

Escrito por: analista-spec · 2026-12-19
HU: `docs/dominio/historias-de-usuario/sprint4/hu-19-consultar-ordenes-de-trabajo.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

**Cómo leer el origen:**

- `HU esc. N`: requerimiento original (la HU, igual a la tarea Jira DTC-7 según el desarrollador).
- `RN-..`: regla de negocio del dominio.
- `Contrato` / `D-..`: regla **adicional de esta entrega**, que la HU no dice.
- `PENDIENTE`: las fuentes no coinciden o falta un dato. No está resuelto; ver "Dudas e inconsistencias".

**Sprint:** la HU (línea 3) y el contrato (línea 43) ubican DTC-7 en el Sprint 4. Esa asignación **no quedó
verificada en Jira**.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-19-consultar-ordenes-de-trabajo.md` 1-88 | escenarios 1 a 12. No tiene "Reglas del contrato" ni "Fuera de alcance" |
| HU relacionada | `hu-29-validar-plazo-de-entrega-de-trabajo.md` 1-73 | marca de demorada y visibilidad en la consulta |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-19 (151), CU-29 (158) | una fila de resumen; no tiene flujo principal ni alternativos detallados |
| Requerimientos | `03-requerimientos.md` RF10.2 (134) | actor JT |
| Reglas de negocio | `02-reglas-de-negocio.md` RN36-RN38 (413-433), RN42 (472-483) | estados, demora, confidencialidad |
| Máquina de estados | `06-maquinas-de-estado.md` §3 (130-202), §5 (238-246) | estados, marca ortogonal, proceso diario |
| Permisos | `07-matriz-rbac.md` 51, 74, §2 (78-109); `Matriz de permisos.md` 66 | roles y campos visibles |
| Contrato | §2 `WorkOrderStatus` (404-426); §3.17 (7161-7427); Permisos (7549-7622); Procesos programados (7782-7794); §5 (7798-7967); D-101, D-110, D-113 a D-116, D-123, D-125; P-15 | endpoints, campos, errores |
| Decisiones | `025-procesos-automaticos.md` (estado: Propuesta) | proceso diario y zona horaria |
| Seguimiento | `inconsistencias-documentales.md` DOC-41 (310-314), DOC-46 (340), DOC-49 (356-358) | diferencias ya registradas |

## Escenarios

`GET /work-orders` = lista; `GET /work-orders/{workOrderId}` = detalle. La HU no tiene transiciones: es de solo
lectura y en el Sprint 4 la OT no avanza de estado (contrato 420-423), así que no hay filas de transición ilegal.

### Requerimientos originales (HU)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1 | OT en todos los estados | lista sin filtros | se muestran las no facturadas ni canceladas, de la más reciente a la más antigua; de cada una: número, cotización de origen, descripción, cantidad, estado y fecha de entrega pactada | `200`; sin `INVOICED` ni `CANCELLED`; `code`, `quotation.code`, `description`, `quantity`, `status`, `agreedDeliveryDate` |
| 2 | HU esc. 2 | OT en distintos estados | filtro En construcción | solo las de ese estado | `200`; `status=IN_CONSTRUCTION` |
| 3 | HU esc. 3 | OT Facturadas y Canceladas | filtro Facturado o Cancelado | se muestran | `200`; `status=INVOICED` / `status=CANCELLED` |
| 4 | HU esc. 4 | OT "Eje de transmisión" | filtro "eje" | se muestra; parcial y sin distinguir mayúsculas | `200`; `search=eje` |
| 5 | HU esc. 5 | OT de distintos estados y descripciones | Pendiente de Construcción + "eje" | solo las que cumplen ambos | `200`; `status=PENDING_CONSTRUCTION&search=eje` |
| 6 | HU esc. 6 | ninguna OT cumple | consulta | se informa que no hay OT para esos filtros | `200`; `items: []`, `total: 0` (contrato 7828-7829). Texto de pantalla (contrato 7298): "No hay órdenes de trabajo para esos filtros." |
| 7 | HU esc. 7 | la lista | orden de la más antigua a la más reciente | se invierte | `200`; `order=asc` |
| 8 | HU esc. 8 | OT En construcción con entrega pactada superada | la visualiza | marca de demorada y días de atraso; conserva En construcción | `200`; `delayed: true`, `delayDays > 0`, `status: IN_CONSTRUCTION`. **PENDIENTE** alcance de estados (duda 2) y momento de la marca (duda 10) |
| 9 | HU esc. 9 | 1 Pte. Compra, 1 Pte. Construcción, 3 En construcción y 1 demorada. Los datos de prueba identifican cuál de las cinco OT abiertas es la demorada (ver "Datos fijos") | abre la consulta | por comprar material (1), por construir (1), en construcción (3), demorados (1) | `200`; `summary: {"pendingMaterialPurchase":1,"pendingConstruction":1,"inConstruction":3,"delayed":1}`. **PENDIENTE** `MATERIAL_ORDERED` (duda 7) |
| 10 | HU esc. 10 | una OT de la lista | "Ver" | se abre su detalle con las acciones que admite su estado | `200` detalle. **PENDIENTE** las acciones (duda 1) |
| 11 | HU esc. 11 | usuario con rol JT | consulta las OT o abre su detalle | no se muestran ni viajan precios, descuentos, costos hora ni precio pactado | `200` sin esos campos en lista y detalle. **PENDIENTE** alcance por rol (duda 3); el contrato: ningún importe para ningún rol (D-115) |
| 12 | HU esc. 12 | usuario JT o ERP / cualquier otro rol | accede a la consulta | JT y ERP acceden; los demás no | `200` / `403 FORBIDDEN`. **PENDIENTE** contra las matrices (duda 4) |

### Reglas de negocio

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 13 | RN38; `06` §3.3; HU-29 esc. 3 | OT marcadas en `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION` o `IN_CONSTRUCTION` | se consultan | se ven demoradas y conservan su estado | `200`; `delayed: true`, `status` sin cambio. Ver duda 2 |
| 14 | RN38; HU-29 esc. 2; contrato 7218 | OT cuya entrega pactada es hoy | se consulta | no está demorada | `200`; `delayed: false`, `delayedAt: null`, `delayDays: 0` |
| 15 | RN42; `07` §2 | JT | lista o detalle | no viaja información comercial reservada (nivel c) | `200` sin costo hora, mano de obra, costo total, precios cotizados ni pactados, descuentos, seña ni condición de pago. Ver duda 3 |

### Permisos

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 16 | HU esc. 12; contrato 7347 | usuario solo `EC` | lista o detalle | denegado, sin datos | `403 FORBIDDEN` |
| 17 | HU esc. 12; contrato 7347 | usuario solo `AT` | lista o detalle | denegado, sin datos | `403 FORBIDDEN` |
| 18 | HU esc. 12; contrato 7347 | usuario solo `ER` | lista o detalle | denegado, sin datos | `403 FORBIDDEN` |
| 19 | HU esc. 12; contrato 7347 | usuario solo `AS` | lista o detalle | denegado, sin datos | `403 FORBIDDEN` |
| 20 | Contrato 7543-7547 | usuario con `JT` o `ERP` además de otro rol | lista o detalle | permitido (alcanza con uno) | `200` |

### Reglas adicionales del contrato

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 21 | Contrato 7951 | sin token, token adulterado, sesión cerrada o usuario inactivo | lista o detalle | rechazado | `401 UNAUTHENTICATED` |
| 22 | Contrato 7949 | `accessToken` vencido con sesión abierta | lista o detalle | rechazado | `401 ACCESS_TOKEN_EXPIRED` |
| 23 | Contrato 7950 | sesión cerrada por inactividad o por 7 días | lista o detalle | rechazado | `401 SESSION_EXPIRED` |
| 24 | Contrato 7427, 8028 | OT inexistente | detalle | no encontrada | `404 WORK_ORDER_NOT_FOUND` |
| 25 | Contrato 7425, 7947 | `workOrderId` no entero | detalle | rechazado | `400 INVALID_PATH_PARAMETER` |
| 26 | Contrato 7274 | `page` menor que 1 | lista | rechazado | `400 VALIDATION_ERROR`, `details` en `page` |
| 27 | Contrato 7275 | `limit` fuera de 1-100 | lista | rechazado | `400 VALIDATION_ERROR`, `details` en `limit` |
| 28 | Contrato 7276, 7346 | `status` fuera del enumerado | lista | rechazado | `400 VALIDATION_ERROR`, `details` en `status` |
| 29 | Contrato 7277 | `delayed` distinto de `true`/`false` | lista | rechazado | `400 VALIDATION_ERROR`, `details` en `delayed` |
| 30 | Contrato 7278 | `search` de más de 120 caracteres | lista | rechazado | `400 VALIDATION_ERROR`, `details` en `search` |
| 31 | Contrato 7279, 7346 | `order` distinto de `asc`/`desc` | lista | rechazado | `400 VALIDATION_ERROR`, `details` en `order` |
| 32 | Contrato 7274-7275, 7815-7827 | sin `page` ni `limit` | lista | paginada con los valores por defecto; `total` cuenta todas las páginas | `200`; `page: 1`, `limit: 20`, `items`, `total`, `summary` |
| 33 | Contrato 7278 (agrega acentos a HU esc. 4) | OT "Eje de transmisión" | `search=transmision` | se muestra: la búsqueda no distingue acentos | `200` |
| 34 | Contrato 7277, 7281-7283 | demoradas en estados abiertos y no abiertos | `delayed=true` sin `status` | solo las demoradas en los cuatro estados abiertos | `200` |
| 35 | D-125; contrato 7277 | ídem | `delayed=false` sin `status` | las sin marca o con marca en estado no abierto (p. ej. `FINISHED` tardía), sin `INVOICED` ni `CANCELLED`; junto con `delayed=true` forman la lista sin `delayed` | `200` |
| 36 | Contrato 7339-7343 | filtros aplicados | lista | `summary` cuenta sobre todas las OT, sin los filtros | `200`; `summary` igual con y sin filtros |
| 37 | Contrato 7279 | dos OT con igual alta | `order=desc` / `asc` | desempata por número, en el mismo sentido | `200` |
| 38 | Contrato 7185-7200 | una OT | lista | cada elemento tiene la forma del recurso, con los datos de cotización, fábrica, encargado y pieza | `200`; claves abajo |
| 39 | Contrato 7202-7212, 7386-7417 | una OT | detalle | suma tipo de ítem, cantidad de componentes, plazo, plan, archivos, motivo de cancelación (`null` en el Sprint 4) e historial | `200`; claves abajo |
| 40 | D-115; contrato 7227-7245 | ítem con material, procesos, tercerizados, pintura, repuestos y componentes | detalle | `plannedSteps` en orden por nivel (material, propios, tercerizados, pintura, repuestos; luego cada componente con su ruta), sin importes ni estado de ejecución | `200` |
| 41 | D-123; contrato 7247-7259 | archivos en el ítem y en componentes de varios niveles | detalle | `documents` trae primero los del ítem y luego los de cada componente, con `componentPath`; uno vinculado en dos niveles aparece dos veces | `200` |
| 42 | D-101; contrato 7212, 7223-7225, 7720-7725 | OT marcada como demorada | detalle | `history` del cambio más antiguo al más reciente; la marca no tiene entrada | `200` |
| 43 | D-110, D-123; contrato 7259, 7615 | JT | ve o descarga un archivo del ítem de una OT o de sus componentes | permitido | `200` en `/files/{id}` y sus subrutas. La autorización de `/files` es un punto de análisis aparte (abajo) |
| 44 | D-116; contrato 7191-7192 | OT marcada, entrega pactada 2026-12-21, hoy 2026-12-23 | se consulta | días corridos desde la entrega pactada | `200`; `delayDays: 2`, `delayedAt` con la fecha de la marca |
| 45 | Contrato 7220-7224 | OT marcada que llegó a `FINISHED` | se consulta | `delayed` sigue en `true`, pero no se muestra como demorada ni cuenta en "Demorados" | `200`; `delayed: true`. **PENDIENTE** el valor de `delayDays` (duda 8) |
| 46 | Contrato 7214-7218, 7782-7786 | OT abierta con entrega superada, antes de que corra el control diario | se consulta | la marca la pone el control (DTC-15), no la consulta | `200`; `delayed: false`, `delayDays: 0`. Ver duda 10 |

### Punto de análisis del escenario 43: autorización por `/files`

Hay que verificar qué permisos existen hoy en `/files` para `JT` y `ERP`. **No se asume que sean los de `/work-orders`** (`JT` o `ERP`, contrato 7622). Lo que dice el contrato para la lectura (`GET /files/{fileId}`, `preview`, `printable`, `download`):

| Rol | Alcance en `/files` | Cita del contrato |
| --- | --- | --- |
| `JT` | Solo los archivos vinculados al ítem de una OT o a sus componentes, en todos los niveles; con otro archivo, `404 FILE_NOT_FOUND` | 170-171, 6479-6486, 6654, 6666, 6705, 6721, 7615, 8577-8579 (D-110, D-123) |
| `ERP` | Los archivos de solicitudes y cotizaciones, sin la limitación a los de una OT; los de una OT los ve "por su acceso general a los archivos". Además es el único que sube (6362, 6532, 6618) | 6479, 6654, 7587-7588, 7615 |
| `EC` | Lee `/files` aunque no accede a `/work-orders` | 6479, 6654, 7615 |
| `AT`, `ER`, `AS` | "Para cualquier otro usuario [...] el archivo no existe: `404 FILE_NOT_FOUND`" | 6485-6486 |

Por verificar (sin resolver):

- El permiso de `ERP` y de `JT` que ya exista en `/files`, cada uno por separado; el de `JT` es una suma de esta entrega (contrato 8124).
- Para un rol sin acceso, el contrato dice `404 FILE_NOT_FOUND` (6485-6486), pero también lista `403` en las subrutas (6657, 6690, 6710) y la regla general es `403 FORBIDDEN` cuando falta el rol (7545-7547). No queda dicho cuál corresponde a `AT`, `ER` y `AS`.
- El contrato no dice si el acceso de `JT` depende del estado de la OT (por ejemplo, `CANCELLED` o `INVOICED`).

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "<parámetro>", "message": "…" }]` (el texto por parámetro no está definido) | no definido para estos parámetros |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — | no definido para este endpoint |
| 401 | Unauthorized | UNAUTHENTICATED | — | "La autenticación es requerida." |
| 401 | Unauthorized | ACCESS_TOKEN_EXPIRED | — | "El token de acceso expiró." |
| 401 | Unauthorized | SESSION_EXPIRED | — | "Tu sesión expiró por inactividad" / "Tu sesión expiró. Volvé a ingresar." |
| 403 | Forbidden | FORBIDDEN | — | no definido para este endpoint |
| 404 | Not Found | WORK_ORDER_NOT_FOUND | — | no definido |

Sobre de error (§5.2): `statusCode`, `error`, `code`, `message`, `path`, `timestamp`, `details`.

## Forma del recurso de éxito

Lista, sobre (orden alfabético): `[items, limit, page, summary, total]`.
`summary`: `[delayed, inConstruction, pendingConstruction, pendingMaterialPurchase]`.

Elemento, claves ordenadas alfabéticamente:
`[agreedDeliveryDate, code, createdAt, delayDays, delayed, delayedAt, description, factory, id, manager, part, quantity, quotation, status]`

- `quotation`: `[code, id, itemId, itemPosition]`
- `factory`: `[code, id, legalName]`
- `manager`: `[factoryId, firstName, id, lastName]`
- `part`: `[drawingNumber, id, internalCode, name, revision, variant]`

El detalle suma: `[cancellationReason, componentCount, deliveryDays, documents, history, itemType, plannedSteps]`.

- `plannedSteps[]`: `[componentPath, description, hoursPerUnit, kind, name, position, quantity, supplier, unit]`
- `documents[]`: el recurso archivo más `componentPath`
- `history[]`: `[actor, at, from, reason, to, user]`

## Permisos

- Permitidos: `JT`, `ERP` (HU esc. 12; contrato; D-114). Las dos matrices del dominio dan CU-19 solo al `JT` (duda 4).
- Denegados (`403 FORBIDDEN`): `EC`, `AT`, `ER`, `AS`
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: hoy = 2026-12-23; `agreedDeliveryDate` = 2026-12-21 (lunes); marca puesta el 2026-12-22; `delayDays` = 2.
- Indicadores (HU esc. 9): 1 `PENDING_MATERIAL_PURCHASE`, 1 `PENDING_CONSTRUCTION`, 3 `IN_CONSTRUCTION`, 1 demorada. La HU no dice si la demorada es una de esas cinco; el contrato cuenta las demoradas dentro de los estados abiertos.
  - **Dato de prueba, no regla:** la demorada es una de las tres `IN_CONSTRUCTION` (la llamamos OT C): `delayed: true`, `agreedDeliveryDate` 2026-12-21, marca del 2026-12-22.
  - **Dato de prueba, no regla:** las otras cuatro (A `PENDING_MATERIAL_PURCHASE`, B `PENDING_CONSTRUCTION`, D y E `IN_CONSTRUCTION`) tienen `delayed: false` y `agreedDeliveryDate` 2026-12-28. Los conteos de la HU no cambian.
- Número de OT: `OT-` + al menos 4 dígitos (D-113), sujeto a P-15.

## Dudas e inconsistencias

1. **Escenario 10, acciones por estado (pendiente).** `hu-19:74` dice que el detalle se abre "con las acciones que admite su estado"; `API_CONTRACT_SPRINT_4.md:7372-7376` dice que las del Sprint 5 aparecen como "A futuro", sin endpoint. Además, la lista del contrato no incluye la cancelación (CU-24, `04:1101`) ni la contratación (CU-63).
2. **Escenario 8, estados que se marcan (pendiente).** `hu-19:59-62` habla de una OT En construcción; `API_CONTRACT_SPRINT_4.md:7214-7218` (y RN38 `02:431`, `hu-29:27`) contempla cuatro estados abiertos.
3. **Escenario 11, alcance de la ausencia de datos económicos (pendiente).** `hu-19:78-81` la restringe al rol JT; `API_CONTRACT_SPRINT_4.md:7178-7181` (D-115) no expone importes a ningún rol. Además, `07-matriz-rbac.md:104-108` deja ver al JT precio de material, costo de tercerizados, `costoXLitro` y precio de repuestos (DOC-49, `inconsistencias-documentales.md:356`).
4. **DOC-41, roles (pendiente en las matrices).** `07-matriz-rbac.md:51`, `Matriz de permisos.md:66`, `04:151` y `03:134` dan CU-19 solo al JT; `hu-19:85-88` y `API_CONTRACT_SPRINT_4.md:7168-7176` (D-114) lo dan a JT y ERP.
5. **P-15, formato del número de OT (pendiente).** `API_CONTRACT_SPRINT_4.md:8489` pide confirmar `OT-0031` con el cliente; `:7188` y D-113 (`:8455`) ya lo usan.
6. **DTC-15, control diario (dependencia pendiente).** La marca la pone HU-29 (`hu-29:8`; contrato `:45` y `:7782`), sin endpoint. `API_CONTRACT_SPRINT_4.md:7792-7794` deja la programación a un ADR (P-12); `025-procesos-automaticos.md:4` sigue en estado "Propuesta".
7. **`MATERIAL_ORDERED` fuera de los indicadores (pendiente).** `API_CONTRACT_SPRINT_4.md:7339-7343` define cuatro indicadores sin ese estado, aunque sí lo marca como demorada (`:7216`); `hu-19:68` tampoco lo nombra.
8. **`delayDays` en una OT finalizada o entregada con la marca (pendiente).** `API_CONTRACT_SPRINT_4.md:7192` cuenta los días hasta la fecha del día si está demorada (crecería sin fin); `:7221-7223` dice que `delayed` sigue en `true` pero el cliente ya no la muestra como demorada. No dice si `delayDays` se congela.
9. **Sprint de DTC-7.** `hu-19:3` y `API_CONTRACT_SPRINT_4.md:43` dicen Sprint 4; no quedó verificado en Jira.
10. **Momento en que una OT se ve demorada.** `hu-19:59-61` la muestra demorada al visualizarla con la fecha superada; `API_CONTRACT_SPRINT_4.md:7214-7215` la marca recién cuando corre el control diario.
11. **Fecha del ejemplo del contrato.** `API_CONTRACT_SPRINT_4.md:7337` dice "martes 23/12/2026"; el 23/12/2026 es miércoles (`hu-29:15` ubica el 21/12/2026 en lunes).
12. **Mensajes de validación.** `API_CONTRACT_SPRINT_4.md:7346-7348` no define el `message` de `details` para los parámetros de la consulta.
