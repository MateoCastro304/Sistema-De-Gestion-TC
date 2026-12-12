# Revisión — HU-14 Registrar Cotización

Escrito por: revisor-hu · 2026-12-08 (segunda revisión, después de los pasos 10 a 13)
Archivos revisados: los 22 modificados de `git diff --name-only HEAD` y los no versionados de `backend/`
(4 casos de uso y sus specs, `quote-request.entity` y su spec, `quotation-general-data.vo` y su spec, 4 errores,
puerto y repositorios en memoria y Prisma de la solicitud, `quote-request-prisma.mapper`, 2 DTO,
`infrastructure/persistence/in-memory/quotation-details.ts`, 6 `*.int.spec.ts`, `test/shared/contract/quotation.ts`,
`factories/clock.factory.ts`, `factories/quote-request.factory.ts`).

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --archivos` (28 archivos de `backend/src`): "sin violaciones nuevas". Escribe `quote`, `quote_request` (`prisma-quote-request.repository.ts:22`, `:37`), `quote_item` y, en cascada, `quoted_item_file`: todas de `quoting` (`014-subsistemas.md:55`). Las piezas (`part`, de `customers`) se borran por el puerto `PartDirectory` (`delete-quotation.use-case.ts:38`) con su adaptador ACL. |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | Lo marcado en la revisión anterior está corregido: el apoyo de los specs pasó a `infrastructure/persistence/in-memory/quotation-details.ts:5` (anatomía, `docs/arquitectura/backend.md:92`) e `isMissing` es método estático privado de `GeneralDataRules` (`quotation-general-data.vo.ts:14`). Transiciones en la entidad: `Quotation.modifyGeneralData`/`issue`/`assertDeletable` (`quotation.entity.ts:154`, `:169`, `:183`) y `QuoteRequest.assertOpen`/`openQuotation`/`releaseQuotation` (`quote-request.entity.ts:28`, `:35`, `:43`). Constructores privados, `reconstruct` y sin setters. Errores con `code` del catálogo y `message` en español (`quotation-request-closed.error.ts:5-8`, `quotation-without-items.error.ts:5-8`, `payment-terms-required.error.ts:5-8`). Filtro tipado con los códigos nuevos (`quoting-domain-error.filter.ts:16-25`). Controller delgado (`quotations.controller.ts:34-79`). Reloj por `ClockPort` (`issue-quotation.use-case.ts:22`). Las transacciones no llaman a servicios externos (`create-quotation.use-case.ts:38-54`, `delete-quotation.use-case.ts:34-43`). Nombres de archivo según la tabla. |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ✅ | Status, `error`, `code` y `details` coinciden con `escenarios.md:93-112` y con el contrato (`API_CONTRACT_SPRINT_3.md:3855-3879`). Forma del recurso con `Object.keys().sort()` (`test/shared/contract/quotation.ts:44-52`). Orden: `PATCH` sigue `rules/backend.md:84` (forma en el pipe → 403 → 404 → 409 → contenido, `quotation.entity.ts:155-161`), y la conciliación con la decisión 6 quedó registrada y aprobada (`progreso.md:67-68`). `issue`: 404 → 409 → 422 de ítems → 422 de pago (`issue-quotation.use-case.ts:18-22`, `quotation.entity.ts:170-176`). `DELETE`: 404 → 409 antes de abrir la transacción (`delete-quotation.use-case.ts:24-28`). Rechazo sin escritura: todos los chequeos van antes de la primera escritura; en la creación el número se reserva dentro de la transacción y se revierte si falla (`create-quotation.use-case.ts:38-40`). |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | "Eliminar en `Cotizado`" → `Quotation.assertDeletable` (`quotation.entity.ts:183-185`). "Crear sobre `Concretada`/`Desestimada`" → `QuoteRequest.assertOpen` (`quote-request.entity.ts:28-32`). Emisión fuera de `Borrador` (C4, `06-maquinas-de-estado.md:45`) → `assertDraft` en `issue` (`quotation.entity.ts:170`). Lo que toca la HU de `06-maquinas-de-estado.md:56-63` queda cubierto. |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | Corregido lo anterior: `details` exacto con `toEqual` en todos los `400` (`quotations.int.spec.ts:191`, `:213`, `:223`; `modify-quotation.int.spec.ts:86-88`, `:98-103`, `:122`, `:143`; `quotation-guards.int.spec.ts:57-59`; `get-quotation.int.spec.ts:208-210`), vía `expectErrorCode` (`test/shared/contract/errors.ts:18-19`). Ya no se repite la emisión de la entidad en el spec del caso de uso (`issue-quotation.use-case.spec.ts:15-37` solo mira el reloj, el feriado y el 404). Base sin cambios después de cada error con `snapshotQuotationState` (incluye las solicitudes, `quote-request.factory.ts:104-108`). Límites: como mucho 3 `describe` y 4 `it` por archivo de integración; sin etiquetas de CU en los nombres; reloj fijo con `CLOCK_OVERRIDE` y `FakeClock`. Ningún test fija un desvío. Conteo real (un `it.each` cuenta 1): **U 55** (QE 16, QR 9, VO 11, casos de uso 18, detalle 1) · **I 32** (INT-C 7, INT-M 6, INT-G 5, INT-D 3, INT-I 4, INT-R 7). |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | Los 39 escenarios (con sus variantes a-k) están en `tests.md:19-83`, con test, "sin test" con motivo o cita. Abreviaturas corregidas (`tests.md:6-11`) y coinciden con los archivos reales. Citas "ya cubierto" comprobadas: 3 → `quotations.int.spec.ts:66`; 11k → `quotations.int.spec.ts:192-193`, `:214`, `:226`; 15 → `get-quotation.int.spec.ts:36`; 29 → `quotations.int.spec.ts:48`; 30 → `quotations.int.spec.ts:55-57`, `:80`. Los del `GET` (33, 34, 35, 37, 38, 39) ahora tienen test: `get-quotation.int.spec.ts:202`, `:214`, `:275`, `:296`, `:285`, `:311`. |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `git diff HEAD -- .claude/hooks/desvios-conocidos.json` vacío; sin filas nuevas en "Desvíos conocidos". Sin funciones sueltas nuevas que decidan reglas (`isMissing` corregido). El `if` sobre `countItemsUsingPart` de `delete-quotation.use-case.ts:37` repite el molde de `remove-quote-item.use-case.ts:28`, que ya está en `HEAD`. |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | No se tocó `schema.prisma` ni `prisma/migrations/`. |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | `git diff HEAD -- docs/` solo toca la descriptiva: `docs/arquitectura/backend.md:68` (estado de `quoting`) y `docs/testing/pruebas-backend.md:65`, `:72` (reloj de prueba y repositorios en memoria de `QuotingWorld`); `backend/test/README.md:33` (`CLOCK_OVERRIDE`). Sin bitácora ni filas nuevas de desvíos. La normativa no se editó; la línea `06-maquinas-de-estado.md:17` se reportó sin editarla (`progreso.md:44`, `:65`). |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

**Observaciones (no cuentan para el veredicto):**

- `backend/package-lock.json` sigue con cambios sin que cambie `package.json` y no figura en ningún paso del plan.
  Conviene descartarlo o que el desarrollador lo apruebe antes de commitear.
- `progreso.md:68` dice "conciliado con la decisión 6 (ver Decisiones)", pero la conciliación figura solo en la
  bitácora (`progreso.md:67`), no en "Decisiones del desarrollador" (`:41-46`). Conviene sumarla ahí al cerrar.
- `GeneralData` valida con `of` y `Quotation` arma el alta con `draft`, en vez de `create` (`rules/backend.md:66-68`).
  Sigue el molde que ya existe en el subsistema (`money.vo.ts:8`), por eso no se marca.
- Carrera posible entre eliminar el último borrador y crear otro sobre la misma solicitud: `DeleteQuotation` cuenta
  las cotizaciones dentro de su transacción y guarda el estado de la solicitud leído afuera
  (`delete-quotation.use-case.ts:29`, `:41-42`); si la creación se confirma en el medio, la solicitud puede quedar
  `PENDING` con una cotización. No es un escenario de la HU.
- C3 dispara `evaluarCierre()` (T5) al eliminar un borrador (`06-maquinas-de-estado.md:44`), y
  `QuoteRequest.releaseQuotation` solo hace T4. Hoy no se puede llegar a esa situación sin la adjudicación (CU-23).
- `backend/test/README.md:28` lista solo `envelopes.ts` en `shared/contract/` y `:43` dice "Hoy todos son por
  recurso", aunque ya hay archivos por caso de uso (los nuevos y `register-quote-item.int.spec.ts`, que ya estaba).
  Puede ajustarse en una HU de documentación.

**Veredicto:** lista para cerrar
