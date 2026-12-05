# Progreso del front — HU-<nn> <título>

Estado: especificacion
Plan aprobado: no
Rama: <rama>
HU: `<ruta de la HU>` (Jira: DTC-<xx>)
Contrato vigente: `<ruta del contrato>`
Feature: `frontend/src/features/<area>/<feature>/` · E2E: `frontend/e2e/<area>/<feature>/` · `@sprint<n>`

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
| 1 | Mocks al día con el contrato: tabla, handlers, registro | `features/<area>/<feature>/api/*.mocks.ts`, `*.db.ts`, `app/mocks/handlers.ts` | `verificar.mjs --front --rapido` | ⏳ | |
| 2 | Tests E2E (los escribe el autor-e2e; se muestran y fallan en rojo por la razón correcta) | `frontend/e2e/<area>/<feature>/**`, `e2e/support/routes.ts` | `verificar.mjs --front --rapido --e2e e2e/<area>/<feature>` (rojo esperado) | ⏳ | |
| 3 | API: tipos, `*.api.ts`, keys y queries | `features/<area>/<feature>/types/**`, `api/*.api.ts`, `*.keys.ts`, `*.queries.ts` | `verificar.mjs --front --rapido` | ⏳ | |
| 4 | Componentes: schema del formulario, formulario, tabla, diálogos | `features/<area>/<feature>/components/**`, `schemas/**` | `verificar.mjs --front --rapido` | ⏳ | |
| 5 | Pantalla y conexión: página, ruta, tarjeta del panel, `index.ts` | `features/<area>/<feature>/pages/**`, `index.ts`, `app/router/index.tsx`, `features/catalogs/panels/panels.ts` | `verificar.mjs --front --rapido --e2e e2e/<area>/<feature>` (verde) | ⏳ | |
| 6 | Verificación completa | — | `verificar.mjs --front` | ⏳ | |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/frontend-*.md`, `docs/testing/pruebas-frontend.md`, README de la feature | relectura contra el código | ⏳ | |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ⏳ | |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-<nn>/**` | — | ⏳ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- <fecha> — <decisión, con sus palabras>

## Pendientes

- (ninguno)

## Bitácora

- <fecha> — <qué se hizo en el corte y qué se aprobó>
