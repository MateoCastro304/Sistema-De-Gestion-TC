# Revisión — HU-62 Registrar Desestimación de Solicitud de Cotización

Escrito por: revisor-hu · 2026-12-27 (segunda vuelta, limitada al punto 2, sobre `ab8ba5f`)
Archivos revisados: en la primera vuelta, los 19 de `backend/src/subsystems/quoting/` que cambian contra `a9e2922`,
`backend/test/modules/quoting/dismiss-quotation-request.int.spec.ts` y `docs/arquitectura/backend.md`. En la segunda,
solo `git diff edee548 ab8ba5f -- backend/` (5 archivos).
La integración y `verificar.mjs` no se corrieron acá: se toma el resultado informado (unitarios 2157/2157,
integración 1014/1014, tsc, lint, formato y fronteras en verde).

`Q` = `backend/src/subsystems/quoting`. Salvo en el punto 2, las líneas citadas son las de la primera vuelta.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs`: sin violaciones nuevas en 13 archivos. Escribe `quote`, `quote_request` y su historial, que son de `quoting` (`docs/decisiones/014-subsistemas.md:55`); la pieza (de `customers`) se elimina por el puerto `PartDirectory` |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | Corregido en `ab8ba5f`: ver el detalle. El resto ya cumplía: la guarda está en `QuoteRequest.dismiss` (`Q/core/domain/entities/quote-request.entity.ts:134`), los errores extienden `ConflictError` con su `code`, el DTO es solo sintáctico, el controller es delgado y la fecha sale de `ClockPort` |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ✅ | `200` con el recurso completo (`Q/infrastructure/http/controllers/quotation-requests.controller.ts:58-70`); `409` con `blockingQuotations` (`Q/infrastructure/http/filters/quoting-domain-error.filter.ts:81`); mensajes iguales a los del contrato (L4032-4064). Orden 401/403 → 400 → 404 → 409, el de DEV-3. Todo en una transacción: un rechazo no deja nada escrito |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | Cerrada: `quote-request.entity.ts:135`. Adjudicada o cotizada vigente: `:139-155`. Sin motivo: lo rechaza el DTO. (`06-maquinas-de-estado.md:119-122`) |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | Forma exacta, `details` exacto y base comparada antes y después de cada error. Integración: 4 grupos de situaciones, de hasta 5 `it`. Conteo real: 23 `it` unitarios nuevos y 15 de integración (61/39); en casos ejecutados, 29 y 16 (64/36) |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | 39 de 39. Citas comprobadas: 20 (`create-quotation.use-case.spec.ts:99`), 21 (`request-document-upload.use-case.spec.ts:65`), 38 y 39 (el `ValidationPipe` global corre antes del caso de uso, `backend/src/app.setup.ts:31`) |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `desvios-conocidos.json` y la tabla "Desvíos conocidos", sin cambios |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | Sin cambios en `backend/prisma/` |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | `docs/arquitectura/backend.md:72` y `:406-409` coinciden con el código. `docs/dominio/`, `docs/decisiones/` y `docs/api-contract/`, sin cambios |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Detalle del punto 2 (resuelto)

**Lo que se había marcado:** la desestimación borraba por id las cotizaciones leídas como borrador, y podía eliminar
una que otro pedido emitiera en el medio (`.claude/rules/backend.md:93`; `06-maquinas-de-estado.md:62` y `:120`).

**Cómo quedó:**

- `PrismaQuotationRepository.deleteDraft` pone el estado en el `WHERE` del borrado e informa si borró. Con el
  aislamiento por defecto, la base espera a la otra transacción y vuelve a evaluar la condición.
- Si no borró, `DismissQuoteRequest` vuelve a leer las cotizaciones y a evaluar `dismiss()`: la recién emitida está
  vigente, así que la entidad rechaza con `QUOTATION_REQUEST_NOT_DISMISSABLE` y se revierte todo, también los
  borradores ya borrados. La regla sigue en la entidad.
- En el orden inverso (se desestima antes de que termine la emisión), la emisión falla al actualizar una cotización
  que ya no existe: no ganan los dos pedidos.
- Lo demuestra el test "si emiten un borrador mientras se desestima, no lo elimina y rechaza el pedido"
  (`dismiss-quote-request.use-case.spec.ts:88`), con el repositorio en memoria. La concurrencia contra PostgreSQL no
  tiene test propio: se comprobó leyendo el código.

## Observaciones (no cuentan como ❌)

- `DeleteQuotation` tiene la misma ventana desde antes (`delete-quotation.use-case.ts:26-39`) y sigue usando `delete`:
  está fuera de la HU. `deleteDraft` serviría para corregirla en una tarea aparte.
- `docs/arquitectura/backend.md:443-445` dice que los repositorios solo borran filas de `files` e `identity`, y no
  nombra los borradores de cotización. Ya era así antes de la HU (`DeleteQuotation`).
- El contrato se contradice: `API_CONTRACT_SPRINT_4.md:4011-4013` todavía registra los números de los borradores
  eliminados, contra `:3538` y D-127 (`:8479`). El código sigue D-127. Ya está anotado en `escenarios.md`.
- En `tests.md` falta completar la columna "Real" del conteo (paso 10).

**Veredicto:** lista para cerrar
