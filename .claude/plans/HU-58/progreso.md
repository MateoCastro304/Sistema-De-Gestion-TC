# Progreso — HU-58 Fix de fábricas: código, condición de pago, baja y reactivación (CU-58 a CU-61)

Estado: esperando-aprobacion (paso 2)
Plan aprobado: sí (2026-12-07)
Rama: fix/code-factories
HU: `docs/dominio/historias-de-usuario/sprint3/fix-fabricas-codigo-condicion-de-pago-y-baja.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

## Pasos

Parte 1 de 3 del trabajo pedido (2: tabla `status`; 3: seed mínima + `populate`). Un paso por vez, con commit del desarrollador al cerrar la parte.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Documentación normativa (autorizada): fix, contrato §3.9/§3.10/catálogo/D-68/D-69/D-81, HU-61, HU-04, CU-60, matrices de permisos, `inconsistencias-documentales.md` | `docs/dominio/**`, `docs/api-contract/API_CONTRACT_SPRINT_3.md` | relectura cruzada contra `escenarios.md` | ✅ | |
| 2 | Dominio de fábrica: `FactoryCode`, CUIT opcional, `Factory` (baja con datos, reactivación), errores con `code` + specs | `core/domain/value-objects/**`, `entities/factory*`, `errors/**` | `verificar.mjs --rapido` | ⏳ | |
| 3 | Dominio de encargado: baja con fecha, motivo y responsable, reactivación por cascada + specs | `core/domain/entities/manager*` | `verificar.mjs --rapido` | ⏳ | |
| 4 | Puertos y casos de uso de fábrica (alta con reactivación, modificar, consultar, listar, baja en cascada) + specs con fakes | `core/domain/ports/**`, `core/application/use-cases/*factory*`, `persistence/in-memory/**` | `verificar.mjs --rapido` | ⏳ | |
| 5 | Casos de uso de encargado (alta/modificación rechazadas en fábrica de baja, baja con datos, listado con resumen de fábrica) + specs | `core/application/use-cases/*manager*`, puertos, in-memory | `verificar.mjs --rapido` | ⏳ | |
| 6 | Esquema: `schema.prisma` → el desarrollador corre `make migrate-create` y `make migrate-dev` (SQL manual: CHECK del código) + ajuste mínimo de `prisma/seed.ts` para que compile | `backend/prisma/schema.prisma`, migración nueva, `backend/prisma/seed.ts` | migraciones al día (`init.mjs`) | ⏳ | |
| 7 | Persistencia: repositorios Prisma de fábrica y encargado, transacción, ACL de cotizaciones bloqueantes | `persistence/prisma/**`, `infrastructure/acl/**` | `verificar.mjs --rapido` | ⏳ | |
| 8 | HTTP y módulo: DTO, controllers (`DELETE`), permisos EC, filtros con `code`, módulo | `infrastructure/http/**`, `customers.module.ts` | `verificar.mjs --rapido` | ⏳ | |
| 9 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ⏳ | |
| 10 | Verificación completa | — | `verificar.mjs` | ⏳ | |
| 11 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | relectura contra el código | ⏳ | |
| 12 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ⏳ | |
| 13 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-58/**` | — | ⏳ | |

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

- Verificar ADR-014 (dueño de `quote`/`quote_request`) antes del paso 7.

## Bitácora

- 2026-12-07 — escenarios.md (130) escrito por analista-spec; dudas resueltas con el desarrollador.
- 2026-12-07 — Paso 1 hecho: contrato (§3.9, §3.10, catálogo, 7.x, D-68/D-69/D-96), fix, HU-61, HU-04, RN01, CU-58..61, matrices de permisos y DOC-18. Autor-tests lanzado en segundo plano.
