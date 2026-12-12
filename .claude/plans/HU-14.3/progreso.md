# Progreso — HU-14.3 Aplicar condiciones comerciales

Estado: cerrada
Plan aprobado: sí (2026-12-08)
Rama: feature/DTC-14.3-define-commercial-conditions-backend
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14.3-aplicar-condiciones-comerciales.md`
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
| 1 | Dominio: VO de condiciones comerciales, método en `Quotation`, descuento del ítem y error `QUOTATION_WITHOUT_ITEMS` + specs | `quoting/core/domain/value-objects/commercial-conditions.vo(.spec).ts`, `entities/quotation.entity(.spec).ts`, `entities/quote-item.entity.ts`, `errors/quotation-without-items.error.ts` | `verificar.mjs --rapido` | ✅ | sí |
| 2 | Caso de uso `ApplyCommercialConditions` + spec; el repositorio en memoria conserva los campos nuevos | `quoting/core/application/use-cases/apply-commercial-conditions.use-case(.spec).ts`, `infrastructure/persistence/in-memory/quotation.repository.ts` | `verificar.mjs --rapido` | ✅ | sí |
| 3 | Persistencia: leer y guardar condición de pago, descuento general y seña (sin cambio de esquema) | `quoting/infrastructure/persistence/prisma/quotation-prisma.mapper.ts` | `verificar.mjs --rapido` | ✅ | sí |
| 4 | HTTP y módulo: DTO, controller propio con el `PUT`, 422 en el filtro, registro en el módulo | `quoting/infrastructure/http/dto/apply-commercial-conditions.request.dto.ts`, `controllers/commercial-conditions.controller.ts`, `filters/quoting-domain-error.filter.ts`, `quoting.module.ts` | `verificar.mjs --rapido` | ✅ | sí |
| 5 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ✅ | sí |
| 6 | Verificación completa | — | `verificar.mjs` | ✅ | sí |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md` si describe el estado de `quoting` | relectura contra el código | ✅ | sí |
| 8 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ | sí |
| 9 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-14.3/**` | — | ✅ | sí |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-06 — Dudas de especificación resueltas: (1) solo `DRAFT`, `Cotizado` queda para CU-18 (manda el contrato, 409 `QUOTATION_NOT_DRAFT`); (2) orden de errores: 404, luego estado/ítems (409/422), al final cuerpo (400); (3) los tests verifican código y `field`, no el texto del `message`; (4) ítems "de primer nivel": se verifica en el schema, si no hay jerarquía se ignora; (5) "No confirmar" no tiene test de backend, salvo `commercialConditions: null` inicial.
- 2026-12-06 — Trabajar la HU-14.3 (Jira DTC-229). Para que el flujo la acepte se adaptó el harness a ids con sub-número (commit aparte, mergeado a develop).

- 2026-12-08 — Plan aprobado. El `PUT` va en un controller nuevo para tocar menos archivos compartidos. Huecos del contrato: (1) `itemDiscounts: null` equivale a no enviarlo; (2) `itemId` ausente o no entero es error de cuerpo en `itemDiscounts[i].itemId` con "El ítem no es de esta cotización."; (3) en el paso 4 se informa solo el primer error y el ítem ajeno gana sobre el repetido; (4) `percentage`/`reason` en `null` usan el mensaje de ausente; campos desconocidos y tipos incorrectos dan `400 VALIDATION_ERROR`; (5) `quotationId` no entero se comporta como en el resto de la API.

## Pendientes

- Ninguno.

## Bitácora

- 2026-12-06 — Arranque: fuentes resueltas, `progreso.md` creado. Se delega la especificación en el analista-spec.
- 2026-12-06 — El analista escribió `escenarios.md` (34 escenarios) y reportó 5 dudas. Se le presentan al desarrollador.
- 2026-12-08 — Revisión de dependencias: sigue bloqueada. `origin/feat/hu-13-registrar-solicitud-cotizacion` (magali) tiene el backend de HU-13 en el paso 4 de 14, sin mergear. No se encontró backend de HU-14 ni HU-14.1 en `develop` ni en ramas remotas. `escenarios.md` es ahora el que vino de `develop` (compartido con el front).
- 2026-12-08 — El contrato se completó (da3f441) después de las decisiones del 06/12: fija el orden de validaciones (cuerpo antes que 404), que reemplaza la decisión 2, y los mensajes, que reemplazan la 3. El analista actualizó `escenarios.md` (63 escenarios). Plan y `tests.md` escritos.
- 2026-12-08 — Paso 1 hecho: `verificar.mjs --rapido` en verde (1175 unitarias). El autor-tests entregó `apply-commercial-conditions.int.spec.ts` (compila, sin correr). Se preparó el entorno local y se recreó la base de desarrollo.
- 2026-12-08 — Paso 2 hecho: caso de uso `ApplyCommercialConditions`; `verificar.mjs --rapido` en verde (1178 unitarias).
- 2026-12-08 — Paso 3 hecho: el mapper lee y guarda las condiciones comerciales; `verificar.mjs --rapido` en verde. Lo prueban contra la base los tests de integración (pasos 5 y 6).
- 2026-12-08 — Paso 4 hecho: DTO, `CommercialConditionsController`, 422 en el filtro y registro en el módulo; `verificar.mjs --rapido` en verde.
- 2026-12-08 — Paso 5 hecho: tests de integración mostrados al desarrollador; compilan. Todavía no se ejecutaron (paso 6).
- 2026-12-08 — Paso 6: formateados `quotation.entity.ts` y 8 archivos ajenos que solo tenían finales de línea CRLF locales (contenido idéntico a HEAD). Verificación completa: 535/536 de integración. Falla el test de `INVALID_PATH_PARAMETER`, que exige `details` ausente; el ejemplo del contrato (líneas 1227-1240) lo incluye.
- 2026-12-08 — Paso 6 hecho: con aprobación del desarrollador, el autor-tests corrigió ese test; verificación completa en verde (1178 unitarias, 536 de integración). `escenarios.md` ("Respuestas textuales") muestra `—` en `details` para `INVALID_PATH_PARAMETER`: no coincide con el ejemplo del contrato.
- 2026-12-08 — Paso 7 hecho: la fila de `quoting` en `docs/arquitectura/backend.md` menciona las condiciones comerciales.
- 2026-12-08 — Paso 8 hecho: la primera revisión pidió 2 cambios (el controller le pasaba el DTO al caso de uso; faltaba la prueba del escenario 62). Corregidos con aprobación; verificación completa en verde (1179 unitarias, 536 de integración). Segunda revisión: lista para cerrar.
- 2026-12-08 — Paso 9: `tests.md` completado. HU cerrada; sin commitear.
