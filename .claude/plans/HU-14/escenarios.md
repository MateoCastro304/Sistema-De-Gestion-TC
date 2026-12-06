# Escenarios — HU-14 Registrar Cotización (CU-14, DTC-1)

Escrito por: analista-spec · 2026-12-06
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14-registrar-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-14-registrar-cotizacion.md` L13-172 | escenarios 1…24; fuera de alcance (ítems DTC-228, condiciones DTC-229, conjuntos DTC-230, informe DTC-8) |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-14 L381-441 | pasos 1-16, A1-A13 |
| Reglas de negocio | `02-reglas-de-negocio.md` RN04 (L88), RN05 (L101), RN25 (L279), RN28 (L308), RN29 (L316), RN31 (L352), RN32 (L369), RN45 (L57), RN48 (L75) | numeración, solicitud abierta, moneda fija, vencimiento en días hábiles sin feriados, estados, sin historial en borrador |
| Máquina de estados | `06-maquinas-de-estado.md` §1 C1-C4 (L42-45), ilegales L56-62; §2 T2-T5 (L99-102) | creación, eliminación, emisión; solicitud PENDING/IN_QUOTATION |
| Permisos | `07-matriz-rbac.md` L37-38; contrato §3.12 | CU-14: solo EC; ERP y EC leen |
| Contrato | §3.12 L3633-4237 (`POST/GET/PATCH/DELETE /quotations`, `POST …/issue`); enums L229-268; catálogo de errores L5798-5808; D-61, D-65, D-73 | campos, restricciones, efectos, errores |
| Inconsistencias | `inconsistencias-documentales.md` | nada registrado sobre HU-14 |

## Escenarios

Prefijo: POST = `POST /quotations`; GET = `GET /quotations/{id}`; PATCH; DEL = `DELETE`; ISS = `POST /quotations/{id}/issue`.
"Cliente" = el escenario no llama a la API o lo resuelve el frontend; no tiene respuesta de backend propia.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1, CU paso 6, C1/T2 | solicitud COT-123 `PENDING`; EC | POST con `requestId`, `currency`, `exchangeRate`, `validityDays`, `notes` opcional | cotización `COT-123-1`, `sequence` 1, `DRAFT`, sin ítems, `commercialConditions` null, `quotedAt`/`expiresAt` null, `responsible` = EC de la sesión; solicitud pasa a `IN_QUOTATION` | `201` recurso cotización (`request.status` = `IN_QUOTATION`) |
| 2 | HU esc. 1, contrato POST | `notes` omitido o `null` | POST válido | se crea igual | `201`, `notes` null |
| 3 | HU esc. 6, RN48, D-73 | solicitud asignada al EC "A" | EC "B" hace POST | `responsible` = B; `request.assignee` sigue siendo A | `201` |
| 4 | HU esc. 7, T3 | solicitud con COT-123-1 (`IN_QUOTATION`) | POST | `COT-123-2`, `sequence` 2; solicitud sigue `IN_QUOTATION` | `201` |
| 5 | HU esc. 8, RN04, C3 | COT-123-1 y -2, -2 eliminado | POST | `COT-123-3` | `201` |
| 6 | HU esc. 9 | dos POST simultáneos sobre la misma solicitud | ambos se procesan | números distintos, sin error por duplicado | dos `201` con `code` distinto |
| 7 | HU esc. 10, RN05 | solicitud `CONCLUDED` | POST | no se crea | `409 QUOTATION_REQUEST_CLOSED` |
| 8 | HU esc. 10, RN05 | solicitud `DISMISSED` | POST | no se crea | `409 QUOTATION_REQUEST_CLOSED` |
| 9 | HU esc. 11, contrato POST | falta `currency` | POST | no se crea; solicitud sin cambio | `400 VALIDATION_ERROR`, `details` `currency` "Elegí la moneda de la cotización" |
| 10 | HU esc. 11 | falta `exchangeRate` | POST | ídem | `400`, `exchangeRate` "Ingresá el valor del dólar" |
| 11 | HU esc. 11 | `exchangeRate` 0 o negativo | POST | ídem | `400`, `exchangeRate` "El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)" |
| 12 | contrato POST | `exchangeRate` con 3 decimales | POST | ídem | `400`, `exchangeRate` (mismo mensaje que 11) |
| 13 | HU esc. 11 | falta `validityDays` | POST | ídem | `400`, `validityDays` "Ingresá el plazo de validez" |
| 14 | HU esc. 11 | `validityDays` 0, negativo o no entero | POST | ídem | `400`, `validityDays` "El plazo de validez tiene que ser un número entero de días hábiles mayor a 0" |
| 15 | contrato POST | `validityDays` 366 | POST | ídem (tope 365) | `400 VALIDATION_ERROR`, `validityDays` (mensaje no especificado, ver duda 2) |
| 16 | contrato POST | `notes` de más de 1000 caracteres | POST | no se crea | `400 VALIDATION_ERROR`, `notes` (mensaje no especificado) |
| 17 | contrato POST | `currency` fuera de `ARS`/`USD` | POST | no se crea | `400 VALIDATION_ERROR`, `currency` (mensaje no especificado, ver duda 3) |
| 18 | contrato POST | `requestId` inexistente | POST | no se crea | `400 VALIDATION_ERROR`, `requestId` "No existe una solicitud con ese identificador." |
| 19 | HU esc. 11 | cualquier `400` de POST | POST inválido sobre solicitud `PENDING` | no se crea cotización y la solicitud sigue `PENDING` | verificación posterior de estado |
| 20 | RBAC L37, contrato POST | sin sesión | POST | — | `401 UNAUTHENTICATED` |
| 21 | RBAC L37 | usuario ERP, JT, ER, AS sin `EC` | POST | — | `403 FORBIDDEN` |
| 22 | HU esc. 13, CU A1 | borrador con ítems cargados; EC | GET | devuelve todo lo registrado (datos generales, ítems, condiciones, `totals`, `projectedExpiresAt` = vencimiento si se emitiera hoy) | `200` recurso con rol EC (con desglose) |
| 23 | HU esc. 15, CU A9 | EC abandona la carga | GET posterior | queda `DRAFT` con lo registrado | `200`, `status` `DRAFT` |
| 24 | contrato GET, D-65 | usuario solo `ERP` | GET | ítems sin campos de desglose (no viajan) | `200` |
| 25 | contrato GET | `quotationId` inexistente | GET | — | `404 QUOTATION_NOT_FOUND` |
| 26 | contrato GET | `quotationId` no numérico | GET | — | `400 INVALID_PATH_PARAMETER`, `details` `quotationId` |
| 27 | contrato GET | sin sesión | GET | — | `401 UNAUTHENTICATED` |
| 28 | RBAC L38 | rol sin `ERP` ni `EC` | GET | — | `403 FORBIDDEN` |
| 29 | HU esc. 14, CU A4 | borrador | PATCH con `exchangeRate`, `validityDays` y/o `notes` válidos | se actualizan; mismo `id` y `code`; no se crea otra cotización; sin historial | `200` recurso |
| 30 | HU esc. 14, contrato PATCH | borrador | PATCH con `currency` | moneda no se modifica | `400 VALIDATION_ERROR`, `currency` "La moneda no se puede modificar" |
| 31 | contrato PATCH | borrador | PATCH con cuerpo vacío | — | `400 VALIDATION_ERROR` (field no especificado, ver duda 4) |
| 32 | contrato PATCH | borrador | PATCH con `exchangeRate` ≤0 / 3 decimales, `validityDays` inválido o `notes` >1000 | misma restricción que la creación | `400 VALIDATION_ERROR` |
| 33 | contrato PATCH, RN28 | borrador con ítems | PATCH cambia `exchangeRate` | costos y precios de los ítems no se recalculan | `200`, `totals` y precios sin cambio |
| 34 | RN32, contrato PATCH | borrador | PATCH | no se registra historial | verificación posterior |
| 35 | contrato PATCH, RN31 | cotización `QUOTED` | PATCH | — | `409 QUOTATION_NOT_DRAFT` |
| 36 | contrato PATCH | `quotationId` inexistente | PATCH | — | `404 QUOTATION_NOT_FOUND` |
| 37 | contrato PATCH | `quotationId` no numérico | PATCH | — | `400 INVALID_PATH_PARAMETER` |
| 38 | contrato PATCH | sin sesión | PATCH | — | `401 UNAUTHENTICATED` |
| 39 | RBAC L37 | rol sin `EC` (incl. ERP) | PATCH | — | `403 FORBIDDEN` |
| 40 | D-73 | borrador cuyo responsable es otro EC | PATCH / DEL / ISS por un EC distinto | se permite | `200` / `204` / `200` |
| 41 | HU esc. 16, C3/T4 | borrador COT-123-1 única cotización | DEL | cotización inexistente (con ítems y condiciones); solicitud vuelve a `PENDING` | `204` sin cuerpo |
| 42 | HU esc. 17, T3 | borrador COT-123-1 y COT-123-2 `QUOTED` | DEL de COT-123-1 | se elimina; solicitud sigue `IN_QUOTATION` | `204` |
| 43 | HU esc. 8, contrato DEL | -2 eliminado | POST posterior | número no reutilizado (ver 5) | `201` `COT-123-3` |
| 44 | HU esc. 24, RN31 | cotización `QUOTED` | DEL | no se elimina | `409 QUOTATION_NOT_DRAFT` |
| 45 | contrato DEL | `quotationId` inexistente (o ya eliminado) | DEL | — | `404 QUOTATION_NOT_FOUND` |
| 46 | contrato DEL | `quotationId` no numérico | DEL | — | `400 INVALID_PATH_PARAMETER` |
| 47 | contrato DEL | sin sesión | DEL | — | `401 UNAUTHENTICATED` |
| 48 | RBAC L37 | rol sin `EC` | DEL | — | `403 FORBIDDEN` |
| 49 | contrato DEL, RN47 | borrador con ítems y piezas solo suyas | DEL | se eliminan ítems, condiciones y vínculos a archivos (los archivos se conservan); las piezas que solo figuraban en sus ítems se eliminan | `204` |
| 50 | HU esc. 19, RN29, C4 | borrador con ≥1 ítem y condición de pago, `exchangeRate` 1050, `validityDays` 7; hoy viernes 20/11/2026 (Córdoba) | ISS | `quotedAt` 2026-11-20; `exchangeRate` 1050 conservado; `finalPrice` calculado; `expiresAt` 2026-12-01; `status` `QUOTED` | `200` recurso `QUOTED` |
| 51 | HU esc. 20, RN29 | plazo cuyo período incluye un feriado lun-vie | ISS | el feriado cuenta como hábil | `200`, `expiresAt` sin descontar el feriado |
| 52 | HU esc. 19 | emisión con sábados/domingos en el período | ISS | no se cuentan | `200` (ver 50) |
| 53 | HU esc. 21, A13, C4 | borrador sin ítems (con condición de pago) | ISS | no se emite; sigue `DRAFT` | `422 QUOTATION_WITHOUT_ITEMS` |
| 54 | HU esc. 22, A13 | borrador con ítems sin condición de pago | ISS | no se emite; sigue `DRAFT` | `422 PAYMENT_TERMS_REQUIRED` |
| 55 | contrato ISS | borrador sin ítems y sin condición de pago | ISS | prevalece el de ítems | `422 QUOTATION_WITHOUT_ITEMS` |
| 56 | RN31, contrato ISS | cotización `QUOTED` | ISS | — | `409 QUOTATION_NOT_DRAFT` |
| 57 | contrato ISS | `quotationId` inexistente | ISS | — | `404 QUOTATION_NOT_FOUND` |
| 58 | contrato ISS | `quotationId` no numérico | ISS | — | `400 INVALID_PATH_PARAMETER` |
| 59 | contrato ISS | sin sesión | ISS | — | `401 UNAUTHENTICATED` |
| 60 | RBAC L37 | rol sin `EC` | ISS | — | `403 FORBIDDEN` |
| 61 | contrato ISS, RN25 | borrador válido | ISS | precios de ítems y precio final recalculados con los datos vigentes | `200`, `totals.finalPrice` |
| 62 | HU esc. 2 | EC cotiza COT-123 | Cliente: formulario | muestra datos de la solicitud (viajan en `request` y en `GET /quotation-requests/{id}`) | Cliente |
| 63 | HU esc. 3 | solicitud sin pedido ni archivos | Cliente: formulario | aviso; permite cargar | Cliente (`customerReference` null) |
| 64 | HU esc. 4, D-61 | inicio de carga | Cliente: formulario | propone dólar de `GET /exchange-rate` y 7 días fijos del frontend | Cliente |
| 65 | HU esc. 5 | `GET /exchange-rate` responde `502` | Cliente: formulario | campo dólar vacío | Cliente |
| 66 | HU esc. 12, CU A3 | EC cancela antes de confirmar | — | no se llama a la API; sin cotización ni cambio de estado | Cliente |
| 67 | HU esc. 18 | EC no confirma eliminar | — | no se llama a la API; borrador se conserva | Cliente |
| 68 | HU esc. 23, CU A8 | EC no confirma la emisión | — | no se llama a la API; sigue `DRAFT` | Cliente |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo) |
| --- | --- | --- | --- | --- |
| 201 | — | — | — | — |
| 200 | — | — | — | — |
| 204 | — | — | sin cuerpo | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "currency", "message": "Elegí la moneda de la cotización" }]`, `exchangeRate` ("Ingresá el valor del dólar" / "El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)"), `validityDays` ("Ingresá el plazo de validez" / "El plazo de validez tiene que ser un número entero de días hábiles mayor a 0"), `requestId` ("No existe una solicitud con ese identificador."); en PATCH `currency` "La moneda no se puede modificar" | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_PATH_PARAMETER | `[{ "field": "quotationId", "message": "Debe ser un número entero válido." }]` (forma tomada del ejemplo de empleados, L1224-1233; el contrato de cotizaciones solo nombra el código) | |
| 401 | Unauthorized | UNAUTHENTICATED (también `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED`) | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_REQUEST_CLOSED (POST) / QUOTATION_NOT_DRAFT (PATCH, DEL, ISS) | — | |
| 422 | Unprocessable Content | QUOTATION_WITHOUT_ITEMS / PAYMENT_TERMS_REQUIRED (ISS) | — | |

## Forma del recurso de éxito

Claves, ordenadas alfabéticamente: `code`, `commercialConditions`, `createdAt`, `currency`, `exchangeRate`, `expiresAt`, `id`, `items`, `notes`, `projectedExpiresAt`, `quotedAt`, `request`, `responsible`, `sequence`, `status`, `totals`, `validityDays`.
`request`: `assignee`, `code`, `customerReference`, `description`, `factory`, `id`, `manager`, `requestDate`, `status`.
`totals`: `discountTotal`, `downPaymentAmount`, `finalPrice`, `generalDiscountAmount`, `itemDiscountsAmount`, `subtotal`.
`projectedExpiresAt` solo con valor en `DRAFT`; `quotedAt` y `expiresAt` null en `DRAFT`.

## Permisos

- Permitidos: `EC` (crear, modificar, eliminar, emitir); lectura `ERP` o `EC`. Cualquier EC opera cualquier borrador (D-73).
- Denegados (`403 FORBIDDEN`): escritura para todo rol sin `EC` (incluye `ERP`); lectura para roles sin `ERP` ni `EC`.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: fecha del día en Córdoba. Emisión viernes 20/11/2026, `validityDays` 7, lun-vie sin feriados, `expiresAt` = 2026-12-01.
- Otros: `exchangeRate` 1050 conservado al emitir; ejemplo de creación `exchangeRate` 1385.5, `validityDays` 7. `Currency`: `ARS`, `USD`.

## Dudas e inconsistencias

1. Plazo de validez parametrizado o fijo — `hu-14…md:37` (esc. 4) y `02-reglas-de-negocio.md:318` (RN29, "parametrizable, RNF15") dicen parametrizado; `API_CONTRACT_SPRINT_3.md:3753` (D-61, L6095) dice valor fijo del frontend que la API no expone ni impone.
2. Tope de `validityDays` — `API_CONTRACT_SPRINT_3.md:3744` dice "hasta 365" y la HU esc. 11 (L80) y CU A2 (L422) solo piden entero > 0. El contrato no da mensaje para el tope.
3. Mensajes de validación faltantes — contrato L3780-3787 no define `field`/`message` para `currency` con valor inválido, `notes` > 1000 ni `validityDays` > 365.
4. PATCH con cuerpo vacío — `API_CONTRACT_SPRINT_3.md:4076` pide "al menos uno" y L4094 dice `VALIDATION_ERROR` también con cuerpo vacío, sin indicar `field` ni `message` de `details`.
5. `INVALID_PATH_PARAMETER` en cotizaciones — contrato L4061, 4095, 4136, 4174 solo nombra el código; el `details` (`field` `quotationId`) no está especificado para este recurso (solo el ejemplo de empleados, L1224).
6. Solicitud inexistente: `400` en vez de `404` — `API_CONTRACT_SPRINT_3.md:3787` responde `400 VALIDATION_ERROR` en `requestId`; el resto de recursos usa `404 *_NOT_FOUND` (L5798). Decisión explícita del contrato, pero HU/CU no la dicen (CU precondición L390).
7. Sin condición de pago e ítems — `04-actores-y-casos-de-uso.md:433` (A13) dice que se indica que falta "al menos un ítem y condición de pago"; el contrato (L4207) responde solo `QUOTATION_WITHOUT_ITEMS` cuando faltan las dos.
8. Orden de datos de emisión — `06-maquinas-de-estado.md:62` y `RN31` fijan que no hay vuelta a `Borrador`; la HU esc. 23 (L165) "volver a la lista de ítems" es cliente. Sin conflicto de status, solo se deja constancia de que no hay escenario de API.
