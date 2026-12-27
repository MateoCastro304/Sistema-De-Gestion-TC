# Escenarios — DTC-245 Archivos y previsualizaciones (CU-13, CU-14.1)

Escrito por: analista-spec · 2026-12-08 (frontend) · ampliado para el backend el 2026-12-18 · consolidado el 2026-12-18 (decisiones 1-29 del desarrollador)
HU: `docs/dominio/historias-de-usuario/sprint3/task-archivos-y-previsualizaciones.md` (task técnica; no es una HU)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes y las decisiones del desarrollador. Lo escribe solo el
> analista-spec, sin conocer el diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.
>
> **Numeración:** los ids 1 a 78 son los de la versión para el frontend (los cita `tests-front.md`) y no se
> renumeraron. Los ids 79 a 118 son la versión consolidada del backend: reemplazan a los 110 escenarios 79-188 de la
> versión larga, sin perder ninguna regla ni decisión (la tabla "Trazabilidad" al final dice dónde quedó cada id
> viejo). Un escenario con varios casos los trae en su propia tabla ("Casos del escenario N"): cada caso es un
> `it.each` con su resultado exacto. Un escenario marcado `[solo front]` no se prueba en el backend; `[front + back]`
> tiene una parte de cada lado. Un escenario no repite lo que dice otro: lo cita.
>
> Notación de origen: `T<n>` = criterio de aceptación n de la task (líneas 180-297); `C4 §3.15` = contrato
> vigente, sección 3.15; `D-xx` = decisión de §8.1; `C4 §2` = enumerados; `C4 §5.3` = catálogo de códigos;
> `ADR17` = `docs/decisiones/017-cola-y-conversor-de-vistas-previas.md` (Aceptada el 18/12/2026); `DEV` = decisión
> del desarrollador sobre el Jefe de Taller (`cotejo-jira.md`, líneas 46-54; `progreso.md:30`); `DD-<n>` = decisión
> `<n>` del desarrollador del 18/12/2026 en "Decisiones del desarrollador" de `.claude/plans/DTC-245/progreso.md`
> (DD-1 a DD-18: líneas 35-52, la duda 4 es la opción B, línea 33; DD-19 a DD-24: líneas 55-60; DD-25 a DD-29:
> líneas 62-66; el número es el de la duda del analista; la DD-25 corrige la DD-23).
>
> **Líneas del contrato:** todas las citas son de las líneas actuales de `API_CONTRACT_SPRINT_4.md` (verificadas el
> 18/12/2026, después de D-128). Ante un desfase futuro se busca por el texto o por el id de la decisión.
>
> **Decisión del desarrollador (aparta del contrato):** donde una decisión DD-n dice algo distinto de lo que dice
> o calla el contrato, el escenario lo señala con esa leyenda y la cita de ambos lados. Los textos del contrato no
> se editan: se reportan.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| Task | `task-archivos-y-previsualizaciones.md` | flujo, formatos, API, RNF, criterios 1 a 17, pendientes, fuera de alcance (líneas 316-318, desactualizadas: DOC-52) |
| Contrato vigente | `API_CONTRACT_SPRINT_4.md` §3.15, líneas 6363-6751 | recurso archivo (6445-6477), 6 endpoints, respuestas, quién accede (6482-6491) |
| Contrato | §2, líneas 325-359 | `DocumentType` (suma `PURCHASE_ORDER` y `QUOTE_DOCUMENT`, 337-338, 343-345), `FileCategory` (suma `OTHER`, 356-359) |
| Contrato | §3.12, líneas 4951-4998 | efectos del informe de la cotización: archivo `QUOTE_DOCUMENT` (4953-4954), `502 REPORT_GENERATION_FAILED` (4996-4998) |
| Contrato | §5.3 (catálogo, 7952-8024, 8042-8047), §7.3 línea 8144, §8.1 D-83 a D-95 (8430-8442), D-98, D-109 (8456), D-110 (8457), D-123 (8470), D-124 (8471), **D-128 (8475)**, P-10 (8490) | códigos, enumerados que suman valores, decisiones |
| Contrato | §3.13 (5726, 5744, 5952-5971), PATCH de ítems (6025, 6150-6152), §3.14 OT (7252-7265), §3.16 (6792, 6854, 6892-6902) | `documentIds`, `FILE_BELONGS_TO_OTHER_PART`, `documents` de la OT, documento de la orden de compra |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-13 (507-564) | formatos, 50 MB, cancelación sin registro, documentación opcional |
| Reglas | `02-reglas-de-negocio.md` RN03 (45-56), RN06 (111-119), RN47 (171-178), RN42 (472-483) | documentación, archivo a ítem, JT solo nivel (b) |
| Requerimientos | `03-requerimientos.md` RNF07 (260-267), RNF10 (287-292), RNF17 (333-338) | 50 MB, auditoría, original sin alteración |
| Estados | `06-maquinas-de-estado.md` | no define máquina para el archivo; los estados salen del contrato (`PreviewStatus`) y del ADR17 |
| Permisos | `07-matriz-rbac.md` línea 66, `Matriz de permisos.md` | "Ver o descargar planos y diseños 3D": JT, ERP, EC; `Matriz de permisos.md` no tiene fila de archivos (líneas 15-112) |
| ADR | `017-cola-y-conversor-de-vistas-previas.md` | cola en la tabla `file`, scheduler, reintentos, recuperación, SLDPRT sin vista previa; estado "Aceptada (18/12/2026)" |
| Seguimiento | `inconsistencias-documentales.md` DOC-37, DOC-38, DOC-39 (197-206), DOC-46, DOC-52 | mensajes provisorios de validación, encolado, orden de validaciones, JT |
| Decisiones | `.claude/plans/DTC-245/progreso.md` (27-66) y `cotejo-jira.md` (46-54) | decisiones del desarrollador DD-1 a DD-29 y DEV |

## Cambios respecto de la versión larga (188 escenarios)

| Qué | Detalle |
| --- | --- |
| 79-188 → 79-118 | consolidados: una matriz de acceso (103), tres escenarios de orden de validaciones (90-92), procesamiento por regla (93-102), un escenario por regla de pieza (106-111) y de `QUOTE_DOCUMENT` (115-118) |
| 1-78 | sin cambios de contenido; se actualizaron las citas de línea del contrato y las referencias cruzadas a ids de 79 en adelante (4, 7, 9, 13, 16, 24, 35, 39, 71, 75) |
| nuevos por DD-25 a DD-29 | orden de validaciones corregido (90-92, DD-25), `QUOTE_DOCUMENT` nace en `PROCESSING` con su `fileName` (115, DD-26), rechazo de `QUOTE_DOCUMENT` en la subida (79, DD-27), árbol del `PATCH` (109, DD-28), `documentIds` con `PURCHASE_ORDER` o `QUOTE_DOCUMENT` (111, DD-29) |

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | T1, C4 §3.15 | solicitud COT-123 en `PENDING`, ERP; plano `EDA-PL-1043 Eje transmisión.dwg` | `POST /quotation-requests/{requestId}/documents` con `type: DRAWING`, luego subida a S3 y `…/confirm` | el archivo aparece en `documents` de la solicitud con `status: PROCESSING` y `thumbnailUrl: null`; al terminar el worker queda `READY` con miniatura | `201` `{ file, upload }` (file `PROCESSING`, `partId: null`); confirm `200` recurso archivo; luego `GET /files/{fileId}` `200` `status: READY`, `thumbnailUrl` no nulo |
| 2 | T2, C4 §3.15 400 (6605) | grupo `DRAWING`, `fileName: "plano.doc"` | `POST …/documents` | rechazado, sin registro | `400 VALIDATION_ERROR`, `details: [{ "field": "fileName", "message": "El archivo «plano.doc» no tiene un formato permitido. Formatos admitidos: PDF, DWG o DXF." }]` |
| 3 | T3, C4 §3.15 400 (6606), RNF07 | archivo de 60 MB (62914560 bytes), `fileName: "brida.step"` | `POST …/documents` | rechazado, sin registro | `400 VALIDATION_ERROR`, `details: [{ "field": "sizeBytes", "message": "«brida.step» supera el tamaño máximo permitido: 50 MB por archivo." }]` |
| 4 | T4, C4 §3.15 confirm (6649-6650) | registro creado con `sizeBytes` X; en S3 se subió un original de otro tamaño | `POST …/confirm` | rechazado y el archivo se descarta (se eliminan el registro y el objeto de S3: ver 83) | `422 FILE_SIZE_MISMATCH` |
| 5 | T5, C4 §3.15 confirm (6645-6647) | registro creado; el original no está en S3 | `POST …/confirm` | no aparece en `documents` | `409 FILE_NOT_UPLOADED` |
| 6 | T6, D-57, D-87 `[solo front]` | el ERP cargó datos y eligió 3 archivos y cancela antes de confirmar | cancela | no se llama a ningún endpoint de la API: no hay solicitud ni registros de archivo ni objetos en S3 | sin respuesta (no hay petición) |
| 7 | T7, D-87, ADR17:20 | registro creado con `POST …/documents` y nunca confirmado | pasan 24 horas desde su creación (lo ejecuta la tarea programada de limpieza) | el backend elimina el registro (y el objeto de S3: ver 86); antes de eso nunca figuró en `documents` | sin respuesta HTTP; `GET /files/{fileId}` previo y posterior: `404 FILE_NOT_FOUND` |
| 8 | T8, C4 §3.15 | solicitud COT-123 registrada y la subida de un plano falló | el ERP repite `POST …/documents`, subida y `…/confirm` | el plano queda en la documentación de COT-123 | `201` luego `200` recurso archivo |
| 9 | T9, C4 §3.13 409 (5969-5971), D-94, DD-20 | plano `P-450 rev B Brida ciega.pdf` con `partId` de la pieza P-450 rev. B | el EC lo vincula (`documentIds`) a un ítem de otra pieza, ajeno al árbol de la pieza del archivo (raíz y componentes: regla de árbol, DD-20; lo que sí se acepta: ver 106-107) | rechazado; el ítem no se registra (más casos: 108) | `409 FILE_BELONGS_TO_OTHER_PART`, `details` sobre `documentIds` |
| 10 | T9, D-94 | el mismo archivo | el EC lo vincula a otro ítem de la misma pieza | se acepta, `partId` no cambia | éxito del endpoint de ítems (§3.13) |
| 11 | T10, C4 §3.15 tabla (6425-6431) | PDF (`REQUEST_PDF` o `DRAWING`) en `READY` | `GET /files/{fileId}/preview` | devuelve el mismo PDF | `200` `{ fileId, category: "TWO_D", previewFormat: "PDF", url, expiresAt }` |
| 12 | T10 | DWG o DXF en `READY` | `GET …/preview` | PDF generado del dibujo | `200` `category: "TWO_D"`, `previewFormat: "PDF"` |
| 13 | T10, ADR17:34 | STEP, STP, IGES o IGS en `READY` (SLDPRT: ver 96-97) | `GET …/preview` | GLB comprimido con Draco | `200` `category: "THREE_D"`, `previewFormat: "GLB"` |
| 14 | T10 | STL u OBJ en `READY` | `GET …/preview` | GLB | `200` `category: "THREE_D"`, `previewFormat: "GLB"` |
| 15 | T10 | JPG, JPEG o PNG en `READY` | `GET …/preview` | la misma imagen | `200` `category: "IMAGE"`, `previewFormat: "IMAGE"` |
| 16 | T11, C4 §3.15 (6435-6436), ADR17:91-92 | conversión fallida (falla definitiva o reintentos agotados: ver 93-95) | el worker termina | `status: NO_PREVIEW`, `thumbnailUrl: null`, error en el log del backend | `GET /files/{fileId}` `200` `status: "NO_PREVIEW"` |
| 17 | T11, C4 §3.15 (6701-6702) | archivo en `NO_PREVIEW` | `GET …/preview` | solo se puede descargar el original | `409 PREVIEW_NOT_AVAILABLE` |
| 18 | T11, C4 §3.15 download (6723-6724) | archivo en `NO_PREVIEW` | `GET …/download` | el original se descarga | `200` `{ fileId, url, expiresAt, fileName }` |
| 19 | T12, C4 §3.15 (6700) | archivo en `PROCESSING` | `GET …/preview` | la vista todavía no está lista | `409 PREVIEW_NOT_READY` |
| 20 | T13, C4 §3.15 `[front + back]` | modelo `P-4501 Camisa bomba.step` vinculado a un ítem, `READY` | `GET …/preview` (el visor 3D, la rotación y la liberación de recursos son del front) | devuelve la vista para el visor 3D | `200` `category: "THREE_D"`, `previewFormat: "GLB"`, `url` firmada de 1 hora |
| 21 | T14, RNF17, D-58 | DWG con vista PDF ya generada | `GET …/download` | la URL entrega el DWG original con su nombre original, no el PDF; vence en 5 minutos (nombre con tildes: 114) | `200` `fileName` = nombre original con extensión `.dwg`, `expiresAt` = ahora + 5 min |
| 22 | T14, D-89 | cualquier descarga pedida | `GET …/download` | queda un registro de auditoría con usuario, archivo y fecha y hora; no se expone por la API (casos: 112) | `200`; fila de auditoría creada |
| 23 | T14, D-89 | dos pedidos de descarga del mismo archivo | se piden dos veces | quedan dos registros de auditoría | `200` ambas |
| 24 | T15, C4 §3.15 (6712-6713) | modelo 3D con `hasPrintable: true` (solo con un archivo con imprimible preparado: DD-13; el ADR17 no lo genera todavía: ver 102) | `GET …/printable` | URL firmada del PDF imprimible | `200` `{ fileId, url, expiresAt }`, vence en 1 hora |
| 25 | T15, C4 §3.15 (6715-6717) | modelo 3D con `hasPrintable: false` | `GET …/printable` | el cliente imprime la vista del visor | `404 PRINTABLE_NOT_AVAILABLE` |
| 26 | T15, C4 §3.15 (6715-6717) | archivo 2D o imagen (`hasPrintable: false`) | `GET …/printable` | no tiene imprimible | `404 PRINTABLE_NOT_AVAILABLE` |
| 27 | T16, D-88, DD-1, C4 §3.15 (6489-6490) | usuario con un rol sin acceso a archivos (AT, ER Encargado de Reportes, AS) | `GET /files/{fileId}` | responde como si no existiera (matriz completa: 103) | `404 FILE_NOT_FOUND` |
| 28 | T16, D-88, DD-1 | ídem | `GET …/preview` | ídem | `404 FILE_NOT_FOUND` |
| 29 | T16, D-88, DD-1 | ídem | `GET …/printable` | ídem | `404 FILE_NOT_FOUND` |
| 30 | T16, D-88, DD-1 | ídem | `GET …/download` | ídem; no queda auditoría | `404 FILE_NOT_FOUND` |
| 31 | T17, D-84, C4 §3.15 (6479-6480) `[front + back]` | `preview` pedido hace más de una hora | se pide de nuevo (que el front no reutilice la URL anterior es del front) | la respuesta trae una URL y un `expiresAt` nuevos; nunca se reutiliza la anterior | `200` con `url` distinta y `expiresAt` posterior |
| 32 | T17, D-84 | recurso archivo pedido dos veces | `GET /files/{fileId}` dos veces | cada respuesta trae `thumbnailUrl` nueva | `200` |
| 33 | C4 §3.15 recurso (6466-6477), D-91 | archivo `READY` | `GET /files/{fileId}` | devuelve el recurso con sus 10 claves; `id` UUID; `extension` en minúsculas (aunque el nombre tenga mayúsculas) | `200` recurso archivo |
| 34 | C4 §3.15 recurso (6475) | archivo `PROCESSING` o `NO_PREVIEW` | `GET /files/{fileId}` | `thumbnailUrl: null` | `200` |
| 35 | C4 §3.15 recurso, C4 §2 (351-356) | cada extensión admitida | se registra y se consulta | `category` sale de la extensión: `pdf`, `dwg`, `dxf` → `TWO_D`; `step`, `stp`, `iges`, `igs`, `sldprt`, `stl`, `obj` → `THREE_D`; `jpg`, `jpeg`, `png` → `IMAGE`; `xlsx` → `OTHER` (solo documento de orden de compra: ver 88) | `201` `file.category` |
| 36 | T (formatos), C4 §2 (340) | extensión en mayúsculas (`PLANO.DWG`) | `POST …/documents` | se acepta (comparación sin distinguir mayúsculas) | `201` |
| 37 | T (formatos), C4 §2 (331-338) | `DRAWING` con `pdf`, `dwg`, `dxf`; `PATTERN_PHOTO` con `jpg`, `jpeg`, `png`; `MODEL_3D` con `step`, `stp`, `iges`, `igs`, `sldprt`, `stl`, `obj`; `REQUEST_PDF` con `pdf` | `POST …/documents` con cada combinación | se aceptan | `201` |
| 38 | T (formatos), C4 §2, DD-7 | extensión de otro grupo (por ejemplo `dwg` en `PATTERN_PHOTO`, `jpg` en `REQUEST_PDF`) | `POST …/documents` | rechazado; el `message` sigue el patrón del grupo `DRAWING` («El archivo «{fileName}» no tiene un formato permitido. Formatos admitidos: …») con la lista de formatos del grupo (el `message` es informativo) | `400 VALIDATION_ERROR`, `details` sobre `fileName` |
| 39 | C4 §3.15 400 (6607), DD-9 | la solicitud ya tiene un `REQUEST_PDF` confirmado | `POST …/documents` con `type: REQUEST_PDF` | rechazado (un `REQUEST_PDF` sin confirmar no cuenta: ver 87) | `400 VALIDATION_ERROR`, `details: [{ "field": "type", "message": "Se admite un solo PDF de la solicitud." }]` |
| 40 | C4 §3.15 400 (6559), RNF07 | `sizeBytes` exactamente 52428800 | `POST …/documents` | se acepta (hasta 50 MB) | `201` |
| 41 | C4 §3.15 400 (6559) | `sizeBytes` 52428801 | `POST …/documents` | rechazado | `400 VALIDATION_ERROR`, `field: "sizeBytes"` |
| 42 | C4 §3.15 400 (6559) | `sizeBytes` 0 o negativo | `POST …/documents` | rechazado (debe ser mayor a 0) | `400 VALIDATION_ERROR`, `field: "sizeBytes"` |
| 43 | C4 §3.15 400 (6557) | `fileName` vacío | `POST …/documents` | rechazado | `400 VALIDATION_ERROR`, `field: "fileName"` |
| 44 | C4 §3.15 400 (6557) | `fileName` de 256 caracteres | `POST …/documents` | rechazado (hasta 255) | `400 VALIDATION_ERROR`, `field: "fileName"` |
| 45 | C4 §3.15 400 (6608) | falta `type`, `fileName`, `mimeType` o `sizeBytes` | `POST …/documents` | rechazado | `400 VALIDATION_ERROR`, `details` con el campo faltante, `message` "Ingresá …" |
| 46 | C4 §3.15 400 (6556), C4 §2 | `type` fuera de `DocumentType` | `POST …/documents` | rechazado | `400 VALIDATION_ERROR`, `field: "type"` |
| 47 | C4 §3.15 efectos (6563-6565), D-87 | `POST …/documents` exitoso | se consulta la solicitud antes de confirmar | el archivo no aparece en `documents` de la solicitud | `GET /files/{fileId}` `404 FILE_NOT_FOUND` |
| 48 | C4 §3.15 efectos (6561-6566, 6586-6591) | `POST …/documents` exitoso | se lee `upload` | `method: "PUT"`, `url` firmada, `headers: { "Content-Type": <mimeType> }`, `expiresAt` = ahora + 30 min; el archivo queda a nombre del usuario de la sesión | `201` |
| 49 | C4 §3.15 400 (6610) | `requestId` no es un entero | `POST …/documents` | rechazado | `400 INVALID_PATH_PARAMETER` |
| 50 | C4 §3.15 404 (6612) | `requestId` inexistente | `POST …/documents` | rechazado | `404 QUOTATION_REQUEST_NOT_FOUND` |
| 51 | C4 §3.15 409 (6614-6615) | solicitud en `CONCLUDED` | `POST …/documents` | rechazado | `409 QUOTATION_REQUEST_CLOSED` |
| 52 | C4 §3.15 409 (6614-6615) | solicitud en `DISMISSED` | `POST …/documents` | rechazado | `409 QUOTATION_REQUEST_CLOSED` |
| 53 | C4 §3.15 (6539-6541) | solicitud en `PENDING` o en `IN_QUOTATION` | `POST …/documents` | se acepta | `201` |
| 54 | C4 §3.15 rol (6537), DD-1, DD-24 | usuario `EC` (rol no `ERP`) | `POST …/documents` | rechazado (la subida no es `/files/**`: DD-1 no la alcanza; DD-24 mantiene el `403` del contrato, 6537; con `JT` y el orden: 90) | `403 FORBIDDEN` |
| 55 | C4 §3.15 (6612) | sin token | `POST …/documents` | rechazado | `401 UNAUTHENTICATED` |
| 56 | C4 §3.15 confirm (6641) | `fileId` o `requestId` mal formados | `POST …/confirm` | rechazado | `400 INVALID_PATH_PARAMETER` |
| 57 | C4 §3.15 confirm (6641-6642) | `requestId` inexistente | `POST …/confirm` | rechazado | `404 QUOTATION_REQUEST_NOT_FOUND` |
| 58 | C4 §3.15 confirm (6642) | `fileId` inexistente | `POST …/confirm` | rechazado | `404 FILE_NOT_FOUND` |
| 59 | C4 §3.15 confirm (6642-6643), C4 §5.3 (8018) | `fileId` de otra solicitud | `POST …/confirm` | rechazado (`PURCHASE_ORDER` y `QUOTE_DOCUMENT`: 80) | `404 FILE_NOT_FOUND` |
| 60 | C4 §3.15 confirm (6627-6633), DD-12 | original en S3 con el tamaño declarado | `POST …/confirm` | el archivo aparece en `documents` y se encola el procesamiento; el `confirm` no espera el procesamiento y siempre responde `PROCESSING` (sigue así hasta que el worker termine: 100) | `200` recurso archivo, `status: "PROCESSING"` |
| 61 | C4 §3.15 confirm (6634-6635) | archivo ya confirmado | `POST …/confirm` otra vez | no encola otra tarea (dos a la vez: 85) | `200` con el estado actual |
| 62 | C4 §3.15 confirm (6649-6650) | original subido de más de 50 MB | `POST …/confirm` | se descarta | `422 FILE_SIZE_MISMATCH` |
| 63 | C4 §3.15 confirm (6641), DD-1, DD-24 | sin token / rol no `ERP` | `POST …/confirm` | rechazado (el `confirm` no es `/files/**`: DD-24 mantiene el `403` del contrato; orden: 91) | `401 UNAUTHENTICATED` / `403 FORBIDDEN` |
| 64 | C4 §3.15 (6528-6529), DD-8 | `fileId` no es UUID | `GET /files/{fileId}` y `/preview`, `/printable`, `/download` | rechazado; rige `6528-6529` (el texto del catálogo, `7952`, está viejo y se reporta; orden: 92) | `400 INVALID_PATH_PARAMETER` |
| 65 | C4 §3.15 GET (6662, 6696, 6715, 6749) | `fileId` inexistente | los cuatro `GET` | rechazado | `404 FILE_NOT_FOUND` |
| 66 | C4 §3.15 GET (6662-6663), D-87 | archivo cuya subida nunca se confirmó | los cuatro `GET` | no existe | `404 FILE_NOT_FOUND` |
| 67 | C4 §3.15 GET | sin token | los cuatro `GET` | rechazado | `401 UNAUTHENTICATED` |
| 68 | C4 §3.15 GET rol (6659), D-88 | usuario `ERP` | los cuatro `GET` sobre un archivo de solicitud | permitido (matriz: 103) | `200` |
| 69 | C4 §3.15 GET rol (6659), D-88 | usuario `EC` | los cuatro `GET` | permitido (matriz: 103) | `200` |
| 70 | C4 §3.15 download (6723-6724) | archivo en `PROCESSING` | `GET …/download` | el original se entrega en cualquier `status` | `200` |
| 71 | C4 §3.15 printable (6715-6717), DD-13 | archivo en `PROCESSING` (ver 102) o `NO_PREVIEW` | `GET …/printable` | en `NO_PREVIEW` no tiene imprimible; en `PROCESSING` la vista no está lista (102) | `NO_PREVIEW`: `404 PRINTABLE_NOT_AVAILABLE`; `PROCESSING`: ver 102 |
| 72 | C4 §3.15 preview (6692) | archivo `READY` | `GET …/preview` | `url` vence en 1 hora y admite `Range` | `200` `expiresAt` = ahora + 1 h |
| 73 | C4 §3.15 recurso (6477), D-94 | archivo vinculado a un ítem de la pieza 3 | `GET /files/{fileId}` | `partId: 3` | `200` |
| 74 | C4 §3.15 pieza (6412), D-94 | archivo sin pieza | el EC lo vincula a un ítem | pasa a ser de la pieza del ítem | `partId` = id de la pieza |
| 75 | C4 §3.15 pieza (6417-6418), RN47 (177), DD-21 | un ítem se elimina y su pieza no tiene otros ítems (RN47 elimina la pieza con él), y tenía archivos vinculados | se consulta el archivo | queda sin pieza: solo la eliminación de la pieza deja el `partId` en `null` (DD-21; quitar el archivo de un ítem no lo cambia: 110) | `200` `partId: null` |
| 76 | C4 §3.13 (5956), D-92 (8439), DD-5 | `documentIds` con un UUID inexistente | alta de ítem | rechazado, sin registrar ítem ni pieza (más casos: 111) | `404 FILE_NOT_FOUND` |
| 77 | D-86, T (flujo) | archivo ya subido | se sube una versión modificada | se crea otro archivo (otro `id`); el original y sus derivados no cambian | `201` con otro `file.id` |
| 78 | T (RNF17), RNF17 (333-338) | archivo subido | se descarga | el hash del descargado coincide con el del subido | descarga íntegra |

### Backend: subida, `confirm` y limpieza

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 79 | C4 §2 (338, 340-345), D-128 (8475), DD-6, DD-27 | usuario `ERP`, solicitud en `PENDING` | `POST /quotation-requests/{requestId}/documents` con un `type` que no se sube por la solicitud (casos 79) | no se sube ni se pide por esa ruta: error de validación del grupo (`type`), sin registro | `400 VALIDATION_ERROR`, `details` sobre `type` (el `message` no está definido: es informativo) |
| 80 | C4 §3.15 confirm (6642-6643), C4 §3.16 (6900-6902), D-128, DD-19 | archivo de tipo `PURCHASE_ORDER` o `QUOTE_DOCUMENT` de una cotización | `POST /quotation-requests/{requestId}/documents/{fileId}/confirm` con su `fileId` | no es un archivo de esa solicitud | `404 FILE_NOT_FOUND` |
| 81 | C4 §3.15 (6557-6559) | `ERP`, solicitud en `PENDING`; cuerpo con la variante de cada caso (casos 81) | `POST …/documents` | rige lo que dice el contrato para cada campo | según el caso |
| 82 | C4 §3.15 confirm (6645-6647) | `confirm` respondió `409 FILE_NOT_UPLOADED` | el cliente sube el original y vuelve a confirmar | el registro seguía vigente; ahora se confirma | `200` recurso archivo `PROCESSING` |
| 83 | C4 §3.15 confirm (6649-6650), C4 §5.3 (8024), DD-10 — **decisión del desarrollador (el contrato dice "se descarta")** | original subido con tamaño distinto del declarado (o de más de 50 MB: 62) | `POST …/confirm`; después `GET /files/{fileId}` y otro `confirm` | se eliminan el registro y el objeto de S3; el archivo ya no existe | `422 FILE_SIZE_MISMATCH`; luego `404 FILE_NOT_FOUND` en el `GET` y en el segundo `confirm`; el objeto de S3 ya no existe |
| 84 | DD-11, C4 §3.15 (6614-6615), C4 §5.3 (8009); `confirm` sin el 409 en `6641-6647` — **decisión del desarrollador (aparta del contrato)** | registro creado en una solicitud en `PENDING` o `IN_QUOTATION`; luego la solicitud pasa a `CONCLUDED` o `DISMISSED` (casos 84) | `POST …/confirm` | rechazado, igual que `POST …/documents`; no se descarta nada | `409 QUOTATION_REQUEST_CLOSED` |
| 85 | C4 §3.15 confirm (6634-6635), ADR17:88 | dos `confirm` simultáneos del mismo archivo | se procesan a la vez | se encola una sola tarea | `200` ambos, un solo procesamiento |
| 86 | D-87, C4 §3.15 (6401-6403, 6397-6399), C4 §3.15 (8434), DD-10 — **decisión del desarrollador (el contrato dice "elimina el registro" y no nombra S3)** | registros según el caso (casos 86) | corre la limpieza | se eliminan el registro y el objeto de S3 de lo que nunca se confirmó y superó las 24 h; lo demás no se toca | según el caso |
| 87 | C4 §3.15 (6607), T8, DD-9 | la solicitud tiene un `REQUEST_PDF` registrado pero sin confirmar | `POST …/documents` con `type: REQUEST_PDF` | no cuenta como "ya hay uno" (el confirmado sí: 39): se acepta, se puede reintentar una subida fallida | `201` |
| 88 | C4 §2 (356-359), C4 §3.15 (6432), C4 §3.16 (6892-6894) (alcance de CU-23) | documento `xlsx` (`category: OTHER`) de una orden de compra, subido y confirmado | `confirm`, luego `GET …/preview` y `GET …/download` | no se procesa: queda directamente en `NO_PREVIEW`, sin encolar; solo se descarga | confirm `200` `status: "NO_PREVIEW"`; preview `409 PREVIEW_NOT_AVAILABLE`; download `200` |
| 89 | C4 §5.3 (7954) | `accessToken` vencido | cualquier endpoint de archivos | rechazado | `401 ACCESS_TOKEN_EXPIRED` |

**Casos del escenario 79** (`it.each`; `fileName` con extensión válida del `type`)

| Caso | `type` | `fileName` | Respuesta esperada |
| --- | --- | --- | --- |
| 79.a | `PURCHASE_ORDER` (DD-6; se sube con la cotización, 3.16) | `oc.pdf` | `400 VALIDATION_ERROR`, `details` sobre `type` |
| 79.b | `QUOTE_DOCUMENT` (DD-27: igual que `PURCHASE_ORDER`; lo genera el backend, 3.12) | `informe.pdf` | `400 VALIDATION_ERROR`, `details` sobre `type` |

**Casos del escenario 81**

| Caso | Cuerpo | Entonces | Respuesta esperada |
| --- | --- | --- | --- |
| 81.a | `fileName: "plano.dwg"`, `mimeType: "text/plain"` | el `mimeType` es informativo: lo que se valida es la extensión (6558) | `201` |
| 81.b | `fileName: "plano"` (sin extensión) | la extensión tiene que ser una de las del `type` | `400 VALIDATION_ERROR`, `field: "fileName"` |
| 81.c | `fileName` de exactamente 255 caracteres con extensión válida | se acepta (límite de 43-44) | `201` |
| 81.d | `sizeBytes: 1.5` | `sizeBytes` es un entero | `400 VALIDATION_ERROR`, `field: "sizeBytes"` |
| 81.e | `sizeBytes: "abc"` | ídem | `400 VALIDATION_ERROR`, `field: "sizeBytes"` |

**Casos del escenario 84**

| Caso | Estado de la solicitud al confirmar | Respuesta esperada |
| --- | --- | --- |
| 84.a | `CONCLUDED` | `409 QUOTATION_REQUEST_CLOSED` |
| 84.b | `DISMISSED` | `409 QUOTATION_REQUEST_CLOSED` |

**Casos del escenario 86** (la limpieza elimina lo que superó las 24 h; el que no las superó se puede confirmar: DOC-39 d, `inconsistencias-documentales.md:206`)

| Caso | Dado | Respuesta esperada |
| --- | --- | --- |
| 86.a | registro sin confirmar de más de 24 h, con su objeto en S3 (T7: 7) | `GET /files/{fileId}` `404 FILE_NOT_FOUND`; el objeto de S3 ya no existe |
| 86.b | registro sin confirmar creado hace 23 h 59 min | no se elimina: el registro y el objeto existen; `GET` `404` (no está confirmado) |
| 86.c | archivo confirmado hace más de 24 h | no se elimina: la limpieza es solo de lo "nunca confirmado"; `GET /files/{fileId}` `200` |
| 86.d | registro viejo sin confirmar y otro nuevo del mismo nombre, confirmado | `documents` de la solicitud: `200`, un solo elemento (el confirmado) |

### Backend: orden de validaciones (DD-25, que corrige la DD-23; DD-17, DD-24)

El orden lo fija la DD-25 (`progreso.md:62`) y reemplaza al de la DD-23 (`progreso.md:59`). `POST …/documents` y
`POST …/confirm`: `401`, `403`, `400` de forma, `404`, `409` y, en el `confirm`, S3 (`422` por tamaño o `409
FILE_NOT_UPLOADED`). `GET /files/**`: `401`, `400` por UUID inválido, `404` (el mismo para el inexistente y para el rol
sin acceso: DD-1, DD-24) y, en `preview` y `printable`, el `409` de estado. En `POST …/documents`, además, el contenido del
cuerpo se valida antes del `404` y del `409` (DD-17, DOC-39 b, `inconsistencias-documentales.md:204`). El orden no está
en el contrato (que solo lo fija en otros endpoints, `6203`): el hueco normativo se registra. DD-24: la subida y el
`confirm` mantienen el `403` del contrato; `GET /files/**` da `404` al rol sin acceso.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 90 | DD-17, DD-24, DD-25, DOC-39 b | combinaciones de errores en el pedido de subida (casos 90) | `POST /quotation-requests/{requestId}/documents` | gana el primer error del orden: `401`, `403`, contenido (`400`), `404`, `409` | según el caso |
| 91 | DD-24, DD-25, C4 §3.15 confirm (6641-6647), C4 §3.16 | combinaciones de errores en la confirmación (casos 91) | `POST …/documents/{fileId}/confirm` | gana el primer error del orden: `401`, `403`, forma (`400`), `404`, `409` de estado, S3 | según el caso |
| 92 | DD-1, DD-24, DD-25, C4 §3.15 (6528-6529, 6700-6702) | combinaciones de errores en las lecturas (casos 92) | los cuatro `GET` (o `preview` y `printable` donde se indica) | gana el primer error del orden: `401`, forma (`400`), `404` (permiso o existencia), `409` de estado | según el caso |

**Casos del escenario 90** (`ERP` es el único rol que sube)

| Caso | Dado | Respuesta esperada |
| --- | --- | --- |
| 90.a | sin token y cuerpo inválido | `401 UNAUTHENTICATED` |
| 90.b | usuario `EC` y cuerpo inválido (`sizeBytes: 0`): el 403 sale antes que el 400 | `403 FORBIDDEN` |
| 90.c | usuario `JT` y cuerpo inválido (la subida es solo del `ERP`; los demás roles, igual) | `403 FORBIDDEN` |
| 90.d | `ERP`, cuerpo inválido y `requestId` inexistente: el contenido se valida antes del 404 | `400 VALIDATION_ERROR` |
| 90.e | `ERP`, cuerpo inválido y solicitud en `CONCLUDED`: el contenido se valida antes del 409 | `400 VALIDATION_ERROR` |
| 90.f | `ERP`, cuerpo válido y `requestId` inexistente | `404 QUOTATION_REQUEST_NOT_FOUND` |

**Casos del escenario 91**

| Caso | Dado | Respuesta esperada |
| --- | --- | --- |
| 91.a | sin token y `fileId` mal formado | `401 UNAUTHENTICATED` |
| 91.b | usuario `EC` (o `JT`) y `fileId` mal formado: el permiso antes que la forma (DD-25 corrige el orden de la DD-23) | `403 FORBIDDEN` |
| 91.c | usuario `EC` (o `JT`), rutas bien formadas y `requestId` inexistente: el permiso antes que la existencia | `403 FORBIDDEN` |
| 91.d | `ERP`, `fileId` mal formado y `requestId` inexistente: la forma antes que la existencia | `400 INVALID_PATH_PARAMETER` |
| 91.e | `ERP`, solicitud en `CONCLUDED` y `fileId` inexistente: la existencia antes que el estado | `404 FILE_NOT_FOUND` |
| 91.f | `ERP`, solicitud en `CONCLUDED` y el original ausente en S3: el estado antes que S3 | `409 QUOTATION_REQUEST_CLOSED` (no `FILE_NOT_UPLOADED`) |
| 91.g | `ERP`, solicitud en `CONCLUDED` y original con un tamaño distinto del declarado: el estado antes que el tamaño | `409 QUOTATION_REQUEST_CLOSED`; el registro y el objeto de S3 siguen existiendo (no se descarta: DD-10) |

**Casos del escenario 92** (rol sin acceso: `AT`, `ER` (Encargado de Reportes) o `AS`, con sesión válida)

| Caso | Dado | Cuando | Respuesta esperada |
| --- | --- | --- | --- |
| 92.a | sin token y `fileId` mal formado | los cuatro `GET` | `401 UNAUTHENTICATED` |
| 92.b | rol sin acceso y `fileId` mal formado: la forma antes que el permiso | los cuatro `GET` | `400 INVALID_PATH_PARAMETER` (no `404`) |
| 92.c | rol sin acceso; archivo existente en `PROCESSING`: el permiso antes que el estado | `GET …/preview` y `GET …/printable` | `404 FILE_NOT_FOUND` (no `PREVIEW_NOT_READY`) |
| 92.d | rol sin acceso; archivo existente en `NO_PREVIEW` | `GET …/preview` | `404 FILE_NOT_FOUND` (no `PREVIEW_NOT_AVAILABLE`) |

### Backend: procesamiento en segundo plano (ADR-017)

Reintentos fijados por el desarrollador (DD-12): 3 reintentos, es decir **4 intentos en total**, con esperas de 1, 5 y
15 minutos entre ellos. El ADR17 los llamaba "propuesta, a calibrar con el spike" (`017-…:92`, `:94`); la decisión
los fija como valores del escenario. Siguen como propuesta del ADR17 (no decididas): el bloqueo vencido a los 10
minutos y el sondeo cada 5 segundos.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 93 | ADR17:80, 91-92, DD-12, DD-18; C4 §3.15 (6434-6436, 6475) | archivo confirmado en `PROCESSING` y el resultado del conversor de cada caso (casos 93) | se procesa un intento | solo pasa a `READY` con miniatura, vista web y formato de vista; la falla definitiva no se reintenta; la de infraestructura sí | según el caso |
| 94 | ADR17:92, DD-12 | intento fallido por infraestructura (`5xx`, `503` o timeout) a las 10:00:00 (casos 94) | corre el scheduler antes y después de la espera | no se reintenta antes de la espera; a partir de ella se toma de nuevo; entre medio sigue `PROCESSING` | según el caso |
| 95 | ADR17:84, 91-92, DD-12 | secuencia de intentos de cada caso (casos 95) | se procesa | el desenlace de cada caso; con 4 intentos fallidos no hay más: `NO_PREVIEW` | según el caso |
| 96 | ADR17:34, 129, DD-3, DD-22; C4 §2 (336), C4 §3.15 (6429) — **decisión del desarrollador (aparta del contrato y de la task):** el contrato (`API_CONTRACT_SPRINT_4.md:336`, `6429`) y la task (`task:42`, `94`, `248`) dan a SLDPRT vista GLB y miniatura; DD-3 y ADR17:34 lo dejan sin vista previa | `.sldprt` con registro creado y original en S3 | `POST …/confirm` y, después, el primer ciclo del procesamiento | el `confirm` lo deja en `PROCESSING` (no pasa directo a `NO_PREVIEW` como `OTHER`: 88) y sigue `category: "THREE_D"`; el primer ciclo lo pasa a `NO_PREVIEW` sin llamar al conversor (0 llamadas), sin miniatura ni vista, sin reintentos; se guarda `processing_error` = «Formato sin conversor: SLDPRT» y una línea de log de nivel advertencia (no de error) | confirm `200` `status: "PROCESSING"`, `category: "THREE_D"`, `hasPrintable: false`; luego `GET` `200` `status: "NO_PREVIEW"`, `thumbnailUrl: null`; `processing_error` (columna, no expuesta por la API) = «Formato sin conversor: SLDPRT»; una línea de log `warn` |
| 97 | C4 §3.15 (6700-6702, 6715-6717, 6723-6724), DD-3, DD-13 | `.sldprt` antes y después del primer ciclo (casos 97) | `GET …/preview`, `GET …/printable` y `GET …/download` | antes: la vista no está lista; después: solo se descarga el original; el original siempre se descarga | según el caso |
| 98 | ADR17:88, 93 | archivo en `PROCESSING` con `processing_locked_at` según el caso (casos 98) | corre el scheduler | el bloqueo vencido se retoma (no queda en `PROCESSING` para siempre); el vigente no | según el caso |
| 99 | ADR17:71, 81, 88-89, C4 §3.15 (6437), D-86 | archivos y réplicas según el caso (casos 99) | corre el scheduler | la cola es "subida confirmada y vista previa en `PROCESSING`"; un archivo por vez; sin duplicados; lo ya resuelto no se regenera | según el caso |
| 100 | ADR17:81, C4 §3.15 confirm (6632-6633), DD-12 | archivo confirmado cuyo intento inmediato podría terminar en el mismo instante | `POST …/confirm` | se dispara un intento inmediato (mejor esfuerzo) que el `confirm` no espera, o lo toma el sondeo; el `confirm` responde siempre `PROCESSING`, nunca `READY` ni `NO_PREVIEW` (salvo `OTHER`: 88); el archivo termina `READY` o `NO_PREVIEW` sin otra acción del cliente | confirm `200` recurso archivo `status: "PROCESSING"`, `thumbnailUrl: null` (ver 60) |
| 101 | ADR17:185, C4 §3.15 (6700-6702), ADR17:92 | el conversor está caído y el archivo en reintentos; después, con los reintentos agotados | `GET /files/{fileId}`, `GET …/download` y `GET …/preview` | la API no se ve afectada: la descarga del original funciona; primero la vista no está lista; luego solo se descarga | durante los reintentos: `GET` `200` `status: "PROCESSING"`, `download` `200`, `preview` `409 PREVIEW_NOT_READY`; agotados: `preview` `409 PREVIEW_NOT_AVAILABLE`, `download` `200` |
| 102 | C4 §3.15 (6438-6440, 6700, 6715-6717), ADR17:32, 166, DD-13 — **decisión del desarrollador (aparta del contrato, que para `printable` solo define `PRINTABLE_NOT_AVAILABLE`)** | archivo 3D según el caso (casos 102) | `GET /files/{fileId}` y `GET …/printable` | sin imprimible no hay PDF (el ADR17 lo difiere a una fase opcional); en `PROCESSING` la vista no está lista | según el caso |

**Casos del escenario 93**

| Caso | Resultado del conversor | Respuesta esperada |
| --- | --- | --- |
| 93.a | éxito: miniatura, vista web y formato de vista; los derivados se guardan en `derivatives/{fileId}/…` y se registra `processed_at` | `GET` `200` `status: "READY"`, `thumbnailUrl` no nulo; `preview` `200` con `previewFormat` |
| 93.b | `422` (formato sin pipeline o archivo corrupto): falla definitiva; el error queda en `processing_error` y en el log; no se reintenta | `GET` `200` `status: "NO_PREVIEW"`, `thumbnailUrl: null` |
| 93.c | modelo 3D devuelto con vista GLB pero sin miniatura (DD-18: el plan B del ADR17:174, ícono con visor, queda fuera) | `GET` `200` `status: "NO_PREVIEW"`, `thumbnailUrl: null`; `preview` `409 PREVIEW_NOT_AVAILABLE` |
| 93.d | `5xx`, `503` o timeout en el primer intento: falla de infraestructura, se reintenta (94) | `GET` `200` `status: "PROCESSING"`, `thumbnailUrl: null` |

**Casos del escenario 94** (el scheduler corre dos veces por caso: antes y después de la espera; entre medio `GET` `200` `status: "PROCESSING"`)

| Caso | Dado | Respuesta esperada |
| --- | --- | --- |
| 94.a | primer intento fallido a las 10:00:00; scheduler a las 10:00:30 y a las 10:01:00 | a las 10:00:30 no se toma; desde las 10:01:00 se toma de nuevo (segundo intento): el conversor se llamó una vez antes y otra desde las 10:01 |
| 94.b | segundo intento fallido; scheduler antes y después de 5 minutos | no se toma antes de 5 minutos; después sí (tercer intento) |
| 94.c | tercer intento fallido; scheduler antes y después de 15 minutos | no se toma antes de 15 minutos; después sí (cuarto y último intento) |

**Casos del escenario 95**

| Caso | Secuencia de intentos | Respuesta esperada |
| --- | --- | --- |
| 95.a | los cuatro intentos fallan por infraestructura | no hay más: `NO_PREVIEW`, error en `processing_error` y en el log; el conversor se llamó 4 veces; el scheduler ya no lo toma; `GET` `200` `status: "NO_PREVIEW"`, `thumbnailUrl: null`; `preview` `409 PREVIEW_NOT_AVAILABLE` |
| 95.b | tres fallos de infraestructura y el cuarto intento exitoso | `READY` con miniatura, vista web y formato de vista; `GET` `200` `status: "READY"`, `thumbnailUrl` no nulo |
| 95.c | un fallo de infraestructura y un reintento exitoso (una vez ya hubo derivados): los derivados se guardan en las mismas claves, sobrescriben y no se duplican | `GET` `200` `status: "READY"` |
| 95.d | primer intento fallido por infraestructura y segundo con `422` del conversor | falla definitiva: `NO_PREVIEW` de inmediato, sin usar los intentos restantes; conversor llamado 2 veces; `GET` `200` `status: "NO_PREVIEW"` |

**Casos del escenario 97**

| Caso | Momento | `preview` | `printable` | `download` |
| --- | --- | --- | --- | --- |
| 97.a | `.sldprt` antes del primer ciclo (`PROCESSING`) | `409 PREVIEW_NOT_READY` | `409 PREVIEW_NOT_READY` (102) | `200` |
| 97.b | `.sldprt` después del primer ciclo (`NO_PREVIEW`) | `409 PREVIEW_NOT_AVAILABLE` | `404 PRINTABLE_NOT_AVAILABLE` | `200` |

**Casos del escenario 98**

| Caso | `processing_locked_at` | Respuesta esperada |
| --- | --- | --- |
| 98.a | vencido (propuesta del ADR17: 10 minutos), por ejemplo tras un reinicio del backend a mitad de una conversión | se vuelve a tomar; termina `READY` o `NO_PREVIEW` |
| 98.b | aún no vencido | no se vuelve a tomar; sin cambio de estado |

**Casos del escenario 99**

| Caso | Dado | Respuesta esperada |
| --- | --- | --- |
| 99.a | un archivo sin confirmar en `PROCESSING` y otro confirmado en `PROCESSING` | solo el confirmado cambia de estado |
| 99.b | varios archivos confirmados pendientes | toma un archivo por vez; las ejecuciones no se superponen: un solo archivo en conversión a la vez |
| 99.c | dos réplicas del backend y un archivo pendiente; las dos corren el caso de uso a la vez | un solo procesamiento: el archivo se procesa una vez |
| 99.d | archivo en `NO_PREVIEW` o `READY` | no se vuelve a procesar: los derivados no se regeneran; sin cambio |

**Casos del escenario 102**

| Caso | Dado | Respuesta esperada |
| --- | --- | --- |
| 102.a | modelo 3D procesado con éxito, sin imprimible (hasta que exista la fase opcional del ADR17; `hasPrintable: true` solo con un fixture con imprimible: 24) | `GET /files/{fileId}` `200` `hasPrintable: false`; `GET …/printable` `404 PRINTABLE_NOT_AVAILABLE` |
| 102.b | archivo 3D en `PROCESSING` (DD-13) | `GET …/printable` `409 PREVIEW_NOT_READY` (código de `6700`) |
| 102.c | archivo 3D en `NO_PREVIEW` (71) | `GET …/printable` `404 PRINTABLE_NOT_AVAILABLE` |

### Backend: acceso por rol

El Jefe de Taller (`JT`) accede solo a los archivos de planos o relacionados con el trabajo: `DRAWING`, `MODEL_3D` y
`PATTERN_PHOTO` vinculados al ítem de una orden de trabajo o a sus componentes, en todos los niveles (D-110, D-123,
DEV, DD-2). Nada comercial: ni `REQUEST_PDF` (nota de pedido), ni `PURCHASE_ORDER` (orden de compra), ni
`QUOTE_DOCUMENT` (documento de la cotización). Sin restricción por estado de la OT: solo por vínculo a una OT
(DD-14). **Decisión del desarrollador (aparta del contrato):** `API_CONTRACT_SPRINT_4.md:6482-6491` y `7252-7265` no
filtran por tipo y `5726`, `5744` admiten archivos "de cualquier grupo"; DD-2 los restringe (`progreso.md:37`; la
DD-29, `progreso.md:66`, deja fuera de `documentIds` a `PURCHASE_ORDER` y `QUOTE_DOCUMENT`: 111). **Excepción:
`QUOTE_DOCUMENT` ya está en el contrato** (`6490-6491`, D-128 en `8475`: lo ven `ERP` y `EC`, el `JT` no): no aparta del
contrato.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 103 | D-88, D-110, D-123, D-128, DD-1, DD-2, DD-14, DD-15, DD-19, DEV, `Matriz de permisos.md` (8), C4 §3.15 (6482-6491) | un archivo `READY` sin imprimible, y un usuario con el rol, el `type` y el vínculo de cada caso (casos 103) | los cuatro `GET` (`/files/{fileId}`, `…/preview`, `…/printable`, `…/download`) | la matriz de abajo: **permitido** o **denegado** | permitido: `200` en `/files/{fileId}`, `preview` y `download`, y `404 PRINTABLE_NOT_AVAILABLE` en `printable` (el fixture no tiene imprimible: 26); denegado: `404 FILE_NOT_FOUND` en los cuatro, y en `download` no queda auditoría (112) |
| 104 | T16, D-88, D-128, DD-19 | un archivo existente sin acceso para el usuario y un `fileId` inexistente (casos 104) | los cuatro `GET` con cada uno | respuestas indistinguibles: mismo `statusCode`, `error` y `code` | `404 Not Found` `FILE_NOT_FOUND` en ambos |
| 105 | D-123, C4 §3.14 (7252-7265), DD-2 — **decisión del desarrollador (aparta del contrato, `7252-7265`, `5726`, `5744`)** | ítem de una OT con vinculados un `DRAWING`, un `MODEL_3D`, un `PATTERN_PHOTO` y un `REQUEST_PDF` (la solicitud de origen) | `GET` del detalle de la OT; después, `GET /files/{fileId}` del `JT` para cada archivo de `documents` | `documents` lista el plano, el 3D y la foto (con su `componentPath`); no lista el `REQUEST_PDF`, ni un `PURCHASE_ORDER`, ni un `QUOTE_DOCUMENT`; todo lo que figura es legible por el `JT` | `200`; `documents` sin esos tipos; `200` en cada `GET /files/{fileId}` |

**Casos del escenario 103** (`ERP` = Encargado de Recepción; `ER` = Encargado de Reportes)

| Caso | Rol | `type` y vínculo | Resultado | Viene de |
| --- | --- | --- | --- | --- |
| 103.a | `ERP` | `REQUEST_PDF`, `DRAWING`, `PATTERN_PHOTO` o `MODEL_3D` de una solicitud | permitido | 68 |
| 103.b | `EC` | ídem | permitido | 69 |
| 103.c | `ERP` o `EC` | `PURCHASE_ORDER` confirmado, ya usado por una orden de compra | permitido | 121 (DD-15) |
| 103.d | `ERP` o `EC` | `PURCHASE_ORDER` confirmado y todavía sin usar por ninguna orden (el contrato calla: `6854`) | permitido: lo ven aunque no aparezca en la cotización | 145 (DD-15) |
| 103.e | `ERP` o `EC` | `QUOTE_DOCUMENT` de una cotización | permitido | 167-168 (D-128) |
| 103.f | `JT` | `DRAWING` vinculado al ítem de una OT | permitido | 110 (D-110, D-123) |
| 103.g | `JT` | `MODEL_3D` o `PATTERN_PHOTO` vinculado al ítem de una OT: es de planos o relacionado con el trabajo | permitido | 111 (DEV, DD-2) |
| 103.h | `JT` | archivo permitido vinculado solo a un componente de segundo nivel o más profundo del ítem de la OT | permitido | 112 (D-123) |
| 103.i | `JT` | `DRAWING` vinculado a la OT en cada estado (finalizada, entregada, facturada, cancelada o en curso) | permitido en todos: el acceso depende solo del vínculo a una OT | 143 (DD-14) |
| 103.j | `JT` | `DRAWING`, `MODEL_3D` o `PATTERN_PHOTO` de una solicitud sin vínculo al ítem de ninguna OT (por ejemplo, cotización sin adjudicar) | denegado | 113 (D-110, C4 §5.3 8046-8047) |
| 103.k | `JT` | `REQUEST_PDF` (nota de pedido), aunque esté vinculado a un ítem de una OT — **aparta del contrato** (`6482-6491`, `7252-7265`) | denegado | 114 (DEV, DD-2) |
| 103.l | `JT` | `PURCHASE_ORDER` (orden de compra), usado por una orden o todavía sin usar (C4 §3.16 `6792`, `6854`) — **aparta del contrato** | denegado | 115, 144 (DEV, DD-2, DD-15) |
| 103.m | `JT` | `QUOTE_DOCUMENT` de una cotización, con o sin OT adjudicada (en el contrato: `6490-6491`) | denegado | 169 (D-128, DD-19) |
| 103.n | `AT`, `ER` o `AS` con sesión válida | cualquier `type` (incluido `QUOTE_DOCUMENT`) de un archivo existente y confirmado | denegado | 119, 170 (D-88, DD-1) |
| 103.o | roles `JT` y `EC` | archivo de una solicitud sin OT: los permisos son la suma de los roles, lo ve como `EC` | permitido | 117 |
| 103.p | roles `JT` y `EC` | `QUOTE_DOCUMENT` | permitido | 171 |

**Casos del escenario 104**

| Caso | Archivo existente sin acceso | Respuesta esperada |
| --- | --- | --- |
| 104.a | cualquier archivo, usuario `AT`, `ER` o `AS` | `404 Not Found` `FILE_NOT_FOUND`, igual que con un `fileId` inexistente |
| 104.b | `QUOTE_DOCUMENT`, usuario `JT` | ídem |

### Backend: archivo y pieza

Regla para vincular un archivo a un ítem (DD-4, opción B, `progreso.md:33`; DD-20, `progreso.md:56`; DD-28,
`progreso.md:65`): un archivo se vincula a un ítem si **no tiene pieza**, si es **de la pieza del ítem** o si su pieza
es **del mismo árbol** (el ítem raíz y todos sus componentes, en cualquier nivel); de una pieza **ajena al árbol**,
`409 FILE_BELONGS_TO_OTHER_PART` con `details` sobre `documentIds`. El `partId` del archivo no cambia al vincularlo en
esos casos; un archivo sin pieza que vinculan el conjunto y un componente en la misma alta queda con la pieza del
conjunto. La regla rige también en el `PATCH`, sobre el árbol que resulta del `PATCH`. **Decisión del desarrollador
(aparta del contrato):** D-94 (`API_CONTRACT_SPRINT_4.md:8441`), `6414` y `5969-5971` rechazan todo archivo de otra
pieza; la excepción está en `5744` y en RN47 (`02-reglas-de-negocio.md:176`), y la regla de árbol no está escrita en el
contrato.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 106 | DD-4, DD-20, C4 §3.13 (5744), RN47 (176), C4 §3.15 (6412) | archivos sin pieza o de la pieza del ítem, vinculados por un conjunto y por componentes (casos 106) | alta de ítem (o `PATCH` donde se indica) | se acepta; `partId` según el caso | éxito del endpoint de ítems (§3.13); `GET /files/{fileId}` `partId` según el caso |
| 107 | DD-20, C4 §3.15 (6414) | conjunto raíz (pieza A) con componentes y subcomponentes; archivos de otro nivel del mismo árbol (casos 107) | alta o `PATCH` del ítem raíz | se acepta: son del mismo árbol; `partId` no cambia | éxito del endpoint de ítems; `GET /files/{fileId}` `partId` sin cambio |
| 108 | C4 §3.13 (5969-5971), C4 §3.15 (6414), D-94, D-124 (8471), C4 §5.3 (8021), DD-20 | archivo cuya pieza es ajena al árbol del ítem que lo vincula (casos 108) | alta o `PATCH` del ítem | rechazado; el pedido rechazado no registra el ítem ni la pieza ni cambia el `partId` | `409 FILE_BELONGS_TO_OTHER_PART`, `details` sobre `documentIds` |
| 109 | DD-28, DD-20, D-124 (8471) | `PATCH` del ítem que quita o agrega componentes y a la vez vincula archivos (casos 109) | `PATCH /quotations/{quotationId}/items/{itemId}` | la regla se evalúa sobre el árbol que resulta del `PATCH`: un componente que se quita en el mismo `PATCH` no cuenta y uno nuevo sí | según el caso |
| 110 | D-86, DD-16, DD-21, C4 §3.15 (6409-6418), RN47 (177) | archivos de la pieza 3 y operaciones que los desvinculan (casos 110) | `PATCH` del ítem | quitar un archivo (o un componente) de un ítem no cambia su `partId`: solo la eliminación de la pieza lo deja en `null` (75) | según el caso |
| 111 | C4 §3.13 (5726, 5744, 5952, 5956), C4 §5.3 (8018), D-87, DD-5, DD-29 | alta de ítem con un `documentIds` según el caso (casos 111) | alta de ítem | `documentIds` solo acepta archivos confirmados de la solicitud, de sus cuatro grupos; el pedido rechazado no registra ítem ni pieza | según el caso |

**Casos del escenario 106**

| Caso | Dado | Respuesta esperada |
| --- | --- | --- |
| 106.a | archivo sin pieza; un componente (con su propia pieza) lo vincula por primera vez (74) | pasa a ser de la pieza del componente (la primera pieza); `partId` = pieza del componente |
| 106.b | archivo sin pieza; el conjunto y su componente (cada uno con su pieza) lo vinculan en la misma alta | los archivos quedan con la pieza del conjunto, que es la primera; `partId` = pieza del conjunto |
| 106.c | ídem 106.b en un `PATCH` del ítem raíz | `partId` = pieza del conjunto |
| 106.d | un componente (con su propia pieza) vincula los mismos archivos que el conjunto (RN47, `5744`) en la misma alta | se acepta; `partId` de la primera pieza (la del conjunto) |
| 106.e | archivo ya vinculado por un componente hermano; otro componente del mismo conjunto lo vincula | se acepta; `partId` no cambia (el de la primera pieza) |

**Casos del escenario 107** (árbol: conjunto raíz A; componentes B y D de primer nivel; subcomponente C bajo B)

| Caso | Archivo y quién lo vincula | Respuesta esperada |
| --- | --- | --- |
| 107.a | archivo con `partId` = B, vinculado al componente; el conjunto raíz lo vincula en el `PATCH` (sentido inverso) | se acepta; `partId` = B |
| 107.b | archivo con `partId` = A; el subcomponente C lo vincula (nieto frente al abuelo) | se acepta; `partId` = A |
| 107.c | archivo con `partId` = D; el subcomponente C lo vincula (nieto frente al tío) | se acepta; `partId` = D |
| 107.d | archivo con `partId` = A; `PATCH` del ítem raíz con el componente (con `id`) que lo agrega en su `documentIds` | se acepta (rige también en el `PATCH`); `partId` = A |

**Casos del escenario 108**

| Caso | Dado | Cuando | Respuesta esperada |
| --- | --- | --- | --- |
| 108.a | archivo de la pieza A; ítem de la pieza B, B no es del árbol de A (ejemplo del plano `P-450 rev B Brida ciega.pdf`: 9) | alta del ítem de la pieza B con el archivo en `documentIds` | `409`; `GET /files/{fileId}` `partId` = A |
| 108.b | archivo de una pieza ajena al árbol (de otro ítem de la cotización o de otra cotización) | un componente del conjunto lo vincula en el alta | `409`; el ítem y la pieza no se registran |
| 108.c | archivo de la pieza A | `PATCH` de un ítem de la pieza B (B no es del árbol de A) con ese archivo en `documentIds` | `409` |
| 108.d | archivo con `partId` = X, ajena al árbol; el ítem tiene el componente (con `id`) | `PATCH` con el componente y el archivo en su `documentIds` | `409`; el `PATCH` no cambia nada del ítem ni de la pieza; `GET /files/{fileId}` `partId` = X |
| 108.e | `documentIds` con un archivo sin pieza y otro de otra pieza | alta o `PATCH` del ítem | `409`; el archivo sin pieza sigue con `partId: null` (`GET /files/{fileId}`) y no se registra ítem ni pieza |

**Casos del escenario 109** (DD-28; ver también 108.d)

| Caso | Dado | Respuesta esperada |
| --- | --- | --- |
| 109.a | archivo con `partId` = B (la pieza B tiene otros ítems); el `PATCH` quita el componente de B (falta en `components`) y, en el mismo `PATCH`, otro componente del ítem vincula ese archivo | `409 FILE_BELONGS_TO_OTHER_PART`: B ya no es del árbol |
| 109.b | archivo con `partId` = X; el `PATCH` agrega un componente nuevo que usa la pieza X (`EXISTING`) y, en el mismo `PATCH`, el conjunto vincula ese archivo | se acepta: X es del árbol que resulta; `partId` = X |

**Casos del escenario 110**

| Caso | Dado | Respuesta esperada |
| --- | --- | --- |
| 110.a | archivo de la pieza 3 vinculado a un ítem; un `PATCH` lo quita de `documentIds` (la pieza sigue con otros ítems) | `GET /files/{fileId}` `200` `partId: 3` |
| 110.b | el archivo de 110.a, ya sin vínculo; el EC lo vincula a un ítem de una pieza ajena al árbol | `409 FILE_BELONGS_TO_OTHER_PART`, `details` sobre `documentIds`; `partId: 3` |
| 110.c | un componente con archivos falta en `components` de un `PATCH` (se elimina con sus subcomponentes) y su pieza tiene otros ítems | `GET /files/{fileId}` `200`, `partId` sin cambio (solo se desasocia al eliminarse la pieza: 75) |

**Casos del escenario 111**

| Caso | `documentIds` | Respuesta esperada |
| --- | --- | --- |
| 111.a | UUID inexistente (76) | `404 FILE_NOT_FOUND` |
| 111.b | archivo registrado pero sin confirmar (DD-5) | `404 FILE_NOT_FOUND` |
| 111.c | archivo de otra solicitud (el contrato lo trata como validación: `5952`) | `400 VALIDATION_ERROR`, `details` sobre `documentIds` |
| 111.d | archivo `PURCHASE_ORDER` confirmado (DD-29: no es de los cuatro grupos de la solicitud) | `404 FILE_NOT_FOUND` |
| 111.e | archivo `QUOTE_DOCUMENT` (DD-29) | `404 FILE_NOT_FOUND` |

### Backend: auditoría, URLs y descarga

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 112 | D-89, D-110, C4 §3.15 (6728-6730) | pedidos de descarga según el caso (casos 112) | `GET …/download` | queda un registro de auditoría solo cuando la descarga se concede; el registro no se expone por la API | según el caso |
| 113 | C4 §3.15 recurso (6475), D-84 | archivo `READY` | `GET /files/{fileId}` | `thumbnailUrl` vence en 1 hora (los demás vencimientos: 21, 24, 48, 72; que cada pedido trae una URL nueva: 31, 32) | `200`; URL con vencimiento de 3600 s |
| 114 | C4 §3.15 download (6741, 6745), RNF17 | archivo `Eje transmisión.dwg` con vista PDF | `GET …/download` | la URL apunta al original, descarga con `Content-Disposition: attachment` y su nombre original (tildes incluidas); no al derivado | `200` `fileName: "Eje transmisión.dwg"`; `url` de la clave `…/original` |

**Casos del escenario 112**

| Caso | Dado | Respuesta esperada |
| --- | --- | --- |
| 112.a | descarga exitosa de un `ERP`, `EC` o `JT` con acceso (dos pedidos: dos registros: 22, 23) | `200`; fila de auditoría con usuario, archivo y fecha y hora |
| 112.b | `fileId` mal formado | `400 INVALID_PATH_PARAMETER`; sin fila |
| 112.c | sin token | `401 UNAUTHENTICATED`; sin fila |
| 112.d | `fileId` inexistente, o archivo sin acceso para el rol (`AT`, `ER`, `AS` o `JT` sin vínculo) | `404 FILE_NOT_FOUND`; sin fila (30) |
| 112.e | cualquier descarga: la respuesta | trae solo `fileId`, `url`, `expiresAt` y `fileName`; ningún endpoint de archivos expone el registro |

### `QUOTE_DOCUMENT`: documento de la cotización (D-128, DD-19, DD-26)

`QUOTE_DOCUMENT` es un `DocumentType` del contrato (`API_CONTRACT_SPRINT_4.md:338`, `343-345`): el informe de la
cotización guardado como un archivo `pdf`, asociado a la cotización, uno por cada informe generado, que genera el
backend (`4953-4955`, `8475`). Lo ven y lo descargan `ERP` y `EC` por `/files`; el `JT` y los demás roles reciben `404
FILE_NOT_FOUND` (`6490-6491`, D-128; `progreso.md:55`): matriz de acceso en 103. No se pide por `POST …/documents` (79)
ni se confirma por la solicitud (80). DD-26 (`progreso.md:63`): el archivo generado nace confirmado y en `PROCESSING` y
entra a la misma cola que cualquier PDF; su `fileName` es el del informe.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 115 | C4 §3.12 (4953-4954, 4972), D-128 (8475), DD-19, DD-26 `[efecto de CU-20 sobre `/files`]` | cotización emitida (no `DRAFT`), usuario `EC` | `POST /quotations/{quotationId}/report` con los datos válidos del informe; después `GET /files/{fileId}` (`ERP` o `EC`) del archivo generado | el backend arma el PDF y guarda un archivo `QUOTE_DOCUMENT` asociado a la cotización; la respuesta del informe no cambia y la cotización no cambia; el archivo nace confirmado (existe para `/files`) y en `PROCESSING`, entra a la cola y, cuando la cola lo procesa, queda `READY` con miniatura | informe `200` `{ fileName, url, expiresAt }`; archivo con `type: "QUOTE_DOCUMENT"`, `extension: "pdf"`, `category: "TWO_D"`, `partId: null`, `hasPrintable: false`, `fileName: "Cotización <número> - Tornería Castro.pdf"`; `GET` `200` `status: "PROCESSING"` y luego `"READY"` con `thumbnailUrl` no nulo (`preview` `409 PREVIEW_NOT_READY` mientras tanto) |
| 116 | C4 §3.12 (4955), D-128 (8475) | cotización emitida con un informe ya generado | se pide el informe una segunda vez | cada pedido genera un PDF nuevo y un archivo nuevo: uno por cada informe generado; no se reutiliza el anterior | `200` ambos; dos archivos `QUOTE_DOCUMENT` con `id` distintos |
| 117 | C4 §3.12 (4996-4998), D-128 | el servicio de PDF no puede generar el informe | `POST /quotations/{quotationId}/report` | no se guardó ningún cambio: no queda archivo `QUOTE_DOCUMENT` registrado | `502 REPORT_GENERATION_FAILED`; sin archivo nuevo |
| 118 | C4 §3.15 (6659, 6490-6491), D-128, DD-19 | usuario `ERP` o `EC`; archivo `QUOTE_DOCUMENT` generado y `READY` | los cuatro `GET` | lo ve y lo descarga: el recurso trae las 10 claves, `type: "QUOTE_DOCUMENT"`, `category: "TWO_D"`, `extension: "pdf"`; no tiene imprimible; la descarga deja auditoría (112.a) | `200` en `/files/{fileId}`, `preview` (`category: "TWO_D"`, `previewFormat: "PDF"`) y `download`; `printable` `404 PRINTABLE_NOT_AVAILABLE` (26) |

## Trazabilidad: id de la versión larga (188) → id nuevo

Los ids 1-78 no cambian. Un id viejo repartido en varios casos figura con el caso.

| Id viejo | Id nuevo | | Id viejo | Id nuevo | | Id viejo | Id nuevo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 79 | 79 (79.a) | | 111 | 103.g | | 143 | 103.i |
| 80 | 80 | | 112 | 103.h | | 144 | 103.l |
| 81 | 82 | | 113 | 103.j | | 145 | 103.d |
| 82 | 83 | | 114 | 103.k | | 146 | 106.b |
| 83 | 85 | | 115 | 103.l | | 147 | 106.e |
| 84 | 86.b | | 116 | 112.a | | 148 | 106.a |
| 85 | 86.c | | 117 | 103.o | | 149 | 108.b |
| 86 | 86.d | | 118 | 90.c | | 150 | 110.a |
| 87 | 81.a | | 119 | 103.n | | 151 | 111.b |
| 88 | 81.b | | 120 | 104.a | | 152 | 84.a |
| 89 | 81.c | | 121 | 103.c | | 153 | 84.b |
| 90 | 81.d, 81.e | | 122 | 105 | | 154 | 86.a |
| 91 | 89 | | 123 | 108.c | | 155 | 83 |
| 92 | 88 | | 124 | 108.e | | 156 | 83 |
| 93 | 96 | | 125 | 106.d | | 157 | 87 |
| 94 | 93.a | | 126 | 111.c | | 158 | 102.b |
| 95 | 100 | | 127 | 112.e | | 159 | 90.b |
| 96 | 99.a | | 128 | 112.b, 112.c, 112.d | | 160 | 90.d |
| 97 | 99.b | | 129 | 113 | | 161 | 90.e |
| 98 | 99.c | | 130 | 114 | | 162 | 79 (79.b) |
| 99 | 93.b | | 131 | 94.a | | 163 | 80 |
| 100 | 93.d | | 132 | 94.b | | 164 | 115 |
| 101 | 94 | | 133 | 94.c | | 165 | 116 |
| 102 | 95.a | | 134 | 95.a | | 166 | 117 |
| 103 | 95.c | | 135 | 95.b | | 167 | 118, 103.e |
| 104 | 98.a | | 136 | 95.d | | 168 | 118, 103.e |
| 105 | 98.b | | 137 | 100 | | 169 | 103.m |
| 106 | 101 | | 138 | 96 | | 170 | 103.n |
| 107 | 101 | | 139 | 96 | | 171 | 103.p |
| 108 | 99.d | | 140 | 97 | | 172 | 104.b |
| 109 | 102.a | | 141 | 93.c | | 173 | 107.a |
| 110 | 103.f | | 142 | 105 | | 174 | 107.b |
| 175 | 107.c | | 179 | 110.b | | 183 | 91.c |
| 176 | 107.d | | 180 | 110.c | | 184 | 91.e |
| 177 | 108.d | | 181 | 96 | | 185 | 91.f |
| 178 | 106.c | | 182 | 91.b | | 186 | 91.g |
| 187 | 92.b | | 188 | 92.c, 92.d | | | |

Nuevos (sin id viejo): 91.a, 91.d, 90.a, 90.f, 92.a (casos del orden, DD-25); 109.a y 109.b (DD-28); 111.d y 111.e (DD-29); el estado inicial `PROCESSING` y el `fileName` del 115 (DD-26).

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
| 401 | Unauthorized | ACCESS_TOKEN_EXPIRED | — | |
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
| 502 | Bad Gateway | REPORT_GENERATION_FAILED | — | solo en el informe de la cotización (escenario 117) |

Los textos de `error` salen de la convención general del contrato (§5.2; no repetidos en §3.15); los `code` y status, de §3.15 y §5.3. El `details` solo aparece en los `400` de validación y en los `409` de unicidad; en los demás errores de archivos se omite.

## Forma del recurso de éxito

Recurso archivo, claves ordenadas alfabéticamente: `[category, extension, fileName, hasPrintable, id, partId, sizeBytes, status, thumbnailUrl, type]`

`POST …/documents` (201): `{ file: <recurso archivo>, upload: { expiresAt, headers, method, url } }`.
`GET …/preview` (200): `[category, expiresAt, fileId, previewFormat, url]`.
`GET …/printable` (200): `[expiresAt, fileId, url]`.
`GET …/download` (200): `[expiresAt, fileId, fileName, url]`.
`POST …/confirm` (200): recurso archivo.
`documents` del detalle de una OT: recurso archivo con `componentPath` (String[]) (7252-7259); sin `REQUEST_PDF`, `PURCHASE_ORDER` ni `QUOTE_DOCUMENT` (DD-2, escenario 105).
`type` del recurso archivo: `REQUEST_PDF`, `DRAWING`, `PATTERN_PHOTO`, `MODEL_3D`, `PURCHASE_ORDER` o `QUOTE_DOCUMENT` (`6469`).

## Permisos

- Subida y confirmación: `ERP`. Para otro rol: `403 FORBIDDEN` (el contrato, `6537` y `6623`; no son `/files/**`; DD-24; escenarios 54, 63, 90, 91).
- Lectura (`/files/{fileId}` y subrutas): `ERP` o `EC` (también para `PURCHASE_ORDER` y `QUOTE_DOCUMENT`); `JT`, solo para los archivos `DRAWING`, `MODEL_3D` y `PATTERN_PHOTO` vinculados al ítem de una OT y a sus componentes, en cualquier estado de la OT (DD-2, DD-14). Nada comercial: ni `REQUEST_PDF`, ni `PURCHASE_ORDER`, ni `QUOTE_DOCUMENT` (este último, ya en el contrato: `6490-6491`, D-128). Matriz completa: escenario 103.
- Denegados en `/files/**`: `404 FILE_NOT_FOUND` (DD-1, DD-24). `ERP` permitido; `ER` (Encargado de Reportes), `AT` y `AS` denegados. Escenarios 27 a 30, 103, 104.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: vencimientos de URLs firmadas: subida 30 min, miniatura/vista/imprimible 1 h, descarga 5 min; limpieza de registros sin confirmar: se eliminan los que superaron las 24 h desde la creación (DD-10).
- Reintentos (DD-12): 4 intentos en total (3 reintentos), con esperas de 1, 5 y 15 minutos; el `confirm` no espera y responde `PROCESSING`.
- ADR17 (propuestas a calibrar, sin decisión del desarrollador): sondeo cada 5 s; bloqueo vencido a los 10 minutos; un archivo por vez.
- SLDPRT (DD-22): `processing_error` fijo «Formato sin conversor: SLDPRT»; log de nivel advertencia.
- `QUOTE_DOCUMENT` (D-128, DD-26): extensión `pdf`; uno por informe generado; lo genera el backend; nace confirmado y en `PROCESSING`; `fileName` «Cotización <número> - Tornería Castro.pdf».
- Otros: tope por archivo 52.428.800 bytes; `fileName` hasta 255 caracteres; `id` de archivo UUID; `requestId` entero; claves de derivados `derivatives/{fileId}/…`.

## Dudas e inconsistencias

### Resueltas (dudas 1 a 29)

Todas resueltas por el desarrollador el 18/12/2026 (`progreso.md:33-66`). Las fuentes que chocaban figuran en el escenario que se indica.

| Duda | Decisión | Escenario |
| --- | --- | --- |
| 1. 403 o 404 para el rol sin acceso | DD-1: `404 FILE_NOT_FOUND` en todo `/files/**`; `ERP` permitido; `ER` denegado | 27-30, 103, 104 |
| 2. Qué `DocumentType` lee el `JT` | DD-2 (aparta del contrato): `DRAWING`, `MODEL_3D` y `PATTERN_PHOTO` vinculados a una OT; no `REQUEST_PDF`, `PURCHASE_ORDER` ni `QUOTE_DOCUMENT`; la OT no los lista | 103, 105 |
| 3. SLDPRT | DD-3 (aparta del contrato y de la task): `PROCESSING` al confirmar y `NO_PREVIEW` en el primer ciclo, sin conversor | 96, 97 |
| 4. Archivo de una pieza frente a componentes | DD-4 (opción B, aparta del contrato): excepción al conjunto | 106 |
| 5. `documentIds` inexistente o sin confirmar | DD-5: `404 FILE_NOT_FOUND` | 76, 111 |
| 6. `PURCHASE_ORDER` en la subida | DD-6: `400 VALIDATION_ERROR` sobre `type` | 79 |
| 7. `message` de formato de los demás grupos | DD-7: patrón del grupo `DRAWING` con su lista | 38 |
| 8. UUID inválido | DD-8: `INVALID_PATH_PARAMETER` (`6528-6529`); el catálogo `7952` se reporta | 64, 92 |
| 9. Segundo `REQUEST_PDF` | DD-9: el sin confirmar no cuenta | 39, 87 |
| 10. Descarte y limpieza de 24 h | DD-10: se borran el registro y el objeto de S3; luego `404` | 83, 86 |
| 11. `confirm` con la solicitud cerrada | DD-11 (aparta del contrato): `409 QUOTATION_REQUEST_CLOSED` | 84 |
| 12. Intentos y respuesta del `confirm` | DD-12: 4 intentos, 1/5/15 min; el `confirm` responde `PROCESSING` | 60, 93-95, 100 |
| 13. `printable` en `PROCESSING` o `NO_PREVIEW` | DD-13 (aparta del contrato): `409 PREVIEW_NOT_READY` / `404 PRINTABLE_NOT_AVAILABLE` | 24, 71, 102 |
| 14. Alcance del `JT` | DD-14: sin restricción por estado de la OT | 103.i |
| 15. `PURCHASE_ORDER` sin usar | DD-15: lo ven `ERP` y `EC`, nunca el `JT` | 103.c, 103.d, 103.l |
| 16. Pieza al quitar un archivo | DD-16: `partId` no se desasocia (D-86) | 110 |
| 17. Orden de validaciones del alta | DD-17: DOC-39 b | 90 |
| 18. Plan B de la miniatura 3D | DD-18: `NO_PREVIEW`; el plan B queda fuera | 93.c |
| 19. Qué es `QUOTE_DOCUMENT` | DD-19: `DocumentType` propio (D-128); lo ven `ERP` y `EC` | 79, 80, 103, 115-118 |
| 20. Casos límite de la excepción al conjunto | DD-20: regla de árbol, también en el `PATCH` | 106-108 |
| 21. `partId` y pieza eliminada | DD-21: solo la eliminación de la pieza lo deja en `null` | 75, 110 |
| 22. `processing_error` del SLDPRT | DD-22: texto fijo y log de advertencia | 96 |
| 23. Orden de `confirm` y `GET` | DD-23, corregida por la 25 | 90-92 |
| 24. Alcance de DD-1 sobre subida y `confirm` | DD-24: `403` en la subida y el `confirm`, `404` en `GET /files/**` | 54, 63, 90-92 |
| 25. Orden del `400` frente al `403` | DD-25: `POST` (subida y `confirm`): `401`, `403`, `400`, `404`, `409`, S3; `GET`: `401`, `400`, `404` | 90-92 |
| 26. Estado inicial del `QUOTE_DOCUMENT` | DD-26: nace confirmado y en `PROCESSING`, misma cola; `fileName` del informe | 115 |
| 27. `QUOTE_DOCUMENT` en la subida | DD-27: `400 VALIDATION_ERROR` sobre `type`, como `PURCHASE_ORDER` | 79 |
| 28. Árbol del `PATCH` | DD-28: el árbol que resulta; el componente que se quita no cuenta y el nuevo sí | 109 |
| 29. `documentIds` con `PURCHASE_ORDER` o `QUOTE_DOCUMENT` | DD-29: `404 FILE_NOT_FOUND` | 111 |

### Nuevas

Ninguna.

### A registrar (no son dudas: ya decididas)

- `API_CONTRACT_SPRINT_4.md:5952` (tabla de `400` de ítems) lista «no existe o no está confirmado» junto a «no es de la solicitud» para `documentIds`; `5956` y `8018` dan `404 FILE_NOT_FOUND` al inexistente y al sin confirmar, y la DD-5 resolvió el `404` (escenario 111). Solo hay que corregir el texto del contrato.
