# Escenarios — HU-<nn> <título>

Escrito por: analista-spec · <fecha>
HU: `<ruta de la HU>`
Contrato vigente: `<ruta del contrato>`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-<nn>-….md` | escenarios 1…N |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-<nn> | flujo principal y alternativos |
| Reglas de negocio | `02-reglas-de-negocio.md` RN-.. | |
| Máquina de estados | `06-maquinas-de-estado.md` | transiciones legales e ilegales |
| Permisos | `07-matriz-rbac.md`, `Matriz de permisos.md` | roles permitidos y denegados |
| Contrato | `<contrato>` §… | endpoint, campos, errores, D-xx |

## Escenarios

Uno por criterio de la HU, por regla de negocio aplicable, por transición ilegal, por rol, más 401, 404 y las
validaciones del contrato. Cada fila cita su origen.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1 | | | | `201` recurso |
| 2 | RN-.. | | | | `409 <CODE>`, `details` en `<campo>` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 201 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "…", "message": "…" }]` | "Los datos enviados no son válidos." |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |

## Forma del recurso de éxito

Claves, ordenadas alfabéticamente: `[…]`

## Permisos

- Permitidos: …
- Denegados (`403 FORBIDDEN`): …
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: … (si el resultado depende de la fecha, con los valores exactos esperados)
- Otros: …

## Dudas e inconsistencias

1. <duda> — `<fuente A>:<línea>` dice …; `<fuente B>:<línea>` dice …

(o "Sin dudas")
