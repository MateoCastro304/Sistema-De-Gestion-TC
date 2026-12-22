# Progreso — DTC-245 Archivos y previsualizaciones (task técnica, backend)

Estado: plan
Plan aprobado: no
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
| 1 | Dominio: `StoredFile` (procesamiento con reintentos y bloqueo, SLDPRT sin conversor, vista, imprimible, `linkToPart` con el árbol de piezas), `FileViewer` (quién ve qué tipo de archivo), errores nuevos (`PreviewNotReady`, `PreviewNotAvailable`, `PrintableNotAvailable`) + specs | `core/domain/entities/stored-file.entity.ts` y su spec, `core/domain/value-objects/file-viewer.vo.ts` y su spec, `core/domain/errors/*.error.ts` | `verificar.mjs --rapido` | ⏳ | |
| 2 | Puertos y casos de uso con fakes en memoria: `PreviewGeneratorPort`, `FileDownloadLog`; se amplían `FileRepository` y `FileStoragePort`; `GetFile`, `GetFilePreview`, `GetFilePrintable`, `DownloadFile`, `ProcessPendingPreviews`; `LinkFilesToPart` recibe el árbol y `quoting` le pasa la pieza del ítem | `core/domain/ports/**`, `core/application/use-cases/**` (specs incluidas), `infrastructure/persistence/in-memory/**`, `quoting/infrastructure/acl/files-item-documents.adapter.ts` | `verificar.mjs --rapido` | ⏳ | |
| 3 | Esquema: `file` suma `processing_attempts`, `processing_locked_at`, `next_attempt_at`; índice parcial a mano sobre los pendientes (`upload_confirmed_at IS NOT NULL AND processed_at IS NULL`). El desarrollador corre `make migrate-create name=file_preview_queue` y `make migrate-dev` | `backend/prisma/schema.prisma` (y el SQL de la migración) | migraciones al día (`init.mjs`) | ⏳ | |
| 4 | Persistencia Prisma: tomar el próximo pendiente con `FOR UPDATE SKIP LOCKED` en una sola sentencia, guardar el resultado del procesamiento, auditoría de descargas, mapper | `infrastructure/persistence/prisma/**` | `verificar.mjs --rapido` | ⏳ | |
| 5 | Externos: URL de descarga con `Content-Disposition` y URL de lectura y escritura internas para el conversor (S3), `HttpPreviewGeneratorAdapter`, `UnconfiguredPreviewGeneratorAdapter` (sin `FILE_CONVERTER_URL` no consume intentos), variables de entorno | `infrastructure/external/**`, `backend/src/config/storage.config.ts`, `backend/src/config/env.validation.ts` (y sus specs) | `verificar.mjs --rapido` | ⏳ | |
| 6 | Scheduler del procesamiento: cada 5 s, sin superponer, retoma bloqueos vencidos; `ConfirmFileUpload` dispara un intento inmediato sin esperarlo (ADR-017) | `infrastructure/scheduler/process-pending-previews.scheduler.ts` (y su spec), `core/application/use-cases/confirm-file-upload.use-case.ts` | `verificar.mjs --rapido` | ⏳ | |
| 7 | HTTP y módulo: `FilesController` con los cuatro `GET /files/**`, respuestas, `FilesModule` (controller y casos de uso nuevos) | `infrastructure/http/**`, `infrastructure/files.module.ts` (y su spec) | `verificar.mjs --rapido` | ⏳ | |
| 8 | Tests de integración (los escribe el autor-tests; se muestran) y sus fakes | `backend/test/modules/files/**`, `backend/test/modules/quoting/*.int.spec.ts` (ampliaciones), `backend/test/shared/**` | `verificar.mjs --rapido` (compilan) | ⏳ | |
| 9 | Verificación completa | — | `verificar.mjs` | ⏳ | |
| 10 | Documentación descriptiva (`rules/docs.md`) y registro de las inconsistencias normativas en `docs/seguimiento/inconsistencias-documentales.md` | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md`, `docs/seguimiento/inconsistencias-documentales.md` | relectura contra el código | ⏳ | |
| 11 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ⏳ | |
| 12 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/DTC-245/**` | — | ⏳ | |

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
- El filtro de tipos del `JT` (`DRAWING`, `MODEL_3D`, `PATTERN_PHOTO`; no `REQUEST_PDF`) sigue sin estar en el contrato; se registra como inconsistencia y se propone el cambio (no se edita).

## Pendientes

- Las dudas 1-29 del analista-spec están resueltas y `escenarios.md` las refleja (118 escenarios: 1-78 del front y 79-118 del backend, consolidados).
- Inconsistencias normativas a registrar en `docs/seguimiento/inconsistencias-documentales.md` (con cita de ambos lados; no se edita el contrato): archivo de una pieza frente a componentes (D-94 y RN47), tipos de archivo que lee el `JT`, SLDPRT (contrato y task frente a ADR-017), UUID en el catálogo de errores.

- Esta carpeta ya tiene `escenarios.md`, `tests-front.md`, `progreso-front.md` y `revision-front.md` del lado del front, escritos contra el contrato del Sprint 3: el analista-spec rehace `escenarios.md` contra el contrato vigente.
- DOC-52 sigue abierta (texto de Jira sin aplicar): el contrato no dice que el `JT` queda fuera de los archivos comerciales; si el contrato no lo precisa, es un hueco a reportar.

## Bitácora

- 18/12/2026 — Arranque del lado backend. Fuente resuelta por nombre: la task no tiene número de HU (`fuentes.mjs hu` no la resuelve). Cotejo con Jira: una diferencia (sprint), aceptada por el desarrollador; `cotejo-jira.md` queda en «resuelto». ADR-017 pasa a Aceptada.
