# Plan de tests — HU-<nn> <título>

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

## Escenario → test

Cada escenario va **una sola vez**, en el nivel más bajo que lo puede demostrar (`rules/backend-tests.md`).

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | U | `<entidad>.entity.spec.ts` › `create` › … | ⏳ |
| 1 | I | `test/modules/<subsistema>/<recurso>.int.spec.ts` › `POST /…` › … | ⏳ |
| 2 | → | ya cubierto por `<archivo> › <it>` | — |
| 3 | — | sin test: <motivo> | — |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

Puertos externos que los tests de integración tienen que reemplazar por un fake (archivo y firma), o
"ninguno".

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | | |
| Integración | | |

## Revisión manual

- …
