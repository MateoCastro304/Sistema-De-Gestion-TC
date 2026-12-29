# Progreso del front — HU-19 Consultar Órdenes de Trabajo

Estado: cerrada
Plan aprobado: sí (2026-12-21)
Rama: feature/DTC-7-list-work-orders-frontend
HU: `docs/dominio/historias-de-usuario/sprint4/hu-19-consultar-ordenes-de-trabajo.md` (Jira: DTC-7)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`
Feature: `frontend/src/features/work-orders/` · E2E: `frontend/e2e/work-orders/work-orders/` · `@sprint4`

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
| 1 | Mocks y tipos: `WorkOrderStatus` a `domain/`, tipos de la OT, módulo `workOrders` (JT, ERP), `GET /work-orders` y `GET /work-orders/{id}` armados desde las OT de las cotizaciones, semilla en los ocho estados con demoradas, lectura de archivos del JT | `domain/workOrders.ts`, `domain/roles.ts`, `features/quotations/types/quotation.ts`, `features/work-orders/types/work-order.ts`, `features/work-orders/api/work-orders.db.ts`, `work-orders.mocks.ts`, `features/quotations/api/quotations.db.ts`, `features/files/api/files.mocks.ts`, `app/mocks/handlers.ts`, `features/catalogs/panels/panels.ts` (solo `MODULE_PATHS`) | `verificar.mjs --front --rapido` | ✅ | 2026-12-21 |
| 2 | Tests E2E (los escribe el autor-e2e; se muestran y fallan en rojo por la razón correcta) | `frontend/e2e/work-orders/work-orders/**`, `e2e/support/routes.ts`, `e2e/auth/session.e2e.spec.ts` (JT → ER) | `verificar.mjs --front --rapido --e2e e2e/work-orders/work-orders` (rojo esperado) | ✅ | 2026-12-21 |
| 3 | API: `*.api.ts`, keys, queries y utils (los tipos y `domain/workOrders.ts` pasaron al paso 1) | `features/work-orders/api/work-orders.api.ts`, `.keys.ts`, `.queries.ts`, `utils/**` | `verificar.mjs --front --rapido` | ✅ | 2026-12-21 |
| 4 | Componentes: tabla, indicadores, filtros, etiqueta de demora, secciones del detalle (datos, aviso, hoja de ruta, archivos, historial, acciones "A futuro") | `features/work-orders/components/**`, `styles/styles.css` | `verificar.mjs --front --rapido` | ✅ | |
| 5 | Pantallas y conexión: listado, detalle, rutas, menú "Taller", inicio del JT, `index.ts` | `features/work-orders/pages/**`, `index.ts`, `app/router/index.tsx`, `app/layouts/AppLayout.tsx`, `features/catalogs/panels/panels.ts` (`MODULE_PATHS`, `homePathFor`) | `verificar.mjs --front --rapido --e2e e2e/work-orders/work-orders` (verde) | ✅ | |
| 6 | Verificación completa | — | `verificar.mjs --front` | ✅ | |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/frontend-*.md`, `docs/testing/pruebas-frontend.md`, README de la feature | relectura contra el código | ✅ | |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ | |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-19/**` | — | ✅ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-21 — La rama lleva el id de la HU: `feature/DTC-7-list-work-orders-frontend` (DTC-7).
- 2026-12-21 — "tomá el texto pegado, está en el sprint 4": el cotejo con Jira se hace sobre el texto de la tarea que pegó el desarrollador, porque el conector no ve el sitio del proyecto.
- 2026-12-21 — "sí, acciones "A futuro" con aviso y estado real en el banner": (A) el detalle muestra las acciones del Sprint 5 que admite el estado (contrato §3.17, L7372-7376) como botones secundarios que avisan que son del próximo sprint; excepción a `rules/frontend.md` ("no se programa, ni deshabilitado") porque el propio contrato las pide. (B) El aviso de demora usa el estado real ("Sigue <estado> hasta que se registre su finalización."), no "En construcción" fijo del prototipo.
- 2026-12-21 — "sí, aprobados los dos ajustes": (1) los tipos (`features/work-orders/types/work-order.ts`, `domain/workOrders.ts` con `WorkOrderStatus`, y el import en `quotations/types/quotation.ts`) pasan del paso 3 al paso 1; (2) la semilla suma nueve ítems a COT-119-1 (pieza P-450 rev. A) y pone relativas a hoy las fechas de COT-119-1 y COT-118-1 y de sus órdenes de compra: OT-0001…OT-0010 en los ocho estados, indicadores 1/1/3/1.
- 2026-12-21 — Dudas del analista 1, 2, 3 y 6: gana el contrato (D-114, D-115, búsqueda sin mayúsculas ni acentos, demora en los cuatro estados abiertos con `delayed`). 5, 7, 8, 9 y 10: no tocan el front.

## Pendientes

- (ninguno)

## Bitácora

- 2026-12-21 — Arranque: HU, contrato (Sprint 4) y prototipo (V4.0) resueltos; `node_modules` presente; rama `feature/DTC-7-list-work-orders-frontend` creada por el desarrollador. El texto de Jira que pegó el desarrollador coincide con la HU (historia y 12 escenarios). Cotejo en Jira pendiente: el conector no ve el sitio del proyecto.
- 2026-12-21 — Cotejo con Jira: ok (2026-12-21), sobre el texto pegado. Título, historia, sprint 4 (confirmado por el desarrollador) y los 12 escenarios coinciden. Especificación delegada en analista-spec.
- 2026-12-21 — analista-spec escribió `escenarios.md` (41 escenarios) con 10 dudas; sumo una del prototipo (texto fijo del aviso de demora). Se presentan al desarrollador.
- 2026-12-21 — Paso 1 (mocks y tipos) hecho. Con aprobación se sumó `workOrders` a `MODULE_PATHS` de `panels.ts` para compilar. Verificación: `--front --rapido` en verde; además `--e2e e2e/quotations/purchase-order` 36/36 (1 al reintentarse) y `--e2e e2e/files --workers 1` 12/12 (con varios workers fallan 2 de previsualizaciones también sin los cambios de esta HU: intermitencia previa).
- 2026-12-21 — Paso 2 (tests E2E) hecho por autor-e2e: `e2e/work-orders/work-orders/work-orders.e2e.spec.ts` (31 tests), `routes.ts` (`workOrders`, `detail.workOrder`) y `session.e2e.spec.ts` (rol sin módulos: rsanchez → gtorres). Verificación `--e2e e2e/work-orders/work-orders`: 22 en rojo (la ruta todavía no tiene pantalla) y 8 + 1 al reintentarse en verde (los de "Acceso denegado", que ya cubre la guarda por `MODULE_PATHS`). Faltan en los mocks: nada.
- 2026-12-21 — Paso 3 (API) hecho: `work-orders.api.ts`, `.keys.ts`, `.queries.ts`, `utils/dates.ts` (día y "lunes 21/12/2026") y `utils/delay.ts` (marca visible solo en estados abiertos, "Demorada · N días de atraso" y el aviso con el estado real). Verificación `--front --rapido`: lint y build en verde.
- 2026-12-21 — Paso 4 (componentes) hecho: `WorkOrderStatusBadges`, `WorkOrdersTable`, `WorkOrderIndicators`, `WorkOrdersToolbar`, `WorkOrderData`, `RouteSheet`, `WorkOrderDocuments`, `WorkOrderHistory` y `FutureActions`, más los estilos `stat-card*`, `history-list*` (del prototipo) y `badge-group`. Desvíos menores: el `title` "El sistema todavía no lo soporta" va en el botón (Badge no acepta `title` y no se toca `shared/`); el meta de un archivo de componente antepone su `componentPath`. "Alta de la orden" toma el día en hora de Córdoba. Verificación `--front --rapido`: lint y build en verde.
- 2026-12-21 — Paso 5 (pantallas) hecho: `WorkOrdersPage` y `WorkOrderDetailPage`, `index.ts`, `utils/paths.ts` (nuevo, como `requests`), rutas `/ordenes-de-trabajo` y `/:id`, grupo "Taller" en `AppLayout` (título de sección, como el prototipo `NAV_G`) y `homePathFor` (sin panel, el JT va a órdenes de trabajo). Re-delegado a autor-e2e (con citas): "sin resultados" (la tabla clásica muestra el vacío en una fila), "Taller" no clickeable (prototipo `NAV_G`) y título de gtorres (Encargado de Reportes). Verificación `--e2e e2e/work-orders/work-orders --workers 1`: 31/31; `--e2e e2e/auth --workers 1`: 40/40. Con varios workers fallan por tiempo de carga (pasan con 1). Pendiente para el paso 7: el comentario de `app/router/HomePage.tsx` sigue diciendo que el Jefe de Taller no tiene módulos.
- 2026-12-21 — Paso 6 (verificación completa) hecho: `verificar.mjs --front --workers 1` → lint ✅, build ✅, E2E (todos los sprints) 346/346 ✅.
- 2026-12-21 — Paso 7 (documentación) hecho: `frontend-estructura.md` (domain/workOrders.ts, estado de work-orders, roles JT/ERP, ruta, HomePage), `frontend-mocks.md` (tabla de mocks, rsanchez, sección Órdenes de trabajo), `pruebas-frontend.md` (árbol, fila de Sprint 4, nota del título viejo de change-password), `features/work-orders/README.md` (nuevo) y el comentario de `HomePage.tsx`. Verificación `--front --rapido`: lint y build en verde.
- 2026-12-21 — Paso 8 (revisión): revisor-front → requiere cambios (3 correcciones menores de documentación descriptiva: texto propio faltante en el README y dos frases con tono de bitácora). Sin cambios de código ni tests. Observaciones fuera del plan: formatDay triplicado y título viejo de change-password.
- 2026-12-21 — Correcciones de la revisión aplicadas (aprobadas): README (texto propio "No se encontró la orden de trabajo."), frontend-mocks.md y pruebas-frontend.md (sin tono de bitácora). Verificación `--front --rapido`: lint y build en verde.
- 2026-12-21 — Paso 9 (cierre): tests-front.md con todos los E2E en verde (31 de la feature + el ajuste de `auth/session`); HU cerrada. Quedan como tareas aparte: unificar en `shared/` el formateador de fechas sin hora (copias en requests, quotations y work-orders) y el título del test "Cambiar contraseña con un rol sin módulos" (usa a rsanchez, que ya tiene módulo). Sin commit ni push: los decide el desarrollador.
