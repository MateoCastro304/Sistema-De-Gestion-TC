# Revisión — HU-16 Consultar Historial de Cotizaciones de una Pieza

Escrito por: revisor-hu · 2026-12-23
Archivos revisados: el diff completo contra `origin/develop`, con los cambios sin commitear: `backend/src/subsystems/{customers,quoting}/**`, `backend/test/modules/quoting/part-quotation-history.int.spec.ts`, `backend/test/shared/factories/{quote-component,work-order}.factory.ts`, `backend/test/README.md`, `docs/arquitectura/backend.md`, `docs/seguimiento/inconsistencias-documentales.md`.

**Verificación:** los resultados (unitarios 1780/1780, integración 804/807) son los que informó el principal. No se pudo leer `verificar.log` (el hook de acceso del revisor lo impide), así que ni los nombres ni la causa de los 3 fallos se comprobaron en la salida. La causa declarada es coherente con el código: `createWorkOrder` busca un estado `WORK_ORDER` (`backend/test/shared/factories/work-order.factory.ts:16`) que `backend/prisma/seed/minimal.sql:10-22` no carga.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --todo`: sin violaciones nuevas en 490 archivos. La HU no escribe tablas. Las piezas se piden por `PartDirectory` y su ACL (`customers-part-directory.adapter.ts:41`) |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | La adjudicación, la cantidad efectiva y el orden están en `part-appearance.vo.ts` y `part-history.vo.ts`; ítem y componente se resuelven con polimorfismo. DTO sintáctico y controller delgado (`factory-parts.controller.ts:37-44`) |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ❌ | `workOrderId` es siempre `null`: `backend/src/subsystems/quoting/infrastructure/acl/pending-item-work-orders.adapter.ts:10-12` devuelve `[]`, enlazado en `quoting.module.ts` (`provide: ItemWorkOrders`). Incumple `API_CONTRACT_SPRINT_4.md:5316-5317`. Ver detalle A. El resto cumple: forma, `400` antes del `404` (Decisión 6), `403` por `quote:manage`, `FACTORY_NOT_FOUND` en el filtro (`quoting-domain-error.filter.ts:15`); no hay escrituras |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ➖ | La consulta no cambia estados |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | Forma exacta con `toEqual`, `details` exacto en el `400`, base sin cambios en los rechazos, sin etiquetas de CU. Integración: 8 `it` en 2 `describe` internos de 4. Unitarios: 24 `it` nuevos. Conteo real U/I: 24/8 (75/25). Ver observación 1 |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ❌ | Están los 52, pero `tests.md:46` da por probado (✅) el 22 con un test que no lo demuestra, y los escenarios 1, 3, 6 y 43, más los que se apoyan en ellos, no tienen ningún test en verde (`tests.md:82-83`). Ver detalle B |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | Sin cambios en `.claude/hooks/desvios-conocidos.json` ni en la tabla "Desvíos conocidos". El adaptador provisorio es un incumplimiento del contrato y se cuenta en el punto 3 |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | Sin cambios en `backend/prisma/` |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | `backend.md` (estado de `quoting` y dependencia con `work-orders`), `backend/test/README.md` y DOC-66 coinciden con el código. Sin cambios en `docs/dominio/`, `docs/decisiones/` ni `docs/api-contract/` |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Detalle de los ❌

**A. `workOrderId` (punto 3; escenarios 8, 20, 25 y 43).** El caso de uso está bien: pide la orden del ítem de primer nivel adjudicado (`get-part-quotation-history.use-case.ts`, `workOrdersOf`). Falta el adaptador real, que depende de `work-orders` (HU-23). Es una postergación conocida: el desarrollador decidió seguir sin HU-23 (`progreso.md:52`) y `backend.md` la describe. Hoy no se nota en uso, porque ningún código de `backend/src` adjudica ítems. Se resuelve con el adaptador de HU-23, o con una decisión explícita del desarrollador de cerrar la HU con este pendiente.

**B. Escenarios sin comprobar (punto 6).**

- **Escenario 22** (la pieza solo figura en borradores): el test citado (`get-part-quotation-history.use-case.spec.ts`, "deja sin cotizaciones el grupo de una pieza que no tiene ninguna emitida") no carga ningún borrador, y el fake no filtra por estado (`in-memory-part-history.reader.ts:4`). Lo que excluye a los borradores es el `where` de `prisma-part-history.reader.ts:30`, y los dos tests que lo ejercitan (la forma exacta y "trae solo cotizaciones emitidas…") son de los que siembran una OT y fallan. Hoy ningún test en verde prueba la exclusión de borradores.
- **Escenarios 1, 3, 6 y 43**, y los que dependen de ellos (8, 19, 23 a 27, 39, 44, 45 y 50): `tests.md` lo declara. Tampoco hay test en verde de la lectura Prisma de un componente (`lineageOf`).
- **Se puede reducir sin HU-23:** el test del escenario 6 siembra la OT de un ítem de **otra** pieza (`createWorkOrder({ quoteItemId: otherItem.id })`), que solo aporta un señuelo para `workOrderId`. Separar esa siembra deja probados los escenarios 6, 19, 22 a 24 y 26. Lo decide el desarrollador y lo escribe el autor-tests.

## Observaciones (no bloquean)

1. Cargar los estados `WORK_ORDER` no alcanza para que pasen los 3 casos: la forma exacta y el componente esperan un `workOrderId` real y seguirían fallando con el adaptador provisorio. `tests.md:82` y `backend/test/README.md:32` solo nombran la siembra.
2. `pending-item-work-orders.adapter.ts` no sigue `<subsistema-destino>-<puerto>.adapter.ts` (`rules/backend.md:129`). Es provisorio y su reemplazo está anotado en `progreso.md:60`.

**Veredicto:** requiere cambios: 2 puntos (3, 6)
