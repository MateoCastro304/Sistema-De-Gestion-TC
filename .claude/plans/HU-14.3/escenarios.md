# Escenarios — HU-14.3 Aplicar Condiciones Comerciales

Escrito por: analista-spec · 2026-12-06
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14.3-aplicar-condiciones-comerciales.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-14.3-….md` 11-96 | escenarios 1 a 12; fuera de alcance (margen, moneda por ítem) |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-14.3, 578-626 | precondición, secuencia, A1-A7, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN02 (36), RN25 (279-292), RN26 (294-300), RN27 (302-306), RN32 (369) | fórmulas, rango de porcentajes, orden de descuentos, seña |
| Máquina de estados | `06-maquinas-de-estado.md` 17, 32, 45, 62 | `Borrador` admite cargar condiciones; `emitir()` exige condición de pago; sin vuelta de `Cotizado` a `Borrador` |
| Permisos | `07-matriz-rbac.md` 37; `Matriz de permisos.md` 54 | 14.3 solo EC |
| Contrato | `API_CONTRACT_SPRINT_3.md` §3.14 (4840-4965), recurso cotización y `totals` (3655-3711), ítem (4391-4397), cálculo (4450-4483), catálogo (5798-5808), D-75, D-93 | endpoint, cuerpo, validaciones, respuestas, códigos |

## Escenarios

Notación: `COT` = cotización en `DRAFT` con ≥ 1 ítem, salvo que se diga otra cosa. Todos los `PUT` son a
`/quotations/{quotationId}/commercial-conditions` con rol `EC`.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; contrato §3.14 ejemplo | COT-123-1 con ítem 1 (costo total 100.000, cant. 1) e ítem 2 (50.000, cant. 4) | PUT con `paymentTerms` "30 días fecha factura", `generalDiscount` 3 "Cliente frecuente", `itemDiscounts` [ítem 1, 10, "Volumen"], `downPaymentPercentage` 30 | Ítem 1: `unitPrice` 87.300,00, `totalPrice` 87.300,00; ítem 2: `unitPrice` 12.125,00, `totalPrice` 48.500,00; `totals.finalPrice` 135.800,00; `downPaymentAmount` 40.740,00; `subtotal` 150.000; `generalDiscountAmount` 4.500; `itemDiscountsAmount` 9.700; `discountTotal` 14.200; condiciones registradas | `200` cotización completa |
| 2 | HU esc. 2; CU A1/paso 2 | COT cuya fábrica tiene "30 días fecha factura" | PUT con `paymentTerms` "50 % anticipado, saldo a 15 días" | La cotización queda con la condición modificada | `200`, `commercialConditions.paymentTerms` = "50 % anticipado, saldo a 15 días" |
| 3 | HU esc. 3; CU A1 | COT cuya fábrica no tiene condición de pago | PUT con `paymentTerms` ingresada a mano | Se registra la condición ingresada | `200`, `commercialConditions.paymentTerms` = lo enviado |
| 4 | HU esc. 4; contrato §3.14 400 | COT | PUT con `paymentTerms` vacía (`""`) | No se registra nada | `400 VALIDATION_ERROR`, `details` `[{ field: "paymentTerms", message: "La condición de pago es obligatoria" }]` |
| 5 | HU esc. 4; contrato §3.14 | COT | PUT sin el campo `paymentTerms` | No se registra nada | `400 VALIDATION_ERROR`, `details` en `paymentTerms` (ver duda 6) |
| 6 | HU esc. 5; contrato §3.14 | COT | PUT con `generalDiscount` `{ percentage: 3 }` sin `reason` | No se registra el descuento | `400 VALIDATION_ERROR`, `details` `[{ field: "generalDiscount.reason", message: "El motivo del descuento es obligatorio" }]` |
| 7 | HU esc. 5; contrato §3.14 | COT | PUT con `itemDiscounts` [{ itemId válido, percentage: 10 }] sin `reason` | No se registra el descuento | `400 VALIDATION_ERROR`, `details` `[{ field: "itemDiscounts[0].reason", message: "El motivo del descuento es obligatorio" }]` |
| 8 | HU esc. 5; contrato §3.14 (motivo no vacío) | COT | PUT con `reason` vacío (`""`) en un descuento | No se registra | `400 VALIDATION_ERROR`, `details` en `…reason`, "El motivo del descuento es obligatorio" |
| 9 | HU esc. 6 | Ítem de costo total 100.000, cant. 1, sin descuentos ni seña | PUT solo con `paymentTerms` | `unitPrice` y `totalPrice` del ítem 100.000,00; `finalPrice` 100.000,00; sin seña | `200`, `generalDiscount` `null`, `downPaymentPercentage` `null`, `totals.downPaymentAmount` `null`, `discount` `null` |
| 10 | HU esc. 7; RN26; contrato §3.14 | COT | PUT con `generalDiscount.percentage` en 0, 100, −5 y 150 (un caso por valor) | Se rechaza cada uno | `400 VALIDATION_ERROR`, `details` `[{ field: "generalDiscount.percentage", message: "El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)" }]` |
| 11 | HU esc. 7; RN26; contrato §3.14 | COT | PUT con `itemDiscounts[0].percentage` en 0, 100, −5 y 150 | Se rechaza cada uno | `400 VALIDATION_ERROR`, `details` en `itemDiscounts[0].percentage`, mismo mensaje que el 10 |
| 12 | HU esc. 7; RN27; contrato §3.14 | COT | PUT con `downPaymentPercentage` en 0, 100, −5 y 150 | Se rechaza cada uno | `400 VALIDATION_ERROR`, `details` en `downPaymentPercentage`, mismo mensaje que el 10 |
| 13 | HU esc. 7 | COT | PUT con porcentaje 0,01 y con 99,99 (descuento general, de ítem y seña) | Se aceptan | `200` |
| 14 | RN26, RN27, CU A5 ("hasta dos decimales") | COT | PUT con un porcentaje con 3 decimales (por ejemplo 10,123) | Se rechaza | `400 VALIDATION_ERROR` en el campo del porcentaje (ver duda 5) |
| 15 | contrato §3.14 400 | COT | PUT con `generalDiscount` `{ reason: "x" }` sin `percentage` | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ field: "generalDiscount.percentage", message: "Ingresá el porcentaje del descuento" }]` |
| 16 | contrato §3.14 400 | COT | PUT con `itemDiscounts[0]` sin `percentage` | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ field: "itemDiscounts[0].percentage", message: "Ingresá el porcentaje del descuento" }]` |
| 17 | HU esc. 8; RN27 | Ítem 200.000, cant. 1; condiciones con seña 30 % (seña 60.000,00) | PUT con `generalDiscount` 10 + motivo y seña 30 | `finalPrice` 180.000,00; `downPaymentAmount` 54.000,00 | `200` |
| 18 | HU esc. 9; contrato §3.14 (reemplazo completo) | Ítem con descuento de 10 % | PUT con ese ítem con `percentage` 5 | El ítem queda con un único descuento de 5 %; precios recalculados | `200`, `items[].discount.percentage` 5 |
| 19 | HU esc. 10; contrato §3.14 | Descuento de ítem aplicado | PUT sin ese ítem en `itemDiscounts` | El ítem queda sin descuento; precios recalculados | `200`, `items[].discount` `null`, `itemDiscountAmount` 0 (ver duda 8) |
| 20 | HU esc. 10; contrato §3.14 | Descuento general aplicado | PUT con `generalDiscount` `null`, y otro PUT sin el campo | Sin descuento general; precios recalculados | `200`, `commercialConditions.generalDiscount` `null` |
| 21 | contrato §3.14 | Seña aplicada | PUT con `downPaymentPercentage` `null` / sin el campo | Sin seña | `200`, `downPaymentPercentage` `null`, `totals.downPaymentAmount` `null` |
| 22 | HU esc. 11; contrato §3.14 | COT sin condiciones registradas | `GET /quotations/{id}` (el EC cancela el resumen: el cliente no llama al PUT) | Nada registrado | `commercialConditions` `null` |
| 23 | HU esc. 11; CU A6 | COT con condiciones anteriores | El EC cancela sin confirmar (sin PUT) o el PUT falla con `400` | Se conservan las condiciones anteriores | `GET` devuelve las condiciones previas sin cambios |
| 24 | HU esc. 12; contrato §3.14 | COT en `DRAFT` sin ítems | PUT válido | No se registra | `422 QUOTATION_WITHOUT_ITEMS`, sin `details` |
| 25 | RN26, RN25 | Ítem 100.000, cant. 1; solo descuento general 3 % | PUT | Ítem 97.000,00 | `200` |
| 26 | RN26, RN25 | Ítem 100.000, cant. 1; solo descuento de ítem 10 % | PUT | Ítem 90.000,00; `generalDiscountAmount` 0 | `200` |
| 27 | RN25 | Ítem de costo total 100.000, cant. 3, sin descuentos | PUT | `unitPrice` 33.333,33; `totalPrice` 99.999,99; `finalPrice` 99.999,99 | `200` |
| 28 | RN27 | Precio final 99.999,99 | PUT con seña 30 | `downPaymentAmount` 30.000,00 (29.999,997 redondeado a 2 decimales, mitad hacia arriba) | `200` |
| 29 | RN32; contrato §3.14 Efectos | COT | PUT válido | No se registra en ningún historial | `200` (sin efecto sobre historial) |
| 30 | contrato §3.14 | COT con condiciones registradas | PUT nuevo (reemplazo completo) | Reemplaza las condiciones anteriores; lo no enviado se quita | `200` |
| 31 | contrato §3.14 400 | COT | PUT con `itemDiscounts[0].itemId` de otra cotización o inexistente | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ field: "itemDiscounts[0].itemId", message: "El ítem no es de esta cotización." }]` |
| 32 | contrato §3.14 400; RN26 | COT | PUT con el mismo `itemId` dos veces | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ field: "itemDiscounts[1].itemId", message: "Cada ítem admite un solo descuento." }]` |
| 33 | contrato §3.14 | COT | PUT con `paymentTerms` de 200 caracteres | Se acepta | `200` |
| 34 | contrato §3.14 | COT | PUT con `paymentTerms` de 201 caracteres | Se rechaza | `400 VALIDATION_ERROR`, `details` en `paymentTerms` (mensaje no fijado, ver duda 4) |
| 35 | contrato §3.14 | COT | PUT con `reason` de 200 y de 201 caracteres | 200 aceptado; 201 rechazado | `200` / `400 VALIDATION_ERROR` en `…reason` (mensaje no fijado, ver duda 4) |
| 36 | contrato §3.14, catálogo | Cotización en `QUOTED` (emitida) | PUT válido | No se modifica | `409 QUOTATION_NOT_DRAFT` |
| 37 | contrato §3.14, catálogo | `quotationId` inexistente (o borrador eliminado) | PUT válido | — | `404 QUOTATION_NOT_FOUND` |
| 38 | contrato §3.14, 07-matriz-rbac | Sesión de ERP | PUT válido | No se modifica | `403 FORBIDDEN` |
| 39 | `Matriz de permisos.md` 54 | Sesión de JT, ER, AT y AS (uno por rol) | PUT válido | No se modifica | `403 FORBIDDEN` |
| 40 | contrato §3.14 | Sesión de EC | PUT válido | Se registra | `200` |
| 41 | contrato §3.14 y §3.12 | Sin token / token inválido o vencido | PUT | — | `401 UNAUTHENTICATED` (o `ACCESS_TOKEN_EXPIRED` / `SESSION_EXPIRED` según el estado de la sesión) |
| 42 | contrato §3.12 `commercialConditions`, D-75 | COT | PUT válido | La respuesta es el recurso cotización completo, y un `GET` posterior devuelve las mismas condiciones | `200` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `paymentTerms`: "La condición de pago es obligatoria"; `generalDiscount.reason` / `itemDiscounts[i].reason`: "El motivo del descuento es obligatorio"; `generalDiscount.percentage` / `itemDiscounts[i].percentage`: "Ingresá el porcentaje del descuento"; `…percentage` / `downPaymentPercentage` fuera de rango: "El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)"; `itemDiscounts[i].itemId`: "El ítem no es de esta cotización." / "Cada ítem admite un solo descuento." (cada uno `{ "field", "message" }`) | "Los datos enviados no son válidos." |
| 401 | Unauthorized | UNAUTHENTICATED (o ACCESS_TOKEN_EXPIRED / SESSION_EXPIRED) | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_NOT_DRAFT | — | |
| 422 | Unprocessable Content | QUOTATION_WITHOUT_ITEMS | — | "Las condiciones comerciales se cargan cuando la cotización tiene al menos un ítem." |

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

- Permitidos: `EC`.
- Denegados (`403 FORBIDDEN`): `ERP`, `JT`, `ER`, `AT`, `AS`.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: el resultado no depende de la fecha.
- Redondeo: cada resultado intermedio a 2 decimales, mitad hacia arriba (contrato "Cálculo de costos y precios"). Orden: descuento general, luego el del ítem; `unitPrice = r2(neto / cantidad)`; `totalPrice = r2(unitPrice × cantidad)`; seña = `r2(finalPrice × pct / 100)`.
- Fuera de alcance: margen de ganancia, moneda distinta por ítem. La sugerencia de la condición de pago y la vista previa son del cliente, no de la API.

## Dudas e inconsistencias

1. Precondición de estado. `04-actores-y-casos-de-uso.md`:587 (CU-14.3) admite `Borrador` o `Cotizado` sin adjudicar; el contrato `API_CONTRACT_SPRINT_3.md`:4960-4961 responde `409 QUOTATION_NOT_DRAFT` y lo difiere a CU-18. El contrato lo resuelve; se toma el contrato.
2. Orden de precedencia de errores, sin definir. El contrato (4945-4965) lista `400`, `404`, `409` y `422` sin decir cuál gana si coinciden (cotización sin ítems con cuerpo inválido, o emitida con cuerpo inválido, o sin ítems y emitida). Falta un dato para decidir la respuesta.
3. Ítem hijo de una pieza compuesta. `02-reglas-de-negocio.md`:281 y `04-actores-y-casos-de-uso.md`:614 limitan los descuentos a ítems de primer nivel; el contrato (4886, 4955) dice "un ítem de esta cotización" y el mensaje "El ítem no es de esta cotización". No dice qué responde si `itemId` es un componente que no es de primer nivel.
4. Mensajes de `details` no definidos para `paymentTerms` y `reason` de más de 200 caracteres (`API_CONTRACT_SPRINT_3.md`:4884, 4891 fijan el límite; la tabla 4949-4956 no trae esa fila).
5. Más de dos decimales. `02-reglas-de-negocio.md`:299 y `04-actores-y-casos-de-uso.md`:616 exigen "hasta dos decimales"; la tabla del contrato (4954) solo nombra el mensaje de rango y no dice si un tercer decimal usa ese mismo mensaje. Se asume el mismo `field` y `VALIDATION_ERROR` sin confirmar el `message`.
6. `paymentTerms` ausente o solo espacios. El contrato (4884) dice "No vacía" y la fila de `details` cubre "vacía"; no dice nada de campo ausente, `null` o solo espacios (si se recorta).
7. HU y CU vs. contrato en los escenarios del cliente. `hu-14.3-….md`:42 y :48 dicen que "el sistema no lo permite"; el contrato (4906-4913) pasa esa validación al cliente y al API solo le asigna `400`. Los escenarios 2, 3, 11, 12 de la HU son comportamiento del cliente (contrato 4898-4913); en la API solo se prueba el efecto (escenarios 2, 3, 22-24 de esta tabla).
8. Valor de `itemDiscountAmount` y `generalDiscountAmount` por ítem sin descuento: el contrato (4392-4393) los marca no nulos pero no dice el valor; se asume 0.
9. Registro y existencia de "sin descuentos ni seña" con la cotización sin condiciones previas: el contrato dice que `commercialConditions` es `null` hasta el primer registro (4858) y el escenario 6 de la HU exige "condición de pago registrada"; sin duda, pero sin respuesta explícita sobre `generalDiscount` `null` en esa respuesta (se toma de 4854).
10. Encabezado de campos de `PUT` para los roles distintos del EC propietario: `API_CONTRACT_SPRINT_3.md`:3662 admite que el responsable de la cotización "puede no ser el asignado a la solicitud" (RN48); no se define si un EC distinto del responsable puede modificar las condiciones. Se toma "cualquier EC" (matriz de permisos 37 y contrato 4867).
