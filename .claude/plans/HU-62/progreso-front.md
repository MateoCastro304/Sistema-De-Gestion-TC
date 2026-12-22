# Progreso del front — HU-62 Registrar Desestimación de Solicitud de Cotización

Estado: cerrada
Plan aprobado: sí (2026-12-21)
Rama: `feature/DTC-231-dismiss-quotation-request-frontend`
HU: `docs/dominio/historias-de-usuario/sprint4/hu-62-registrar-desestimacion-de-solicitud-de-cotizacion.md` (Jira: DTC-231)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`
Feature: `frontend/src/features/requests/` · E2E: `frontend/e2e/requests/quotation-requests/` · `@sprint4`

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
| 1 | Mocks: `POST /quotation-requests/{id}/dismissal` y semilla COT-118-2 | `features/requests/api/requests.mocks.ts`, `features/quotations/api/quotations.db.ts`, `features/requests/api/requests.db.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-21 |
| 2 | Tests E2E (autor-e2e; rojo por la razón correcta) | `e2e/requests/quotation-requests/quotation-requests.e2e.spec.ts` | `verificar.mjs --front --rapido --e2e e2e/requests/quotation-requests` (rojo esperado) | ✅ | 2026-12-21 |
| 3 | API: `dismissQuotationRequest` y `useDismissQuotationRequest` | `features/requests/api/requests.api.ts`, `requests.queries.ts`, `types/request.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-21 |
| 4 | Componentes: modal de desestimación (confirmar / no se puede), esquema y textos | `features/requests/components/DismissRequestModal.tsx` (nuevo), `schemas/dismissal.schema.ts` (nuevo), `utils/dismissal.ts` (nuevo), `utils/errorMessages.ts` | `verificar.mjs --front --rapido` | ✅ | 2026-12-21 |
| 5 | Conexión: "Desestimar" habilitado abre el modal | `features/requests/components/RequestActions.tsx` | `verificar.mjs --front --rapido --e2e e2e/requests/quotation-requests` (verde) | ✅ | 2026-12-21 |
| 6 | Verificación completa | — | `verificar.mjs --front` | ✅ | 2026-12-21 |
| 7 | Documentación descriptiva (`rules/docs.md`) | `features/requests/README.md`, `docs/arquitectura/frontend-mocks.md`, `docs/testing/pruebas-frontend.md`, `docs/arquitectura/frontend-estructura.md` | relectura contra el código | ✅ | 2026-12-21 |
| 8 | Revisión independiente | `revision-front.md` | veredicto del revisor-front | ✅ (requiere cambios) | 2026-12-21 |
| 8.1 | Corrección de la revisión: el 409 al confirmar usa el texto del prototipo (`blockedMessage`), no el `message` de la API | `features/requests/components/DismissRequestModal.tsx` | `verificar.mjs --front --rapido --e2e e2e/requests/quotation-requests` + revisión de nuevo | ✅ | 2026-12-21 |
| 9 | Cierre: `tests-front.md` y `progreso-front.md` finales, resumen | `.claude/plans/HU-62/**` | — | ✅ | 2026-12-21 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-21 — Plan aprobado tal cual, con la semilla COT-118-2 (Cotizada vigente) para el escenario 5.

## Pendientes

- Inconsistencia del contrato para registrar si el desarrollador lo autoriza: §3.11 "Efectos" (L4007-4009) dice que `dismissal` guarda "los números de los borradores eliminados", contra D-127.
- Observación no bloqueante de la revisión: el test de falla y reintento podría afirmar que el modal queda abierto.

## Bitácora

- 2026-12-17 — Arranque: HU, contrato (Sprint 4) y prototipo (V4.0) resueltos; `node_modules` presente. Frenado en `develop`: falta la rama de la HU.
- 2026-12-17 — Rama `feature/DTC-231-dismiss-quotation-request-frontend` creada por el desarrollador.
- 2026-12-17 — Cotejo con Jira: ok (2026-12-17). DTC-231 coincide con la HU en título, historia, sprint 4 y los 14 escenarios. Especificación delegada en analista-spec.
- 2026-12-17 — analista-spec: `escenarios.md` con 29 escenarios y 7 dudas. Las 1, 3, 4, 5 y 7 las resuelven el contrato o el prototipo; las 2 y 6 son del backend. Bloqueo: la acción "Desestimar" vive en el detalle de la solicitud (`/solicitudes/:id`), que es de la HU-67 (DTC-252, asignada a otra persona, "Por hacer") y no existe en el front. Se pregunta al desarrollador.
- 2026-12-17 — El desarrollador decide pausar la HU-62: la HU-67 es de otra persona; se retoma cuando exista el detalle de la solicitud. Las dudas del analista quedan resueltas como se propusieron (prototipo/contrato). Se sigue con la HU-23.
- 2026-12-21 — Se retoma: la HU-67 ya está en `develop`; la rama se adelantó a `develop` (fast-forward). Plan escrito (`tests-front.md`: 14 E2E nuevos y 1 de HU-67 actualizado). `escenarios.md` es anterior a D-127: las filas con `deletedQuotationCodes` quedan superadas por el contrato.
- 2026-12-21 — Paso 1 hecho: mock de `POST …/dismissal` (validación, 404, 409 CLOSED y NOT_DISMISSABLE con `blockingQuotations`, falla con `castro-mock-dismissal-failure`, borra borradores y piezas huérfanas) y COT-118-2 Cotizada vigente. Novedad: `requests.db.ts` (`lastSequence` de COT-118 a 2 y `dismissal.inQuotation` para que el historial conserve el paso a En cotización al eliminar el borrador que lo produjo, D-126). Rápida + E2E de solicitudes 49/49 en verde.
- 2026-12-21 — Paso 2 hecho: autor-e2e escribió 14 tests nuevos (`[DTC-231][CU-62] Desestimar solicitud`, 11; `… No se puede desestimar`, 3) y actualizó el de HU-67 ("Desestimar" habilitado). Rojo por la razón correcta: los 15 fallan porque "Desestimar" está deshabilitado; los otros 48 en verde. Nada falta en los mocks.
- 2026-12-21 — Paso 3 hecho: `dismissQuotationRequest` (409 NOT_DISMISSABLE como resultado con `validateStatus`; los demás errores como `ApiError`), `useDismissQuotationRequest` (pone la solicitud en el detalle e invalida `quotation-requests`) y los tipos `BlockingQuotation` y `DismissalResult`. Rápida en verde.
- 2026-12-21 — Paso 4 hecho: `DismissRequestModal` (bloqueo calculado con las cotizaciones del detalle o por el 409 de la API; confirmación con lista de borradores/vencidas, aviso y "Motivo" con `maxLength` 500), `dismissal.schema.ts`, `utils/dismissal.ts` (textos del prototipo) y los mensajes en `errorMessages.ts`. Rápida en verde.
- 2026-12-21 — Paso 5 hecho: "Desestimar" habilitado en `RequestActions.tsx` abre `DismissRequestModal`. Un test comparaba el `message` informativo de la API ("vigentes: se podrá cerrar…") en vez del texto del prototipo ("vigentes. Se podrá cerrar cuando venzan."): se devolvió al autor-e2e con la cita y lo corrigió. Rápida + E2E de solicitudes 63/63 en verde.
- 2026-12-21 — Paso 6 hecho tras dos correcciones de la semilla COT-118-2 (de esta HU): (1) estaba en medio del arreglo y corría los ids de cotizaciones e ítems, rompiendo 77 E2E (orden de compra y otros); se movió al final. (2) usaba OXY-0001, cuyas cotizaciones emitidas cuenta HU-14.1 esc. 30; pasa a OXY-PL-210. Completa: lint, build y E2E 393/393 en verde.
- 2026-12-21 — Paso 7 hecho: README de `requests` (sección de la desestimación, acciones, textos propios y fuera de alcance), `frontend-mocks.md` (endpoint, clave de falla y semilla COT-118-2), `pruebas-frontend.md` (fila de CU-62 y "Desestimar" habilitado en CU-67) y `frontend-estructura.md` (la feature suma CU-62).
- 2026-12-21 — Paso 8: revisor-front, *requiere cambios* (punto 5): con el 409 NOT_DISMISSABLE al confirmar, el modal muestra el `message` de la API en vez del texto del prototipo. Se propone el paso 8.1.
- 2026-12-21 — Paso 8.1 hecho: el 409 al confirmar arma el texto con `blockedMessage` (prototipo). Rápida + E2E de solicitudes 63/63 en verde. Segunda revisión: lista para cerrar.
- 2026-12-21 — Paso 9: cierre. tests-front.md con conteo real (14 E2E nuevos + 1 actualizado, 5 escenarios sin test). Estado: cerrada.
