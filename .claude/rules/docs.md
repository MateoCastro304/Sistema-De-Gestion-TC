---
paths:
    - "docs/**"
    - "backend/test/README.md"
    - "frontend/**/README.md"
---

# Documentación: la normativa se propone, la descriptiva se mantiene al día

Hay dos tipos de documentos y se tratan distinto.

| Tipo | Qué dice | Dónde | Regla |
| --- | --- | --- | --- |
| **Normativa** | Qué tiene que hacer el sistema | `docs/dominio/`, `docs/decisiones/`, `docs/api-contract/` | El código se adapta a ella, **nunca al revés** |
| **Descriptiva** | Cómo está hecho | `docs/arquitectura/`, `docs/testing/`, `backend/test/README.md`, los README de las features del front (`frontend/src/features/**/README.md`) | Se actualiza **en la misma HU** que la deja vieja |

## Normativa: no se edita para que coincida con el código

Sin esta regla, el camino más fácil cuando el código no coincide con la especificación es cambiar la
especificación.

- **Ante una inconsistencia** (entre documentos, o entre un documento y el código): se reporta con la cita de
  ambos lados (`archivo:línea`) y se propone el cambio. Se edita solo si el usuario lo autoriza.
- **Una decisión nueva** se propone como ADR con la plantilla de `docs/plantillas/`; no se decide en el código.
- El OpenAPI (`docs/api-contract/openapi/`) no es fuente de verdad: manda el contrato vigente,
  `docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto.

## Descriptiva: se mantiene al día

Describe el código. Si una HU cambia lo que describe (una carpeta, un componente compartido, un helper, un
mock, una convención de tests, el estado de un módulo), el documento se actualiza en esa misma HU, en el paso
**Documentación** de la skill, y el desarrollador lo aprueba en el corte.

- Se actualiza **lo que cambió**, no se reescribe el documento. Sin bitácoras ("antes era…", "se corrigió…"):
  la historia queda en git.
- Nunca se nombra un sprint como "el actual" ni un contrato fijo: se dice "el contrato vigente".
- **Lo que no se actualiza de paso:** los principios, las reglas y las decisiones que estos documentos
  enuncian (por ejemplo, la anatomía de un subsistema o las fronteras entre capas). Si el código los
  contradice, es una inconsistencia: se corrige el código o se propone un ADR, como con la normativa.
- **Desvíos de arquitectura** (`docs/arquitectura/backend.md`, "Desvíos conocidos"): un desvío nuevo se
  corrige, no se registra. Solo se borra una fila cuando el desvío se corrigió.

## Siempre

- `docs/seguimiento/` se puede actualizar (por ejemplo, `inconsistencias-documentales.md` para registrar una
  inconsistencia encontrada).
- Editar `docs/dominio/`, `docs/decisiones/`, `docs/api-contract/` o `docs/arquitectura/` pide confirmación
  (`settings.json`); el resto de la descriptiva se aprueba en el corte del paso.
