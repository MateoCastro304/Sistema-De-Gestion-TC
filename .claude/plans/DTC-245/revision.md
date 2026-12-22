# Revisión — DTC-245 Archivos y previsualizaciones (backend)

Escrito por: revisor-hu · 22/12/2026
Archivos revisados: `git diff develop...HEAD` de `backend/src/subsystems/files/**`, `backend/src/subsystems/quoting/**`,
`backend/src/config/**`, `backend/prisma/**`, `backend/.env.example`, `backend/test/**` y `docs/**` (sin
`backend/package-lock.json`, por indicación). Los tests no se corrieron en esta revisión.

Abreviaturas: `UC/` = `backend/src/subsystems/files/core/application/use-cases/`; `QUC/` =
`backend/src/subsystems/quoting/core/application/use-cases/`; `ENT` =
`backend/src/subsystems/files/core/domain/entities/stored-file.entity.spec.ts`.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --todo`: sin violaciones nuevas en 470 archivos. `files` escribe solo `file` y `file_download`; `quoting` lo usa por puerto + ACL. El `FilesController` propio está en DOC-57 |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | Cola, intentos, vista e imprimible son métodos de `StoredFile`; `FileViewer` es un VO; errores por familia; reloj por `ClockPort`; el conversor se llama sin transacción |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ✅ | Los cuatro `GET` y sus formas coinciden con §3.15; la auditoría se escribe después de todos los chequeos y de firmar (`UC/download-file.use-case.ts`). El único incumplimiento, 91.e, ya está en DOC-58 c: ver "Ya registrado" |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | `06-maquinas-de-estado.md` no define una para el archivo. `assertPendingPreview` rechaza procesar lo no confirmado o ya resuelto; la solicitud cerrada la rechaza `ensureAcceptsDocuments()` |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ❌ | Ver detalle |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ❌ | Los 118 están y `escenarios.md` no cambió desde el plan, pero hay filas en ✅ cuyo test no existe y citas que no corresponden. Ver detalle |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | Sin cambios en `.claude/hooks/` ni en la tabla de desvíos de `backend.md` |
| 8 | Esquema: migración nueva, sin editar las versionadas | ✅ | Solo `20261222160655_file_preview_queue`: tres columnas y el índice parcial, que Prisma no genera |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ❌ | Normativa bien: el contrato (D-128) y ADR-017 tienen autorización en `progreso.md:42` y `:65`. Dos documentos descriptivos quedaron mal: ver detalle |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

## Detalle de los ❌

### 5. Tests

- **Redundancia entre niveles** (`rules/backend-tests.md:48-51`: una regla de la entidad no se repite en el spec del caso
  de uso ni en integración):
  - esperas de 1, 5 y 15 minutos: `ENT:208` y `UC/process-pending-previews.use-case.spec.ts:105`;
  - cuarto intento fallido: `ENT:230` y `process-pending-previews.use-case.spec.ts:139`;
  - bloqueo vencido o vigente: `ENT:181`, `process-pending-previews.use-case.spec.ts:178` y
    `backend/test/modules/files/process-previews.int.spec.ts:135`. El de integración se justifica (prueba el SQL).
- **El log no se comprueba.** Los escenarios 16, 93.b y 95.a piden el error en el log y el 96, una línea `warn`. En
  `process-pending-previews.use-case.spec.ts` no hay ningún espía de `Logger` (el SLDPRT, líneas 195-206).
- **Etiqueta en un nombre** (`rules/backend-tests.md:40`): `(DD-11)` en el `it.each` de
  `QUC/confirm-document-upload.use-case.spec.ts:28`.
- Bien: formas exactas, `details`, base sin cambios tras un error y límite de 5 × 5.
- **Conteo:** 15 `it` de integración nuevos (coincide con lo pedido) y unos 95 unitarios nuevos: cerca de 86/14. Es una
  referencia, no un umbral. La columna "Real" de `tests.md:172-175` está vacía.

### 6. Escenarios

Filas en ✅ cuyo test no existe donde se cita, ni en otro archivo:

| Escenario | `tests.md` | Qué falta |
| --- | --- | --- |
| 79 | `:92` | El `it.each` de `PURCHASE_ORDER` y `QUOTE_DOCUMENT` sobre `type`. Ninguno de los dos valores aparece en los tests de `quoting` ni en `backend/test/`. El código cumple (`request-document-upload.request.dto.ts:6`) |
| 80 | `:93` | "Un archivo de cotización no es de la solicitud": no está en `QUC/confirm-document-upload.use-case.spec.ts`. El código cumple (`confirm-file-upload.use-case.ts:44`) |
| 110.a | `:123` | "Quitar un archivo no cambia su `partId`": no está en `QUC/modify-quote-item.use-case.spec.ts` |
| 95.b y 95.d | `:108` | Tres fallas y un cuarto intento exitoso; falla de infraestructura seguida de un `422`. Solo hay 95.a (`:139`) y 95.c (`:123`) |
| 23 | `:36` | Dos descargas dejan dos registros: `UC/download-file.use-case.spec.ts` prueba una sola |
| 31 | `:44` | Cada pedido firma una URL nueva con otro vencimiento: `UC/get-file-preview.use-case.spec.ts` pide una sola vez |

Citas incorrectas o cobertura parcial:

- **12 a 15** (`:25-28`): el `it.each` cubre solo `dwg`, `step` y `png`. `dxf`, `stp`, `iges`, `igs`, `stl` y `jpeg` no se
  prueban ni ahí ni en `ENT:343`.
- **101** (`:114`): el test no está en `process-pending-previews.use-case.spec.ts`. La descarga en cualquier estado la
  cubre `download-file.use-case.spec.ts:15`: corresponde citar ese.
- **36, 37 y 39** (`:49`, `:50`, `:52`): no están en `request-document-upload.int.spec.ts`, sino en
  `quoting/core/domain/document-policy.spec.ts:26` y `:37`, y en `QUC/request-document-upload.use-case.spec.ts:50`.
- **51 y 52** (`:64-65`): el test 49 no usa una solicitud cerrada. Lo cubre
  `QUC/request-document-upload.use-case.spec.ts:57`.
- **81.a** (`:94`): ningún test usa un `mimeType` que no corresponda a la extensión.

La decisión de no cubrir el 100 % (`progreso.md:77`) permite dejar escenarios sin test, pero la fila tiene que decirlo,
como 89, 91 y 92. Se resuelve agregando el test o corrigiendo la fila.

### 9. Documentación

- `docs/arquitectura/almacenamiento.md:238-240` dice, en "Lo que todavía no existe", que faltan las vistas previas, la
  impresión y la descarga y que la cola necesita su ADR. Ya existen los endpoints, la cola y ADR-017; falta solo el
  servicio de conversión. En el mismo documento faltan las claves `derivatives/<id>/…` y las vigencias de vista,
  imprimible (1 hora) y descarga (5 minutos) en la tabla `:96-103`, y el uso de `S3_ENDPOINT` para firmar las URL del
  conversor (`:118-120`, `:171`). Regla: `rules/docs.md`, "Descriptiva: se mantiene al día".
- `backend/test/README.md:77` dice que las filas de la cola se arman con `createRequestFile()` y `processingLockedAt`,
  `nextAttemptAt` y `processingAttempts`. Esa factoría no los acepta (`backend/test/shared/factories/file.factory.ts:28-36`):
  los acepta `createFile()`, que es la que usa `process-previews.int.spec.ts:139`.

## Ya registrado, a decidir antes de cerrar

- **91.e:** con la solicitud cerrada y un archivo inexistente, `confirm` responde `409` y no `404`
  (`QUC/confirm-document-upload.use-case.ts:27`). DOC-58 c lo registra y lo deja abierto, pero la DD-25
  (`progreso.md:72`) ya fijó 404 antes que 409. Falta que el desarrollador cambie la decisión o que se corrija el código.

## Observaciones (no bloquean)

- `FILE_CONVERTER_TIMEOUT_MS` admite hasta 600000 ms (`backend/src/config/env.validation.ts`), igual a los 10 minutos del
  bloqueo. ADR-017 (`:93`) pide que el bloqueo sea mayor que el tiempo del conversor: con ese máximo otra réplica puede
  retomar un archivo en curso. Además, `saveProcessing` solo exige `processedAt: null`, así que el intento viejo puede
  pisar el bloqueo del nuevo. Con el valor por defecto (2 minutos) no pasa.
- Sin `FILE_CONVERTER_URL`, un SLDPRT también queda en `PROCESSING`, aunque no necesita conversor (escenario 96). Es
  consecuencia de la decisión de `progreso.md:92`.

**Veredicto:** requiere cambios: 3 puntos (5, 6, 9)
