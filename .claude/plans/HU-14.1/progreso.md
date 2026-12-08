# Progreso — HU-14.1 Registrar Ítem de Cotización

Estado: esperando-aprobacion (paso 10)
Plan aprobado: sí (2026-12-07)
Rama: feature/register-quote-item-back
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14.1-registrar-item-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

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
| 1 | **Módulo `customers` · dominio de la pieza:** `Part`, `DrawingKey`, `InternalCode`, errores + specs | `customers/core/domain/**` | `verificar.mjs --rapido` | ✅ | 2026-12-07 |
| 2 | **Módulo `customers` · casos de uso de la pieza:** puerto `PartRepository`, registrar según `mode`, buscar por plano, listar sin plano, eliminar sin uso + fake en memoria + specs | `customers/core/domain/ports/**`, `customers/core/application/**`, `customers/infrastructure/persistence/in-memory/**` | `verificar.mjs --rapido` | ✅ | 2026-12-07 |
| 3 | **Módulo `quoting` · dominio:** `Quotation`, `QuoteItem`, componentes, cálculo de costos y precios (RN28, D-71), errores + specs | `quoting/core/domain/**` | `verificar.mjs --rapido` | ✅ | 2026-12-07 |
| 4 | **Módulo `quoting` · casos de uso:** puertos (cotización, piezas, catálogo, documentos del ítem, encabezado), registrar, modificar y eliminar ítem, obtener la cotización completa y buscar piezas de la fábrica (Strategy) + fakes + specs | `quoting/core/domain/ports/**`, `quoting/core/application/**`, `quoting/infrastructure/persistence/in-memory/**` | `verificar.mjs --rapido` | ✅ | 2026-12-07 |
| 5 | **Módulo `files` · dominio y casos de uso:** `StoredFile`, puerto `FileStoragePort` (`signedReadUrl(key, ttl)`), vincular archivos a una pieza, describir archivos + fake + specs | `files/core/**`, `files/infrastructure/persistence/in-memory/**` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 6 | **Infraestructura de `customers`:** repositorio Prisma de la pieza + mapper; el módulo exporta los casos de uso | `customers/infrastructure/persistence/prisma/**`, `customers.module.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 7 | **Infraestructura de `files`:** repositorio Prisma, adaptador `S3FileStorage` (URL firmada de 1 h, con su unitario), instalación de `@aws-sdk/client-s3` y `@aws-sdk/s3-request-presigner`, carga de `storage.config.ts`, módulo | `files/infrastructure/**`, `backend/package.json`, `backend/src/config/**`, `app.module.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 8 | **Infraestructura de `quoting` · persistencia y ACL:** repositorios Prisma, mappers, adaptadores hacia `customers`, `technical-catalog`, `supplier` y `files` (más el caso de uso de material por id en el catálogo) | `quoting/infrastructure/persistence/prisma/**`, `quoting/infrastructure/acl/**`, `technical-catalog/core/application/**`, módulos | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 9 | **Infraestructura de `quoting` · HTTP:** DTO, controllers (ítems y búsqueda de piezas), mapper de la cotización completa, filtro de errores, módulo y `app.module.ts` | `quoting/infrastructure/http/**`, `quoting.module.ts`, `app.module.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 10 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ⏳ | |
| 11 | Verificación completa | — | `verificar.mjs` | ⏳ | |
| 12 | Documentación descriptiva (`rules/docs.md`) y propuesta de texto para ADR-014 y el contrato | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | relectura contra el código | ⏳ | |
| 13 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ⏳ | |
| 14 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-14.1/**` | — | ⏳ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-07 — Dudas de especificación resueltas: (1) solo DRAFT, según contrato; (2) la API no valida tercerizaciones; (3) sin foto de pieza sin plano; (4) 404 con code propio por recurso (MATERIAL_NOT_FOUND, PROCESS_TYPE_NOT_FOUND, SUPPLIER_NOT_FOUND, PART_NOT_FOUND) y 404 FILE_NOT_FOUND para documentIds inexistentes; (5) 400 VALIDATION_ERROR con `field` = nombre del campo enviado; (6) más de un material → 400; (7) **del desarrollador: si llega el objeto `painting` con campos faltantes, siempre 400** (el objeto se reemplaza completo, haya o no pintura previa); (8) PART_ALREADY_EXISTS no aplica a NEW_WITHOUT_DRAWING; (9) sin escenario de ítem sin costos. Puntos 4-8 requieren cambio al contrato (a proponer, no se edita).
- 2026-12-07 — Arquitectura (del desarrollador): `part` va en `customers` (la pieza es de la fábrica; el catálogo no es cohesivo con ella). `supplier` queda como subsistema propio (cancela A-05). Se crea `files` mínimo (buscar archivos por ids con solicitud y pieza; asociar archivos a una pieza) y `quoting` lo consume por ACL. El conteo de cotizaciones emitidas y los GET `/factories/{id}/parts…` quedan en `quoting` para no crear ciclos. Requiere actualizar ADR-014 (se propone, no se edita).
- 2026-12-07 — Orden pedido por el desarrollador: por módulos (customers/pieza → quoting dominio y casos de uso → files → infraestructura de cada uno). `quoting` no maneja archivos: solo ids y un puerto de documentos del ítem.
- 2026-12-07 — Dudas del analista sin respuesta, se proponen en el plan: PATCH con cuerpo vacío → `field` = `body`; precedencia de errores según `backend.md` (401, 400 de forma, 403, 404, 409, 400 de contenido).
- 2026-12-07 — Aprobado por el desarrollador: `thumbnailUrl` real con S3 (SeaweedFS en dev): instalar `@aws-sdk/client-s3` y `@aws-sdk/s3-request-presigner` (versión fija; el desarrollador reconstruye el contenedor) y cargar `storage.config.ts`; firma con `S3_PUBLIC_ENDPOINT`. Reemplaza el adaptador `null`.
- 2026-12-07 — Autorizado por el desarrollador: editar ADR-014 y el contrato vigente (decisiones 4 a 8, `quoting`, `files`, `Pieza` en `customers`, `supplier` propio) en el paso de documentación.

## Pendientes

- (ninguno)

## Bitácora

- 2026-12-07 — Plan aprobado. Autor-tests lanzado en segundo plano. Paso 1 hecho (dominio de la pieza en `customers`); verificación rápida en verde.
- 2026-12-07 — Paso 3 hecho (dominio de `quoting`, 907 unitarios en verde). El desarrollador aprobó los pasos 3 y 4 juntos; se hace el 4 a continuación con su propio corte.
- 2026-12-07 — Rediseño pedido por el desarrollador, dentro de los pasos 3 y 4: `SearchFactoryParts` con Strategy (`PartSearchCriteria`); la cotización crea sus ítems (`Quotation.registerItem`, Creator); las reglas de proveedor pasaron a `QuoteItem` y la existencia al puerto `CatalogDirectory.resolve`; el ensamblador es el caso de uso `GetQuotationDetail` y los comandos devuelven `{ quotationId }` (el controller compone comando + consulta). 945 unitarios en verde.
- 2026-12-07 — Paso 4 hecho (puertos, casos de uso y fakes de `quoting`; 936 unitarios en verde).
- 2026-12-08 — Paso 5 hecho (`files`: `StoredFile`, `FileRepository`, `LinkFilesToPart`, `GetFileViews`, fakes y specs; 964 unitarios en verde). `FileNotInRequest` (400, `documentIds`) para el archivo de otra solicitud; el no confirmado se trata como `FILE_NOT_FOUND`.
- 2026-12-08 — Paso 6 hecho (`PrismaPartRepository` + mapper, módulo con exports; `PartInternalCodeTaken` para el choque de código interno y reintento en `RegisterPart`, hasta 3 intentos; 966 unitarios en verde). Pasos 6 y 7 aprobados juntos.
- 2026-12-08 — Paso 7 escrito (`PrismaFileRepository`, `S3FileStorage` + spec, `FilesModule`, `package.json` con `@aws-sdk/client-s3` y `@aws-sdk/s3-request-presigner` 3.1170.0). Falta que el desarrollador instale las dependencias para que compile; `FilesModule` se importa desde `QuotingModule` (paso 9), no desde `app.module`.
- 2026-12-08 — Paso 7 verificado (dependencias instaladas por el desarrollador; 968 unitarios en verde). El desarrollador aprobó los pasos 8 y 9.
- 2026-12-08 — Paso 8 hecho (`PrismaQuotationRepository` + mapper, `PrismaQuotationHeaderReader`, ACL a customers, files, technical-catalog y supplier; nuevos casos de uso `GetMaterialById` y `FindSuppliersByIds`, exportados; `BusinessDays` y `projectedExpiresAt` en `GetQuotationDetail`; 976 unitarios en verde).
- 2026-12-08 — Paso 9 hecho (DTO, controllers de ítems, de piezas y de lectura de la cotización, mappers, filtro por `code`, `QuotingModule` en `app.module`; 976 unitarios en verde). Autorizado por el desarrollador: corregir la regla F1 `entreModulos` del hook para módulos en `infrastructure/`, e incluir `GET /quotations/{id}` (lo usa el test de eliminar).
- 2026-12-07 — Paso 1 aprobado. Paso 2 hecho (puerto, casos de uso y fake de la pieza); se adelantó `files/core/domain/ports/file-storage.port.ts` (aprobado) para que compile el `file.factory.ts` del autor-tests. Autor-tests terminó: 5 archivos de integración y 4 factories.
