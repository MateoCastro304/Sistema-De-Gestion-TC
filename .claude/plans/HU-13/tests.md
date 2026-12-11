# Plan de tests — HU-13 Registrar solicitud de cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

Abreviaturas de archivos (rutas desde `backend/`):

- `QR.spec` = `src/subsystems/quoting/core/domain/entities/quote-request.entity.spec.ts`
- `QRD.spec` = `src/subsystems/quoting/core/domain/value-objects/quote-request-details.vo.spec.ts`
- `DP.spec` = `src/subsystems/quoting/core/domain/document-policy.spec.ts`
- `REG.spec` = `src/subsystems/quoting/core/application/use-cases/register-quote-request.use-case.spec.ts`
- `UPL.spec` = `src/subsystems/quoting/core/application/use-cases/request-document-upload.use-case.spec.ts`
- `INT-REG` = `test/modules/quoting/register-quotation-request.int.spec.ts`
- `INT-LST` = `test/modules/quoting/list-quotation-requests.int.spec.ts` (listado y detalle)
- `INT-UPL` = `test/modules/quoting/request-document-upload.int.spec.ts`
- `INT-CONF` = `test/modules/quoting/confirm-document-upload.int.spec.ts`
- `INT-REP` = `test/modules/quoting/replace-request-pdf.int.spec.ts`
- `INT-ASG` = `test/modules/quoting/quotation-assignees.int.spec.ts`
- `INT-PRG` = `test/modules/files/purge-unconfirmed-files.int.spec.ts`
- `PRG.spec` = `src/subsystems/files/core/application/use-cases/purge-unconfirmed-files.use-case.spec.ts`
- `CONF.spec` = `src/subsystems/files/core/application/use-cases/confirm-file-upload.use-case.spec.ts`
- `RFU.spec` = `src/subsystems/files/core/application/use-cases/register-file-upload.use-case.spec.ts`
- `SCH.spec` = `src/subsystems/files/infrastructure/scheduler/purge-unconfirmed-files.scheduler.spec.ts`

## Escenario → test

Cada escenario va **una sola vez**, en el nivel más bajo que lo puede demostrar (`rules/backend-tests.md`).

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | `INT-REG` › `POST /quotation-requests` › registra la solicitud en PENDING, con número, asignada y sin cotizaciones | ✅ |
| 2 | → | ya cubierto por escenario 1 (el mismo `it` verifica `manager`, `factory`, `assignee` y ids String) | — |
| 3 | → | ya cubierto por escenario 1 (`assignee.id` = `assigneeId`) | — |
| 4 | I | `INT-REG` › `POST /quotation-requests` › dos altas simultáneas reciben números distintos. Los dos pedidos se envían a la vez; el test no fuerza que se crucen en la base | ✅ |
| 5 | I | `INT-REG` › `POST /quotation-requests` › la primera alta recibe el número 1 y `COT-1` | ✅ |
| 6 | I | `INT-REG` › `POST /quotation-requests` › la alta siguiente recibe N+1 | ✅ |
| 7 | I | `INT-REG` › `POST /quotation-requests` › sin N.º de pedido guarda `null` (ausente, `null` y vacío) | ✅ |
| 8 | → | ya cubierto por escenario 1 (`documents: []`) | — |
| 9 | U | `QRD.spec` › `create` › acepta una fecha pasada | ✅ |
| 10 | U | `REG.spec` › toma como hoy la fecha del negocio, no la de UTC | ✅ |
| 11 | U | `QRD.spec` › `create` › rechaza una fecha futura | ✅ |
| 12 | I | `INT-REG` › `POST /quotation-requests` › 400 por cada dato obligatorio ausente (`it.each` `managerId`, `requestDate`, `description`, `assigneeId`) | ✅ |
| 13 | → | ya cubierto por escenario 12 (fila `requestDate` del `it.each`) | — |
| 14 | → | ya cubierto por escenario 12 (fila `description`) | — |
| 15 | → | ya cubierto por escenario 12 (fila `assigneeId`) | — |
| 16 | I | `INT-REG` › `POST /quotation-requests` › 400 con un `details` por campo faltante. El test envía `{}` (campos ausentes, no vacíos); la cadena vacía solo se prueba en `description` (escenario 12) | ✅ |
| 17 | I | `INT-REG` › `POST /quotation-requests` › `factoryId` ausente se señala en `managerId` | ✅ |
| 18 | I | `INT-REG` › `POST /quotation-requests` › encargado que no es de esa fábrica: 400 `managerId` | ✅ |
| 19 | I | `INT-REG` › `POST /quotation-requests` › 422 `REQUESTER_INACTIVE` con encargado dado de baja | ✅ |
| 20 | I | `INT-REG` › `POST /quotation-requests` › 422 `REQUESTER_INACTIVE` con fábrica dada de baja. Ese caso da de baja la fábrica y el encargado a la vez; la fábrica sola la cubre `quote-request.entity.spec.ts` › `create` › rechaza un solicitante dado de baja (`factoryActive: false`) | ✅ |
| 21 | U | `REG.spec` › rechaza a un EC dado de baja | ✅ |
| 22 | U | `REG.spec` › rechaza a un usuario activo sin rol EC | ✅ |
| 23 | I | `INT-REG` › `POST /quotation-requests` › 422 `ASSIGNEE_NOT_AVAILABLE` con un `assigneeId` inexistente | ✅ |
| 24 | U | `REG.spec` › rechaza cuando no hay ningún EC activo | ✅ |
| 25 | I | `INT-REG` › `POST /quotation-requests` › límites de `customerReference` (`it.each` 60 acepta, 61 rechaza) | ✅ |
| 26 | → | ya cubierto por escenario 25 (fila de 61 caracteres) | — |
| 27 | I | `INT-REG` › `POST /quotation-requests` › límites de `description` (`it.each` 1000 acepta, 1001 rechaza) | ✅ |
| 28 | → | ya cubierto por escenario 27 (fila de 1001 caracteres) | — |
| 29 | I | `INT-ASG` › `GET /quotation-assignees` › lista solo EC activos, ordenados, con `id`, `firstName`, `lastName`. Cubre a quiénes se lista y la forma, pero **no demuestra el orden «por nombre y apellido»**: los datos de este test y de `list-quote-assignees.use-case.spec.ts` quedan igual si se ordena solo por apellido | ⏳ |
| 30 | I | `INT-ASG` › `GET /quotation-assignees` › incluye al EC bloqueado temporalmente | ✅ |
| 31 | I | `INT-ASG` › `GET /quotation-assignees` › sin EC activos devuelve `items: []` | ✅ |
| 32 | I | `INT-UPL` › `POST …/documents` › 400 `fileName` por extensión fuera del `type`, sin registro de archivo | ✅ |
| 33 | U | `DP.spec` › extensiones › `MODEL_3D` rechaza `.jpg` | ✅ |
| 34 | U | `DP.spec` › tamaño › rechaza más de 52.428.800 bytes | ✅ |
| 35 | U | `DP.spec` › tamaño › acepta exactamente 52.428.800 bytes | ✅ |
| 36 | I | `INT-UPL` › `POST …/documents` › 400 `sizeBytes` con 0 o negativo | ✅ |
| 37 | I | `INT-UPL` › `POST …/documents` › 400 `fileName` vacío o de más de 255 caracteres | ✅ |
| 38 | I | `INT-UPL` › `POST …/documents` › 400 por cada campo faltante (`it.each`) | ✅ |
| 39 | U | `UPL.spec` › rechaza un segundo PDF de la solicitud en `type`; `RFU.spec` › no admite otro si hay uno confirmado, aunque sea viejo | ✅ |
| 40 | U | `DP.spec` › extensiones › compara sin distinguir mayúsculas y devuelve minúsculas | ✅ |
| 41 | I | `INT-UPL` › `POST …/documents` › 201 con `file` en PROCESSING y `upload` (PUT, 30 min) | ✅ |
| 42 | U | `DP.spec` › extensiones › acepta cada extensión del contrato en su `type` | ✅ |
| 43 | I | `INT-CONF` › `POST …/documents/{fileId}/confirm` › varios archivos quedan en `documents` del detalle | ✅ |
| 44 | I | `INT-UPL` › `POST …/documents` › el archivo sin confirmar no aparece en el detalle | ✅ |
| 45 | — | sin test: cancelar antes de confirmar no llama a la API (lo resuelve el cliente) | — |
| 46 | I | `INT-PRG` › limpieza › elimina el registro y el objeto de un sin confirmar de 24 h o más | ✅ |
| 47 | U | `UPL.spec` › admite una solicitud en PENDING e IN_QUOTATION | ✅ |
| 48 | U | `UPL.spec` › rechaza una solicitud CONCLUDED o DISMISSED. Integración diferida (Dec. 8) | ✅ |
| 49 | I | `INT-UPL` › `POST …/documents` › 404 con `requestId` inexistente | ✅ |
| 50 | I | `INT-UPL` › rutas de documentos › 400 `INVALID_PATH_PARAMETER` (`requestId` no entero, `fileId` no UUID) | ✅ |
| 51 | I | `INT-CONF` › `POST …/documents/{fileId}/confirm` › 200 y el archivo pasa a `documents`. La confirmación está implementada y probada; el encolado de derivados **no está implementado ni probado** (ADR P-09, DOC-38). El test citado pasa; la fila sigue pendiente por el encolado | ⏳ |
| 52 | I | `INT-CONF` › `POST …/documents/{fileId}/confirm` › confirmar dos veces devuelve 200 sin duplicar. La segunda confirmación está implementada y probada; que no se encole otra tarea **no está implementado ni probado**, porque no existe el encolado (ADR P-09, DOC-38). El test citado pasa; la fila sigue pendiente por el encolado | ⏳ |
| 53 | I | `INT-CONF` › `POST …/documents/{fileId}/confirm` › 409 `FILE_NOT_UPLOADED` | ✅ |
| 54 | I | `INT-CONF` › `POST …/documents/{fileId}/confirm` › 422 `FILE_SIZE_MISMATCH` y el archivo se descarta | ✅ |
| 55 | I | `INT-CONF` › `POST …/documents/{fileId}/confirm` › 404 `FILE_NOT_FOUND` con archivo de otra solicitud | ✅ |
| 56 | I | `INT-CONF` › `POST …/documents/{fileId}/confirm` › 404 `QUOTATION_REQUEST_NOT_FOUND` | ✅ |
| 57 | → | ya cubierto por escenario 50 (misma regla de ruta) | — |
| 58 | I | `INT-LST` › `GET /quotation-requests` › orden descendente y `documentCounts` | ✅ |
| 59 | I | `INT-LST` › `GET /quotation-requests` › `search` por código, encargado, fábrica, pedido y descripción | ✅ |
| 59 | U | `find-matching-managers.use-case.spec.ts` (nombre, apellido, fábrica, acentos y dados de baja) y `list-quote-requests.use-case.spec.ts` (suma las coincidencias) | ✅ |
| 60 | → | ya cubierto por escenario 59 (fila sin coincidencias) | — |
| 61 | I | `INT-LST` › `GET /quotation-requests` › 400 por `page`, `limit` o `search` inválidos | ✅ |
| 62 | I | `INT-LST` › `GET /quotation-requests/{id}` › devuelve el recurso completo | ✅ |
| 63 | I | `INT-LST` › `GET /quotation-requests/{id}` › 404 inexistente y 400 `INVALID_PATH_PARAMETER` (`it.each`) | ✅ |
| 64 | → | ya cubierto por escenario 63 (fila de id no entero) | — |
| 65 | — | sin test: lo resuelven los endpoints de fábricas y encargados de otras HU | — |
| 66 | — | sin test: mensajes y conservación de datos son del cliente | — |
| 67 | → | ya cubierto por escenario 1 (`quotations: []`) | — |
| 68 | I | `INT-REG` › `POST /quotation-requests` › 403 para EC, AT, JT, ER y AS (`it.each`) | ✅ |
| 69 | I | `INT-UPL` › permisos › 403 en `POST …/documents` y `…/confirm` para roles distintos de ERP | ✅ |
| 70 | I | `INT-LST` › permisos de lectura › 403 en `GET /quotation-requests` y `GET …/{id}` para AT, JT, ER y AS | ✅ |
| 71 | I | `INT-ASG` › `GET /quotation-assignees` › 403 para AT, JT, ER y AS | ✅ |
| 72 | I | `INT-ASG` › `GET /quotation-assignees` › EC accede; incluye `GET /quotation-requests` y `GET …/{id}` con sesión EC | ✅ |
| 73 | → | ya cubierto por los `it` felices de los escenarios 1, 29, 41, 51, 58 y 62 (todos con sesión ERP) | — |
| 74 | I | `INT-LST` › autenticación › 401 sin token en los 6 endpoints (`it.each`) | ✅ |
| 75 | I | `INT-REG` › orden de validación › falta un campo y el EC no está disponible: 400, no 422 | ✅ |
| 76 | U | `REG.spec` › con encargado dado de baja y EC no disponible gana RequesterInactive | ✅ |
| 77 | I | `INT-REG` › `POST /quotation-requests` › 404 `FACTORY_NOT_FOUND` con `factoryId` numérico inexistente | ✅ |
| 78 | U | `UPL.spec` › rechaza un segundo PDF de la solicitud en `type`; `RFU.spec` › no admite otro mientras la URL del pendiente esté vigente | ✅ |
| 79 | U | `REG.spec` › con encargado inexistente en la fábrica y EC no disponible gana ManagerNotInFactory | ✅ |
| 80 | I | `INT-LST` › `GET /quotation-requests` › `documentCounts` cuenta solo confirmados | ✅ |
| 81 | U | `DP.spec` › extensiones › `REQUEST_PDF` rechaza `.dwg` | ✅ |
| 82 | U | `DP.spec` › extensiones › `PATTERN_PHOTO` rechaza `.pdf` | ✅ |
| 83 | I | `INT-REG` › orden de evaluación › 401 antes que 400 | ✅ |
| 84 | I | `INT-REG` › orden de evaluación › 403 antes que 400 en el alta y en `…/documents` | ✅ |
| 85 | I | `INT-UPL` › orden de evaluación › 400 antes que 404 en `POST …/documents` | ✅ |
| 86 | I | `INT-UPL` › reintento › la solicitud sigue PENDING y sin el archivo tras un 400 de documento | ✅ |
| 87 | I | `INT-UPL` › reintento › un nuevo `POST …/documents` válido se admite tras el rechazo | ✅ |
| 88 | I | `INT-CONF` › reintento › 409 `FILE_NOT_UPLOADED`, la solicitud sigue PENDING y se reintenta | ✅ |
| 89 | I | `INT-CONF` › reintento › 422 `FILE_SIZE_MISMATCH`, la solicitud sigue PENDING y se reintenta | ✅ |
| 90 | I | `INT-REG` › `POST /quotation-requests` › `managerId` no numérico: 400 `managerId` | ✅ |
| 91 | → | ya cubierto por escenario 90 (fila `factoryId` no numérico del `it.each`) | — |
| 92 | U | `UPL.spec` › informa el archivo inválido antes que la solicitud cerrada o inexistente. Integración diferida (Dec. 8) | ✅ |
| 93 | U | `PRG.spec` › elimina el registro aunque el contenido nunca haya llegado | ✅ |
| 94 | U | `PRG.spec` › elimina a las 24 horas exactas y no un segundo antes | ✅ |
| 95 | U | `PRG.spec` › no toca un registro de menos de 24 h: se conservan el registro y lo subido, y después se puede confirmar. **No hay un `it` dedicado**: la conservación la cubren, dentro de otros casos, `PRG.spec` (un segundo antes de las 24 h) e `INT-PRG` (un archivo de 23 h); **ningún test confirma ese mismo registro después de la limpieza** | ⏳ |
| 96 | → | ya cubierto por escenario 97 (incluye un confirmado de más de 24 h en PROCESSING) | — |
| 97 | I | `INT-PRG` › limpieza › con archivos mezclados elimina solo el vencido sin confirmar y la solicitud no cambia | ✅ |
| 98 | U | `SCH.spec` › corre la limpieza e informa lo que hizo; `files.module.spec.ts` › deja programada cada hora la limpieza de subidas sin confirmar (además, 👀 revisión manual, pendiente) | ✅ |
| 99 | I | `INT-PRG` › limpieza › confirmar un registro eliminado responde 404 `FILE_NOT_FOUND` | ✅ |
| 100 | I | `INT-CONF` › reintento › tras 409 `FILE_NOT_UPLOADED` se sube y se confirma el mismo registro | ✅ |
| 101 | → | ya cubierto por escenario 99 (el mismo `it` pide una subida nueva y recibe 201) | — |
| 102 | I | `INT-PRG` › limpieza › eliminado el `REQUEST_PDF` pendiente, se admite otro | ✅ |
| 103 | U | `CONF.spec` › descarta registro y objeto si el tamaño no coincide, y libera el grupo | ✅ |
| 104 | U | `PRG.spec` › no toca un archivo confirmado, por antiguo que sea, y su grupo sigue ocupado; `UPL.spec` › rechaza un segundo PDF de la solicitud en `type` | ✅ |
| 105 | I | `INT-REP` › reemplazo del PDF › con la URL vencida y sin objeto en S3, el pedido nuevo responde 201 con otro `file.id` | ✅ |
| 106 | I | `INT-REP` › reemplazo del PDF › con la URL vencida y el objeto bien subido, no se descarta y su confirmación responde 200 | ✅ |
| 107 | I | `INT-REP` › reemplazo del PDF › con la URL vigente se mantiene el límite (400 `type`) | ✅ |
| 108 | I | `INT-REP` › reemplazo del PDF › con la URL vencida y un objeto de tamaño incorrecto, se descarta, responde 201 y el id anterior da 404 `FILE_NOT_FOUND` | ✅ |
| 109 | U | `RFU.spec` › con un pendiente de URL vencida › si falla statObject, falla sin cambiar los registros | ✅ |
| 110 | U | `RFU.spec` › con un pendiente de URL vencida › si falla deleteUpload, falla sin cambiar los registros | ✅ |
| 111 | U | `PRG.spec` › si falla el borrado, conserva el registro como estaba y lo reintenta | ✅ |
| 112 | U | `CONF.spec` › si falla deleteUpload, falla sin cambiar nada | ✅ |
| 113 | U | `RFU.spec` › no admite otro mientras la URL del pendiente esté vigente, incluso a los 30 minutos exactos | ✅ |
| 114 | U | `CONF.spec` › si falla statObject, falla sin cambiar nada | ✅ |
| 115 | U | `CONF.spec` › confirma después de 24 horas si el archivo sigue disponible | ✅ |
| 116 | U | `UPL.spec` › en una solicitud cerrada con el PDF ocupado gana el 409. Integración diferida (Dec. 8) | ✅ |
| 117 | I | `INT-REP` › reemplazo del PDF › dos pedidos simultáneos de `REQUEST_PDF`: un 201 y un 400 en `type`. Los dos pedidos se envían a la vez; el test no fuerza que se crucen en la base | ✅ |
| 118 | I | `INT-CONF` › confirmaciones simultáneas › las dos responden 200, queda una sola confirmación y solo la copia que referencia el registro | ✅ |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

Los ✅ corresponden a la corrida completa de `verificar.mjs` del 2026-12-09. La columna describe el caso: el nombre
literal del `it` puede diferir.

- **⏳ 29, 51, 52 y 95:** los tests existentes cubren solo una parte del escenario (ver cada fila).
- **59** tiene dos filas porque se prueba en dos niveles.
- **109, 110, 112 y 114:** los unitarios comprueban que la falla se propaga y que los registros no cambian. El `500
  INTERNAL_SERVER_ERROR` lo comprueba solo el spec del filtro global (`all-exceptions.filter.spec.ts`), no una
  prueba HTTP de estos casos.

Nota sobre 92: el orden 400 → 404 → 409 se decide en el caso de uso; el 400 de datos y archivos (formato,
tamaño, extensión) lo toma `DP`/DTO antes de leer la solicitud, salvo el segundo `REQUEST_PDF` (necesita leerla).

## Overrides para el autor-tests

- **`FileStoragePort`** (subsistema `files`): `backend/src/subsystems/files/core/domain/ports/file-storage.port.ts`.
  Firma (clase abstracta):
  - `bucketName(): string`
  - `createUploadUrl(key: string, contentType: string, expiresInSeconds: number): Promise<{ url: string; headers: Record<string, string>; expiresAt: Date }>`
  - `statObject(key: string): Promise<{ sizeBytes: number } | null>` (`null` si el original no está subido)
  - `keepObject(uploadKey: string, keptKey: string): Promise<{ bucket: string; sizeBytes: number }>` (al confirmar
    copia lo subido a una clave propia del contenedor definitivo; `bucketName()` es el de subidas)
  - `deleteUpload(key: string): Promise<void>` (solo lo subido; borrar un objeto que no existe no es error)
  - `deleteKept(key: string): Promise<void>` (la copia de un intento de confirmación que no se guardó)
  El fake debe permitir, por archivo, simular "subido con tamaño X" y "no subido" (escenarios 53, 54, 88, 89,
  100) y registrar qué claves se borraron con `deleteUpload` (46, 97).
  La clave de subida de un archivo es `file.s3Key` mientras no está confirmado; al confirmar, `s3Key` pasa a ser
  la de la copia definitiva (`files/{id}/{intento}/original`): no se asume su valor, se lee de la base.
- **Confirmaciones y reemplazos simultáneos.** El cruce se prueba como unitario en
  `confirm-file-upload.concurrency.spec.ts`. La atomicidad contra PostgreSQL la cubre el escenario 118.
- Cómo se reemplaza: `startTestApp([{ provide: FileStoragePort, useValue: fake }])`.
- **El fake** va en `test/shared/fakes/file-storage.fake.ts`. `bucketName()` devuelve el contenedor de subidas y
  `keepObject` devuelve otro (el definitivo). Guarda qué copias definitivas existen, por clave: `keepObject` la
  crea (falla si no hay nada subido) y `deleteKept` la quita.
- **118: que las dos compitan en PostgreSQL.** El test bloquea la fila del archivo con `SELECT … FOR UPDATE`
  dentro de `getPrisma().$transaction(…, { timeout: 20000 })`, lanza ahí las dos confirmaciones sin esperarlas
  (`Promise.all`, que las inicia) y, consultando por fuera de la transacción, espera (con un máximo) a que
  `pg_stat_activity` muestre 2 sesiones de `current_database()` ejecutando un `UPDATE` sobre `file` y esperando
  un bloqueo (`waitForLockedSessions` filtra por `wait_event_type = 'Lock'` y por el texto de la consulta, para que
  otra espera no cuente). Recién entonces cierra la transacción y espera las respuestas. Verifica: los dos `200` iguales; la fila con
  `uploadConfirmedAt`, el contenedor definitivo en `s3Bucket` y en `s3Key` una clave
  `files/{id}/{intento}/original`; en el fake, dos copias creadas con claves distintas y como única copia
  existente la de `s3Key`; y el archivo una sola vez en `documents`.
- **Limpieza (46, 97, 99, 102).** No tiene endpoint: se invoca el caso de uso,
  `app.get(PurgeUnconfirmedFiles).execute()`, de
  `backend/src/subsystems/files/core/application/use-cases/purge-unconfirmed-files.use-case.ts`
  (devuelve `{ purged: number; failed: number }`). La antigüedad se prepara escribiendo `file.createdAt` en el
  pasado con Prisma; no se reemplaza el reloj.
- **URL vencida (105, 106).** La URL vence 30 minutos después de creado el registro: se prepara escribiendo
  `file.createdAt` en el pasado con Prisma.
- Ningún otro puerto externo: customers e identity se usan reales, con datos creados por factories.

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | 34 escenarios (más los `it` propios de entidades y repositorios en memoria) | 169 declaraciones `it`: `quoting` 80, `files` 67, `customers` 9, `identity` 6, `shared` 7 |
| Integración | 65 escenarios | 62 declaraciones `it` en 7 archivos: `quoting` 58, `files` 4 |

Un `it.each` cuenta como una declaración.

## Revisión manual

- **98 (la tarea corre sola).** Con el backend arriba, ver en el log que la tarea se ejecuta en su horario. **No realizada.**
- **Subida y borrado reales en S3.** Los tests usan un fake de `FileStoragePort`: el adaptador S3 se prueba a
  mano contra un bucket (o MinIO) con subida, confirmación y borrado. **No realizada** con el código actual.
