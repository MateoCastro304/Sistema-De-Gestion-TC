# Escenarios — HU-62 Registrar Desestimación de Solicitud de Cotización

Escrito por: analista-spec · 2026-12-26
HU: `docs/dominio/historias-de-usuario/sprint4/hu-62-registrar-desestimacion-de-solicitud-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-62-….md` L13-103 | escenarios 1…14 |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-62, L1045-1088 (y L141, L200) | flujo principal (pasos 1-8), A1 a A4, resultado, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN45 (L58-74), RN47 (L171-178), RN49 (L390-393) | estados finales, guarda de desestimar, borradores eliminados, piezas huérfanas, historial |
| Máquina de estados | `06-maquinas-de-estado.md` C3 (L45), L66, T6 y T7 (L106-107), L119-122 | transiciones legales e ilegales |
| Permisos | `07-matriz-rbac.md` L38; `Matriz de permisos.md` L62; contrato L7579 | solo `EC` |
| Contrato | `API_CONTRACT_SPRINT_4.md` §3.11 recurso (L3476-3561), GET detalle (L3854-3946), `POST …/dismissal` (L3950-4066), historial (L7721-7760), errores (L8014, L8040, L8047-8048), D-102, D-117, D-126, D-127 (L8454-8479) | endpoint, campos, errores, efectos |
| Inconsistencias | `inconsistencias-documentales.md` DOC-51 (L53, L373-375) | historial del borrador eliminado: decidida en el contrato |
| Desarrollador | Decisiones del 2026-12-26 (DEV-1 a DEV-8, ver abajo) | resuelven lo que las fuentes dejaban abierto |

## Decisiones del desarrollador (2026-12-26)

- **DEV-1:** no se guardan los números de los borradores eliminados (D-127).
- **DEV-2:** se pasa de `IN_QUOTATION` directo a `DISMISSED`, sin volver a `PENDING` en el historial.
- **DEV-3:** orden de errores: `401`/`403` → `400` → `404` → `409 QUOTATION_REQUEST_CLOSED` → `409 QUOTATION_REQUEST_NOT_DISMISSABLE`.
- **DEV-4:** `reason` se recorta (trim); vacío tras recortar o no texto → `400` "Ingresá el motivo de la desestimación".
- **DEV-5:** `reason` es texto libre (pendiente de confirmar con el Product Owner).
- **DEV-6:** `blockingQuotations` trae todas las que bloquean; si alguna está adjudicada (total o parcial), gana el mensaje de adjudicadas.
- **DEV-7:** falla al registrar: rollback de todo y `500` genérico, sin código nuevo.
- **DEV-8:** el historial del borrador eliminado se elimina (D-126).

## Escenarios

"Fecha del día" = la de la vigencia de la oferta. "Vigente" = `QUOTED` con `expiresAt` igual o posterior a la fecha del día (contrato L3975).

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; T6; CU-62 paso 6; contrato L3973 | Solicitud COT-123 `PENDING`, sin cotizaciones | EC envía `POST /quotation-requests/123/dismissal` con `reason` "El cliente canceló el pedido" | Pasa a `DISMISSED`; registra `dismissal` con fecha y hora, motivo y el EC de la sesión | `200` solicitud completa con `status: DISMISSED` |
| 2 | HU esc. 2; T7; D-102; contrato L4003-4004 | COT-123 `IN_QUOTATION` con borrador COT-123-1 y COT-123-2 `EXPIRED` | EC desestima | Se elimina COT-123-1 con sus ítems; COT-123-2 sigue `EXPIRED`; solicitud `DISMISSED` | `200`; `quotations` no trae COT-123-1 y trae COT-123-2 |
| 3 | Contrato L3974; DEV-2 | `IN_QUOTATION` solo con borradores | EC desestima | Se desestima y se eliminan los borradores; no pasa por `PENDING` | `200`, `quotations: []` |
| 4 | HU esc. 3; RN47; contrato L4007-4008 | Borrador con un ítem cuya pieza existe solo por ese ítem y otro con una pieza que figura en un ítem de otra cotización | EC desestima | Se elimina la primera pieza; se conserva la segunda | `200` |
| 5 | RN47; contrato L4009 | La pieza que se elimina tiene archivos vinculados | EC desestima | Los archivos quedan sin pieza (no se eliminan con ella) | `200` |
| 6 | HU esc. 4; A1; T7; contrato L3975; DEV-6 | COT-123-2 `QUOTED` vigente, ninguna adjudicada | EC desestima | No se desestima; nada cambia; informa todas las cotizaciones que lo impiden | `409 QUOTATION_REQUEST_NOT_DISMISSABLE`, `blockingQuotations: [{ id, code, status, expiresAt }]`, mensaje de vigentes |
| 7 | HU esc. 5; A1; contrato L3976; DEV-6 | COT-123-1 `AWARDED` y COT-123-2 `QUOTED` vigente | EC desestima | No se desestima; informa el motivo | `409 QUOTATION_REQUEST_NOT_DISMISSABLE`; `blockingQuotations` trae COT-123-1 y COT-123-2; mensaje de adjudicadas |
| 8 | Contrato L3976; D-102; DEV-6 | Alguna cotización `PARTIALLY_AWARDED` | EC desestima | No se desestima; nada cambia | `409 QUOTATION_REQUEST_NOT_DISMISSABLE`, `blockingQuotations`, mensaje de adjudicadas |
| 9 | Contrato L3976; T7 (guarda) | Una cotización `AWARDED`, sin ninguna vigente, y la solicitud aún no `CONCLUDED` (queda un borrador) | EC desestima | No se desestima; el borrador se conserva | `409 QUOTATION_REQUEST_NOT_DISMISSABLE`, mensaje de adjudicadas |
| 10 | HU esc. 6; contrato L3974 | Todas las cotizaciones `EXPIRED` | EC desestima | Se desestima; las vencidas no cambian | `200` |
| 11 | D-117; contrato L3979-3981, L4010 | COT-123-2 `QUOTED` con `expiresAt` anterior a la fecha del día, sin que el control diario la haya marcado | EC desestima | Se desestima; esa cotización se conserva como está | `200`; COT-123-2 sigue `QUOTED` |
| 12 | Contrato L3975 (límite) | COT-123-2 `QUOTED` con `expiresAt` igual a la fecha del día | EC desestima | Cuenta como vigente: no se desestima | `409 QUOTATION_REQUEST_NOT_DISMISSABLE` |
| 13 | HU esc. 7; A2; T6/T7 (guarda); contrato L4032 | Cuerpo sin `reason` | EC envía el `dismissal` | No se desestima | `400 VALIDATION_ERROR`, `details: [{ field: "reason", message: "Ingresá el motivo de la desestimación" }]` |
| 14 | Contrato L3967, L3995-3996 | `reason` vacío (`""`) | EC envía el `dismissal` | No se desestima | `400 VALIDATION_ERROR`, `details: [{ field: "reason", message: "Ingresá el motivo de la desestimación" }]` |
| 15 | Contrato L3967, L4033 | `reason` de 501 caracteres | EC envía el `dismissal` | No se desestima | `400 VALIDATION_ERROR`, `details: [{ field: "reason", message: "El motivo admite hasta 500 caracteres" }]` |
| 16 | Contrato L3967 (límite) | `reason` de 500 caracteres | EC envía el `dismissal` | Se desestima | `200` |
| 17 | HU esc. 8; CU-62 paso 4; contrato L3985-3991 | EC ingresó el motivo | El sistema pide confirmar | Advierte que es definitiva, que no admitirá nuevas cotizaciones y qué borradores se eliminan; desestima solo si confirma. Lo resuelve el cliente | Sin llamada a la API hasta confirmar |
| 18 | HU esc. 9; A3; contrato L3997-3998 | EC no confirma | Sale de la pantalla | La solicitud no cambia y los borradores se conservan. Lo resuelve el cliente | Sin llamada a la API |
| 19 | HU esc. 10; A4; contrato L4000-4001; DEV-7 | Falla durante el registro | Se procesa la confirmación | Rollback de todo (borradores, piezas, estado, `dismissal`, historial); se puede reintentar | `500` genérico, sin código nuevo |
| 20 | HU esc. 11; contrato L4016-4018, L8014 | Solicitud `DISMISSED` | `POST /quotations` sobre ella | No admite cotizaciones | `409 QUOTATION_REQUEST_CLOSED` |
| 21 | HU esc. 11; contrato L4016-4018, L8014 | Solicitud `DISMISSED` | `POST /quotation-requests/{requestId}/documents` | No admite documentación nueva | `409 QUOTATION_REQUEST_CLOSED` |
| 22 | HU esc. 12; 06 L122; contrato L3977; DEV-3 | Solicitud `CONCLUDED` (tiene una cotización adjudicada) | EC envía el `dismissal` | No se desestima; nada cambia. El cierre prevalece sobre la adjudicada | `409 QUOTATION_REQUEST_CLOSED` |
| 23 | HU esc. 12; 06 L122; contrato L3977 | Solicitud `DISMISSED` | EC envía el `dismissal` de nuevo | No se desestima de nuevo; el `dismissal` original no cambia | `409 QUOTATION_REQUEST_CLOSED` |
| 24 | HU esc. 13; RN49; contrato L4014-4015 | Solicitud desestimada desde `PENDING` | Se consulta su detalle | `history` trae `from: PENDING`, `to: DISMISSED`, `actor: USER`, `user`, `at`, `reason`, `quotationCode: null` | `200` en `GET /quotation-requests/{requestId}` |
| 25 | HU esc. 13; RN49; contrato L3938; DEV-2 | Solicitud desestimada desde `IN_QUOTATION` (también si solo tenía borradores) | Se consulta su detalle | `history` trae `from: IN_QUOTATION`, `to: DISMISSED` con usuario, fecha y hora y motivo; no aparece una vuelta a `PENDING` causada por la desestimación | `200` |
| 26 | D-126, D-127; contrato L3558-3561, L7753-7759; DEV-8 | Borrador eliminado al desestimar | Se consulta `history` de la solicitud | No aparecen los cambios del borrador ni queda registro de su número; la solicitud conserva sus propios cambios | `200` |
| 27 | D-127; contrato L3532-3538; DEV-1 | Solicitud desestimada con borradores eliminados | Se lee el recurso | `dismissal` trae solo `at`, `reason` y `by` (`id`, `firstName`, `lastName`); sin `deletedQuotationCodes` | `200` |
| 28 | HU esc. 14; matriz RBAC L38; contrato L4037-4038 | Usuario `ERP` (sin rol EC) | Envía el `dismissal` | No se permite; nada cambia | `403 FORBIDDEN` |
| 29 | HU esc. 14; matriz RBAC L38; contrato L4037-4038 | Usuario con cualquier otro rol sin `EC` | Envía el `dismissal` | No se permite | `403 FORBIDDEN` |
| 30 | Contrato L4037 | Sin sesión o sesión inválida o vencida | Envía el `dismissal` | Rechazo | `401` (`UNAUTHENTICATED`, `ACCESS_TOKEN_EXPIRED` o `SESSION_EXPIRED` según el caso) |
| 31 | Contrato L4040 | `requestId` inexistente, cuerpo válido | EC envía el `dismissal` | Rechazo | `404 QUOTATION_REQUEST_NOT_FOUND` |
| 32 | Contrato L4035 | `requestId` no entero (ej. `abc`) | EC envía el `dismissal` | Rechazo | `400 INVALID_PATH_PARAMETER` |
| 33 | DEV-4 | `reason` solo con espacios | EC envía el `dismissal` | No se desestima | `400 VALIDATION_ERROR`, `details: [{ field: "reason", message: "Ingresá el motivo de la desestimación" }]` |
| 34 | DEV-4 | `reason` que no es texto (ej. un número) | EC envía el `dismissal` | No se desestima | `400 VALIDATION_ERROR`, `details: [{ field: "reason", message: "Ingresá el motivo de la desestimación" }]` |
| 35 | DEV-4 | `reason` con espacios al principio y al final | EC envía el `dismissal` | Se desestima; el motivo queda recortado en `dismissal` y en `history` | `200` |
| 36 | DEV-3 | Sin sesión, o sin rol `EC`, y cuerpo inválido | Envía el `dismissal` | Prevalece el rechazo de acceso | `401` o `403 FORBIDDEN` |
| 37 | DEV-3 | `requestId` entero inexistente y cuerpo inválido | EC envía el `dismissal` | Prevalece la validación | `400 VALIDATION_ERROR` |
| 38 | DEV-3 | Solicitud `DISMISSED` o `CONCLUDED` y cuerpo inválido | EC envía el `dismissal` | Prevalece la validación | `400 VALIDATION_ERROR` |
| 39 | DEV-3 | Solicitud con cotización que bloquea y cuerpo inválido | EC envía el `dismissal` | Prevalece la validación | `400 VALIDATION_ERROR` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — (cuerpo: solicitud completa, ya en `DISMISSED`) |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "reason", "message": "Ingresá el motivo de la desestimación" }]` | "Los datos enviados no son válidos." |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "reason", "message": "El motivo admite hasta 500 caracteres" }]` | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_PATH_PARAMETER | `[{ "field": "requestId", "message": "Debe ser un número entero válido." }]` (forma del ejemplo L1345-1359, de otro endpoint) | |
| 401 | Unauthorized | `UNAUTHENTICATED` / `ACCESS_TOKEN_EXPIRED` / `SESSION_EXPIRED` | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_REQUEST_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_REQUEST_NOT_DISMISSABLE | sin `details`; `blockingQuotations: [{ "id": 31, "code": "COT-123-2", "status": "QUOTED", "expiresAt": "2026-11-27" }]` | "La solicitud COT-123 tiene cotizaciones vigentes: se podrá cerrar cuando venzan." / con alguna adjudicada: "La solicitud COT-123 tiene cotizaciones adjudicadas: el cliente aprobó un trabajo, así que no terminó sin trabajo. Se cierra como Concretada cuando todas sus cotizaciones lleguen a un estado final." |
| 409 | Conflict | QUOTATION_REQUEST_CLOSED | — | |
| 500 | — | — (genérico, sin código nuevo) | — | |

Sobre de error: `statusCode`, `error`, `code`, `message`, `path`, `timestamp` (+ `details` o `blockingQuotations`).

## Forma del recurso de éxito

Claves de la solicitud, ordenadas alfabéticamente: `[assignee, code, createdAt, customerReference, description, dismissal, documents, expiredOffersWarning, factory, history, id, manager, number, quotations, requestDate, status]`

`dismissal`: `[at, by, reason]`. `history` (cada elemento): `[actor, at, from, quotationCode, reason, to, user]`.

## Permisos

- Permitidos: `EC`.
- Denegados (`403 FORBIDDEN`): todo rol sin `EC`, incluido `ERP`.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: con fecha del día 2026-11-20, `expiresAt` 2026-11-20 o posterior = vigente (bloquea); 2026-11-19 o anterior = vencida (no bloquea).
- Otros: `reason` texto libre, recortado, no vacío, hasta 500 caracteres; `POST …/dismissal` responde `200`.

## Dudas e inconsistencias

Sin dudas abiertas para implementar. Queda anotado:

- Texto libre del motivo (DEV-5): pendiente de confirmar con el Product Owner (`04-actores-y-casos-de-uso.md:1088`).
- Documentación a corregir: `API_CONTRACT_SPRINT_4.md:4011-4013` todavía menciona los números de los borradores eliminados, contra `:3538` y D-127 (`:8479`).
