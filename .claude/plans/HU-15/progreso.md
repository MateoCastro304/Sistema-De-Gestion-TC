# Progreso — HU-15 Consultar Cotizaciones

Estado: cerrada
Plan aprobado: sí (2026-12-08)
Rama: feature/us15-list-quotations
HU: `docs/dominio/historias-de-usuario/sprint3/hu-15-consultar-cotizaciones.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Sin cambio de esquema (se quita el paso de migración).

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | customers: caso de uso `FindPartIdsByText` y `PartRepository.findIdsByText` (en memoria y Prisma) + spec | `backend/src/subsystems/customers/core/domain/ports/part.repository.ts`, `backend/src/subsystems/customers/core/application/use-cases/find-part-ids-by-text.use-case.ts`, `backend/src/subsystems/customers/infrastructure/persistence/**/part*` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 2 | quoting: puertos `QuotationListReader`, `PartDirectory.findIdsByText`; casos de uso `ListQuotations` (valida rango de fechas y `managerId` sin `factoryId`) y `ListQuotationResponsibles` + specs; fakes en memoria | `backend/src/subsystems/quoting/core/domain/ports/**`, `backend/src/subsystems/quoting/core/application/use-cases/**`, `backend/src/subsystems/quoting/infrastructure/persistence/in-memory/**` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 3 | Persistencia: lector Prisma de la lista (filtros, orden, paginado, `itemCount`, `finalPrice`) y de responsables | `backend/src/subsystems/quoting/infrastructure/persistence/prisma/prisma-quotation-list.reader.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 4 | ACL: `CustomersPartDirectoryAdapter.findIdsByText` | `backend/src/subsystems/quoting/infrastructure/acl/customers-part-directory.adapter.ts` | `verificar.mjs --rapido` | ✅ (hecho en el paso 2) | 2026-12-08 |
| 5 | HTTP y módulo: query DTO, `GET /quotations`, `GET /quotation-responsibles`, mappers, cableado | `backend/src/subsystems/quoting/infrastructure/http/**`, `backend/src/subsystems/quoting/infrastructure/quoting.module.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 6 | Tests de integración (autor-tests): lista, detalle y responsables | `backend/test/modules/quoting/{list-quotations,get-quotation-detail,quotation-responsibles}.int.spec.ts` | `verificar.mjs --rapido` (compilan) | ✅ | 2026-12-08 |
| 7 | Verificación completa | — | `verificar.mjs` | ✅ | 2026-12-08 |
| 8 | Documentación descriptiva | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` si cambia algo | relectura contra el código | ✅ | 2026-12-08 |
| 9 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ (requiere cambios) | 2026-12-08 |
| 9.1 | Corrección de la revisión: renombrar `list-quotations-query.dto.ts` y su spec a `list-quotations.request.dto.ts` (clase `ListQuotationsRequestDto`) y actualizar imports | `quoting/infrastructure/http/dto/**`, `quotations.controller.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 10 | Cierre | `.claude/plans/HU-15/**` | — | ✅ | 2026-12-08 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-08 — "Confirmo" las propuestas 1-5: details con field=parámetro y message en español; ids inexistentes en filtros → 200 vacío; search sin acentos (contrato); detalle ERP sin cambios (DOC-16); "Retomar" solo en el cliente.

## Pendientes

- (ninguno)

## Bitácora

- 2026-12-08 — Plan aprobado (10 pasos, 15 it de integración, sin ValidationCriteria; validaciones en ListQuotations). Aprobados pasos 1 y 2.

- 2026-12-08 — Pasos 1 y 2 hechos (verificar --rapido en verde). Novedad: `CustomersModule` (wiring de `FindPartIdsByText`) y `CustomersPartDirectoryAdapter.findIdsByText` se hicieron en estos pasos porque tsc lo exige; el paso 4 queda sin contenido.
- 2026-12-08 — Pasos 3 y 5 hechos. Aprobado el 7 (verificación completa): 502/503 integración; falla un test del autor-tests (status=DRAFT trae también `createdByOther`), se le devolvió con la cita del contrato. Prettier aplicado a 16 archivos (CRLF).
- 2026-12-08 — Paso 7 hecho: verificar.mjs completo en verde (1144 unitarios, 503 integración). Test corregido por el autor-tests.
- 2026-12-08 — Pasos 6 y 8 hechos y aprobados. Docs: backend.md (estado de quoting) y pruebas-backend.md (fakes).
- 2026-12-08 — Paso 9: revisor-hu = requiere cambios (1 punto: nombre del DTO). Se propone el paso 9.1 y repetir 7, 8 y 9.
- 2026-12-08 — Paso 9.1 hecho (DTO renombrado a `list-quotations.request.dto.ts`); verificación completa en verde (1144 U, 503 I). Por indicación del desarrollador no se repitió la revisión. HU cerrada.
