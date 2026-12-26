# Progreso — HU-16 Consultar Historial de Cotizaciones de una Pieza

Estado: cerrada
Plan aprobado: sí (2026-12-23)
Rama: feature/consult-part-quotation-history-backend
HU: `docs/dominio/historias-de-usuario/sprint4/hu-16-consultar-historial-de-cotizaciones-de-una-pieza.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Plan por capa. Sin paso de esquema: no hay cambios en `schema.prisma`.

| # | Paso | Archivos previstos (bajo `backend/src/subsystems/` salvo indicación) | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Dominio + specs | `quoting/core/domain/value-objects/{part-appearance,part-history}.vo.ts` (+specs), `customers/core/domain/entities/part.entity.ts` (+spec) | `verificar.mjs --rapido` | ✅ | 2026-12-23 |
| 2 | Puertos y casos de uso + specs (fakes en memoria) | `quoting/core/domain/ports/{part-history-reader,item-work-orders,part-directory}.port.ts`, `quoting/core/domain/part-search-criteria.ts`, `quoting/core/application/use-cases/get-part-quotation-history.use-case.ts` (+spec), `customers/core/application/use-cases/list-parts-without-drawing.use-case.ts` (+spec), `quoting/infrastructure/acl/customers-part-directory.adapter.ts`, `quoting/infrastructure/persistence/in-memory/{quoting-fakes,in-memory-part-history.reader}.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-23 |
| 3 | Persistencia: lectura Prisma del historial | `quoting/infrastructure/persistence/prisma/prisma-part-history.reader.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-23 |
| 4 | HTTP y módulo | `quoting/infrastructure/http/{mappers/part-quotation-history.response.ts,controllers/factory-parts.controller.ts}`, `quoting/infrastructure/quoting.module.ts` (+`acl/work-orders-item-work-orders.adapter.ts` si no llegó con HU-23) | `verificar.mjs --rapido` | ✅ | 2026-12-23 |
| 5 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/modules/quoting/part-quotation-history.int.spec.ts`, `backend/test/shared/**` | `verificar.mjs --rapido` (compilan) | ✅ | 2026-12-23 |
| 6 | Verificación completa | — | `verificar.mjs` | ✅ | 2026-12-23 |
| 7 | Documentación descriptiva (`rules/docs.md`) e inconsistencias | `docs/arquitectura/backend.md`, `backend/test/README.md`, `docs/seguimiento/inconsistencias-documentales.md` | relectura contra el código | ✅ | 2026-12-23 |
| 8 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ | 2026-12-23 |
| 9 | Corrección de la revisión: separar la siembra de la OT del test de cotizaciones emitidas; estado del escenario 22 | `backend/test/modules/quoting/part-quotation-history.int.spec.ts` (autor-tests), `.claude/plans/HU-16/tests.md` | `verificar.mjs` (completa) | ✅ | 2026-12-23 |
| 10 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-16/**` | — | ✅ | 2026-12-23 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-23 — Acepta las siete propuestas a las dudas ("Acepto todas"):
  1. Una pieza que aparece dos veces en una cotización: una fila por aparición (ítem o componente).
  2. Fila de un componente: `itemPosition` y `workOrderId` son los del ítem de primer nivel que lo contiene.
  3. Orden: grupos por revisión y variante, con las vacías primero; misma `quotedAt`: solicitud de número más alto y, dentro, cotización de orden más alto; dentro de una cotización, por posición del ítem.
  4. `QUOTED` vencida antes del control diario: se informa `QUOTED` (el estado guardado).
  5. `notes`: las observaciones de la cotización.
  6. `drawing` vacío al normalizar: `400 VALIDATION_ERROR`, "Ingresá el número de plano o el código interno."; una fábrica inexistente responde `404` antes.
  7. HU-23: se empieza ya con dominio y caso de uso, con el mismo puerto `ItemWorkOrders` que `origin/feature/DTC-10-register-purchase-order-backend`; persistencia y HTTP esperan a que HU-23 esté en `develop`.

- 2026-12-23 — "Fijate que dentro de customers existen casos de uso relacionados a la busqueda de piezas": no se crea un caso de uso en `customers`; se reutilizan `FindPartsByDrawing` y `ListPartsWithoutDrawing` (este con filtro opcional por código). El orden por revisión y variante pasa a `quoting`.
- 2026-12-23 — "Puerto nuevo": `PartHistoryReader`, y no un método en `QuotationListReader`.
- 2026-12-23 — Confirmado al aprobar el plan (cambia la propuesta 6): un `drawing` con solo espacios o guiones se rechaza en el DTO, así que responde `400` aunque la fábrica no exista (escenario 52).

- 2026-12-23 — Menos tests de integración: un solo `400`; el resto de las validaciones de forma, en el spec del DTO. El DTO se adelanta del paso 4.

- 2026-12-23 — HU-23 no va a estar pronto en `develop`: se sigue sin ella, aunque fallen los tests de integración que dependen de las órdenes de trabajo.

- 2026-12-23 — "Sí, cerrala": acepta cerrar la HU con `workOrderId` en `null` hasta HU-23 (punto 3 de `revision.md`).

- 2026-12-23 — "Aprobado, realizar paso 1 y 2": aprueba el plan y pide los pasos 1 y 2 seguidos, sin corte entre ambos.

## Pendientes

La HU está cerrada. Queda para cuando HU-23 llegue a `develop`:

- Reemplazar `acl/pending-item-work-orders.adapter.ts` por el adaptador sobre `work-orders` (puede haber un conflicto en `quoting.module.ts`).
- Correr `make backend-test-int SUITE=modules/quoting`: hoy fallan 2 casos (forma exacta y componente de un conjunto).
- Fuera de esa espera: llevar al contrato los puntos de DOC-66.

## Bitácora

- 2026-12-23 — Arranque: HU y contrato resueltos. Rama creada por el desarrollador (sin el prefijo DTC-4 de la convención).
- 2026-12-23 — Cotejo con Jira: ok (2026-12-23).
- 2026-12-23 — Especificación: 45 escenarios del analista-spec; se presentan las dudas.
- 2026-12-23 — Decisiones sumadas a los escenarios (52); `tests.md` y tabla de pasos listos; plan presentado.
- 2026-12-23 — Plan y `tests.md` actualizados con la reutilización de `customers` y el puerto nuevo.
- 2026-12-23 — Plan aprobado.
- 2026-12-23 — Pasos 1 y 2 escritos; fronteras sin violaciones; `verificar.mjs --rapido` no corrió (backend apagado).
- 2026-12-23 — El autor-tests entregó los tests de integración (16 `it`, sin correr); se muestran en el paso 5.
- 2026-12-23 — Pasos 1 y 2 verificados: `verificar.mjs --rapido` en verde (1770/1770 unitarios).
- 2026-12-23 — El DTO de la consulta y su spec (adelantados del paso 4) y los tests de integración reducidos a 8 `it`; `verificar.mjs --rapido` en verde (1780/1780).
- 2026-12-23 — Paso 3 hecho: `prisma-part-history.reader.ts`; `verificar.mjs --rapido` en verde. Lo prueban los tests de integración desde el paso 4.
- 2026-12-23 — Paso 4 hecho: ruta, respuesta y módulo, con un adaptador provisorio de órdenes de trabajo; `verificar.mjs --rapido` en verde. Una corrida completa dio integración 804/807: fallan tests que siembran órdenes de trabajo.
- 2026-12-23 — Pasos 5 y 6 hechos: verificación completa con tsc, lint, formato y 1780/1780 unitarios en verde; integración 804/807, los 3 fallos por falta de `work-orders` (esperados por el desarrollador).
- 2026-12-23 — Paso 7 hecho: `backend.md`, `backend/test/README.md` y DOC-66.
- 2026-12-23 — Paso 8 hecho: revisor-hu responde "requiere cambios" (puntos 3 y 6), detalle en `revision.md`.
- 2026-12-23 — Paso 9 hecho: `verificar.mjs --rapido` en verde y `make backend-test-int SUITE=modules/quoting` 337/339; los 2 fallos son los que necesitan `work-orders`.
- 2026-12-23 — Cierre. Sin migraciones. La verificación completa no se repitió después del paso 9.
