# Escenarios — HU-22 Verificar validez de oferta de cotización

Escrito por: analista-spec · 2026-12-18 (actualizado con las decisiones A, B y C del desarrollador)
HU: `docs/dominio/historias-de-usuario/sprint4/hu-22-verificar-validez-de-oferta-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Proceso programado: **sin endpoint, sin usuario**
> (contrato:44, :7754). No hay 401, 403 ni 404 aplicables.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-22-….md`:13-79 | escenarios 1 a 11 |
| Caso de uso | `04-actores-y-casos-de-uso.md`:140 (CU-22, actor T, solo fila de resumen) | pasar a Vencido las Cotizado vencidas; la cotización pide a su solicitud evaluar su cierre |
| Reglas de negocio | `02-reglas-de-negocio.md` RN29 (:318-322), RN31 (:354-369), RN45 (:58-73), RN49 (:390-393) | vencimiento, estados finales, cierre de la solicitud, historial con sistema como responsable |
| Máquina de estados | `06-maquinas-de-estado.md` C6/C7 (:48-49), T5 (:105), §5 (:242) | guardas `hoy <= vto` / `hoy > vto`; supuesto de recuperación por fecha |
| Permisos | `07-matriz-rbac.md`, `Matriz de permisos.md` | no aplican (actor Temporizador, sin endpoint) |
| Contrato | `API_CONTRACT_SPRINT_4.md` §Procesos programados (:7752-7794), `QuotationStatus` (:277-299), `HistoryActor` (:457-464), Historial de estados (:7711-7741), D-117 (:8459), P-12 (:8486) | 00:05 Córdoba, idempotencia, recuperación, aislamiento de fallas, historial `SYSTEM` |
| Decisiones del desarrollador | `.claude/plans/HU-22/progreso.md`, "Decisiones del desarrollador" (2026-12-18, A, B y C) | DISMISSED con QUOTED vencida, actor SYSTEM del cierre, una unidad por cotización |
| ADR | ADR-025 (rama docs/adr-025-scheduled-jobs) | mecanismo de ejecución de procesos automáticos; no está en el árbol de trabajo |

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; RN29; C7 | Cotización `QUOTED` con `expiresAt` 2026-12-01 | el control corre el 2026-12-02 | pasa a `EXPIRED` | sin respuesta HTTP; estado `EXPIRED` |
| 2 | HU esc. 2; C6 | la misma cotización | el control corre el 2026-12-01 | sigue `QUOTED`, sin cambio ni historial | estado `QUOTED` |
| 3 | HU esc. 3; RN31 | cotizaciones en `DRAFT`, `AWARDED`, `PARTIALLY_AWARDED`, `EXPIRED` | corre el control | ninguna cambia de estado | estados intactos |
| 4 | HU esc. 4 | tres `QUOTED` con vencimiento superado y una vigente | corre el control | las tres pasan a `EXPIRED`, la vigente no | 3 `EXPIRED`, 1 `QUOTED` |
| 5 | HU esc. 5; RN49 | una cotización que el control marca `EXPIRED` | registra el cambio | su `history` suma `from` `QUOTED`, `to` `EXPIRED`, `actor` `SYSTEM`, `user` `null`, `at` con fecha y hora | elemento de `history` |
| 6 | HU esc. 6; RN45; T5 | COT-123-1 `PARTIALLY_AWARDED`, COT-123-2 `QUOTED` vencida; solicitud `IN_QUOTATION` | el control marca COT-123-2 | la solicitud COT-123 pasa a `CONCLUDED` | solicitud `CONCLUDED` |
| 7 | HU esc. 7; RN45 | todas las cotizaciones de la solicitud `EXPIRED`, ninguna adjudicada | el control marca la última | la solicitud sigue `IN_QUOTATION` | solicitud `IN_QUOTATION` |
| 8 | HU esc. 8; RN45 | la solicitud tiene otra cotización `QUOTED` vigente o en `DRAFT` | el control marca una como `EXPIRED` | la solicitud sigue `IN_QUOTATION` | solicitud `IN_QUOTATION` |
| 9 | HU esc. 9; D-117 | el control ya corrió en el día | corre otra vez | no cambia ni duplica ningún registro (ni historial) | sin cambios |
| 10 | HU esc. 10; D-117; 06:242 | el control no corrió el 2026-12-02 | corre el 2026-12-03 | marca también las que vencieron antes (condición por fecha, no por "ayer") | `EXPIRED` en todas las de `expiresAt` < 2026-12-03 |
| 11 | HU esc. 11; D-117; decisión C | el control falla al procesar una cotización (en cualquiera de sus partes: su `EXPIRED`, su historial, o el cierre de la solicitud con su historial) | continúa con las demás | las restantes se procesan; de la fallida no queda nada: sigue `QUOTED`, sin historial nuevo, y su solicitud sin cambio de estado ni de historial, hasta la corrida siguiente; la falla va al log (RNF13) | demás `EXPIRED`, fallida `QUOTED`, solicitud sin cambio |
| 12 | RN29; contrato:7769 | `QUOTED` con `expiresAt` igual a la fecha del día (Córdoba) | corre el control | no cambia (`expiresAt` debe ser anterior) | `QUOTED` |
| 13 | RN31; C7 | cotización `DRAFT` con fecha cualquiera | corre el control | no cambia (solo `QUOTED`) | `DRAFT` |
| 14 | RN31; QuotationStatus (:286) | cotización `EXPIRED` | corre el control | sin nuevo registro de historial | `EXPIRED`, `history` igual |
| 15 | RN31; QuotationStatus (:287) | cotización `AWARDED` | corre el control | sin cambio | `AWARDED` |
| 16 | RN31; QuotationStatus (:288) | cotización `PARTIALLY_AWARDED` | corre el control | sin cambio | `PARTIALLY_AWARDED` |
| 17 | RN49; contrato:7731 | historial existente de la cotización | corre el control | el historial previo no se modifica; solo se agrega | entradas previas intactas |
| 18 | Contrato:7757 | cualquier ejecución | se programa el control | corre a las 00:05 de Córdoba; "fecha del día" es la del día que empieza | horario configurable (servidor) |
| 19 | Contrato:7764-7766 | una cotización falla | el control termina | cada registro se procesa por separado y la falla queda en el registro del servidor | log de error |
| 20 | Contrato:7776-7780 | varias cotizaciones vencen de la misma solicitud | el control corre | la solicitud evalúa su cierre por cada una marcada | estado final coherente con RN45 |
| 21 | C7; contrato:7776; decisión B | cotización que vence en solicitud `IN_QUOTATION` con todas en estado final y una adjudicada | el control marca | solicitud `CONCLUDED` con registro en su historial: `from` `IN_QUOTATION`, `to` `CONCLUDED`, `actor` `SYSTEM`, `user` `null` | `history` de la solicitud con `to` `CONCLUDED`, `actor` `SYSTEM`, `user` `null` |
| 22 | Contrato:3933 (ejemplo); decisión B | cotización marcada en la corrida de las 00:05 Córdoba | se consulta `history` de la cotización y el de la solicitud si pasó a `CONCLUDED` | cotización: `at` de la forma `2026-11-14T03:05:00.000Z`, `actor` `SYSTEM`, `user` `null`, `reason` `null`; solicitud: `actor` `SYSTEM`, `user` `null` | claves `at`, `from`, `to`, `actor`, `user`, `reason` |
| 23 | Decisión A; D-102 (contrato:8444); contrato:4006 | solicitud `DISMISSED` con una cotización `QUOTED` vencida por fecha | el control corre | la cotización pasa a `EXPIRED` con su historial (`QUOTED`→`EXPIRED`, actor `SYSTEM`, `user` `null`); la solicitud no cambia de estado ni suma historial (no evalúa su cierre: solo lo hace una `IN_QUOTATION`) | cotización `EXPIRED`; solicitud `DISMISSED`, `history` igual |
| 24 | Decisión C; ADR-025 (rama docs/adr-025-scheduled-jobs); contrato:7764-7766 | falla el cierre de la solicitud al procesar una cotización vencida | el control termina | la cotización sigue `QUOTED`, sin historial nuevo; la solicitud sin cambio de estado ni de historial; se reintenta en la corrida siguiente | cotización `QUOTED`; solicitud intacta; log de error |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| — | No hay respuesta HTTP: el control no tiene endpoint (contrato:44, :179-181, :7754) | — | — | — |

## Forma del recurso de éxito

Sin recurso de éxito. El efecto observable es el `status` de la cotización y de la solicitud, y los elementos de
`history`. Claves de un elemento de `history`, alfabéticas: `[actor, at, from, reason, to, user]`
(contrato:7718-7725; en la solicitud suma `quotationCode`).

## Permisos

- Permitidos: ninguno por rol; actor Temporizador (`04-actores…:140`).
- Denegados (`403 FORBIDDEN`): no aplica.
- Sin sesión: no aplica.

## Datos fijos

- Reloj: inyectable (`06-maquinas-de-estado.md`:246). Vence el martes 01/12/2026 (RN29 :321: emitida vie 20/11/2026 con 7 hábiles).
  Corrida del 01/12 no cambia; del 02/12 sí; del 03/12 recupera. Corrida a las 00:05 hora de Córdoba (03:05 UTC).
- Otros: `expiresAt` es fecha sin hora; comparación `expiresAt` anterior a la fecha del día. Actor del cambio `SYSTEM`
  (cotización y cierre de la solicitud, decisión B). Una unidad por cotización (decisión C).

## Dudas e inconsistencias

Resueltas por el desarrollador (2026-12-18, `progreso.md` "Decisiones del desarrollador"):

1. RESUELTA — Mecanismo de procesos automáticos: el ADR-025 existe en la rama docs/adr-025-scheduled-jobs (todavía no está en el árbol de trabajo). Se cita como "ADR-025 (rama docs/adr-025-scheduled-jobs)".
2. RESUELTA (decisión A) — Solicitud `DISMISSED` con `QUOTED` vencida: la cotización pasa igual a `EXPIRED` con su historial (actor `SYSTEM`); la solicitud no cambia de estado ni suma historial. Solo evalúa su cierre (T5) una solicitud `IN_QUOTATION`. Escenario 23.
3. RESUELTA (decisión B) — El paso de la solicitud a `CONCLUDED` por el control tiene actor `SYSTEM` (`user` `null`). Escenarios 21 y 22.
4. RESUELTA (decisión C) — Una sola unidad por cotización: su `EXPIRED`, su historial y el cierre de la solicitud con su historial. Si falla cualquier parte, no queda nada de esa cotización (sigue `QUOTED`, sin historial nuevo, solicitud sin cambio) hasta la corrida siguiente. Escenarios 11 y 24.

Pendientes tal como estaban:

5. Caso de uso sin detalle propio — `04-actores-y-casos-de-uso.md`:140 es solo una fila de resumen (no hay flujo principal ni alternativos de CU-22); los criterios salen de la HU, RN29/RN45, la máquina de estados y el contrato.
6. Recuperación de días omitidos marcada como supuesto — `06-maquinas-de-estado.md`:242 la marca `⚠️ SUPUESTO`; la HU esc. 10 (:68-72) y el contrato (:7761-7763, D-117) la fijan como requisito. Es coherente, solo se cita el supuesto.
7. Redacción del escenario 10 — HU esc. 10 (:72) dice "las que vencieron el día anterior"; `06-maquinas-de-estado.md`:242 pide condición por fecha, no por "ayer" (todas las vencidas). Se tomó la segunda.
