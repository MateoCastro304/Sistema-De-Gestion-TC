# Progreso del front — HU-14 Registrar Cotización

Estado: cerrada
Plan aprobado: sí (2026-12-06)
Rama: feature/DTC-1-register-quotation-frontend (la crea el desarrollador antes del commit)
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14-registrar-cotizacion.md` (Jira: DTC-1)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`
Feature: `frontend/src/features/quotations/` · E2E: `frontend/e2e/quotations/quotations/` · `@sprint3`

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
| 1 | Mocks al día con el contrato: roles, tablas de solicitudes y cotizaciones, handlers, registro | `domain/roles.ts`, `features/catalogs/panels/panels.ts` (`MODULE_PATHS`), `features/requests/types/request.ts`, `features/requests/api/requests.{db,mocks}.ts`, `features/quotations/types/quotation.ts`, `features/quotations/api/quotations.{db,mocks}.ts`, `app/mocks/handlers.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-06 |
| 2 | Tests E2E (los escribe el autor-e2e; fallan en rojo por la razón correcta) + proyecto `sprint-3` | `frontend/e2e/quotations/quotations/**`, `e2e/support/routes.ts`, `playwright.config.ts`, `package.json` (script `test:e2e:sprint3`) | `verificar.mjs --front --rapido --e2e e2e/quotations/quotations` (rojo esperado) | ✅ | 2026-12-06 |
| 3 | API: `*.api.ts`, keys y queries de cotizaciones y de la solicitud; exportar `useExchangeRate` | `features/quotations/api/quotations.{api,keys,queries}.ts`, `features/requests/api/requests.{api,keys,queries}.ts`, `features/requests/index.ts`, `features/catalogs/process-types/index.ts`, `features/quotations/types/quotation.ts` (tipos compartidos desde `requests`) | `verificar.mjs --front --rapido` | ✅ | 2026-12-06 |
| 4a | Mover `money.ts` de tipos de proceso a `shared/lib` (lo necesita una segunda feature) | `shared/lib/money.ts` (movido), los 6 importadores de `features/catalogs/process-types/`, `docs/arquitectura/frontend-shared.md` | `verificar.mjs --front --rapido --e2e e2e/catalogs/process-types` | ✅ | 2026-12-06 (pedido) |
| 4 | Componentes: schema de datos generales, formulario, resumen de la solicitud, ítems, diálogos (editar, eliminar, emitir), mensajes de error | `features/quotations/components/**`, `schemas/general-data.schema.ts`, `utils/errorMessages.ts`, `utils/format.ts`, `styles/styles.css` | `verificar.mjs --front --rapido` | ✅ | 2026-12-06 |
| 5 | Pantallas y conexión: datos generales y carga del borrador, rutas, `index.ts` | `features/quotations/pages/NewQuotationPage.tsx`, `pages/QuotationDraftPage.tsx`, `features/quotations/index.ts`, `app/router/index.tsx` | `verificar.mjs --front --rapido --e2e e2e/quotations/quotations` (verde) | ✅ | 2026-12-06 |
| 6 | Verificación completa | — | `verificar.mjs --front` | ✅ | 2026-12-06 |
| 6b | Superadmin en los mocks (pedido del desarrollador): empleado y usuario con los seis roles, como el backend; conteos de los E2E de usuarios y empleados (autor-e2e) | `features/catalogs/employees/api/employees.db.ts`, `features/catalogs/users/api/users.db.ts`, `docs/arquitectura/frontend-mocks.md`, `e2e/catalogs/{users,employees}/**`, `e2e/support/session.ts` | `verificar.mjs --front` | ✅ | 2026-12-06 |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/frontend-estructura.md`, `frontend-mocks.md`, `docs/testing/pruebas-frontend.md`, `features/quotations/README.md` | relectura contra el código | ✅ | 2026-12-06 |
| 7a | Miga de pan de /cotizar y pantallas iguales al prototipo (pedido del desarrollador) | `app/layouts/AppLayout.tsx`, `features/quotations/components/**`, `pages/**`, `utils/format.ts`, `styles/styles.css`, 3 selectores exactos en el E2E (autor-e2e) | `verificar.mjs --front` + capturas comparadas con el prototipo | ✅ | 2026-12-06 |
| 7b | Solicitud cerrada: solo el aviso, sin formulario; moneda bloqueada con candado al editar | `pages/NewQuotationPage.tsx`, `components/GeneralDataFields.tsx`, `styles/styles.css`, test de esc. 7 y 8 (autor-e2e) | `verificar.mjs --front --rapido --e2e` + capturas | ✅ | 2026-12-06 |
| 7c | Asterisco en los obligatorios y "Opcional" en los opcionales, en todos los formularios (aprobado) | `shared/components/ui/FieldLabel.tsx` (nuevo), `Input.tsx`, `index.ts`, 11 formularios de catálogos y cotización, `styles.css`, `frontend-shared.md`, 2 selectores (autor-e2e) | `verificar.mjs --front` 130/130 | ✅ | 2026-12-06 |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ⏳ | |
| 8a | Correcciones de la revisión (formateador de fechas a shared, suffix de Input, test de esc. 8, docs sin sprint en curso) | `shared/lib/dates.ts`, `Input.tsx`, `GeneralDataFields.tsx`, 6 importadores, test (autor-e2e), docs | `verificar.mjs --front` 131/131 + revisor-front | ✅ | 2026-12-06 |
| 8b | Segunda revisión: estado de cotizaciones y solicitudes en `frontend.md` | `docs/arquitectura/frontend.md` | sin tercera revisión (decisión del desarrollador) | ✅ | 2026-12-06 |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-14/**` | — | ✅ | 2026-12-06 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador
- 2026-12-06 — Tercera vuelta de revisión: se corrige la línea de `frontend.md` y se cierra sin otra revisión (opción b).
- 2026-12-06 — Todos los formularios: "*" rojo en los obligatorios y "Opcional" en gris en los opcionales (prototipo). El login no lleva marcas.
- 2026-12-06 — Revisa el punto 3: si la solicitud está Concretada o Desestimada, "Cotizar" muestra solo el aviso y no el formulario (se puede llegar por URL).
- 2026-12-06 — La moneda, al editar un borrador, va como dato bloqueado (gris, candado, "No se puede modificar"), como en el prototipo.

- 2026-12-06 — Punto 3 (solicitud cerrada): queda como está, como en el prototipo: "Cotizar" no aparece en una solicitud cerrada (HU-13), y si se entra por URL, avisa y la API rechaza. No se bloquea el formulario.
- 2026-12-06 — Superadmin en los mocks: se hace en esta HU (paso 6b), igual al del backend, ajustando los tests de usuarios y empleados.
- 2026-12-06 — Dudas 1 y 2 (plazo de validez): 7 días hábiles fijo en el front, solo como valor propuesto ("es un único valor, si se quiere cambiar lo vemos más adelante"). El front valida entero > 0 y hasta 365 ("las validaciones siempre se hacen en las dos capas").
- 2026-12-06 — Duda 4 (editar datos generales sin cambios): si no cambió nada, se cierra sin llamar a la API y sin aviso (toast). Se aparta del prototipo, que guarda y avisa igual.
- 2026-12-06 — Duda 9 (alcance de la pantalla): la HU hace la carga del borrador (lo que se ve después de "Retomar" o al crear): "Editar datos generales", "Eliminar borrador", "Salir", "Emitir cotización" y la lista de ítems en solo lectura. El detalle de solo lectura con el botón "Retomar" es de HU-15. Eliminar borrador se hace ahora (escenarios 16-18 y 24).
- 2026-12-06 — Número en el subtítulo de "Cotizar": opción a), subtítulo sin número ("Datos generales de la nueva cotización · <fábrica>"); el número aparece en el aviso al crearla (el contrato no expone el último número asignado).
- 2026-12-06 — Plan aprobado, con el cambio de configuración: proyecto `sprint-3` en `playwright.config.ts` y script `test:e2e:sprint3` en `package.json`.
- 2026-12-06 — Duda 3 (mensajes que faltan en el contrato): el front usa mensajes propios en el estilo del contrato; se reporta para que el contrato los agregue.
- 2026-12-06 — Duda 5 (`INVALID_PATH_PARAMETER`): el mock copia el `details` del ejemplo de empleados, con `quotationId`.
- 2026-12-06 — Duda 6 (solicitud inexistente): se sigue el contrato, `400 VALIDATION_ERROR` sobre `requestId`.
- 2026-12-06 — Duda 7 (emitir sin ítems ni condición de pago): se sigue el contrato, solo `QUOTATION_WITHOUT_ITEMS`.
- 2026-12-06 — Duda 8 (entrada a "Cotizar"): opción b. La HU hace la ruta propia de datos generales y los E2E entran por URL; el botón del detalle de la solicitud lo conecta HU-13.
- 2026-12-06 — Duda 10 (fábricas del Sprint 3): no se toca el mock de fábricas; lo pone al día quien haga la HU de cambios en Fábricas.

## Pendientes

- Para HU-13: el botón "Cotizar" del detalle de la solicitud no se muestra si la solicitud está Concretada o Desestimada (prototipo).

## Bitácora

- 2026-12-06 — Arranque: HU-14 (DTC-1, sprint 3). `features/quotations/` y `features/requests/` vacías (solo `.gitkeep`). `escenarios.md` no existe → se delega en analista-spec.
- 2026-12-06 — analista-spec escribió `escenarios.md` (68 escenarios, 7 dudas). Se presentan al desarrollador junto con 3 dudas de alcance del front (entrada desde la solicitud, borrador con ítems/condiciones, mocks de fábricas del Sprint 3).
- 2026-12-06 — Paso 1 hecho: roles del Sprint 3 (`quotationRequests`, `quotations`, `quoting`) y sus rutas base; tablas y handlers de solicitudes (`GET /quotation-requests/{id}`) y cotizaciones (POST, GET, PATCH, DELETE, issue), registrados en `handlers.ts`. `verificar.mjs --front --rapido` en verde. Los tipos de `quotations` no importan los de `requests` (ESLint no deja entrar a `types/` de otra feature desde el código de la app); se unifican por el `index.ts` de `requests` en el paso 3.
- 2026-12-06 — Paso 2: autor-e2e escribió 27 tests y las rutas en `e2e/support/routes.ts`; proyecto `sprint-3` y script `test:e2e:sprint3` agregados. Los E2E no pudieron correr: falta el navegador de Playwright (`Executable doesn't exist`). Se pide al desarrollador instalarlo.
- 2026-12-06 — Navegador instalado por el desarrollador. E2E: 1/27 pasa (acceso denegado: el guard de `/cotizar` ya existe desde el paso 1); los 26 restantes fallan esperando la pantalla (encabezados, campos y botones inexistentes). Lint y build en verde. Paso 2 hecho.
- 2026-12-06 — Paso 3 hecho: API, keys y queries de cotizaciones (crear, ver, modificar, eliminar, emitir) y de la solicitud; `requests/index.ts` exporta la consulta, las keys y los tipos; `process-types/index.ts` exporta `useExchangeRate`; `quotation.ts` toma los tipos compartidos de `requests`. `verificar.mjs --front --rapido` en verde.
- 2026-12-06 — Paso 4 frenado antes de escribir: los montos necesitan `process-types/utils/money.ts` (segunda feature). Se propone el paso 4a: moverlo a `shared/lib/money.ts`.
- 2026-12-06 — Paso 4a aprobado y hecho: `money.ts` movido a `shared/lib/` (git mv), 6 imports de tipos de proceso actualizados (eran 6, no 4), fila nueva en `frontend-shared.md`. Lint, build y E2E de tipos de proceso 19/19 en verde.
- 2026-12-06 — Paso 4 hecho: schema de datos generales (entrada y salida separadas por la moneda vacía), formateadores, mensajes de error, 9 componentes (formulario, solicitud, ítems, datos generales, condiciones, resumen, y los diálogos de editar, eliminar y emitir) y su bloque de estilos. Lint y build en verde.
- 2026-12-06 — Paso 5: páginas, `index.ts` y rutas `/cotizar/:requestId` y `/cotizar/borrador/:id`. Lint y build en verde; E2E 25/27. Fallan dos por el test: esc. 62 (`getByText('4512')` toma el N.º de pedido y "Pedido 4512.pdf") y esc. 21 (timeout de 30 s en paralelo; con un worker pasa, 26/27). Se devuelven al autor-e2e con la cita.
- 2026-12-06 — autor-e2e corrigió los dos tests: esc. 62 con `{ exact: true }`; Acceso denegado partido en un `describe` por usuario (mrios, rsanchez) con `test.use({ sessionUser })` (`seedSession` no pisa la sesión de `fpaz`: se escribe una vez por pestaña). 28 tests. Lint, build y E2E de cotizaciones 28/28 en verde. Paso 5 hecho.
- 2026-12-06 — Paso 6 hecho: `verificar.mjs --front` en verde (lint, build, 130/130 E2E de los sprints 1, 2 y 3). El desarrollador pide: (a) bloquear el formulario de "Cotizar" si la solicitud está cerrada; (b) un usuario superadmin con todos los roles en los mocks. Ambos cambian el plan: se proponen antes de hacerlos.
- 2026-12-06 — Paso 6b hecho: superadmin (empleado 13, usuario 10, seis roles, contraseña superadmin123) en los mocks y en `frontend-mocks.md`. autor-e2e ajustó conteos y orden de usuarios y empleados (sprint 2) y agregó `superadmin` a `USERS` de `session.ts`. `verificar.mjs --front`: lint, build y 130/130 E2E en verde.
- 2026-12-06 — Paso 7 hecho: `frontend-estructura.md` (estado de las features, rol EC, ruta `/cotizar`, 404), `frontend-mocks.md` (decisiones de solicitudes y cotizaciones), `pruebas-frontend.md` (Sprint 3, script, estructura) y `features/quotations/README.md` nuevo. Pedidos del desarrollador en el mismo turno: la 404 sin foto y centrada (`app/router/NotFoundPage.tsx`, `styles.css`), y el costado "Solicitud" de "Cotizar" con el estilo del prototipo (tarjeta oscura, filas rótulo/valor, documentos con ícono, grupo y tamaño; `RequestSummary.tsx`, `styles.css`). Lint, build y E2E de cotizaciones 28/28 en verde. Visto en captura: la miga de pan de `/cotizar` dice "Sistema / Página no encontrada" (la arma `AppLayout` desde los paneles): se propone corregirla.
- 2026-12-06 — Paso 7a hecho: miga de pan "Cotizaciones / Solicitudes / Cotizar COT-x" y "Cotizaciones / Cotizaciones / COT-x-n" (prototipo). Comparación visual con el prototipo y ajustes: tres campos por fila, "días hábiles" dentro del plazo, "Opcional", ayuda del dólar en rojo si la API cae, recuadro "Responsable de la cotización" con el aviso de asignada a otro, ítems a todo el ancho con pieza/nombre/descripción y plazo, sección "Solicitud COT-x" en grilla con "Ver solicitud", seña con importe, Resumen con filas rótulo/valor y precio final grande, texto de vencimiento del prototipo, diálogos más anchos y negritas. autor-e2e hizo exactos 3 selectores de "N días hábiles". `verificar.mjs --front`: 130/130.
- 2026-12-06 — Paso 7b hecho: solicitud cerrada sin formulario y moneda bloqueada. autor-e2e reescribió el test de esc. 7 y 8 (no hay solicitud Desestimada en la semilla: solo se prueba la Concretada). E2E de la feature 28/28.
- 2026-12-06 — Paso 7c hecho: `FieldLabel` compartido; `Input`/`PasswordField` con `required`/`optional`; marcas en 11 formularios. El "*" va al lado del <label> y no adentro (Playwright busca por el texto del label). autor-e2e ajustó 2 selectores "(opcional)". `verificar.mjs --front`: 130/130.
- 2026-12-06 — Revisión 1: requiere cambios (puntos 2, 6 y 7). Paso 8a: `formatDateTime`/`formatLongDateTime` a `shared/lib/dates.ts` (también se unificó la copia de users), `suffix` en `Input` para el plazo, test del esc. 8 con COT-115 (autor-e2e), docs sin "Sprint 3 en curso" ni contrato fijo. `verificar.mjs --front`: 131/131.
- 2026-12-06 — Revisión 2: requiere cambios en 1 punto (7): `docs/arquitectura/frontend.md:5` sigue diciendo que cotizaciones y solicitudes tienen solo la estructura. Los puntos 2 y 6 quedaron cumplidos.
- 2026-12-06 — Paso 8b hecho: `docs/arquitectura/frontend.md:5` con el estado de `quotations` y `requests`. Sin revisión nueva (decisión b).
- 2026-12-06 — Paso 9: cierre. `tests-front.md` con estado final (29 E2E de la HU, 131 en total). Sin commit.
