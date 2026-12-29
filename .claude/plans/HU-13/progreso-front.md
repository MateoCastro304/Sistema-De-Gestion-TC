# Progreso del front — HU-13 Registrar Solicitud de Cotización

Estado: cerrada
Plan aprobado: sí (2026-12-06)
Rama: feature/DTC-2-register-quotation-request-frontend
HU: `docs/dominio/historias-de-usuario/sprint3/hu-13-registrar-solicitud-de-cotizacion.md` (Jira: DTC-2)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`
Feature: `frontend/src/features/requests/` · E2E: `frontend/e2e/requests/quotation-requests/` · `@sprint3`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests E2E (frontend/e2e/) quedan reservados al autor-e2e (hook guardia, G13).
  - escenarios.md es el mismo que usa la HU de backend: si ya existe, se reutiliza.
-->

## Pasos

Mocks → tests → pantalla. Rutas relativas a `frontend/src/` salvo que digan otra cosa.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Mocks al día con el contrato: tipos, tabla y handlers de solicitudes; `GET /managers` del contrato; semillas del prototipo; roles | `features/requests/types/quotation-request.ts`, `features/requests/api/quotation-requests.{db,mocks}.ts`, `features/catalogs/customers/api/customers.{db,mocks}.ts`, `features/catalogs/users/api/users.db.ts`, `domain/roles.ts`, `app/mocks/handlers.ts` | `verificar.mjs --front --rapido --e2e e2e/catalogs` (semillas tocadas) + `e2e/auth` | ✅ | sí |
| 2 | Proyecto `sprint-3` de Playwright + tests E2E (los escribe el autor-e2e; fallan en rojo por la razón correcta) | `frontend/playwright.config.ts`, `frontend/package.json` (script); autor-e2e: `frontend/e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts`, `frontend/e2e/support/routes.ts`, `frontend/e2e/support/session.ts` | `verificar.mjs --front --rapido --e2e e2e/requests/quotation-requests` (rojo esperado) | ✅ | sí |
| 3 | API: llamadas, keys y queries (alta, listado, asignables, encargados, subida y confirmación de archivos) | `features/requests/api/quotation-requests.{api,keys,queries}.ts`, `features/requests/types/**` | `verificar.mjs --front --rapido` | ✅ | sí |
| 4 | Componentes: schema, buscador del encargado, documentación por grupo, formulario, confirmación, tabla | `features/requests/schemas/quotation-request.schema.ts`, `features/requests/components/{ManagerPicker,DocumentsField,QuotationRequestForm,QuotationRequestsTable}.tsx`, `features/requests/utils/{documents,errorMessages}.ts`, `styles/styles.css` | `verificar.mjs --front --rapido` | ✅ | sí |
| 5 | Pantallas y conexión: listado, alta, ruta, menú "Cotizaciones › Solicitudes", permisos por URL, `index.ts` | `features/requests/pages/{QuotationRequestsPage,NewQuotationRequestPage}.tsx`, `features/requests/index.ts`, `app/router/index.tsx`, `app/layouts/AppLayout.tsx`, `features/catalogs/panels/panels.ts` | `verificar.mjs --front --rapido --e2e e2e/requests/quotation-requests` (verde) | ✅ | sí |
| 6 | Verificación completa | — | `verificar.mjs --front` (lint y build OK; E2E 118/118 con `--workers=1`, sin marca por RAM) | ✅ | sí |
| 7 | Documentación descriptiva (`rules/docs.md`) + huecos del contrato | `docs/arquitectura/frontend.md`, `frontend-estructura.md`, `frontend-mocks.md`, `docs/testing/pruebas-frontend.md`, `features/requests/README.md`, `docs/seguimiento/inconsistencias-documentales.md` | relectura contra el código | ✅ | sí (permiso explícito para `docs/`) |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front (1.ª vuelta: requiere cambios, 4 hallazgos; 2.ª vuelta: lista para cerrar) | ✅ | sí |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-13/**` | — | ✅ | sí |
| 10 | Correcciones de la revisión: "‹ Solicitudes" con confirmación, aviso de subida que nombra el archivo, vacíos del listado del prototipo, `pruebas-frontend.md` | `features/requests/{pages/NewQuotationRequestPage,pages/QuotationRequestsPage,components/QuotationRequestForm}.tsx`, `features/requests/utils/errorMessages.ts`, `features/requests/README.md`, `docs/testing/pruebas-frontend.md` | `verificar.mjs --front --rapido` + E2E `e2e/requests` con 1 worker | ✅ | sí |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-06 — "Sí, todas" (acepta las recomendaciones A a E y el tratamiento de las dudas 1 a 11 del analista):
  - A. HU-13 incluye elegir archivos, validarlos en el navegador y subir + confirmar después del alta
    (§3.15: `POST …/documents`, PUT a la URL firmada, `…/confirm`). Miniaturas, visores e impresión
    (DTC-245) quedan afuera.
  - B. Listado básico en `/solicitudes` (`GET /quotation-requests`, búsqueda, botón "Registrar") + alta.
    Al confirmar se vuelve al listado con el aviso. El detalle de la solicitud queda para otra historia.
  - C. El mock de `GET /managers` suma `search`, `includeInactive` y el resumen `factory` sin romper los
    parámetros viejos. Los escenarios 13 y 14 de la HU ("+ Nuevo cliente") quedan afuera hasta el fix de
    fábricas (falta el `code` de fábrica en el front).
  - D. Se agrega el proyecto `sprint-3` en `playwright.config.ts` y el script `test:e2e:sprint3`.
  - E. Rama `feature/DTC-2-register-quotation-request-frontend`.
  - Dudas del analista: formatos y "un solo PDF" según el contrato (D-59). Ids como en el ejemplo del
    contrato. Huecos de mensajes (3, 4, 6, 7): el mock usa `VALIDATION_ERROR` genérico y se anotan en
    `docs/seguimiento/inconsistencias-documentales.md`.

## Pendientes

Ninguno. El puerto de los E2E volvió a `5180` en el cierre (sin skip-worktree).

## Bitácora

- 2026-12-06 — Arranque: se crea el progreso y se delega la especificación en analista-spec.
- 2026-12-06 — analista-spec escribió `escenarios.md` (64 escenarios) con 11 dudas. Se suman 5 dudas propias del front (alcance, mocks de clientes, proyecto sprint-3 de Playwright, rama). Se espera respuesta.
- 2026-12-06 — Plan aprobado ("Sí, aprobado"). Empieza el paso 1.
- 2026-12-06 — Paso 1: tipos, tabla y handlers de solicitudes, `GET /managers` del contrato, semillas (Carlos Díaz, ogimenez EC), roles y registro. Frenado antes de tocar `panels.ts` (no compila sin `MODULE_PATHS`).
- 2026-12-06 — "Sí, adelantalas": las dos líneas de `MODULE_PATHS` en `panels.ts` pasan al paso 1.
- 2026-12-06 — Verificación del paso 1: los E2E fallan porque el puerto 5180 lo usa el Vite de otro proyecto (y Docker); Playwright reutiliza ese servidor. Se pide liberarlo.
- 2026-12-06 — Verificación del paso 1: lint y build OK; E2E de catálogos 6/79 por timeouts de `page.goto` (1 GB de RAM libre). Un test solo pasa. Corre una pasada con `--workers=1` como evidencia.
- 2026-12-06 — La pasada con `--workers=1` también probó la app de otro proyecto: su Vite volvió a ocupar el 5180 (`--host 127.0.0.1`). Ninguna corrida de E2E del paso 1 es válida todavía.
- 2026-12-06 — "cambia el puerto pero mete ese archivo al .gitignore temporalmente": `PORT = 5181` en local con `skip-worktree` (`.gitignore` no aplica a un archivo versionado). Ver Pendientes.
- 2026-12-06 — Con el 5181: lint y build OK; catálogos 6/79 otra vez, pero un test fallido pasa solo (38 s). Causa: poca RAM (≈576 MB libres) con workers en paralelo. Se repite con `CI=1` (2 workers y 1 reintento, sin tocar la config).
- 2026-12-06 — Opción 1 del desarrollador (verificación acotada a las semillas tocadas). `users`, `employees` y `auth`: 50 pasan, 2 flaky (auth, pasan al reintento). `catalogs/customers` con 1 worker: 11/11. Dentro de `verificar.mjs` (en paralelo) 3/11: los 8 son `page.goto` timeout de 30 s, ninguna aserción. Sin marca de verificación: queda para el paso 6.
- 2026-12-06 — "Sí, paso 2". Proyecto `sprint-3` y script `test:e2e:sprint3`; se quita el skip-worktree. Se delegan los tests en autor-e2e.
- 2026-12-06 — autor-e2e: 16 tests (T1–T16), `routes.ts` (requests, newRequest), `session.ts` (ogimenez EC). T14 corregido al mensaje de formatos del contrato §3.15 (el prototipo decía "PDF o AutoCAD (DWG)"). Rojo: lint y build OK, E2E 0/16, todos por elementos de la pantalla que no existen. Para la pantalla (paso 4/5), según las dudas del autor: botones "Elegir archivo"/"Elegir archivos" por grupo en orden PDF, Planos, Fotos, 3D; revisión "Confirmar solicitud" con "Confirmar registro"; fecha como `input type="date"`; buscador del encargado con opciones `role="option"`.
- 2026-12-06 — "Sí, paso 3". `api`, `keys` y `queries` del alta, listado, asignables, buscador de encargados y `POST …/documents` / `…/confirm`. Frenado antes del PUT a la URL firmada: `http` le agrega `Authorization` a toda petición y `frontend-shared.md` dice que todas las llamadas pasan por `http`; el contrato §3.15 pide el PUT sin `Authorization`.
- 2026-12-06 — "Opción A (http)": `shared/api/http.ts` no agrega `Authorization` a una URL absoluta; `frontend-shared.md` §2 actualizado. `uploadDocumentContent` usa `http.request` con `withCredentials: false` y los headers del ticket; `useUploadRequestDocuments` sube de a uno y devuelve los fallidos.
- 2026-12-07 — "Sí, paso 4". Schema, `ManagerPicker`, `DocumentsField`, `QuotationRequestForm` (revisión "Confirmar solicitud" y "Cancelar solicitud"), `QuotationRequestsTable`, `utils/{dates,documents,errorMessages}.ts` y estilos. Lint y build OK. Novedades: `utils/dates.ts` (hoy en Córdoba y DD/MM/AAAA); la revisión no muestra "Número" (el prototipo lo adivina; el número lo asigna la API); el EC se muestra "Nombre Apellido" sin el usuario entre paréntesis (`GET /quotation-assignees` no lo trae); textos propios: "Quitar <archivo>" (aria-label) y los vacíos del buscador, copiados del buscador de empleados.
- 2026-12-07 — "Sí, paso 5". Páginas `QuotationRequestsPage` y `NewQuotationRequestPage`, `index.ts`, `utils/paths.ts`, rutas `/solicitudes` y `/solicitudes/nueva`, menú "Cotizaciones › Solicitudes" (ítem directo, no panel; migas COTIZACIONES / SOLICITUDES y SOLICITUDES / REGISTRAR). `panels.ts` sin cambios (sus líneas ya entraron en el paso 1). Lint y build OK. E2E de solicitudes: 16/16 con 1 worker; 15/16 con 2 (timeout de `setFiles` del archivo de 51 MB); 0/16 dentro de `verificar.mjs`, que fuerza `CI=''` y usa todos los workers: timeouts por RAM. Sin marca.
- 2026-12-07 — "Listo, paso 6": corre `verificar.mjs --front` (847 MB libres). Durante la corrida el desarrollador aprueba de antemano el paso 7 ("acepto todo lo del paso 7 asi que apenas termines el paso 6 arranca directamente el 7").
- 2026-12-07 — Paso 6: lint y build en verde. `verificar.mjs --front` corre los E2E con todos los
  workers y en esta máquina (poca RAM libre) fallan por timeout; con `--workers=1` pasan 118/118. No
  queda la marca de E2E.
- 2026-12-07 — Paso 7: el desarrollador primero rechazó los cambios en `docs/` y después dio permiso
  explícito ("dale hacelo entonces, te doy el permiso"). Actualizados `frontend.md`,
  `frontend-estructura.md`, `frontend-mocks.md`, `pruebas-frontend.md`, el README de la feature y
  `inconsistencias-documentales.md` (DOC-23 y DOC-24; los formatos ya estaban en DOC-21 y el usuario del
  EC lo resuelve el contrato, D-66). Desvío de convención: la subruta de alta es `/solicitudes/nueva`
  (no `nuevo`), como en el plan.
- 2026-12-07 — Paso 8 (1.ª vuelta): el revisor-front pide cambios (enlace "‹ Solicitudes" sin confirmación, aviso de subida sin nombre de archivo, vacíos del listado, `pruebas-frontend.md` con pruebas que no existen). Se agrega el paso 10.
- 2026-12-07 — "Sí, paso 10". El formulario recibe `header(requestCancel)` y la cabecera usa un `<button className="back-link">` con el mismo cancelar (como `ProcessTypeDetailPage`). `uploadErrorMessage(fileName, error)` usa `details[0].message` y, si el texto no nombra el archivo, antepone «archivo»:. Vacíos con los textos del prototipo, "Limpiar búsqueda" y "+ Registrar solicitud" con `canCreate`. `pruebas-frontend.md` describe los 16 tests reales; el README de la feature, el aviso nuevo. Lint y build OK; E2E de solicitudes 16/16 con 1 worker. Siguen 6 (verificación), 7 (docs) y 8 (revisión), segunda vuelta.
- 2026-12-07 — "Sí, sigo" (paso 6, 2.ª vuelta): suite E2E completa con `--workers=1`, 118/118 en 13,0 min. Lint y build ya en verde (marca de `--rapido`). Sin marca de E2E de `verificar.mjs --front`, por la RAM.
- 2026-12-07 — "Sí, sigo" (paso 7, 2.ª vuelta): repaso de `docs/arquitectura/`, `docs/testing/` y el README de la feature contra las correcciones. No queda texto viejo; ninguna corrección toca `shared/`, mocks, rutas ni roles, así que `frontend*.md` no cambian.
- 2026-12-07 — "Sí, sigo" (paso 8, 2.ª vuelta): el revisor-front da "Lista para cerrar", sin hallazgos y con los 8 puntos en ✅. Observaciones que no bloquean: "‹ Solicitudes" no se deshabilita durante el POST, y el prefijo «archivo»: no figura en "Textos propios" del README.
- 2026-12-07 — "Sí, con las dos" (paso 9, cierre): "‹ Solicitudes" se deshabilita mientras se registra; el README suma el prefijo «archivo»: a "Textos propios". `PORT` vuelve a 5180. `tests-front.md` con estado final (16 E2E ✅, 30 sin test). HU cerrada. Sin commit.
- 2026-12-17 — Arreglo posterior al cierre (rama `fix/DTC-2-request-e2e-seed-frontend`): 4 E2E quedaron con la semilla vieja de 6 solicitudes y 2 EC al unificar las solicitudes en `requests.db.ts` (fb9dbb6). El desplegable espera los 3 EC activos (con Super Administrador); el listado ya no cuenta un total fijo. `verificar.mjs --front`: 292/292.
