# Plan de tests del front — HU-67 Consultar Solicitudes de Cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el del frontend; el del backend es `escenarios-back.md`) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

`escenarios.md` está escrito desde la API (L = `GET /quotation-requests`, D = `GET /quotation-requests/{id}`).
Acá cada fila se prueba por lo que el usuario ve en la pantalla que usa esa respuesta.

Archivo: `e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts` (el de la feature; ya tiene los
`describe` de DTC-2 `@sprint3`). Los de esta HU van en `describe` nuevos `[DTC-252][CU-67] …` con `@sprint4`.

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | › `[DTC-252][CU-67] Consultar solicitudes` › el EC ve el listado con número, cliente (encargado y fábrica), descripción, fecha, estado y asignado | ✅ |
| 1 (formato) | E2E | › `[DTC-252][CU-67] Consultar solicitudes` › el listado destaca el número, el cliente, la descripción y "Ver" como en el prototipo | ✅ |
| 2 | E2E | › `[DTC-252][CU-67] Consultar solicitudes` › el listado ordena por fecha de solicitud, de la más reciente a la más antigua | ✅ |
| 3 | → | ya cubierto por `quotation-requests.e2e.spec.ts › [DTC-2][CU-13] Registrar solicitud de cotización › el listado muestra las solicitudes de la semilla y busca por cliente o descripción` (sesión ERP) | — |
| 4 | — | sin test en el navegador: forma de la respuesta (qué claves trae cada ítem); la pantalla no la observa | — |
| 5 | E2E | › `[DTC-252][CU-67] Consultar solicitudes` › buscar "COT-123" muestra solo esa solicitud | ✅ |
| 6 | E2E | › `[DTC-252][CU-67] Consultar solicitudes` › busca por el nombre de un encargado cliente | ✅ |
| 7 | E2E | › `[DTC-252][CU-67] Consultar solicitudes` › busca por el nombre de una fábrica | ✅ |
| 8 | → | ya cubierto por `› [DTC-2][CU-13] … › el listado muestra las solicitudes de la semilla y busca por cliente o descripción` (busca "4512", N.º de pedido) | — |
| 9 | → | ya cubierto por el mismo test (busca "camisa", palabra de la descripción) | — |
| 10 | E2E | › `[DTC-252][CU-67] Consultar solicitudes` › la búsqueda no distingue mayúsculas ni acentos y se actualiza a medida que se escribe ("EJE", "transmision") | ✅ |
| 11 | → | cubierto por el test del escenario 10 (mismo test: mayúsculas y acentos) | — |
| 12 | E2E | › `[DTC-252][CU-67] Consultar solicitudes` › sin coincidencias avisa y "Limpiar búsqueda" vuelve a mostrar todas | ✅ |
| 13 | E2E | › `[DTC-252][CU-67] Consultar solicitudes` › sin solicitudes registradas lo informa y al ERP le ofrece registrar la primera (el EC no la ve) | ✅ |
| 14 | E2E | › `[DTC-252][CU-67] Consultar solicitudes` › al pasar de página mantiene el orden y la búsqueda | ✅ |
| 15 | E2E | › `[DTC-252][CU-67] Sólo las asignadas a mí` › la búsqueda se combina con el filtro de asignadas | ✅ |
| 16 | E2E | › `[DTC-252][CU-67] Sólo las asignadas a mí` › el EC con solicitudes asignadas arranca viendo solo las suyas y puede quitar el filtro | ✅ |
| 17 | — | sin test en el navegador: la pantalla siempre manda el `id` del usuario de la sesión, nunca uno que no sea de un usuario | — |
| 18 | E2E | › `[DTC-252][CU-67] Sólo las asignadas a mí` › el EC sin solicitudes asignadas arranca viendo todas | ✅ |
| 19 | E2E | › `[DTC-252][CU-67] Ofertas vencidas` › el EC ve la etiqueta en el listado y el aviso en el detalle; el ERP no los ve | ✅ |
| 20 | — | sin test en el navegador: el cálculo de `expiredOffersWarning` es del backend; la pantalla solo muestra el valor que recibe (cubierto por 19) | — |
| 21 | — | ídem 20 | — |
| 22 | — | ídem 20 (vencimiento de ayer, sin días de gracia, D-117) | — |
| 23 | — | ídem 20 (`QUOTED` con `expiresAt` anterior a hoy, D-117) | — |
| 24 | — | ídem 20 | — |
| 25 | — | sin test en el navegador: tiempo de respuesta del backend (RNF05) contra los mocks no dice nada | — |
| 26 | E2E | › `[DTC-252][CU-67] Detalle de la solicitud` › al elegir una solicitud del listado abre su detalle con número, estado, fecha, N.º de pedido, asignado y descripción | ✅ |
| 27 | E2E | › `[DTC-252][CU-67] Detalle de la solicitud` › el recuadro "Cliente" muestra encargado, contacto, fábrica y código, rubro, CUIT y condición de pago | ✅ |
| 28 | E2E | › `[DTC-252][CU-67] Detalle de la solicitud` › el ERP abre la ficha del encargado con "Ver encargado"; el EC no tiene ese acceso | ✅ |
| 29 | E2E | › `[DTC-252][CU-67] Detalle de la solicitud` › la documentación se ve agrupada; un PDF y una foto se abren en el visor y un STEP se descarga | ✅ |
| 30 | E2E | › `[DTC-252][CU-67] Detalle de la solicitud` › las cotizaciones muestran número, estado, responsable, ítems, precio final y vencimiento, y "Ver" abre la cotización | ✅ |
| 31 | E2E | › `[DTC-252][CU-67] Detalle de la solicitud` › una cotización sin ítems dice "sin precio" y una sin emitir no muestra vencimiento | ✅ |
| 32 | E2E | › `[DTC-252][CU-67] Detalle de la solicitud` › sin documentación, N.º de pedido ni cotizaciones lo indica | ✅ |
| 33 | E2E | › `[DTC-252][CU-67] Acciones según el estado` › una solicitud Concretada avisa que no admite nuevas cotizaciones y no ofrece acciones | ✅ |
| 34 | E2E | › `[DTC-252][CU-67] Acciones según el estado` › una solicitud Desestimada muestra fecha, usuario y motivo, y no ofrece acciones | ✅ |
| 35 | → | cubierto por 33 y 36: en esos estados no aparece el aviso de desestimación | — |
| 36 | E2E | › `[DTC-252][CU-67] Acciones según el estado` › el EC ve "Cotizar" sin cotizaciones o "+ Nueva cotización" con cotizaciones, y "Desestimar" deshabilitado (HU-62) | ✅ |
| 36 | E2E | › `[DTC-252][CU-67] Acciones según el estado` › el ERP ve "Modificar" deshabilitado (a futuro) y no ve "Cotizar" ni "Desestimar" | ✅ |
| 37 | E2E | › `[DTC-252][CU-67] Detalle de la solicitud` › el historial muestra los cambios de la solicitud y de sus cotizaciones, del más antiguo al más reciente | ✅ |
| 38 | — | sin test en el navegador: qué se borra del historial al eliminar un borrador es del backend | — |
| 39 | → | ya cubierto por `› [DTC-2][CU-13] Solicitudes: permisos por rol › Encargado de Cotización › ve el listado sin "Registrar" y no puede abrir el alta`; "Modificar" para el EC, por el test del EC de 36 | — |
| 40 | E2E | › `[DTC-252][CU-67] Acceso restringido` › el Jefe de Taller ve acceso denegado en el listado | ✅ |
| 41 | E2E | › `[DTC-252][CU-67] Acceso restringido` › el Jefe de Taller ve acceso denegado en el detalle | ✅ |
| 42 | — | sin test propio: el `401` lo maneja la sesión para todas las pantallas (`e2e/auth/session.e2e.spec.ts`) | — |
| 43 | — | ídem 42 | — |
| 44 | E2E | › `[DTC-252][CU-67] Detalle de la solicitud` › una solicitud que no existe muestra que no se encontró | ✅ |
| 45 | E2E | › `[DTC-252][CU-67] Detalle de la solicitud` › una URL con un identificador no válido muestra que no se encontró | ✅ |
| 46 | — | sin test en el navegador: la pantalla nunca manda `page` fuera de rango | — |
| 47 | — | ídem 46 (`limit`) | — |
| 48 | — | ídem 46 (`search` de más de 120: el buscador lo limita) | — |
| 49 | — | ídem 46 (`assigneeId`) | — |
| 50 | — | ídem 46 | — |
| 51 | — | ídem 46 | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts` (se suman
  `describe` nuevos; los de DTC-2 no se tocan).
- Etiqueta: `@sprint4` · Jira: `DTC-252` · CU: `CU-67`
- Mocks de la feature: `src/features/requests/api/requests.db.ts`, `requests.mocks.ts`,
  `quotation-requests.mocks.ts`; las cotizaciones de cada solicitud, `src/features/quotations/api/quotations.db.ts`;
  los archivos, `src/features/files/api/files.db.ts`.
- Usuarios de prueba por rol: EC con asignadas → `fpaz`; EC sin asignadas → `superadmin` (activo, con EC y sin asignadas; `ogimenez` está dado de baja: no se usa); ERP → `mrios`;
  sin acceso → `rsanchez` (JT).
- Ruta nueva: `/solicitudes/:id` (ya está en `e2e/support/routes.ts` como `detail.request`). "Ver" de una
  cotización lleva a `detail.quotation` (`/cotizaciones/:id`), que todavía no tiene pantalla (HU-15): se
  verifica solo la URL.
- Decisiones de la desarrolladora (2026-12-18) que fijan lo que se espera:
  - "Ofertas vencidas" (etiqueta y aviso) solo para el EC.
  - "Desestimar" (EC) y "Modificar" (ERP) se ven **deshabilitados**.
  - "Ver encargado" solo para el ERP.
  - El precio final lo ven los dos roles.

## Faltan en los mocks

- Esc. 14 (paginación): la semilla tenía 17 solicitudes y la página es de 20. Resuelto (2026-12-18, aprobado): se suman COT-103 a COT-106 a `requests.db.ts` (las más antiguas, de dcastro, sin archivos ni cotizaciones); con 21 hay una segunda página y la próxima registrada sigue siendo COT-124.

(se completa con lo que informe el autor-e2e)

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 29 | 33 |
| Escenarios sin test (—) | 17 | 17 |
| Escenarios ya cubiertos (→) | 6 | 6 |

Al paso 2: 12 en verde (lo que el listado y los mocks ya resuelven) y 21 en rojo. Los de más: los esc. 13, 19 y 28
van en un test por rol, y se suma que el ERP también ve el precio final (decisión 1).

## Revisión manual

- El visor de un PDF y de una foto (se reutiliza el de DTC-245) y la descarga del STEP sin alterarlo: el E2E
  verifica que se abre el visor y que se pide la descarga, no el contenido.
