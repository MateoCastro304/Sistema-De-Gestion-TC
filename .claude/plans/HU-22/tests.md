# Plan de tests — HU-22 Verificar validez de oferta de cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

Rutas unitarias relativas a `backend/src/subsystems/quoting/`. Integración: `backend/test/modules/quoting/expire-overdue-quotations.int.spec.ts`
(en la tabla, `INT`). El proceso no tiene endpoint: la integración invoca `app.get(ExpireOverdueQuotations).execute()`
(molde: `test/modules/files/purge-unconfirmed-files.int.spec.ts`) y mira la base, porque ningún endpoint implementado
expone todavía el `history`.

## Escenario → test

Cada escenario va **una sola vez**, en el nivel más bajo que lo puede demostrar (`rules/backend-tests.md`).

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | `INT` › `vencimiento por fecha` › it.each: con `expiresAt` 2026-12-01, corrida del 2026-12-01 sigue `QUOTED` y la del 2026-12-02 pasa a `EXPIRED` | ✅ |
| 1 | U | `quotation.entity.spec.ts` › `expire` › pasa a `EXPIRED` una `QUOTED` con vencimiento anterior al día | ✅ |
| 2 | → | cubierto por el it.each del esc. 1 (I) y por el esc. 12 (U) | — |
| 3 | I | `INT` › `vencimiento por fecha` › no cambia `DRAFT`, `EXPIRED`, `AWARDED` ni `PARTIALLY_AWARDED` aunque su vencimiento haya pasado (uno representativo, sin historial nuevo) | ✅ |
| 4 | I | `INT` › `vencimiento por fecha` › tres `QUOTED` vencidas pasan a `EXPIRED` y la vigente no | ✅ |
| 5 | I | `INT` › `historial` › registra `QUOTED` → `EXPIRED` con `changed_by_user_id` NULL y `changed_at` = `now()` del reloj fijo | ✅ |
| 5 | U | `status-change.vo.spec.ts` › `bySystem` › sin usuario, con el instante dado | ✅ |
| 6 | I | `INT` › `cierre de la solicitud` › `PARTIALLY_AWARDED` + la que vence → solicitud `CONCLUDED` | ✅ |
| 6 | U | `quote-request.entity.spec.ts` › `evaluateClosure` › it.each: `[PARTIALLY_AWARDED, EXPIRED]` y `[AWARDED, EXPIRED]` → `CONCLUDED` con el cambio de sistema | ✅ |
| 7 | U | `quote-request.entity.spec.ts` › `evaluateClosure` › todas `EXPIRED` → sigue `IN_QUOTATION`, sin cambio | ✅ |
| 8 | U | `quote-request.entity.spec.ts` › `evaluateClosure` › it.each con una `QUOTED` o una `DRAFT` → sigue `IN_QUOTATION` | ✅ |
| 8 | I | `INT` › `cierre de la solicitud` › con otra `QUOTED` vigente la solicitud sigue `IN_QUOTATION` y sin historial | ✅ |
| 9 | I | `INT` › `corridas repetidas` › la segunda corrida del mismo día no cambia ni duplica estados ni historial (cotización y solicitud) | ✅ |
| 10 | I | `INT` › `vencimiento por fecha` › la corrida del 2026-12-03 marca también las vencidas el 2026-11-30 y el 2026-12-01 | ✅ |
| 11 | U | `expire-overdue-quotations.use-case.spec.ts` › `execute` › si una falla, procesa las demás y devuelve `{ expired, failed }` | ✅ |
| 11 | I | `INT` › `fallas` › si falla la escritura de una cotización, las demás pasan a `EXPIRED` y ella sigue `QUOTED` sin historial; en la corrida siguiente (sin falla) vence | ✅ |
| 12 | U | `quotation.entity.spec.ts` › `expire` › no vence (`null`) una con `expiresAt` igual al día (el vencimiento tiene que ser anterior) | ✅ |
| 13 | U | `quotation.entity.spec.ts` › `expire` › it.each no cambia (`null`) `DRAFT`, `EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED` | ✅ |
| 14 | → | U: esc. 13 (`EXPIRED` no vence otra vez); I: esc. 9 (sin historial duplicado) | — |
| 15 | → | U: esc. 13; I: esc. 3 | — |
| 16 | → | U: esc. 13; I: esc. 3 | — |
| 17 | I | `INT` › `historial` › las entradas previas de la cotización quedan intactas; solo se agrega una | ✅ |
| 18 | U | `quoting.module.spec.ts` › deja programado `expire-overdue-quotations` con `5 0 * * *` y la zona `America/Argentina/Cordoba` (leído de `SchedulerRegistry`) | ✅ |
| 19 | U | `expire-overdue-quotations.scheduler.spec.ts` › escribe el resumen cuando hubo cambios o fallas, no escribe si no hubo nada, y no propaga el error de una corrida rota | ✅ |
| 19 | → | la falla de un registro va al log desde el caso de uso: cubierto por el spec del esc. 11 (U) | — |
| 20 | U | `expire-overdue-quotations.use-case.spec.ts` › `execute` › dos cotizaciones de la misma solicitud: la solicitud evalúa su cierre en cada una y queda `CONCLUDED` una sola vez | ✅ |
| 21 | I | `INT` › `cierre de la solicitud` › el `CONCLUDED` deja en el historial de la solicitud `IN_QUOTATION` → `CONCLUDED` con `changed_by_user_id` NULL (junto con el esc. 6) | ✅ |
| 22 | — | sin test: ningún endpoint implementado expone todavía el `history` (forma `at`/`actor`/`user`). Los datos que lo alimentan (usuario NULL, instante) los fijan los esc. 5 y 21. La forma la prueba la HU que lo exponga | — |
| 23 | U | `quote-request.entity.spec.ts` › `evaluateClosure` › una solicitud `DISMISSED` (y una `PENDING`) no cambia | ✅ |
| 23 | I | `INT` › `cierre de la solicitud` › con la solicitud `DISMISSED` la cotización pasa a `EXPIRED` con su historial y la solicitud no cambia ni suma historial | ✅ |
| 24 | I | `INT` › `fallas` › si falla el registro del cierre de la solicitud, la cotización sigue `QUOTED` sin historial y la solicitud sigue `IN_QUOTATION` sin historial | ✅ |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

- **Reloj (`ClockPort`, `src/shared/clock/clock.port.ts`)**: `now(): Date`, `today(): string` (`YYYY-MM-DD`),
  `endOfDay(date: string): Date`. `CLOCK_OVERRIDE` (`test/shared/factories/clock.factory.ts`) fija solo el 2026-11-20:
  esta HU necesita cambiar el día entre corridas (2026-12-01, 02 y 03). Se puede sumar en `test/shared/fakes/` un
  reloj al que se le fija el día (y `now()` a las 00:05 de Córdoba de ese día: `<día>T03:05:00.000Z`).
- **Falla de una cotización (esc. 11)**: `QuotationRepository` (`src/subsystems/quoting/core/domain/ports/quotation.repository.ts`),
  implementación real `PrismaQuotationRepository` (`src/subsystems/quoting/infrastructure/persistence/prisma/prisma-quotation.repository.ts`).
  Método a hacer fallar: `saveStatusChange(quotationId: number, change: StatusChange<QuotationStatus>): Promise<boolean>`.
  Una subclase de prueba que lance para un id elegido y delegue en `super` para el resto.
- **Falla del cierre de la solicitud (esc. 24)**: `QuoteRequestRepository` (`src/subsystems/quoting/core/domain/ports/quote-request.repository.ts`),
  implementación real `PrismaQuoteRequestRepository` (`src/subsystems/quoting/infrastructure/persistence/prisma/prisma-quote-request.repository.ts`).
  Método a hacer fallar: `saveStatusChange(requestId: number, change: StatusChange<QuoteRequestStatus>): Promise<boolean>`.
  Igual: subclase que lance para un id elegido.
- Caso de uso que invoca la integración: `ExpireOverdueQuotations`
  (`src/subsystems/quoting/core/application/use-cases/expire-overdue-quotations.use-case.ts`), `execute(): Promise<{ expired: number; failed: number }>`.

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~20 (VO 2, `Quotation.expire` 6, `QuoteRequest.evaluateClosure` 6, caso de uso 4, scheduler 3, módulo 1) | 27 (VO 3, `expire` 8, `evaluateClosure` 8, caso de uso 4, scheduler 3, módulo 1) |
| Integración | ~12 (5 `describe`: vencimiento por fecha, historial, cierre de la solicitud, corridas repetidas, fallas) | 13 casos (12 `it`, uno con 2 variantes) |

## Revisión manual

- Que el backend arrancado en Docker deje programado el proceso a las 00:05 de Córdoba (03:05 UTC): lo cubre el
  esc. 18 leyendo `SchedulerRegistry`; ninguna prueba espera a que llegue la hora (ADR-025, punto 12).
