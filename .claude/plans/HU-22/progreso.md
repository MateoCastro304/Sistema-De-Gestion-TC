# Progreso — HU-22 Verificar validez de oferta de cotización

Estado: cerrada
Plan aprobado: sí (2026-12-18)
Rama: feature/HU-22-backend (con develop mergeado, incluye el ADR-025)
HU: `docs/dominio/historias-de-usuario/sprint4/hu-22-verificar-validez-de-oferta-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Plan por capa. Se quitan los pasos que no aplican; nunca se juntan dos en uno.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Dominio: `StatusChange`, `Quotation.expire()`, `QuoteRequest.evaluateClosure()` + specs | `quoting/core/domain/value-objects/status-change.vo.ts` (+spec), `quoting/core/domain/entities/quotation.entity.ts` (+spec), `quoting/core/domain/entities/quote-request.entity.ts` (+spec) | `verificar.mjs --rapido` | ✅ | 2026-12-18 |
| 2 | Puertos y caso de uso `ExpireOverdueQuotations` + spec (fakes en memoria) | `quoting/core/domain/ports/quotation.repository.ts`, `quoting/core/domain/ports/quote-request.repository.ts`, `quoting/core/application/use-cases/expire-overdue-quotations.use-case.ts` (+spec), `quoting/infrastructure/persistence/in-memory/quotation.repository.ts`, `quoting/infrastructure/persistence/in-memory/in-memory-quote-request.repository.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-18 |
| 3 | Persistencia: escrituras condicionales con historial y lecturas en Prisma | `quoting/infrastructure/persistence/prisma/prisma-quotation.repository.ts`, `quoting/infrastructure/persistence/prisma/prisma-quote-request.repository.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-18 |
| 4 | Scheduler y módulo | `quoting/infrastructure/scheduler/expire-overdue-quotations.scheduler.ts` (+spec), `quoting/infrastructure/quoting.module.ts`, `quoting/infrastructure/quoting.module.spec.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-21 |
| 5 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/modules/quoting/expire-overdue-quotations.int.spec.ts`, `backend/test/shared/**` | `verificar.mjs --rapido` (compilan) | ✅ | 2026-12-21 |
| 6 | Verificación completa | — | `verificar.mjs` | ✅ | 2026-12-21 |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md` (§Tareas programadas), `docs/testing/pruebas-backend.md` y `backend/test/README.md` si se suma un reloj de prueba | relectura contra el código | ✅ | 2026-12-21 |
| 8 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ | 2026-12-21 |
| 9 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-22/**` | — | ✅ | 2026-12-21 |

Sin paso de esquema: las tablas de historial, el índice `[statusId, expiresAt]` y los estados (`EXPIRED`, `PARTIALLY_AWARDED`, `CONCLUDED`) ya existen. Sin paso HTTP: el proceso no tiene endpoint.

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-18 — "dale nomás": avanzar con cotejo, especificación y plan antes de crear la rama.

- 2026-12-18 — Dudas de especificación, aprobadas las tres propuestas ("dale, aprobadas las tres"):
  - A. Solicitud `DISMISSED` con una `QUOTED` vencida por fecha: la cotización pasa igual a `EXPIRED` con su historial; la solicitud no cambia. Solo evalúa su cierre (T5) una solicitud `IN_QUOTATION`.
  - B. El paso de la solicitud a `CONCLUDED` por el control queda con `changed_by_user_id` NULL (actor `SYSTEM`), como dice el comentario de `QuoteRequestStatusChange` en `schema.prisma`.
  - C. Una transacción por cotización: su `EXPIRED`, su historial, y el cierre de la solicitud con su historial. Si falla cualquier parte, se revierte todo y la cotización sigue `QUOTED` hasta la corrida siguiente (ADR-025, punto 8).
  - Duda 1 (ADR): el ADR-025 existe en la rama docs/adr-025-scheduled-jobs (commit 4c5942b), todavía no está en develop. Dudas 5, 6 y 7: sin acción.
- 2026-12-21 — Autorizó editar el ADR-025: cerrar el pendiente de `APP_TIMEZONE` en el `@Cron` con el texto propuesto (sin cambiar su estado).

## Pendientes

- (ninguno)

## Bitácora

- 2026-12-18 — Arranque: progreso creado. Cotejo con Jira bloqueado: DTC-20 da 404 (la cuenta conectada, lucianocipdel.atlassian.net, no ve el proyecto DTC).
- 2026-12-18 — Cotejo con Jira: ok (2026-12-18). DTC-20 leído desde matumontovani.atlassian.net; título, historia, sprint 4 y escenarios 1-11 coinciden.
- 2026-12-18 — Especificación: analista-spec escribió escenarios.md (22 escenarios). 7 observaciones; 3 requieren decisión (DISMISSED con QUOTED vencida, actor del cierre, atomicidad).
- 2026-12-18 — escenarios.md actualizado con las decisiones A, B, C (24 escenarios, sin dudas). tests.md y tabla de pasos escritos. Esperando aprobación del plan.
- 2026-12-18 — Plan aprobado ("dale, aprobado el plan"), incluida la zona del @Cron por process.env.APP_TIMEZONE con DEFAULT_TIME_ZONE. Autor-tests lanzado en segundo plano.
- 2026-12-18 — Paso 1 hecho: StatusChange, Quotation.expire, QuoteRequest.evaluateClosure + specs. verificar --rapido no pasa (tsc) solo por los int de autor-tests, que usan firmas de los pasos 2-4; diagnóstico en el contenedor: tsc de src limpio, 3 specs (78 tests) en verde, lint y prettier ok. Autor-tests terminó: 12 it, 3 archivos en test/shared; dudas a revisar en el paso 5 (constructor de los repos fake).
- 2026-12-18 — Paso 2 hecho: puertos (findIdsToExpire, statusesByRequest, saveStatusChange x2), caso de uso ExpireOverdueQuotations + spec (4), fakes en memoria. verificar --rapido ❌ en tsc: las implementaciones Prisma no tienen todavía los métodos nuevos (paso 3) + int tests. Diagnóstico: 43 suites de quoting (486 tests) en verde, lint y prettier ok.
- 2026-12-18 — Paso 3 hecho: findIdsToExpire, statusesByRequest y saveStatusChange (updateMany condicional + fila de historial) en los dos repos Prisma. tsc de src limpio; verificar --rapido ❌ solo por tsc de los int (autor-tests): `const created = []` infiere never (int.spec:56) y los repos que fallan se construyen con un proxy del cliente en vez de PrismaClientProvider. CRLF de ediciones con Python normalizado a LF.
- 2026-12-18 — Aprobado el paso 4 y devolver al autor-tests las dos correcciones (never en int.spec:56; repos que fallan con PrismaClientProvider) en segundo plano.
- 2026-12-18 — Paso 4 hecho: ExpireOverdueQuotationsScheduler (+spec, 3), registrado en QuotingModule; spec del módulo lee de SchedulerRegistry 5 0 * * * y America/Argentina/Cordoba. Autor-tests corrigió el never y los repos que fallan (proxy a PrismaClientProvider de la app, bindFailingRepositories). verificar --rapido ✅ (tsc código y tests, 1542 unitarios, fronteras); prettier y lint ok.
- 2026-12-21 — Paso 5 hecho: tests de integración revisados contra tests.md (12 it en 5 describe; ningún escenario I sin test). Compilan: tsc (tests) en verde en el verificar --rapido del paso 4, corrido después de la última corrección del autor-tests. Todavía no se ejecutaron: Docker apagado; el paso 6 necesita make dev-up.
- 2026-12-21 — Paso 6 aprobado, sin correr todavía: Docker arriba pero sin contenedores del proyecto (falta make dev-up). La rama sigue sin el ADR-025, que ya está en origin/develop.
- 2026-12-21 — Paso 6 hecho: verificar.mjs ✅ (tsc x2, lint, formato, 1542 unitarios, 720 integración, fronteras), con develop mergeado (ADR-025). Correcciones del autor-tests: aserción innecesaria (lint), quotedAt en createQuote (CHECK ck_quote_expires_after_quoted), formato y título del it.each. Sin cambios en src/. En la corrida anterior falló por timeout (30 s) un test ajeno, request-document-upload.int.spec.ts:203; solo pasa 26/26 y no se repitió; causa sin determinar.
- 2026-12-21 — Paso 7 hecho: backend.md (§Tareas programadas y estado de quoting), pruebas-backend.md (MutableClock) y backend/test/README.md (fakes nuevos). Propuesto, sin editar: en el ADR-025 (normativo) cerrar el pendiente de APP_TIMEZONE en @Cron y pasarlo a Aceptada; el comentario de app.module.ts:21 quedó incompleto.
- 2026-12-21 — Paso 8 hecho: revisor-hu, veredicto "lista para cerrar", sin ❌; 4 observaciones que no bloquean (comentario de app.module.ts:21, ADR-025 en Propuesta y fuera de la tabla "Decisiones relevantes" de backend.md, línea base de customers). ADR-025 editado con el texto autorizado. Verificación completa final en curso.
- 2026-12-21 — Paso 9 hecho, HU cerrada: comentario de app.module.ts:21 corregido (autorizado); verificar.mjs ✅ final (tsc x2, lint, formato, 1542 unitarios, 720 integración, fronteras). Tests de la HU: 27 unitarios y 13 casos de integración. Sin migraciones.
