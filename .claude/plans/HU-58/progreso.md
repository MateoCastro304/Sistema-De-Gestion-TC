# Progreso — HU-58 Fix de fábricas: código, condición de pago, baja y reactivación (CU-58 a CU-61)

Estado: cerrada (parte 1 de 3), pendiente de commit del desarrollador
Plan aprobado: sí (2026-12-07)
Rama: fix/code-factories
HU: `docs/dominio/historias-de-usuario/sprint3/fix-fabricas-codigo-condicion-de-pago-y-baja.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

## Pasos

Parte 1 de 3 del trabajo pedido (2: tabla `status`; 3: seed mínima + `populate`). Un paso por vez, con commit del desarrollador al cerrar la parte.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Documentación normativa (autorizada): fix, contrato §3.9/§3.10/catálogo/D-68/D-69/D-81, HU-61, HU-04, CU-60, matrices de permisos, `inconsistencias-documentales.md` | `docs/dominio/**`, `docs/api-contract/API_CONTRACT_SPRINT_3.md` | relectura cruzada contra `escenarios.md` | ✅ | |
| 2 | Dominio de fábrica: `FactoryCode`, CUIT opcional, `Factory` (baja con datos, reactivación), errores con `code` + specs | `core/domain/value-objects/**`, `entities/factory*`, `errors/**` | `verificar.mjs --rapido` | ✅ | |
| 3 | Dominio de encargado: baja con fecha, motivo y responsable, reactivación por cascada + specs | `core/domain/entities/manager*` | `verificar.mjs --rapido` | ✅ | |
| 4 | Puertos y casos de uso de fábrica (alta con reactivación, modificar, consultar, listar, baja en cascada) + specs con fakes | `core/domain/ports/**`, `core/application/use-cases/*factory*`, `persistence/in-memory/**` | `verificar.mjs --rapido` | ✅ | |
| 5 | Casos de uso de encargado (alta/modificación rechazadas en fábrica de baja, baja con datos, listado con resumen de fábrica) + specs | `core/application/use-cases/*manager*`, puertos, in-memory | `verificar.mjs --rapido` | ✅ | |
| 6 | Esquema: `schema.prisma` → el desarrollador corre `make migrate-create` y `make migrate-dev` (SQL manual: CHECK del código) + ajuste mínimo de `prisma/seed.ts` para que compile | `backend/prisma/schema.prisma`, migración nueva, `backend/prisma/seed.ts` | migraciones al día (`init.mjs`) | ✅ | |
| 7 | Persistencia: repositorios Prisma de fábrica y encargado, transacción, ACL de cotizaciones bloqueantes | `persistence/prisma/**`, `infrastructure/acl/**` | `verificar.mjs --rapido` | ✅ | |
| 8 | HTTP y módulo: DTO, controllers (`DELETE`), permisos EC, filtros con `code`, módulo | `infrastructure/http/**`, `customers.module.ts` | `verificar.mjs --rapido` | ✅ | |
| 9 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ✅ | |
| 10 | Verificación completa | — | `verificar.mjs` | ✅ | |
| 11 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | relectura contra el código | ✅ | |
| 12 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ | |
| 13 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-58/**` | — | ✅ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-07 — Trabajo en 3 partes: (1) fix de fábricas con cambio de esquema, (2) tabla `status` (name, scope) que reemplaza los enums QuoteStatus/QuoteRequestStatus/PreviewStatus (scope: PREVIEW, QUOTE, QUOTE_REQUEST; luego WORK_ORDERS), (3) seed mínima (estados y usuarios) + comando `populate` aparte. Una por vez, con commit del desarrollador entre cada una.
- 2026-12-07 — El EC tiene lectura de fábricas (filtro de cotizaciones, HU-15).
- 2026-12-07 — La baja es `DELETE /factories/{id}` (reemplaza `PATCH …/deactivate`), con motivo OPCIONAL, y se registran fecha y responsable. Se rechaza si hay cotizaciones no finales (`Borrador`, `Cotizado`); el bloqueo por OT queda fuera (no existen). HU-61 esc. 3 fuera.
- 2026-12-07 — Los encargados guardan fecha, motivo y responsable de baja. La baja de la fábrica da de baja a sus encargados activos en una transacción (motivo fijo `FACTORY_DEACTIVATED`).
- 2026-12-07 — Se elimina `POST …/managers/{id}/restore`: no hay reactivación individual de encargados.
- 2026-12-07 — Reactivación automática: `POST /factories` con el CUIT de una fábrica dada de baja la reactiva (200) y reactiva solo a los encargados con motivo `FACTORY_DEACTIVATED` y misma fecha de baja que la fábrica. Sin CUIT, nunca se reactiva.
- 2026-12-07 — "Ok a todo" a las propuestas del analista: 409 por cotizaciones `FACTORY_HAS_ACTIVE_QUOTATIONS` (mensaje "No es posible dar de baja el cliente: tiene N cotizaciones en curso", `blockingQuotations` con `id` y `number`); baja individual de encargado con `reason` opcional (255); largos 100/200/200/255 ("Hasta N caracteres"); `FACTORY_NAME_TAKEN` "Ya existe una fábrica activa con ese nombre" (`legalName`); rubro inválido "Elegí un rubro activo"; PATCH vacío "Indicá al menos un dato para modificar"; `reason` vacío = sin motivo; orden 404 → `FACTORY_INACTIVE` → 400 → 409; reactivación con `address`/`paymentTerms` omitidos → `null`; al reactivar se limpian los datos de baja de la fábrica y de los encargados reactivados, y esos datos no viajan en la API; código distinto en reactivación → `409 FACTORY_CODE_TAKEN` "El código no coincide con el de la fábrica dada de baja"; `code` obligatorio en el `POST`; rutas eliminadas → 404; falla a medias → rollback total y 500.
- 2026-12-07 — Antes de arrancar, actualizar la documentación (paso 1 del plan).

## Pendientes

- ADR-014: `quote`/`quote_request` son de `quoting`, que todavía no existe. `FactoryActiveQuotationsAdapter` (`customers/infrastructure/acl/`) las lee de solo lectura hasta que haya un caso de uso exportado; se reemplaza en la parte 2 (tabla `status`).
- **Revisión (`revision.md`) — decisiones del desarrollador:**
  1. Migraciones: `fix_factories` agrega `code NOT NULL` sin rellenar y el índice único total del CUIT falla si hay CUIT repetidos. Solo es seguro si ningún entorno con datos la aplica (dev y test se recrean con seed).
  2. Cobertura de tests: escenarios sin test propio y comparaciones flojas (ver `tests.md`, "Cobertura real").
  3. Orden de 400 de forma vs `FACTORY_INACTIVE` con cuerpo inválido (escenarios 77 y 98): hoy el pipe responde 400 primero.
  4. `route inventory: 401 …` (ECONNRESET en `authorization.int.spec.ts`): falla también sin las rutas de customers; confirmar contra `develop`.
  5. Ejemplos de CUIT inválido en el contrato (líneas ~2900 y ~2947): proponer `30-71234567-1`.
  6. Cosmético: códigos de la seed no se corresponden con los nombres (la seed se rehace en la parte 3).

## Bitácora

- 2026-12-07 — escenarios.md (130) escrito por analista-spec; dudas resueltas con el desarrollador.
- 2026-12-07 — Paso 1 hecho: contrato (§3.9, §3.10, catálogo, 7.x, D-68/D-69/D-96), fix, HU-61, HU-04, RN01, CU-58..61, matrices de permisos y DOC-18. Autor-tests lanzado en segundo plano.

- 2026-12-07 — Pasos 7–9 escritos: repos Prisma (búsqueda con `immutable_unaccent`), ACL de cotizaciones, HTTP (`DELETE`, permisos `factory:read`/`customer:read` para EC), filtro tipado, módulo, `ManagerValidationError`. `verificar.mjs --rapido` en verde; completo: tsc, lint, formato y 791 unitarios en verde, integración 381/418 (37 fallan por `immutable_unaccent` inexistente).
- 2026-12-07 — Revisión: corregidos 500 por mail mal formado en `PATCH` de encargado y por rubro ≤ 0; `code: null` o `""` en `PATCH /factories` ahora responde 400. Docs descriptivas ajustadas.
- 2026-12-07 — Cierre acordado con el desarrollador: se deja la cobertura de tests tal como está (ver `tests.md`, "Cobertura real"). Integración 417/418; el fallo `route inventory` queda sin confirmar contra `develop`. Siguiente: commit y parte 2 (tabla `status`).
