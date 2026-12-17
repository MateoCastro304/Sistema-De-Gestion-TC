# Escenarios — HU-62 Registrar Desestimación de Solicitud de Cotización

Escrito por: analista-spec · 2026-12-17
HU: `docs/dominio/historias-de-usuario/sprint4/hu-62-registrar-desestimacion-de-solicitud-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-62-….md` L13-103 | escenarios 1…14 |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-62, L1045-1088 (y L141, L200) | flujo principal (pasos 1-8), A1 a A4, resultado |
| Reglas de negocio | `02-reglas-de-negocio.md` RN45 (L58-74), RN47 (L171-178), RN49 (L390) | estados finales, guarda de desestimar, borradores eliminados, piezas huérfanas, historial |
| Máquina de estados | `06-maquinas-de-estado.md` §2 T6 y T7 (L106-107), §2.3 (L115-122), C3 (L45), §1.3 (L66) | transiciones legales e ilegales |
| Permisos | `07-matriz-rbac.md` L38; `Matriz de permisos.md` L62; contrato L7569 | solo `EC` |
| Contrato | `API_CONTRACT_SPRINT_4.md` §3.11 `POST /quotation-requests/{requestId}/dismissal` (L3946-4062), recurso solicitud (L3471-3556), GET detalle (L3847-3938), historial (L7711-7750), errores (L8004, L8030, L8037-8038), D-102, D-103, D-117, D-126, respuestas (L7864) | endpoint, campos, errores, efectos |
| Inconsistencias | `inconsistencias-documentales.md` DOC-51 (L53, L359) | D-126 frente a RN49: decidida en el contrato |

## Escenarios

Fecha del día = fecha de Córdoba (contrato L7757). "Vigente" = `QUOTED` con `expiresAt` igual o posterior a la fecha del día (contrato L3971).

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; T6; CU-62 paso 6 | Solicitud COT-123 `PENDING`, sin cotizaciones | EC envía `POST /quotation-requests/123/dismissal` con `reason` "El cliente canceló el pedido" | Pasa a `DISMISSED`; registra `dismissal` con `at`, `reason`, `by` (usuario de la sesión) | `200` solicitud completa con `status: DISMISSED` |
| 2 | HU esc. 2; T7; D-102 | COT-123 `IN_QUOTATION` con borrador COT-123-1 y COT-123-2 `EXPIRED` | EC desestima | Se elimina COT-123-1 con sus ítems; COT-123-2 sigue `EXPIRED`; solicitud `DISMISSED`; `dismissal.deletedQuotationCodes = ["COT-123-1"]` | `200`; `quotations` solo trae COT-123-2 |
| 3 | HU esc. 3; RN47; contrato L4003-4005 | Borrador con ítem cuya pieza existe solo por ese ítem y otra pieza que figura en un ítem de otra cotización | EC desestima | Se elimina la primera pieza; se conserva la segunda | `200` |
| 4 | HU esc. 4; A1; D-102; T7 | COT-123-2 `QUOTED` vigente | EC desestima | No se desestima; nada cambia; informa las cotizaciones que lo impiden | `409`, `Conflict`, `QUOTATION_REQUEST_NOT_DISMISSABLE`, `blockingQuotations: [{ id, code, status, expiresAt }]` |
| 5 | HU esc. 5; A1; D-102 | COT-123-1 `AWARDED` y COT-123-2 `QUOTED` vigente | EC desestima | No se desestima; informa el motivo | `409 QUOTATION_REQUEST_NOT_DISMISSABLE`, `blockingQuotations` |
| 6 | HU esc. 6; D-102 | Todas las cotizaciones `EXPIRED` | EC desestima | Se desestima | `200` |
| 7 | HU esc. 7; A2; T6/T7 guarda | `reason` ausente | EC envía el cuerpo sin `reason` | No se desestima | `400 VALIDATION_ERROR`, `details: [{ field: "reason", message: "Ingresá el motivo de la desestimación" }]` |
| 8 | HU esc. 8; CU paso 4; contrato L3981-3987 | EC ingresó el motivo | El sistema pide confirmar | Advierte definitividad, que no admitirá nuevas cotizaciones y qué borradores se eliminan; desestima solo si confirma. Lo resuelve el cliente: la API se llama al confirmar | Sin llamada a la API hasta confirmar |
| 9 | HU esc. 9; A3 | EC no confirma | Sale de la pantalla | La solicitud no cambia y los borradores se conservan | Sin llamada a la API |
| 10 | HU esc. 10; A4; contrato L3996-3997 | Falla durante el registro | Se procesa la confirmación | Se deshacen todos los cambios (borradores, piezas, estado, `dismissal`, historial); se puede reintentar | Error de servidor; el estado queda como antes |
| 11 | HU esc. 11; contrato L4012-4014 | Solicitud `DISMISSED` | `POST /quotations` o `POST …/documents` sobre ella | No admite cotizaciones ni documentación nueva | `409 QUOTATION_REQUEST_CLOSED` |
| 12 | HU esc. 12; D-102; RN45 | Solicitud `CONCLUDED` | EC envía el `dismissal` | No se desestima | `409 QUOTATION_REQUEST_CLOSED` |
| 13 | HU esc. 12; D-102; 06 §2.3 | Solicitud `DISMISSED` | EC envía el `dismissal` de nuevo | No se desestima de nuevo | `409 QUOTATION_REQUEST_CLOSED` |
| 14 | HU esc. 13; RN49; contrato L4010-4011 | Solicitud desestimada | Se consulta `history` | Figura el cambio `PENDING`/`IN_QUOTATION` → `DISMISSED` con `actor: USER`, `user`, `at` y `reason` | `200` en `GET /quotation-requests/{id}` con el elemento en `history` (`quotationCode: null`) |
| 15 | HU esc. 14; matriz RBAC | Usuario `ERP` (sin rol EC) | Intenta desestimar | No se permite; nada cambia | `403 Forbidden`, `FORBIDDEN` |
| 16 | Contrato L3972; D-102 | Alguna cotización `PARTIALLY_AWARDED` | EC desestima | No se desestima | `409 QUOTATION_REQUEST_NOT_DISMISSABLE` |
| 17 | D-117; contrato L3975-3977 | COT-123-2 `QUOTED` con `expiresAt` anterior a la fecha del día, sin que el control diario la haya marcado | EC desestima | Se desestima; esa cotización se conserva como está (`QUOTED`), sin cambio | `200` |
| 18 | Contrato L3971 (límite) | COT-123-2 `QUOTED` con `expiresAt` igual a la fecha del día | EC desestima | Cuenta como vigente: no se desestima | `409 QUOTATION_REQUEST_NOT_DISMISSABLE` |
| 19 | T6; contrato L3532 | `PENDING` sin cotizaciones | EC desestima | `dismissal.deletedQuotationCodes` queda vacía | `200`, `deletedQuotationCodes: []` |
| 20 | CU paso 6; contrato L4007-4009, L3527-3532 | Desestimación exitosa | Se lee el recurso | `dismissal` trae `at` (ISO 8601), `reason`, `by` = `{ id, firstName, lastName }` del EC de la sesión, `deletedQuotationCodes` | `200` |
| 21 | D-126; contrato L7743-7750 | Borrador eliminado al desestimar | Se consulta `history` de la solicitud | El historial del borrador (su creación `DRAFT`) no aparece; la solicitud conserva sus propios cambios de estado | `200` |
| 22 | RN47; contrato L4005 | Pieza eliminada tenía archivos | EC desestima | Los archivos quedan sin pieza | `200` |
| 23 | Contrato L4033-4034; matriz RBAC L38 | Usuario con rol distinto de `EC` (cualquier otro) | Intenta desestimar | No se permite | `403 FORBIDDEN` |
| 24 | Contrato L4033 | Sin sesión o sesión inválida | Envía el `dismissal` | Rechazo | `401` (`UNAUTHENTICATED`, `ACCESS_TOKEN_EXPIRED` o `SESSION_EXPIRED` según el caso) |
| 25 | Contrato L4036 | `requestId` inexistente | Envía el `dismissal` | Rechazo | `404 Not Found`, `QUOTATION_REQUEST_NOT_FOUND` |
| 26 | Contrato L4031 | `requestId` no entero (ej. `abc`) | Envía el `dismissal` | Rechazo | `400`, `INVALID_PATH_PARAMETER`, `details` sobre `requestId` |
| 27 | Contrato L3963, L3991-3992 | `reason` vacío (`""`) | Envía el `dismissal` | Rechazo | `400 VALIDATION_ERROR`, `details: [{ field: "reason", message: "Ingresá el motivo de la desestimación" }]` |
| 28 | Contrato L3963, L4029 | `reason` de 501 caracteres | Envía el `dismissal` | Rechazo | `400 VALIDATION_ERROR`, `details: [{ field: "reason", message: "El motivo admite hasta 500 caracteres" }]` |
| 29 | Contrato L3963 (límite) | `reason` de 500 caracteres | Envía el `dismissal` | Se desestima | `200` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — (cuerpo: solicitud completa, sin sobre) |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "reason", "message": "Ingresá el motivo de la desestimación" }]` o `[{ "field": "reason", "message": "El motivo admite hasta 500 caracteres" }]` | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_PATH_PARAMETER | `[{ "field": "requestId", "message": "Debe ser un número entero válido." }]` (forma del ejemplo L1344-1353, de otro endpoint) | |
| 401 | Unauthorized | `UNAUTHENTICATED` / `ACCESS_TOKEN_EXPIRED` / `SESSION_EXPIRED` | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_REQUEST_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_REQUEST_NOT_DISMISSABLE | sin `details`; trae `blockingQuotations: [{ "id", "code", "status", "expiresAt" }]` | "La solicitud COT-123 tiene cotizaciones vigentes: se podrá cerrar cuando venzan." / con adjudicada: "…adjudicadas: el cliente aprobó un trabajo…" |
| 409 | Conflict | QUOTATION_REQUEST_CLOSED | — | |

Sobre de error: `statusCode`, `error`, `code`, `message`, `path`, `timestamp` (+ `details` o `blockingQuotations`).

## Forma del recurso de éxito

Claves de la solicitud, ordenadas alfabéticamente: `[assignee, code, createdAt, customerReference, description, dismissal, documents, expiredOffersWarning, factory, history, id, manager, number, quotations, requestDate, status]`

`dismissal`: `[at, by, deletedQuotationCodes, reason]`. `history` (cada elemento): `[actor, at, from, quotationCode, reason, to, user]`.

## Permisos

- Permitidos: `EC`.
- Denegados (`403 FORBIDDEN`): todo rol sin `EC`, incluido `ERP`.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: la vigencia se mide contra la fecha del día en Córdoba. Con fecha 2026-11-20: `expiresAt` 2026-11-20 o posterior = vigente (bloquea); 2026-11-19 o anterior = vencida (no bloquea).
- Otros: `reason` 1 a 500 caracteres; `POST …/dismissal` responde `200` (no `201`); sin `DELETE`.

## Dudas e inconsistencias

1. Cotizaciones en `blockingQuotations` y mensaje cuando conviven adjudicada y vigente (HU esc. 5) — `API_CONTRACT_SPRINT_4.md:4040-4042` dice que el cuerpo trae "las cotizaciones que lo impiden" y `:4049`/`:4058-4060` dan dos mensajes (vigentes / adjudicadas); no define el mensaje cuando hay ambas ni si `blockingQuotations` incluye también las adjudicadas. `hu-62:43-45` dice solo "informa el motivo".
2. Precedencia de errores no definida — `API_CONTRACT_SPRINT_4.md:4022-4062` lista 400, 403, 404 y 409 sin orden; falta saber qué responde un cuerpo inválido sobre una solicitud `DISMISSED`/`CONCLUDED` (400 o 409 `QUOTATION_REQUEST_CLOSED`), y un `reason` inválido con cotización vigente.
3. `reason` solo con espacios o de tipo no String — `API_CONTRACT_SPRINT_4.md:3963` dice "No vacío. Hasta 500 caracteres" (sin aclarar `trim` ni el mensaje para no-string); `04-actores-y-casos-de-uso.md:1067` dice "valida que el motivo no esté vacío".
4. Texto libre del motivo — `04-actores-y-casos-de-uso.md:1088` dice "A validar: si el motivo es texto libre … o se elige de un catálogo"; `API_CONTRACT_SPRINT_4.md:3963` lo define como String libre. Pendiente de confirmar con el Product Owner.
5. Estado parcial en la HU — `hu-62:41-45` nombra solo "Adjudicado"; `API_CONTRACT_SPRINT_4.md:3972` y `06-maquinas-de-estado.md:107` agregan `AWARDED` y `PARTIALLY_AWARDED` (escenario 16 sale del contrato, no de la HU).
6. Historial de un borrador eliminado — `02-reglas-de-negocio.md` RN49 (L390) dice que el historial no se modifica; `API_CONTRACT_SPRINT_4.md:7743-7750` (D-126) elimina el del borrador. Ya registrada como DOC-51 (`inconsistencias-documentales.md:53`), decidida en el contrato; el escenario 21 sigue al contrato.
7. Falla del escenario 10 sin código — `hu-62:72-78` y `API_CONTRACT_SPRINT_4.md:3996-3997` piden rollback y reintento, pero ninguna define status ni `code` de la respuesta de error.
