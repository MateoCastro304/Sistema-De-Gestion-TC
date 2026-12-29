# Escenarios — HU-20 Generar Informe de Cotización

Escrito por: analista-spec · 2026-12-26
HU: `docs/dominio/historias-de-usuario/sprint4/hu-20-generar-informe-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-20-generar-informe-de-cotizacion.md:11-120` | escenarios 1 a 17 |
| Caso de uso | `04-actores-y-casos-de-uso.md:138`, `:213`, `:847` | CU-20 solo tiene la fila del catálogo (no se encontró flujo detallado); extiende CU-14, lo incluye CU-18 |
| Reglas de negocio | `02-reglas-de-negocio.md:336-370` (RN30, RN31), `:472-483` (RN42) | contenido, estados, niveles de información |
| Máquina de estados | `06-maquinas-de-estado.md:31-62` | estados de la cotización |
| Permisos | `07-matriz-rbac.md:48`, `:127-128`; `Matriz de permisos.md:59` | solo EC |
| Contrato | `:4863-4998` (endpoint), `:442-460` (enumerados), `:325-345` (`QUOTE_DOCUMENT`), `:4140-4179` (campos), `:5580-5616` (cálculo), `:7956-7962`, `:8041-8045` (códigos), `:8460` (D-108) | |
| Inconsistencias | DOC-03 (`:88`), DOC-42 (`:329-333`) | ya registradas |

## Escenarios

Endpoint: `POST /quotations/{quotationId}/report`, cuerpo `{ "components"?, "discounts" }`.
"Datos E1": cotización emitida COT-123-1; ítem 1 costo total 100.000, cantidad 1; ítem 2 costo total 50.000,
cantidad 4; descuento general 3 %; descuento del ítem 1 10 %; seña 30 %; 7 días hábiles de validez.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; contrato :4905-4912, :4953-4974 | Datos E1 | El EC genera el informe | PDF con formato de Tornería Castro: número, fecha (`quotedAt`), vencimiento (`expiresAt`), condición de pago, seña 40.740,00, precio final 135.800,00; por ítem descripción, cantidad, precio unitario, precio total y plazo de entrega en días hábiles | `200` `fileName`, `url`, `expiresAt` |
| 2 | Contrato :4905-4908; RN30 | Cotización emitida | Genera | Logo y datos de Tornería Castro; cliente (fábrica), "Atención" (encargado), solicitud, N.º de pedido, moneda, validez en días hábiles; número de cada ítem | `200` |
| 3 | HU esc. 2; RN30 | Ítem de pieza P-450 rev. B e ítem de pieza sin plano OXY-0001 | Genera | "P-450 rev. B" y "OXY-0001", ambos con el nombre de la pieza | `200` |
| 4 | HU esc. 3 | Cotización con observaciones | Genera | El informe las incluye (al pie) | `200` |
| 5 | Contrato :4931-4932 | Sin observaciones y sin seña | Genera | No se muestran observaciones ni seña | `200` |
| 6 | HU esc. 4; contrato :4883-4886 | Cotización emitida | Genera con cada combinación admitida (`NONE`/`DESCRIPTION` x `ITEMIZED`/`INCLUDED`, `WITH_PRICE` x `ITEMIZED`) | Las 5 se aceptan (el formulario es del cliente) | `200` |
| 7 | Contrato :4885 | Sin `components` | Genera | Se toma `NONE` | `200` |
| 8 | HU esc. 5; contrato :4888, :4955 | Ya se generó con ciertas opciones | Genera otro | Cada pedido trae sus opciones; no se guarda la elección; PDF nuevo, no se reutiliza | `200` (sin `discounts`: `400`) |
| 9 | HU esc. 6 | Ítem conjunto con componentes | `components: NONE` | Solo el ítem de primer nivel con su precio | `200` |
| 10 | HU esc. 7; contrato :4915-4917 | Conjunto con "Eje" (6) y "Carcasa" (3) | `DESCRIPTION` | Cada componente, en todos los niveles, con pieza, descripción y cantidad efectiva, sin importes; el precio del ítem no cambia | `200` |
| 11 | HU esc. 8; contrato :4918-4923 | Conjunto de 3 reductores: Eje 18.000, Carcasa 15.000, propios 6.000 | `WITH_PRICE` + `ITEMIZED` | Eje 18.000, Carcasa 15.000, "Trabajos propios del conjunto" 6.000 sin desglose; al final descuentos discriminados y total 39.000 | `200` |
| 12 | RN30 :351; contrato :4918 | Conjunto con subconjunto | `WITH_PRICE` + `ITEMIZED` | Solo importes de componentes de primer nivel | `200` |
| 13 | HU esc. 9; contrato :4886, :4983 | Cualquier cotización emitida | `WITH_PRICE` + `INCLUDED` | Se rechaza | `400 VALIDATION_ERROR`, `details` en `discounts` |
| 14 | Contrato :4982 | Cotización emitida | Falta `discounts` | Se rechaza | `400 VALIDATION_ERROR`, `details` en `discounts` |
| 15 | Contrato :4984 | Cotización emitida | `discounts` fuera del enumerado | Se rechaza | `400 VALIDATION_ERROR`, `details` en `discounts` |
| 16 | Contrato :4984 | Cotización emitida | `components` fuera del enumerado | Se rechaza | `400 VALIDATION_ERROR`, `details` en `components` |
| 17 | HU esc. 10 | Ítem 1 de E1 | `ITEMIZED` | 100.000,00; general 3 % (−3.000,00); ítem 10 % (−9.700,00); total 87.300,00 | `200` |
| 18 | Contrato :4925-4928, :4947 | Datos E1 | `ITEMIZED` | Ítem 2: 50.000,00, −1.500,00, total 48.500,00; al pie "Subtotal" y "Descuentos" | `200` |
| 19 | HU esc. 11; contrato :4929-4930, :4946-4947 | Datos E1 | `INCLUDED` | Ítem 1: unitario y total 87.300,00; ítem 2: 12.125,00 c/u, total 48.500,00; no se mencionan descuentos | `200` |
| 20 | HU esc. 12; RN30, RN42; contrato :4933-4934 | Cualquier combinación de opciones, ítems con material, procesos, tercerizados, pintura y repuestos | Genera | Sin material, horas, costo hora, tercerizados, repuestos, proveedores, costos de lote o por unidad, desvíos ni historial | `200` |
| 21 | HU esc. 13; contrato :4935-4936 | Cotización en dólares | Genera | Importes en esa moneda con dos decimales | `200` |
| 22 | HU esc. 13; contrato :4911, :5603-5604, :5638 | `totalCost` 100.000, cantidad 3, sin descuentos | Genera | Unitario 33.333,33; total del ítem = unitario x cantidad = 99.999,99 | `200` |
| 23 | HU esc. 14; contrato :4871, :4993 | Cotización en `DRAFT` | Genera | No se permite | `409 QUOTATION_NOT_ISSUED` |
| 24 | Contrato :4870 | Cotización `QUOTED` vigente | Genera | Admitido | `200` |
| 25 | Contrato :4870; D-108 | Cotización `EXPIRED` (o `QUOTED` vencida por fecha, :297) | Genera | Admitido (ver duda 1) | `200` |
| 26 | Contrato :4870; D-108 | Cotización `AWARDED` | Genera | Admitido (ver duda 1) | `200` |
| 27 | Contrato :4870; D-108 | Cotización `PARTIALLY_AWARDED` | Genera | Admitido (ver duda 1) | `200` |
| 28 | HU esc. 15; contrato :4937-4938 | Cotización modificada y re-emitida | Genera | Precios y vencimiento vigentes | `200` |
| 29 | HU esc. 16; contrato :4996-4998 | El servicio de PDF no puede generarlo | Genera | Informa la situación; se puede reintentar; la cotización no cambia | `502 REPORT_GENERATION_FAILED` |
| 30 | HU esc. 16; contrato :8045 | Falló antes | Reintenta con el servicio disponible | Genera el informe | `200` |
| 31 | Contrato :4953-4954; :338 | Cotización emitida | Genera | El PDF se guarda en S3, asociado a la cotización, como `QUOTE_DOCUMENT` (uno por informe); la cotización no cambia | `200` |
| 32 | Contrato :4956 | Cotización emitida | Genera | No se registra en el historial de la cotización | `200` |
| 33 | Contrato :4964-4974 | Cotización COT-125-1 | Genera | `fileName` "Cotización COT-125-1 - Tornería Castro.pdf"; `url` firmada que vence en 1 hora; `expiresAt` ISO 8601 | `200` |
| 34 | HU esc. 17; contrato :4868; RBAC :48 | Usuario `JT` | Genera | Denegado | `403 FORBIDDEN` |
| 35 | HU esc. 17; RBAC :48 | Usuario `ERP` | Genera | Denegado | `403 FORBIDDEN` |
| 36 | HU esc. 17; RBAC :48 | Usuario `ER` | Genera | Denegado | `403 FORBIDDEN` |
| 37 | HU esc. 17; RBAC :48 | Usuario `AT` | Genera | Denegado | `403 FORBIDDEN` |
| 38 | HU esc. 17; RBAC :48 | Usuario `AS` | Genera | Denegado | `403 FORBIDDEN` |
| 39 | Contrato :4988, :7959-7961 | Sin sesión | Genera | Rechazado | `401 UNAUTHENTICATED` (o `ACCESS_TOKEN_EXPIRED` / `SESSION_EXPIRED` según la sesión) |
| 40 | Contrato :4991 | `quotationId` inexistente (o borrador eliminado) | Genera | No encontrada | `404 QUOTATION_NOT_FOUND` |
| 41 | Contrato :4986 | `quotationId` no entero | Genera | Rechazado | `400 INVALID_PATH_PARAMETER` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "discounts", "message": "Elegí cómo mostrar los descuentos" }]` (falta) | "Los datos enviados no son válidos." |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "discounts", "message": "Con componentes con precio, los descuentos tienen que ir discriminados" }]` | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "discounts" o "components", "message": "Elegí una de las opciones" }]` | idem |
| 400 | Bad Request | INVALID_PATH_PARAMETER | El endpoint no lo escribe. Por analogía con `:1353-1358`: `[{ "field": "quotationId", "message": "Debe ser un número entero válido." }]` | — |
| 401 | Unauthorized | UNAUTHENTICATED | — | "La autenticación es requerida." |
| 403 | Forbidden | FORBIDDEN | — | — |
| 404 | Not Found | QUOTATION_NOT_FOUND | — | — |
| 409 | Conflict | QUOTATION_NOT_ISSUED | — | "La cotización está en borrador: emitila para generar el informe." |
| 502 | Bad Gateway | REPORT_GENERATION_FAILED | — | "No se pudo generar el PDF del informe. No se guardó ningún cambio: intentá de nuevo." |

## Forma del recurso de éxito

Claves, ordenadas alfabéticamente: `["expiresAt", "fileName", "url"]`

## Permisos

- Permitidos: `EC`
- Denegados (`403 FORBIDDEN`): `JT`, `ERP`, `ER`, `AT`, `AS`
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: `expiresAt` de la respuesta = momento del pedido + 1 hora (ejemplo del contrato: `2026-11-20T15:00:00.000Z`).
- Importes de E1: ítem 1 87.300,00; ítem 2 48.500,00 (12.125,00 c/u); precio final 135.800,00; seña 40.740,00.

## Dudas e inconsistencias

1. Estados admitidos (ya registrada DOC-42, decidida en D-108) — `02-reglas-de-negocio.md:364` y `06-maquinas-de-estado.md:34-37` solo en `Cotizado`; contrato `:4870-4872` admite además `EXPIRED`, `AWARDED` y `PARTIALLY_AWARDED`.
2. Total con componentes con precio y descuentos — HU `:64` y contrato `:4920-4921` dicen que el total del ítem "es la suma de las líneas" y a la vez que se muestran los descuentos al final; con descuentos, `:5599-5604` da un total menor que la suma de las líneas. El ejemplo del escenario 8 no tiene descuentos.
3. Redondeo — contrato `:4926-4927` muestra "Importe" (`costs.totalCost`), descuentos y "Total del ítem"; `:5603-5604` calcula `totalPrice = r2(r2(con descuentos / cantidad) x cantidad)`, así que importe menos descuentos puede no dar el total (ej. `:5638`: 100.000 contra 99.999,99). Lo mismo para la suma de líneas de `WITH_PRICE` y para "Subtotal" (`:4174`, suma de precios totales) contra la suma de los "Importe".
4. Nivel de información — `02-reglas-de-negocio.md:480-482` pone descuentos y costo total del ítem en el nivel (c) y dice que el informe "solo contiene el nivel (a)" (además, seña y condición de pago figuran en (a) y en (c)); RN30 `:349-351`, contrato `:4918-4926` y `07-matriz-rbac.md:127` muestran descuentos y costo total de componentes en el informe.
5. Precedencia de errores no definida — contrato `:4976-4994` no dice qué gana entre `400` del cuerpo, `404` y `409` (por ejemplo, borrador con cuerpo inválido).
