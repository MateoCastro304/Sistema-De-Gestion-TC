# Progreso — HU-23 Registrar Orden de Compra (backend)

Estado: esperando-aprobacion (paso 7)
Plan aprobado: sí (2026-12-21)
Rama: `feature/DTC-10-register-purchase-order-backend`
HU: `docs/dominio/historias-de-usuario/sprint4/hu-23-registrar-orden-de-compra.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Plan por capa. Se quitan los pasos que no aplican; nunca se juntan dos en uno. Sin cambio de esquema: las tablas
`purchase_order`, `work_order` y `work_order_status_change` ya están en la migración del sprint 4.
Rutas relativas a `backend/src/subsystems/`.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Dominio de `quoting`: errores (`QuotationNotQuoted`, `QuotationExpired`), VO `PurchaseOrder` (tipo, número, fecha, referencia `OCI-…`, `notes`), `Quotation.award` y `QuoteItem` adjudicado (precio pactado, material en el subárbol, entrega en días hábiles) + specs | `quoting/core/domain/errors/**`, `value-objects/purchase-order.vo*`, `entities/quotation.entity*`, `entities/quote-item.entity*` | `verificar.mjs --rapido` | ✅ | sí (2026-12-21) |
| 2 | Dominio mínimo de `work-orders`: `WorkOrder.create`, `WorkOrderStatus` (8 estados), estado inicial por material + specs | `work-orders/core/domain/entities/work-order.entity*`, `value-objects/work-order-status.vo*` | `verificar.mjs --rapido` | ✅ | sí (2026-12-21) |
| 3 | Puertos y casos de uso con fakes en memoria: `quoting` (`RequestPurchaseOrderDocument`, `ConfirmPurchaseOrderDocument`, `RegisterPurchaseOrder`; puertos `PurchaseOrderDocuments`, `PurchaseOrderRepository`, `WorkOrderCreator`) y `work-orders` (`CreateWorkOrder`, `WorkOrderRepository`) + specs | `quoting/core/domain/ports/**`, `quoting/core/application/use-cases/**`, `quoting/infrastructure/persistence/in-memory/**`, `work-orders/core/domain/ports/**`, `work-orders/core/application/use-cases/**`, `work-orders/infrastructure/persistence/in-memory/**` | `verificar.mjs --rapido` | ✅ | sí (2026-12-21) |
| 4 | Persistencia y ACL: repositorio Prisma de la OC y de los precios pactados, repositorio Prisma de OT con su historial, adaptadores `files` (documento de la OC) y `work-orders` (crear OT) | `quoting/infrastructure/persistence/prisma/**`, `quoting/infrastructure/acl/**`, `work-orders/infrastructure/persistence/prisma/**` | `verificar.mjs --rapido` | ✅ | 2026-12-22 |
| 5 | Escritura HTTP: DTO, controller de los tres endpoints (`purchase-order:manage`), códigos `QUOTATION_NOT_QUOTED` y `QUOTATION_EXPIRED` y `details` de `PurchaseOrderInvalid` en `QuotingDomainErrorFilter`, `WorkOrdersModule` mínimo y `QuotingModule` | `quoting/infrastructure/http/**`, `quoting/infrastructure/quoting.module*`, `work-orders/infrastructure/work-orders.module*`, `app.module.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-23 |
| 6 | Lectura ampliada de la cotización: puerto `ItemWorkOrders` (+ caso de uso y lectura en `work-orders`), lector del historial, `GetQuotationDetail` y `QuotationResponse` con `purchaseOrder`, campos por ítem e `history` | `quoting/core/**`, `quoting/infrastructure/**`, `work-orders/**` | `verificar.mjs --rapido` | ✅ | 2026-12-23 |
| 7 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ⏳ | |
| 8 | Verificación completa | — | `verificar.mjs` | ⏳ | |
| 9 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | relectura contra el código | ⏳ | |
| 10 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ⏳ | |
| 11 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-23/**` | — | ⏳ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-23 — Ajuste del plan aprobado: el paso 5 se separa en escritura HTTP (5) y lectura ampliada de la cotización (6); el plan pasa a 11 pasos.
- 2026-12-21 — Plan aprobado. Orden de errores: como se acordó en la duda 10. Escenario 21b (limpieza a las 24 h de un documento de OC confirmado y sin usar) queda fuera de la HU y se registra como deuda técnica.
- 2026-12-21 — `work-orders`: "implementá vos lo mínimo que necesites sin pensar mucho en lo de ella y luego lo conversamos para integrar las partes". Se crea mínimo desde `develop`; la rama `origin/feature/DTC-7-consult-work-orders-backend` (HU-19) no está mergeada y se integra después.
- 2026-12-22 — Permiso del ERP para registrar la OC: opción 2, permiso nuevo `purchase-order:manage` con migración de datos. La migración la crea y la aplica el desarrollador, desde `develop`; el paso 5 espera a que esté aplicada.
- 2026-12-21 — Alcance: la HU se hace para ítems de una sola pieza; conjuntos y componentes (escenarios 4, 6a, 6b, 6d y el "sin material" del 3) quedan pendientes hasta HU-14.2 backend y se adaptan después. "Hacelo lo mínimo para que funcione."
- 2026-12-21 — Duda 9: usar el `500` genérico del filtro de errores (sin código nuevo). Verificar en el plan qué hace el filtro con un error inesperado.
- 2026-12-21 — Duda 3: seguir el contrato literal (ERP sin desglose de costos, con `unitPrice` y `totalPrice`).
- 2026-12-21 — Duda 8: `notes` se recorta; vacío o solo espacios cuenta como ausente (`400` en `notes`).
- 2026-12-21 — Duda 6: `itemId` repetido → error en la segunda aparición (`items[n].itemId`).
- 2026-12-21 — Duda 10: orden 401 → 403 → 400 path → 404 → 400 cuerpo → 409 `NOT_QUOTED` → 409 `EXPIRED`; las validaciones de cuerpo que dependen de la cotización van tras cargarla y antes de los 409.
- 2026-12-21 — Duda 7: "Hacelos vos": redactar los mensajes faltantes en el estilo del contrato y listarlos en el plan.
- 2026-12-21 — Duda 5: zona horaria America/Argentina/Buenos_Aires.
- 2026-12-21 — Duda 4: ok, `quotedAt` guardado.
- 2026-12-21 — Dudas 1 y 2: explicadas al desarrollador, sin decisión pendiente (siguen el contrato).

## Pendientes

- **Deuda técnica (escenario 21b, D-109):** `PurgeUnconfirmedFiles` solo elimina subidas sin confirmar. Un documento de OC confirmado que ninguna OC usa (el ERP cancela antes de registrar) no se elimina a las 24 h como pide el contrato. Falta un caso de uso y una tarea programada en `files` para los `PURCHASE_ORDER` confirmados, con 24 h o más y sin OC. La FK `RESTRICT` de `purchase_order.document_file_id` protege a los que están en uso. Alternativa mínima: que el registro de la OC rechace documentos con más de 24 h.
- Integrar `work-orders` con la rama `origin/feature/DTC-7-consult-work-orders-backend` (HU-19): entidad, repositorio, mapper, módulo y ciclo `quoting` ↔ `work-orders`.

## Bitácora

- 2026-12-21 — Paso 3 hecho: puertos (`PurchaseOrderDocuments`, `PurchaseOrderRepository`, `WorkOrderCreator`, `WorkOrderRepository`), política del documento, casos de uso (`RequestPurchaseOrderDocument`, `ConfirmPurchaseOrderDocument`, `RegisterPurchaseOrder`, `CreateWorkOrder`), fakes y specs. Verificación rápida en verde (1646 unitarios). `Quotation.assertAwardable` extraído de `award`.
- 2026-12-21 — Paso 2 hecho: `WorkOrder` (create, initialChange, código OT-0001) y `WorkOrderStatus` (8 estados, estado inicial). Verificación rápida en verde (1601 unitarios).
- 2026-12-21 — Paso 1 escrito (errores, `PurchaseOrder`, `StatusChange.byUser`, `QuoteItem` con precio pactado, `Quotation.award` y specs). Verificación rápida en verde (tsc código y tests, 1589 unitarios, fronteras). El autor-tests terminó los dos archivos de integración y `purchase-order.factory.ts`.
- 2026-12-21 — Cotejo con Jira: ok (2026-12-21). DTC-10 coincide con la HU en título, historia, sprint 4 y los 23 escenarios. `escenarios.md` ya existía (lo escribió el analista-spec para el front, sin cambios en HU ni contrato desde entonces): se reutiliza. Quedan las dudas para el desarrollador.
