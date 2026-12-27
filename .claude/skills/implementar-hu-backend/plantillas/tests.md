# Plan de tests — HU-<nn> <título>

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

## Escenario → test

Cada escenario va **una sola vez**, en el nivel más bajo que lo puede demostrar (`rules/backend-tests.md`).

| # | Nivel | Archivo › describe › it | Motivo (solo I) | Casos (solo I) | Estado |
| --- | --- | --- | --- | --- | --- |
| 1 | U | `<entidad>.entity.spec.ts` › `create` › … | | | ⏳ |
| 1 | I | `test/modules/<subsistema>/<recurso>.int.spec.ts` › `POST /…` › … | regla con base: `<code>` | 1 | ⏳ |
| 2 | → | ya cubierto por `<archivo> › <it>` | | | — |
| 3 | — | sin test: <motivo> | | | — |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

Motivos (lista cerrada, con sus cantidades en «Qué va a integración» de `rules/backend-tests.md`): éxito ·
regla con base · entre módulos · transacción · concurrencia · restricción · 400 · 403 según el recurso · 404 ·
orden o id de ruta. «Casos» es cuántas pruebas ejecuta la fila (cada fila de un `it.each`). Un escenario de `401`
o de `403` por rol va como `→`, citando `authorization.int.spec.ts`; si la ruta es nueva, se anota que suma su
fila en la tabla de esa suite.

## Mínimo de integración

Una fila por endpoint que escribe. Cada celda: el número de la fila que lo prueba, o «no aplica: <razón>».

| Endpoint | Qué guarda en cada tabla | Errores que dependen de los datos | Módulos con los que habla | Falla a mitad de camino | Dos pedidos a la vez |
| --- | --- | --- | --- | --- | --- |
| `POST /…` | | | | | |

## Cupos de integración

Cupo nuevo = cupo de hoy + los casos de este plan (− los que se quiten). Al aprobarse el plan, el principal lo
anota en `scripts/presupuesto-integracion.json`.

| Archivo | Cupo hoy | Casos de este plan | Cupo nuevo |
| --- | --- | --- | --- |
| `<subsistema>/<recurso>` | | | |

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
