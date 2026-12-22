# Progreso del front — HU-15 Consultar cotizaciones

Estado: cerrada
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
| 8 | Revisión independiente (vuelta 1: requiere cambios; correcciones 8a a 8c) | `revision-front.md` | veredicto del revisor-front | ✅ | 2026-12-22 |
| 8a | Quitar la ruta `/cotizaciones` repetida | `app/router/index.tsx` | `--front --rapido --e2e e2e/quotations/consult` | ✅ | 2026-12-22 |
| 8b | Filtro «Cliente» como buscador siempre habilitado (opción b) | `components/ManagerFilter.tsx`, `QuotationFilters.tsx`, `QuotationsPage.tsx`, api, `styles/styles.css`, README, `frontend-mocks.md` | `--front --rapido --e2e e2e/quotations/consult` | ✅ | 2026-12-22 |
| 8c | `tests-front.md` con los 50 escenarios y conteos | `tests-front.md`, `pruebas-frontend.md` | relectura | ✅ | 2026-12-22 |
| 8d | Verificación completa (la corrección tocó `styles/` y `app/`) | — | `verificar.mjs --front` | ✅ | 2026-12-22 |
| 8e | Nueva revisión (vuelta 2 de 3): requiere cambios, 1 punto (7) | `revision-front.md` | veredicto del revisor-front | ✅ | 2026-12-22 |
| 8f | Corregir la fila "Opciones" del README de la feature | `features/quotations/README.md` | relectura + `--front --rapido --e2e e2e/quotations/consult` | ✅ | 2026-12-22 |
| 8g | Nueva revisión (vuelta 3 de 3): lista para cerrar | `revision-front.md` | veredicto del revisor-front | ✅ | 2026-12-22 |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-15/**` | — | ✅ | 2026-12-22 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-18 — "aprobado" el plan con sus tres propuestas: (1) el listado muestra moneda y precio final (contrato D-120 y Jira); (2) el detalle cubre lo del escenario 13 más los avisos por estado, sin historial, orden de compra, órdenes de trabajo ni desglose; (3) el filtro "Cliente" usa su propio buscador sobre `GET /managers?includeInactive=true&search=`.
- 2026-12-22 — Tras la revisión vuelta 1, el desarrollador eligió la opción (b) para «Cliente»: siempre habilitado, con todos los encargados y su fábrica; al elegir uno se completa la fábrica.

## Pendientes

- Ninguno.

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
- 2026-12-22 · Revisión vuelta 1: requiere cambios (puntos 1, 5 y 6). Decisión del desarrollador: filtro "Cliente" vuelve a lo aprobado, opción (b): siempre habilitado, con todos los encargados y su fábrica, con búsqueda; al elegir uno se completa la fábrica. Pasos agregados: 8a router (hecho), 8b filtro Cliente, 8c tests-front.md con los 50 escenarios y conteo, 8d nueva revisión.

- 2026-12-22 · Paso 8b hecho: combobox `ManagerFilter` siempre habilitado; al elegir un encargado se completa la fábrica. E2E consult 17/17. Tocó `styles/styles.css`.
- 2026-12-22 · Paso 8c hecho: `tests-front.md` con los 50 escenarios (23 con test, 27 sin test con motivo); fila de `pruebas-frontend.md` corregida.
- 2026-12-22 · Paso 8d hecho: `verificar.mjs --front` completa en verde: lint, build y 332/332 E2E.
- 2026-12-22 · Paso 8e hecho: revisión vuelta 2, requiere cambios en 1 punto (7): la fila "Opciones" del README sigue describiendo los encargados por fábrica. Pasos agregados: 8f (README) y 8g (vuelta 3).
- 2026-12-22 · Paso 8f hecho: fila "Opciones" del README al día con el filtro «Cliente».
- 2026-12-22 · Paso 8g hecho: revisión vuelta 3, lista para cerrar.
- 2026-12-22 · Paso 9 hecho: HU cerrada. Revisión vuelta 3: lista para cerrar. Sin commitear: router, filtro «Cliente», README, docs y planes posteriores a `e4eeb0c`.
- 2026-12-22 · Merge de `develop` en la rama (conflictos en `routes.ts` y `frontend-estructura.md` resueltos). `develop` sumó COT-118-2 a la semilla (HU-62) y fechas relativas a hoy (HU-19): 12 de los 17 E2E de consulta fallaron. El autor-e2e actualizó `consult.e2e.spec.ts` a la semilla de 16; 17/17 en verde.
