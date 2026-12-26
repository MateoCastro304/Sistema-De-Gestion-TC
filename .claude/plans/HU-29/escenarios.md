# Escenarios — HU-29 Validar Plazo de Entrega de Trabajo

Escrito por: analista-spec · 2026-12-26
HU: `docs/dominio/historias-de-usuario/sprint4/hu-29-validar-plazo-de-entrega-de-trabajo.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-29-….md` :1-73 | escenarios 1 a 10 (no tiene "Reglas del contrato" ni "Fuera de alcance") |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-29 :158 | solo la fila del catálogo (actor Temporizador). No se encontró flujo principal ni alternativos |
| Reglas de negocio | `02-reglas-de-negocio.md` RN38 :428-433; RN37 :418-426; RN49 :390-393 | condición de demora, estados, historial |
| Máquina de estados | `06-maquinas-de-estado.md` :149, :190, :243, :246 | marca ortogonal, proceso diario, reloj inyectable |
| Permisos | `Matriz de permisos.md` :11, :74; `07-matriz-rbac.md` :100 | DTC-15 lo ejecuta el Sistema, sin usuario ni endpoint |
| Contrato | §3.17 :7171-7437; §Procesos programados :7762-7804; §Fechas :7663-7670; :45, :179-181, :430-431; D-116, D-117, D-125 | marca, campos, filtro, indicadores, horario |
| HU relacionada | `hu-19-….md` esc. 8 y 9 :57-68 | cómo se ve la marca en la consulta (DTC-7) |
| ADR | `025-procesos-automaticos.md` | cómo se programa (estado: Propuesta) |
| Seguimiento | `inconsistencias-documentales.md` :44, :323-327 | DOC-41 (quién consulta las OT) ya registrada |

## Escenarios

"Estados abiertos": `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION`.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; RN38; contrato :7792-7796 | OT `IN_CONSTRUCTION`, sin la marca, `agreedDeliveryDate` 2026-12-21 (lunes) | El control corre el 22/12/2026 | Queda marcada como demorada | Sin endpoint. `delayed: true`, `delayedAt` = fecha y hora de la corrida |
| 2 | HU esc. 2; contrato :7226-7228 | La misma OT | El control corre el 21/12/2026 | No se marca | `delayed: false`, `delayedAt: null`, `delayDays: 0` |
| 3 | HU esc. 3; RN38; `06` :190 | Una OT vencida en cada uno de los cuatro estados abiertos | El control corre | Las cuatro quedan marcadas y cada una conserva su estado | `delayed: true`, `status` sin cambios |
| 4 | HU esc. 3 ("continúa su avance normal"); RN38 "La marca no altera su avance" | OT marcada como demorada | Avanza por sus estados | La marca no impide ni altera el avance | Las transiciones (CU-24 a CU-32) son de sprints posteriores (contrato :425-427) |
| 5 | HU esc. 4; contrato :7228-7230; `06` :190 | OT `FINISHED` con fecha pactada superada, sin la marca | El control corre | No se marca | `delayed: false`, `delayedAt: null` |
| 6 | HU esc. 4 | OT `DELIVERED` con fecha pactada superada, sin la marca | El control corre | No se marca | `delayed: false`, `delayedAt: null` |
| 7 | HU esc. 4 | OT `INVOICED` con fecha pactada superada, sin la marca | El control corre | No se marca | `delayed: false`, `delayedAt: null` |
| 8 | HU esc. 5; contrato :7796-7797 | OT `CANCELLED` con fecha pactada superada | El control corre | No se marca | `delayed: false`, `delayedAt: null` |
| 9 | HU esc. 6; contrato :7769-7770, :7794 ("sin la marca") | OT ya marcada | El control corre de nuevo (mismo día o siguientes) | Sigue marcada, no se duplica ningún registro y `delayedAt` conserva su valor | `delayed: true`, `delayedAt` sin cambios |
| 10 | HU esc. 7; contrato :7795 | Tres OT abiertas con fecha superada y una vigente | El control corre | Las tres quedan marcadas y la vigente no | `delayed: true` ×3; `delayed: false` ×1 |
| 11 | HU esc. 8; contrato :7771-7773; `06` :243 | OT abierta con `agreedDeliveryDate` 2026-12-21; el control no corrió el 22/12 | Corre el 23/12/2026 | La marca (la condición es por fecha anterior a hoy, no "venció ayer") | `delayed: true`, `delayedAt` del 23/12 |
| 12 | HU esc. 9; contrato :7774-7776 | Varias OT vencidas; falla el proceso de una | El control corre | Las demás se marcan; la que falló queda como estaba; la falla va al registro del servidor (RNF13) | La fallida: `delayed: false`, `delayedAt: null` |
| 13 | HU esc. 9 | La OT que falló en la corrida anterior | Corre la ejecución siguiente | Se procesa y queda marcada | `delayed: true` |
| 14 | HU esc. 10; contrato :7797-7798 | OT abierta marcada como demorada | El JT consulta `GET /work-orders` | La ve con la marca y los días de atraso, con su estado | `200`; `delayed: true`, `delayedAt`, `delayDays` |
| 15 | HU esc. 10; contrato :7349-7353 | OT marcadas en estados abiertos | El JT consulta `GET /work-orders`, con o sin filtros | Cuentan en el indicador "Demorados", sobre todas las OT | `200`; `summary.delayed` = cantidad de marcadas en estado abierto |
| 16 | Contrato :7287, :7292-7293 (D-125) | OT marcadas y sin marcar | `GET /work-orders?delayed=true` / `?delayed=false` | `true`: solo las marcadas en estado abierto; `false`: el complemento | `200` |
| 17 | Contrato :7230-7233, :7287, :7352 | OT marcada que después está en `FINISHED` (se entregó tarde) | Se consulta | `delayed` sigue en `true`, pero no entra en `delayed=true` ni en `summary.delayed`; sí en `delayed=false` | `200` |
| 18 | Contrato :7202 (D-116) | OT marcada con `agreedDeliveryDate` 2026-12-21 | Se consulta el 23/12/2026 | Días de atraso en días corridos | `delayDays: 2` |
| 19 | Contrato :7233-7235 | OT sin la marca | El control la marca | No se agrega entrada en `history` (no es cambio de estado); la fecha queda en `delayedAt` | `GET /work-orders/{workOrderId}`: `history` sin cambios |
| 20 | Contrato :7663-7667, :7767-7768 (D-74, D-117) | OT con `agreedDeliveryDate` 2026-12-21 | El control corre con el instante 2026-12-22T01:00Z (21/12 22:00 en Córdoba) | No se marca: "la fecha del día" es la de Córdoba, no la de UTC | `delayed: false` |
| 21 | Contrato :7764-7768 (D-117); ADR-025 :53-60, :69 | El backend en marcha | Llegan las 00:05 de Córdoba de cada día | El control corre una vez por día, sin usuario | — |
| 22 | Contrato :45, :179-181, :7765; `Matriz de permisos.md` :11 | Cualquier usuario | Quiere disparar el control | No existe endpoint | No aplica |

## Respuestas textuales del contrato

El control **no tiene endpoint** (contrato :45, :179-181): no tiene status, códigos ni validaciones propias, ni
`401`, `403` o `404`. Las respuestas de abajo son de la consulta (CU-19, DTC-7) donde se ve la marca; sus
errores pertenecen a la HU-19 y se anotan solo como referencia.

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 (`GET /work-orders`, `GET /work-orders/{workOrderId}`) | — | — | — | — |
| 400 (lista, :7356) | — | `VALIDATION_ERROR` | El contrato no lo detalla para `delayed` | |
| 400 (detalle, :7435) | — | `INVALID_PATH_PARAMETER` | — | |
| 401 (:7357, :7435) | — | — | — | |
| 403 (:7357, :7435) | — | `FORBIDDEN` | — | |
| 404 (detalle, :7437) | — | `WORK_ORDER_NOT_FOUND` | — | |

## Forma del recurso de éxito

Elemento de la lista, claves ordenadas alfabéticamente:
`[agreedDeliveryDate, code, createdAt, delayDays, delayed, delayedAt, description, factory, id, manager, part, quantity, quotation, status]`

Colección: `[items, limit, page, summary, total]`. `summary`:
`[delayed, inConstruction, pendingConstruction, pendingMaterialPurchase]`.

El detalle suma: `[cancellationReason, componentCount, deliveryDays, documents, history, itemType, plannedSteps]`.

## Permisos

- Control diario: lo ejecuta el Sistema (temporizador), sin usuario ni rol.
- Consulta donde se ve la marca: `JT` y `ERP` (contrato :7278; D-114, DOC-41).
- Denegados en la consulta (`403 FORBIDDEN`): cualquier rol sin `JT` ni `ERP`.
- Sin sesión, en la consulta: `401`.

## Datos fijos

- Reloj: la fecha del día es la de `America/Argentina/Cordoba`; la corrida programada es a las 00:05 de Córdoba
  (03:05Z).
- Fechas de la HU: `agreedDeliveryDate` 2026-12-21 (lunes). Corrida del 21/12: no marca. Corrida del 22/12:
  marca (`delayedAt` del ejemplo del contrato: `2026-12-22T03:05:00.000Z`). Consulta del 23/12: `delayDays: 2`.
- `agreedDeliveryDate` la calcula CU-23 (fecha de la orden de compra + plazo en días hábiles); el control la
  compara, no la recalcula. Un feriado de lunes a viernes cuenta como hábil (contrato :7668-7670), aunque
  `05-modelo-de-dominio.md` :541 todavía lo marca `⚠️ SUPUESTO`.

## Dudas e inconsistencias

1. Día de la semana del ejemplo — `API_CONTRACT_SPRINT_4.md:7347` dice "El ejemplo es del martes 23/12/2026, con
   la OT marcada el 22/12"; `hu-29-…md:15-16` dice lunes 21/12/2026 y martes 22/12/2026, así que el 23/12 es
   miércoles.
2. Historial de la marca — `02-reglas-de-negocio.md:393` (RN49, "cada cambio de estado se registra") incluye CU-29
   en su trazabilidad; `API_CONTRACT_SPRINT_4.md:7233-7235` dice que la marca no tiene entrada en `history` porque
   no es un cambio de estado (coincide con `06-maquinas-de-estado.md:190`).
3. ADR de la programación — `API_CONTRACT_SPRINT_4.md:7802-7804` exige un ADR antes de implementarla y `:8498`
   mantiene P-12 como pendiente; `025-procesos-automaticos.md:4` está en estado "Propuesta" (y `:105` ya lo da por
   aplicado en la HU-22).
4. `delayDays` de una OT marcada que ya no está abierta — `API_CONTRACT_SPRINT_4.md:7202` dice "días corridos desde
   `agreedDeliveryDate` hasta la fecha del día, si está demorada"; `:7230-7233` dice que en `FINISHED` `delayed`
   sigue en `true` pero ya no se muestra como demorada. No dice si `delayDays` sigue creciendo (no se alcanza en
   el Sprint 4: no hay transiciones, `:425-427`).
