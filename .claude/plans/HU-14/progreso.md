# Progreso — HU-14 Registrar Cotización

Estado: cerrada
Plan aprobado: sí (2026-12-08)
Rama: feature/DTC-1-register-quotation-backend
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14-registrar-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Plan por capa. Se quitan los pasos que no aplican; nunca se juntan dos en uno.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | **Dominio:** entidad `QuoteRequest` (estado y contador de números), `Quotation` con sus datos generales (crear, modificar, emitir, vencimiento), errores `QuotationRequestClosed`, `QuotationWithoutItems`, `PaymentTermsRequired` + specs | `quoting/core/domain/**` | `verificar.mjs --rapido` | ✅ |  2026-12-08 |
| 2 | **Puertos y casos de uso:** `QuoteRequestRepository`, ampliar `QuotationRepository`; crear, modificar datos generales, eliminar y emitir + fakes en memoria + specs | `quoting/core/domain/ports/**`, `quoting/core/application/**`, `quoting/infrastructure/persistence/in-memory/**` | `verificar.mjs --rapido` | ✅ |  2026-12-08 |
| 3 | **Persistencia:** repositorio Prisma de la solicitud (contador atómico), alta, baja y cambio de estado de la cotización + mapper | `quoting/infrastructure/persistence/prisma/**` | `verificar.mjs --rapido` | ✅ |  2026-12-08 |
| 4 | **HTTP y módulo:** DTO de alta y de modificación, `POST`/`PATCH`/`DELETE`/`issue` en el controller, códigos nuevos en el filtro, módulo | `quoting/infrastructure/http/**`, `quoting.module.ts` | `verificar.mjs --rapido` | ✅ |  2026-12-08 |
| 5 | **Tests de integración** (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ✅ |  2026-12-08 |
| 6 | **Verificación completa** | — | `verificar.mjs` | ✅ |  2026-12-08 |
| 7 | **Documentación descriptiva** (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | relectura contra el código | ✅ |  2026-12-08 |
| 8 | **Revisión independiente** | `revision.md` | veredicto del revisor-hu | ✅ |  2026-12-08 |
| 10 | **Correcciones de la revisión · código y unitarios:** mover `quotation-details.ts` a `in-memory/`, `isMissing` a método de `GeneralDataRules`, quitar tests redundantes de `IssueQuotation`, JSDoc huérfano del mapper, registrar la conciliación del orden del `PATCH` | `quoting/core/domain/**`, `quoting/infrastructure/persistence/**`, specs de `quoting`, `.claude/plans/HU-14/**` | `verificar.mjs --rapido` | ✅ |  2026-12-08 |
| 11 | **Correcciones de la revisión · integración:** `details` exactos y tests del `GET` (id inválido, 404, 401, ERP sin desglose, JT 403, ERP+EC); citas de `tests.md` (las escribe el autor-tests; se muestran) | `backend/test/**`, `.claude/plans/HU-14/tests.md` | `verificar.mjs --rapido` (compilan) | ✅ |  2026-12-08 |
| 12 | **Verificación completa** (repetida) | — | `verificar.mjs` | ✅ |  2026-12-08 |
| 13 | **Documentación descriptiva** (repetida, si cambia algo) | `docs/**` descriptiva | relectura contra el código | ✅ |  2026-12-08 |
| 14 | **Revisión independiente** (repetida) | `revision.md` | veredicto del revisor-hu | ✅ |  2026-12-08 |
| 15 | **Cierre:** `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-14/**` | — | ✅ | 2026-12-08 |


Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-08 — Dudas del analista: 1 seguir el contrato; 3 y 5 decide el principal (mensajes propios, coherentes con el resto del contrato); 4, 8 y 9 seguir el contrato; 2, 6 y 7 se explicaron al desarrollador y esperan su confirmación.
- 2026-12-08 — Confirmadas tras la explicación: 2 seguir el contrato (ítem + condición de pago; se reporta la línea `06:17` desactualizada, sin editarla); 4 completa el principal los `field`/`message` faltantes; 7 seguir el contrato (`400` sobre `requestId`); 6 orden propuesto: sesión → id de la URL → existencia → cuerpo (`400`) → estado (`409`) → regla de negocio (`422`).

- 2026-12-08 — La entidad `QuoteRequest` es de otra compañera (HU-13). Esta HU usa una versión mínima y, cuando ella termine, el principal se adapta a la suya si está bien hecha.

- 2026-12-08 — Orden de los errores en PATCH, POST y demás escrituras: se sigue el de `rules/backend.md` (401 → 400 de forma → 403 → 404 → 409/422 → 400 de contenido) y no el que se propuso en la decisión 6 (cuerpo antes de estado). Se informó en el corte del paso 1 y se aprobó el plan con esa conciliación. Solo cambia el resultado cuando un pedido tiene dos errores a la vez.

## Pendientes

- Adaptar `quoting` a la entidad `QuoteRequest` de HU-13 cuando esté lista (a pedido del desarrollador).

## Bitácora

- 2026-12-08 — Rama creada por el desarrollador; se retoma la especificación (el `escenarios.md` del 2026-12-06 se regenera con el analista-spec).
- 2026-12-08 — Plan armado (sin cambio de esquema: `quote`, `quote_request.last_quote_sequence` y los estados ya existen); `tests.md` escrito. Esperando aprobación.
- 2026-12-08 — Paso 1 hecho. `verificar.mjs --rapido` en verde (tsc código y tests, unitarios 1163/1163, fronteras) tras instalar las dependencias del contenedor. Esperando aprobación del paso 2.
- 2026-12-08 — Paso 2 escrito (puertos, 4 casos de uso, fakes, specs). Unitarios de quoting/core/application 55/55 en Jest. `verificar.mjs --rapido` frena en tsc: PrismaQuotationRepository implementa el puerto ampliado y le faltan create, delete y countByRequest. Se propone adelantarlos del paso 3 al 2; espera aprobación.
- 2026-12-08 — Ajuste aprobado: create, delete y countByRequest de PrismaQuotationRepository pasan del paso 3 al 2. Paso 2 hecho, verificar.mjs --rapido en verde (unitarios 1182/1182). Esperando aprobación del paso 3.
- 2026-12-08 — Paso 3 hecho, verificar.mjs --rapido en verde (unitarios 1182/1182). Lo nuevo de Prisma se ejercita recién en los tests de integración (paso 6). Esperando aprobación del paso 4.
- 2026-12-08 — Paso 4 hecho, verificar.mjs --rapido en verde (unitarios 1191/1191). Los endpoints solo se prueban de punta a punta en la integración (paso 6). Esperando aprobación del paso 5.
- 2026-12-08 — Paso 5 hecho: 6 archivos de integración (26 it) + 3 de apoyo; verificar.mjs --rapido en verde (compilan). Esperando aprobación del paso 6, donde corren por primera vez.
- 2026-12-08 — Paso 6: lint, formato (tras prettier), tsc y unitarios 1191/1191 en verde. Integración: la corrida limpia dio 523/524. Falla get-quotation (escenario 13): el recurso no trae items[].part.otherItemCount, que el contrato exige (L4473). Es código de HU-14.1, fuera del plan de HU-14. Espera decisión. Los ids como string ya se corrigieron en los tests (contrato L3167-3168 y L4062-4074). Nota: dos corridas completas se superpusieron y causaron fallos de timeout ajenos; hay que correr una sola a la vez.
- 2026-12-08 — Decisión del desarrollador: opción A, implementar otherItemCount en GetQuotationDetail (items[].part), fuera del plan original.
- 2026-12-08 — Paso 6 hecho: verificar.mjs completo en verde (tsc, lint, formato, unitarios 1192/1192, integración 524/524, fronteras). Se implementó items[].part.otherItemCount (contrato L4473) y se actualizó register-quote-item.int.spec.ts de HU-14.1. Esperando aprobación del paso 7.
- 2026-12-08 — Paso 7 hecho: 3 documentos descriptivos actualizados. Reportada sin editar la línea 06-maquinas-de-estado.md:17. Esperando aprobación del paso 8.
- 2026-12-08 — Paso 8 hecho: veredicto requiere cambios (2, 3, 5, 6, 7). Propuesta de pasos 10 y 11 esperando aprobación.
- 2026-12-08 — Aprobados los pasos 10 a 15 (10 y 11 son correcciones; 12 a 14 repiten verificación, documentación y revisión) y dejar el orden del PATCH como está: forma → 403 → 404 → 409/422 → contenido (rules/backend.md), registrado como conciliación con la decisión 6.
- 2026-12-08 — Paso 10 hecho, verificar.mjs --rapido en verde (unitarios 1191/1191). Orden del PATCH: se deja el de rules/backend.md (forma, 403, 404, 409/422, contenido), conciliado con la decisión 6 (ver Decisiones). Esperando aprobación del paso 11.
- 2026-12-08 — Paso 11 hecho: details exactos y 6 escenarios del GET (33, 34, 35, 37, 38, 39) con test; citas de tests.md corregidas. verificar.mjs --rapido en verde (compilan). Esperando aprobación del paso 12.
- 2026-12-08 — Paso 12 hecho: verificar.mjs completo en verde (tsc, lint, formato, unitarios 1191/1191, integración 533/533, fronteras). Esperando aprobación del paso 13.
- 2026-12-08 — Paso 13 hecho: una línea de pruebas-backend.md ajustada (repositorios en memoria de cotización y solicitud en QuotingWorld). Esperando aprobación del paso 14.
- 2026-12-08 — Paso 14 hecho: segunda revisión, veredicto lista para cerrar (9 puntos en ✅/➖). Esperando aprobación del paso 15.
- 2026-12-08 — Observaciones de la segunda revisión resueltas antes del cierre: carrera al eliminar (findByIdForUpdate con SELECT … FOR UPDATE en DeleteQuotation, unitario nuevo), conciliación pasada a Decisiones, backend/test/README.md ajustado, 06-maquinas-de-estado.md:17 corregido con permiso del desarrollador (ítem y condición de pago), package-lock.json restaurado al de HEAD. verificar.mjs completo en verde (unitarios 1192/1192, integración 533/533). Esperando aprobación del paso 15.
- 2026-12-08 — Paso 15 hecho: tests.md con estado final (unitarias 54, integración 32), progreso.md cerrada. Sin commits ni push.
- 2026-12-08 — Se combinó develop (HU-14.3 y HU-15) en esta rama, sin commitear: 9 conflictos resueltos. paymentTerms queda en el campo propio de Quotation (el de HU-14.3) y fuera de QuotationDetails; QuotationWithoutItems con mensaje opcional y whenIssuing(); save escribe generalColumns y totalsColumns; controller, módulo, filtro y documentos con ambos cambios. verificar.mjs completo en verde (unitarios 1248/1248, integración 599/599). 
- 2026-12-08 — Deduplicación hecha: se eliminó get-quotation.int.spec.ts (get-quotation-detail.int.spec.ts de HU-14.1/14.3 ya cubre los escenarios 13, 33, 34, 35, 37, 38 y 39) y tests.md cita ese archivo. verificar.mjs completo en verde (unitarios 1248/1248, integración 589/589). Una corrida intermedia dio 588/589 por un timeout de 30 s en modify-quotation que no se repitió.
