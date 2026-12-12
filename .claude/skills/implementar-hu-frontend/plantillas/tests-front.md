# Plan de tests del front — HU-<nn> <título>

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

## Escenario → test

Cada escenario va **una sola vez** (`rules/frontend-tests.md`). Los que solo se ven en el backend (una regla
que la pantalla no puede provocar con los mocks, una escritura en la base) van con `—` y el motivo.

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `e2e/<area>/<feature>/<feature>.e2e.spec.ts` › `[DTC-xx][CU-nn] …` › … | ⏳ |
| 2 | → | ya cubierto por `<archivo> › <test>` | — |
| 3 | — | sin test en el navegador: <motivo> | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/<area>/<feature>/<feature>.e2e.spec.ts`
- Etiqueta: `@sprint<n>` · Jira: `DTC-<xx>` · CU: `CU-<nn>`
- Mocks de la feature: `<archivos *.mocks.ts y *.db.ts>`
- Usuarios de prueba por rol: `<rol → usuario de e2e/support/session.ts>`
- Ruta nueva: `<ruta del prototipo o del plan>` | ninguna

## Faltan en los mocks

Lo que el autor-e2e informó que los mocks no tienen (dato o endpoint, y el escenario que lo necesita), o
"nada".

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | | |
| Escenarios sin test (—) | | |

## Revisión manual

- …
