---
paths:
    - "docs/**"
---

# La documentación normativa no se edita: se propone

`docs/dominio/`, `docs/decisiones/`, `docs/api-contract/` y `docs/arquitectura/` son la especificación. No
se editan para que coincidan con el código.

Sin esta regla, el camino más fácil cuando el código no coincide con la especificación es cambiar la
especificación.

- **Ante una inconsistencia** (entre documentos, o entre un documento y el código): se reporta con la cita de
  ambos lados (`archivo:línea`) y se propone el cambio. Se edita solo si el usuario lo autoriza.
- **Una decisión nueva** se propone como ADR con la plantilla de `docs/plantillas/`; no se decide en el código.
- `docs/seguimiento/` sí se puede actualizar (por ejemplo, `inconsistencias-documentales.md` para registrar
  una inconsistencia encontrada).
- El OpenAPI (`docs/api-contract/openapi/`) no es fuente de verdad: manda el contrato vigente,
  `docs/api-contract/API_CONTRACT_SPRINT_<n>.md`.
