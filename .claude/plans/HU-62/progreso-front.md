# Progreso del front — HU-62 Registrar Desestimación de Solicitud de Cotización

Estado: esperando-usuario: en pausa hasta que exista el detalle de la solicitud (HU-67, DTC-252)
Plan aprobado: no
Rama: `feature/DTC-231-dismiss-quotation-request-frontend`
HU: `docs/dominio/historias-de-usuario/sprint4/hu-62-registrar-desestimacion-de-solicitud-de-cotizacion.md` (Jira: DTC-231)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`
Feature: `frontend/src/features/requests/` (a confirmar en el plan) · E2E: `frontend/e2e/requests/<feature>/` (a confirmar en el plan) · `@sprint4`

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
La tabla se completa en el plan (fase B).

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Mocks al día con el contrato | (en el plan) | `verificar.mjs --front --rapido` | ⏳ | |
| 2 | Tests E2E (autor-e2e; rojo por la razón correcta) | (en el plan) | `verificar.mjs --front --rapido --e2e e2e/requests/<feature>` (rojo esperado) | ⏳ | |
| 3 | API: tipos, `*.api.ts`, keys y queries | (en el plan) | `verificar.mjs --front --rapido` | ⏳ | |
| 4 | Componentes | (en el plan) | `verificar.mjs --front --rapido` | ⏳ | |
| 5 | Pantalla y conexión | (en el plan) | `verificar.mjs --front --rapido --e2e e2e/requests/<feature>` (verde) | ⏳ | |
| 6 | Verificación completa | — | `verificar.mjs --front` | ⏳ | |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/frontend-*.md`, `docs/testing/pruebas-frontend.md`, README de la feature | relectura contra el código | ⏳ | |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ⏳ | |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-62/**` | — | ⏳ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- (ninguna todavía)

## Pendientes

- (ninguno)

## Bitácora

- 2026-12-17 — Arranque: HU, contrato (Sprint 4) y prototipo (V4.0) resueltos; `node_modules` presente. Frenado en `develop`: falta la rama de la HU.
- 2026-12-17 — Rama `feature/DTC-231-dismiss-quotation-request-frontend` creada por el desarrollador.
- 2026-12-17 — Cotejo con Jira: ok (2026-12-17). DTC-231 coincide con la HU en título, historia, sprint 4 y los 14 escenarios. Especificación delegada en analista-spec.
- 2026-12-17 — analista-spec: `escenarios.md` con 29 escenarios y 7 dudas. Las 1, 3, 4, 5 y 7 las resuelven el contrato o el prototipo; las 2 y 6 son del backend. Bloqueo: la acción "Desestimar" vive en el detalle de la solicitud (`/solicitudes/:id`), que es de la HU-67 (DTC-252, asignada a otra persona, "Por hacer") y no existe en el front. Se pregunta al desarrollador.
- 2026-12-17 — El desarrollador decide pausar la HU-62: la HU-67 es de otra persona; se retoma cuando exista el detalle de la solicitud. Las dudas del analista quedan resueltas como se propusieron (prototipo/contrato). Se sigue con la HU-23.
