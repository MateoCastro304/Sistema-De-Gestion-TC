# Progreso — DTC-245 Archivos y previsualizaciones (task técnica, backend)

Estado: cerrada
Plan aprobado: sí (22/12/2026)
Rama: feature/back-preview
HU: `docs/dominio/historias-de-usuario/sprint3/task-archivos-y-previsualizaciones.md` (Jira: DTC-245; no es una HU: la usan HU-13 y HU-14.1)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md` (§3.15; D-83 a D-95, D-110 y D-123)

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Rutas bajo `backend/src/subsystems/files/` salvo que se indique otra. Un paso por capa; nunca se juntan dos.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Dominio: `StoredFile` (procesamiento con reintentos y bloqueo, SLDPRT sin conversor, vista, imprimible, `linkToPart` con el árbol de piezas), `FileViewer` (quién ve qué tipo de archivo), errores nuevos (`PreviewNotReady`, `PreviewNotAvailable`, `PrintableNotAvailable`) + specs | `core/domain/entities/stored-file.entity.ts` y su spec, `core/domain/value-objects/file-viewer.vo.ts` y su spec, `core/domain/errors/*.error.ts` | `verificar.mjs --rapido` | ✅ | |
| 2 | Esquema: `file` suma `processing_attempts`, `processing_locked_at`, `next_attempt_at`; índice parcial a mano sobre los pendientes (`upload_confirmed_at IS NOT NULL AND processed_at IS NULL`). El desarrollador corre `make migrate-create name=file_preview_queue` y `make migrate-dev` | `backend/prisma/schema.prisma` (y el SQL de la migración) | migraciones al día (`init.mjs`) | ✅ | 22/12/2026 |
| 3 | Puertos y casos de uso con fakes en memoria: `PreviewGeneratorPort`, `FileDownloadLog`; se amplían `FileRepository` y `FileStoragePort`; `GetFile`, `GetFilePreview`, `GetFilePrintable`, `DownloadFile`, `ProcessPendingPreviews` (con guarda para una sola conversión a la vez); `LinkFilesToPart` recibe el árbol y `quoting` le pasa la pieza del ítem. Incluye lo que los puertos nuevos exigen a las implementaciones reales para que compile: Prisma (tomar el próximo pendiente con `FOR UPDATE SKIP LOCKED` en una sola sentencia, guardar el resultado, auditoría de descargas, mapper) y S3 (URL de descarga con `Content-Disposition` y URL de lectura y escritura internas), más `UnconfiguredFileStorageAdapter` | `core/domain/ports/**`, `core/application/use-cases/**` (specs incluidas), `infrastructure/persistence/in-memory/**`, `infrastructure/persistence/prisma/**`, `infrastructure/external/**` (storage), `quoting/infrastructure/acl/files-item-documents.adapter.ts` | `verificar.mjs --rapido` | ✅ | 22/12/2026 |
| 4 | Conversor: `HttpPreviewGeneratorAdapter`, `UnconfiguredPreviewGeneratorAdapter` (sin `FILE_CONVERTER_URL` no consume intentos), variables de entorno | `infrastructure/external/**` (conversor), `backend/src/config/storage.config.ts`, `backend/src/config/env.validation.ts` (y sus specs) | `verificar.mjs --rapido` | ✅ | 22/12/2026 |
| 5 | Scheduler del procesamiento: cada 5 s, sin superponer, retoma bloqueos vencidos; `ConfirmFileUpload` dispara un intento inmediato sin esperarlo (ADR-017) | `infrastructure/scheduler/process-pending-previews.scheduler.ts` (y su spec), `core/application/use-cases/confirm-file-upload.use-case.ts` | `verificar.mjs --rapido` | ✅ | 22/12/2026 |
| 6 | HTTP y módulo: `FilesController` con los cuatro `GET /files/**`, respuestas, `FilesModule` (controller y casos de uso nuevos) | `infrastructure/http/**`, `infrastructure/files.module.ts` (y su spec) | `verificar.mjs --rapido` | ✅ | 22/12/2026 |
| 7 | Tests de integración (los escribe el autor-tests; se muestran) y sus fakes | `backend/test/modules/files/**`, `backend/test/modules/quoting/*.int.spec.ts` (ampliaciones), `backend/test/shared/**` | `verificar.mjs --rapido` (compilan) | ✅ | 22/12/2026 |
| 8 | Verificación completa | — | `verificar.mjs` | ✅ | 22/12/2026 |
| 9 | Documentación descriptiva (`rules/docs.md`) y registro de las inconsistencias normativas en `docs/seguimiento/inconsistencias-documentales.md` | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md`, `docs/seguimiento/inconsistencias-documentales.md` | relectura contra el código | ✅ | 22/12/2026 |
| 10 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ (requiere cambios) | 22/12/2026 |
| 11 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/DTC-245/**` | — | ✅ | 22/12/2026 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 18/12/2026 — Cotejo: «Se empezó en el sprint 3 y se movió al 4, no pasa nada que quede en la carpeta del 3.» La task queda como está.
- 18/12/2026 — Jefe de Taller: «puede acceder a los archivos que sean solo de planos o relacionados al trabajo. Nada comercial, como el documento de cotización, la nota de pedido o la orden de compra.»
- 18/12/2026 — Rama: «está bien, dejala así» (`feature/back-preview`).
- 18/12/2026 — ADR-017 (cola y conversor de vistas previas): aprobada. Estado pasado a «Aceptada (18/12/2026)».
- 18/12/2026 — Duda 4 (archivo de una sola pieza frente a componentes): «B: excepción al conjunto». Un componente puede vincular un archivo que el conjunto (o sus hermanos) ya vincularon en la misma cotización; el `partId` del archivo sigue siendo el de la primera pieza. Un archivo de una pieza ajena a ese conjunto sigue dando `409 FILE_BELONGS_TO_OTHER_PART`. Es una regla que el contrato no escribe: se reporta (D-94 frente a RN47 y HU-14.2) y se propone el cambio, sin editarlo.

- 18/12/2026 — «Aprobar todas» las propuestas por defecto del analista para las dudas 1-3 y 5-18 (la 4 es B, arriba):
  1. 404 `FILE_NOT_FOUND` en todo `/files/**` para un rol sin acceso. `ERP` permitido; `ER` (Reportes) denegado.
  2. El `JT` lee `DRAWING`, `MODEL_3D` y `PATTERN_PHOTO` solo si están vinculados a un ítem de una OT o de sus componentes. `REQUEST_PDF`, `PURCHASE_ORDER` y `QUOTE_DOCUMENT` dan 404 y la OT no los lista en `documents`. El contrato no lo dice: se registra la inconsistencia y se propone el cambio.
  3. SLDPRT: el `confirm` lo deja en `PROCESSING`; el primer ciclo del procesamiento lo pasa a `NO_PREVIEW` sin llamar al conversor (ADR-017).
  5. `documentIds` inexistente o sin confirmar: 404 `FILE_NOT_FOUND`.
  6. `type: PURCHASE_ORDER` en `POST …/documents`: 400 de validación del grupo.
  7. Formato no permitido en los demás grupos: el mismo patrón del mensaje de `DRAWING`, con la lista de formatos del grupo.
  8. UUID inválido: `INVALID_PATH_PARAMETER` según `6523-6524`; el texto viejo del catálogo (`7947`) se reporta.
  9. Un `REQUEST_PDF` sin confirmar no cuenta como «ya hay uno».
  10. Descarte y limpieza de 24 h: se borran el registro y el objeto de S3; un `GET` o un `confirm` posterior da 404. La limpieza elimina lo que superó las 24 h.
  11. `confirm` con la solicitud en `CONCLUDED` o `DISMISSED`: el mismo 409 que `POST …/documents`.
  12. ADR-017: 3 reintentos (4 intentos) con 1, 5 y 15 min; el `confirm` no espera y siempre responde `PROCESSING`. Línea `:5` del ADR («a aprobar»): pendiente de actualizar cuando el desarrollador diga quién aprobó.
  13. `printable` en `PROCESSING`: 409 «vista no lista»; sin imprimible: 404. El escenario 24 se prueba solo con un fixture con imprimible.
  14. Acceso del `JT` sin restricción por estado de la OT; solo por vínculo a una OT.
  15. `GET /files/{id}` de un `PURCHASE_ORDER` confirmado y sin usar: lo ven ERP y EC, nunca el `JT`.
  16. `partId` no se desasocia nunca (D-86).
  17. Orden de validaciones: DOC-39 b; el hueco normativo se registra.
  18. 3D con vista y sin miniatura: pasa a `NO_PREVIEW`; el plan B del ADR queda fuera.

- 18/12/2026 — Dudas 19-24 del analista:
  19. «No, es QUOTE_DOCUMENT, cambiá el api contract si es necesario»: `QUOTE_DOCUMENT` es un `DocumentType` propio (el informe de la cotización, un `file` pdf, uno por informe generado, que genera el backend). Lo ven `ERP` y `EC`; el `JT` y los demás roles reciben 404. El contrato se editó con su autorización: `DocumentType`, recurso archivo, acceso de `/files`, efectos del informe, enumerados del Sprint 4, nota de esquema y **D-128** nueva (`API_CONTRACT_SPRINT_4.md`).
  20. Aprobada: un archivo se vincula a un ítem si no tiene pieza, si es de la pieza del ítem o si su pieza es del mismo árbol (ítem raíz y todos sus componentes, en cualquier nivel); de pieza ajena al árbol, 409. Un archivo sin pieza que vinculan el conjunto y un componente en la misma alta queda con la pieza del conjunto. Rige también en el `PATCH`.
  21. Aprobada: quitar un archivo de un ítem no cambia su `partId`; solo la eliminación de la pieza (RN47) lo deja en `null`.
  22. Aprobada: SLDPRT guarda `processing_error` fijo («Formato sin conversor: SLDPRT») y una línea de log de nivel advertencia.
  23. Aprobada, corregida por la 25: mismo orden en `confirm` y en los `GET`, con los permisos antes de la forma (ver 25). Se registra el hueco.
  24. Aprobada: `GET /files/**` da 404 a un rol sin acceso; `POST …/documents` y `…/confirm` mantienen el 403 del contrato.
- 18/12/2026 — Consolidación: el desarrollador pidió consolidar los escenarios 79-188 (redundantes). Los ids 1-78 no se tocan (los cita `tests-front.md`). Copia de los 188 en el scratchpad de la sesión (`escenarios-188.md`). Dudas 25-29 (propuestas del principal, aprobadas junto con la consolidación):
  25. `POST …/documents` y `…/confirm`: 401, 403, 400 de forma, 404, 409, S3. `GET /files/**`: 401, 400 por UUID inválido, 404 (el mismo para inexistente y sin acceso). Corrige la 23.
  26. El `QUOTE_DOCUMENT` generado nace confirmado y en `PROCESSING`; entra a la misma cola que cualquier PDF. Su `fileName` es el del informe: «Cotización <número> - Tornería Castro.pdf».
  27. `type: QUOTE_DOCUMENT` en `POST …/documents`: `400 VALIDATION_ERROR` sobre `type`, igual que `PURCHASE_ORDER` (6).
  28. Regla de árbol en el `PATCH`: vale el árbol que resulta del `PATCH`; un componente que se quita en el mismo `PATCH` no cuenta y uno nuevo sí.
  29. `documentIds` solo acepta los cuatro grupos de la solicitud; un archivo `PURCHASE_ORDER` o `QUOTE_DOCUMENT` da `404 FILE_NOT_FOUND`.
- 18/12/2026 — Tests de integración: «Son demasiados de integración. No importa no cubrir el 100% de los escenarios. Bajalo a 15». `tests.md` quedó con 15 tests de integración nuevos (cada `it.each` cuenta como uno); el orden de validaciones de la confirmación y de las lecturas (91, 92) y el token vencido (89) quedan sin test de integración.
- 22/12/2026 — Plan aprobado («Aprobar plan»; «Aprobado, empezá con el paso 1»), incluido que `files` tenga su propio `FilesController` con los `GET /files/**` (ADR-014 dice lo contrario: se propone el texto nuevo en el paso 10, sin editar el ADR sin autorización). Cola de tareas y conversor Python fuera de este plan.
- 22/12/2026 — Paso 1 hecho: `StoredFile` (cola, intentos, SLDPRT, vista, imprimible, árbol de piezas), `FileViewer`, 4 errores y sus specs. `verificar.mjs --rapido` no queda en verde por un fake del autor-tests que importa el puerto del paso 2; unitarios de `files` y `quoting`, formato y lint de `files/core/domain` en verde. Se ajustó el spec del mapper de Prisma por los campos nuevos del snapshot.
- 22/12/2026 — El autor-tests terminó (15 `it` nuevos en `files/` y `quoting/`, más fakes y factories). Sus dudas y adónde van:
  1. Importa `ProcessPendingPreviews` desde `files/core/application/use-cases/process-pending-previews.use-case` con `execute()` sin argumentos: el paso 3 usa ese nombre y esa ruta.
  2. El fake de `FileStoragePort` no tiene las URL de lectura y escritura del conversor: el paso 3 define sus nombres y firmas y se los pasa a quien mantenga el fake.
  3. El intento inmediato de `ConfirmFileUpload` puede escribir en la fila después de los `snapshotQuotingDb` de `confirm-document-upload` y `purge-unconfirmed-files`: se decide en el paso 5 y se le pregunta al desarrollador en ese corte.
  4. Los vencimientos de 1 h y 5 min se comparan contra el reloj real con ±5 s: el paso 3 los toma de `ClockPort.now()` y se revisa en el paso 7.
  5. El bloqueo se prueba con 11 min vencido y 5 min vigente: sirve con los 10 min de ADR-017.
  6. Las columnas nuevas de `file` (`processingAttempts`, `processingLockedAt`, `nextAttemptAt`) compilan recién tras la migración del paso 2.
  7. `ProcessPendingPreviews` lleva una guarda en el proceso: una segunda ejecución concurrente sale sin hacer nada, así queda una sola conversión a la vez (escenario 99.b).
- 22/12/2026 — Orden de los pasos: opción A («Listo, hacemos A»). El paso 2 pasa a ser el esquema y la migración, porque los puertos nuevos exigen implementaciones reales de Prisma y S3 que usan las columnas nuevas; el paso 3 reúne puertos, casos de uso, fakes y esas implementaciones. El plan queda en 11 pasos. Hay una migración pendiente en otra rama (`20261220152045_add_work_order_read_permission`, DTC-7): la nuestra se genera sobre el estado actual y se reordena si hace falta antes de aplicarse en otras bases.
- 22/12/2026 — Paso 2: `schema.prisma` suma `processingAttempts`, `processingLockedAt` y `nextAttemptAt` a `File` (válido con `prisma validate`; `prisma format` realineó el modelo). Falta que el desarrollador genere la migración `file_preview_queue`; después se agrega a esa migración el índice parcial `file_pending_preview_idx` y el desarrollador la aplica.
- 22/12/2026 — Paso 2 cerrado: migración `20261222160655_file_preview_queue` aplicada por el desarrollador (3 columnas + índice parcial `file_pending_preview_idx`); cliente de Prisma regenerado con `prisma generate`. Paso 3 hecho: `PreviewGeneratorPort`, `FileDownloadLog`, `FileRepository.claimNextPendingPreview/saveProcessing`, `FileStoragePort.signedDownloadUrl/signedInternalReadUrl/signedInternalWriteUrl`, casos de uso `GetFile`, `GetFilePreview`, `GetFilePrintable`, `DownloadFile`, `ProcessPendingPreviews`, `VisibleFileFinder`; `LinkFilesToPart` recibe `treePartIds`; implementaciones de Prisma, S3 y sin configurar; fakes en memoria; ACL de `quoting` pasa `[partId]`. `verificar.mjs --rapido` en verde (1610 unitarios). El autor-tests completó `FakeFileStorage` con las dos URL internas.
- 22/12/2026 — Paso 4 hecho: `HttpPreviewGeneratorAdapter` (POST `{url}/convert`; `422` definitiva; `503`, `5xx`, tiempo agotado y sin conexión de infraestructura), `UnconfiguredPreviewGeneratorAdapter` (`PreviewGeneratorNotConfigured`, no gasta intentos), `PreviewGeneratorFactory`, `config/converter.config.ts` y validación de `FILE_CONVERTER_URL` y `FILE_CONVERTER_TIMEOUT_MS` en `env.validation.ts`; variables comentadas en `backend/.env.example`. `verificar.mjs --rapido` en verde (1638 unitarios). El JSON de `POST /convert` lo definí yo (el ADR-017 no lo fija): request `{ fileId, extension, originalUrl, thumbnailUploadUrl, previewUploadUrl, printableUploadUrl }`, response `{ previewFormat, thumbnail, printable }`; lo tiene que respetar el servicio Python cuando se haga. Falta registrar `PreviewGeneratorPort`, `FileDownloadLog` y los casos de uso en `FilesModule` (paso 6).
- 22/12/2026 — Paso 5 hecho: `ProcessPendingPreviewsScheduler` (cada 5 s, sin superponer, registra las fallas), `ConfirmFileUpload` dispara sin esperar una pasada de la cola al confirmar, y `FilesModule` registra `ProcessPendingPreviews`, el scheduler y `PreviewGeneratorPort` (HTTP o sin configurar según `FILE_CONVERTER_URL`). Decisión de diseño que cierra la duda 3 del autor-tests: `PreviewGeneratorPort.isConfigured()`; sin conversor el procesamiento no toma archivos ni escribe la base, así que las suites de integración que confirman y comparan la fila no necesitan neutralizar nada. Se eliminó `StoredFile.abandonPreviewAttempt` (ya no hace falta). `verificar.mjs --rapido` en verde (1647 unitarios). El módulo ya no necesita registrar el procesamiento en el paso 6: ahí van el controller, `VisibleFileFinder`, `GetFile`, `GetFilePreview`, `GetFilePrintable`, `DownloadFile` y `FileDownloadLog`.
- 22/12/2026 — Paso 6 hecho: `FilesController` (`GET /files/{fileId}`, `/preview`, `/printable`, `/download`) con `@AnyAuthenticatedUser()` y `ParseUuidPathPipe` (`INVALID_PATH_PARAMETER`); el visor sale de los permisos de la sesión (`FileViewer`) y quien no ve el archivo recibe `FILE_NOT_FOUND`; `files.response.ts` con las cuatro respuestas; `FilesModule` registra el controller, `VisibleFileFinder`, `GetFile`, `GetFilePreview`, `GetFilePrintable`, `DownloadFile` y `FileDownloadLog`. No hizo falta un filtro de módulo: las familias `NotFoundError` y `ConflictError` las traduce el filtro global. `verificar.mjs --rapido` en verde (1651 unitarios).
- 22/12/2026 — Pasos 7 y 9 hechos; el 8 quedó abierto. Paso 7: las 5 suites nuevas y las 2 ampliadas de `quoting` compilan y pasan una por una. Dos hallazgos: (1) el autor-tests esperaba sin `details` el `400 INVALID_PATH_PARAMETER` y el contrato lo trae (ejemplo de `GET /employees/{employeeId}`), el test estaba mal y se corrigió; (2) `ConfirmDocumentUpload` no rechazaba una solicitud cerrada (escenario 84, decisión del desarrollador, el plan lo preveía): se agregó `ensureAcceptsDocuments()` y su spec. Se aplicó prettier a `process-previews.int.spec.ts`. Paso 9: actualizados `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md` y `backend/test/README.md`; registradas DOC-54 a DOC-58 en `docs/seguimiento/inconsistencias-documentales.md`. Paso 8: tsc, lint, formato y 1653 unitarios en verde. `test:int:all` falló en `verificar.mjs` (727/737, 10 fallan, cortado a los 600 s con `Exceeded timeout of 30000 ms for a hook` en `get-exchange-rate.int.spec.ts`, suite que este trabajo no toca); una segunda corrida manual de `test:int:all` pasó 737/737 en 235 s. No hay marca de verificación completa. Se frena a pedido del desarrollador.
- 22/12/2026 — Paso 8 cerrado por el desarrollador: corrió las suites de integración una por una y están bien; el timeout de `test:int:all` dentro de `verificar.mjs` se tomó como falla de infraestructura (la corrida manual dio 737/737). Sin marca de verificación completa; hay marca rápida. `tests.md` con los estados al día (queda 👀 el 78, RNF17, a mano).
- 22/12/2026 — Paso 10 hecho: `revision.md` del revisor-hu, veredicto **requiere cambios** (puntos 5, 6 y 9; el código de producción cumple). Correcciones propuestas al desarrollador como pasos nuevos (10.1 tests y `tests.md`, 10.2 documentación) y dos decisiones (91.e y el tope de `FILE_CONVERTER_TIMEOUT_MS`); pendientes de aprobación.
- 22/12/2026 — Correcciones de la revisión (pasos 10.1 y 10.2, aprobados con «91.e a 404»). 10.1: se sacaron del spec de `ProcessPendingPreviews` las reglas que ya prueba la entidad (esperas, cuarto intento, bloqueo; el bloqueo sigue en integración); se agregaron las secuencias 95.a/b/d, el log (`Logger.warn`), las extensiones que faltaban en la entidad, dos descargas, URL nueva por pedido, `PURCHASE_ORDER`/`QUOTE_DOCUMENT` en el DTO y el `mimeType` informativo; se quitó la etiqueta `(DD-11)`; `tests.md` con citas y filas corregidas (110.a sin test: ningún código desasocia el `partId`). 10.2: `…/confirm` rechaza con 404 el archivo inexistente o ajeno antes del 409 de la solicitud cerrada (nuevo caso de uso `EnsureFileOwned` exportado por `FilesModule`, método `ensureBelongs` en el puerto `RequestDocuments`); DOC-58 c actualizada; `docs/arquitectura/almacenamiento.md` y la línea de `backend/test/README.md` al día. `verificar.mjs --rapido` en verde (1666 unitarios), lint y formato en verde, `confirm-document-upload.int.spec.ts` pasa (16). Pendiente de decisión: tope de `FILE_CONVERTER_TIMEOUT_MS` (hoy 10 min, igual que el bloqueo; se propuso bajarlo a 5 min), no aplicado.
- 22/12/2026 — Cierre («Cerrar directo»): sin segunda revisión; `revision.md` conserva el veredicto «requiere cambios» anterior a las correcciones 10.1 y 10.2. Marca de verificación: rápida (1666 unitarios, lint y formato en verde); la integración completa corrió una vez con timeouts de infraestructura y una vez en verde (737/737), y el desarrollador corrió las suites una por una. Pendiente: tope de `FILE_CONVERTER_TIMEOUT_MS`, el SLDPRT sin `FILE_CONVERTER_URL`, el servicio Python, el acceso del `JT` (HU-19), la revisión manual del 78 (RNF17) y las DOC-54 a DOC-58.
- El filtro de tipos del `JT` (`DRAWING`, `MODEL_3D`, `PATTERN_PHOTO`; no `REQUEST_PDF`) sigue sin estar en el contrato; se registra como inconsistencia y se propone el cambio (no se edita).

## Pendientes

- Las dudas 1-29 del analista-spec están resueltas y `escenarios.md` las refleja (118 escenarios: 1-78 del front y 79-118 del backend, consolidados).
- Inconsistencias normativas a registrar en `docs/seguimiento/inconsistencias-documentales.md` (con cita de ambos lados; no se edita el contrato): archivo de una pieza frente a componentes (D-94 y RN47), tipos de archivo que lee el `JT`, SLDPRT (contrato y task frente a ADR-017), UUID en el catálogo de errores.

- Esta carpeta ya tiene `escenarios.md`, `tests-front.md`, `progreso-front.md` y `revision-front.md` del lado del front, escritos contra el contrato del Sprint 3: el analista-spec rehace `escenarios.md` contra el contrato vigente.
- DOC-52 sigue abierta (texto de Jira sin aplicar): el contrato no dice que el `JT` queda fuera de los archivos comerciales; si el contrato no lo precisa, es un hueco a reportar.

## Bitácora

- 18/12/2026 — Arranque del lado backend. Fuente resuelta por nombre: la task no tiene número de HU (`fuentes.mjs hu` no la resuelve). Cotejo con Jira: una diferencia (sprint), aceptada por el desarrollador; `cotejo-jira.md` queda en «resuelto». ADR-017 pasa a Aceptada.
