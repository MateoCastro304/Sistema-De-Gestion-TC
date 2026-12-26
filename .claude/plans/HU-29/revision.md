# Revisión — HU-29 Validar Plazo de Entrega de Trabajo

Escrito por: revisor-hu · 2026-12-26
Archivos revisados: los 18 de `backend/` y `docs/` de `git diff a9e2922`, más `escenarios.md`, `tests.md` y `progreso.md`.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --archivos`: sin violaciones nuevas en 13 archivos. Solo se escribe `work_order`, de `work-orders` (`014-subsistemas.md:56`). El cambio en `quoting` solo mueve la constante de la zona a `shared/clock/system-clock.ts:12` |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | La regla está en `work-order.entity.ts:117-123`; `mark-delayed-work-orders.use-case.ts` coordina, usa `ClockPort` y una transacción por orden, sin llamadas externas. Escritura condicional en `prisma-work-order.repository.ts` (`saveDelayMark`). El scheduler sigue ADR-025, puntos 4, 5 y 10 |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ✅ | Sin endpoint (contrato :7764-7765), así que no hay errores ni orden de chequeos propios. Condición, `delayedAt`, idempotencia, recuperación y aislamiento coinciden con :7767-7776 y :7792-7798. La forma de la consulta no cambió |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | `markDelayed` no marca fuera de los cuatro estados abiertos, no cambia el estado y exige `hoy > fecha pactada` (`06-maquinas-de-estado.md:190`) |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | 15 U / 5 I (75/25). Integración: 1 `describe` × 5 `it`, forma exacta con `Object.keys` antes de `toMatchObject`, y la base completa comparada antes y después. Sin etiquetas de CU. La repetición está en la entidad y contra la base porque lo pide ADR-025, punto 12 |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | Están los 22. Citas comprobadas: 16 en `list-work-orders.int.spec.ts:190`, 17 en `work-order.entity.spec.ts:127`, 18 en `work-order.entity.spec.ts:140`. El 4 no tiene test, con motivo (contrato :425-427), y el 22 es revisión manual: el diff no agrega rutas |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `desvios-conocidos.json` sin cambios; ninguna fila nueva en "Desvíos conocidos" |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | `backend/prisma/` sin cambios |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ❌ | Normativa sin cambios. Quedaron dos datos viejos en la descriptiva; ver abajo |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Detalle del punto 9

Regla: `.claude/rules/docs.md`, "Descriptiva: se mantiene al día" (se actualiza en la misma HU que la deja vieja).

1. `docs/arquitectura/backend.md:309`: la tabla de los dos módulos dice que `WorkOrdersModule` contiene "La consulta:
   `WorkOrdersController`, `ListWorkOrders` y `GetWorkOrderDetail`". Ahora registra también `MarkDelayedWorkOrders` y
   `MarkDelayedWorkOrdersScheduler` (`work-orders.module.ts`, `providers`).
2. `docs/testing/pruebas-backend.md:185`: dice "Al 26/12/2026 hay 2128 pruebas unitarias y 998 de integración". Con las
   15 y 5 de la HU son 2143 y 1003, que es lo que registra la verificación completa en la bitácora de `progreso.md`
   (paso 6). La proporción 70/30 sigue valiendo.

**Veredicto:** requiere cambios: 1 punto (9)
