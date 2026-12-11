# Progreso del front — HU-54 Cambiar contraseña

Estado: cerrada
Plan aprobado: sí (2026-12-07)
Rama: feature/DTC-214-change-password-frontend
HU: `docs/dominio/historias-de-usuario/sprint3/hu-54-cambiar-contrasena.md` (Jira: DTC-214)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`
Feature: `frontend/src/features/auth/` · E2E: `frontend/e2e/auth/change-password/` · `@sprint3`

## Pasos

Mocks → tests → pantalla.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Mock `POST /api/auth/change-password` según el contrato | `features/auth/api/auth.mocks.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-07 |
| 2 | Tests E2E (autor-e2e; rojo por la razón correcta) | `frontend/e2e/auth/change-password/**` | `verificar.mjs --front --rapido --e2e e2e/auth/change-password` (rojo) | ✅ | 2026-12-07 |
| 3 | API: tipo del cuerpo, `changePassword()`, `useChangePassword()` | `features/auth/types/session.ts`, `api/auth.api.ts`, `api/auth.queries.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-07 |
| 4 | `PasswordField` a `shared/components/forms/` (lo usan el alta de usuario y esta ventana) | `shared/components/forms/PasswordField.tsx` (nuevo), `features/catalogs/users/components/PasswordField.tsx` (se borra), `features/catalogs/users/components/UserForm.tsx` (import) | `verificar.mjs --front --rapido --e2e e2e/catalogs/users` (verde) | ✅ | 2026-12-07 |
| 5 | Schema y ventana `ChangePasswordModal` | `features/auth/schemas/change-password.schema.ts`, `features/auth/components/ChangePasswordModal.tsx` | `verificar.mjs --front --rapido` | ✅ | 2026-12-07 |
| 6 | Conexión: export en `index.ts` y "Cambiar contraseña" en el menú de usuario | `features/auth/index.ts`, `app/layouts/UserMenu.tsx`, `styles/styles.css` | `verificar.mjs --front --rapido --e2e e2e/auth/change-password` (verde) | ✅ | 2026-12-07 |
| 7 | Verificación completa | — | `verificar.mjs --front` | ✅ | 2026-12-08 |
| 8 | Documentación descriptiva | `features/auth/README.md`, `docs/arquitectura/frontend-shared.md`, `frontend-estructura.md`, `docs/testing/pruebas-frontend.md`, `features/catalogs/users/README.md` | relectura contra el código | ✅ | 2026-12-08 |
| 9 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ | 2026-12-08 |
| 9a | Corrección de la revisión (punto 7): `frontend-mocks.md` (endpoint `/auth/change-password` y `authorize` con `ROLE_ORDER` para "cualquier rol"); fila 18 de `tests-front.md` con su describe; repetir 6-8 en lo que aplique (verificación rápida) y revisión | `docs/arquitectura/frontend-mocks.md`, `.claude/plans/HU-54/tests-front.md` | `verificar.mjs --front --rapido` y veredicto del revisor-front | ✅ | 2026-12-08 |
| 10 | Cierre | `.claude/plans/HU-54/**` | — | ✅ | 2026-12-08 |
| 11 | Observación 1: el modal no se cierra al seleccionar texto y soltar afuera | `shared/components/ui/Modal.tsx` | E2E de la observación | ✅ | 2026-12-11 |
| 12 | Observaciones 1.1 y 1.2: un ojo por campo y Tab de campo en campo | `features/auth/components/ChangePasswordModal.tsx`, `shared/components/forms/PasswordField.tsx` | E2E de las observaciones | ✅ | 2026-12-11 |
| 13 | Observación 1.3: con la sesión cerrada desde otro equipo, cambiar contraseña y cerrar sesión llevan al ingreso | `shared/api/http.ts`, `shared/api/ApiError.ts` (`isSessionEnd`), `ChangePasswordModal.tsx`, `app/layouts/UserMenu.tsx`, `e2e/support/session.ts` (`closedElsewhere`) | E2E de la observación | ✅ | 2026-12-11 |
| 14 | Docs | `docs/arquitectura/frontend-shared.md`, `docs/testing/pruebas-frontend.md`, `features/auth/README.md`, `tests-front.md` | relectura | ✅ | 2026-12-11 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-07 — "solo el frontend"; "crea la rama y todo".
- 2026-12-07 — Plan aprobado: "Aprobado, mover a shared" (PasswordField pasa a `shared/components/forms/`).
- 2026-12-07 — Paso 6 ampliado: "Sí, sumar styles.css" (acciones del menú de usuario como en el prototipo: bloque con borde, hover gris y rojo solo en "Cerrar sesión").
- 2026-12-08 — Paso 7: "Con 1 worker aparte" (se corre verificar.mjs --front y, si falla por timeouts, toda la suite con `npx playwright test --workers=1`; no se toca el harness).

- 2026-12-11 — Observaciones de un compañero (1, 1.1, 1.2, 1.3): "lo que dice el comentario de mi compañero"; sobre el ojo pidió uno por campo. Plan aprobado: "Aprobado"; "arreglalas rápido" (pasos 11-15 sin corte entre ellos).

## Pendientes

- Ninguno. `verificar.mjs` ya admite `--workers <n>` (commit 961d56f).

## Bitácora

- 2026-12-07 — Rama creada desde origin/develop. escenarios.md (22) por analista-spec; tests-front.md y tabla de pasos escritos. Esperando aprobación del plan.
- 2026-12-07 — Paso 1: handler `POST /api/auth/change-password` en auth.mocks.ts (vacíos, política 8/número/72, actual incorrecta, reutilizada, 204). verificar --front --rapido en verde.
- 2026-12-07 — Paso 2: autor-e2e escribió `e2e/auth/change-password/change-password.e2e.spec.ts` (12 tests). verificar --front --rapido --e2e: lint y build ✅, 12/12 en rojo esperando el botón "Cambiar contraseña" del menú.
- 2026-12-07 — Paso 3: `ChangePasswordRequest`, `changePassword()` y `useChangePassword()`. verificar --front --rapido en verde.
- 2026-12-07 — Paso 4: PasswordField movido a `shared/components/forms/` (git mv) y import de UserForm. verificar rápida ✅ (lint, build); E2E usuarios: 15/15 con 1 worker, timeouts con workers por defecto.
- 2026-12-07 — Paso 5: `change-password.schema.ts` (vacíos y confirmación en el cliente) y `ChangePasswordModal.tsx` (errores de la API por `details`, aviso en vivo de "no coinciden"). verificar --front --rapido en verde.
- 2026-12-07 — Paso 6: export de `ChangePasswordModal`, "Cambiar contraseña" en el menú y estilos de `.user-menu__actions`. verificar --front --rapido ✅ (lint, build). E2E con `--workers=1`: change-password 12/12, session 23/23. Con los workers por defecto de verificar.mjs, change-password da 0/12 por timeouts (mismo pendiente que el paso 4). Revisado en el navegador.
- 2026-12-08 — Paso 7: `verificar.mjs --front` → lint ✅, build ✅, E2E 120/167 (47 timeouts de otras features; los 12 de HU-54 pasan). `npx playwright test --workers=1` → 167/167 en 24 min.
- 2026-12-08 — Paso 8: README de auth (cambiar contraseña, cobertura DTC-214, contrato vigente, paralelismo), frontend-shared (PasswordField en forms/), frontend-estructura (forms/, auth), pruebas-frontend (archivo, fila del Sprint 3, timeouts). Queda viejo `features/catalogs/users/README.md` (ruta de PasswordField): fuera del plan, propuesto en el corte.
- 2026-12-08 — "Sí, y seguí al 9": README de users con la nueva ruta de PasswordField (dentro del paso 8).
- 2026-12-08 — Paso 9: revisor-front → requiere cambios: 1 punto (7, `frontend-mocks.md` desactualizado). Propuesto el paso 9a.
- 2026-12-08 — Paso 9a: `frontend-mocks.md` (endpoint y `ROLE_ORDER`) y fila 18 de tests-front. verificar --front --rapido ✅. Segunda revisión del revisor-front: lista para cerrar.
- 2026-12-08 — Paso 10: cierre. 12 E2E en verde, 5 escenarios sin test (backend), 4 ya cubiertos. Sin commit.
- 2026-12-11 — Pasos 11-14: observaciones del equipo. El modal cierra solo si el click empieza y termina en el fondo; un ojo por campo en "Cambiar contraseña" (el alta de usuario sigue con uno compartido); el ojo queda fuera del orden de Tab; `http` solo deja afuera `/auth/login` y `/auth/refresh`, así cambiar contraseña y cerrar sesión con la sesión cerrada desde otro equipo llevan al ingreso sin toast (`ApiError.isSessionEnd`). 5 E2E nuevos (17 en total). `e2e/auth` con 1 worker: 39/40; falló "refresh token ya fue reemplazado" con la página en blanco al arrancar (carga en frío). Corrido solo, pasa en la base y en esta rama (2/2).
