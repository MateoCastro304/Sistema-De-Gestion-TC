# Revisión — HU-17 Registrar Ítem a partir de Cotización Anterior

Escrito por: revisor-hu · 2026-12-22 (vuelta 2)
Archivos revisados (`git diff e8e9d11 HEAD` más lo sin commitear):
`quoting/core/domain/entities/{quote-item.entity.ts, quote-item.entity.spec.ts, quotation.entity.spec.ts}`,
`quoting/core/domain/ports/catalog-directory.port.ts`, `quoting/infrastructure/acl/catalog-directory.adapter.ts`,
`quoting/infrastructure/http/mappers/quotation.response.ts`, `quoting/infrastructure/persistence/in-memory/quoting-world.ts`,
`technical-catalog/core/domain/entities/{material.entity.ts, material.entity.spec.ts}`,
`technical-catalog/infrastructure/persistence/{in-memory/in-memory-material.repository.ts, prisma/material-prisma.mapper.ts}`,
`backend/test/modules/quoting/quote-item-as-base.int.spec.ts`, `backend/test/shared/factories/{material.factory.ts, supplier-factory.ts}`,
`backend/test/README.md`, `docs/arquitectura/backend.md`, `.claude/plans/HU-17/{escenarios.md, tests.md, progreso.md}`.
Para contrastar las citas de `tests.md` se abrieron además: `register-quote-item.int.spec.ts`,
`register-quote-item-validation.int.spec.ts`, `get-quotation-detail.int.spec.ts`, `quoting-db.ts` (`snapshotQuotingDb`),
`register-quote-item.use-case.ts` y su spec, `modify-quote-item.use-case.ts`, `get-quotation-detail.use-case.ts`,
`quoting-domain-error.filter.spec.ts` y el contrato vigente (L5341-5470, L5922-6007).

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `node .claude/hooks/fronteras.mjs --archivos` (11 archivos de `backend/src`): "sin violaciones nuevas". `material` es de `technical-catalog`: `isActive` se lee en su mapper (`material-prisma.mapper.ts:15`) y llega a `quoting` por el puerto `CatalogDirectory` (`catalog-directory.port.ts:1`) y la ACL que llama al caso de uso exportado `GetMaterialById` (`catalog-directory.adapter.ts:28-34`). Ninguna escritura nueva en tablas ajenas: los `update` de `material`/`supplier` están solo en factories de test (`material.factory.ts:28-30`, `supplier-factory.ts:120-122`). |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | La regla vive en la entidad: `QuoteItem.assertMaterialActive` (`quote-item.entity.ts:461-466`), llamada en `create` (`:151`) y en `modify` solo si llega un `materialId` distinto del actual (`:261-263`). Ningún `if` nuevo en los casos de uso (`register-quote-item.use-case.ts`, `modify-quote-item.use-case.ts` sin cambios). `Material` sin setters; `active` entra por el constructor privado vía `create` (por defecto `true`) y `reconstruct` (`material.entity.ts:43`, `:104`) y `withNameSpelling` lo conserva (`:90`). Error de dominio `QuotingValidationError` (familia validación) con mensaje en español (`:464`). Mapper de respuesta sigue siendo clase (`quotation.response.ts:37-41`, `:68`). DTO, controller y filtros sin cambios. |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ✅ | `material.active` y `supplier.active` en las cuatro partidas del recurso EC (`quotation.response.ts:37-41`, `:68`; contrato L5427, L5430, L5435-5437); `POST`/`PATCH` devuelven la cotización por el mismo mapper. La versión `ERP` no trae partidas (contrato L5416). Material dado de baja → `400 VALIDATION_ERROR`, un solo `details` sobre `material.materialId`, no `404` (contrato L5368-5370; resolución 1, `progreso.md:38`). Orden: `404` → `409` (`assertDraft`) → `400` de contenido (`register-quote-item.use-case.ts:33-51`; `modify-quote-item.use-case.ts:27-45`); la regla nueva corre dentro de `registerItem`/`modifyItem`, después del `409`. Rechazo sin escritura: la pieza y los archivos se escriben dentro de la transacción antes del `400` y se revierten; lo demuestra `snapshotQuotingDb` (incluye `parts` y `files`, `quoting-db.ts:51-67`) en `quote-item-as-base.int.spec.ts:317,324`. Comportamiento previo intacto: `assertSuppliers` sin cambios (`quote-item.entity.ts:469-482`); `modify` sin `material`, o con `material` sin `materialId`, no agrega chequeo (`:261`). Ver I1 a I4 (inconsistencias del contrato, no son ❌ de la implementación). |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ➖ | La HU no agrega ni cambia transiciones; el ítem solo se agrega o modifica en `DRAFT` por el `assertDraft` existente. |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | Conteo real: **U 9** (4 en `material.entity.spec.ts:68-95`; 5 en `quote-item.entity.spec.ts:379, 390, 411, 419, 425`) · **I 11 `it`** (14 casos con el `it.each`), igual a `tests.md:69-70`. Integración: 3 `describe` con 4, 2 y 5 `it` (dentro de 5 × 5). Forma exacta por partida y por `supplier` con `Object.keys().sort()` (`quote-item-as-base.int.spec.ts:160-183`) antes de `toMatchObject`; no fija la ausencia de `components` (`:158-159`). Errores con `details` exacto (`:321-323`, `:339-341`, `:351-353`, `:376-379`) y base sin cambios tras cada error (`:324, 342, 354, 364, 380`). Corrección de `modify`: los tres casos pedidos están (`quote-item.entity.spec.ts:411-416` rechaza otro id dado de baja; `:419-423` permite el mismo id dado de baja con otro campo; `:425-430` sin material o con material sin `materialId`, sin validación). Proveedor dado de baja frente a tipo incorrecto: `:390-403` exige el `field` y que el mensaje **no** contenga "no es de tipo", sin fijar el texto pendiente (`escenarios.md:16`, `:53`); el de tipo incorrecto sí fija "El proveedor no es de tipo Repuesto." (`quote-item-as-base.int.spec.ts:352`, contrato L5941). Sin etiquetas de CU en los nombres. Observación O1 (no bloquea). |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | Los 37 escenarios aparecen en `tests.md:14-54`; `escenarios.md` no cambió desde `3f9210b`. Se abrieron todas las citas: 7 (`quote-item-as-base.int.spec.ts:267` y `:196`), 8 (`quote-item.entity.spec.ts:202`, 15000/10000/115000), 9 (`quote-item-as-base.int.spec.ts:367-381`; `register-quote-item-validation.int.spec.ts:34-36` usa `painting.liters`, como dice la fila), 11 (`get-quotation-detail.int.spec.ts:53`, `:173`), 16/17 sin unitario (`get-quotation-detail.use-case.ts:150-173` solo pasa `ref`/`supplier`), 20 (`get-quotation-detail.int.spec.ts:19-20`, `:132-133`), 23 (`register-quote-item.int.spec.ts:37-59`, `:114`, sin campo de base), 24 (`register-quote-item-validation.int.spec.ts:55-60`), 25 (`get-quotation-detail.int.spec.ts:35`, `:238`), 26 (`get-quotation-detail.int.spec.ts:265-268` y `register-quote-item-validation.int.spec.ts:55`), 27 (`quote-item-as-base.int.spec.ts:357-365`; `get-quotation-detail.int.spec.ts:264`), 28 y 29 (`get-quotation-detail.int.spec.ts:249-257`; `register-quote-item-validation.int.spec.ts:46-51`), 30 (`register-quote-item.use-case.spec.ts:84`, `quoting-domain-error.filter.spec.ts:33`), 31 (`register-quote-item.int.spec.ts:268-274`), 32 (`register-quote-item.int.spec.ts:297-301` y `register-quote-item.use-case.spec.ts:121`), 33 (`quote-item.entity.spec.ts:83-87`), 34 (ahora "—, sin test, con motivo"), 37 (`quote-item-as-base.int.spec.ts:345-355`). Todas se sostienen. |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `git diff e8e9d11 -- .claude/hooks/desvios-conocidos.json`: vacío. "Desvíos conocidos" de `backend.md` sin filas nuevas. Sin desvíos nuevos en el código. La falta de `components` en el ítem es anterior a la rama (dependencia de HU-14.2) y los tests nuevos no la fijan. |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | No se tocó: `git diff e8e9d11 -- backend/prisma` vacío (`Material.isActive` ya existía). |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | `docs/arquitectura/backend.md:68` describe `active` y la regla final (alta rechaza; modificación solo al cambiar a otro `materialId`; conservar el mismo se permite), coherente con `quote-item.entity.ts:261`; `:271` agrega "(con su `active`)" a la dependencia con `technical-catalog`. `backend/test/README.md:31` describe `deactivateMaterial`/`deactivateSupplier`. `docs/testing/pruebas-backend.md` sin cambios (nada quedó viejo). Sin bitácora ni filas nuevas en "Desvíos conocidos". `git diff e8e9d11 -- docs/dominio docs/decisiones docs/api-contract docs/testing`: vacío. |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Hallazgos

Ninguno que bloquee el cierre.

### Observaciones (no bloquean)

| Id | Severidad | Archivo y línea | Evidencia | Escenario | ¿Bloquea el cierre? |
| --- | --- | --- | --- | --- | --- |
| O1 | Baja | `backend/src/subsystems/quoting/core/domain/entities/quote-item.entity.spec.ts:419-423` | "permite conservar el mismo `materialId` dado de baja y modificar otro campo" solo afirma `not.toThrow()`; no comprueba que el `unitPrice` 1 quedó aplicado. El caso que pidió el desarrollador ("permite") está demostrado; aplicar el cambio ya lo prueba `:264-270` con un material activo. | 19 (modificación) | No |
| O2 | Baja | `.claude/plans/HU-17/progreso.md:33-45`, `:69` | La decisión de la opción B para la modificación (validar el material solo si cambia a otro `materialId`) figura solo en la bitácora (`:69`), no en "Decisiones del desarrollador". Conviene asentarla ahí en el paso 9, porque fija la lectura de "con las restricciones del alta" (ver I3). | 19 (modificación) | No |

### Inconsistencias del contrato (se informan, sin corregir ni proponer editar el contrato)

| Id | Contrato | Implementación / fuente | Escenario |
| --- | --- | --- | --- |
| I1 | **Mensaje del proveedor dado de baja.** `API_CONTRACT_SPRINT_4.md:5941` agrupa "Proveedor de otro tipo o dado de baja" bajo un único `message`, "El proveedor no es de tipo Repuesto.". | La resolución 2 (`progreso.md:39`) pide distinguirlos; el código responde "El proveedor está dado de baja." (`quote-item.entity.ts:476`, anterior a la rama). Los tests no fijan ese texto (`quote-item.entity.spec.ts:398-401`; `quote-item-as-base.int.spec.ts:340`). Texto pendiente de definición contractual (`escenarios.md:122`). | 18, 37 |
| I2 | **`field` provisorio del material dado de baja.** El contrato solo dice "`400` sobre ese campo" (L5369-5370) y la tabla de `400` (L5922-5947) no tiene fila para este caso. | El código usa `material.materialId` (`quote-item.entity.ts:14-15`), igual que la fila "Material que no existe" (L5943); el test lo aísla en una constante (`quote-item-as-base.int.spec.ts:19`). Es provisorio (condición 2, `progreso.md:49`); `field` y `message` pendientes (`escenarios.md:121`). | 19 |
| I3 | **"Con las restricciones del alta" en el `PATCH`** (L5997). | La modificación permite conservar un material dado de baja y cambiar otro campo (`quote-item.entity.ts:261`), por decisión del desarrollador (opción B, `progreso.md:69`). El alta sí lo rechaza (`:151`). El contrato no dice si conservar un material ya dado de baja cuenta como "restricción del alta". | 19 (modificación) |
| I4 | **`active` en tercerizados.** L5451-5452 describe `outsourcedProcesses[].supplier` como (`id`, `legalName`); L5435-5437 dice que todas las partidas traen `active`. | La implementación sigue L5435 y la resolución 3 (`progreso.md:40`). | 17 |
| I5 | **`components` en el ítem** (L5352-5353, L5405). | No existe en el backend (HU-14.2, fuera de alcance por la condición 4, `progreso.md:49`); registrado en "Revisión manual" (`tests.md:74`, `:76`). | 1, 4, 5, 35, 36 |

## Alcance y estado de Git

- Sin cambios de esquema, contrato, ADR ni normativa: los diffs de `backend/prisma`, `docs/dominio`, `docs/decisiones`,
  `docs/api-contract` y `docs/testing` contra `e8e9d11` están vacíos. Nada de HU-14.2 en el código (ni `components`,
  ni `ASSEMBLY`/`REPAIR`, ni `effectiveQuantity`).
- `git status --short`: `M .claude/plans/HU-17/progreso.md`, `M .claude/plans/HU-17/tests.md`,
  `M docs/arquitectura/backend.md` (sin commitear: el ajuste de la redacción de la opción B sobre lo commiteado en
  `b6058d3`), `?? .claude/plans/HU-17/revision-vuelta-1.md`, `?? .claude/plans/HU-17/revision.md`.
- `backend/test/README.md` está commiteado en `3591747` (`git log e8e9d11..HEAD -- backend/test/README.md`) y no tiene
  cambios sin commitear.
- La corrección de `modify` y sus tres unitarios están commiteados en `2416fa5`.

**Veredicto:** lista para cerrar
