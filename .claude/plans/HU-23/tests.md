# Plan de tests — HU-23 Registrar Orden de Compra (backend)

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

Abreviaturas de archivos (rutas completas al escribirlos):
- `Q.spec` = `backend/src/subsystems/quoting/core/domain/entities/quotation.entity.spec.ts`
- `PO.spec` = `backend/src/subsystems/quoting/core/domain/value-objects/purchase-order.vo.spec.ts`
- `RPO.spec` = `backend/src/subsystems/quoting/core/application/use-cases/register-purchase-order.use-case.spec.ts`
- `DOC.spec` = `request-purchase-order-document.use-case.spec.ts` y `confirm-purchase-order-document.use-case.spec.ts` (misma carpeta)
- `DTO.spec` = `backend/src/subsystems/quoting/infrastructure/http/dto/register-purchase-order.request.dto.spec.ts`
- `POL.spec` = `backend/src/subsystems/quoting/core/domain/purchase-order-document-policy.spec.ts`
- `WO.spec` = `backend/src/subsystems/work-orders/core/domain/entities/work-order.entity.spec.ts`
- `CWO.spec` = `backend/src/subsystems/work-orders/core/application/use-cases/create-work-order.use-case.spec.ts`
- `I-PO` = `backend/test/modules/quoting/purchase-order.int.spec.ts` (endpoint P)
- `I-DOC` = `backend/test/modules/quoting/purchase-order-documents.int.spec.ts` (endpoints A y C)

## Escenario → test

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | U | `Q.spec` › `award` › adjudica todos los ítems, fija precios y pasa a `AWARDED` | ✅ |
| 1 | I | `I-PO` › `POST …/purchase-order` › adjudicación total (201, totales, OT, historial) | ✅ |
| 2a-2d | U | `Q.spec` › `award` › rechaza si no está `QUOTED` (`DRAFT`, `EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED`) | ✅ |
| 2a-2d | I | `I-PO` › un estado representativo (`PARTIALLY_AWARDED`) → `409 QUOTATION_NOT_QUOTED` y no escribe; los cuatro estados, en `Q.spec` | ✅ |
| 3 | U | `WO.spec` › `create` › estado inicial según material; `CWO.spec` › historial inicial | ✅ |
| 3 | I | `I-PO` › el ítem con material nace `PENDING_MATERIAL_PURCHASE` | ✅ |
| 3 | I | `I-PO` › el ítem **sin** material nace `PENDING_CONSTRUCTION` | ⏸ HU-14.2: el backend aún no maneja ítems sin material (`hasMaterial()` es siempre `true`) |
| 4 | U | `Q.spec` › `award` › un componente con material en cualquier nivel cuenta como material del conjunto | ⏸ HU-14.2: el backend no tiene componentes |
| 5 | U | `Q.spec` › `award` › adjudicación parcial → `PARTIALLY_AWARDED`, ítem excluido sin precio ni OT | ✅ |
| 5 | I | `I-PO` › adjudicación parcial (2 OT, ítem 2 sin `workOrder`) | ✅ |
| 5b | I | `I-PO` › tras la parcial, volver a registrar → `409 QUOTATION_NOT_QUOTED` | ✅ |
| 6a | I | `I-PO` › conjunto con componentes: una OT, componentes sin `workOrder` | ⏸ HU-14.2 |
| 6b | U/I | `itemId` de un componente → `items[n].itemId` | ⏸ HU-14.2 |
| 6c | U | `Q.spec` › `award` › `itemId` ajeno o inexistente → `items[n].itemId` | ✅ |
| 6c | I | `I-PO` › `400 VALIDATION_ERROR` con ese `details` | ✅ |
| 6d | U | `Q.spec` › `award` › `itemId` repetido → error en la segunda aparición | ✅ |
| 7a | U | `RPO.spec` › sin ítems → `items`, "Tiene que adjudicarse al menos un ítem" | ✅ |
| 7a | I | `I-PO` › `items` vacío → 400 | ✅ |
| 7b | U | `DTO.spec` › `items` ausente → 400 con "Tiene que adjudicarse al menos un ítem" | ✅ |
| 8 | U | `Q.spec` › `award` › precio igual al cotizado no exige `notes` | ✅ |
| 9 | U | `Q.spec` › `award` › ajuste de precio recalcula total de ítem y de la OC | ✅ |
| 9 | I | `I-PO` › ajuste: `agreedTotalPrice` 48000, `totalAmount` 135300, historial solo con el cambio de estado | ✅ |
| 10a | U | `PO.spec` › ajuste sin `notes` → `notes` obligatorias | ✅ |
| 10a | I | `I-PO` › 400 en `notes` y no registra | ✅ |
| 10b | U | `PO.spec` › `notes` solo con espacios cuenta como ausente (decisión duda 8) | ✅ |
| 11a-11c | U | `Q.spec` › `award` › precio `0`, negativo o con 3 decimales → `items[n].agreedUnitPrice` | ✅ |
| 11a-11c | I | `I-PO` › 400 con el `details` del contrato | ✅ |
| 11d | U | `DTO.spec` › precio ausente o no numérico → `items[n].agreedUnitPrice` | ✅ |
| 12 | I | `I-PO` › cotización adjudicada: segundo registro `409` y los precios no cambian | ✅ |
| 13 | U | `PO.spec` › `INFORMAL` sin número arma la referencia `OCI-COT-123-1` | ✅ |
| 13 | I | `I-PO` › informal: `number` null, `reference`, `document` null | ✅ |
| 13b | I | `I-PO` › informal con `documentId` queda vinculado | ✅ |
| 13c | U | `PO.spec` › `INFORMAL` con número → `number` | ✅ |
| 13c | I | `I-PO` › 400 en `number` | ✅ |
| 14a-14d | U | `PO.spec` › `FORMAL` sin número, fecha o documento → un error por dato faltante | ✅ |
| 14a-14d | I | `I-PO` › 400 con `details` de los tres campos | ✅ |
| 14e-14f | U | `DTO.spec` › `number` > 60, `notes` > 1000, `type` ausente o inválido → 400 | ✅ |
| 14f | I | `I-PO` › un cuerpo con `type` inválido → 400 con su `details` (caso representativo de la forma del cuerpo) | ✅ |
| 15a-15d | U | `PO.spec` › fecha entre `quotedAt` y hoy, ambos inclusive | ✅ |
| 15a-15d | → | los bordes de la fecha (anterior, posterior, igual a la emisión y a hoy) y las fechas que no existen: `PO.spec` › fecha | ✅ |
| 15 | I | `I-PO` › una fecha fuera de rango → 400 con el `details` del contrato (caso representativo) | ✅ |
| 16a-16b | U | `DOC.spec` › extensión no admitida y tamaño > 50 MB → `fileName` / `sizeBytes` | ✅ |
| 16a-16b | I | `I-DOC` › 400 con el texto del contrato | ✅ |
| 16c | → | 52428800 bytes exactos se admiten: `POL.spec` | ✅ |
| 16d | U | `POL.spec` › `sizeBytes` 0, `fileName` vacío o largo | ✅ |
| 16d | I | `I-DOC` › `mimeType` ausente → 400 (caso representativo del cuerpo del pedido de subida) | ✅ |
| 17 | U | `Q.spec` › `award` › `expiresAt` anterior a hoy → `QuotationExpired` | ✅ |
| 17 | I | `I-PO` › vencida por fecha → `409 QUOTATION_EXPIRED` y sigue `QUOTED` | ✅ |
| 17b | → | `expiresAt` igual a hoy se admite: `Q.spec` › `award` | ✅ |
| 17c | I | `I-DOC` › A sobre cotización no `QUOTED` o vencida → `409` | ✅ |
| 18 | U | `RPO.spec` › cierra la solicitud si no queda otra cotización vigente | ✅ |
| 18 | I | `I-PO` › solicitud `CONCLUDED` | ✅ |
| 19, 19b | I | `I-PO` › otra cotización `QUOTED` vigente o `DRAFT`: solicitud sigue `IN_QUOTATION` | ✅ |
| 20 | — | sin test: es solo del cliente (contrato L6983-6988) | — |
| 21 | — | sin test: no hay llamada a la API; el cliente no llama a P | — |
| 21b | 👀 | revisión manual: ver "Revisión manual" | 👀 |
| 22 | U | `RPO.spec` › si falla la creación de la OT el error sale y la solicitud no se cierra (el fake de transacción no deshace: el rollback solo se prueba en integración) | ✅ |
| 22 | I | `I-PO` › si falla el cierre de la solicitud (último paso de la transacción) responde `500` y no queda nada: cotización `QUOTED`, sin precios pactados, sin OC ni OT | ✅ |
| 22b | I | `I-PO` › dos pedidos simultáneos: uno `201` y el otro `409 QUOTATION_NOT_QUOTED` | ✅ |
| 23a-23b | I | `I-PO` › roles `EC`, `JT`, `AT`, `ER`, `AS` → `403 FORBIDDEN` | ✅ |
| 23c | I | `I-DOC` › rol sin `ERP` en A y C → `403` | ✅ |
| 24 | I | `I-PO`, `I-DOC` › sin token → `401 UNAUTHENTICATED` | ✅ |
| 25 | I | `I-PO`, `I-DOC` › `quotationId` inexistente → `404 QUOTATION_NOT_FOUND` | ✅ |
| 26 | I | `I-PO`, `I-DOC` › `quotationId` o `fileId` no entero → `400 INVALID_PATH_PARAMETER` | ✅ |
| 27, 27b | I | `I-DOC` › A: archivo asociado a la cotización, `PURCHASE_ORDER`, URL firmada; dos pedidos crean dos archivos | ❌ el caso XLSX depende de `files` (ver Pendientes) |
| 28, 28b | I | `I-DOC` › C confirma; repetirlo devuelve el mismo estado | ❌ el caso XLSX depende de `files` (ver Pendientes) |
| 28c | I | `I-DOC` › `fileId` de otra cotización → `404 FILE_NOT_FOUND` | ❌ depende de `files` (ver Pendientes) |
| 28d | I | `I-DOC` › sin subir → `409 FILE_NOT_UPLOADED` | ✅ |
| 28e | I | `I-DOC` › tamaño distinto → `422 FILE_SIZE_MISMATCH` | ✅ |
| 29 | I | `I-PO` › `documentId` inexistente, sin confirmar o de otra cotización → 400 en `documentId` | ✅ |
| 30 | I | `I-PO` › documento vinculado, `registeredBy` y `registeredAt` | ✅ |
| 31 | U | `Q.spec` o `RPO.spec` › entrega = fecha de la OC + plazo en días hábiles (14/12 + 10 = 28/12; + 5 = 21/12) | ✅ |
| 31 | I | `I-PO` › `agreedDeliveryDate` 2026-12-28 y 2026-12-21 | ✅ |
| 32 | I | `I-PO` › los precios pactados no cambian aunque se modifique el costo | ✅ |
| 33 | I | `I-PO` › la respuesta es la cotización para ERP, sin desglose de costos | ✅ |
| orden | U | `Q.spec` y `DOC.spec` › el 400 de contenido que depende de la cotización va antes que los `409` (duda 10, confirmada por el desarrollador) | ✅ |
| 21b | — | deuda técnica: ver "Revisión manual" | — |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ✅ pasa · ❌ falla · 👀 revisión manual · ⏸ aplazado (la causa se cita en la fila).

## Overrides para el autor-tests

- `FileStoragePort` (S3): `backend/test/shared/fakes/file-storage.fake.ts` (ya existe; lo usan los tests de
  documentos de solicitudes).
- Reloj: `backend/test/shared/fakes/mutable-clock.fake.ts` (fecha del día fija: 2026-12-14).
- Falla al registrar: `FailingQuoteRequestRepository` de `backend/test/shared/fakes/failing-quoting-repositories.fake.ts`
  (ya existía): falla en el cierre de la solicitud, el último paso de la transacción, así que todo lo anterior se
  tiene que deshacer.

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~45 | ≈105 `it` en los 14 specs de la HU (los `it.each` suman más casos); 1723 unitarios en todo el backend, todos en verde |
| Integración | ~60 | 32 `it` en 2 archivos (`purchase-order.int.spec.ts` 18, `purchase-order-documents.int.spec.ts` 14), 67 casos con los `it.each`: 64 pasan y 3 dependen de `files`. Corrida completa del backend: 819 de 822 |

La relación sale cerca de 60/40 por caso de uso y no 70/30: la orden de compra es un endpoint nuevo y cada regla de
contrato (permisos, 401, 404, formas de error, concurrencia, rollback) pide su caso HTTP. Es una referencia, no un umbral.

## Pendientes de otras HU o subsistemas

- **HU-14.2** (conjuntos y componentes): escenarios 4, 6a, 6b y la parte "ítem sin material" del 3.
- **`files`** (3 tests de integración que quedan en rojo, decisión del desarrollador): un XLSX tiene que salir con
  `category` `OTHER` y, al confirmarse, `status` `NO_PREVIEW` (§3.16); confirmar un archivo que no es un documento de
  orden de compra no tiene que confirmarlo.

## Revisión manual

- 21b: limpieza a las 24 h de un documento de OC confirmado y no usado. Hoy `PurgeUnconfirmedFiles` solo elimina
  subidas **sin confirmar**; ver "Lo que no se va a hacer" del plan.
