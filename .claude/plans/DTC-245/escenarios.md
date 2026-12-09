# Escenarios — DTC-245 Archivos y previsualizaciones (CU-13, CU-14.1)

Escrito por: analista-spec · 2026-12-08
HU: `docs/dominio/historias-de-usuario/sprint3/task-archivos-y-previsualizaciones.md` (task técnica; no es una HU)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.
> Notación de origen: `T<n>` = criterio de aceptación n de la task (líneas 180-297); `C §3.15` = contrato,
> sección 3.15 (líneas 5299-5671); `D-xx` = decisión de §8.1 (líneas 6426-6466); `§2` = enumerados (líneas 282-325);
> `§5.3` = catálogo de códigos (líneas 6077-6149).

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| Task | `task-archivos-y-previsualizaciones.md` | flujo, formatos, API, RNF, criterios 1 a 17, pendientes, fuera de alcance |
| Contrato | `API_CONTRACT_SPRINT_3.md` §3.15, líneas 5299-5671 | recurso archivo, 6 endpoints, respuestas y códigos |
| Contrato | §2, líneas 282-325 | `DocumentType`, `FileCategory`, `PreviewStatus`, `PreviewFormat` |
| Contrato | §5.3, líneas 6077-6149 | catálogo de códigos de los archivos |
| Contrato | §8.1, D-57 a D-59, D-83 a D-95 (6426-6464) | decisiones |
| Contrato | §3.13, líneas 4960-4976 | `FILE_BELONGS_TO_OTHER_PART` y `FILE_NOT_FOUND` en ítems |
| Seguimiento | `inconsistencias-documentales.md` DOC-21, DOC-22 | ya resueltas (D-59, D-57/D-87) |

No se leyeron CU/RN/máquinas de estado/matrices RBAC: la task y el contrato son las fuentes pedidas.

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | T1, C §3.15 | solicitud COT-123 en `PENDING`, ERP; plano `EDA-PL-1043 Eje transmisión.dwg` | `POST /quotation-requests/{requestId}/documents` con `type: DRAWING`, luego subida a S3 y `…/confirm` | el archivo aparece en `documents` de la solicitud con `status: PROCESSING` y `thumbnailUrl: null`; al terminar el worker queda `READY` con miniatura | `201` `{ file, upload }` (file `PROCESSING`, `partId: null`); confirm `200` recurso archivo; luego `GET /files/{fileId}` `200` `status: READY`, `thumbnailUrl` no nulo |
| 2 | T2, C §3.15 400 | grupo `DRAWING`, `fileName: "plano.doc"` | `POST …/documents` | rechazado, sin registro | `400 VALIDATION_ERROR`, `details: [{ "field": "fileName", "message": "El archivo «plano.doc» no tiene un formato permitido. Formatos admitidos: PDF, DWG o DXF." }]` |
| 3 | T3, C §3.15 400, RNF07 | archivo de 60 MB (62914560 bytes), `fileName: "brida.step"` | `POST …/documents` | rechazado, sin registro | `400 VALIDATION_ERROR`, `details: [{ "field": "sizeBytes", "message": "«brida.step» supera el tamaño máximo permitido: 50 MB por archivo." }]` |
| 4 | T4, C §3.15 confirm | registro creado con `sizeBytes` X; en S3 se subió un original de otro tamaño | `POST …/confirm` | rechazado y el archivo se descarta | `422 FILE_SIZE_MISMATCH` |
| 5 | T5, C §3.15 confirm | registro creado; el original no está en S3 | `POST …/confirm` | no aparece en `documents` | `409 FILE_NOT_UPLOADED` |
| 6 | T6, D-57, D-87 | el ERP cargó datos y eligió 3 archivos y cancela antes de confirmar | cancela | no se llama a ningún endpoint de la API: no hay solicitud ni registros de archivo ni objetos en S3 | sin respuesta (no hay petición) |
| 7 | T7, D-87 | registro creado con `POST …/documents` y nunca confirmado | pasan 24 horas desde su creación | el backend elimina el registro; antes de eso nunca figuró en `documents` | sin respuesta HTTP; `GET /files/{fileId}` previo y posterior: `404 FILE_NOT_FOUND` |
| 8 | T8, C §3.15 | solicitud COT-123 registrada y la subida de un plano falló | el ERP repite `POST …/documents`, subida y `…/confirm` | el plano queda en la documentación de COT-123 | `201` luego `200` recurso archivo |
| 9 | T9, C §3.13 409, D-94 | plano `P-450 rev B Brida ciega.pdf` con `partId` de la pieza P-450 rev. B | el EC lo vincula (`documentIds`) a un ítem de otra pieza | rechazado; el ítem no se registra | `409 FILE_BELONGS_TO_OTHER_PART`, `details` sobre `documentIds` |
| 10 | T9, D-94 | el mismo archivo | el EC lo vincula a otro ítem de la misma pieza | se acepta, `partId` no cambia | éxito del endpoint de ítems (§3.13) |
| 11 | T10, C §3.15 tabla | PDF (`REQUEST_PDF` o `DRAWING`) en `READY` | `GET /files/{fileId}/preview` | devuelve el mismo PDF | `200` `{ fileId, category: "TWO_D", previewFormat: "PDF", url, expiresAt }` |
| 12 | T10 | DWG o DXF en `READY` | `GET …/preview` | PDF generado del dibujo | `200` `category: "TWO_D"`, `previewFormat: "PDF"` |
| 13 | T10 | STEP, STP, IGES, IGS o SLDPRT en `READY` | `GET …/preview` | GLB comprimido con Draco | `200` `category: "THREE_D"`, `previewFormat: "GLB"` |
| 14 | T10 | STL u OBJ en `READY` | `GET …/preview` | GLB | `200` `category: "THREE_D"`, `previewFormat: "GLB"` |
| 15 | T10 | JPG, JPEG o PNG en `READY` | `GET …/preview` | la misma imagen | `200` `category: "IMAGE"`, `previewFormat: "IMAGE"` |
| 16 | T11, C §3.15 | conversión fallida | el worker termina | `status: NO_PREVIEW`, `thumbnailUrl: null`, error en el log del backend | `GET /files/{fileId}` `200` `status: "NO_PREVIEW"` |
| 17 | T11, C §3.15 | archivo en `NO_PREVIEW` | `GET …/preview` | solo se puede descargar el original | `409 PREVIEW_NOT_AVAILABLE` |
| 18 | T11, C §3.15 download | archivo en `NO_PREVIEW` | `GET …/download` | el original se descarga | `200` `{ fileId, url, expiresAt, fileName }` |
| 19 | T12, C §3.15 | archivo en `PROCESSING` | `GET …/preview` | la vista todavía no está lista | `409 PREVIEW_NOT_READY` |
| 20 | T13, C §3.15 | modelo `P-4501 Camisa bomba.step` vinculado a un ítem, `READY` | `GET …/preview` | devuelve la vista para el visor 3D | `200` `category: "THREE_D"`, `previewFormat: "GLB"`, `url` firmada de 1 hora |
| 21 | T14, RNF17, D-58 | DWG con vista PDF ya generada | `GET …/download` | la URL entrega el DWG original con su nombre original, no el PDF; vence en 5 minutos | `200` `fileName` = nombre original con extensión `.dwg`, `expiresAt` = ahora + 5 min |
| 22 | T14, D-89 | cualquier descarga pedida | `GET …/download` | queda un registro de auditoría con usuario, archivo y fecha y hora; no se expone por la API | `200`; fila de auditoría creada |
| 23 | T14, D-89 | dos pedidos de descarga del mismo archivo | se piden dos veces | quedan dos registros de auditoría | `200` ambas |
| 24 | T15, C §3.15 | modelo 3D con `hasPrintable: true` | `GET …/printable` | URL firmada del PDF imprimible | `200` `{ fileId, url, expiresAt }`, vence en 1 hora |
| 25 | T15, C §3.15 | modelo 3D con `hasPrintable: false` | `GET …/printable` | el cliente imprime la vista del visor | `404 PRINTABLE_NOT_AVAILABLE` |
| 26 | T15, C §3.15 | archivo 2D o imagen (`hasPrintable: false`) | `GET …/printable` | no tiene imprimible | `404 PRINTABLE_NOT_AVAILABLE` |
| 27 | T16, D-88 | usuario sin rol `ERP` ni `EC` (por ejemplo Jefe de Taller) | `GET /files/{fileId}` | responde como si no existiera | `404 FILE_NOT_FOUND` |
| 28 | T16, D-88 | ídem | `GET …/preview` | ídem | `404 FILE_NOT_FOUND` |
| 29 | T16, D-88 | ídem | `GET …/printable` | ídem | `404 FILE_NOT_FOUND` |
| 30 | T16, D-88 | ídem | `GET …/download` | ídem; no queda auditoría | `404 FILE_NOT_FOUND` |
| 31 | T17, D-84, C §3.15 | `preview` pedido hace más de una hora | se pide de nuevo | la respuesta trae una URL y un `expiresAt` nuevos; nunca se reutiliza la anterior | `200` con `url` distinta y `expiresAt` posterior |
| 32 | T17, D-84 | recurso archivo pedido dos veces | `GET /files/{fileId}` dos veces | cada respuesta trae `thumbnailUrl` nueva | `200` |
| 33 | C §3.15 recurso, D-91 | archivo `READY` | `GET /files/{fileId}` | devuelve el recurso con sus 10 claves; `id` UUID; `extension` en minúsculas (aunque el nombre tenga mayúsculas) | `200` recurso archivo |
| 34 | C §3.15 recurso | archivo `PROCESSING` o `NO_PREVIEW` | `GET /files/{fileId}` | `thumbnailUrl: null` | `200` |
| 35 | C §3.15 recurso, §2 | cada extensión admitida | se registra y se consulta | `category` sale de la extensión: `pdf`, `dwg`, `dxf` → `TWO_D`; `step`, `stp`, `iges`, `igs`, `sldprt`, `stl`, `obj` → `THREE_D`; `jpg`, `jpeg`, `png` → `IMAGE` | `201` `file.category` |
| 36 | T (formatos), §2 | extensión en mayúsculas (`PLANO.DWG`) | `POST …/documents` | se acepta (comparación sin distinguir mayúsculas) | `201` |
| 37 | T (formatos), §2 | `DRAWING` con `pdf`, `dwg`, `dxf`; `PATTERN_PHOTO` con `jpg`, `jpeg`, `png`; `MODEL_3D` con `step`, `stp`, `iges`, `igs`, `sldprt`, `stl`, `obj`; `REQUEST_PDF` con `pdf` | `POST …/documents` con cada combinación | se aceptan | `201` |
| 38 | T (formatos), §2 | extensión de otro grupo (por ejemplo `dwg` en `PATTERN_PHOTO`, `jpg` en `REQUEST_PDF`) | `POST …/documents` | rechazado | `400 VALIDATION_ERROR`, `details` sobre `fileName` (texto del message por grupo: ver dudas) |
| 39 | C §3.15 400 | la solicitud ya tiene un `REQUEST_PDF` | `POST …/documents` con `type: REQUEST_PDF` | rechazado | `400 VALIDATION_ERROR`, `details: [{ "field": "type", "message": "Se admite un solo PDF de la solicitud." }]` |
| 40 | C §3.15 400, RNF07 | `sizeBytes` exactamente 52428800 | `POST …/documents` | se acepta (hasta 50 MB) | `201` |
| 41 | C §3.15 400 | `sizeBytes` 52428801 | `POST …/documents` | rechazado | `400 VALIDATION_ERROR`, `field: "sizeBytes"` |
| 42 | C §3.15 400 | `sizeBytes` 0 o negativo | `POST …/documents` | rechazado (debe ser mayor a 0) | `400 VALIDATION_ERROR`, `field: "sizeBytes"` |
| 43 | C §3.15 400 | `fileName` vacío | `POST …/documents` | rechazado | `400 VALIDATION_ERROR`, `field: "fileName"` |
| 44 | C §3.15 400 | `fileName` de 256 caracteres | `POST …/documents` | rechazado (hasta 255) | `400 VALIDATION_ERROR`, `field: "fileName"` |
| 45 | C §3.15 400 | falta `type`, `fileName`, `mimeType` o `sizeBytes` | `POST …/documents` | rechazado | `400 VALIDATION_ERROR`, `details` con el campo faltante, `message` "Ingresá …" |
| 46 | C §3.15 400, §2 | `type` fuera de `DocumentType` | `POST …/documents` | rechazado | `400 VALIDATION_ERROR`, `field: "type"` |
| 47 | C §3.15 efectos, D-87 | `POST …/documents` exitoso | se consulta la solicitud antes de confirmar | el archivo no aparece en `documents` de la solicitud | `GET /files/{fileId}` `404 FILE_NOT_FOUND` |
| 48 | C §3.15 efectos | `POST …/documents` exitoso | se lee `upload` | `method: "PUT"`, `url` firmada, `headers: { "Content-Type": <mimeType> }`, `expiresAt` = ahora + 30 min; el archivo queda a nombre del usuario de la sesión | `201` |
| 49 | C §3.15 400 | `requestId` no es un entero | `POST …/documents` | rechazado | `400 INVALID_PATH_PARAMETER` |
| 50 | C §3.15 404 | `requestId` inexistente | `POST …/documents` | rechazado | `404 QUOTATION_REQUEST_NOT_FOUND` |
| 51 | C §3.15 409 | solicitud en `CONCLUDED` | `POST …/documents` | rechazado | `409 QUOTATION_REQUEST_CLOSED` |
| 52 | C §3.15 409 | solicitud en `DISMISSED` | `POST …/documents` | rechazado | `409 QUOTATION_REQUEST_CLOSED` |
| 53 | C §3.15 | solicitud en `PENDING` o en `IN_QUOTATION` | `POST …/documents` | se acepta | `201` |
| 54 | C §3.15 rol | usuario `EC` (rol no `ERP`) | `POST …/documents` | rechazado | `403 FORBIDDEN` (ver duda sobre 403 vs 404) |
| 55 | C §3.15 | sin token | `POST …/documents` | rechazado | `401 UNAUTHENTICATED` |
| 56 | C §3.15 confirm | `fileId` o `requestId` mal formados | `POST …/confirm` | rechazado | `400 INVALID_PATH_PARAMETER` |
| 57 | C §3.15 confirm | `requestId` inexistente | `POST …/confirm` | rechazado | `404 QUOTATION_REQUEST_NOT_FOUND` |
| 58 | C §3.15 confirm | `fileId` inexistente | `POST …/confirm` | rechazado | `404 FILE_NOT_FOUND` |
| 59 | C §3.15 confirm, §5.3 | `fileId` de otra solicitud | `POST …/confirm` | rechazado | `404 FILE_NOT_FOUND` |
| 60 | C §3.15 confirm | original en S3 con el tamaño declarado | `POST …/confirm` | el archivo aparece en `documents` y se encola el procesamiento; sigue `PROCESSING` hasta que el worker termine | `200` recurso archivo, `status: "PROCESSING"` |
| 61 | C §3.15 confirm | archivo ya confirmado | `POST …/confirm` otra vez | no encola otra tarea | `200` con el estado actual |
| 62 | C §3.15 confirm | original subido de más de 50 MB | `POST …/confirm` | se descarta | `422 FILE_SIZE_MISMATCH` |
| 63 | C §3.15 confirm | sin token / rol no `ERP` | `POST …/confirm` | rechazado | `401 UNAUTHENTICATED` / `403 FORBIDDEN` |
| 64 | C §3.15 GET | `fileId` no es UUID | `GET /files/{fileId}` y `/preview`, `/printable`, `/download` | rechazado | `400 INVALID_PATH_PARAMETER` |
| 65 | C §3.15 GET | `fileId` inexistente | los cuatro `GET` | rechazado | `404 FILE_NOT_FOUND` |
| 66 | C §3.15 GET, D-87 | archivo cuya subida nunca se confirmó | los cuatro `GET` | no existe | `404 FILE_NOT_FOUND` |
| 67 | C §3.15 GET | sin token | los cuatro `GET` | rechazado | `401 UNAUTHENTICATED` |
| 68 | C §3.15 GET rol | usuario `ERP` | los cuatro `GET` sobre un archivo de solicitud | permitido | `200` |
| 69 | C §3.15 GET rol | usuario `EC` | los cuatro `GET` | permitido | `200` |
| 70 | C §3.15 download | archivo en `PROCESSING` | `GET …/download` | el original se entrega en cualquier `status` | `200` |
| 71 | C §3.15 printable | archivo en `PROCESSING` o `NO_PREVIEW` | `GET …/printable` | no tiene imprimible | `404 PRINTABLE_NOT_AVAILABLE` |
| 72 | C §3.15 preview | archivo `READY` | `GET …/preview` | `url` vence en 1 hora y admite `Range` | `200` `expiresAt` = ahora + 1 h |
| 73 | C §3.15 recurso, D-94 | archivo vinculado a un ítem de la pieza 3 | `GET /files/{fileId}` | `partId: 3` | `200` |
| 74 | C §3.15 pieza, D-94 | archivo sin pieza | el EC lo vincula a un ítem | pasa a ser de la pieza del ítem | `partId` = id de la pieza |
| 75 | C §3.15 pieza (RN47) | pieza eliminada | se consulta el archivo | queda sin pieza | `partId: null` |
| 76 | C §3.13, D-92 | `documentIds` con un UUID inexistente | alta de ítem | rechazado, sin registrar ítem ni pieza | `404 FILE_NOT_FOUND` |
| 77 | D-86, T (flujo) | archivo ya subido | se sube una versión modificada | se crea otro archivo (otro `id`); el original y sus derivados no cambian | `201` con otro `file.id` |
| 78 | T (RNF17) | archivo subido | se descarga | el hash del descargado coincide con el del subido | descarga íntegra |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 201 | — | — | — | — (`POST …/documents`: `{ file, upload }`) |
| 200 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "fileName", "message": "El archivo «plano.doc» no tiene un formato permitido. Formatos admitidos: PDF, DWG o DXF." }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "sizeBytes", "message": "«brida.step» supera el tamaño máximo permitido: 50 MB por archivo." }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "type", "message": "Se admite un solo PDF de la solicitud." }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "<campo>", "message": "Ingresá …" }]` | |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_REQUEST_NOT_FOUND | — | |
| 404 | Not Found | FILE_NOT_FOUND | — | |
| 404 | Not Found | PRINTABLE_NOT_AVAILABLE | — | |
| 409 | Conflict | QUOTATION_REQUEST_CLOSED | — | |
| 409 | Conflict | FILE_NOT_UPLOADED | — | |
| 409 | Conflict | PREVIEW_NOT_READY | — | |
| 409 | Conflict | PREVIEW_NOT_AVAILABLE | — | |
| 409 | Conflict | FILE_BELONGS_TO_OTHER_PART | sobre `documentIds` (contenido exacto no definido) | "El archivo «P-450 rev B Brida ciega.pdf» ya es de la pieza P-450 rev. B: no se puede vincular a otra." |
| 422 | Unprocessable Content | FILE_SIZE_MISMATCH | — | |

Los textos de `error` salen de la convención general del contrato (no repetidos en §3.15); los `code` y status, de §3.15 y §5.3.

## Forma del recurso de éxito

Recurso archivo, claves ordenadas alfabéticamente: `[category, extension, fileName, hasPrintable, id, partId, sizeBytes, status, thumbnailUrl, type]`

`POST …/documents` (201): `{ file: <recurso archivo>, upload: { expiresAt, headers, method, url } }`.
`GET …/preview` (200): `[category, expiresAt, fileId, previewFormat, url]`.
`GET …/printable` (200): `[expiresAt, fileId, url]`.
`GET …/download` (200): `[expiresAt, fileId, fileName, url]`.
`POST …/confirm` (200): recurso archivo.

## Permisos

- Subida y confirmación: `ERP`.
- Lectura (`/files/{fileId}` y subrutas): `ERP` o `EC`.
- Denegados: ver duda 1 (la task y D-88 dicen `404 FILE_NOT_FOUND` en lecturas; el contrato lista además `403`).
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: vencimientos de URLs firmadas: subida 30 min, miniatura/vista/imprimible 1 h, descarga 5 min; limpieza de registros sin confirmar: 24 h desde la creación.
- Otros: tope por archivo 52.428.800 bytes; `fileName` hasta 255 caracteres; `id` de archivo UUID; `requestId` entero.

## Dudas e inconsistencias

Decisión del desarrollador (2026-12-08): ninguna afecta al frontend; quedan para que las resuelva la parte del backend de DTC-245.

1. 403 o 404 para el rol no autorizado — `task:287-291` (criterio 16) y D-88 (`contrato:6457`, `5411-5413`) dicen que cualquier otro usuario recibe `404 FILE_NOT_FOUND`; §3.15 lista además `403` en los cuatro `GET /files/...` (`contrato:5583-5584`, `5617`, `5637`, `5670`) y en confirm (`5563`). Los escenarios 27-30 siguen 404; los 54 y 63 siguen 403. Falta definir qué recibe un EC en `POST …/documents` y `…/confirm`, y un rol no autorizado en los `GET`.
2. `INVALID_PATH_PARAMETER` — el catálogo dice "identificador de la ruta que no es un entero" (`contrato:6077`), pero `{fileId}` es un UUID (`contrato:5450-5451`). Falta saber si el catálogo cubre también el UUID inválido.
3. Texto del `message` de formato no permitido para los otros grupos — `task:193` y `contrato:5527` dan solo el de `DRAWING` ("Formatos admitidos: PDF, DWG o DXF."). Faltan los de `REQUEST_PDF`, `PATTERN_PHOTO` y `MODEL_3D`. Afecta el escenario 38.
4. Segundo PDF de la solicitud — `contrato:5529` y `task:39` no dicen si un `REQUEST_PDF` registrado pero sin confirmar cuenta como "ya hay uno". Si cuenta, el reintento de una subida fallida del PDF (T8) quedaría bloqueado.
5. `FILE_BELONGS_TO_OTHER_PART` — el contrato dice `details` "sobre `documentIds`" (`contrato:4973`, `6146`) pero no define el `field` exacto (`documentIds` o `documentIds[0]`). El criterio 9 de la task solo dice "lo rechaza", sin código.
6. Tamaño distinto del declarado — `task:208` dice "rechaza y descarta" sin código; el contrato da `422 FILE_SIZE_MISMATCH` (`contrato:5571`). No define qué responde un segundo `confirm` ni un `GET` sobre el archivo ya descartado (se asume `404 FILE_NOT_FOUND`).
7. `printable` y `preview` con el archivo en `PROCESSING` o `NO_PREVIEW` — para `/printable` el contrato solo define `PRINTABLE_NOT_AVAILABLE` por `hasPrintable: false` (`contrato:5637-5639`). El escenario 71 lo asume, pero no está escrito.
8. Orden de validaciones en `POST …/documents` y `…/confirm` — el contrato no lo fija (solo lo hace para ítems, `contrato:5139`). Por ejemplo, un body inválido sobre una solicitud cerrada: ¿400 o 409?
9. Cola, worker y conversores — los escenarios 1, 7 y 11-16 dependen de ellos y siguen sin ADR (`task:301-308`, P-09). SLDPRT puede quedar en `NO_PREVIEW` sin conversor (P-10). Los plazos de URL y las 24 h están "a validar" (P-06; `task:309-310`; D-84 y D-87, `contrato:6453`, `6456`). Escenario 7: no se define quién ejecuta la limpieza ni cómo se prueba.
10. Cobertura — T6 (cancelar el alta), T13 (visor 3D y liberación de recursos de three.js) y T17 (el frontend no reutiliza URLs) son de frontend. Del lado del backend solo quedan "no hay llamadas ni registros" (escenario 6) y "cada respuesta trae URLs nuevas" (31-32).
11. Archivo cuyo worker nunca responde — `PreviewStatus` define `NO_PREVIEW` como "la conversión falló" (`contrato:315`); no define el estado de un archivo cuyo worker nunca responde (queda en `PROCESSING`).
