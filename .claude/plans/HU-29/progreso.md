# Progreso — HU-29 Validar Plazo de Entrega de Trabajo

Estado: esperando-aprobacion (paso 8b)
Plan aprobado: sí (2026-12-26)
Rama: feature/DTC15-validate-work-delivery-deadline
HU: `docs/dominio/historias-de-usuario/sprint4/hu-29-validar-plazo-de-entrega-de-trabajo.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Plan por capa. No cambia el esquema (`work_order.delayed_at` ya existe): no hay paso de migración. Rutas
relativas a `backend/src/`.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Dominio: `WorkOrder.markDelayed(today, at)` + specs | `subsystems/work-orders/core/domain/entities/work-order.entity(.spec).ts` | `verificar.mjs --rapido` | ✅ | 2026-12-26 |
| 2 | Puerto y repositorios: `findIdsToMarkDelayed(today)` y `saveDelayMark(order)` (escritura condicional) | `…/core/domain/ports/work-order.repository.ts`, `…/persistence/prisma/prisma-work-order.repository.ts`, `…/persistence/in-memory/in-memory-work-order.repository.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-26 |
| 3 | Caso de uso `MarkDelayedWorkOrders` (una transacción por orden, falla aislada) + spec | `…/core/application/use-cases/mark-delayed-work-orders.use-case(.spec).ts` | `verificar.mjs --rapido` | ✅ | 2026-12-26 |
| 4 | Scheduler (00:05 de Córdoba), registro en el módulo y specs; la zona del negocio pasa a una constante compartida | `…/infrastructure/scheduler/mark-delayed-work-orders.scheduler(.spec).ts`, `…/infrastructure/work-orders.module(.spec).ts`, `shared/clock/system-clock.ts`, `subsystems/quoting/infrastructure/scheduler/expire-overdue-quotations.scheduler.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-26 |
| 5 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ✅ | 2026-12-26 |
| 6 | Verificación completa | — | `verificar.mjs` | ✅ | 2026-12-26 |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md` (y `docs/testing/pruebas-backend.md`, `backend/test/README.md` si suma algo) | relectura contra el código | ✅ | 2026-12-26 |
| 8 | Revisión independiente | `revision.md` | veredicto del revisor-hu | 🔄 | 2026-12-26 |
| 8b | Corrección de la revisión (punto 9): dos datos viejos en la documentación descriptiva, y repetir verificación y revisión | `docs/arquitectura/backend.md:309`, `docs/testing/pruebas-backend.md:185` | veredicto del revisor-hu (solo cambia `docs/`: sin verificación) | 🔄 | |
| 9 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-29/**` | — | ⏳ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-26 — "Sí, seguir" a las propuestas para las 4 dudas: (1) valen las fechas de la HU, el día mal del contrato
  :7347 solo se anota; (2) la marca no escribe historial; (3) se sigue ADR-025 tal como está, sin cambiar su
  estado; (4) `delayDays` queda como lo resolvió D-8a en HU-19, HU-29 no lo toca.
- 2026-12-26 — "Apruebo el plan, hacé hasta el paso 4 y que autor-test vaya haciendo los de integracion... De momento no
  se puede utilizar docker... Despues del paso 4 hacemos las verificaciones necesarias." Plan completo, con la
  constante compartida de la zona. Los pasos 1 a 4 van sin corte entre ellos.

## Pendientes

- Normativos, sin editar: el día de la semana del contrato :7347; ADR-025 en "Propuesta" (P-12); `delayDays` en
  `FINISHED` en el contrato §3.17.
- La integración completa tuvo una corrida con un fallo de tiempos (ver bitácora).

## Bitácora

- 2026-12-26 — Arranque: HU y contrato resueltos, rama verificada.
- 2026-12-26 — Cotejo con Jira: ok (2026-12-26). DTC-15: título, historia, sprint 4 y los 10 escenarios coinciden.
- 2026-12-26 — `escenarios.md` escrito por analista-spec: 22 escenarios y 4 dudas. Presentadas al desarrollador.
- 2026-12-26 — Dudas resueltas. Plan y `tests.md` escritos tras leer el código; sin cambios en `backend/`. Pendiente de
  aprobación.
- 2026-12-26 — Pasos 1 a 4 escritos, y el 5 por el autor-tests (5 `it` y un fake; corrigió un error de tipos en el
  fake). Se sumó una prueba unitaria no prevista: la falla de una orden queda en el log (RNF13). **Sin compilar ni
  correr nada:** no hay Docker y el worktree no tiene `node_modules`. Solo `fronteras.mjs --todo`: sin violaciones
  nuevas.
- 2026-12-26 — **Pasos 1 a 5 verificados** (Docker levantado, contenedor montando este worktree). `verificar.mjs --rapido`: tsc de código y de pruebas, unitarias 2143/2143 y fronteras en verde. `make backend-test-int SUITE=modules/work-orders`: 5 suites, 98/98 (las 5 nuevas incluidas). Prettier y ESLint de los archivos tocados en verde. Sin correcciones.
- 2026-12-26 — "Hacé 6, 7 y 8". **Paso 6:** `verificar.mjs` falló una vez en integración (996/1003: el `beforeAll` de `remove-quote-item` superó los 30 s). Aisladas, `remove-quote-item` y `expire-overdue-quotations` 20/20; repetida la completa, **todo en verde** (unitarias 2143/2143, integración 1003/1003) y marca guardada.
- 2026-12-26 — **Paso 7:** `docs/arquitectura/backend.md` (estado de `work-orders`, tarea programada, `BUSINESS_TIME_ZONE`), `docs/testing/pruebas-backend.md` y `backend/test/README.md` (fake nuevo).
- 2026-12-26 — **Paso 8:** revisor-hu: requiere cambios, 1 punto (9, documentación). Los otros 7 aplicables, ✅.
  Propuesto el paso 8b; sin aplicar. El desarrollador commiteó antes el código (`69b0c19`).
- 2026-12-26 — Paso 8b: aplicados los dos datos de la documentación. Se lanzó `verificar.mjs` de más y el desarrollador la cortó (solo cambió `docs/`). Falta repetir la revisión.
