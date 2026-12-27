# Plan de tests — DTC-245 Archivos y previsualizaciones (backend)

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

Rutas de unitarios bajo `backend/src/subsystems/`; las de integración bajo `backend/test/modules/`. Los
escenarios con casos (`it.each`) van en un solo test parametrizado. Una fila `→ HU-nn` es un escenario que
depende de algo que todavía no existe en el backend (ver "Fuera de este plan").

## Escenario → test

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | `files/process-previews.int.spec.ts` › flujo completo › alta, subida, confirmación y procesamiento dejan el archivo `READY` con miniatura | ✅ |
| 2 | → | `quoting/request-document-upload.int.spec.ts` › validación de los datos del archivo › rechaza una extensión que no es del grupo | — |
| 3 | → | `quoting/request-document-upload.int.spec.ts` › validación de los datos del archivo › tamaño máximo | — |
| 4 | → | `quoting/confirm-document-upload.int.spec.ts` › rechazos › tamaño distinto del declarado (descarte: 83) | — |
| 5 | → | `quoting/confirm-document-upload.int.spec.ts` › rechazos › 409 si el original no está subido | — |
| 6 | — | solo front: no hay petición | — |
| 7 | → | `files/purge-unconfirmed-files.int.spec.ts` › elimina solo lo vencido sin confirmar | — |
| 8 | → | `quoting/request-document-upload.int.spec.ts` › reintento tras un archivo rechazado | — |
| 9 | U | `files/core/domain/entities/stored-file.entity.spec.ts` › linkToPart › rechaza el archivo de una pieza ajena al árbol; la I está en 108 | ✅ |
| 10 | U | `files/core/domain/entities/stored-file.entity.spec.ts` › linkToPart › acepta otro ítem de la misma pieza sin cambiar `partId` | ✅ |
| 11 | I | `files/get-file-preview.int.spec.ts` › GET /files/{fileId}/preview › devuelve la forma exacta (PDF) | ✅ |
| 12 | U | `files/core/domain/entities/stored-file.entity.spec.ts` › claves de los derivados (`it.each`: pdf, dwg, dxf → PDF) | ✅ |
| 13 | U | idem › claves de los derivados (`it.each`: step, stp, iges, igs → GLB) | ✅ |
| 14 | U | idem › claves de los derivados (`it.each`: stl, obj → GLB) | ✅ |
| 15 | U | idem › claves de los derivados (`it.each`: jpg, jpeg, png → IMAGE) | ✅ |
| 16 | U | `files/core/application/use-cases/process-pending-previews.use-case.spec.ts` › conversión fallida › `NO_PREVIEW`, error guardado y en el log | ✅ |
| 17 | U | `files/core/application/use-cases/get-file-preview.use-case.spec.ts` › `NO_PREVIEW` › `PreviewNotAvailable` | ✅ |
| 18 | U | `files/core/application/use-cases/download-file.use-case.spec.ts` › entrega el original en `NO_PREVIEW` | ✅ |
| 19 | I | `files/get-file-preview.int.spec.ts` › GET …/preview › 409 `PREVIEW_NOT_READY` mientras procesa | ✅ |
| 20 | → | cubierto por 11 y 13 (el visor 3D es del front) | — |
| 21 | I | `files/download-file.int.spec.ts` › GET …/download › entrega el original con su nombre y vence en 5 minutos | ✅ |
| 22 | → | cubierto por 21 (la auditoría se comprueba en el mismo test) | — |
| 23 | U | `files/core/application/use-cases/download-file.use-case.spec.ts` › dos descargas dejan dos registros | ✅ |
| 24 | U | `files/core/application/use-cases/get-file-printable.use-case.spec.ts` › con imprimible: URL de 1 hora | ✅ |
| 25 | I | `files/get-file-preview.int.spec.ts` › GET …/printable › 404 `PRINTABLE_NOT_AVAILABLE` | ✅ |
| 26 | → | cubierto por 25 y por 71 (U: 2D e imagen no tienen imprimible) | — |
| 27 | → | cubierto por 103 (matriz, los cuatro `GET`) | — |
| 28 | → | cubierto por 103 | — |
| 29 | → | cubierto por 103 | — |
| 30 | → | cubierto por 103 y 112.d (sin auditoría) | — |
| 31 | U | `files/core/application/use-cases/get-file-preview.use-case.spec.ts` › cada pedido firma una URL nueva con otro vencimiento | ✅ |
| 32 | → | cubierto por 31 y por `get-file-views.use-case.spec.ts` (miniatura firmada en cada pedido) | — |
| 33 | I | `files/get-file.int.spec.ts` › GET /files/{fileId} › devuelve el recurso con sus 10 claves | ✅ |
| 34 | U | `files/core/application/use-cases/get-file.use-case.spec.ts` › `thumbnailUrl` es null si no está `READY` | ✅ |
| 35 | U | `files/core/domain/entities/stored-file.entity.spec.ts` › `getCategory` por extensión (`it.each`); `xlsx` → `OTHER`: HU-23 | ✅ |
| 36 | → | `quoting/core/domain/document-policy.spec.ts` › extensiones › compara sin distinguir mayúsculas y devuelve minúsculas | ✅ |
| 37 | → | `quoting/core/domain/document-policy.spec.ts` › extensiones (`it.each` de grupo y extensión) | ✅ |
| 38 | → | `quoting/request-document-upload.int.spec.ts` › validación de los datos del archivo › extensión de otro grupo | — |
| 39 | → | `quoting/core/application/use-cases/request-document-upload.use-case.spec.ts` › rechaza un segundo PDF de la solicitud en `type` | ✅ |
| 40 | → | cubierto por 3 (límite exacto en el `it.each`) | — |
| 41 | → | cubierto por 3 | — |
| 42 | → | `quoting/request-document-upload.int.spec.ts` › rechaza un tamaño de 0 o -1 bytes | — |
| 43 | → | `quoting/request-document-upload.int.spec.ts` › validación de los datos del archivo › `fileName` | — |
| 44 | → | cubierto por 43 | — |
| 45 | → | `quoting/request-document-upload.int.spec.ts` › rechaza un pedido sin type, fileName, mimeType o sizeBytes | — |
| 46 | → | cubierto por 2 (`type` fuera del enumerado) | — |
| 47 | → | `quoting/request-document-upload.int.spec.ts` › no muestra en el detalle el archivo sin confirmar | — |
| 48 | → | `quoting/request-document-upload.int.spec.ts` › POST … › devuelve `file` y `upload` | — |
| 49 | → | `quoting/request-document-upload.int.spec.ts` › rutas, permisos y orden de evaluación | — |
| 50 | → | `quoting/request-document-upload.int.spec.ts` › POST … › 404 si la solicitud no existe | — |
| 51 | → | `quoting/core/application/use-cases/request-document-upload.use-case.spec.ts` › rechaza una solicitud `CONCLUDED` | ✅ |
| 52 | → | idem › rechaza una solicitud `DISMISSED` | ✅ |
| 53 | → | cubierto por 48 | — |
| 54 | → | `quoting/request-document-upload.int.spec.ts` › responde 403 con la sesión de %s al subir y al confirmar | — |
| 55 | → | cubierto por 49 (sin token) | — |
| 56 | → | `quoting/confirm-document-upload.int.spec.ts` › rechazos › ids mal formados | — |
| 57 | → | `quoting/confirm-document-upload.int.spec.ts` › rechazos › 404 si la solicitud no existe | — |
| 58 | → | `quoting/confirm-document-upload.int.spec.ts` › rechazos › 404 si el archivo no existe | — |
| 59 | → | `quoting/confirm-document-upload.int.spec.ts` › rechazos › 404 si el archivo es de otra solicitud | — |
| 60 | → | `quoting/confirm-document-upload.int.spec.ts` › confirma el archivo y lo agrega a la documentación | — |
| 61 | → | `quoting/confirm-document-upload.int.spec.ts` › responde lo mismo al confirmar dos veces | — |
| 62 | → | cubierto por 4 | — |
| 63 | → | cubierto por 54 y 91 | — |
| 64 | I | `files/get-file.int.spec.ts` › errores comunes de los cuatro `GET` (`it.each`: UUID inválido → 400 `INVALID_PATH_PARAMETER`; inexistente → 404; sin confirmar → 404; sin token → 401) | ✅ |
| 65 | → | cubierto por 64 (`it.each`: inexistente → 404) | — |
| 66 | → | cubierto por 64 (`it.each`: sin confirmar → 404) | — |
| 67 | → | cubierto por 64 (`it.each`: sin token → 401) | — |
| 68 | → | cubierto por 103 | — |
| 69 | → | cubierto por 103 | — |
| 70 | → | cubierto por 18 (el original se entrega en cualquier estado) | — |
| 71 | U | `files/core/application/use-cases/get-file-printable.use-case.spec.ts` › sin imprimible (`NO_PREVIEW`, 2D, imagen) y en `PROCESSING` | ✅ |
| 72 | U | `files/core/application/use-cases/get-file-preview.use-case.spec.ts` › la URL vence a la hora | ✅ |
| 73 | → | cubierto por 33 | — |
| 74 | → | `files/core/domain/entities/stored-file.entity.spec.ts` › linkToPart › asocia la pieza (existente) | — |
| 75 | I | `files/get-file.int.spec.ts` › GET /files/{fileId} › `partId` null al eliminarse la pieza | ✅ |
| 76 | I | `quoting/register-quote-item.int.spec.ts` › `documentIds` › 404 `FILE_NOT_FOUND` con un UUID inexistente (ext) | ✅ |
| 77 | — | sin test propio: ninguna operación modifica un archivo; cada subida crea otro `id` (8, 48) | — |
| 78 | 👀 | RNF17: el hash del original descargado coincide con el subido; se verifica a mano contra SeaweedFS local | ⏳ |
| 79 | U | `quoting/infrastructure/http/dto/quote-request.request.dto.spec.ts` › RequestDocumentUploadRequestDto › rechaza un `type` inválido (`PURCHASE_ORDER` y `QUOTE_DOCUMENT` entre ellos) (ext) | ✅ |
| 80 | → | `files/core/application/use-cases/confirm-file-upload.use-case.spec.ts` › rechaza un id inexistente o de otra entidad (un archivo de una cotización no es de la solicitud) | ✅ |
| 81 | → | cubierto por 43, 42 y 45; 81.a (el `mimeType` es informativo) en `quoting/core/application/use-cases/request-document-upload.use-case.spec.ts` › el mimeType es informativo | ✅ |
| 82 | → | `quoting/confirm-document-upload.int.spec.ts` › reintento › confirma el mismo registro si el original se sube después del 409 | — |
| 83 | I | `quoting/confirm-document-upload.int.spec.ts` › rechazos › el tamaño distinto descarta el registro y el objeto (ext: 404 posterior) | ✅ |
| 84 | I | `quoting/confirm-document-upload.int.spec.ts` › rechazos › 409 `QUOTATION_REQUEST_CLOSED` (`it.each`: CONCLUDED, DISMISSED) (ext) | ✅ |
| 85 | → | `quoting/confirm-document-upload.int.spec.ts` › confirmaciones simultáneas | — |
| 86 | → | `files/purge-unconfirmed-files.int.spec.ts` › `it.each` de edad y estado, con el objeto de S3 | — |
| 87 | → | cubierto por 8 y por la regla del PDF único en 39 | — |
| 88 | → HU-23 | el documento `xlsx` de la orden de compra se sube y confirma con la cotización | — |
| 89 | — | sin test: lo resuelve el guard de sesión, que no es de esta task | — |
| 90 | → | `quoting/request-document-upload.int.spec.ts` › rutas, permisos y orden de evaluación (los casos que ya están) | — |
| 91 | — | sin test de integración: el orden de la confirmación queda sin probar de punta a punta (decisión del desarrollador: no hace falta cubrir todo) | — |
| 92 | — | sin test de integración: ídem 91 para las lecturas | — |
| 93 | U | `files/core/application/use-cases/process-pending-previews.use-case.spec.ts` › resultado del conversor (`it.each` 93.a a 93.d) | ✅ |
| 94 | U | `files/core/domain/entities/stored-file.entity.spec.ts` › esperas de 1, 5 y 15 minutos; en `process-pending-previews.use-case.spec.ts` › no reintenta antes de la espera y sí al cumplirse | ✅ |
| 95 | U | `files/core/application/use-cases/process-pending-previews.use-case.spec.ts` › secuencias 95.a, 95.b y 95.d (`it.each`); 95.c › no reintenta antes de la espera y sí al cumplirse | ✅ |
| 96 | U | idem › SLDPRT pasa a `NO_PREVIEW` sin llamar al conversor, con su `processing_error` y su advertencia | ✅ |
| 97 | U | `files/core/application/use-cases/get-file-preview.use-case.spec.ts` y `get-file-printable.use-case.spec.ts` › SLDPRT antes y después del primer ciclo (`it.each`) | ✅ |
| 98 | I | `files/process-previews.int.spec.ts` › recuperación › retoma el bloqueo vencido y no el vigente (`it.each` 98.a, 98.b) | ✅ |
| 99 | I | `files/process-previews.int.spec.ts` › cola › qué se toma y qué no, un archivo por vez y sin duplicados con dos ejecuciones a la vez (`it.each` 99.a a 99.d) | ✅ |
| 100 | → | cubierto por 1 (el `confirm` responde `PROCESSING` y el archivo termina `READY`) | — |
| 101 | U | `files/core/application/use-cases/download-file.use-case.spec.ts` › entrega el original con la vista previa en `READY`, `PROCESSING` y `NO_PREVIEW` | ✅ |
| 102 | U | `files/core/application/use-cases/get-file-printable.use-case.spec.ts` › 3D sin imprimible, en `PROCESSING` y en `NO_PREVIEW` (`it.each`) | ✅ |
| 103 | U | `files/core/domain/value-objects/file-viewer.vo.spec.ts` › matriz de acceso (`it.each` 103.a a 103.e, 103.n, 103.o, 103.p; JT: HU-19) · I: `files/get-file.int.spec.ts` › acceso por rol (`it.each`: ERP y EC permitidos; AT, ER y AS: 404 en los cuatro `GET`, igual que un inexistente: 104) | ✅ |
| 104 | → | cubierto por 103 (`it.each` de roles sin acceso frente a un inexistente) | — |
| 105 | → HU-19 | el detalle de la orden de trabajo y el acceso del Jefe de Taller | — |
| 106 | U | `files/core/domain/entities/stored-file.entity.spec.ts` › linkToPart › primer vínculo (106.a); 106.b a 106.e → HU-14.2 | ✅ |
| 107 | → HU-14.2 | componentes de conjunto | — |
| 108 | → | `quoting/register-quote-item.int.spec.ts` › 409 `FILE_BELONGS_TO_OTHER_PART` (existente, HU-14.1); 108.a y 108.c a 108.e en `files/core/domain/entities/stored-file.entity.spec.ts` › linkToPart (U); 108.b y 108.d → HU-14.2 | ✅ |
| 109 | → HU-14.2 | `PATCH` con componentes | — |
| 110 | U | 110.a: ningún código desasocia el `partId` de un archivo (D-86), no hay qué probar; 110.b en `files/core/domain/entities/stored-file.entity.spec.ts`; 110.c → HU-14.2 (ext) | ✅ |
| 111 | U | `files/core/application/use-cases/link-files-to-part.use-case.spec.ts` › `documentIds` (`it.each` 111.a a 111.e) (ext) | ✅ |
| 112 | I | `files/download-file.int.spec.ts` › GET …/download › no deja auditoría si no se concede (`it.each` 112.b a 112.d); 112.a en 21; 112.e: `files/infrastructure/http/files.response.spec.ts` (U) | ✅ |
| 113 | → | cubierto por 33 y por `get-file-views.use-case.spec.ts` (`THUMBNAIL_TTL_SECONDS`) | — |
| 114 | U | `files/infrastructure/external/s3-file-storage.adapter.spec.ts` › URL de descarga con `Content-Disposition: attachment` y nombre con tildes (ext) | ✅ |
| 115 | → HU-20 | generar el informe crea el `QUOTE_DOCUMENT`; la cola lo procesa como cualquier PDF (93) | — |
| 116 | → HU-20 | un archivo por informe generado | — |
| 117 | → HU-20 | falla del servicio de PDF | — |
| 118 | → | cubierto por 103 (la matriz usa un `QUOTE_DOCUMENT`) y por 11 | — |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita (o `→ HU-nn`: pendiente de esa HU) · **👀** revisión manual.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

Las filas `→` que citan un archivo existente se comprueban en el paso de tests: si el `it` no cubre el caso, se
agrega ahí (ext) o se cambia la fila a `I` con aviso en el corte.

## Fuera de este plan (escenarios que dependen de algo que no existe)

| Escenarios | Depende de | Por qué queda afuera |
| --- | --- | --- |
| 103.f a 103.m, 105, 143 a 145 (ids viejos), parte de 112.a | HU-19 (órdenes de trabajo) | No existe el subsistema `work-orders` (DA-01 abierta): no hay vínculo ítem-OT que consultar. El acceso del `JT` se agrega con esa HU, con un puerto en `files` y su ACL |
| 107, 109, 106.b a 106.e, 108.b, 108.d, 110.c | HU-14.2 (componentes de conjunto) | Los ítems todavía no tienen componentes de conjunto. `StoredFile.linkToPart` ya recibe el árbol de piezas; `quoting` pasa hoy solo la pieza del ítem |
| 115 a 117 | HU-20 (informe de cotización) | El informe todavía no se genera; acá el tipo `QUOTE_DOCUMENT` se prueba solo del lado de `/files` con un archivo creado por el test |
| 88 y `OTHER` | HU-23 (orden de compra) | El documento de la orden de compra se sube con la cotización |
| Servicio de conversión en Python (`services/file-converter/`) | Tarea de infraestructura del ADR-017 (fases 0, 2, 3) | El backend usa un adaptador HTTP y se prueba con un fake del puerto. Sin el servicio, los archivos quedan en `PROCESSING` |

## Overrides para el autor-tests

- `PreviewGeneratorPort` → `FakePreviewGenerator`, en `backend/test/shared/fakes/preview-generator.fake.ts` (nuevo). Puerto
  (`backend/src/subsystems/files/core/domain/ports/preview-generator.port.ts`):
  `abstract generate(request: PreviewRequest): Promise<PreviewResult>`, donde
  `PreviewRequest = { fileId: string; extension: string; originalKey: string; thumbnailKey: string; previewKey: string }` y
  `PreviewResult = { previewFormat: 'PDF' | 'GLB' | 'IMAGE'; thumbnailKey: string | null; previewKey: string; printableKey: string | null }`.
  Lanza `PreviewGenerationFailed` (definitiva, 422) o `PreviewGeneratorUnavailable` (de infraestructura: 5xx, 503, timeout). El fake
  se programa por archivo: resultado, falla definitiva o de infraestructura, y cuenta las llamadas.
- `FileStoragePort` → `FakeFileStorage` (existente, `backend/test/shared/fakes/file-storage.fake.ts`): se amplía con
  `signedDownloadUrl(key, ttlSeconds, fileName)` y con las URL de lectura y de escritura para el conversor; el fake las firma como
  `https://files.test/<key>`.
- `ClockPort` → un reloj **mutable** (`backend/test/shared/fakes/mutable-clock.ts`, nuevo): `CLOCK_OVERRIDE` solo fija `today()`, y
  los reintentos y los bloqueos necesitan avanzar `now()`.
- Fábrica `createFile()` / `createRequestFile()` (`backend/test/shared/factories/file.factory.ts`): se amplía con `documentType`,
  `previewStatus`, `printableKey`, `processingAttempts`, `processingLockedAt`, `nextAttemptAt` y `partId`.

## Conteo (referencia 70/30 por caso de uso)

El desarrollador pidió **15 tests de integración** (18/12/2026) y aceptó no cubrir todos los escenarios: el orden de las
validaciones de la confirmación y de las lecturas (91 y 92) y el token vencido (89) quedan sin test.

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~95 (con los `it.each` de 12 a 15, 93 a 97, 102, 103 y 111) | sin conteo exacto por tarea; el backend pasa 1661 |
| Integración (nuevos) | 15 | 15 (cada `it.each` cuenta como uno) |

Los 15 de integración (cada `it.each` cuenta como uno):

| # | Archivo › it | Escenarios |
| --- | --- | --- |
| 1 | `files/process-previews.int.spec.ts` › flujo completo: alta, subida, confirmación y procesamiento dejan el archivo `READY` | 1, 100 |
| 2 | `files/process-previews.int.spec.ts` › recuperación: retoma el bloqueo vencido y no el vigente | 98 |
| 3 | `files/process-previews.int.spec.ts` › cola: dos ejecuciones a la vez no duplican y toman un archivo por vez | 99 |
| 4 | `files/get-file.int.spec.ts` › devuelve el recurso con sus 10 claves | 33 |
| 5 | `files/get-file.int.spec.ts` › acceso por rol (`it.each`) | 103, 104 |
| 6 | `files/get-file.int.spec.ts` › errores comunes de los cuatro `GET` (`it.each`) | 64, 65, 66, 67 |
| 7 | `files/get-file.int.spec.ts` › `partId` null al eliminarse la pieza | 75 |
| 8 | `files/get-file-preview.int.spec.ts` › devuelve la forma exacta de la vista | 11 |
| 9 | `files/get-file-preview.int.spec.ts` › 409 `PREVIEW_NOT_READY` mientras procesa | 19 |
| 10 | `files/get-file-preview.int.spec.ts` › 404 `PRINTABLE_NOT_AVAILABLE` | 25 |
| 11 | `files/download-file.int.spec.ts` › entrega el original con su nombre, vence en 5 minutos y deja la auditoría | 21, 22 |
| 12 | `files/download-file.int.spec.ts` › no deja auditoría si no se concede (`it.each`) | 112 |
| 13 | `quoting/register-quote-item.int.spec.ts` › 404 `FILE_NOT_FOUND` con un `documentIds` inexistente (ext) | 76 |
| 14 | `quoting/confirm-document-upload.int.spec.ts` › el tamaño distinto descarta el registro y el objeto (ext) | 83 |
| 15 | `quoting/confirm-document-upload.int.spec.ts` › 409 con la solicitud cerrada (`it.each`) (ext) | 84 |

## Revisión manual

- 78: RNF17, hash del original subido y descargado contra el almacenamiento local (`make storage-up`).
- Con el servicio de conversión real (cuando exista): una prueba de punta a punta con un DWG y un STEP, fuera de este plan.
