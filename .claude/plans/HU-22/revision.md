# Revisión — HU-22 Verificar validez de oferta de cotización

Escrito por: revisor-hu · 2026-12-21
Archivos revisados: la salida de `git diff --name-only origin/develop` (29 archivos: 18 de `backend/src/subsystems/quoting/`,
5 de `backend/test/`, 3 de `docs/` y 3 del plan). No hay archivos sin versionar.

Rutas relativas a `backend/src/subsystems/quoting/` salvo indicación. `INT` =
`backend/test/modules/quoting/expire-overdue-quotations.int.spec.ts`.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --todo`: sin violaciones nuevas en 447 archivos. Se escriben `quote`, `quote_request`, `quote_status_change` y `quote_request_status_change`, las cuatro de `quoting` (`docs/decisiones/014-subsistemas.md:55`). No usa otros subsistemas |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | La decisión de vencer está en `Quotation.expire()` y la de cerrar en `QuoteRequest.evaluateClosure()`; el caso de uso solo coordina. `StatusChange` es un objeto de valor con constructor privado, getters y `equals`. Fecha e instante salen de `ClockPort` en el caso de uso. Una transacción por cotización, sin llamadas externas. Escrituras condicionales en los dos repositorios (`updateMany` con `id` y estado de partida). El `Logger` en el caso de uso sigue el precedente de `purge-unconfirmed-files.use-case.ts:19` y lo pide el ADR-025, punto 8. DTO y controller: no aplica |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ✅ | Sin endpoint, así que no hay status, `code` ni orden de chequeos. Cumple §Procesos programados (contrato:7752-7794): 00:05 con zona explícita, idempotente, recupera omitidos (`expires_at < hoy`), aísla cada registro, historial sin usuario y cierre de la solicitud. Si algo falla, la transacción revierte todo lo de esa cotización |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | C6 y C7 (`06-maquinas-de-estado.md:48-49`) en `Quotation.expire()`: solo desde `QUOTED` y con vencimiento anterior al día. T5 (`:105`) en `QuoteRequest.evaluateClosure()`: solo desde `IN_QUOTATION`. Devuelven `null` en lugar de lanzar: es un control que evalúa, no un pedido del usuario, y la entidad queda como estaba |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | Conteo real por lectura: 27 unitarios y 13 casos de integración (67/33). `INT`: 5 `describe`, el mayor con 4 `it`. Historial comparado con `toEqual` completo; "sin cambios" comparado con una foto de las cuatro tablas. Reloj fijo. Sin etiquetas de CU ni tests que fijen un desvío |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | Están los 24. Citas "ya cubierto" comprobadas: 2, 14, 15, 16 y 19 (el spec del caso de uso verifica el log de la cotización que falla). El 22 no tiene test y dice por qué: ningún endpoint expone `history`; los datos los fijan el 5 y el 21 |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `desvios-conocidos.json` y la tabla "Desvíos conocidos" de `backend.md`, sin cambios |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | No se tocó `backend/prisma/` |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | `backend.md` (§Tareas programadas y estado de `quoting`), `pruebas-backend.md` y `backend/test/README.md` coinciden con el código. La única normativa editada es el ADR-025, autorizada en `progreso.md:46`; el texto coincide con el scheduler y con el `env_file` de los compose de dev, prod y test |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Observaciones (no bloquean)

- El comentario de `backend/src/app.module.ts:21` nombra solo la limpieza de `files` como tarea programada. Ya está anotado en `progreso.md` (paso 7).
- El ADR-025 sigue en estado "Propuesta" con su primera implementación hecha. Pasarlo a aceptado es una decisión del equipo.
- El ADR-025 no figura en la tabla "Decisiones relevantes" de `docs/arquitectura/backend.md`, aunque §Tareas programadas sí lo enlaza.
- `fronteras.mjs` avisa que hay entradas de `customers` en la línea base que ya no hacen falta. Es ajeno a esta HU.

No se corrieron los tests en esta revisión: el resultado de `verificar.mjs` es el que figura en `progreso.md` (paso 6).

**Veredicto:** lista para cerrar
