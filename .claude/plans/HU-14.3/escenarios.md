# Escenarios — HU-14.3 Aplicar Condiciones Comerciales

Escrito por: analista-spec · 2026-12-06 · actualizado 2026-12-08
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14.3-aplicar-condiciones-comerciales.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-14.3-….md` 11-96 | escenarios 1 a 12; fuera de alcance (margen, moneda por ítem) |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-14.3, 578-626 | precondición, secuencia, A1-A7, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN02, RN25 (280-293), RN26 (295-301), RN27 (303-307), RN32 | fórmulas, rango de porcentajes, orden de descuentos, seña |
| Máquina de estados | `06-maquinas-de-estado.md` 17, 32, 45, 62 | `Borrador` admite cargar condiciones; `emitir()` exige condición de pago; sin vuelta de `Cotizado` a `Borrador` |
| Permisos | `07-matriz-rbac.md` 37; `Matriz de permisos.md` 54 | 14.3 solo EC |
| Contrato | `API_CONTRACT_SPRINT_3.md` §3.14 (5141-5291, incluido "Orden de las validaciones" 5280-5291), quién opera un borrador (3721-3722, D-73), recurso cotización y `totals` (3724-3782), recurso ítem (4601-4627), cálculo (4680-4713), formato de intercambio (5875-5878), convenciones y catálogo (5989-5990, 5996-6042, 6070-6136) | endpoint, cuerpo, validaciones, orden, respuestas, códigos |

## Escenarios

Notación: `COT` = cotización en `DRAFT` con ≥ 1 ítem, salvo que se diga otra cosa. Todos los `PUT` son a
`/quotations/{quotationId}/commercial-conditions` con rol `EC`.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; contrato §3.14 ejemplo | COT-123-1 con ítem 1 (costo total 100.000, cant. 1) e ítem 2 (50.000, cant. 4) | PUT con `paymentTerms` "30 días fecha factura", `generalDiscount` 3 "Cliente frecuente", `itemDiscounts` [ítem 1, 10, "Volumen"], `downPaymentPercentage` 30 | Ítem 1: `unitPrice` 87.300,00, `totalPrice` 87.300,00; ítem 2: `unitPrice` 12.125,00, `totalPrice` 48.500,00; `totals.finalPrice` 135.800,00; `downPaymentAmount` 40.740,00; `subtotal` 150.000; `generalDiscountAmount` 4.500; `itemDiscountsAmount` 9.700; `discountTotal` 14.200; condiciones registradas | `200` cotización completa |
| 2 | HU esc. 2; CU A1/paso 2 | COT cuya fábrica tiene "30 días fecha factura" | PUT con `paymentTerms` "50 % anticipado, saldo a 15 días" | La cotización queda con la condición modificada | `200`, `commercialConditions.paymentTerms` = "50 % anticipado, saldo a 15 días" |
| 3 | HU esc. 3; CU A1 | COT cuya fábrica no tiene condición de pago | PUT con `paymentTerms` ingresada a mano | Se registra la condición ingresada | `200`, `commercialConditions.paymentTerms` = lo enviado |
| 4 | HU esc. 4; contrato §3.14 400 | COT | PUT con `paymentTerms` vacía (`""`) | No se registra nada | `400 VALIDATION_ERROR`, `details` `[{ field: "paymentTerms", message: "La condición de pago es obligatoria" }]` |
| 5 | HU esc. 4; contrato §3.14 (5185, 5262) | COT | PUT sin el campo `paymentTerms` | No se registra nada | `400 VALIDATION_ERROR`, `details` `[{ field: "paymentTerms", message: "La condición de pago es obligatoria" }]` |
| 6 | HU esc. 5; contrato §3.14 | COT | PUT con `generalDiscount` `{ percentage: 3 }` sin `reason` | No se registra el descuento | `400 VALIDATION_ERROR`, `details` `[{ field: "generalDiscount.reason", message: "El motivo del descuento es obligatorio" }]` |
| 7 | HU esc. 5; contrato §3.14 | COT | PUT con `itemDiscounts` [{ itemId válido, percentage: 10 }] sin `reason` | No se registra el descuento | `400 VALIDATION_ERROR`, `details` `[{ field: "itemDiscounts[0].reason", message: "El motivo del descuento es obligatorio" }]` |
| 8 | HU esc. 5; contrato §3.14 (motivo no vacío) | COT | PUT con `reason` vacío (`""`) en un descuento | No se registra | `400 VALIDATION_ERROR`, `details` en `…reason`, "El motivo del descuento es obligatorio" |
| 9 | HU esc. 6 | Ítem de costo total 100.000, cant. 1, sin descuentos ni seña | PUT solo con `paymentTerms` | `unitPrice` y `totalPrice` del ítem 100.000,00; `finalPrice` 100.000,00; sin seña | `200`, `generalDiscount` `null`, `downPaymentPercentage` `null`, `totals.downPaymentAmount` `null`, `discount` `null` |
| 10 | HU esc. 7; RN26; contrato §3.14 | COT | PUT con `generalDiscount.percentage` en 0, 100, −5 y 150 (un caso por valor) | Se rechaza cada uno | `400 VALIDATION_ERROR`, `details` `[{ field: "generalDiscount.percentage", message: "El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)" }]` |
| 11 | HU esc. 7; RN26; contrato §3.14 | COT | PUT con `itemDiscounts[0].percentage` en 0, 100, −5 y 150 | Se rechaza cada uno | `400 VALIDATION_ERROR`, `details` en `itemDiscounts[0].percentage`, mismo mensaje que el 10 |
| 12 | HU esc. 7; RN27; contrato §3.14 | COT | PUT con `downPaymentPercentage` en 0, 100, −5 y 150 | Se rechaza cada uno | `400 VALIDATION_ERROR`, `details` en `downPaymentPercentage`, mismo mensaje que el 10 |
| 13 | HU esc. 7 | COT | PUT con porcentaje 0,01 y con 99,99 (descuento general, de ítem y seña) | Se aceptan | `200` |
| 14 | RN26, RN27, CU A5; contrato §3.14 (5192-5193, 5267) | COT | PUT con un porcentaje con más de dos decimales (`10.555`) en descuento general, de ítem y seña (un caso por campo) | Se rechaza cada uno | `400 VALIDATION_ERROR`, `details` en el campo del porcentaje, "El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)" |
| 15 | contrato §3.14 400 | COT | PUT con `generalDiscount` `{ reason: "x" }` sin `percentage` | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ field: "generalDiscount.percentage", message: "Ingresá el porcentaje del descuento" }]` |
| 16 | contrato §3.14 400 | COT | PUT con `itemDiscounts[0]` sin `percentage` | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ field: "itemDiscounts[0].percentage", message: "Ingresá el porcentaje del descuento" }]` |
| 17 | HU esc. 8; RN27 | Ítem 200.000, cant. 1; condiciones con seña 30 % (seña 60.000,00) | PUT con `generalDiscount` 10 + motivo y seña 30 | `finalPrice` 180.000,00; `downPaymentAmount` 54.000,00 | `200` |
| 18 | HU esc. 9; contrato §3.14 (reemplazo completo) | Ítem con descuento de 10 % | PUT con ese ítem con `percentage` 5 | El ítem queda con un único descuento de 5 %; precios recalculados | `200`, `items[].discount.percentage` 5 |
| 19 | HU esc. 10; contrato §3.14, cálculo (4701-4706) | Descuento de ítem aplicado | PUT sin ese ítem en `itemDiscounts` | El ítem queda sin descuento; precios recalculados | `200`, `items[].discount` `null`, `itemDiscountAmount` 0 |
| 20 | HU esc. 10; contrato §3.14 | Descuento general aplicado | PUT con `generalDiscount` `null`, y otro PUT sin el campo | Sin descuento general; precios recalculados | `200`, `commercialConditions.generalDiscount` `null` |
| 21 | contrato §3.14 | Seña aplicada | PUT con `downPaymentPercentage` `null` / sin el campo | Sin seña | `200`, `downPaymentPercentage` `null`, `totals.downPaymentAmount` `null` |
| 22 | HU esc. 11; contrato §3.14 | COT sin condiciones registradas | `GET /quotations/{id}` (el EC cancela el resumen: el cliente no llama al PUT) | Nada registrado | `commercialConditions` `null` |
| 23 | HU esc. 11; CU A6 | COT con condiciones anteriores | El EC cancela sin confirmar (sin PUT) o el PUT falla con `400` | Se conservan las condiciones anteriores | `GET` devuelve las condiciones previas sin cambios |
| 24 | HU esc. 12; contrato §3.14 (5276-5278, 5291) | COT en `DRAFT` sin ítems | PUT válido, sin `itemDiscounts` (con ellos gana el paso 4: escenario 62) | No se registra | `422 QUOTATION_WITHOUT_ITEMS`, sin `details` |
| 25 | RN26, RN25 | Ítem 100.000, cant. 1; solo descuento general 3 % | PUT | Ítem 97.000,00 | `200` |
| 26 | RN26, RN25 | Ítem 100.000, cant. 1; solo descuento de ítem 10 % | PUT | Ítem 90.000,00; `generalDiscountAmount` 0 | `200` |
| 27 | RN25 | Ítem de costo total 100.000, cant. 3, sin descuentos | PUT | `unitPrice` 33.333,33; `totalPrice` 99.999,99; `finalPrice` 99.999,99 | `200` |
| 28 | RN27 | Precio final 99.999,99 | PUT con seña 30 | `downPaymentAmount` 30.000,00 (29.999,997 redondeado a 2 decimales, mitad hacia arriba) | `200` |
| 29 | RN32; contrato §3.14 Efectos | COT | PUT válido | No se registra en ningún historial | `200` (sin efecto sobre historial) |
| 30 | contrato §3.14 | COT con condiciones registradas | PUT nuevo (reemplazo completo) | Reemplaza las condiciones anteriores; lo no enviado se quita | `200` |
| 31 | contrato §3.14 (5198-5202, 5268) | COT | PUT con `itemDiscounts[0].itemId` que no está en `items` de esta cotización (de otra cotización, inexistente o el número de un componente) | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ field: "itemDiscounts[0].itemId", message: "El ítem no es de esta cotización." }]` |
| 32 | contrato §3.14 400; RN26 | COT | PUT con el mismo `itemId` dos veces | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ field: "itemDiscounts[1].itemId", message: "Cada ítem admite un solo descuento." }]` |
| 33 | contrato §3.14 | COT | PUT con `paymentTerms` de 200 caracteres | Se acepta | `200` |
| 34 | contrato §3.14 (5185, 5263) | COT | PUT con `paymentTerms` de 201 caracteres | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ field: "paymentTerms", message: "La condición de pago admite hasta 200 caracteres" }]` |
| 35 | contrato §3.14 (5193, 5265) | COT | PUT con `reason` de 200 y de 201 caracteres (descuento general y de ítem) | 200 aceptado; 201 rechazado | `200` / `400 VALIDATION_ERROR`, `details` en `generalDiscount.reason` o `itemDiscounts[0].reason`, "El motivo del descuento admite hasta 200 caracteres" |
| 36 | contrato §3.14, catálogo | Cotización en `QUOTED` (emitida) | PUT válido | No se modifica | `409 QUOTATION_NOT_DRAFT` |
| 37 | contrato §3.14, catálogo | `quotationId` inexistente (o borrador eliminado) | PUT válido | — | `404 QUOTATION_NOT_FOUND` |
| 38 | contrato §3.14, 07-matriz-rbac | Sesión de ERP | PUT válido | No se modifica | `403 FORBIDDEN` |
| 39 | `Matriz de permisos.md` 54 | Sesión de JT, ER, AT y AS (uno por rol) | PUT válido | No se modifica | `403 FORBIDDEN` |
| 40 | contrato §3.14 | Sesión de EC | PUT válido | Se registra | `200` |
| 41 | contrato §3.14 y §3.12 | Sin token / token inválido o vencido | PUT | — | `401 UNAUTHENTICATED` (o `ACCESS_TOKEN_EXPIRED` / `SESSION_EXPIRED` según el estado de la sesión) |
| 42 | contrato §3.12 `commercialConditions`, D-75 | COT | PUT válido | La respuesta es el recurso cotización completo, y un `GET` posterior devuelve las mismas condiciones | `200` |
| 43 | contrato §3.14 (5185, 5262) | COT | PUT con `paymentTerms` `null` | No se registra nada | `400 VALIDATION_ERROR`, `details` `[{ field: "paymentTerms", message: "La condición de pago es obligatoria" }]` |
| 44 | contrato §3.14 recorte (5194-5196, 5262) | COT | PUT con `paymentTerms` de solo espacios (`"   "`) | No se registra nada | `400 VALIDATION_ERROR`, `details` `[{ field: "paymentTerms", message: "La condición de pago es obligatoria" }]` |
| 45 | contrato §3.14 recorte (5194-5195); formato (5875) | COT | PUT con `paymentTerms` `"  30 días fecha factura  "` | Se registra sin los espacios de los extremos | `200`, `commercialConditions.paymentTerms` = "30 días fecha factura" |
| 46 | contrato §3.14 recorte (5196) | COT | PUT con `paymentTerms` de 200 caracteres más espacios al principio y al final | Se acepta: los 200 se cuentan sin esos espacios | `200`, `paymentTerms` de 200 caracteres |
| 47 | contrato §3.14 recorte (5194-5196, 5264) | COT | PUT con `reason` de solo espacios (un caso en `generalDiscount` y otro en `itemDiscounts[0]`) | No se registra | `400 VALIDATION_ERROR`, `details` en `generalDiscount.reason` o `itemDiscounts[0].reason`, "El motivo del descuento es obligatorio" |
| 48 | contrato §3.14 recorte (5194-5195); formato (5875) | COT | PUT con `reason` `"  Volumen  "` en el descuento general y en uno de ítem | Se registra sin los espacios de los extremos | `200`, `commercialConditions.generalDiscount.reason` e `items[].discount.reason` = "Volumen" |
| 49 | contrato §3.14 recorte (5196) | COT | PUT con `reason` de 200 caracteres más espacios al principio y al final | Se acepta | `200`, `reason` de 200 caracteres |
| 50 | contrato §3.14 (5187, 5204-5205) | Varios ítems con descuento | PUT sin el campo `itemDiscounts` | Todos los ítems quedan sin descuento; precios recalculados | `200`, cada `items[].discount` `null`, `totals.itemDiscountsAmount` 0 |
| 51 | contrato §3.12 (3721-3722, D-73) | COT cuyo responsable es otro EC (y no es el asignado a la solicitud) | PUT válido | Se registra | `200` |
| 52 | contrato formato (5877-5878) | COT | PUT válido con un campo que el endpoint no declara | No se registra nada | `400 VALIDATION_ERROR` |
| 53 | contrato catálogo (6073) | `quotationId` que no es un entero | PUT válido | — | `400 INVALID_PATH_PARAMETER` |
| 54 | contrato "Orden de las validaciones" pasos 1 y 2 | Sin sesión | PUT con cuerpo inválido | Gana la falta de sesión | `401` |
| 55 | contrato "Orden" pasos 1, 2 y 3 | Sesión de un rol sin permiso | PUT con cuerpo inválido; y PUT a una cotización inexistente | Gana la falta de permiso | `403 FORBIDDEN` |
| 56 | contrato "Orden" paso 2 (5285-5287) | COT | PUT con `paymentTerms` `""`, `generalDiscount` sin `reason`, `itemDiscounts[0]` sin `percentage` y `downPaymentPercentage` 150 | No se registra nada; se informan todos juntos | `400 VALIDATION_ERROR`, `details` con las cuatro entradas: `paymentTerms`, `generalDiscount.reason`, `itemDiscounts[0].percentage`, `downPaymentPercentage`, cada una con su mensaje |
| 57 | contrato "Orden" pasos 2 y 3 | `quotationId` inexistente | PUT con cuerpo inválido | Gana el cuerpo | `400 VALIDATION_ERROR` |
| 58 | contrato "Orden" pasos 2, 5 y 6 | Cotización en `QUOTED`; y otra en `DRAFT` sin ítems | PUT con cuerpo inválido | Gana el cuerpo | `400 VALIDATION_ERROR` |
| 59 | contrato "Orden" pasos 2 y 4 (5285-5289) | COT | PUT con un error de cuerpo (`paymentTerms` `""`) y además un `itemId` ajeno o repetido | Solo se informan los errores del paso 2 | `400 VALIDATION_ERROR`, `details` solo en `paymentTerms`, sin entrada de `itemId` |
| 60 | contrato "Orden" pasos 3 y 4 | `quotationId` inexistente | PUT con cuerpo válido y un `itemId` repetido o ajeno | Gana la inexistencia | `404 QUOTATION_NOT_FOUND` |
| 61 | contrato "Orden" pasos 4 y 5 | Cotización en `QUOTED` | PUT con cuerpo válido y un `itemId` ajeno; otro caso con uno repetido | Gana el error del ítem | `400 VALIDATION_ERROR`, `details` en `itemDiscounts[i].itemId` con su mensaje |
| 62 | contrato "Orden" pasos 4 y 6 | COT en `DRAFT` sin ítems | PUT con cuerpo válido y `itemDiscounts` con un `itemId` | Gana el error del ítem | `400 VALIDATION_ERROR`, `details` `[{ field: "itemDiscounts[0].itemId", message: "El ítem no es de esta cotización." }]` |
| 63 | contrato "Orden" pasos 5 y 6 | Cotización fuera de `DRAFT` y sin ítems (la API no permite llegar a este estado: emitir exige ítems) | PUT válido, sin `itemDiscounts` | Gana el estado | `409 QUOTATION_NOT_DRAFT` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `paymentTerms`: "La condición de pago es obligatoria" / "La condición de pago admite hasta 200 caracteres"; `generalDiscount.reason` / `itemDiscounts[i].reason`: "El motivo del descuento es obligatorio" / "El motivo del descuento admite hasta 200 caracteres"; `generalDiscount.percentage` / `itemDiscounts[i].percentage`: "Ingresá el porcentaje del descuento"; `…percentage` / `downPaymentPercentage` fuera de rango o con más de dos decimales: "El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)"; `itemDiscounts[i].itemId`: "El ítem no es de esta cotización." / "Cada ítem admite un solo descuento." (cada uno `{ "field", "message" }`) | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — | |
| 401 | Unauthorized | UNAUTHENTICATED (o ACCESS_TOKEN_EXPIRED / SESSION_EXPIRED) | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_NOT_DRAFT | — | |
| 422 | Unprocessable Content | QUOTATION_WITHOUT_ITEMS | — | "Las condiciones comerciales se cargan cuando la cotización tiene al menos un ítem." |

Orden si coinciden varios errores (contrato 5280-5291): 1) `401` / `403`; 2) `400` de cuerpo, sin mirar la
cotización, con todos sus `details` juntos; 3) `404`; 4) `400` de ítems ajenos o repetidos; 5) `409`; 6) `422`.

## Forma del recurso de éxito

Cotización completa (D-75). Claves de primer nivel, ordenadas alfabéticamente: `code`, `commercialConditions`,
`createdAt`, `currency`, `exchangeRate`, `expiresAt`, `id`, `items`, `notes`, `projectedExpiresAt`,
`quotedAt`, `request`, `responsible`, `sequence`, `status`, `totals`, `validityDays`.

- `commercialConditions`: `downPaymentPercentage`, `generalDiscount` (`percentage`, `reason`, o `null`), `paymentTerms`.
- `totals`: `discountTotal`, `downPaymentAmount`, `finalPrice`, `generalDiscountAmount`, `itemDiscountsAmount`, `subtotal`.
- Cada ítem, además de sus campos propios: `discount` (`percentage`, `reason`, o `null`), `generalDiscountAmount`,
  `grossTotalPrice`, `grossUnitPrice`, `itemDiscountAmount`, `totalPrice`, `unitPrice`.
- Para EC viene el desglose de costos de cada ítem (D-65, RN42); el ERP no lo recibe, pero no puede llamar a este PUT.

## Permisos

- Permitidos: `EC` (cualquiera, sea o no el responsable de la cotización o el asignado a la solicitud, D-73).
- Denegados (`403 FORBIDDEN`): `ERP`, `JT`, `ER`, `AT`, `AS`.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: el resultado no depende de la fecha.
- Redondeo: cada resultado intermedio a 2 decimales, mitad hacia arriba (contrato "Cálculo de costos y precios"). Orden: descuento general, luego el del ítem; `unitPrice = r2(neto / cantidad)`; `totalPrice = r2(unitPrice × cantidad)`; seña = `r2(finalPrice × pct / 100)`.
- Recorte: `paymentTerms` y `reason` se recortan antes de validar y se guardan recortados (contrato 5194-5196, 5875).
- Estado: solo `DRAFT`. La modificación de una cotización `Cotizado` sin adjudicar que admite CU-14.3 es CU-18, de un sprint posterior (contrato 5273-5274).
- Fuera de alcance: margen de ganancia, moneda distinta por ítem. La sugerencia de la condición de pago, la vista previa, el resumen y la opción no disponible sin ítems son del cliente, no de la API (contrato 5209-5224).

## Dudas e inconsistencias

1. `itemDiscounts` `null`. `API_CONTRACT_SPRINT_3.md`:5186 y :5188 definen `null` o sin el campo para `generalDiscount` y `downPaymentPercentage`; :5187 declara `itemDiscounts` como `Object[]` opcional y no dice qué responde ante `null`.
2. `itemId` ausente, `null` o no entero. `API_CONTRACT_SPRINT_3.md`:5187 lo lista como campo de cada descuento; la tabla del `400` (:5260-5269) no tiene fila ni mensaje para ese caso, y el orden (:5285-5289) no dice si es del paso 2 o del 4.
3. Varios errores de ítem a la vez. `API_CONTRACT_SPRINT_3.md`:5286-5287 dice "todos los `details` de este paso juntos" solo para el paso 2; :5289 (paso 4) no dice si se informan todos los ítems ajenos y repetidos, ni qué mensaje lleva un `itemId` ajeno que además está repetido.
4. Tipos incorrectos y campos desconocidos (por ejemplo `percentage` como texto, `generalDiscount` que no es objeto, `paymentTerms` numérico). `API_CONTRACT_SPRINT_3.md`:5877-5878 fija `400 VALIDATION_ERROR` para campos desconocidos; la tabla :5260-5269 no define `message` para ninguno de estos casos. Tampoco dice expresamente que `percentage` o `reason` en `null` usen los mensajes de "sin porcentaje" y "sin motivo" (:5264, :5266).
5. `quotationId` no entero. `API_CONTRACT_SPRINT_3.md`:6073 fija `400 INVALID_PATH_PARAMETER`; el orden de las validaciones (:5280-5291) no dice en qué posición va si coincide con un cuerpo inválido, y las respuestas del endpoint (:5256-5278) no lo mencionan.
