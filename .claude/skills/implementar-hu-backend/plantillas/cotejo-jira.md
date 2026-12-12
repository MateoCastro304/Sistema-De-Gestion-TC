# Cotejo con Jira — HU-<nn> (<DTC-xx>)

Fecha: <dd/mm/aaaa> · Issue: <DTC-xx> · Veredicto: **consistente | con diferencias | resuelto**

## Diferencias

Una fila por diferencia. El formato (mayúsculas, tildes, espacios, viñetas, numeración) no es una
diferencia. "Resolución propuesta" es una propuesta: decide el desarrollador.

| # | Campo | Dice `docs/` | Dice Jira | Causa probable | Resolución propuesta |
| --- | --- | --- | --- | --- | --- |
| 1 | <título \| historia \| sprint \| CA-x.y> | <cita> | <cita> | <ya decidido en el contrato \| Jira atrasado \| docs atrasado \| conflicto sustantivo> | <qué hacer> |

Causas y resoluciones posibles:

| Causa | Resolución |
| --- | --- |
| Ya decidido en el contrato vigente o en una `D-xx` | Gana el contrato: se alinean los dos lados a él |
| Jira atrasado | Actualizar Jira, con el texto exacto ya redactado abajo |
| `docs/` atrasado | Actualizar la HU; es normativa, así que la autoriza el desarrollador |
| Conflicto sustantivo (un límite, un rol, un estado, un mensaje, un alcance) | Lo decide el Product Owner: pregunta redactada abajo y registro en `docs/seguimiento/inconsistencias-documentales.md` |

## Texto propuesto para Jira

Solo de las filas cuya resolución es "actualizar Jira". Se aplica con confirmación explícita del
desarrollador, campo por campo.

> **<DTC-xx> · <campo>**
> <texto exacto>

## Preguntas para el Product Owner

Solo de las filas cuya resolución es "lo decide el PO".

1. <pregunta redactada, con las dos formulaciones citadas>

## Decisión del desarrollador

<qué decidió, por diferencia, y con qué fecha. Se completa cuando responde.>
