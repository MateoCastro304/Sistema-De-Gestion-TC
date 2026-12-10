# Escenarios — HU-14 Registrar Cotización (CU-14)

Escrito por: analista-spec · 2026-12-08
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14-registrar-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-14-registrar-cotizacion.md` L13-175 | escenarios 1…24; fuera de alcance (ítem DTC-228, condiciones DTC-229, conjuntos DTC-230, informe DTC-8) |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-14 L381-441 | pasos 1-16, A1-A13, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN04 L89-100, RN05 L102-109, RN45 L58-74, RN48 L76-83, RN25 L280-293, RN28 L309-315, RN29 L317-321, RN31 L353-368, RN32 L370-376, RN47 L171 | numeración, estados, responsable, vencimiento, operaciones por estado |
| Máquina de estados | `06-maquinas-de-estado.md` §1 C1-C4 (L42-45), §2 T2-T5 (L99-102) | transiciones de cotización y solicitud; ilegales L56-62 |
| Permisos | `07-matriz-rbac.md` L36-39; `Matriz de permisos.md` L51, L55 | CU-14 solo EC; consulta ERP y EC |
| Contrato | `API_CONTRACT_SPRINT_3.md` §3.12 L3708-4410 (`POST/GET/PATCH/DELETE /quotations`, `POST …/issue`), §2 enums L228-267, §5.2-5.3 L6000-6150, D-61, D-73 | endpoint, campos, errores |
| Inconsistencias | `docs/seguimiento/inconsistencias-documentales.md` | sin entradas sobre HU-14 / CU-14 / DTC-1 |

Alcance de la API para HU-14: `POST /quotations`, `PATCH /quotations/{quotationId}`, `DELETE /quotations/{quotationId}`,
`POST /quotations/{quotationId}/issue` y `GET /quotations/{quotationId}` (esc. 13). Los escenarios 2, 3, 4, 5, 12,
15, 18 y 23 son de cliente (el contrato dice que no llaman a la API o que el valor lo resuelve el cliente).

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; CU-14 p.6; RN45; C1/T2 | solicitud COT-123 `PENDING`; EC autenticado | `POST /quotations` con `requestId`, `currency`, `exchangeRate`, `validityDays`, `notes` opcional | se crea `COT-123-1` en `DRAFT`, `responsible` = EC de la sesión, sin ítems ni condiciones; la solicitud pasa a `IN_QUOTATION` | `201` recurso cotización, `code` `COT-123-1`, `sequence` 1, `status` `DRAFT`, `request.status` `IN_QUOTATION` |
| 2 | HU esc. 2 | EC cotiza COT-123 | formulario | muestra número, fábrica, encargado, fecha, n.º de pedido, descripción y documentación | cliente: datos vía `request` del recurso y `GET /quotation-requests/{requestId}`; sin escenario de API propio |
| 3 | HU esc. 3 | solicitud sin n.º de pedido ni archivos | EC la cotiza | el cliente avisa; carga normal | `201` con `request.customerReference` `null` |
| 4 | HU esc. 4; contrato D-61 | formulario de datos generales | se propone dólar y plazo | cliente: dólar de `GET /exchange-rate`; plazo 7 fijo del front; ambos editables | la API no expone ni impone el plazo propuesto |
| 5 | HU esc. 5; CU A12 | API externa del dólar no disponible | `GET /exchange-rate` | campo vacío para que el EC lo ingrese | `502 EXCHANGE_RATE_UNAVAILABLE` (contrato L2260-2271) |
| 6 | HU esc. 6; RN48; contrato L3830 | solicitud asignada al EC "A"; EC "B" autenticado | `POST /quotations` | `responsible` = "B"; la solicitud sigue asignada a "A" | `201`, `responsible.id` = B, `request.assignee.id` = A |
| 7 | HU esc. 7; T3 | solicitud con `COT-123-1` (`IN_QUOTATION`) | `POST /quotations` | se numera `COT-123-2`; solicitud sigue `IN_QUOTATION` | `201`, `code` `COT-123-2`, `sequence` 2 |
| 8 | HU esc. 8; RN04; contrato L3788 | solicitud con `COT-123-1` y `COT-123-2`; `-2` eliminado | `POST /quotations` | se numera `COT-123-3` | `201`, `code` `COT-123-3`, `sequence` 3 |
| 9 | HU esc. 9; RN04 nota; contrato L3790 | dos EC crean a la vez para la misma solicitud | dos `POST /quotations` simultáneos | números distintos, sin error | dos `201` con `sequence` distintos |
| 10a | HU esc. 10; RN05; contrato L3868 | solicitud `CONCLUDED` | `POST /quotations` | no se crea | `409 Conflict`, `QUOTATION_REQUEST_CLOSED`, sin `details` |
| 10b | HU esc. 10; RN05 | solicitud `DISMISSED` | `POST /quotations` | no se crea | `409 Conflict`, `QUOTATION_REQUEST_CLOSED` |
| 11a | HU esc. 11; contrato L3857 | falta `currency` | `POST /quotations` | no se crea; solicitud no cambia de estado | `400 VALIDATION_ERROR`, `details` `[{field:"currency", message:"Elegí la moneda de la cotización"}]` |
| 11b | HU esc. 11; contrato L3858 | falta `exchangeRate` | idem | idem | `400 VALIDATION_ERROR`, `[{field:"exchangeRate", message:"Ingresá el valor del dólar"}]` |
| 11c | HU esc. 11; contrato L3859 | `exchangeRate` ≤ 0 | idem | idem | `400 VALIDATION_ERROR`, `[{field:"exchangeRate", message:"El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)"}]` |
| 11d | contrato L3818, L3859 | `exchangeRate` con 3 decimales | idem | idem | `400 VALIDATION_ERROR`, mismo `details` que 11c |
| 11e | HU esc. 11; contrato L3860 | falta `validityDays` | idem | idem | `400 VALIDATION_ERROR`, `[{field:"validityDays", message:"Ingresá el plazo de validez"}]` |
| 11f | HU esc. 11; CU A2; contrato L3861 | `validityDays` no entero o ≤ 0 | idem | idem | `400 VALIDATION_ERROR`, `[{field:"validityDays", message:"El plazo de validez tiene que ser un número entero de días hábiles mayor a 0"}]` |
| 11g | contrato L3819 | `validityDays` > 365 | idem | no se crea | `400 VALIDATION_ERROR` sobre `validityDays` (mensaje no definido: ver duda 3) |
| 11h | contrato L3820 | `notes` de más de 1000 caracteres | idem | no se crea | `400 VALIDATION_ERROR` sobre `notes` (mensaje no definido: ver duda 3) |
| 11i | contrato L3862 | `requestId` inexistente | idem | no se crea | `400 VALIDATION_ERROR`, `[{field:"requestId", message:"No existe una solicitud con ese identificador."}]` |
| 11j | contrato L3816 | `notes` `null` u omitido | idem | se crea | `201`, `notes` `null` |
| 11k | HU esc. 11 (solicitud no cambia) | cualquiera de 11a-11i | tras el rechazo | la solicitud conserva su estado y no existe la cotización | verificación de estado, sin respuesta propia |
| 12 | HU esc. 12; CU A3; contrato L3834 | EC cancela antes de confirmar | cancelar | no se llama a la API; nada se crea | cliente |
| 13 | HU esc. 13; CU A1; contrato L4027 | borrador con ítems | `GET /quotations/{quotationId}` | devuelve todo lo registrado (datos generales, `items`, `commercialConditions`, `totals`, `request`) | `200` recurso cotización; para EC con desglose de costos |
| 14a | HU esc. 14; CU A4; RN32; contrato L4270-4293 | borrador | `PATCH` con `exchangeRate`, `validityDays` y/o `notes` válidos | se actualizan los datos; el `code` no cambia; no se crea otra cotización; no se registra historial | `200` recurso cotización |
| 14b | HU esc. 14; contrato L4279 | borrador | `PATCH` con `currency` | la moneda no se modifica | `400 VALIDATION_ERROR`, mensaje "La moneda no se puede modificar" (`field` no definido: ver duda 4) |
| 14c | contrato L4276-4277, L4295 | borrador | `PATCH` con cuerpo vacío | rechaza | `400 VALIDATION_ERROR` (`details` no definido: ver duda 4) |
| 14d | contrato L4276 | borrador | `PATCH` con `exchangeRate` ≤ 0 o 3 decimales, `validityDays` inválido, `notes` > 1000 | rechaza; mismas restricciones que la creación | `400 VALIDATION_ERROR`, mismos `details` que 11c/11f |
| 14e | RN28; contrato L4286 | borrador con ítems y precios | `PATCH` cambia `exchangeRate` | costos y precios de los ítems no se recalculan | `200`, `items[].unitPrice`/`totalPrice` y `totals` iguales a antes |
| 15 | HU esc. 15; CU A9 | EC cargando un borrador | abandona | el borrador queda con lo registrado | cliente; verificable con `GET` (esc. 13) |
| 16 | HU esc. 16; CU A10; T4; contrato L4326 | `COT-123-1` única cotización de la solicitud | `DELETE /quotations/{quotationId}` | deja de existir con ítems, condiciones y vínculos a archivos (los archivos se conservan); solicitud vuelve a `PENDING` | `204` sin cuerpo; luego `GET` → `404 QUOTATION_NOT_FOUND` |
| 17 | HU esc. 17; contrato L4327 | solicitud con borrador `-1` y `-2` en `QUOTED` | `DELETE` del borrador | `-1` deja de existir; solicitud sigue `IN_QUOTATION` | `204` |
| 18 | HU esc. 18; contrato L4329 | EC no confirma la eliminación | no confirma | el borrador se conserva | cliente; no se llama a la API |
| 19 | HU esc. 19; CU p.15; RN29; contrato L4354-4373 | borrador con ≥ 1 ítem y condición de pago, `exchangeRate` 1050, `validityDays` 7; hoy viernes 20/11/2026 | `POST /quotations/{quotationId}/issue` sin cuerpo | `quotedAt` `2026-11-20`; `exchangeRate` 1050 conservado; precio final calculado; `expiresAt` `2026-12-01`; `status` `QUOTED`; `projectedExpiresAt` `null` | `200` recurso cotización |
| 20 | HU esc. 20; RN29; contrato L4360 | período de validez con un feriado de lunes a viernes | `POST …/issue` | el feriado cuenta como día hábil | `200`; `expiresAt` = `quotedAt` + `validityDays` hábiles (lunes a viernes) |
| 21 | HU esc. 21; CU A13; contrato L4382 | borrador sin ítems | `POST …/issue` | no se emite | `422 Unprocessable Content`, `QUOTATION_WITHOUT_ITEMS` |
| 22 | HU esc. 22; CU A13; contrato L4395 | borrador con ítems y sin condición de pago | `POST …/issue` | no se emite | `422 Unprocessable Content`, `PAYMENT_TERMS_REQUIRED` |
| 22b | contrato L4408 | borrador sin ítems y sin condición de pago | `POST …/issue` | prevalece la falta de ítems | `422`, `QUOTATION_WITHOUT_ITEMS` |
| 23 | HU esc. 23; CU A8; contrato L4366 | EC no confirma la emisión | no confirma | la cotización sigue en `DRAFT`; no se llama a la API | cliente |
| 24 | HU esc. 24; RN31 | cotización `QUOTED` | `DELETE /quotations/{quotationId}` | no se elimina | `409 Conflict`, `QUOTATION_NOT_DRAFT` |
| 25 | RN31; 06 §1 L56-62; contrato L4299 | cotización `QUOTED` | `PATCH /quotations/{quotationId}` | no se modifica | `409 Conflict`, `QUOTATION_NOT_DRAFT` |
| 26 | RN31; C4 solo desde `Borrador`; contrato L4378 | cotización `QUOTED` | `POST …/issue` | no se vuelve a emitir; `quotedAt` y `expiresAt` no cambian | `409 Conflict`, `QUOTATION_NOT_DRAFT` |
| 27 | RN25; contrato L4358 | borrador con ítems y descuentos | `POST …/issue` | `totals.finalPrice` = suma de precios totales de ítems con descuentos | `200`, `totals` consistente con RN25 |
| 28 | RN47; contrato L4324 | borrador cuyos ítems usan piezas nuevas que solo figuran ahí | `DELETE` | esas piezas se eliminan | `204` |
| 29 | RN04; contrato L3733-3734 | creación | `POST /quotations` | `code` = código de solicitud + `-` + `sequence` | `201` |
| 30 | HU esc. 1; contrato L3744-3745 | borrador recién creado | respuesta | `quotedAt` `null`, `expiresAt` `null`, `projectedExpiresAt` = vencimiento si se emitiera hoy, `createdAt` ISO 8601 | `201` |
| 31 | contrato L3725; D-73 | borrador creado por EC "A" | EC "B" hace `PATCH`, `DELETE` o `issue` | cualquier EC opera el borrador | `200` / `204` / `200` |
| 32 | RN32; CU obs. L441 | borrador | `PATCH` | no existe registro en historial | sin historial |

### Validaciones transversales

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 33 | contrato §5.3 | `quotationId` no entero, en `PATCH`, `DELETE`, `issue` y `GET` | la petición | rechaza | `400 Bad Request`, `INVALID_PATH_PARAMETER`, `details` `[{field:"quotationId", message:"Debe ser un número entero válido."}]` (forma de L1224-1240; `message` del mensaje y `field` exactos no fijados: ver duda 5) |
| 34 | contrato L4264, L4297, L4338, L4376 | `quotationId` inexistente (o borrador eliminado) | `GET`, `PATCH`, `DELETE`, `issue` | no existe | `404 Not Found`, `QUOTATION_NOT_FOUND` |
| 35 | contrato §5.3 L6081 | sin token, token adulterado, sesión cerrada | los cinco endpoints | no autenticado | `401 Unauthorized`, `UNAUTHENTICATED` (o `ACCESS_TOKEN_EXPIRED` / `SESSION_EXPIRED` según estado de la sesión) |
| 36 | RBAC L38; contrato L3864 | rol sin `EC` (`ERP`, `JT`, `ER`, `AT`, `AS`) | `POST /quotations`, `PATCH`, `DELETE`, `issue` | denegado | `403 Forbidden`, `FORBIDDEN` |
| 37 | contrato L4029; RBAC L39 | rol `ERP` | `GET /quotations/{quotationId}` | permitido; ítems sin desglose de costos (las claves no viajan) | `200` |
| 38 | contrato L4029; RBAC L39 | rol sin `ERP` ni `EC` (`JT`, `ER`, `AT`, `AS`) | `GET /quotations/{quotationId}` | denegado | `403 FORBIDDEN` |
| 39 | contrato L4260 | usuario con `ERP` y `EC` | `GET` | recibe versión de EC | `200` con desglose |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — (`PATCH`, `issue`, `GET`) |
| 201 | — | — | — | — (`POST /quotations`) |
| 204 | — | — | sin cuerpo | — (`DELETE`) |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "currency", "message": "Elegí la moneda de la cotización" }]` | "Los datos enviados no son válidos." |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "exchangeRate", "message": "Ingresá el valor del dólar" }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "exchangeRate", "message": "El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)" }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "validityDays", "message": "Ingresá el plazo de validez" }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "validityDays", "message": "El plazo de validez tiene que ser un número entero de días hábiles mayor a 0" }]` | |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "requestId", "message": "No existe una solicitud con ese identificador." }]` | |
| 400 | Bad Request | VALIDATION_ERROR | PATCH con `currency`: mensaje "La moneda no se puede modificar"; `field` no definido | |
| 400 | Bad Request | INVALID_PATH_PARAMETER | `[{ "field": "quotationId", "message": "Debe ser un número entero válido." }]` (forma del contrato en otros recursos) | |
| 401 | Unauthorized | UNAUTHENTICATED / ACCESS_TOKEN_EXPIRED / SESSION_EXPIRED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_REQUEST_CLOSED | — (sin `details`) | "La solicitud está cerrada: no admite nuevas cotizaciones." |
| 409 | Conflict | QUOTATION_NOT_DRAFT | — | "La cotización ya fue emitida: solo se modifica un borrador." |
| 422 | Unprocessable Content | QUOTATION_WITHOUT_ITEMS | — | "La cotización no tiene ítems. Agregá al menos uno para poder emitirla." |
| 422 | Unprocessable Content | PAYMENT_TERMS_REQUIRED | — | "Registrá la condición de pago en las condiciones comerciales antes de emitir la cotización." |

## Forma del recurso de éxito

Claves, ordenadas alfabéticamente: `[code, commercialConditions, createdAt, currency, exchangeRate, expiresAt, id, items, notes, projectedExpiresAt, quotedAt, request, responsible, sequence, status, totals, validityDays]`

- `request`: `assignee{firstName,id,lastName}`, `code`, `customerReference`, `description`, `factory{code,id,legalName,paymentTerms}`, `id`, `manager{factoryId,firstName,id,lastName}`, `requestDate`, `status`.
- `responsible`: `firstName`, `id`, `lastName`.
- `totals`: `discountTotal`, `downPaymentAmount`, `finalPrice`, `generalDiscountAmount`, `itemDiscountsAmount`, `subtotal`.
- `commercialConditions`: `null` si no se registraron.
- `items`: la forma depende del rol (el `ERP` no recibe las claves del desglose de costos); detalle en 3.13 (fuera de alcance de HU-14, DTC-228).
- `DELETE`: `204` sin cuerpo.

## Permisos

- Permitidos: `EC` para `POST /quotations`, `PATCH`, `DELETE`, `POST …/issue` (cualquier EC, D-73). `ERP` y `EC` para `GET /quotations/{quotationId}`.
- Denegados (`403 FORBIDDEN`): cualquier rol sin `EC` en las escrituras; sin `ERP` ni `EC` en la lectura.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: viernes 20/11/2026, `quotedAt` `2026-11-20`, `validityDays` 7, `expiresAt` `2026-12-01`, `exchangeRate` 1050 (HU esc. 19; RN29; contrato L4362). La fecha del día es la de Córdoba (contrato L4356).
- Otros: `exchangeRate` con hasta dos decimales y > 0; `validityDays` entero 1…365; `notes` hasta 1000 caracteres; el contrato da un solo ejemplo numérico de vencimiento (sin ejemplo con feriado).

## Dudas e inconsistencias

1. Plazo de validez propuesto: parametrizable o fijo — `HU-14:37` (esc. 4), `CU-14:401` (paso 2) y `RN29:319` ("parametrizable, RNF15") dicen que el plazo propuesto es "el parametrizado"; `API_CONTRACT_SPRINT_3.md:3828-3829` (D-61) dice que es un valor fijo del frontend y que la API no lo expone ni lo impone. Sin impacto en el backend si se sigue el contrato.
2. Guarda de emisión en la máquina de estados — `06-maquinas-de-estado.md:17` (diagrama) dice `[≥ 1 ítem]`; `06-maquinas-de-estado.md:45` (C4), `CU-14:433` (A13) y `HU-14:135` dicen ≥ 1 ítem y condición de pago.
3. Mensajes de `details` no definidos para `validityDays` > 365, `notes` > 1000 caracteres, `currency` con valor fuera de `ARS`/`USD`, `requestId` ausente o no entero, `exchangeRate` no numérico — `API_CONTRACT_SPRINT_3.md:3814-3820` fija las restricciones; `:3855-3862` no da `field`/`message` para esos casos.
4. `PATCH /quotations/{quotationId}` — `API_CONTRACT_SPRINT_3.md:4279` y `:4295` dicen `400 VALIDATION_ERROR` ("La moneda no se puede modificar", cuerpo vacío) sin indicar `field` ni `message` del cuerpo vacío.
5. `INVALID_PATH_PARAMETER` de cotizaciones — `API_CONTRACT_SPRINT_3.md:4262`, `:4296`, `:4337`, `:4375` solo nombran el código; el `field` y el `message` exactos del identificador `quotationId` no están (el ejemplo de `:1224-1240` es de empleados).
6. Orden de validación — `API_CONTRACT_SPRINT_3.md:3851-3879` no dice qué responde `POST /quotations` si hay un `400` y una solicitud cerrada a la vez, ni cuándo es `403` frente a `400`. Para `issue` (`:4375-4408`) tampoco precisa el orden entre `409 QUOTATION_NOT_DRAFT` y los `422`; sí lo fija para ítems y condiciones (`:5140-5141`, `:5292-5295`).
7. Solicitud inexistente en `POST /quotations` — `API_CONTRACT_SPRINT_3.md:3862` responde `400 VALIDATION_ERROR` sobre `requestId`; el catálogo (`:6129`) reserva `404 QUOTATION_REQUEST_NOT_FOUND` para `/quotation-requests/{requestId}` y sus subrutas. Es coherente, pero el status difiere del `404` de los demás recursos inexistentes.
8. Escenario 20 sin valor esperado — `HU-14:143-147` no da fechas con feriado; `API_CONTRACT_SPRINT_3.md:4360-4363` solo da el ejemplo del 20/11 al 01/12. El resultado se deduce de la regla (lunes a viernes), no de un valor literal de las fuentes.
9. Lectura de un borrador por el `ERP` — `07-matriz-rbac.md:39` ("retomar un borrador, solo EC") y `API_CONTRACT_SPRINT_3.md:4041` ("El `ERP` no la ve") frente a `:4029` (`GET` abierto a `ERP` o `EC`) y `:4041-4042` (aviso al `ERP`): el contrato resuelve que el `ERP` recibe `200` y la restricción es de pantalla; confirmar que la API no debe negar el borrador al `ERP`.
