# Progreso — HU-62 Registrar Desestimación de Solicitud de Cotización

Estado: cerrada
Plan aprobado: sí (2026-12-26)
Rama: `feature/DTC-231-dismiss-quotation-request-backend`
HU: `docs/dominio/historias-de-usuario/sprint4/hu-62-registrar-desestimacion-de-solicitud-de-cotizacion.md` (Jira: DTC-231)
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
| 1 | Dominio: `dismiss` en la solicitud, motivo en `StatusChange`, errores + specs | `quoting/core/domain/{entities/quote-request.entity(.spec).ts, value-objects/status-change.vo.ts, errors/quote-request-not-dismissable.error.ts, errors/quote-request-closed.error.ts}` | `verificar.mjs --rapido` | ✅ | |
| 2 | Puerto `findByRequest` (con sus dos adaptadores, para que compile) y caso de uso + spec | `core/domain/ports/quotation.repository.ts`, `persistence/{in-memory,prisma}/*quotation.repository.ts`, `core/application/use-cases/quote-request/dismiss-quote-request.use-case(.spec).ts` | `verificar.mjs --rapido` | ✅ | 2026-12-26 |
| 4 | Persistencia: guardar el motivo en el historial de la solicitud | `persistence/prisma/prisma-quote-request.repository(.spec).ts` | `verificar.mjs --rapido` | ✅ | 2026-12-26 |
| 5 | HTTP y módulo: DTO, ruta, filtro (`blockingQuotations`), módulo | `infrastructure/http/{dto/dismiss-quote-request.request.dto(.spec).ts, controllers/quotation-requests.controller(.spec).ts, filters/quoting-domain-error.filter(.spec).ts}`, `quoting.module.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-27 |
| 6 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/modules/quoting/dismiss-quotation-request.int.spec.ts`, `backend/test/shared/**` | `verificar.mjs --rapido` (compilan) | ✅ | 2026-12-27 |
| 7 | Verificación completa | — | `verificar.mjs` | ✅ | 2026-12-27 |
| 8 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | relectura contra el código | ✅ | 2026-12-27 |
| 9 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ | 2026-12-27 |
| 10 | Corrección de la revisión (punto 2): el borrador se borra solo si sigue en borrador; si no, se revierte todo. Después se repiten 7 y 9 | `core/domain/ports/quotation.repository.ts`, `persistence/{in-memory,prisma}/*quotation.repository.ts`, `dismiss-quote-request.use-case(.spec).ts` | `verificar.mjs --rapido` | ✅ | 2026-12-27 |
| 11 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-62/**` | — | ✅ | 2026-12-27 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-26 — Dudas de especificación, aprobadas las 8 resoluciones propuestas ("Apruebo la A en ambas y las demas tambien"):
  1. No se guardan los números de los borradores eliminados (D-127).
  2. De `IN_QUOTATION` directo a `DISMISSED`, sin volver a `PENDING` en el historial.
  3. Orden de errores: 401/403 → 400 → 404 → 409 `QUOTATION_REQUEST_CLOSED` → 409 `QUOTATION_REQUEST_NOT_DISMISSABLE`.
  4. `reason` se recorta; vacío o no texto → 400 "Ingresá el motivo de la desestimación".
  5. `reason` es texto libre (queda por confirmar con el PO).
  6. `blockingQuotations` trae todas las que bloquean; con alguna adjudicada gana el mensaje de adjudicadas.
  7. Falla al registrar: rollback y 500 genérico, sin código nuevo.
  8. El historial del borrador eliminado se elimina (D-126).

## Pendientes

- HU-13 y HU-14 todavía no escriben el historial: la trazabilidad puede verse incompleta (`.claude/plans/HU-67/progreso.md`).
- Contrato: `API_CONTRACT_SPRINT_4.md:4011-4013` contradice a `:3538` y a D-127 sobre los borradores eliminados; falta que se corrija.
- Product Owner: confirmar que el motivo es texto libre.
- Eliminar un borrador suelto (`DeleteQuotation`) puede borrar una cotización recién emitida; es anterior a esta HU.
- `verificar.mjs` corta la integración a los 10 min en este entorno.
- Sin probar: desestimación y emisión simultáneas contra la base (solo en memoria).

## Bitácora

- 2026-12-26 — Arranque del back: HU y contrato (Sprint 4) resueltos. Frenado en la rama de la HU-23: falta la rama de la HU-62.
- 2026-12-26 — Rama `feature/DTC-231-dismiss-quotation-request-backend` creada desde `develop` actualizado (a9e2922), a pedido del desarrollador. Cotejo con Jira: ok (2026-12-26). Especificación delegada en analista-spec.
- 2026-12-26 — analista-spec: `escenarios.md` reescrito con 32 escenarios y 8 dudas, presentadas al desarrollador con resolución propuesta.
- 2026-12-26 — Dudas resueltas. Se vuelve a delegar en analista-spec para incorporar las decisiones; arranca el plan.
- 2026-12-26 — Plan aprobado. La HU-20 se mudó a un worktree (`../Torneria-Castro-SRL-worktrees/DTC-8`); la verificación del back va por turnos y esta carpeta monta el contenedor. Se lanza el autor-tests y arranca el paso 1.
- 2026-12-26 — Paso 1 hecho: `QuoteRequest.dismiss`, motivo en `StatusChange`, `QuoteRequestNotDismissable` y variante `DISMISSAL` de `QuoteRequestClosed`, con specs (rojo observado antes de implementar). Se regeneró el cliente de Prisma, que estaba viejo tras el pull. Verificación rápida en verde (2140/2140). El autor-tests dejó `dismiss-quotation-request.int.spec.ts` (15 `it`), que compila y se muestra en el paso 6.
- 2026-12-26 — Paso 2 hecho: `QuotationRepository.findByRequest` (Prisma y memoria) y `DismissQuoteRequest` con su spec (rojo observado). Verificación rápida en verde (2145/2145).
- 2026-12-26 — Paso 4 hecho: el repositorio de la solicitud guarda `reason` en el historial. Sin spec unitario (mockearía Prisma); lo cubre el test de integración, todavía sin correr. Verificación rápida en verde.
- 2026-12-27 — Pasos 1, 2 y 4 commiteados (un commit por paso, a pedido del desarrollador; regla desde ahora). Paso 5 hecho: DTO, ruta `POST /quotation-requests/:requestId/dismissal`, filtro y módulo, con specs (rojo observado). Verificación rápida en verde (2156/2156).
- 2026-12-27 — Paso 5 commiteado. Paso 6: `dismiss-quotation-request.int.spec.ts` del autor-tests (15 `it`) mostrado; compila con la verificación rápida, sin ejecutarse todavía.
- 2026-12-27 — Paso 7 sin cerrar: `verificar.mjs` da verde en tsc, lint, formato (tras Prettier en 2 specs) y unitarios 2156/2156, pero la integración completa supera el límite de 10 min de `scripts/lib/docker.mjs` y se corta. El spec de la HU corrido aparte, con `npm run test:int`: 16/16. El resto de la integración NO está verificado. Revisión de Gentle AI salteada por el desarrollador.
- 2026-12-27 — Paso 7 hecho, a pedido del desarrollador con la integración corrida por fuera de `verificar.mjs`: copia de `backend/` dentro del contenedor y `npm run test:int:all`, 1014/1014 en 405 s. El resto (tsc, lint, formato, unitarios 2156/2156, fronteras) en verde. No quedó marca de verificación completa. Pendiente aparte: `verificar.mjs` corta la integración a los 10 min leyendo `backend/` desde Windows.
- 2026-12-27 — Paso 8 hecho: `docs/arquitectura/backend.md` (estado de `quoting` y filtro de errores). `docs/testing/pruebas-backend.md` y `backend/test/README.md` sin cambios: la HU no agregó helpers ni convenciones. Regla del desarrollador: la integración se corre desde una copia dentro del contenedor.
- 2026-12-27 — Paso 9: el revisor-hu pide cambios en 1 punto (2): una emisión simultánea puede perderse al desestimar. Se propone el paso 10.
- 2026-12-27 — Paso 10 hecho: `QuotationRepository.deleteDraft` (borra solo si sigue en borrador) y `DismissQuoteRequest` reevalúa y revierte si no borró. Test de la emisión simultánea (rojo observado). Verificación rápida 2157/2157. Falta repetir 7 y 9.
- 2026-12-27 — Paso 7 repetido tras la corrección: tsc, lint, formato, unitarios 2157/2157 y fronteras en verde; integración 1014/1014 en 382 s desde la copia en el contenedor.
- 2026-12-27 — Re-revisión del punto 2: veredicto del revisor-hu "Lista para cerrar".
- 2026-12-27 — Cierre de la HU en el backend.
