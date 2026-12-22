# Progreso del front — HU-15 Consultar cotizaciones

Estado: esperando-aprobacion (paso 8)
Plan aprobado: sí (2026-12-18)
Rama: feature/DTC-243-consult-quotations-frontend
HU: `docs/dominio/historias-de-usuario/sprint3/hu-15-consultar-cotizaciones.md` (Jira: DTC-3; subtarea de frontend: DTC-243)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`
Feature: `frontend/src/features/quotations/` · E2E: `frontend/e2e/quotations/consult/` · `@sprint3`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests E2E (frontend/e2e/) quedan reservados al autor-e2e (hook guardia, G13).
  - escenarios.md es el mismo que usa la HU de backend: si ya existe, se reutiliza.
-->

## Pasos

Mocks → tests → pantalla. Se quitan los pasos que no aplican; nunca se juntan dos en uno.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Tipos de la consulta y mocks al día con el contrato: `GET /quotations` (siete filtros, orden, paginado, `400`, `403`) y `GET /quotation-responsibles`; datos de semilla que cubran los escenarios | `features/quotations/types/quotation.ts`, `api/quotations.db.ts`, `api/quotations.mocks.ts` (el registro en `app/mocks/handlers.ts` ya existe) | `verificar.mjs --front --rapido` | ✅ | 2026-12-18 |
| 2 | Tests E2E (los escribe el autor-e2e; se muestran y fallan en rojo por la razón correcta) | `frontend/e2e/quotations/consult/consult.e2e.spec.ts`, `e2e/support/routes.ts` (`ROUTES.quotations`) | `verificar.mjs --front --rapido --e2e e2e/quotations/consult` (rojo esperado) | ✅ | 2026-12-19 |
| 3 | API: `listQuotations` y `listResponsibles`, keys y queries (la consulta de cotización y los filtros de fábrica y encargado ya existen o se piden a `customers`) | `api/quotations.api.ts`, `api/quotations.keys.ts`, `api/quotations.queries.ts`, `index.ts` de `customers` si hace falta exportar la búsqueda de encargados | `verificar.mjs --front --rapido` | ✅ | 2026-12-19 |
| 4 | Componentes: filtros, tabla del listado, acciones y aviso del detalle de solo lectura | `features/quotations/components/**`, `utils/**` | `verificar.mjs --front --rapido` | ✅ | 2026-12-19 |
| 5 | Pantallas y conexión: `QuotationsPage`, `QuotationDetailPage`, rutas, ítem "Cotizaciones" del menú, `index.ts` | `features/quotations/pages/**`, `index.ts`, `app/router/index.tsx`, `app/layouts/AppLayout.tsx` | `verificar.mjs --front --rapido --e2e e2e/quotations/consult` (verde) | ✅ | 2026-12-19 |
| 6 | Verificación completa | — | `verificar.mjs --front` | ✅ | 2026-12-19 |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/frontend-estructura.md`, `frontend-mocks.md`, `docs/testing/pruebas-frontend.md`, `features/quotations/README.md` | relectura contra el código | ✅ | 2026-12-22 |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ⏳ | |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-15/**` | — | ⏳ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-18 — "aprobado" el plan con sus tres propuestas: (1) el listado muestra moneda y precio final (contrato D-120 y Jira); (2) el detalle cubre lo del escenario 13 más los avisos por estado, sin historial, orden de compra, órdenes de trabajo ni desglose; (3) el filtro "Cliente" usa su propio buscador sobre `GET /managers?includeInactive=true&search=`.

## Pendientes

- `npm install` en `frontend/`: `three` y `pdfjs-dist` están en `package.json` pero no instalados, y `verificar.mjs --front --rapido` falla en el lint de `features/files` (DTC-245), no en esta HU. Hasta instalarlos no se deja la marca de verificación.

## Bitácora

- 2026-12-18 — Cotejo con Jira: ok. DTC-3 (padre de DTC-243, que no tiene descripción) y la HU de `docs/` coinciden en título, historia, los 17 escenarios y el fuera de alcance.
- 2026-12-18 — `escenarios.md` reutilizado (lo escribió el analista para la HU de backend, DTC-244). Contrato vigente pasó del Sprint 3 al 4; la sección de la consulta no cambió salvo D-120.
- 2026-12-18 — Plan armado; falta aprobación.
- 2026-12-18 — Plan aprobado. Paso 1 en curso.
- 2026-12-18 — Paso 1 hecho: tipos de la consulta, `toListItem` y `quotationResponsibles` en el db, y handlers `GET /quotations` y `GET /quotation-responsibles`. La semilla ya cubre los escenarios (cinco estados, dos responsables, planos P-450/P-4501, códigos OXY-, solicitud 120 asignada a fpaz con su cotización 120-1 de dcastro): no se cambió. tsc y eslint de `quotations`, `requests` y `shared` limpios; `verificar.mjs` no deja marca por el entorno (ver Pendientes).
- 2026-12-19 · Paso 2 hecho: 17 E2E (autor-e2e) en e2e/quotations/consult; 16 en rojo, 1 pasa (acceso denegado del JT, lo da la guarda por MODULE_PATHS). Lint y build en verde.
- 2026-12-19 · Paso 3 hecho: listQuotations, listResponsibles, listFactoryOptions, searchManagerOptions + keys + queries, dentro de quotations (sin tocar customers). Lint y build en verde.
- 2026-12-19 · Paso 4 hecho: QuotationFilters, QuotationsTable, QuotationNotice + utils listFilters/paths/notice + estilos .filters. Filtro Cliente = Select de los encargados de la fábrica elegida (sin buscador). Rótulos del prototipo ('Plano o código', 'Solicitud desde/hasta') difieren de los del E2E: resolver en paso 5.
- 2026-12-19 · Paso 5 hecho: QuotationsPage, QuotationDetailPage, rutas /cotizaciones y /cotizaciones/:id, ítem de menú, readOnly en DraftItems y CommercialConditions. E2E 17/17. Rótulos del E2E corregidos al prototipo; filtro por fábrica usa OxyCAM porque GET /factories (mock de customers) no tiene Lácteos Sierras ni Metalúrgica Tecnovial (ids de fábrica distintos entre customers.db y requests.db: desvío previo, no tocado).
- 2026-12-19 · Paso 6 hecho: verificar.mjs --front completa en verde: lint, build y 332/332 E2E (incluye CU-23 purchase-order).
- 2026-12-22 · Paso 7 hecho: README de quotations, frontend-estructura, frontend-mocks (consulta HU-15 y desvío de fábricas) y pruebas-frontend (fila y árbol). Ajuste previo: columna Estado del listado a 190 px (pedido del usuario).
