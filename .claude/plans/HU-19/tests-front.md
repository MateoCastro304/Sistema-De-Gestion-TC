# Plan de tests del front — HU-19 Consultar Órdenes de Trabajo

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

## Escenario → test

Cada escenario va **una sola vez** (`rules/frontend-tests.md`). Los que solo se ven en el backend (una regla
que la pantalla no puede provocar con los mocks, una escritura en la base) van con `—` y el motivo.

Archivo: `e2e/work-orders/work-orders/work-orders.e2e.spec.ts` (abreviado `wo`).

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `wo` › `[DTC-7][CU-19] Consultar órdenes de trabajo` › sin filtros muestra las que no están facturadas ni canceladas, de la más reciente a la más antigua | ✅ |
| 2 | E2E | `wo` › … › cada fila muestra N.º de OT, cotización, descripción, cantidad, estado, entrega pactada y "Ver" | ✅ |
| 3 | E2E | `wo` › … › filtra por En construcción | ✅ |
| 4 | E2E | `wo` › … › filtrando por Facturado muestra las facturadas | ✅ |
| 5 | E2E | `wo` › … › filtrando por Cancelado muestra las canceladas | ✅ |
| 6 | E2E | `wo` › … › el filtro de estado ofrece "En curso", "Demoradas" y los ocho estados | ✅ |
| 7 | E2E | `wo` › … › busca por descripción en forma parcial y sin distinguir mayúsculas ("eje") | ✅ |
| 8 | E2E | `wo` › … › la búsqueda no distingue acentos ("transmision") | ✅ |
| 9 | E2E | `wo` › … › combina estado Pendiente de construcción y descripción "eje" | ✅ |
| 10 | E2E | `wo` › … › sin resultados avisa "No hay órdenes de trabajo para esos filtros." y "Limpiar filtros" los limpia | ✅ |
| 11 | E2E | `wo` › … › "Más antiguas primero" invierte el orden | ✅ |
| 12 | — | sin test en el navegador: el desempate por número a igual alta es una regla del servidor; la pantalla muestra el orden que recibe | — |
| 13 | E2E | `wo` › … › una OT demorada muestra "Demorada · N días de atraso", conserva su estado y su detalle avisa la demora con su estado real | ✅ |
| 14 | — | sin test en el navegador: el límite "el mismo día de la entrega no se marca" lo calcula el servidor (control diario); la pantalla solo lee `delayed` | — |
| 15 | E2E | `wo` › … › una OT Finalizada que se entregó tarde no se muestra como demorada | ✅ |
| 16 | E2E | `wo` › … › muestra los indicadores Por comprar material, Por construir, En construcción y Demorados | ✅ |
| 17 | E2E | `wo` › … › los indicadores no cambian al filtrar | ✅ |
| 18 | E2E | `wo` › … › "Demoradas" (o el indicador Demorados) muestra solo las demoradas en curso | ✅ |
| 19 | — | sin test en el navegador: la pantalla nunca envía `delayed=false` (contrato L7290) | — |
| 20 | — | sin test en el navegador: cómo reparte `delayed` la lista sin `status` es del servidor; lo que la pantalla usa lo cubre el 18 | — |
| 21 | — | sin test en el navegador: la paginación es `Pagination` de `shared/`, ya probada en los demás listados; la semilla no llega a 20 OT | — |
| 22 | E2E | `wo` › … › "Ver" abre el detalle con sus datos, la hoja de ruta (plan cotizado), plano y archivos e historial | ✅ |
| 23 | E2E | `wo` › … › el detalle ofrece las acciones de su estado "A futuro", que avisan que son del próximo sprint | ✅ |
| 24 | E2E | `wo` › … › la lista no muestra ni recibe precios, descuentos, costos ni precio pactado | ✅ |
| 25 | E2E | `wo` › … › el detalle no muestra ni recibe importes | ✅ |
| 26 | E2E | `wo` › `[DTC-7][CU-19] Acceso` › el Jefe de Taller entra a Órdenes de trabajo desde el menú (y es su inicio) | ✅ |
| 27 | E2E | `wo` › `… Acceso` › el Encargado de Recepción también la consulta | ✅ |
| 28 | E2E | `wo` › `… Acceso` › EC, AT, ER y AS no la ven en el menú y reciben "Acceso denegado" | ✅ |
| 29 | E2E | `wo` › `… Acceso` › EC, AT, ER y AS reciben "Acceso denegado" en el detalle | ✅ |
| 30 | — | sin test en el navegador: la suma de roles es `canAccess()`/`hasAnyRole()`, la misma de todos los módulos; la semilla no tiene un JT+EC | — |
| 31 | — | sin test en el navegador: el 401 sin sesión lo maneja la sesión (`RequireSession`), cubierto en `e2e/auth/session.e2e.spec.ts` | — |
| 32 | — | sin test en el navegador: la renovación del `accessToken` es de `http`, cubierta en `e2e/auth/session.e2e.spec.ts` | — |
| 33 | E2E | `wo` › … › el detalle de una OT inexistente avisa que no existe | ✅ |
| 34 | — | sin test en el navegador: `400 INVALID_PATH_PARAMETER` lo valida el servidor; la pantalla solo navega con ids de la lista | — |
| 35 | — | sin test en el navegador: la pantalla nunca envía `page` inválido | — |
| 36 | — | sin test en el navegador: la pantalla nunca envía `limit` inválido | — |
| 37 | — | sin test en el navegador: el estado sale de un desplegable con los valores del contrato | — |
| 38 | — | sin test en el navegador: el orden sale de un desplegable con `desc` y `asc` | — |
| 39 | — | sin test en el navegador: validación del servidor (`search` > 120 caracteres) | — |
| 40 | — | sin test en el navegador: la pantalla solo envía `delayed=true` | — |
| 41 | — | sin test en el navegador: el front no tiene escrituras sobre `/work-orders` | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/work-orders/work-orders/work-orders.e2e.spec.ts`
- Etiqueta: `@sprint4` · Jira: `DTC-7` · CU: `CU-19`
- Mocks de la feature: `src/features/work-orders/api/work-orders.mocks.ts`, `src/features/work-orders/api/work-orders.db.ts` (las OT salen de `src/features/quotations/api/quotations.db.ts`)
- Usuarios de prueba por rol: JT → `rsanchez`; ERP → `mrios`; EC → `fpaz`; AT → `lbenitez`; ER → `gtorres`; AS → `wcastro`
- Ruta nueva: `/ordenes-de-trabajo` (listado) y `/ordenes-de-trabajo/:id` (detalle); se suman a `e2e/support/routes.ts`
- Decisiones del desarrollador que afectan los tests: las acciones del detalle aparecen "A futuro" y avisan que son del próximo sprint; el aviso de demora dice "Sigue <estado real> hasta que se registre su finalización."
- Ajuste fuera de la feature: `e2e/auth/session.e2e.spec.ts` › "un rol sin módulos ve el inicio vacío" usa `rsanchez` (JT), que ahora tiene módulo: pasa a `gtorres` (ER, sin módulos).

## Faltan en los mocks

Nada (autor-e2e, 2026-12-21). Supuso que el id de la OT es el correlativo de su número (OT-0003 → 3), como hace `work-orders.db.ts`.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 25 (+1 ajustado en `session.e2e.spec.ts`) | 31 (28 y 29 van uno por rol: 4 + 4) · +1 ajustado en `session.e2e.spec.ts` |
| Escenarios sin test (—) | 16 | |

## Revisión manual

- Estilos del listado y del detalle contra el prototipo (tarjetas de indicadores, etiqueta de demora, aviso).

Correcciones del spec (2026-12-21, autor-e2e): (1) el listado usa el `Table` clásico, que muestra el estado vacío dentro de una fila: "sin resultados" verifica que no queda ninguna OT (`/OT-\d{4}/` en 0), no `rows()` en 0; (2) en el prototipo V4.0 y en `AppLayout` el grupo "Taller" es un título de sección no clickeable: el JT entra con el link "Órdenes de trabajo" y los roles sin acceso verifican que ese link no está; (3) el título de `gtorres` pasa a "Encargado de Reportes". Resultado: 31/31 con 1 worker.
