# Escenarios — HU-23 Registrar Orden de Compra

Escrito por: analista-spec · 2026-12-17
HU: `docs/dominio/historias-de-usuario/sprint4/hu-23-registrar-orden-de-compra.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-23-registrar-orden-de-compra.md` L11-165 | escenarios 1 a 23 (no trae "Reglas del contrato" ni "Fuera de alcance") |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-23 L875-930 | secuencia 1-12, A1-A10, resultado, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN31 L354-370, RN32 L378, RN33 L381-388, RN34 L399-403, RN37 L418-426, RN38 L428-433, RN45 L58-74 | |
| Máquina de estados | `06-maquinas-de-estado.md` C8 L50, C9 L51, T5 L105, O1/O1b L169-170 | |
| Permisos | `07-matriz-rbac.md` L50; `Matriz de permisos.md` L64 | solo ERP |
| Contrato | `API_CONTRACT_SPRINT_4.md` §3.16 L6750-7157 (recurso, 3 endpoints), catálogo de códigos L7946-8057, D-109, D-111, D-113 | |
| Inconsistencias | `inconsistencias-documentales.md` DOC-43 L321-325 | informal sin número ya decidida (D-111) |

## Escenarios

Endpoints: A = `POST /quotations/{id}/purchase-order-documents`; C = `POST …/purchase-order-documents/{fileId}/confirm`; P = `POST /quotations/{id}/purchase-order`.
Datos base (HU esc. 1): COT-123-1 `QUOTED`, ítem 1 (cant. 1, 87300, 10 días hábiles, con material), ítem 2 (cant. 4, 12125, 5 días hábiles, sin material), OC formal del 14/12/2026.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; CU-23 paso 10; C8; contrato L7021-7030 | Base, ERP, documento subido y confirmado | P con `FORMAL`, `number` "4587", `date` 2026-12-14, `documentId`, `notes` null, ítems 41 y 42 a 87300 y 12125 | OC con `totalAmount` 135800; cotización `AWARDED`; OT por ítem: ítem 1 `OT-xxxx` `PENDING_MATERIAL_PURCHASE` entrega 2026-12-28, ítem 2 `PENDING_CONSTRUCTION` entrega 2026-12-21; ítems con `awarded` true, `agreedTotalPrice` 87300 y 48500; `history` suma `QUOTED`→`AWARDED` con el usuario | `201` cotización |
| 2a | HU esc. 2; RN31; contrato L6965 | Cotización `DRAFT` | P válido | No se registra nada | `409 QUOTATION_NOT_QUOTED` |
| 2b | HU esc. 2; RN31 | Cotización `EXPIRED` | P válido | Idem | `409 QUOTATION_NOT_QUOTED` |
| 2c | HU esc. 2; RN33 | Cotización `AWARDED` | P válido | Idem; no se crea otra OC ni OT | `409 QUOTATION_NOT_QUOTED` |
| 2d | HU esc. 2; RN33 | Cotización `PARTIALLY_AWARDED` | P válido | Idem | `409 QUOTATION_NOT_QUOTED` |
| 3 | HU esc. 3; RN37; O1/O1b; D-113 | Ítem 1 con material cotizado, ítem 2 sin | P válido | OT del ítem 1 en `PENDING_MATERIAL_PURCHASE`; OT del ítem 2 en `PENDING_CONSTRUCTION`; el historial de cada OT empieza con su estado inicial; código `OT-` + correlativo de al menos 4 dígitos | `201`, `items[].workOrder.status` |
| 4 | HU esc. 4; CU-23 Observaciones; RN37 | Conjunto sin material propio con un componente (en cualquier nivel) con material cotizado | P que lo adjudica | Su OT nace en `PENDING_MATERIAL_PURCHASE` | `201` |
| 5 | HU esc. 5; C9; RN33 | Cotización con 3 ítems | P con ítems 1 y 3 | Cotización `PARTIALLY_AWARDED`; 2 OT (ítems 1 y 3); ítem 2 `awarded` false, `agreedUnitPrice`, `agreedTotalPrice` y `workOrder` null; `history` registra `QUOTED`→`PARTIALLY_AWARDED` | `201` |
| 5b | HU esc. 5 ("no puede adjudicarse después"); RN33 | Resultado del escenario 5 | P de nuevo con el ítem 2 | No se registra | `409 QUOTATION_NOT_QUOTED` |
| 6a | HU esc. 6; contrato L6956, L7005 | Conjunto con componentes | P adjudicando el conjunto | Una sola OT por el conjunto, ninguna por componente; los componentes no llevan `awarded`/`workOrder` | `201` |
| 6b | HU esc. 6; contrato L6956, L7129 | `itemId` de un componente | P | No se registra | `400 VALIDATION_ERROR`, `details` `[{ "field": "items[0].itemId", "message": "El ítem no es de esta cotización" }]` |
| 6c | Contrato L7129 | `itemId` de otra cotización o inexistente | P | No se registra | `400 VALIDATION_ERROR`, `details` `items[0].itemId` "El ítem no es de esta cotización" |
| 6d | Contrato L6956, L7129 | `itemId` repetido en `items` | P | No se registra | `400 VALIDATION_ERROR`, `details` `items[n].itemId` "El ítem no es de esta cotización" (índice: ver duda 6) |
| 7a | HU esc. 7; CU A6; contrato L7128 | `items` vacío | P | No se registra | `400 VALIDATION_ERROR`, `details` `[{ "field": "items", "message": "Tiene que adjudicarse al menos un ítem" }]` |
| 7b | Contrato L6955 | `items` ausente | P | No se registra | `400 VALIDATION_ERROR` (mensaje no definido: duda 7) |
| 8 | HU esc. 8; RN33; contrato L6957 | `agreedUnitPrice` del ítem 2 = `unitPrice` cotizado (12125) | P sin `notes` | Se registra: `notes` no es obligatoria si ningún precio difiere | `201`, `agreedUnitPrice` 12125 |
| 9 | HU esc. 9; CU A7; RN32; contrato L7031-7033 | Ítem 2 con `agreedUnitPrice` 12000 y `notes` "El cliente negoció…" | P | `agreedTotalPrice` del ítem 2 = 48000; `totalAmount` = 135300; `notes` queda en la OC; `history` sin entrada del ajuste (solo el cambio de estado) | `201` |
| 10a | HU esc. 10; contrato L7131 | Precio ajustado, `notes` null | P | No se registra | `400 VALIDATION_ERROR`, `details` `[{ "field": "notes", "message": "Ajustaste un precio: las observaciones son obligatorias para justificarlo" }]` |
| 10b | HU esc. 10; contrato L6954 | Precio ajustado, `notes` vacía o solo espacios | P | No se registra | `400 VALIDATION_ERROR`, `details` `notes` (duda 8) |
| 11a | HU esc. 11; contrato L7130 | `agreedUnitPrice` 0 | P | No se registra | `400 VALIDATION_ERROR`, `details` `[{ "field": "items[0].agreedUnitPrice", "message": "Tiene que ser un número mayor a 0 (hasta dos decimales)" }]` |
| 11b | HU esc. 11 | `agreedUnitPrice` negativo | P | Idem | `400 VALIDATION_ERROR`, mismo `details` |
| 11c | HU esc. 11 | `agreedUnitPrice` 12.001 (3 decimales) | P | Idem | `400 VALIDATION_ERROR`, mismo `details` |
| 11d | Contrato L6957 | `agreedUnitPrice` ausente o no numérico | P | Idem | `400 VALIDATION_ERROR` (mensaje: duda 7) |
| 12 | HU esc. 12; RN34; contrato L7155-7157 | Cotización ya adjudicada | Cualquier intento de fijar otro precio mediante P | No cambia; los ítems conservan el precio con el que nació su OT. No existe endpoint que modifique `agreedUnitPrice` (RN34 nota) | `409 QUOTATION_NOT_QUOTED` |
| 13 | HU esc. 13; CU A2; RN33; D-111 | Cotización COT-123-1 | P con `INFORMAL`, `number` null o ausente, `documentId` null | `purchaseOrder.number` null, `reference` "OCI-COT-123-1", `document` null; se registra | `201` |
| 13b | Contrato L6953 | `INFORMAL` con `documentId` válido | P | Se registra y el documento queda vinculado | `201`, `purchaseOrder.document` con `type` `PURCHASE_ORDER` |
| 13c | Contrato L6951, L7124 | `INFORMAL` con `number` "123" | P | No se registra | `400 VALIDATION_ERROR`, `details` `[{ "field": "number", "message": "Una orden de compra informal no lleva número: se identifica con su referencia interna" }]` |
| 14a | HU esc. 14; contrato L7122 | `FORMAL` sin `number` | P | No se registra | `400 VALIDATION_ERROR`, `details` `[{ "field": "number", "message": "Ingresá el número de la orden de compra" }]` |
| 14b | HU esc. 14; contrato L7123 | `FORMAL` sin `documentId` | P | Idem | `400 VALIDATION_ERROR`, `details` `[{ "field": "documentId", "message": "Adjuntá el documento de la orden de compra" }]` |
| 14c | HU esc. 14; contrato L7125 | Sin `date` | P | Idem | `400 VALIDATION_ERROR`, `details` `[{ "field": "date", "message": "Ingresá la fecha de la orden de compra" }]` |
| 14d | HU esc. 14 | `FORMAL` sin número, fecha ni documento | P | Se informan los tres datos faltantes y no se registra | `400 VALIDATION_ERROR`, `details` con `number`, `date` y `documentId` |
| 14e | Contrato L6951, L6954 | `number` de más de 60 caracteres, o `notes` de más de 1000 | P | No se registra | `400 VALIDATION_ERROR` (mensaje no definido: duda 7) |
| 14f | Contrato L6950 | `type` ausente o fuera de `FORMAL`/`INFORMAL` | P | No se registra | `400 VALIDATION_ERROR` (mensaje no definido: duda 7) |
| 15a | HU esc. 15; CU A3; contrato L7126 | `quotedAt` 2026-12-04; `date` 2026-12-03 | P | No se registra | `400 VALIDATION_ERROR`, `details` `[{ "field": "date", "message": "La fecha es inválida: tiene que estar entre el 04/12/2026 (emisión de la cotización) y hoy" }]` |
| 15b | HU esc. 15; CU A3 | `date` posterior a la fecha del día | P | Idem | `400 VALIDATION_ERROR`, `details` `date` (mensaje con las fechas del caso) |
| 15c | Contrato L6952 ("ambos inclusive") | `date` = fecha de emisión | P | Se registra | `201` |
| 15d | Contrato L6952 | `date` = fecha del día | P | Se registra | `201` |
| 16a | HU esc. 16; CU A4; contrato L6862-6864 | `fileName` "orden.doc" | A | No se crea el archivo | `400 VALIDATION_ERROR`, `details` `[{ "field": "fileName", "message": "«orden.doc» no es un formato admitido: subí un PDF, XLSX, JPG o PNG." }]` |
| 16b | HU esc. 16; contrato L6865 | `sizeBytes` 65.431.142 (62,4 MB) para "orden.pdf" | A | Idem | `400 VALIDATION_ERROR`, `details` `[{ "field": "sizeBytes", "message": "«orden.pdf» pesa 62,4 MB: el máximo es 50 MB." }]` |
| 16c | Contrato L6839 | `sizeBytes` 52428800 exacto | A | Se acepta | `201` `{ file, upload }` |
| 16d | Contrato L6837, L6839 | `sizeBytes` 0 o `fileName` vacío o de más de 255 caracteres o `mimeType` ausente | A | Rechazado | `400 VALIDATION_ERROR` (mensaje: duda 7) |
| 17 | HU esc. 17; CU A1; RN31; contrato L6964, L7142-7153 | `QUOTED` con `expiresAt` anterior a la fecha del día y sin marcar `EXPIRED` | P válido | No se registra; la cotización sigue `QUOTED` | `409 QUOTATION_EXPIRED` |
| 17b | Contrato L6963 | `QUOTED` con `expiresAt` igual a la fecha del día | P válido | Se registra | `201` |
| 17c | Contrato L6872-6873 | Las dos situaciones anteriores | A | No se crea el archivo | `409 QUOTATION_NOT_QUOTED` (no `QUOTED`) o `409 QUOTATION_EXPIRED` (vencida por fecha) |
| 18 | HU esc. 18; RN45; T5; contrato L7016-7018 | COT-123-1 es la única cotización de COT-123 | P válido | La solicitud pasa a `CONCLUDED` | `201`; solicitud `CONCLUDED` |
| 19 | HU esc. 19; T5 | COT-123 tiene COT-123-2 `QUOTED` vigente | P de COT-123-1 | La solicitud sigue `IN_QUOTATION` | `201`; solicitud `IN_QUOTATION` |
| 19b | T5 L111; RN45 | COT-123-2 en `DRAFT` | P de COT-123-1 | La solicitud sigue `IN_QUOTATION` | `201` |
| 20 | HU esc. 20; CU paso 8 | Datos completos | Solo con el cliente: el resumen y el aviso son del cliente (contrato L6983-6988); la API se llama al confirmar | Sin comportamiento propio de la API | — |
| 21 | HU esc. 21; CU A8, A10; contrato L6989-6991 | El ERP cancela o no confirma | No se llama a P | La cotización sigue `QUOTED`; no hay OC ni OT; un documento subido y no usado se elimina a las 24 h | — (sin llamada) |
| 21b | Contrato L6776, D-109 | Documento subido sin usar por ninguna OC | Pasan 24 horas | Se elimina; también la subida sin confirmar | proceso programado |
| 22 | HU esc. 22; CU A9; RNF11; contrato L6993-6995 | Falla al registrar la OC, las OT o el cambio de estado | P | Se deshace todo: sin OC, sin OT, ítems sin `awarded`, cotización `QUOTED`, solicitud sin cambio, sin entrada en `history` | status y `code` de la falla no definidos (duda 9) |
| 22b | Contrato L6967-6968 | Dos P simultáneos sobre la misma cotización | P y P | Uno se registra; el otro no | `201` y `409 QUOTATION_NOT_QUOTED` |
| 23a | HU esc. 23; RBAC | Usuario con rol `EC` | P | No se registra | `403 FORBIDDEN` |
| 23b | HU esc. 23; RBAC | Usuario `JT`, `AT`, `ER` o `AS` (uno por rol) | P | Idem | `403 FORBIDDEN` |
| 23c | Contrato L6819, L6870, L6881 | Rol sin `ERP` | A y C | Idem | `403 FORBIDDEN` |
| 24 | Contrato L7135 | Sin token, token inválido o sesión cerrada | A, C y P | — | `401 UNAUTHENTICATED` |
| 25 | Contrato L7138 | `quotationId` inexistente (o borrador eliminado) | A, C y P | — | `404 QUOTATION_NOT_FOUND` |
| 26 | Contrato L7133, L6868, L6895 | `quotationId` o `fileId` no entero | A, C y P | — | `400 INVALID_PATH_PARAMETER` |
| 27 | Contrato L6853-6855 | ERP, cotización `QUOTED` vigente | A con PDF válido | Archivo asociado a la cotización, `type` `PURCHASE_ORDER`, a nombre del usuario; URL firmada de 30 min; no aparece en la cotización hasta que una OC lo use. Un XLSX tiene `category` `OTHER` | `201` `{ file, upload }` |
| 27b | Contrato L6821-6823 | Dos pedidos A sobre la misma cotización | A, A | Ambos se crean; la OC usa el que indica `documentId` | `201` y `201` |
| 28 | Contrato L6885-6889 | Archivo subido a S3 | C | Verifica el original y su tamaño; encola la vista previa (PDF, imagen); XLSX queda `NO_PREVIEW` | `200` recurso archivo |
| 28b | Contrato L6888-6889 | C ya confirmado | C otra vez | Sin cambios | `200` con el estado actual |
| 28c | Contrato L6896-6897 | `fileId` de otra cotización, o no es de orden de compra | C | — | `404 FILE_NOT_FOUND` |
| 28d | Contrato L6899 | Original no subido a S3 | C | — | `409 FILE_NOT_UPLOADED` |
| 28e | Contrato L6901-6902 | Tamaño subido distinto del declarado, o mayor a 50 MB | C | El archivo se descarta | `422 FILE_SIZE_MISMATCH` |
| 29 | Contrato L7127 | `documentId` inexistente, sin confirmar o de otra cotización | P `FORMAL` | No se registra | `400 VALIDATION_ERROR`, `details` `[{ "field": "documentId", "message": "El documento no se subió o no es de esta cotización: adjuntalo de nuevo" }]` |
| 30 | Contrato L7019 | Registro exitoso con `documentId` | P | El documento queda vinculado y aparece en `purchaseOrder.document`; `registeredBy` es el usuario de la sesión; `registeredAt` es el momento del registro | `201` |
| 31 | RN38; contrato L7011-7013 | OC del lunes 14/12/2026; plazo de 10 y 5 días hábiles | P | Entrega 2026-12-28 y 2026-12-21 (lunes a viernes; feriado en lunes a viernes cuenta como hábil) | `201`, `agreedDeliveryDate` |
| 32 | RN34; contrato L7014 | OC registrada | Lectura posterior de la cotización | `agreedUnitPrice` y `agreedTotalPrice` no cambian aunque cambie `unitPrice` o los costos | `200` |
| 33 | HU esc. 1 último punto; contrato L7037-7041 | OC registrada por ERP | Respuesta de P | Versión de la cotización para ERP, sin desglose de costos (D-65), con `purchaseOrder` y `workOrder` por ítem | `201` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 201 | — | — | — | — |
| 200 (C) | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "<campo>", "message": "<texto>" }]`, textos en las filas de arriba | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND / FILE_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_NOT_QUOTED | — | "La cotización no está en Cotizado: no admite una orden de compra." |
| 409 | Conflict | QUOTATION_EXPIRED | — | "La oferta de COT-123-1 venció el 11/12/2026 y no puede adjudicarse. …" |
| 409 | Conflict | FILE_NOT_UPLOADED | — | |
| 422 | Unprocessable Content | FILE_SIZE_MISMATCH | — | |

Sobre de error: `statusCode`, `error`, `code`, `message`, `path`, `timestamp` y, solo en 400 de validación, `details`.

## Forma del recurso de éxito

P responde la cotización completa. Lo que agrega esta HU:
- `purchaseOrder`: `date`, `document`, `notes`, `number`, `reference`, `registeredAt`, `registeredBy` (`firstName`, `id`, `lastName`), `totalAmount`, `type`.
- Por ítem de primer nivel: `agreedTotalPrice`, `agreedUnitPrice`, `awarded`, `workOrder` (`agreedDeliveryDate`, `code`, `delayed`, `id`, `status`).
- `status` `AWARDED` o `PARTIALLY_AWARDED`; `history` con el cambio de estado.
- `purchaseOrder` es `null` salvo en `AWARDED` y `PARTIALLY_AWARDED`.

## Permisos

- Permitidos: `ERP` (A, C y P).
- Denegados (`403 FORBIDDEN`): `EC` y todo rol sin `ERP`.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: la fecha del día es 2026-12-14 (lunes) para los escenarios 1, 9, 15, 17, 31. Emisión de la cotización 2026-12-04 (contrato) o 2026-11-20 (HU esc. 15, solo como ejemplo).
- Totales: 87300 + 4 × 12125 = 135800; con el ítem 2 a 12000, 135300.
- OT: `OT-` + correlativo global de al menos 4 dígitos.

## Dudas e inconsistencias

1. Número de una OC informal: RN33 admite número opcional, el contrato prohíbe el número (400) — `02-reglas-de-negocio.md:387` dice "si no tiene número, el sistema asigna una referencia interna"; `API_CONTRACT_SPRINT_4.md:6951` y `:7124` dicen que `INFORMAL` con número es `400`. Ya registrada: `inconsistencias-documentales.md:321` (DOC-43, decidida por D-111). El escenario 13c sigue al contrato.
2. HU esc. 12 ("se intenta cambiar el precio pactado") no tiene endpoint — `hu-23…md:87-92` lo pide; `API_CONTRACT_SPRINT_4.md:6799` y `:7155-7157` solo dan la `409 QUOTATION_NOT_QUOTED` de un segundo P. Se tomó eso como único modo verificable.
3. Visibilidad del precio cotizado para el ERP sin definir — `04-actores-y-casos-de-uso.md:930` lo marca "Pendiente de relevamiento (RN42)"; `API_CONTRACT_SPRINT_4.md:7038` da al ERP la cotización sin desglose de costos pero con `unitPrice` y `totalPrice`. Falta saber qué campos económicos no debe recibir el ERP en la respuesta de P.
4. Fecha de emisión de referencia — `hu-23…md:109` usa 20/11/2026; `API_CONTRACT_SPRINT_4.md:7126` y `:7021` usan 04/12/2026. Es solo ejemplo, pero queda sin dato cuál es el límite inferior si la cotización fue re-emitida (RN32, `04-…md` CU-18): `quotedAt` ¿es la última emisión?
5. Zona horaria de "fecha del día" y de `expiresAt` — `API_CONTRACT_SPRINT_4.md:6952` y `:6963` hablan de "fecha del día" sin zona; `quotedAt` es instante (`:7110`, ISO 8601) y `date` es fecha. No se define con qué zona se comparan.
6. Índice en `details` de un `itemId` repetido — `API_CONTRACT_SPRINT_4.md:7129` dice "`items[0].itemId`" para "no es de esta cotización, o repetido" sin decir si el error va en la primera o en la segunda aparición.
7. Mensajes de `details` no definidos — `API_CONTRACT_SPRINT_4.md:7120-7131` y `:6862-6866` no traen texto para `type` inválido, `number` > 60, `notes` > 1000, `items` ausente, `agreedUnitPrice` ausente o no numérico, `fileName` vacío o > 255, `sizeBytes` ≤ 0, `mimeType` ausente (solo "Ingresá …").
8. `notes` de solo espacios cuando se ajusta un precio — `API_CONTRACT_SPRINT_4.md:6954` dice "Obligatorias" sin decir si vacío/espacios cuenta como ausente.
9. Respuesta ante falla interna al registrar — `hu-23…md:153-159` y `04-…md:919` (A9) piden deshacer todo y conservar datos; `API_CONTRACT_SPRINT_4.md:6993-6995` no define status ni `code` (el catálogo L7946-8057 no trae un código para error interno). Sin dato para la fila 22.
10. Orden de las validaciones — `API_CONTRACT_SPRINT_4.md:6959-6965` (409) y `:7116-7131` (400) no dicen cuál gana si un mismo pedido es inválido y además la cotización está vencida o no está en `QUOTED`; tampoco 404 vs 403 vs 400 de cuerpo.
11. `409 QUOTATION_NOT_QUOTED` en A para cotización adjudicada — `API_CONTRACT_SPRINT_4.md:6821` pide `QUOTED` y vigente; el escenario 2 de la HU habla de no ofrecer la opción en detalle (solo cliente). Sin conflicto, pero la HU no cita el pedido de subida: se tomó del contrato.
12. HU sin "Reglas del contrato" ni "Fuera de alcance" — `hu-23…md` no tiene esas secciones; no hay texto que delimite qué queda fuera.
