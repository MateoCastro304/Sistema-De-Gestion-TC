# Plan de tests — HU-29 Validar Plazo de Entrega de Trabajo

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

Rutas relativas a `backend/`. Abreviaturas:

- **ENT** = `src/subsystems/work-orders/core/domain/entities/work-order.entity.spec.ts`
- **UC** = `src/subsystems/work-orders/core/application/use-cases/mark-delayed-work-orders.use-case.spec.ts`
- **SCH** = `src/subsystems/work-orders/infrastructure/scheduler/mark-delayed-work-orders.scheduler.spec.ts`
- **MOD** = `src/subsystems/work-orders/infrastructure/work-orders.module.spec.ts`
- **INT** = `test/modules/work-orders/mark-delayed-work-orders.int.spec.ts`

## Escenario → test

Cada escenario va **una sola vez**, en el nivel más bajo que lo puede demostrar (`rules/backend-tests.md`). Los
de fecha, repetición, recuperación y falla de un registro van además contra la base, como pide ADR-025
(punto 12).

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | U | ENT › `markDelayed` › marca una orden abierta cuya entrega pactada ya pasó | ✅ |
| 2 | U | ENT › `markDelayed` › no marca el día de la entrega pactada | ✅ |
| 3 | I | INT › `MarkDelayedWorkOrders` › marca las de los cuatro estados abiertos y conserva su estado y su historial | ✅ |
| 4 | — | sin test: no hay transiciones de estado en el Sprint 4 (contrato :425-427). Que la marca no cambia el estado lo cubre el 3 | — |
| 5, 6, 7, 8 | U | ENT › `markDelayed` › no marca en `FINISHED`, `DELIVERED`, `INVOICED` ni `CANCELLED` (`it.each`) | ✅ |
| 9 | I | INT › `MarkDelayedWorkOrders` › repetir el control conserva la fecha de la marca y no escribe nada más | ✅ |
| 10 | U | UC › `execute` › marca las tres vencidas y no la vigente | ✅ |
| 11 | I | INT › `MarkDelayedWorkOrders` › una corrida omitida se recupera en la siguiente | ✅ |
| 12, 13 | I | INT › `MarkDelayedWorkOrders` › si una falla, marca las demás y la procesa en la corrida siguiente | ✅ |
| 12 (log, RNF13) | U | UC › `execute` › si una falla, la registra en el log y sigue con las demás | ✅ |
| 14, 15 | I | INT › `MarkDelayedWorkOrders` › la orden marcada se ve demorada en `GET /work-orders` y cuenta en `summary.delayed` | ✅ |
| 16 | → | ya cubierto por `test/modules/work-orders/list-work-orders.int.spec.ts` › `delayed=true y delayed=false se reparten…` | — |
| 17 | → | ya cubierto por ENT › `no cuenta como demorada con la marca en %s, aunque la conserva` | — |
| 18 | → | ya cubierto por ENT › `cuenta los días corridos hasta hoy en %s y conserva el estado` | — |
| 19 | → | se comprueba en el mismo `it` que el 3 (historial sin cambios) | — |
| 20 | U | UC › `execute` › usa el día de Córdoba: a las 22:00 del 21/12 no marca la que vence ese día | ✅ |
| 21 | U | MOD › queda programado a las 00:05 en la zona del negocio; SCH › corre el control, escribe el resumen y no propaga el error | ✅ |
| 22 | — | sin test: no se agrega ningún controller ni ruta | 👀 |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-tests

- **Cómo se dispara el control** (no hay endpoint):
  `app.get(MarkDelayedWorkOrders).execute(): Promise<{ marked: number; failed: number }>`, en
  `src/subsystems/work-orders/core/application/use-cases/mark-delayed-work-orders.use-case.ts`.
- **Reloj:** override de `ClockPort` con `MutableClock` (`test/shared/fakes/mutable-clock.fake.ts`), como en
  `expire-overdue-quotations.int.spec.ts`. `MutableClock` no tiene `dateOf`; las órdenes abiertas no lo necesitan.
- **Falla de una orden (12, 13):** override de `WorkOrderRepository`
  (`src/subsystems/work-orders/core/domain/ports/work-order.repository.ts`) con una subclase de
  `PrismaWorkOrderRepository` (`…/infrastructure/persistence/prisma/prisma-work-order.repository.ts`,
  `constructor(clients: PrismaClientProvider)`) que lance en `saveDelayMark(order: WorkOrder): Promise<boolean>`
  para los ids elegidos (`order.getId()`). Molde: `test/shared/fakes/failing-quoting-repositories.fake.ts`.
- **Datos:** `test/shared/factories/work-order-db.ts` y `work-order.factory.ts`.

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | 15 | 15 |
| Integración | 5 | 5 |

## Revisión manual

- Escenario 22: el diff no agrega controller, ruta ni permiso.
