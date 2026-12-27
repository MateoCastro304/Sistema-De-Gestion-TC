# Plan de tests — DTC-292 Eliminar a las 24 h el documento de OC confirmado y sin usar

Escrito por: principal. Es una task técnica sin HU: **no hay `escenarios.md`**; los escenarios son los de acá.

## Escenarios de integración (nivel I)

Archivo: `backend/test/modules/quoting/purge-unused-purchase-order-documents.int.spec.ts`.

| # | Escenario | Esperado |
| --- | --- | --- |
| 1 | Un documento de OC confirmado hace 25 h que ninguna OC usa | Resultado `{ purged: 1, failed: 0 }`. No queda la fila en `file`, ni la copia definitiva, ni lo subido (`deletedUploads` tiene su clave de subida) |
| 2 | A la vez: uno confirmado hace 25 h usado por una OC registrada, uno sin usar confirmado hace 23 h y uno sin usar de 25 h | `{ purged: 1, failed: 0 }`. Se va solo el viejo sin usar. La fila del usado no cambia y `GET /quotations/{quotationId}` sigue devolviendo `purchaseOrder.document` |
| 3 | Dos viejos sin usar y falla el borrado de la copia de uno | `{ purged: 1, failed: 1 }`; el otro se elimina. En la corrida siguiente, sin la falla, `{ purged: 1, failed: 0 }` y no queda ninguna fila |
| 4 | Un viejo sin usar que alguien descargó (`GET /files/{fileId}/download`) | `{ purged: 0, failed: 0 }`: se conservan el archivo, su copia y el registro de la descarga |
| 5 | Se registra una OC con un documento que la limpieza ya reservó (falló su borrado) | `POST /quotations/{quotationId}/purchase-order` → `400 VALIDATION_ERROR` con `details` `[{ "field": "documentId", "message": "El documento no se subió o no es de esta cotización: adjuntalo de nuevo" }]`; la base no cambia |
| 6 | La limpieza corre mientras el registro de la OC tiene el documento bloqueado y sin confirmar su transacción | La limpieza no termina mientras la transacción sigue abierta. Al confirmarse, da `{ purged: 0, failed: 0 }` y el documento queda, visible y con su copia |

Los niveles unitarios (plazo exacto de 24 h, claves a borrar, *scheduler*) ya están en specs de `backend/src/`.

## Cómo se maneja desde el test

- **La limpieza** no tiene endpoint: es `app.get(PurgeUnusedPurchaseOrderDocuments).execute()`, que devuelve
  `Promise<{ purged: number; failed: number }>`.
  Ruta: `src/subsystems/quoting/core/application/use-cases/quote/purge-unused-purchase-order-documents.use-case.ts`.
- **El documento** conviene crearlo por la API, para que la copia definitiva exista en `FakeFileStorage`:
  `POST /quotations/{quotationId}/purchase-order-documents` → `storage.upload(s3Key, tamaño)` →
  `POST …/{fileId}/confirm`.
- **Antigüedad:** cuenta desde `file.upload_confirmed_at`. Hace falta un helper en `test/shared/factories/` que la
  lleve al pasado (`ageFile` solo mueve `created_at`).
- **Falla del almacenamiento:** el puerto borra la copia definitiva y los derivados con `deleteKept(key)`
  (`jest.spyOn` sobre el fake). Las claves de un documento incluyen su `fileId`.
- **Bloqueo (escenario 6):** el registro de la OC bloquea el documento con `HoldFile`, dentro de su transacción:
  `app.get(HoldFile).execute({ owner: { entityType: 'QUOTE', entityId: quotationId }, fileId, documentType: 'PURCHASE_ORDER' })`
  devuelve `Promise<boolean>`. Ruta: `src/subsystems/files/core/application/use-cases/hold-file.use-case.ts`.
  La transacción es `app.get(TransactionManagerPort).runInTransaction(async () => …)`
  (`src/shared/transaction/transaction-manager.port.ts`); dentro de ella, el cliente de Prisma de la transacción es
  `app.get(PrismaClientProvider).current()` (`src/shared/infrastructure/prisma/prisma-client.provider.ts`): con él se
  guarda la fila de `purchase_order` que usa el documento, antes de cerrar la transacción. La limpieza se arranca
  **fuera** del callback de la transacción (si no, correría con su misma conexión). La transacción interactiva de
  Prisma vence a los 5 s: mantenerla abierta menos de 1 s.
