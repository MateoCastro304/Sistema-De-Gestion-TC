# Revisión — HU-62 Registrar Desestimación de Solicitud de Cotización

Escrito por: revisor-hu · 2026-12-27
Archivos revisados: los 19 de `backend/src/subsystems/quoting/` que cambian contra `a9e2922`,
`backend/test/modules/quoting/dismiss-quotation-request.int.spec.ts` y `docs/arquitectura/backend.md`.
La integración y `verificar.mjs` no se corrieron acá: se toma el resultado informado.

`Q` = `backend/src/subsystems/quoting`.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs`: sin violaciones nuevas en 13 archivos. Escribe `quote`, `quote_request` y su historial, que son de `quoting` (`docs/decisiones/014-subsistemas.md:55`); la pieza (de `customers`) se elimina por el puerto `PartDirectory` |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ❌ | Borrado sin condición sobre el estado: ver el detalle. El resto cumple: la guarda está en `QuoteRequest.dismiss` (`Q/core/domain/entities/quote-request.entity.ts:134`), los errores extienden `ConflictError` con su `code`, el DTO es solo sintáctico, el controller es delgado y la fecha sale de `ClockPort` |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ✅ | `200` con el recurso completo (`Q/infrastructure/http/controllers/quotation-requests.controller.ts:58-70`); `409` con `blockingQuotations` (`Q/infrastructure/http/filters/quoting-domain-error.filter.ts:81`); mensajes iguales a los del contrato (L4032-4064). Orden 401/403 → 400 → 404 → 409, el de DEV-3. Las escrituras van después de `dismiss()` (`dismiss-quote-request.use-case.ts:33-55`) y en una transacción |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | Cerrada: `quote-request.entity.ts:135`. Adjudicada o cotizada vigente: `:139-155`. Sin motivo: lo rechaza el DTO. (`06-maquinas-de-estado.md:119-122`) |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | Forma exacta, `details` exacto y base comparada antes y después de cada error. Integración: 4 grupos de situaciones, de hasta 5 `it`. Conteo real: 22 `it` unitarios nuevos y 15 de integración (59/41); en casos ejecutados, 28 y 16 (64/36) |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | 39 de 39. Citas comprobadas: 20 (`create-quotation.use-case.spec.ts:99`), 21 (`request-document-upload.use-case.spec.ts:65`), 38 y 39 (el `ValidationPipe` global corre antes del caso de uso, `backend/src/app.setup.ts:31`) |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `desvios-conocidos.json` y la tabla "Desvíos conocidos", sin cambios |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | Sin cambios en `backend/prisma/` |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | `docs/arquitectura/backend.md:72` y `:406-409` coinciden con el código. `docs/dominio/`, `docs/decisiones/` y `docs/api-contract/`, sin cambios |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Detalle del ❌

**Punto 2 — Desestimar puede eliminar una cotización recién emitida.**

- **Regla:** "Escritura en un paso cuando dos pedidos simultáneos pueden ganar los dos: `WHERE` condicional o
  restricción en la base, y el repositorio devuelve si escribió" (`.claude/rules/backend.md:93`). Además,
  eliminar en `Cotizado` es ilegal (`docs/dominio/06-maquinas-de-estado.md:62`) y una cotizada vigente impide
  desestimar (`:120`).
- **Código:** `dismiss-quote-request.use-case.ts:32` lee las cotizaciones y `:46-49` elimina las que leyó como
  borrador. El borrado filtra solo por id (`Q/infrastructure/persistence/prisma/prisma-quotation.repository.ts:75-77`).
- **Por qué el bloqueo no alcanza:** se bloquea la fila de la solicitud, pero `IssueQuotation` no la bloquea ni
  abre una transacción que la incluya (`Q/core/application/use-cases/quote/issue-quotation.use-case.ts:18-26`).
  La transacción usa el aislamiento por defecto
  (`backend/src/shared/infrastructure/prisma/prisma-transaction-manager.ts:20`).
- **Secuencia:** la desestimación lee COT-123-1 en `DRAFT`; otro EC la emite y recibe `200`; la desestimación la
  borra y cierra la solicitud. Los dos pedidos ganan y se pierde una oferta emitida.
- **Qué tiene que cumplir:** el borrado escribe solo si la cotización sigue en borrador e informa si escribió; si
  no escribió, la desestimación se revierte entera. Falta un test que lo demuestre.
- **Alcance de la evidencia:** sale de leer el código; no se reprodujo. La ventana es corta.

## Observaciones (no cuentan como ❌)

- `DeleteQuotation` tiene la misma ventana desde antes (`delete-quotation.use-case.ts:26-39`): está fuera de la HU,
  aunque usa el mismo método del repositorio.
- `docs/arquitectura/backend.md:443-445` dice que los repositorios solo borran filas de `files` e `identity`, y no
  nombra los borradores de cotización. Ya era así antes de la HU (`DeleteQuotation`).
- El contrato se contradice: `API_CONTRACT_SPRINT_4.md:4011-4013` todavía registra los números de los borradores
  eliminados, contra `:3538` y D-127 (`:8479`). El código sigue D-127. Ya está anotado en `escenarios.md`.
- En `tests.md` falta completar la columna "Real" del conteo (paso 10).

**Veredicto:** requiere cambios: 1 punto (2)
