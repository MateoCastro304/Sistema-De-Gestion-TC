# Escenarios — HU-13 Registrar Solicitud de Cotización

Escrito por: analista-spec · 2026-12-06
HU: `docs/dominio/historias-de-usuario/sprint3/hu-13-registrar-solicitud-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-13-….md` L11-135 (esc. 1-17), L137-158 (datos y formatos) | escenarios 1…17 |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-13 L320-375 | pasos 1-18, A1-A8, observación de la fecha |
| Reglas de negocio | `02-reglas-de-negocio.md` RN03 L44-55, RN45 L57-73, RN48 L75-82 | datos obligatorios, fecha no futura, correlativo, estado `Pendiente`, asignado activo con rol EC |
| Máquina de estados | `06-maquinas-de-estado.md` T1 L74, L98 | única transición: (inicial) → `Pendiente`; no hay transición ilegal para el alta |
| Permisos | `07-matriz-rbac.md` L35; `Matriz de permisos.md` L50, L100 | CU-13 solo ERP; lectura ERP+EC |
| Contrato | `API_CONTRACT_SPRINT_3.md` §3.11 L3265-3629 (`POST /quotation-requests`, `GET /quotation-assignees`), §3.15 L4969-5240 (`POST …/documents`, `…/confirm`), `DocumentType` L283-296, D-57, D-59, D-60, D-66, D-87 | campos, restricciones, efectos, respuestas |
| Inconsistencias | `inconsistencias-documentales.md` DOC-21, DOC-22 | formatos (decidida D-59) y documentación al cancelar (resuelta D-57/D-87) |

## Escenarios

### A. `POST /quotation-requests` (rol ERP)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; CU-13 paso 17; RN03; contrato L3402-3406 | ERP con sesión; encargado activo de fábrica activa; EC activo | `POST` con `factoryId`, `managerId`, `requestDate` (hoy), `customerReference`, `description`, `assigneeId` válidos | Se registra con número correlativo, `status` `PENDING`, asignada al EC, `documents` y `quotations` vacíos, `dismissal` `null`; no se crea ninguna cotización | `201` recurso solicitud |
| 2 | HU esc. 1; contrato L3287 | Solicitud con `number` N | Se registra | `code` = `COT-` + `number` | `201`, `code` `COT-<number>` |
| 3 | HU esc. 1; contrato L3371 | Encargado de una fábrica | Se registra | `factory` es la del encargado; `manager` y `factory` traen datos vigentes | `201`, `manager`/`factory` completos |
| 4 | HU esc. 1; RN48 | Registro exitoso | Se lee el recurso | `assignee` = `id`, `firstName`, `lastName` del EC elegido | `201`, `assignee` |
| 5 | HU esc. 5; CU-13 paso 6; contrato L3365 | `customerReference` omitido | `POST` | Se registra sin ese dato | `201`, `customerReference` `null` |
| 6 | HU esc. 5; contrato L3365 | `customerReference` vacío (`""`) | `POST` | Se guarda como `null` | `201`, `customerReference` `null` |
| 7 | contrato L3365 | `customerReference` de 60 caracteres / de 61 | `POST` | 60: se registra. 61: se rechaza | `201` / `400 VALIDATION_ERROR` (`details` en `customerReference`, mensaje no definido: ver duda 7) |
| 8 | HU esc. 6; RN03; contrato L3406 | El alta no lleva archivos | `POST` | Se registra sin documentación | `201`, `documents` `[]` |
| 9 | HU esc. 11; CU-13 obs.; RN03 | `requestDate` anterior a hoy (3 días antes) | `POST` | Se registra con esa fecha | `201`, `requestDate` = la enviada |
| 10 | HU esc. 11; contrato L3364 | `requestDate` = fecha del día en Córdoba | `POST` | Se registra | `201` |
| 11 | HU esc. 12; CU-13 A7; contrato L3470 | `requestDate` posterior a hoy (Córdoba) | `POST` | No se registra | `400 VALIDATION_ERROR`, `details` `[{ "field": "requestDate", "message": "La fecha de solicitud no puede ser futura" }]` |
| 12 | HU esc. 15; contrato L3467 | Falta `managerId` | `POST` | No se registra | `400 VALIDATION_ERROR`, `details` `field` `managerId`, "Elegí el encargado cliente solicitante" |
| 13 | HU esc. 15; contrato L3469 | Falta `requestDate` | `POST` | No se registra | `400 VALIDATION_ERROR`, `field` `requestDate`, "Ingresá la fecha de solicitud" |
| 14 | HU esc. 15; contrato L3471 | Falta `description` | `POST` | No se registra | `400 VALIDATION_ERROR`, `field` `description`, "Describí el trabajo solicitado" |
| 15 | HU esc. 15; contrato L3366 | `description` vacía / de 1001 caracteres | `POST` | No se registra. 1000 caracteres: se registra | `400 VALIDATION_ERROR`, `field` `description` (mensaje del vacío: el de #14; el del exceso no definido, duda 7) / `201` |
| 16 | HU esc. 15; contrato L3472 | Falta `assigneeId` | `POST` | No se registra | `400 VALIDATION_ERROR`, `field` `assigneeId`, "Elegí el Encargado de Cotización al que se asigna" |
| 17 | HU esc. 15; contrato L3362 | Falta `factoryId` | `POST` | No se registra | `400 VALIDATION_ERROR`, `field` `factoryId`, mensaje no definido (duda 3) |
| 18 | HU esc. 15 | Faltan varios obligatorios a la vez | `POST` | Se señalan los campos pendientes y no se registra | `400 VALIDATION_ERROR`, un elemento de `details` por campo |
| 19 | contrato L3468 | `managerId` que no existe en la `factoryId` indicada | `POST` | No se registra | `400 VALIDATION_ERROR`, `field` `managerId`, "No existe un encargado con ese identificador en la fábrica." |
| 20 | HU esc. 4; CU-13 paso 2; contrato L3480-3491 | Encargado dado de baja | `POST` | No se registra | `422`, `error` `Unprocessable Content`, `code` `REQUESTER_INACTIVE` |
| 21 | HU esc. 4; contrato L3480-3491 | Encargado activo de una fábrica dada de baja | `POST` | No se registra | `422 REQUESTER_INACTIVE` |
| 22 | HU esc. 2; RN48; contrato L3493-3504 | `assigneeId` de un usuario dado de baja | `POST` | No se registra | `422`, `code` `ASSIGNEE_NOT_AVAILABLE` |
| 23 | RN48; contrato L3367, L3493 | `assigneeId` de un usuario activo con otro rol (no EC) | `POST` | No se registra | `422 ASSIGNEE_NOT_AVAILABLE` |
| 24 | HU esc. 2 y 3; contrato L3493 | `assigneeId` que no corresponde a ningún usuario | `POST` | No se registra | `422 ASSIGNEE_NOT_AVAILABLE` (inferido, ver duda 4) |
| 25 | HU esc. 17; RN03; contrato L3404-3405; D-60 | Dos altas simultáneas | Se registran | Cada una recibe un número distinto, siguiente al anterior (`COT-1`, `COT-2`, …) | `201` ambas, `number` distintos |
| 26 | RN03; D-60 | Primera solicitud del sistema | `POST` | Recibe el número 1 | `201`, `number` `1`, `code` `COT-1` |
| 27 | HU esc. 15, 16; CU-13 A7/A8; RN45 | Alta rechazada (#11-#24) | Se consulta | No se registró solicitud ni consumió datos | sin solicitud nueva (ver duda 8 sobre el número consumido) |
| 28 | CU-13 A8; HU esc. 16; contrato L3381-3384 | ERP cancela antes de confirmar | (el cliente no llama a la API) | No se registra nada ni se sube ningún archivo | sin petición (lo resuelve el cliente) |
| 29 | Matriz RBAC CU-13; contrato L3340, L3476 | Sesión de EC | `POST` | Denegado | `403 FORBIDDEN` |
| 30 | Matriz RBAC CU-13; contrato L3476 | Sesión de JT, ER, AT o AS | `POST` | Denegado | `403 FORBIDDEN` |
| 31 | contrato L3474 | Sin token o token inválido | `POST` | Rechazado | `401 UNAUTHENTICATED` |
| 32 | contrato L3474, L859 | Token vencido / sesión expirada | `POST` | Rechazado | `401 ACCESS_TOKEN_EXPIRED` / `401 SESSION_EXPIRED` |
| 33 | RN45; 06 T1 | Registro exitoso | Se lee `status` | Estado inicial `PENDING` (`Pendiente`), sin otra transición en el alta | `201`, `status` `PENDING` |

### B. `GET /quotation-assignees` (rol ERP o EC)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 34 | HU esc. 2; RN48; contrato L3622 | EC activos y un EC dado de baja | `GET` | Solo los activos con rol EC, ordenados por nombre y apellido del empleado | `200 { "items": [{ "id", "firstName", "lastName" }] }` |
| 35 | contrato L3623-3624 | EC bloqueado temporalmente por intentos fallidos | `GET` | Sigue apareciendo | `200`, incluido en `items` |
| 36 | contrato L3607; D-66 | Cualquier lista | `GET` | Sin paginación; cada elemento solo `id`, `firstName`, `lastName` (sin usuario ni datos de acceso) | `200` |
| 37 | HU esc. 3; contrato L3626-3627 | Ningún EC activo | `GET` | Lista vacía (el cliente informa que no se puede asignar) | `200 { "items": [] }` |
| 38 | contrato L3604; Matriz de permisos L100 | Sesión de EC | `GET` | Permitido | `200` |
| 39 | contrato L3604 | Sesión de JT, ER, AT o AS | `GET` | Denegado | `403 FORBIDDEN` |
| 40 | contrato L3629 | Sin sesión | `GET` | Rechazado | `401 UNAUTHENTICATED` |

### C. Documentación: `POST /quotation-requests/{requestId}/documents` y `…/confirm` (rol ERP)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 41 | HU esc. 7, 8; CU-13 A1; contrato L4989, L5154-5157 | Solicitud `PENDING`; archivo válido (p. ej. `type` `MODEL_3D`, `step`) | `POST …/documents` | Registro del archivo asociado a la solicitud, `PROCESSING`, a nombre del usuario; URL firmada de PUT que vence en 30 minutos; no aparece aún en `documents` | `201 { file, upload }` |
| 42 | HU esc. 8; contrato L3292, D-59 | Varias subidas (planos, foto, 3D) de la misma solicitud | Se piden y confirman todas | Todos quedan asociados a la solicitud; sin tope de cantidad | `201` cada una; luego `documents` los trae |
| 43 | HU esc. 7; `DocumentType` L289-292 | `PATTERN_PHOTO` `jpg`/`jpeg`/`png`; `MODEL_3D` `step`/`stp`/`sldprt`/`iges`/`igs`/`stl`/`obj`; `DRAWING` `pdf`/`dwg`/`dxf`; `REQUEST_PDF` `pdf` (mayúsculas o minúsculas) | `POST …/documents` | Aceptados | `201` |
| 44 | HU esc. 9; CU-13 A2; contrato L5196 | `fileName` con extensión no admitida para su `type` (p. ej. `plano.doc`) | `POST …/documents` | Se rechaza indicando el archivo y los formatos | `400 VALIDATION_ERROR`, `field` `fileName`, "El archivo «plano.doc» no tiene un formato permitido. Formatos admitidos: PDF, DWG o DXF." |
| 45 | HU esc. 10; CU-13 A6; contrato L5150, L5197 | `sizeBytes` > 52.428.800 | `POST …/documents` | Se rechaza indicando el máximo | `400 VALIDATION_ERROR`, `field` `sizeBytes`, "«brida.step» supera el tamaño máximo permitido: 50 MB por archivo." |
| 46 | contrato L5150 | `sizeBytes` = 52.428.800 / `sizeBytes` ≤ 0 | `POST …/documents` | Exacto el máximo: se acepta. Cero o negativo: se rechaza | `201` / `400 VALIDATION_ERROR` en `sizeBytes` (mensaje no definido) |
| 47 | HU esc. 6; CU-13 A5 | Solicitud sin ninguna subida | Se consulta | `documents` vacío | recurso con `documents` `[]` |
| 48 | contrato L5198; D-59 | La solicitud ya tiene un `REQUEST_PDF` confirmado | `POST …/documents` con `type` `REQUEST_PDF` | Se rechaza | `400 VALIDATION_ERROR`, `field` `type`, "Se admite un solo PDF de la solicitud." |
| 49 | contrato L5199 | Falta `type`, `fileName`, `mimeType` o `sizeBytes` | `POST …/documents` | Se rechaza | `400 VALIDATION_ERROR`, `field` = el campo, "Ingresá …" |
| 50 | contrato L5148 | `fileName` vacío / de 256 caracteres | `POST …/documents` | Se rechaza | `400 VALIDATION_ERROR` en `fileName` |
| 51 | contrato L5201, L5119 | `requestId` no entero | `POST …/documents` | Se rechaza | `400 INVALID_PATH_PARAMETER` |
| 52 | contrato L5203 | `requestId` inexistente | `POST …/documents` | No existe | `404 QUOTATION_REQUEST_NOT_FOUND` |
| 53 | contrato L5205 | Solicitud en `CONCLUDED` o `DISMISSED` | `POST …/documents` | Se rechaza | `409 QUOTATION_REQUEST_CLOSED` |
| 54 | contrato L5131-5132 | Solicitud en `PENDING` o `IN_QUOTATION` | `POST …/documents` | Se admite | `201` |
| 55 | contrato L5128, L5203 | Sesión de EC (u otro rol no ERP) | `POST …/documents` | Denegado | `403 FORBIDDEN` |
| 56 | contrato L5203 | Sin sesión | `POST …/documents` | Rechazado | `401 UNAUTHENTICATED` |
| 57 | contrato L5220-5222, L5230 | Original subido a S3 con el tamaño declarado | `POST …/confirm` | Aparece en `documents`; se encola el procesamiento; sigue `PROCESSING` | `200` recurso archivo |
| 58 | contrato L5225 | Archivo ya confirmado | `POST …/confirm` otra vez | No encola otra tarea | `200` estado actual |
| 59 | contrato L5236 | El original no está en S3 | `POST …/confirm` | Se rechaza | `409 FILE_NOT_UPLOADED` |
| 60 | contrato L5240 | Tamaño subido distinto del declarado o > 50 MB | `POST …/confirm` | Se rechaza; el archivo se descarta | `422 FILE_SIZE_MISMATCH` |
| 61 | contrato L5233 | `requestId` inexistente / `fileId` que no es de esa solicitud | `POST …/confirm` | No existe | `404 QUOTATION_REQUEST_NOT_FOUND` / `404 FILE_NOT_FOUND` |
| 62 | contrato L5232 | `requestId` no entero o `fileId` no UUID | `POST …/confirm` | Se rechaza | `400 INVALID_PATH_PARAMETER` |
| 63 | contrato L5214, L5232 | Rol distinto de ERP / sin sesión | `POST …/confirm` | Denegado / rechazado | `403 FORBIDDEN` / `401 UNAUTHENTICATED` |
| 64 | HU esc. 16; D-87; contrato L5001-5003 | Registro de archivo cuya subida no se confirmó | Pasan 24 h | No aparece en `documents`; el backend lo elimina a las 24 horas | sin respuesta HTTP (tarea de limpieza) |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 201 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "managerId", "message": "Elegí el encargado cliente solicitante" }]` | "Los datos enviados no son válidos." |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "managerId", "message": "No existe un encargado con ese identificador en la fábrica." }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "requestDate", "message": "Ingresá la fecha de solicitud" }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "requestDate", "message": "La fecha de solicitud no puede ser futura" }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "description", "message": "Describí el trabajo solicitado" }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "assigneeId", "message": "Elegí el Encargado de Cotización al que se asigna" }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `…/documents`: `fileName` (formato), `sizeBytes` (tamaño), `type` (segundo PDF), con los mensajes de la tabla de escenarios | |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — | |
| 401 | Unauthorized | UNAUTHENTICATED (también ACCESS_TOKEN_EXPIRED, SESSION_EXPIRED) | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_REQUEST_NOT_FOUND / FILE_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_REQUEST_CLOSED / FILE_NOT_UPLOADED | — | |
| 422 | Unprocessable Content | REQUESTER_INACTIVE | — | "El encargado cliente está dado de baja o pertenece a una fábrica dada de baja." |
| 422 | Unprocessable Content | ASSIGNEE_NOT_AVAILABLE | — | "El usuario elegido no es un Encargado de Cotización activo. Elegí otro." |
| 422 | Unprocessable Content | FILE_SIZE_MISMATCH | — | |

Sobre de error de 422 (L3483-3490): `statusCode`, `error`, `code`, `message`, `path` (`/api/quotation-requests`), `timestamp`.

## Forma del recurso de éxito

`POST /quotation-requests` (201), claves ordenadas alfabéticamente: `[assignee, code, createdAt, description, dismissal, documents, factory, id, manager, number, quotations, requestDate, status, customerReference]` → ordenadas: `assignee, code, createdAt, customerReference, description, dismissal, documents, factory, id, manager, number, quotations, requestDate, status`.

- `assignee`: `{ firstName, id, lastName }`
- `manager`: `{ active, factoryId, firstName, id, lastName, mail, phone }`
- `factory`: `{ active, categoryName, code, cuit, id, legalName, paymentTerms }`

`GET /quotation-assignees` (200): `{ items: [{ firstName, id, lastName }] }`.

`POST …/documents` (201): `{ file, upload }`; `file`: `category, extension, fileName, hasPrintable, id, partId, sizeBytes, status, thumbnailUrl, type`; `upload`: `expiresAt, headers, method, url`.

## Permisos

- Permitidos: `POST /quotation-requests`, `POST …/documents`, `POST …/confirm`: solo `ERP`. `GET /quotation-assignees`: `ERP` y `EC`.
- Denegados (`403 FORBIDDEN`): en el alta y en la subida, `EC`, `JT`, `ER`, `AT`, `AS`; en `GET /quotation-assignees`, `JT`, `ER`, `AT`, `AS`.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: la "fecha del día" es la de Córdoba (`America/Argentina/Cordoba`, L3364 y L5543-5555). Los casos de fecha futura/hoy/anterior necesitan un reloj fijo; las fuentes no dan una fecha de prueba.
- Otros: tamaño máximo 52.428.800 bytes (50 MB); `customerReference` hasta 60; `description` hasta 1000; `fileName` hasta 255; URL de subida vence en 30 minutos; `number` empieza en 1 (D-60).

## Dudas e inconsistencias

1. Formatos admitidos — `hu-13…md:151-158` (y `04-…md:349`) admite PDF, AutoCAD, JPG, PNG, STEP, STP, SLDPRT; `API_CONTRACT_SPRINT_3.md:287-296` y D-59 (L6093) agregan IGES/IGS, STL y OBJ y fijan un solo PDF de solicitud. Registrada y decidida en el contrato (DOC-21); se sigue el contrato.
2. Alta con archivos — `hu-13…md:22-23` (esc. 1) registra la solicitud ya con los archivos adjuntos; `API_CONTRACT_SPRINT_3.md:3342-3345` (D-57) hace el alta sin archivos y la subida en endpoints aparte. Los escenarios 9 y 10 de la HU se validan en `POST …/documents` (L5191-5197), no en el alta. Falta confirmar si esos endpoints (§3.15) son parte de la HU-13 o de la tarea DTC-245 (`API_CONTRACT_SPRINT_3.md:4978`); los escenarios de la sección C están incluidos por referencia a HU-13 esc. 7-10.
3. `factoryId` — `API_CONTRACT_SPRINT_3.md:3362` lo exige, pero la tabla de 400 (L3465-3472) no tiene fila para `factoryId` faltante ni inexistente (solo `managerId` "inexistente en esa fábrica"). No se sabe el mensaje ni si una fábrica inexistente es `400` o `404 FACTORY_NOT_FOUND`.
4. `assigneeId` inexistente — `API_CONTRACT_SPRINT_3.md:3493-3500` define `ASSIGNEE_NOT_AVAILABLE` para "no es un EC activo"; no dice qué pasa con un id que no existe (escenario 24 es una inferencia). Tampoco dice qué responde el alta si no hay EC activos (HU esc. 3 lo deja al cliente, L3388-3392).
5. Tipos de id en el 201 — `API_CONTRACT_SPRINT_3.md:3422-3424, 3431` muestra `manager.factoryId`, `manager.id` y `factory.id` como strings (`"1"`), mientras el cuerpo de entrada (L3351-3352) y `assignee.id` (L3439) son enteros y la tabla del recurso (L3292-3294) no fija el tipo. Hay que decidir si son string o número.
6. Orden entre validaciones — el contrato no fija la precedencia entre `400` (fecha futura, campos faltantes) y `422` (`REQUESTER_INACTIVE`, `ASSIGNEE_NOT_AVAILABLE`) cuando ocurren juntos, ni cuál `422` gana si fallan ambos.
7. Mensajes faltantes — `API_CONTRACT_SPRINT_3.md:3365-3366` fija límites (`customerReference` 60, `description` 1000), pero no hay `details` ni mensaje para excederlos, para `requestDate` con formato inválido ni para `description` solo con espacios ("No vacía"). Tampoco para `sizeBytes` ≤ 0 en L5150.
8. Número consumido por un alta fallida — `hu-13…md:131-135` (esc. 17) y `API_CONTRACT_SPRINT_3.md:3404` dicen "correlativo siguiente"; no dicen si una alta rechazada puede dejar un hueco en la numeración (D-60, L6094, tampoco lo aclara).
9. Alcance de lectura — `API_CONTRACT_SPRINT_3.md:3276` dice que no hay historia de consulta de solicitudes, pero define `GET /quotation-requests` y `GET /quotation-requests/{requestId}` (L3508-3597). `Matriz de permisos.md:100` los habilita para ERP+EC. No hay escenarios de la HU-13 para ellos; quedan sin cubrir salvo que el principal los incluya.
10. Escenario 4 de la HU (encargados inactivos no aparecen) — `hu-13…md:41-45` se resuelve con `GET /managers` sin `includeInactive` (`API_CONTRACT_SPRINT_3.md:3174`), un endpoint de otra HU. En la HU-13 solo se cubre el rechazo `422 REQUESTER_INACTIVE` (L3480).
11. Escenarios solo de cliente — HU esc. 13, 14 y 16 (`+ Nuevo cliente`, cancelación) los resuelve el cliente según `API_CONTRACT_SPRINT_3.md:3373-3398`; no tienen respuesta de API propia (#28).
