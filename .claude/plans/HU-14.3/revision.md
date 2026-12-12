# Revisión — HU-14.3 Aplicar condiciones comerciales

Escrito por: revisor-hu · 2026-12-08 (segunda pasada, después de las correcciones de los puntos 2 y 6)
Archivos revisados: `quoting/core/domain/value-objects/commercial-conditions.vo(.spec).ts`,
`quoting/core/domain/entities/quotation.entity(.spec).ts`, `quoting/core/domain/entities/quote-item.entity.ts`,
`quoting/core/domain/errors/quotation-without-items.error.ts`,
`quoting/core/application/use-cases/apply-commercial-conditions.use-case(.spec).ts`,
`quoting/infrastructure/http/controllers/commercial-conditions.controller.ts`,
`quoting/infrastructure/http/dto/apply-commercial-conditions.request.dto.ts`,
`quoting/infrastructure/http/filters/quoting-domain-error.filter.ts`,
`quoting/infrastructure/persistence/in-memory/quotation.repository.ts`,
`quoting/infrastructure/persistence/prisma/quotation-prisma.mapper.ts`, `quoting/infrastructure/quoting.module.ts`,
`backend/test/modules/quoting/apply-commercial-conditions.int.spec.ts`, `docs/arquitectura/backend.md`.
(Los demás `M` de `git status` — `config/`, `health/`, `shared/domain/`, `test/shared/` — no aparecen en
`git diff HEAD --stat`: solo finales de línea, como dice `progreso.md:57`.)

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --archivos` (11 archivos): "sin violaciones nuevas". Solo se escriben columnas de `quote` y `quote_item` (`quotation-prisma.mapper.ts:190-200`), tablas de `quoting`. Sin llamadas a otros subsistemas |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | Corregido lo de la primera pasada: el controller traduce el cuerpo a un objeto plano (`commercial-conditions.controller.ts:26-38`) y el tipo de entrada `ApplyCommercialConditionsInput` se exporta desde el archivo del caso de uso (`apply-commercial-conditions.use-case.ts:7-10`), como pide `docs/arquitectura/backend.md:149`. Reglas en el VO (`commercial-conditions.vo.ts:32-123`) y en `Quotation.applyCommercialConditions` (`quotation.entity.ts:109-125`); el caso de uso solo crea el VO, busca, invoca y persiste, sin `if` de negocio salvo el 404. VO con constructor privado, `create`, getters y `equals`; `reconstruct` de `Quotation` extendido sin setters públicos. `QUOTATION_WITHOUT_ITEMS` con mensaje en español y 422 en el filtro (`quoting-domain-error.filter.ts:28,66`). Transacción sin llamadas externas (`use-case.ts:31-33`); sin reloj; nombres de archivo según la tabla. Observación (no ❌): `QuoteItem.applyDiscount` (`quote-item.entity.ts:280-283`) asigna sin validar; hoy solo lo llama la raíz después de sus chequeos |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ✅ | Orden del contrato (`API_CONTRACT_SPRINT_3.md` "Orden de las validaciones"): guard 401/403 → DTO con `SatisfiesRule` (400 de cuerpo, todos juntos) → `findById` 404 (`use-case.ts:25-28`) → ítem ajeno/repetido (`quotation.entity.ts:110`, `:194-206`) → `assertDraft` 409 → sin ítems 422 (`:111-114`). La única escritura (`use-case.ts:31-33`) va después de todos los chequeos, y la entidad no muta nada antes de ellos. `field` y mensajes coinciden con la tabla del 400; ajeno gana sobre repetido según la decisión de `progreso.md:40`. Forma: `QuotationResponse.from(..., true)`, verificada con `Object.keys().sort()` (`int.spec.ts:170,186`) |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | Solo `DRAFT` admite cargar condiciones (`06-maquinas-de-estado.md` 17, 32): lo rechaza `assertDraft()` dentro de `Quotation.applyCommercialConditions` (`quotation.entity.ts:111`); no hay `if (status …)` en el caso de uso |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | Forma exacta (`int.spec.ts:170,186`), errores con `details` exacto (`expectErrorCode(..., [detail])`), errores sin `details` comprobados (`int.spec.ts:79-82`), base sin cambios con `snapshotQuotingDb` en cada rechazo. Integración: 4 `describe` con 5, 4, 4 y 5 `it`; sin etiquetas de CU. **Conteo real** (`it.each` desplegado): U = 35 (VO 19, entidad 13, caso de uso 3) · I = 33 → 51/49, lejos de la referencia 70/30 (es referencia, no umbral). `tests.md` todavía tiene los estados en ⏳ y la columna "Real" vacía (se completa en el cierre) |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | Los 63 escenarios están ubicados y ninguno se reescribió. Corregido lo de la primera pasada: el 62 ahora tiene su test (`quotation.entity.spec.ts:279-283`, borrador sin ítems + descuento de ítem → `itemDiscounts[0].itemId` / "El ítem no es de esta cotización."), y el 63 lo cubre `:272-277`. Muestra de citas "ya cubierto": 30 → "reemplaza todo" (`quotation.entity.spec.ts:221-240`) ✅; 40 → integración "registra…" con EC (`int.spec.ts:158`) ✅; 2-3 → la sugerencia es del cliente ✅. Observación (no ❌): 13 prueba 0,01/99,99 solo en la seña (`vo.spec.ts:99-101`) y 35, 47 y 49 cubren un solo campo cada uno; usan la misma función que los demás campos |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `git diff HEAD -- .claude/hooks/desvios-conocidos.json` vacío; "Desvíos conocidos" de `backend.md` sin cambios. El desvío de `backend.md:149` señalado en la primera pasada ya no está |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | `git diff HEAD -- backend/prisma` vacío; las columnas `paymentTerms` y `generalDiscountReason` ya existían |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | `docs/arquitectura/backend.md:68` agrega "condiciones comerciales" al estado de `quoting`, sin bitácora. `git diff HEAD -- docs/` no toca `docs/dominio/`, `docs/decisiones/` ni `docs/api-contract/`. Sin helpers de test nuevos que pidan actualizar `backend/test/README.md` |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

**Veredicto:** lista para cerrar
