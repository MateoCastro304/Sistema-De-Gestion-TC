# Progreso del front — HU-67 Consultar Solicitudes de Cotización

Estado: cerrada
Plan aprobado: sí (2026-12-18)
Rama: `feature/DTC-252-list-quote-requests-frontend`
HU: `docs/dominio/historias-de-usuario/sprint4/hu-67-consultar-solicitudes-de-cotizacion.md` (Jira: DTC-252)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`
Feature: `frontend/src/features/requests/` (a confirmar en el plan) · E2E: `frontend/e2e/requests/<feature>/` (a confirmar en el plan) · `@sprint4`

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
Rutas relativas a `frontend/src/` salvo que digan otra cosa.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Mocks y tipos al día con el contrato del Sprint 4: orden por fecha, `assigneeId`, `expiredOffersWarning`, `dismissal.at`, `history`; semilla con Concretada, ofertas vencidas y clave para "sin solicitudes" | `features/requests/types/request.ts`, `types/quotation-request.ts`, `api/requests.db.ts`, `api/requests.mocks.ts`, `api/quotation-requests.mocks.ts`; si hace falta una cotización adjudicada o vencida, `features/quotations/api/quotations.db.ts` | `verificar.mjs --front --rapido` (+ E2E de la feature y de quotations, que leen la misma semilla) | ✅ | 2026-12-18 |
| 2 | Tests E2E (autor-e2e; rojo por la razón correcta) | `frontend/e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts` | `verificar.mjs --front --rapido --e2e e2e/requests/quotation-requests` (rojo esperado en los `@sprint4`) | ✅ | 2026-12-20 |
| 3 | API: filtro `assigneeId`, query de "tengo asignadas" (`limit=1`), keys | `features/requests/api/quotation-requests.api.ts`, `quotation-requests.queries.ts`, `quotation-requests.keys.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-20 |
| 4 | Componentes: fila del listado que abre el detalle y etiqueta "Ofertas vencidas"; tarjetas del detalle (datos, cliente, documentación, cotizaciones, historial), aviso de estado y acciones | `features/requests/components/QuotationRequestsTable.tsx` y nuevos `components/Request*.tsx` y `utils/requestDetail.ts` (el lint no admite la subcarpeta) | `verificar.mjs --front --rapido` | ✅ | 2026-12-20 |
| 5 | Pantalla y conexión: página de detalle, "Sólo las asignadas a mí" en el listado, ruta `/solicitudes/:id`, `index.ts`, `paths.ts` | `features/requests/pages/QuotationRequestDetailPage.tsx` (nuevo), `pages/QuotationRequestsPage.tsx`, `utils/paths.ts`, `index.ts`, `app/router/index.tsx`, `styles/styles.css` | `verificar.mjs --front --rapido --e2e e2e/requests/quotation-requests` (verde) | ✅ | 2026-12-20 |
| 6 | Verificación completa | — | `verificar.mjs --front` | ✅ | 2026-12-20 |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/frontend-*.md`, `docs/testing/pruebas-frontend.md`, README de la feature | relectura contra el código | ✅ | 2026-12-20 |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ | 2026-12-20 |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-67/**` | — | ✅ | 2026-12-21 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-18 — Aprueba todas las propuestas de las dudas: (1) el precio final lo ven ERP y EC; (3) el mock
  responde `VALIDATION_ERROR` genérico; (4) orden del contrato: `requestDate` desc, después `number` desc;
  (5) el mock busca campo por campo, sin `code` de fábrica; (6) "Ofertas vencidas" solo al EC; (7) tipos de
  ids como el contrato; (8) esc. 18 y 19 se implementan; (9) el mock usa la fecha de Córdoba.
  Pantalla: (A) "Desestimar" visible y deshabilitado para el EC, lo conecta la HU-62; (B) "Modificar"
  visible y deshabilitado para el ERP, marcado "a futuro"; (C) "Ver" de una cotización lleva a
  `/cotizaciones/:id` (HU-15) y el E2E verifica solo la URL; (D) "Ver encargado" solo para el ERP. El
  historial se arma en la semilla de los mocks.
- 2026-12-20 — "Modificar" (ERP) se muestra deshabilitado como excepción a `rules/frontend.md` ("no se programa, ni
  deshabilitado"): el contrato lo lista entre las acciones del ERP ("A futuro: sin endpoint").

## Pendientes

- (ninguno)

## Bitácora

- 2026-12-18 — Arranque: HU, contrato (Sprint 4) y prototipo (V4.0) resueltos; `node_modules` presente; rama `feature/DTC-252-list-quote-requests-frontend` creada por el desarrollador.
- 2026-12-18 — Cotejo con Jira (fase 0.5) frenado: el conector de Atlassian no está disponible en la sesión. Se pide conectarlo.
- 2026-12-18 — Cotejo con Jira: ok (2026-12-18), sobre el texto de DTC-252 que pegó la desarrolladora (sin conector). Historia y 21 escenarios coinciden; única diferencia de redacción en el escenario 21 ("acceder a las solicitudes" en Jira vs "acceder a la consulta de solicitudes" en la HU), equivalente: no se cambia nada. Título y sprint no venían en el texto: se toman de la HU. Especificación delegada en analista-spec.
- 2026-12-18 — analista-spec: `escenarios.md` con 51 escenarios y 9 dudas. Lo ya hecho (HU-13): listado, búsqueda, paginación, alta; `GET /quotation-requests/{id}` con API y mock. Falta: pantalla de detalle, `history`, `assigneeId`, `expiredOffersWarning`, orden por fecha, `dismissal.at`. Se presentan las dudas, con las propuestas para la pantalla, a la desarrolladora.
- 2026-12-18 — Plan aprobado. Paso 1: tipos y mocks editados. La verificación no corre: `frontend/node_modules` está vacía (no hay `eslint`). Se pide `npm install` a la desarrolladora.
- 2026-12-18 — `npm install` hecho. Paso 1: lint y build en verde; los E2E no corren porque falta el navegador de Playwright. Se pide `npx playwright install chromium`.
- 2026-12-18 — Paso 1 hecho. Verificación: lint y build ✅; E2E requests/quotation-requests 16/16 (2 al reintentar); files 12/12 (2 al reintentar); quotations 131/153 en paralelo, y los 16 que fallaron pasan solos con `--workers 1` (commercial-conditions 24/24, assembly-components 23/23): cortes por tiempo, no por la semilla. No se tocó `quotations.db.ts`.
- 2026-12-18 — autor-e2e: 31 tests @sprint4. Corrida: 29 fallan, la mayoría por un selector imposible del test (`row(page, /COT-123\b/)`: la fila junta las celdas sin espacio y `\b` no coincide). Faltan el esc. 14 (la semilla no tiene segunda página) y un EC activo sin asignadas (`ogimenez` está dado de baja). Se pide decisión antes de volver a delegar.
- 2026-12-18 — Aprobado: se suman COT-103 a COT-106 a `requests.db.ts` (ajuste del paso 1, para la paginación) y el esc. 18 usa `superadmin`. Hecho el cambio de la semilla; se devuelven los tests al autor-e2e con el selector, el esc. 13 exacto, el esc. 18 y el esc. 14.
- 2026-12-20 — Paso 2: autor-e2e entregó 33 tests @sprint4 (corregidos el selector `\b` y el conteo de filas con la lista vacía). Corrida: 21 en rojo por la razón correcta (faltan el detalle, la casilla y la etiqueta), 12 en verde (uno, "ordena por fecha", falló en la suite y pasa solo: carga). Regresión: `[DTC-2] registra con una fecha anterior a la propuesta` falla siempre desde que la semilla tiene 21 solicitudes: con el orden por fecha del contrato, la registrada con 15/01/2026 es la más antigua y cae en la página 2. Se pide decisión.
- 2026-12-20 — Aprobado: el autor-e2e ajusta `[DTC-2] registra con una fecha anterior a la propuesta` para buscar COT-124 antes de verificar la fecha (queda en la página 2 por el orden del contrato).
- 2026-12-20 — Paso 2 hecho. `verificar.mjs --front --rapido --e2e e2e/requests/quotation-requests --workers 2`: lint ✅, build ✅, E2E 49: DTC-2 16/16 ✅; DTC-252 12 en verde (1 al reintentar) y 21 en rojo por la razón correcta.
- 2026-12-20 — Paso 3 hecho: `useHasAssignedRequests` y `enabled` en `useQuotationRequests`; `quotation-requests.keys.ts` no hizo falta. `verificar.mjs --front --rapido`: lint ✅, build ✅. Pendiente de decidir antes del paso 4: "Modificar" deshabilitado contra `rules/frontend.md`.
- 2026-12-20 — Paso 4 hecho: tabla del listado con las columnas del contrato y 8 componentes `Request*` + `utils/requestDetail.ts`. `verificar.mjs --front --rapido`: lint ✅, build ✅. Los E2E del listado NO corrieron: el puerto 5180 lo usa el Vite de otro proyecto de la desarrolladora. Por decidir antes del paso 5: sumar `styles/styles.css` al plan (historial, grupos de documentos, adjuntos solo en celular) y ajustar las dos aserciones de E2E que buscan `COT-n` en un heading (en el prototipo va en el subtítulo).
- 2026-12-20 — Aprobado el paso 5 con dos ajustes: se suma `styles/styles.css` y el autor-e2e corrige las dos verificaciones que buscan `COT-n` en un heading (en el prototipo el título es "fábrica · descripción" y el número va en el subtítulo).
- 2026-12-20 — Paso 5 hecho: página de detalle, ruta `/solicitudes/:id`, "Sólo las asignadas a mí", estilos. El autor-e2e corrigió tres verificaciones (las dos del heading y la de COT-9999, que pasaba siempre). E2E de requests/quotation-requests: 49/49 sin reintentos, corridos en el puerto 5197 con una configuración temporal ya borrada, porque el 5180 lo usa otro proyecto de la desarrolladora; falta repetirlos con `verificar.mjs`. Después de esa corrida solo se sumó `min-width: 0` a `.detail-main`/`.detail-aside` (en celular la tabla de cotizaciones ensanchaba el detalle), medido a 390 px. El encabezado del listado cuenta todas las registradas, sin la búsqueda ni el filtro (contrato §3.11).
- 2026-12-20 — Paso 6 aprobado, sin correr: el puerto 5180 sigue ocupado por otro proyecto de la desarrolladora (Vite y un contenedor de Docker). Se le pide liberarlo.
- 2026-12-20 — Paso 6 hecho: `verificar.mjs --front --workers 1`: lint ✅, build ✅, E2E 348/348 ✅ (21 min). Quedan cubiertos los E2E de quotations y files que no se habían repetido desde la semilla del paso 1.
- 2026-12-20 — Paso 7 hecho: README de requests (listado, detalle, fuera de alcance), `frontend-estructura.md` (ruta `/solicitudes`), `frontend-mocks.md` (clave sin solicitudes, listado, historial y semilla de HU-67) y `pruebas-frontend.md` (fila de DTC-252). Releídos contra el código.
- 2026-12-20 — revisor-front: requiere cambios en el punto 6 (tests). (a) Las dos verificaciones del precio final (`toContainText(/\d/)`) pasan aunque no se muestre el precio. (b) `/solicitudes/abc` escrito a mano en vez de salir de `routes.ts`. Observación previa a la HU: `frontend-estructura.md:70` contradice la línea 72. Se propone la corrección a la desarrolladora.
- 2026-12-21 — Correcciones de la revisión aprobadas. El autor-e2e corrigió el precio (`$ 218.262,00`) y la URL (`ROUTES`); se sacó el fragmento viejo de `frontend-estructura.md:70`. Segunda vuelta: el test de paginación con búsqueda no distinguía el filtro ("COT-1" coincidía con las 21) y era intermitente (el clic competía con el retardo de 300 ms). Con aprobación, se sumaron COT-98 y COT-99 a la semilla (23 en total), se actualizó `frontend-mocks.md` y el autor-e2e ajustó el test. `verificar.mjs --front --rapido --e2e e2e/requests/quotation-requests --workers 1`: lint ✅, build ✅, E2E 49/49 ✅. Tercera vuelta del revisor-front: lista para cerrar. Paso 8 hecho.
- 2026-12-21 — Paso 9 hecho: `tests-front.md` con las 29 filas E2E de DTC-252 en ✅ (49/49 en la última corrida de requests/quotation-requests; 348/348 en la completa del paso 6). HU cerrada, sin commitear. HU-62 queda destrabada: ya existe el detalle de la solicitud.
- 2026-12-29 — Comentario de revisión: el listado no se veía como el prototipo (gris y chico). Plan de 4 pasos aprobado. Paso 1: la rama avanzó hasta `develop` (76dcb27). Paso 2: `main--lista`/`main--legible` en `/solicitudes` y `main--legible` en el detalle (`AppLayout.tsx`), clases del prototipo y anchos en `QuotationRequestsTable.tsx`, y esos estilos para las filas en grid en `styles.css`. Paso 3: el autor-e2e sumó el test del formato. Una primera corrida con 3 workers dio 58 bien, 4 al reintentar y 2 en rojo, con la máquina al 100 % de CPU. `verificar.mjs --front --rapido --e2e e2e/requests --workers 1`: lint ✅, build ✅, E2E 65/65 ✅ sin reintentos. Falta el paso 4: README, verificación completa y cierre.
- 2026-12-29 — Paso 4 hecho: README de requests (fila "Aspecto") y conteo de DTC-252 en `pruebas-frontend.md` (35 tests). `verificar.mjs --front --workers 2`: lint ✅, build ✅, E2E 473/473 ✅ (2 al reintentar: `auth/change-password` y `navigation/back`; 38 min). Arreglo cerrado, sin commitear.
- 2026-12-29 — A pedido de la desarrolladora, el mismo formato se aplica al listado de Cotizaciones (CU-15, de otra HU) en esta rama: `AppLayout.tsx` (`STYLED_LISTS`), `QuotationsTable.tsx` (clases y anchos) y README de quotations. No se tocaron sus columnas, filtros ni el detalle. Verificado después de la corrida completa con `verificar.mjs --front --rapido --e2e` sobre quotations/consult (17/17), navigation/back (11/11) y requests (65/65), sin reintentos.
