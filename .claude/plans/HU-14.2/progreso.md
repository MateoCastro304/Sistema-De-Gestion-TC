# Progreso — HU-14.2 Registrar Componentes de Conjunto

Estado: cerrada
Plan aprobado: sí (2026-12-25)
Rama: feature/DTC-230-register-assembly-components-backend
HU: `docs/dominio/historias-de-usuario/sprint4/hu-14.2-registrar-componentes-de-conjunto.md` (Jira: DTC-230)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Sin paso de esquema: `quote_item` ya tiene `parent_item_id`, `item_type`, `own_cost`, `components_cost` y sus `CHECK` (migraciones `sprint4_*`). Rutas relativas a `backend/src/subsystems/quoting/` salvo indicación.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 0 | Ordenar los casos de uso de `quoting` en `use-cases/{quote,quote-item,quote-request}/` (solo mover e imports) | `core/application/use-cases/**` y los archivos que los importan | en el host: `tsc`, lint, formato y unitarios de `quoting` | ✅ | 2026-12-25 |
| 1 | Dominio: `QuoteItem` recursivo (`components: QuoteItem[]`, sin clases nuevas de ítem), costos recursivos, reglas y errores nuevos; `componentCosts()`/`ComponentCosts` pasan a `lineCosts()`/`LineCosts` + specs | `core/domain/**`; ajustes mínimos para compilar en `get-quotation-detail.use-case.ts` y `quotation-prisma.mapper.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-25 |
| 2 | Puertos y casos de uso: registro de piezas del árbol, alta, modificación, baja, eliminar cotización y detalle + specs | `core/application/**`, `core/domain/ports/item-documents.port.ts`, `infrastructure/acl/files-item-documents.adapter.ts`, `infrastructure/persistence/in-memory/**` | `verificar.mjs --rapido` | ✅ | 2026-12-25 |
| 3 | Persistencia: guardar y leer el árbol; `itemCount` cuenta solo el primer nivel | `infrastructure/persistence/prisma/**` | `verificar.mjs --rapido` | ✅ | 2026-12-25 |
| 4 | HTTP: DTO recursivos, mappers de pedido y respuesta, filtro (`422`) + specs | `infrastructure/http/**` | `verificar.mjs --rapido` | ✅ | 2026-12-25 |
| 5 | Tests de integración (autor-tests; incluye ajustar los existentes que cambian de forma) | `backend/test/modules/quoting/**`, `backend/test/shared/**` | `verificar.mjs --rapido` (compilan) | ✅ | 2026-12-25 |
| 6 | Verificación completa | — | `verificar.mjs` | ✅ | 2026-12-25 |
| 7 | Documentación descriptiva y nota en DOC-53 (rige también para el backend) | `docs/arquitectura/backend.md` (incluye las carpetas por agregado dentro de `use-cases/`), `docs/testing/pruebas-backend.md`, `backend/test/README.md` (solo si cambian), `docs/seguimiento/inconsistencias-documentales.md` | relectura contra el código | ✅ | 2026-12-25 |
| 8 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ | 2026-12-25 |
| 9 | Correcciones de código: errores 422 en `BusinessRuleError` (2.1), el `400` de una pieza de otra fábrica después de los `404` y `409` (3.1), `material: null` (3.2), el filtro en `backend.md` (9.1) | dos errores, `item-parts-and-files.ts`, casos de uso de alta y modificación con sus specs, `docs/arquitectura/backend.md` | `verificar.mjs --rapido` | ✅ | 2026-12-25 |
| 10 | Correcciones de tests: nombrar los campos de adjudicación (5.1, autor-tests), tests y citas de los escenarios 17, 37, 52, 67-69 y 71 | `test/shared/contract/quote-item.ts`, specs, `tests.md` | `verificar.mjs --rapido` | ✅ | 2026-12-25 |
| 11 | Verificación rápida, integración de `quoting` y segunda revisión | `revision.md` | `verificar.mjs --rapido`, `make backend-test-int SUITE=modules/quoting` y revisor-hu | ✅ | 2026-12-25 |
| 12 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-14.2/**` | — | ✅ | 2026-12-25 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-17 (etapa de frontend) — Dudas de especificación registradas como DOC-53: "banco las propuestas" (ver `progreso-front.md`). Rigen también para el backend (2026-12-24).
- 2026-12-18 — DOC-54: un archivo se vincula a un ítem si no tiene pieza, si es de la pieza del ítem o si su pieza es del mismo árbol.
- 2026-12-24 — Dudas del backend: "Acepto todas". (0) DOC-53 rige también para el backend. (1) Material, proceso, proveedor, pieza o archivo inexistente: `404` con su código y sin `details`, también en un componente. (2) Orden del alta: `400` de forma → `404` → `409` (pieza, borrador, archivos) → `400` que necesita la base → `422 ASSEMBLY_WITHOUT_COMPONENTS` → `422 ITEM_WITHOUT_COST`. (3) Componente nuevo en el `PATCH`: los errores de pieza del alta, con la ruta del componente. (4) `FILE_BELONGS_TO_OTHER_PART` en un componente: `details` sobre `components[0].documentIds`. (5) Archivo compartido: queda con la pieza del ítem principal y, si no lo usa, con la del primer componente en orden; si esa pieza se elimina, queda sin pieza. (6) Dos piezas nuevas iguales en un mismo pedido son una sola; sin plano, "iguales" es mismo nombre (como los mocks).
- 2026-12-25 — Sobre el diseño del dominio: "Para que agregar QuoteItemComponent? Utilizá QuoteItem y listo". Un componente es un `QuoteItem` dentro de otro; no hay `ItemNode` ni `QuoteItemComponent`.
- 2026-12-25 — Paso 0, pedido por el desarrollador antes de aprobar el plan: "ordena los casos de uso dentro de la aplicacion en: quote, quoteitem y quote request". `search-factory-parts` quedó en `quote-item` y `list-quote-assignees` en `quote-request`.
- 2026-12-25 — Aprobación del plan: "Apruebo, hacé el paso 1 y 2". Los pasos 1 y 2 se hacen seguidos, con un solo corte al final.
- 2026-12-25 — "Hacé los pasos 3 y 4": seguidos, con un solo corte al final.
- 2026-12-25 — "Do step 5, then stop": revisar los tests de integración de `quoting` y correrlos por partes con make.
- 2026-12-25 — "Do step 6, then stop": verificación completa.
- 2026-12-25 — "Do step 7, then stop": documentación descriptiva y nota en DOC-53.
- 2026-12-25 — "Do step 8, then stop": revisión independiente con revisor-hu.
- 2026-12-25 — "Hacé todo. No hagas Verificacion completa, sino la rápida y en integracion solo la suite de quoting": pasos 9 a 12 de corrido; `material: null` se rechaza apenas se lee el ítem.
- 2026-12-25 — "Aceptar la excepción" (5.1 de `revision.md`): hasta HU-23, el ítem no envía `awarded`, `agreedUnitPrice`, `agreedTotalPrice` ni `workOrder`, y las pruebas quedan en verde, como excepción a "Las pruebas obedecen al contrato" (`backend/test/README.md`).

## Pendientes

- **Integración con HU-23** (`feature/DTC-10-register-purchase-order-backend`): sumar los cuatro campos solo a los ítems de primer nivel y a las listas de claves (`test/shared/contract/quote-item.ts` y las propias de `register-quote-item` y `apply-commercial-conditions`). Esa rama da por hecho que todo ítem es una pieza individual con material.

## Bitácora

- 2026-12-24 — Arranque del backend. Rama actual: la de arriba (DTC-240 es en Jira la subtarea "frontend" de CU-14.3; la subtarea "backend" de esta HU es DTC-268, hija de DTC-230).
- 2026-12-24 — Cotejo con Jira: ok — título, historia, sprint 4 y los 16 escenarios de DTC-230 coinciden con la HU.
- 2026-12-24 — analista-spec: escenarios.md actualizado con DOC-53 y DOC-54 (80 escenarios, 5 dudas). Se presentan al desarrollador, junto con la pieza nueva sin plano repetida y la confirmación de que DOC-53 rige para el backend.
- 2026-12-24 — El desarrollador renombró la rama a DTC-230 y aceptó las propuestas. Se actualizan los escenarios y se arma el plan.
- 2026-12-24 — escenarios.md: 87. Plan completo (pasos y tests.md) presentado para aprobar.
- 2026-12-25 — Plan ajustado a un solo `QuoteItem`; se vuelve a pedir la aprobación.
- 2026-12-25 — Paso 0 hecho: 38 archivos movidos (19 casos de uso y sus specs). `tsc`, eslint, prettier y 547 unitarios de `quoting` en verde en el host.
- 2026-12-25 — Plan aprobado. Se lanza autor-tests en segundo plano y arranca el paso 1. El desarrollador commiteó el paso 0 (13c8644) y levantó Docker.
- 2026-12-25 — Pasos 1 y 2 hechos. `verificar.mjs --rapido` en verde (tsc de código y tests, 1812 unitarios, fronteras); sin lint, formato ni integración. Fuera de lo previsto: `core/application/item-parts-and-files.ts`, `domain/errors/component-rejection.error.ts` y ajustes mínimos en `infrastructure/http` (controller y mappers) para compilar.
- 2026-12-25 — autor-tests terminó (specs nuevos y ajustados en `backend/test/`; compilan, no se corrieron). Duda suya para el paso 5: `awarded`, `agreedUnitPrice`, `agreedTotalPrice` y `workOrder` (contrato L5419) no están en las listas de claves que comparan los tests.
- 2026-12-25 — Para el paso 4: el filtro arma `details` con `exception.field`; tiene que usar `exception.details`, y sumar los dos `422` nuevos.
- 2026-12-25 — Pasos 3 y 4 hechos. `verificar.mjs --rapido` en verde (1841 unitarios, fronteras); eslint y prettier de `quoting` sin errores. La integración no se corrió: la persistencia todavía no está probada.
- 2026-12-25 — A tener en cuenta en la revisión: (a) los componentes se leen en orden de creación (no hay columna de posición): un `PATCH` que los manda en otro orden no los reordena; (b) `material: null` en un ítem existente de pieza individual lo rechaza el dominio, después del `409` (el contrato L6160-6163 lo ubica en el paso de forma, pero el tipo solo se conoce al leer el ítem).
- 2026-12-25 — Paso 5 hecho. `make backend-test-int SUITE=modules/quoting`: 346/347; falló `quotation-assignees` por timeout de 30 s en `beforeEach`/`afterAll` (suite que la HU no toca) y sola pasa 8/8. Causa no determinada. Los 15 escenarios de nivel I de tests.md están cubiertos; un solo `400`; hasta 5 `describe` y 5 `it`. Observación: las listas de claves no incluyen los campos de adjudicación ni lo nombran como desvío (se define junto con HU-23).
- 2026-12-25 — Paso 6 hecho. `verificar.mjs` completo en verde a la tercera corrida (tsc, lint, format, 1841 unitarios, 815 integración, fronteras). 1.ª: format en `assembly.factory.ts` (lo corrigió autor-tests). 2.ª: 813/815, con un timeout de 30 s en un hook y un fallo en el seed de `quote-item-as-base`; las dos suites solas pasan y Jest quedó colgado (se detuvo). Falla intermitente sin causa determinada.
- 2026-12-25 — Paso 7 hecho: `docs/arquitectura/backend.md`, `backend/test/README.md` y DOC-53; `docs/testing/pruebas-backend.md` sin cambios. A consultar: `backend.md` pide polimorfismo y nombra el Composite de `QuoteItem`; el código usa una sola clase con condicionales por tipo (decisión del desarrollador de usar solo `QuoteItem`).
- 2026-12-25 — Paso 8 hecho: revisor-hu, "requiere cambios" (puntos 2, 3, 5, 6 y 9 de `revision.md`). Correcciones propuestas como pasos 9 a 11; sin aprobar. 3.2 (`material: null` en pieza individual) la decide el desarrollador.
- 2026-12-25 — Pasos 9 y 10 hechos: correcciones 2.1, 3.1, 3.2, 5.1, 6.1 a 6.3 y 9.1. Queda abierto: `backend/test/README.md` ("Las pruebas obedecen al contrato") pide que un desvío quede en rojo, y los campos de adjudicación solo están nombrados en `test/shared/contract/quote-item.ts`.
- 2026-12-25 — Paso 11: segunda revisión, "requiere cambios" (3 y 5). El 3.3 (400 de un archivo antes que el 409 de otro) y el comentario de `filesAfter` se corrigieron después, sin una tercera revisión. Rápida en verde (1851), integración de `quoting` 357/357, eslint y prettier de los archivos tocados en verde. Sin verificación completa posterior a las correcciones, por decisión del desarrollador.
- 2026-12-25 — Paso 12 (cierre). Abierto el 5.1: `awarded`, `agreedUnitPrice`, `agreedTotalPrice` y `workOrder` no se envían y las pruebas quedan en verde. Sin migraciones. Sin commitear.
- 2026-12-25 — HU cerrada con la excepción del 5.1 aceptada. `revision.md` conserva el veredicto de la segunda vuelta.
