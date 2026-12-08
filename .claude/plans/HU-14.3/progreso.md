# Progreso — HU-14.3 Aplicar condiciones comerciales

Estado: plan
Plan aprobado: no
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
| 1 | Dominio: VO de condiciones comerciales, método en `Quotation`, descuento del ítem y error `QUOTATION_WITHOUT_ITEMS` + specs | `quoting/core/domain/value-objects/commercial-conditions.vo(.spec).ts`, `entities/quotation.entity(.spec).ts`, `entities/quote-item.entity.ts`, `errors/quotation-without-items.error.ts` | `verificar.mjs --rapido` | ⏳ | |
| 2 | Caso de uso `ApplyCommercialConditions` + spec; el repositorio en memoria conserva los campos nuevos | `quoting/core/application/use-cases/apply-commercial-conditions.use-case(.spec).ts`, `infrastructure/persistence/in-memory/quotation.repository.ts` | `verificar.mjs --rapido` | ⏳ | |
| 3 | Persistencia: leer y guardar condición de pago, descuento general y seña (sin cambio de esquema) | `quoting/infrastructure/persistence/prisma/quotation-prisma.mapper.ts` | `verificar.mjs --rapido` | ⏳ | |
| 4 | HTTP y módulo: DTO, `PUT` en el controller, 422 en el filtro, registro en el módulo | `quoting/infrastructure/http/dto/apply-commercial-conditions.request.dto.ts`, `controllers/quotations.controller.ts`, `filters/quoting-domain-error.filter.ts`, `quoting.module.ts` | `verificar.mjs --rapido` | ⏳ | |
| 5 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ⏳ | |
| 6 | Verificación completa | — | `verificar.mjs` | ⏳ | |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md` si describe el estado de `quoting` | relectura contra el código | ⏳ | |
| 8 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ⏳ | |
| 9 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-14.3/**` | — | ⏳ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-06 — Dudas de especificación resueltas: (1) solo `DRAFT`, `Cotizado` queda para CU-18 (manda el contrato, 409 `QUOTATION_NOT_DRAFT`); (2) orden de errores: 404, luego estado/ítems (409/422), al final cuerpo (400); (3) los tests verifican código y `field`, no el texto del `message`; (4) ítems "de primer nivel": se verifica en el schema, si no hay jerarquía se ignora; (5) "No confirmar" no tiene test de backend, salvo `commercialConditions: null` inicial.
- 2026-12-06 — Trabajar la HU-14.3 (Jira DTC-229). Para que el flujo la acepte se adaptó el harness a ids con sub-número (commit aparte, mergeado a develop).

## Pendientes

- Aprobación del plan, incluidas las propuestas para los 5 huecos del contrato.

## Bitácora

- 2026-12-06 — Arranque: fuentes resueltas, `progreso.md` creado. Se delega la especificación en el analista-spec.
- 2026-12-06 — El analista escribió `escenarios.md` (34 escenarios) y reportó 5 dudas. Se le presentan al desarrollador.
- 2026-12-08 — Revisión de dependencias: sigue bloqueada. `origin/feat/hu-13-registrar-solicitud-cotizacion` (magali) tiene el backend de HU-13 en el paso 4 de 14, sin mergear. No se encontró backend de HU-14 ni HU-14.1 en `develop` ni en ramas remotas. `escenarios.md` es ahora el que vino de `develop` (compartido con el front).
- 2026-12-08 — El contrato se completó (da3f441) después de las decisiones del 06/12: fija el orden de validaciones (cuerpo antes que 404), que reemplaza la decisión 2, y los mensajes, que reemplazan la 3. El analista actualizó `escenarios.md` (63 escenarios). Plan y `tests.md` escritos.
