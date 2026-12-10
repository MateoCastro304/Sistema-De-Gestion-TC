# Escenarios — HU-13 Registrar Solicitud de Cotización

Escrito por: analista-spec · 2026-12-07 (dudas 1, 3, 11 y escenario 112: `progreso.md` L97-102; concurrencia y `code` del 500: L104-107; revisión del paso 1: L84-95; aprobación del plan: L79-82; revisión del plan: L73-77; tercera ronda de decisiones: L65-72; la segunda, L56-64; la primera, L42-55)
HU: `docs/dominio/historias-de-usuario/sprint3/hu-13-registrar-solicitud-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-13-….md` L11-135 (escenarios 1-17), L137-158 (datos y formatos) | escenarios 1…17. La HU no tiene secciones "Reglas del contrato" ni "Fuera de alcance" |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-13 L320-377 | pasos 1-18, A1-A8, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN01 L25-34, RN03 L44-55, RN45 L57-73, RN48 L75-82 | |
| Máquina de estados | `06-maquinas-de-estado.md` §2 T1 L98 (solo transición de alta; T2-T7 son de otras HU) | alta → `Pendiente` |
| Permisos | `07-matriz-rbac.md` L35; `Matriz de permisos.md` L50, L100 | CU-13 solo ERP; lectura ERP + EC |
| Contrato | `API_CONTRACT_SPRINT_3.md` §3.11 L3265-3629; §3.15 L4980-5243; enums L229-296; catálogo de errores L5724-5765, L5779, L5793-5815, L5836-5837; RBAC L5479-5521; convenciones L5538-5539; D-57 L6091, D-59, D-60 L6094, D-66 L6100, D-79 L6113, D-84, D-87 L6121, D-88; P-06 L6140; impacto en backend L6200-6205 | endpoints, campos, errores, subidas sin confirmar |
| ADR | `015-archivos-de-cotizacion.md` L46 | la limpieza a las 24 h es una tarea programada de `files` |
| Arquitectura | `backend.md` L393 | ningún repositorio hace borrado físico (excepción de Apr. 1, ampliada por RP1) |
| Task de archivos | `task-archivos-y-previsualizaciones.md` L1-11 (DTC-245), L73-75, escenarios 7 y 8 (L224-235), L309-310 | DTC-245 queda con visualización, previsualización, impresión y descarga auditada (R3-6); subida sin confirmar y reintento |
| Inconsistencias | `inconsistencias-documentales.md` DOC-21 (L151-153), DOC-22 (L155-159) | ya registradas; no son dudas |
| Decisiones | `progreso.md` L42-55 (1.ª ronda), L56-64 (2.ª ronda), L65-72 (3.ª ronda), L73-78 (revisión del plan), L79-83 (aprobación del plan), L84-95 (revisión del paso 1), L97-102 (aprobación del paso 3), L104-107 (aprobación de los pasos 3 y 4) | cambios marcados «Dec. N» (1.ª), «Dec. N-2» (2.ª), «R3-N» (3.ª), «Rev. 3» (revisión del plan, punto 3), «Apr. N» (aprobación del plan, punto N), «RP1» (revisión del paso 1, punto 3), «P3-N» (aprobación del paso 3, punto N, L98-101) o «P4-N» (aprobación de los pasos 3 y 4, punto N, L105-106) |

## Alcance de HU-13 (R3-6, Rev. 3)

HU-13 incluye `POST /quotation-requests/{requestId}/documents` y `POST …/documents/{fileId}/confirm`, la asociación de documentos a la solicitud, el reintento de subidas fallidas y que la solicitud siga `PENDING` si una subida falla. Incluye también la limpieza automática de las subidas sin confirmar de 24 h o más, registro y objeto en S3 (D-87; Rev. 3, `progreso.md` L76). Fuera de HU-13 (DTC-245): `GET /files/{fileId}`, `/preview`, `/printable`, `/download`; no tienen escenarios.

Endpoints alcanzados por la HU (contrato L35, L123-128): `POST /quotation-requests`, `GET /quotation-assignees`, `GET /quotation-requests`, `GET /quotation-requests/{requestId}`, `POST /quotation-requests/{requestId}/documents`, `POST …/documents/{fileId}/confirm`.

**Excepción de borrado físico (Apr. 1, `progreso.md` L80; ampliada por RP1, L88):** solo para (a) archivos nunca confirmados de 24 h o más, (b) los descartados por `FILE_SIZE_MISMATCH` y (c) el `REQUEST_PDF` pendiente con URL vencida que se reemplaza, aunque tenga menos de 24 h; en todos, objeto en S3 y registro. No habilita borrado físico general (`backend.md` L393).

## Orden de evaluación (Dec. 1-2; R3-4; Apr. 3; P3-4)

1. Autenticación (`401`) → 2. Autorización por rol (`403`) → 3. Validación de datos y formatos (`400`) → 4. Reglas de negocio (`404`/`409`/`422`).
Dentro del alta, el orden de Dec. 1: presencia y formato (incluye ids no numéricos) → fábrica y encargado cliente → EC → documentación. Gana el primer error.
Dentro de `POST …/documents` (R3-4): datos y archivos (`400`) → existencia de la solicitud (`404`) → estado (`409 QUOTATION_REQUEST_CLOSED`). **Criterio acordado, pendiente de formalizar en el contrato** (N8).
Precisiones (Apr. 3, `progreso.md` L82): un id de ruta inválido gana sobre un body inválido (`400 INVALID_PATH_PARAMETER`); la solicitud inexistente gana sobre el PDF duplicado (`404`). Y la solicitud cerrada también gana sobre el PDF duplicado (`409`, P3-4, L101).

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; CU-13 p.17; RN03; T1 | ERP autenticado; encargado cliente activo de fábrica activa; EC activo | `POST /quotation-requests` con `factoryId` (String), `managerId` (String), `requestDate` (hoy), `customerReference`, `description`, `assigneeId` | Solicitud registrada en `PENDING`, asignada al EC, con número correlativo; `documents: []`, `quotations: []`, `dismissal: null`; no se crea ninguna cotización | `201` recurso solicitud |
| 2 | HU esc. 1; contrato L3439; Dec. 5-2 | Idem 1 | Se registra | `manager` y `factory` traen datos vigentes del encargado y de la fábrica (la fábrica es la del encargado); `assignee` = `id`, `firstName`, `lastName` | `201`, `factory.id` y `manager.id` String, `factory.id` = `factoryId` enviado |
| 3 | HU esc. 1 / CU-13 p.17 | Idem 1 | Se registra | La solicitud entra en la cola del EC asignado (`assignee.id` = `assigneeId`) | `201` |
| 4 | HU esc. 17; contrato L3404; D-60 | Dos altas simultáneas de ERP | Ambas confirman | Cada una recibe un `number` distinto (correlativo global desde 1) y su `code` = `COT-` + `number` | `201` ambas, `number` distintos |
| 5 | D-60 | Sin solicitudes previas | Primera alta | `number` = 1, `code` = `COT-1` | `201` |
| 6 | D-60; contrato L3404 | Existe la solicitud N | Nueva alta | `number` = N+1 | `201` |
| 7 | HU esc. 5; CU-13 p.6; contrato L3365 | Pedido sin número | Se envía `customerReference` ausente, `null` o vacío | Se registra con `customerReference: null` | `201`, `customerReference: null` |
| 8 | HU esc. 6; CU-13 A5 | Pedido sin archivos | Alta sin llamar a `…/documents` | Se registra sin documentación | `201`, `documents: []` |
| 9 | HU esc. 11; RN03; contrato L3364 | Pedido llegó 3 días antes | `requestDate` = hoy − 3 días | Se registra con esa fecha | `201`, `requestDate` enviada |
| 10 | RN03; contrato L3364 | Fecha del día en Córdoba | `requestDate` = hoy en Córdoba | Se acepta (límite) | `201` |
| 11 | HU esc. 12; CU-13 A7; RN03 | Fecha posterior a hoy | `requestDate` = mañana | No se registra | `400 VALIDATION_ERROR`, `details: [{field:"requestDate", …}]` (mensaje del contrato: "La fecha de solicitud no puede ser futura"; informativo, R3-3) |
| 12 | HU esc. 15; CU-13 A7 | Falta el encargado | Sin `managerId` | No se registra | `400 VALIDATION_ERROR`, `details` `field` `managerId` (contrato: "Elegí el encargado cliente solicitante"; informativo) |
| 13 | HU esc. 15; CU-13 A7 | Falta la fecha | Sin `requestDate` | No se registra | `400 VALIDATION_ERROR`, `details` `field` `requestDate` (contrato: "Ingresá la fecha de solicitud"; informativo) |
| 14 | HU esc. 15; CU-13 A7 | Falta la descripción | Sin `description` (o vacía) | No se registra | `400 VALIDATION_ERROR`, `details` `field` `description` (contrato: "Describí el trabajo solicitado"; informativo) |
| 15 | HU esc. 15; CU-13 A7 | Falta el EC | Sin `assigneeId` | No se registra | `400 VALIDATION_ERROR`, `details` `field` `assigneeId` (contrato: "Elegí el Encargado de Cotización al que se asigna"; informativo) |
| 16 | HU esc. 15 | Faltan varios campos | Se envían todos vacíos | No se registra; se señalan los campos pendientes | `400 VALIDATION_ERROR`, un `details` por campo faltante (`factoryId` ausente se señala en `managerId`, R3-2) |
| 17 | Contrato L3362-3363; R3-2 | Falta `factoryId` | Sin `factoryId` | No se registra; la API real lo señala en `managerId` (igual que el mock del front) | `400 VALIDATION_ERROR`, `details` `field` `managerId` |
| 18 | RN01; contrato L3468; Dec. 2 | `factoryId` existe pero `managerId` no pertenece a esa fábrica | Alta | No se registra; se distingue del caso 77 (fábrica inexistente) | `400 VALIDATION_ERROR`, `details` `field` `managerId` (contrato: "No existe un encargado con ese identificador en la fábrica."; informativo) |
| 19 | HU esc. 4; RN01; contrato L3480 | Encargado dado de baja | Alta con ese encargado | No se registra | `422 REQUESTER_INACTIVE` |
| 20 | HU esc. 4; RN01; contrato L3480 | Encargado de una fábrica dada de baja (la baja de fábrica da de baja a sus encargados, D-68) | Alta | No se registra | `422 REQUESTER_INACTIVE` |
| 21 | HU esc. 2; RN48; contrato L3493 | `assigneeId` de un usuario con rol EC dado de baja | Alta | No se registra | `422 ASSIGNEE_NOT_AVAILABLE` |
| 22 | RN48; contrato L3493 | `assigneeId` de un usuario activo con otro rol (ERP, AT, JT, ER, AS) | Alta | No se registra | `422 ASSIGNEE_NOT_AVAILABLE` |
| 23 | RN48; contrato L3493; Dec. 4 | `assigneeId` que no corresponde a ningún usuario | Alta | No se registra | `422 ASSIGNEE_NOT_AVAILABLE` (Dec. 4: inexistente, inactivo o sin rol EC dan siempre este código) |
| 24 | HU esc. 3; CU-13 A3 | No hay ningún EC activo | Alta con cualquier `assigneeId` | No se registra | `422 ASSIGNEE_NOT_AVAILABLE` |
| 25 | Contrato L3365 | `customerReference` de 60 caracteres | Alta | Se acepta | `201` |
| 26 | Contrato L3365; R3-3 | `customerReference` de 61 caracteres | Alta | Se rechaza | `400 VALIDATION_ERROR`, `details` `field` `customerReference` |
| 27 | Contrato L3366 | `description` de 1000 caracteres | Alta | Se acepta | `201` |
| 28 | Contrato L3366; R3-3 | `description` de 1001 caracteres | Alta | Se rechaza | `400 VALIDATION_ERROR`, `details` `field` `description` |
| 29 | HU esc. 2; contrato L3622 | Usuarios EC activos, EC de baja, usuarios con otros roles | `GET /quotation-assignees` | Solo EC activos, ordenados por nombre y apellido del empleado; solo `id`, `firstName`, `lastName` | `200 { items: [{id, firstName, lastName}] }` |
| 30 | Contrato L3623 | EC activo bloqueado temporalmente por intentos fallidos | `GET /quotation-assignees` | Aparece en la lista | `200` |
| 31 | HU esc. 3; contrato L3627 | Ningún EC activo | `GET /quotation-assignees` | Lista vacía, sin paginar | `200 { items: [] }` |
| 32 | HU esc. 9; CU-13 A2; contrato L5196; Dec. 10, 11 | Solicitud `PENDING` | `POST …/documents` con extensión fuera de las del `type` (p. ej. `plano.doc` con `DRAWING`) | Se rechaza, sin registro de archivo; la validación se hace en este endpoint (Dec. 11) | `400 VALIDATION_ERROR`, `details` `field` `fileName` (contrato: "El archivo «plano.doc» no tiene un formato permitido. Formatos admitidos: PDF, DWG o DXF."; informativo) |
| 33 | HU esc. 9; DocumentType; Dec. 10-2; R3-5 | `type` `MODEL_3D` con `fileName` `foto.jpg` | `POST …/documents` | Se rechaza | `400 VALIDATION_ERROR`, `details` `field` `fileName`. Mensaje **provisorio** (no se compara): "El archivo «foto.jpg» no tiene un formato permitido. Formatos admitidos: STEP, STP, SLDPRT, IGES, IGS, STL u OBJ." |
| 34 | HU esc. 10; CU-13 A6; contrato L5197 | `sizeBytes` > 52.428.800 | `POST …/documents` | Se rechaza indicando el máximo | `400 VALIDATION_ERROR`, `details` `field` `sizeBytes` (contrato: "«brida.step» supera el tamaño máximo permitido: 50 MB por archivo."; informativo) |
| 35 | HU esc. 10; contrato L5150 | `sizeBytes` = 52.428.800 exacto | `POST …/documents` | Se acepta | `201` |
| 36 | Contrato L5150; R3-3 | `sizeBytes` = 0 o negativo | `POST …/documents` | Se rechaza | `400 VALIDATION_ERROR`, `details` `field` `sizeBytes` |
| 37 | Contrato L5148; R3-3 | `fileName` vacío o de más de 255 caracteres | `POST …/documents` | Se rechaza | `400 VALIDATION_ERROR`, `details` `field` `fileName` |
| 38 | Contrato L5199 | Falta `type`, `fileName`, `mimeType` o `sizeBytes` | `POST …/documents` | Se rechaza | `400 VALIDATION_ERROR`, `details` `field` = el campo faltante (contrato: "Ingresá …"; informativo) |
| 39 | DocumentType L289, L5198; Dec. 6; Apr. 3; P3-4 | Solicitud existente y abierta con un `REQUEST_PDF` **confirmado** | `POST …/documents` con `type` `REQUEST_PDF` | Se rechaza. Con `requestId` inexistente no se llega a esta regla: gana `404 QUOTATION_REQUEST_NOT_FOUND`. Con la solicitud cerrada, `409` (116) | `400 VALIDATION_ERROR`, `details` `field` `type` (contrato: "Se admite un solo PDF de la solicitud."; informativo); solicitud inexistente: `404 QUOTATION_REQUEST_NOT_FOUND` |
| 40 | DocumentType L294 | Extensión en mayúsculas (`PLANO.DWG`) | `POST …/documents` | Se compara sin distinguir mayúsculas; `extension` queda en minúsculas | `201`, `file.extension: "dwg"` |
| 41 | HU esc. 7; D-59 | Foto `.jpg`/`.png` como `PATTERN_PHOTO` y `.step`/`.stp`/`.sldprt` como `MODEL_3D` | `POST …/documents` | Se acepta y se devuelve el archivo en `PROCESSING` con URL de subida | `201 { file, upload }`; `file.category` `IMAGE` o `THREE_D`, `status` `PROCESSING`, `thumbnailUrl` `null`, `hasPrintable` false, `partId` null; `upload.method` `PUT`, vence en 30 min |
| 42 | D-59; DocumentType | `.iges`, `.igs`, `.stl`, `.obj` como `MODEL_3D`; `.dxf`, `.dwg`, `.pdf` como `DRAWING`; `.jpeg` como `PATTERN_PHOTO` | `POST …/documents` | Se aceptan | `201` |
| 43 | HU esc. 8; contrato L5295 | Varios planos, una foto y un modelo 3D | Un `POST …/documents` por archivo (sin tope) y su confirmación | Todos quedan asociados a la solicitud | `201`/`200`; `GET` detalle trae todos en `documents` |
| 44 | Contrato L5154, L5002; Dec. 7 | Archivo registrado y no confirmado | `GET /quotation-requests/{id}` | No aparece en `documents` | `200`, `documents` sin él |
| 45 | HU esc. 16; CU-13 A8; D-87 | El ERP cancela antes de confirmar | No se llama a la API | No existe solicitud ni archivo | (sin llamada) |
| 46 | D-87 (contrato L6121); contrato L5001-5003; DTC-245 esc. 7; Rev. 3; Apr. 3 | Archivo registrado **sin confirmar**, creado hace **más** de 24 h, con su objeto ya subido a S3 | Se ejecuta la limpieza | Se eliminan el registro **y** el objeto en S3; nunca figuró en `documents` | (efecto de fondo); `GET` detalle `200`, `documents` sin él |
| 47 | Contrato L5130-5131 | Solicitud `PENDING` o `IN_QUOTATION` | `POST …/documents` | Se admite | `201` |
| 48 | Contrato L5205; catálogo L5801; Dec. 8 | Solicitud `CONCLUDED` o `DISMISSED` (y body válido) | `POST …/documents` | Se rechaza | `409 QUOTATION_REQUEST_CLOSED`. **Prueba diferida** (Dec. 8): los estados no son alcanzables hasta que otra HU los habilite |
| 49 | Contrato L5203; L5797 | `requestId` inexistente (y body válido) | `POST …/documents` | — | `404 QUOTATION_REQUEST_NOT_FOUND` |
| 50 | Contrato L5201; Apr. 3 | `requestId` no entero, con body válido **o inválido** | `POST …/documents` | El id de ruta inválido gana sobre el body inválido | `400 INVALID_PATH_PARAMETER` (no `VALIDATION_ERROR`) |
| 51 | Contrato L5220-5222 | Original subido a S3 con el tamaño declarado | `POST …/documents/{fileId}/confirm` (sin cuerpo) | El archivo pasa a figurar en `documents`; se encola el procesamiento; sigue `PROCESSING` | `200` recurso archivo |
| 52 | Contrato L5225 | Archivo ya confirmado | Confirmar de nuevo | No se encola otra tarea | `200` con el estado actual |
| 53 | Contrato L5236 | Original no está en S3 | Confirmar | — | `409 FILE_NOT_UPLOADED` |
| 54 | Contrato L5240; Apr. 1 | Tamaño subido distinto del declarado o > 50 MB | Confirmar | Archivo descartado: se eliminan el objeto en S3 y el registro | `422 FILE_SIZE_MISMATCH` |
| 55 | Contrato L5233; L5809 | `fileId` de otra solicitud o inexistente | Confirmar | — | `404 FILE_NOT_FOUND` |
| 56 | Contrato L5233 | `requestId` inexistente | Confirmar | — | `404 QUOTATION_REQUEST_NOT_FOUND` |
| 57 | Contrato L5232; L5119 | `requestId` no entero o `fileId` no UUID | Confirmar | — | `400 INVALID_PATH_PARAMETER` |
| 58 | Contrato L3544-3558; Dec. 7 | Solicitudes registradas, con archivos confirmados y no confirmados | `GET /quotation-requests` | Orden por número descendente; resumen con `documentCounts` por `DocumentType` (`REQUEST_PDF`, `DRAWING`, `PATTERN_PHOTO`, `MODEL_3D`) que cuenta **solo archivos confirmados**, igual que `documents`; defaults `page=1`, `limit=20` | `200 { items, total, page, limit }` |
| 59 | Contrato L3521 | Hay solicitudes | `?search=` por código `COT-123`, nombre y apellido del encargado, fábrica, N.º de pedido o descripción, sin distinguir mayúsculas ni acentos | Filtra | `200` |
| 60 | Contrato L3563 | Sin resultados | `GET` con `search` que no coincide | `items` vacío, `total` 0 | `200` |
| 61 | Contrato L3519-3520, L3521, L3566; R3-3 | `page` < 1, `limit` fuera de 1-100 o `search` > 120 caracteres | `GET /quotation-requests` | Se rechaza señalando el parámetro | `400 VALIDATION_ERROR`, `details` `field` = nombre del parámetro |
| 62 | Contrato L3591 | Solicitud existente | `GET /quotation-requests/{id}` | Recurso completo (como en el alta) con `documents` y `quotations` | `200` |
| 63 | Contrato L3595 | `requestId` inexistente | `GET /quotation-requests/{id}` | — | `404 QUOTATION_REQUEST_NOT_FOUND` |
| 64 | Contrato L3593 | `requestId` no entero | `GET /quotation-requests/{id}` | — | `400 INVALID_PATH_PARAMETER` |
| 65 | HU esc. 13, 14; CU-13 A4; contrato L3393-3398 | Cliente o encargado no registrado | "+ Nuevo cliente": `POST /factories` y `POST /factories/{id}/managers` (otras HU) y vuelve al formulario | Resuelto por el cliente; sin endpoint propio de HU-13 | (fuera de esta HU) |
| 66 | HU esc. 1 (pantalla); HU esc. 16; Dec. 11 | Mensajes "Solicitud registrada correctamente", confirmación al cancelar, conservar datos y archivos válidos ante un rechazo | — | Los resuelve el cliente | (fuera del backend) |
| 67 | RN03 | Alta de solicitud | Registro | Ninguna cotización creada (la primera es CU-14) | `201`, `quotations: []` |
| 68 | Permisos; contrato L3476 | Sesión de EC, AT, JT, ER o AS | `POST /quotation-requests` | — | `403 FORBIDDEN` |
| 69 | Permisos; contrato L5128 | Sesión de EC, AT, JT, ER o AS | `POST …/documents` y `…/confirm` | — | `403 FORBIDDEN` |
| 70 | Permisos; contrato L3513, L3574 | Sesión de AT, JT, ER o AS | `GET /quotation-requests` y `GET …/{id}` | — | `403 FORBIDDEN` |
| 71 | Permisos; contrato L3604 | Sesión de AT, JT, ER o AS | `GET /quotation-assignees` | — | `403 FORBIDDEN` |
| 72 | Permisos; contrato L3513, L3604 | Sesión de EC | `GET /quotation-requests`, `GET …/{id}`, `GET /quotation-assignees` | Acceso permitido | `200` |
| 73 | Permisos | Sesión de ERP | los 6 endpoints | Acceso permitido | `2xx` |
| 74 | Contrato §convenciones | Sin token o token inválido | Cualquiera de los 6 endpoints | — | `401 UNAUTHENTICATED` |
| 75 | Dec. 1 | Faltan campos obligatorios (p. ej. `description`) **y** el `assigneeId` no es un EC activo | `POST /quotation-requests` | Se devuelve el error de presencia/formato (primero en el orden) | `400 VALIDATION_ERROR`, `details` `field` `description`; no `422` |
| 76 | Dec. 1; contrato L3478-3504 | Encargado dado de baja **y** `assigneeId` no disponible | `POST /quotation-requests` | Se devuelve el error del encargado cliente (antes que el del EC) | `422 REQUESTER_INACTIVE` |
| 77 | Dec. 2-2; catálogo L5779, L3016 | `factoryId` (numérico, bien formado) no corresponde a ninguna fábrica | `POST /quotation-requests` | No se registra | `404 FACTORY_NOT_FOUND` (reemplaza el 422 de Dec. 2; el contrato aún no lo lista para este endpoint: cambio normativo N4) |
| 78 | Dec. 6; DocumentType L289; Apr. 2, 3; RP1 | Solicitud existente con un `REQUEST_PDF` **registrado y no confirmado** cuya URL firmada **sigue vigente** (hasta 30 min inclusive) | `POST …/documents` con `type` `REQUEST_PDF` | Se rechaza: el pendiente ocupa el límite. Con la URL vencida, ver 105, 106 y 108. Con `requestId` inexistente gana `404` | `400 VALIDATION_ERROR`, `details` `field` `type` (contrato: "Se admite un solo PDF de la solicitud."; informativo); solicitud inexistente: `404 QUOTATION_REQUEST_NOT_FOUND` |
| 79 | Dec. 1; contrato L3468 | `managerId` inexistente en la fábrica **y** `assigneeId` no disponible | `POST /quotation-requests` | Se devuelve el error del encargado (antes que el del EC) | `400 VALIDATION_ERROR`, `details` `field` `managerId` |
| 80 | Dec. 7 | Solicitud con un `DRAWING` confirmado y otro registrado sin confirmar | `GET /quotation-requests` | `documentCounts.DRAWING` = 1 | `200` |
| 81 | Dec. 10-2; contrato L5196; R3-5 | `type` `REQUEST_PDF` con `fileName` `pedido.dwg` | `POST …/documents` | Se rechaza | `400 VALIDATION_ERROR`, `details` `field` `fileName`. Mensaje **provisorio** (no se compara): "El archivo «pedido.dwg» no tiene un formato permitido. Formato admitido: PDF." |
| 82 | Dec. 10-2; contrato L5196; R3-5 | `type` `PATTERN_PHOTO` con `fileName` `foto.pdf` | `POST …/documents` | Se rechaza | `400 VALIDATION_ERROR`, `details` `field` `fileName`. Mensaje **provisorio** (no se compara): "El archivo «foto.pdf» no tiene un formato permitido. Formatos admitidos: JPG, JPEG o PNG." |
| 83 | Dec. 1-2 | Sin token y body inválido | `POST /quotation-requests` | Gana la autenticación | `401 UNAUTHENTICATED`, no `400` |
| 84 | Dec. 1-2 | Sesión de EC (sin permiso de escritura) y body inválido | `POST /quotation-requests` y `POST …/documents` | Gana la autorización | `403 FORBIDDEN`, no `400` |
| 85 | R3-4 (criterio acordado, pendiente de formalizar en el contrato) | `requestId` inexistente **y** body inválido (p. ej. `plano.doc` con `DRAWING`) | `POST …/documents` | Los datos y archivos se validan antes de buscar la solicitud | `400 VALIDATION_ERROR`, no `404` |
| 86 | Dec. 12-2 (opción A); contrato L3385-3387; R3-6 | Solicitud recién registrada | `POST …/documents` rechazado por formato o tamaño (escenarios 32-34) | La solicitud permanece registrada en `PENDING`, sin ese archivo; no se elimina ni anula | `400` del documento; luego `GET /quotation-requests/{id}` → `200`, `documents` sin el archivo rechazado |
| 87 | Dec. 12-2; contrato L3385-3387; R3-6 | Solicitud registrada tras un rechazo (86) | Nuevo `POST …/documents` con un archivo válido | Se admite: el reintento se hace por este endpoint | `201 { file, upload }` |
| 88 | Dec. 12-2; contrato L5236, D-87; R3-6; Apr. 2 | Solicitud registrada; falla la subida a S3 | `POST …/documents/{fileId}/confirm` | La solicitud permanece registrada en `PENDING`; el archivo no figura en `documents`; el registro sin confirmar se elimina a las 24 h; se reintenta con un nuevo `POST …/documents` (para `REQUEST_PDF`, recién con la URL vencida: 78 y 105) | `409 FILE_NOT_UPLOADED`; luego `GET` detalle `200`; nuevo `POST …/documents` `201` |
| 89 | Dec. 12-2; contrato L5240; R3-6 | Solicitud registrada; tamaño subido distinto del declarado | `POST …/documents/{fileId}/confirm` | Archivo descartado; la solicitud permanece `PENDING`; se reintenta con un nuevo `POST …/documents` | `422 FILE_SIZE_MISMATCH`; luego `GET` detalle `200`; nuevo `POST` `201` |
| 90 | R3-1; contrato L5538-5539 | `managerId` no numérico (p. ej. `"abc"`), `factoryId` válido | `POST /quotation-requests` | No se registra; error de formato (primero en el orden) | `400 VALIDATION_ERROR`, `details` `field` `managerId` |
| 91 | R3-1; contrato L5538-5539 | `factoryId` no numérico (p. ej. `"abc"`) | `POST /quotation-requests` | No se registra; se señala en `managerId`, no `404 FACTORY_NOT_FOUND` | `400 VALIDATION_ERROR`, `details` `field` `managerId` |
| 92 | R3-4 (diferida, como 48) | Solicitud `CONCLUDED` o `DISMISSED` **y** body inválido | `POST …/documents` | Los datos y archivos se validan antes que el estado | `400 VALIDATION_ERROR`, no `409`. **Prueba diferida** (Dec. 8) |
| 93 | Contrato L5001-5003; D-87; Rev. 3 | Archivo sin confirmar, de más de 24 h, **sin** objeto en S3 (el navegador se cerró o la subida falló) | Se ejecuta la limpieza | El registro se elimina igual | (efecto de fondo) |
| 94 | Rev. 3 (`progreso.md` L76); contrato L5003; decisión del desarrollador 2026-12-09 | Archivo sin confirmar creado hace **exactamente** 24 h | Se ejecuta la limpieza | Se eliminan el registro y lo subido a S3 (el límite está incluido); un segundo antes se conservan | (efecto de fondo) |
| 95 | Rev. 3; contrato L5003 ("Mientras tanto, el ERP puede reintentar") | Archivo sin confirmar creado hace menos de 24 h, con su objeto en S3 | Se ejecuta la limpieza y después se confirma | No se toca: registro y objeto se conservan y se puede confirmar | `200` recurso archivo |
| 96 | Rev. 3 ("solo archivos sin confirmar") | Archivo **confirmado**, creado hace más de 24 h, incluso todavía en `PROCESSING` | Se ejecuta la limpieza | No se toca: registro y objeto se conservan; sigue en `documents` y en `documentCounts` | (efecto de fondo); `GET` detalle y listado `200` |
| 97 | Rev. 3; Dec. 12-2; R3-6 | Solicitud con un archivo confirmado antiguo, uno sin confirmar de más de 24 h y uno sin confirmar reciente | Se ejecuta la limpieza | Solo se elimina el sin confirmar de más de 24 h (registro y objeto); la solicitud permanece registrada, sin cambio de estado | (efecto de fondo); `GET` detalle `200` |
| 98 | Rev. 3 ("programación automática"); ADR-015 L46; contrato L6202-6203 | Hay una subida sin confirmar de más de 24 h | No media ningún pedido de un usuario | La limpieza se ejecuta sola, como tarea programada de `files`. La frecuencia no está definida en las fuentes (duda 3) | (efecto de fondo) |
| 99 | Contrato L5233, L5809; D-87 | El registro sin confirmar de más de 24 h **ya fue eliminado** por la limpieza | `POST …/documents/{fileId}/confirm` con ese `fileId` | El archivo ya no existe; no se vuelve a crear ni figura en `documents`. (Vencido pero todavía no eliminado: 115) | `404 FILE_NOT_FOUND` |
| 100 | Contrato L5236-5238; L5157 | Confirmación respondida con `409 FILE_NOT_UPLOADED`; la URL de subida sigue vigente (30 min) | El cliente sube el original a la misma URL y confirma de nuevo | El reintento usa el mismo registro, sin pedir otro | `200` recurso archivo |
| 101 | Contrato L5003, L5130-5131, L5238; DTC-245 esc. 8; Rev. 3 | La limpieza eliminó una subida sin confirmar; la solicitud sigue abierta | `POST …/documents` por el mismo archivo y confirmación tras subirlo | Se crea un registro nuevo y el archivo queda en la documentación | `201 { file, upload }` con `file.id` nuevo; confirmación `200` |
| 102 | Dec. 6; D-87; Rev. 3 | Había un `REQUEST_PDF` sin confirmar de más de 24 h y la limpieza lo eliminó | `POST …/documents` con `type` `REQUEST_PDF` | El límite queda libre y se admite | `201` |
| 103 | Contrato L5240-5241; Dec. 6 ("pendiente o confirmado") | Un `REQUEST_PDF` fue descartado con `422 FILE_SIZE_MISMATCH` | `POST …/documents` con `type` `REQUEST_PDF` | El descartado no ocupa el límite; se admite sin esperar 24 h | `201` |
| 104 | Dec. 6; Rev. 3 | `REQUEST_PDF` **confirmado**, creado hace más de 24 h | Se ejecuta la limpieza y luego `POST …/documents` con `type` `REQUEST_PDF` | El confirmado se conserva y sigue ocupando el límite | `400 VALIDATION_ERROR`, `details` `field` `type` |
| 105 | Apr. 2; RP1 (`progreso.md` L88); contrato L5157, L5237-5238 | `REQUEST_PDF` sin confirmar con la URL firmada **vencida** (más de 30 min), aunque tenga menos de 24 h, y cuyo objeto **no llegó** a S3 | `POST …/documents` con `type` `REQUEST_PDF`; después `…/confirm` con el `fileId` anterior | Se verifica S3 y el pedido nuevo reemplaza al pendiente: el registro anterior se elimina (borrado físico). El anterior no figura en `documents` | `201 { file, upload }` con `file.id` nuevo y URL nueva; confirmación del id anterior: `404 FILE_NOT_FOUND` |
| 106 | Apr. 2; RP1 (`progreso.md` L89) | `REQUEST_PDF` sin confirmar con la URL firmada **vencida** y cuyo objeto **llegó a S3 con el tamaño esperado** | `POST …/documents` con `type` `REQUEST_PDF`; después `…/confirm` del anterior | El pedido nuevo se rechaza, sin crear registro. El anterior **se conserva** (registro y objeto) y se puede confirmar. Si nunca se confirma, lo elimina la limpieza de las 24 h (46) | Pedido nuevo: `400 VALIDATION_ERROR`, `details` `field` `type`; confirmación del anterior: `200` recurso archivo |
| 107 | Apr. 2 ("cuya URL firmada venció"); Dec. 6; contrato L5157 | `REQUEST_PDF` sin confirmar, con la URL **todavía vigente** y sin objeto en S3 (la subida falló) | `POST …/documents` con `type` `REQUEST_PDF`; después se sube a la URL original y se confirma | No se reemplaza: se mantiene el límite de un PDF; el pendiente sigue y se completa con su URL | `400 VALIDATION_ERROR`, `details` `field` `type`; confirmación del pendiente `200` |
| 108 | RP1 (`progreso.md` L88, L90) | `REQUEST_PDF` sin confirmar con la URL **vencida** y cuyo objeto llegó a S3 **con otro tamaño** que el declarado, o **con más de 50 MB** | `POST …/documents` con `type` `REQUEST_PDF`; después `…/confirm` con el `fileId` anterior | El anterior se descarta (objeto en S3 y registro) y se permite el reemplazo | `201 { file, upload }` con `file.id` nuevo; confirmación del id anterior: `404 FILE_NOT_FOUND` |
| 109 | RP1 (`progreso.md` L91); P3-1 | `REQUEST_PDF` sin confirmar con la URL **vencida**; S3 **falla al verificar** el objeto anterior | `POST …/documents` con `type` `REQUEST_PDF` | El pedido termina en error, sin cambios de estado ni de registros: el anterior se conserva, no se crea uno nuevo y la solicitud no cambia | `500 INTERNAL_SERVER_ERROR` |
| 110 | RP1 (`progreso.md` L91); P3-1 | `REQUEST_PDF` sin confirmar con la URL **vencida** que corresponde reemplazar; S3 **falla al borrar** (caso de 108, con objeto en S3) | `POST …/documents` con `type` `REQUEST_PDF` | El pedido termina en error, sin cambios de estado ni de registros: el anterior se conserva y no se crea uno nuevo | `500 INTERNAL_SERVER_ERROR` |
| 111 | RP1 (`progreso.md` L91); Rev. 3 | Archivo sin confirmar de más de 24 h; S3 **falla al borrar** su objeto durante la limpieza | Se ejecuta la limpieza; en una ejecución posterior S3 responde | En la primera, sin cambios: el registro se conserva. La limpieza reintenta cuando corresponde y entonces elimina objeto y registro | (efecto de fondo) |
| 112 | P3-1, P3-2 (`progreso.md` L98-99); RP1; contrato L5240 | Archivo subido con un tamaño distinto del declarado; S3 **falla al borrar** el objeto durante la confirmación | `POST …/documents/{fileId}/confirm` | Sin cambios de estado ni de registros: el archivo sigue sin confirmar y no figura en `documents`; la limpieza lo elimina cuando corresponda | `500 INTERNAL_SERVER_ERROR` (no `422`) |
| 113 | RP1 (`progreso.md` L92); contrato L5157 | `REQUEST_PDF` sin confirmar, sin objeto en S3, a los **30 minutos exactos** de emitida su URL | `POST …/documents` con `type` `REQUEST_PDF` | La URL sigue vigente: no se reemplaza (vence al superar los 30 minutos: 105) | `400 VALIDATION_ERROR`, `details` `field` `type` |
| 114 | P3-1 (`progreso.md` L98); contrato L5220-5221 | Archivo sin confirmar; S3 **falla al verificar** el original | `POST …/documents/{fileId}/confirm` | Error: el archivo sigue sin confirmar, no figura en `documents` y su registro se conserva | `500 INTERNAL_SERVER_ERROR` (no `409 FILE_NOT_UPLOADED`) |
| 115 | P3-3 (`progreso.md` L100); contrato L5220-5222 | Archivo sin confirmar creado hace **más de 24 h**, que la limpieza todavía no eliminó, con el original en S3 con el tamaño esperado | `POST …/documents/{fileId}/confirm` | Se confirma: las 24 h son criterio de limpieza, no vencimiento de la confirmación. Pasa a figurar en `documents` y la limpieza ya no lo toca (96) | `200` recurso archivo |
| 116 | P3-4 (`progreso.md` L101); contrato L5205 | Solicitud `CONCLUDED` o `DISMISSED` que ya tiene un `REQUEST_PDF` | `POST …/documents` con `type` `REQUEST_PDF` (body válido) | Gana el estado de la solicitud sobre el PDF duplicado; no se crea ni se reemplaza nada | `409 QUOTATION_REQUEST_CLOSED`, no `400`. **Prueba diferida** (Dec. 8) |
| 117 | P4-1 (`progreso.md` L105); Dec. 6; contrato L5198 | Solicitud abierta sin `REQUEST_PDF` | Dos `POST …/documents` **simultáneos** con `type` `REQUEST_PDF` | La regla se garantiza ante concurrencia real: queda un solo registro `REQUEST_PDF` | Uno `201`; el otro `400 VALIDATION_ERROR`, `details` `field` `type` (respuesta del «segundo PDF») |
| 118 | Contrato L5303-5304; escenario 52; decisión del desarrollador 2026-12-09 (`progreso.md` L154) | Solicitud `PENDING` con un archivo registrado sin confirmar, cuyo contenido ya está subido con el tamaño declarado | Llegan **a la vez** dos `POST /quotation-requests/{requestId}/documents/{fileId}/confirm` y las dos compiten por marcar la confirmación en la base (ninguna ve el registro confirmado antes de intentar escribirlo) | Queda un solo registro, confirmado una sola vez; existe la copia definitiva que el registro referencia y no queda ninguna otra copia definitiva de ese archivo; el archivo figura una sola vez en `documents` | `200` ambas, con el mismo recurso archivo |

## Respuestas textuales del contrato

Los `message` y los textos de `details` son informativos: se comparan solo `field` y `code` (R3-3). Los textos de formato para `REQUEST_PDF`, `PATTERN_PHOTO` y `MODEL_3D` son **provisorios** (R3-5): sirven para mocks y escenarios, y no pasan al contrato como definitivos hasta su aprobación normativa.

| Status | `error` | `code` | `details` (exacto: `field`; texto informativo) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 201 | — | — | — | — |
| 200 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `managerId` (ausente, `factoryId` ausente, `factoryId`/`managerId` no numérico: "Elegí el encargado cliente solicitante"; fuera de la fábrica: "No existe un encargado con ese identificador en la fábrica."), `requestDate` ("Ingresá la fecha de solicitud", "La fecha de solicitud no puede ser futura"), `description` ("Describí el trabajo solicitado"), `assigneeId` ("Elegí el Encargado de Cotización al que se asigna"). Otros campos: solo `field` | "Los datos enviados no son válidos." |
| 400 (documentos) | Bad Request | VALIDATION_ERROR | `fileName` ("El archivo «plano.doc» no tiene un formato permitido. Formatos admitidos: PDF, DWG o DXF." definido; los de otros `type`: provisorios, escenarios 33, 81, 82); `sizeBytes` ("«brida.step» supera el tamaño máximo permitido: 50 MB por archivo."); `type` ("Se admite un solo PDF de la solicitud."); faltante: el campo ("Ingresá …") | |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — (no definido) | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_REQUEST_NOT_FOUND | — | |
| 404 | Not Found | FILE_NOT_FOUND | — | |
| 404 | Not Found | FACTORY_NOT_FOUND (Dec. 2-2; falta en el contrato para este endpoint) | — | propuesto: "No existe una fábrica con ese identificador." |
| 409 | Conflict | QUOTATION_REQUEST_CLOSED | — | |
| 409 | Conflict | FILE_NOT_UPLOADED | — | |
| 422 | Unprocessable Content | REQUESTER_INACTIVE | — | "El encargado cliente está dado de baja o pertenece a una fábrica dada de baja." |
| 422 | Unprocessable Content | ASSIGNEE_NOT_AVAILABLE | — | "El usuario elegido no es un Encargado de Cotización activo. Elegí otro." |
| 422 | Unprocessable Content | FILE_SIZE_MISMATCH | — | |
| 500 | Internal Server Error | INTERNAL_SERVER_ERROR (contrato L5724-5730; falla de S3, P3-1; `code` aceptado, P4-2) | — | |

Sobre de error (L3484-3490): `statusCode`, `error`, `code`, `message`, `path` (`/api/quotation-requests`), `timestamp`.

## Forma del recurso de éxito

Solicitud (`POST` 201, `GET /{id}` 200). Claves, ordenadas alfabéticamente: `[assignee, code, createdAt, customerReference, description, dismissal, documents, factory, id, manager, number, quotations, requestDate, status]`

- `assignee`: `{firstName, id, lastName}`
- `manager`: `{active, factoryId, firstName, id, lastName, mail, phone}`
- `factory`: `{active, categoryName, code, cuit, id, legalName, paymentTerms}`
- Archivo (elemento de `documents`): `[category, extension, fileName, hasPrintable, id, partId, sizeBytes, status, thumbnailUrl, type]`
- `POST …/documents` 201: `{file, upload: {expiresAt, headers, method, url}}`
- Resumen del listado: `[assignee, code, customerReference, description, documentCounts, factory, id, manager, number, requestDate, status]`; `manager` = `{factoryId, firstName, id, lastName}`; `factory` = `{code, id, legalName}`; envoltorio `{items, limit, page, total}`.
- `GET /quotation-assignees`: `{items: [{firstName, id, lastName}]}`
- Ids (Dec. 5-2, D-79 `contrato:6113`, `contrato:5538-5539`): `factoryId`, `managerId` (entrada), `factory.id`, `manager.id`, `manager.factoryId` son **String** (`"3"`). `id`/`number` de la solicitud y `assignee.id`: entero. Archivos: UUID.

## Permisos

- Permitidos: `POST /quotation-requests`, `POST …/documents`, `…/confirm`: solo `ERP`. `GET /quotation-requests`, `GET …/{id}` y `GET /quotation-assignees`: `ERP` o `EC`.
- Denegados (`403 FORBIDDEN`): escrituras, todo rol distinto de `ERP` (incluido `EC`); lecturas, todo rol distinto de `ERP`/`EC`.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: la fecha "del día" es la de Córdoba (contrato L3364). Fijar un instante cercano a medianoche UTC para el límite del escenario 10.
- Reloj de la limpieza: la antigüedad se cuenta desde la **creación** del registro (contrato L5003). Se elimina con 24 h o más; con menos, no (Rev. 3; decisión del desarrollador 2026-12-09; escenarios 46, 93-95). No vence la confirmación (P3-3; 115).
- Las 24 h son una **constante configurable** (Apr. 3); 24 h es el valor que usan los escenarios.
- Reloj de la URL de subida: dura 30 minutos (`upload.expiresAt`, contrato L5157). A los 30 minutos exactos **sigue vigente**; vence al superarlos (RP1; escenarios 78, 105, 113).
- Reemplazo del `REQUEST_PDF` pendiente con URL vencida, según lo que hay en S3: nada → se reemplaza (105); con el tamaño esperado → `400` en `type` y se conserva (106); con otro tamaño o más de 50 MB → se descarta y se reemplaza (108); S3 falla → `500` sin cambios (109, 110).
- Falla de S3 en una petición: `500 INTERNAL_SERVER_ERROR`, sin código nuevo (P3-1; 109, 110, 112, 114).
- Orden de evaluación: ver arriba (Dec. 1, 1-2, R3-4, Apr. 3 y P3-4).
- Otros: tope 50 MB = 52.428.800 bytes; `customerReference` hasta 60, `description` hasta 1000, `fileName` hasta 255.
- Criterio de mensajes (R3-3, R3-5): en todo `details` se comparan solo `field` y `code`; los textos son informativos y los de formato por `type` (33, 81, 82), provisorios.

## Cambios normativos propuestos (no se editan; los decide el desarrollador)

**N1. CU-13, `04-actores-y-casos-de-uso.md`** (Dec. 12-2, opción A; coherente con D-57, D-87 y DOC-22)

- L354, paso 17, agregar al final: «La documentación se sube y se asocia a continuación, ya con la solicitud registrada.»
- L362, A2, comportamiento: «El sistema rechaza ese archivo, informa el error con los formatos admitidos, conserva los demás datos y archivos válidos y permite cargar otro; continúa desde el mismo paso. Si la solicitud ya fue registrada, permanece registrada sin ese archivo y el ERP puede cargar otro desde su detalle.»
- L366, A6, comportamiento: «El sistema rechaza ese archivo indicando el tamaño máximo, conserva los demás datos y archivos válidos y continúa desde el mismo paso. Si la solicitud ya fue registrada, permanece registrada sin ese archivo y el ERP puede cargar otro desde su detalle.»
- L372, Fracaso: «**Fracaso:** si los datos son inválidos, no se registra la solicitud. Una vez registrada (paso 17), un fallo al subir o confirmar un archivo no la anula ni la elimina: queda en estado `Pendiente` con la documentación ya confirmada y el ERP reintenta la carga desde su detalle. Si se cancela antes de confirmar (A8), no se registra la solicitud ni se guarda documentación.»

**N2. HU-13** (opcional, `hu-13-….md`): agregar tras el escenario 17:
«### Escenario 18: Falla la subida de un archivo tras el registro — Dado que la solicitud ya fue registrada, — Cuando falla la subida o la confirmación de un archivo, o este es rechazado por formato o tamaño, — Entonces la solicitud permanece registrada en estado Pendiente con la documentación ya confirmada, — Y el Encargado de Recepción puede reintentar la carga desde el detalle de la solicitud.» Los escenarios 9 y 10 (L80, L87) quedan válidos tal cual.

**N3. Contrato, factoryId y managerId a String (Dec. 5-2) y ids no numéricos (R3-1)**
- L3362: `| `factoryId` | String | Sí | Identificador de la fábrica del encargado solicitante (texto, p. ej. `"3"`; D-79) |`
- L3363: `| `managerId` | String | Sí | "Encargado cliente". Identificador (texto, D-79) de un encargado activo de esa fábrica (y, por lo tanto, de una fábrica activa) |`
- Ejemplo de la petición (L3350-3356): `"factoryId": "3"` y `"managerId": "…"` entre comillas, si hoy van como número.
- Respuestas de `POST /quotation-requests` (L3465-3472): agregar que `factoryId` ausente y `factoryId`/`managerId` no numéricos dan `400 VALIDATION_ERROR` con `field` `managerId`.

**N4. Contrato, `FACTORY_NOT_FOUND` en el alta (Dec. 2-2)**
- Catálogo L5779, columna Endpoint: `/factories/{id}`, `POST /factories/{factoryId}/managers`, `POST /quotation-requests`.
- En las respuestas de `POST /quotation-requests` (L3478-3504, antes de `422`): «**`404 Not Found`**: `FACTORY_NOT_FOUND`. `message`: «No existe una fábrica con ese identificador.» (mismo formato que «No existe un encargado con ese identificador en la fábrica.», L3468). Se evalúa antes que el `400` de `managerId` fuera de la fábrica.»

**N5. Contrato, mensajes de formato por `type` (Dec. 10-2, DOC-21, D-59)** — **provisorios (R3-5)**: no pasan al contrato como definitivos hasta su aprobación normativa. Texto base de L5196: «El archivo «{fileName}» no tiene un formato permitido. Formatos admitidos: {lista}.»
- `REQUEST_PDF`: «Formato admitido: PDF.»
- `DRAWING` (ya definido): «Formatos admitidos: PDF, DWG o DXF.»
- `PATTERN_PHOTO`: «Formatos admitidos: JPG, JPEG o PNG.»
- `MODEL_3D`: «Formatos admitidos: STEP, STP, SLDPRT, IGES, IGS, STL u OBJ.»

**N6. Contrato, dueño de `/files…` (R3-6)** — DTC-245 queda con visualización, previsualización, impresión y descarga auditada; DTC-2 (HU-13) con `POST …/documents` y `…/confirm`. El contrato L35 y L6310 asignan `/files…` («vistas previas, impresión y descarga auditada») a DTC-2. Propuesta: quitar eso de DTC-2 en L35 y L6310 y agregar una fila `DTC-245 | 13, 14.1 | Archivos y previsualizaciones | /files…`.

**N7. `inconsistencias-documentales.md`** (esto sí se puede editar; no lo hice por mis permisos). Entrada propuesta, DOC-23: «Entrada de `POST /quotation-requests` (contrato L3362-3363) tipa `factoryId` y `managerId` como Integer; las respuestas y D-79 los definen String. Mensajes de `details` sin definir en el contrato para `factoryId` ausente, `customerReference` > 60, `description` > 1000, `sizeBytes` ≤ 0, `fileName`, `page`, `limit`, `search`. CU-13 L372 («Fracaso») contradice D-57/D-87.»

**N8. Contrato, orden de `POST …/documents` (R3-4, Apr. 3, P3-4)** — criterio acordado, **pendiente de formalizar en el contrato**: en §3.15 (L5194-5205), indicar que se evalúa: `400 INVALID_PATH_PARAMETER` → `400` datos y archivos → `404 QUOTATION_REQUEST_NOT_FOUND` → `409 QUOTATION_REQUEST_CLOSED`; el «segundo PDF» se evalúa después del `404` y del `409`.

**N9. Contrato, reemplazo del `REQUEST_PDF` pendiente (Apr. 2, RP1, P3-1)** — en §3.15:
- Junto a L5198 («Segundo PDF de la solicitud»): «Un `REQUEST_PDF` sin confirmar ocupa el límite mientras su URL de subida esté vigente (hasta los 30 minutos inclusive). Vencida, el pedido nuevo verifica S3: si el original no llegó, o llegó con otro tamaño o con más de 50 MB, el anterior se elimina (registro y objeto) y se reemplaza; su `fileId` responde `404 FILE_NOT_FOUND`. Si llegó con el tamaño declarado, se conserva, se puede confirmar y el pedido nuevo responde `400 VALIDATION_ERROR` en `type`. Si nunca se confirma, se elimina a las 24 horas.»
- En los dos endpoints: «Si el almacenamiento falla al verificar o al borrar, responde `500 INTERNAL_SERVER_ERROR` y no cambia ningún estado ni registro.»
- L5237-5238 («pedir otra con `POST …/documents`»): agregar «(para el PDF de la solicitud, recién cuando venció la URL anterior)».

**N10. Contrato, alcance de las 24 horas (P3-3)** — en L5003, agregar: «Las 24 horas son el criterio de limpieza, no un vencimiento de la confirmación: mientras el registro exista y el original esté en S3 con el tamaño declarado, `…/confirm` responde `200`.»

## Dudas e inconsistencias

Resueltas con la tercera ronda: ids no numéricos (escenarios 90, 91), `factoryId` ausente (17), comparar solo `field` y `code`, orden de documentos (85, 92, N8), mensajes N5 provisorios (33, 81, 82), alcance de HU-13 con `…/documents` y `…/confirm`. Resuelta con la revisión del plan: la limpieza a las 24 h entra en HU-13 (46, 93-98). Resueltas con la aprobación del plan: solicitud inexistente contra PDF duplicado (39, 78), id de ruta contra body inválido (50; era la duda 2), reintento de un `REQUEST_PDF` fallido (78, 105-107; era la duda 4), 24 h como constante configurable (era la duda 6), excepción de borrado físico (54). Resueltas con la revisión del paso 1: falla del almacenamiento (109-112; era la duda 5), anterior llegado correctamente (106; duda 7), anterior con otro tamaño o más de 50 MB (108; duda 8), qué se hace con el reemplazado (105; duda 9), instante del vencimiento (113; duda 10). Resueltas con la aprobación del paso 3: PDF duplicado sobre solicitud cerrada (116; duda 1), confirmar después de 24 h (115; parte de la duda 3), respuesta ante una falla de S3 (109, 110, 112, 114; duda 11). Se conserva la numeración. Sigue abierta:

3. Limpieza (resto) — `progreso.md:76` pide programación automática y `:100` define la confirmación después de 24 h, pero ninguna fuente dice cada cuánto corre la tarea ni qué pasa si la confirmación y la limpieza coinciden sobre el mismo archivo.
