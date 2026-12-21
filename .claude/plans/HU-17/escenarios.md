# Escenarios — HU-17 Registrar Ítem a partir de Cotización Anterior (CU-17)

Escrito por: analista-spec · 2026-12-21
HU: `docs/dominio/historias-de-usuario/sprint4/hu-17-registrar-item-a-partir-de-cotizacion-anterior.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

Nota de alcance: según el contrato (D-105, líneas 5342-5382, 8447) "Usar como base" es una **precarga del cliente**: no hay endpoint propio. Usa `GET /factories/{factoryId}/parts/history`, `GET /quotations/{quotationId}` y `POST /quotations/{quotationId}/items`. Las filas de "avisos" son del cliente.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-17-….md` 13-100 | escenarios 1 a 13 |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-17 (línea 136, 202, 644) y A5 de CU-14.1 (línea 683) | objetivo, extensión de CU-14.1, A5. CU-17 no tiene sección propia de secuencia |
| Reglas de negocio | `02-reglas-de-negocio.md` RN08 (129-141) | historial por plano, iniciar desde una anterior, precarga modificable, ítem vinculado a la pieza que se cotiza |
| Máquina de estados | `06-maquinas-de-estado.md` | no leída en detalle: CU-17 no cambia estados; el contrato fija que solo `DRAFT` admite ítems (`QUOTATION_NOT_DRAFT`) y la base es una cotización emitida |
| Permisos | `07-matriz-rbac.md` línea 44; `Matriz de permisos.md` (sin mención de CU-17) | CU-17: solo EC |
| Contrato | `API_CONTRACT_SPRINT_4.md` 4426-4704 (GET quotation), 5205-5382 (history y CU-17), 5386-5554 (ítem, material, procesos, componentes), 5639-5980 (POST items), D-105 (8447) | campos, errores, avisos |
| Inconsistencias | `docs/seguimiento/inconsistencias-documentales.md` | sin entradas sobre CU-17 |

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; contrato 5347-5355 | EC cargando P-450 rev. B; COT-98-2 emitida con un ítem de esa pieza | Elige la cotización como base | Precarga material, procesos propios, tercerizados, pintura y repuestos del ítem base; todo modificable | `GET /quotations/{id}` `200` (versión EC con desglose) |
| 2 | HU esc. 2; RN08; CU-14.1 A5; contrato 5356-5359 | Cotiza P-450 rev. B; la base es de P-450 rev. A (o de otra variante del mismo plano) | Confirma el ítem | El `POST` lleva la pieza que se cotiza, no la de la base; sin vínculo con la base | `POST …/items` `201`, `part` = la cotizada |
| 3 | HU esc. 3; contrato 5352-5354, 5474-5508 | Base es conjunto con componentes y subcomponentes | La selecciona | Precarga componentes de todos los niveles con `quantityPerAssembly`; cantidades efectivas según la cantidad del ítem nuevo (`quantityPerAssembly ×` la del que lo contiene, RN46) | `200`; `POST` `201` con `components[].effectiveQuantity` |
| 4 | HU esc. 4; contrato 5354-5355, 5374 | Base con proceso propio a 20.000 y catálogo a 25.000 | La usa como base | Precarga `hourlyRate` 20.000 sin tocar; aviso "Los importes precargados se cotizaron el …: revisalos." | `200`; `ownProcesses[].hourlyRate` = 20000 |
| 5 | HU esc. 5; contrato 5358-5359, 5380-5382 | Base de 5 ejes, lote 15.000, unidad 10.000 | Usa la base e ingresa cantidad 10 | Cantidad y plazo vacíos, sin precargar; costo total 15.000 + 10 × 10.000 = 115.000; aviso de revisar costos de lote (material, tercerizados, insumo de pintura) | `POST` `201`, `costs.totalCost` = 115000 |
| 6 | HU esc. 6; contrato 5363 | Ítem con datos precargados | Modifica o elimina procesos y confirma | El ítem nuevo queda con los cambios; la base no se modifica | `POST` `201` con los cambios; la base sigue igual (`GET` repetido) |
| 7 | HU esc. 7; contrato 5365-5366 | Base adjudicada con trabajo finalizado con desvío | La usa como base | Precarga importes cotizados; no costos reales, compras ni desvíos | `200` sin campos de costo real |
| 8 | HU esc. 8; contrato 5225-5228, 5347-5349 | Pieza en un Borrador y en una cotización de otra fábrica | Elige la base | No se ofrece el borrador ni la de otra fábrica; solo `QUOTED`, `EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED` de la fábrica de la solicitud | `GET …/parts/history` `200` sin esas cotizaciones |
| 9 | HU esc. 9; contrato 5329-5333 | EC consultó el historial (DTC-4) | Elige "Usar como base" en una fila | Vuelve a la carga del ítem con lo precargado | `GET /quotations/{quotationId}` `200` |
| 10 | HU esc. 10; contrato 5377 | EC cargando un ítem | No usa ninguna base ("Quitar la base") | Sigue sin precarga | Ninguna llamada a la API |
| 11 | HU esc. 11; contrato 5377-5378, 5952 | Ítem precargado sin confirmar | Cancela | No se registra ítem ni pieza | Ninguna llamada; sin `POST` |
| 12 | HU esc. 12; contrato 5367-5371 | Base con material o proveedor con `active: false` | La usa como base | Se señala ("Material: el proveedor … fue dado de baja.") y se pide elegir otro antes de confirmar | `200` con `material.active` / `supplier.active` en `false` |
| 13 | HU esc. 13; contrato 5372-5373 | Base en USD, cotización actual en ARS | La usa como base | Indica moneda y valor del dólar de la base; avisa que no están convertidos | `200` con `currency` y `exchangeRate` de la base |
| 14 | Contrato 5367-5371, 5942 | `POST` con proveedor dado de baja (precargado y no cambiado) | Confirma el ítem | Rechazo sobre ese campo, no se registra ítem ni pieza | `400 VALIDATION_ERROR`, `details` en p. ej. `spareParts[0].supplierId` |
| 15 | Contrato 5367-5371 | `POST` con material dado de baja | Confirma el ítem | Ver duda 3 | Sin respuesta fijada |
| 16 | Contrato 5359, 5931-5932 | Ítem precargado sin cantidad o plazo | Confirma | Rechazo | `400 VALIDATION_ERROR`, `details` en `quantity` / `deliveryDays` |
| 17 | Contrato 5953-5957 | Cotización destino no en `DRAFT` | `POST` del ítem | Rechazo | `409 QUOTATION_NOT_DRAFT` |
| 18 | RN12; contrato 5975-5977 | Ítem precargado cuyo costo total da 0,00 | `POST` | Rechazo | `422 ITEM_WITHOUT_COST` |
| 19 | Contrato 5978-5980 | Conjunto precargado sin componentes | `POST` | Rechazo | `422 ASSEMBLY_WITHOUT_COMPONENTS` |
| 20 | Contrato 5952 | Base inexistente | `GET /quotations/{id}` | No encontrada | `404 QUOTATION_NOT_FOUND` |
| 21 | Contrato 5200, 5338 | Fábrica inexistente | `GET …/parts/history` | No encontrada | `404 FACTORY_NOT_FOUND` |
| 22 | Contrato 5336 | `drawing` ausente o de más de 60 caracteres | `GET …/parts/history` | Rechazo | `400 VALIDATION_ERROR` |
| 23 | Contrato 4702, 5336 | Id de ruta no numérico | `GET` base o historial | Rechazo | `400 INVALID_PATH_PARAMETER` |
| 24 | RBAC línea 44; contrato 5212, 5337 | Usuario JT/AT/AS/ER sin rol EC | `GET …/parts/history` | Denegado | `403 FORBIDDEN` |
| 25 | RBAC línea 44; contrato 5646 | Usuario sin rol EC | `POST …/items` | Denegado | `403 FORBIDDEN` |
| 26 | Contrato 4431 | Usuario ERP | `GET /quotations/{id}` | Permitido, versión ERP sin partidas de costo (no sirve de base) | `200` sin `material`, `ownProcesses`, `costs`… |
| 27 | Contrato 5337, 5950, 4702 | Sin sesión | Cualquiera de los tres endpoints | No autenticado | `401 UNAUTHENTICATED` |
| 28 | Contrato 5316-5317 | Fila del historial con `isComponent: true` | Mira la fila | `unitPrice` `null`, `quantity` efectiva | `200` |
| 29 | Contrato 5318-5320 | Plano sin cotizaciones emitidas | Consulta historial | Mensaje "No hay cotizaciones anteriores de P-450 en OxyCAM." | `200` `items: []` o grupos con `quotations: []` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 201 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "<ruta>", "message": "…" }]` (p. ej. `spareParts[0].supplierId`, `quantity`, `deliveryDays`, `drawing`) | "El proveedor no es de tipo Repuesto." (contrato 5942, para proveedor de otro tipo o dado de baja) |
| 400 | Bad Request | INVALID_PATH_PARAMETER | no fijado en lo leído | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND / FACTORY_NOT_FOUND / MATERIAL_NOT_FOUND / SUPPLIER_NOT_FOUND / PROCESS_TYPE_NOT_FOUND / PART_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_NOT_DRAFT (y PART_ALREADY_EXISTS, PART_DRAWING_EXISTS, FILE_BELONGS_TO_OTHER_PART) | `details` en `part.drawingNumber`, `part.mode`, `documentIds` según el caso | |
| 422 | Unprocessable Content | ITEM_WITHOUT_COST / ASSEMBLY_WITHOUT_COMPONENTS | — | "Un conjunto o una reparación tiene que tener al menos un componente." |

## Forma del recurso de éxito

Base (`GET /quotations/{id}`, EC): ítem con `id, position, type, part, description, quantity, deliveryDays, documents, material{materialId,name,quality,active,presentation,unit,supplier{id,legalName,active},quantity,unitPrice,cost}, ownProcesses, outsourcedProcesses, painting, spareParts, components, costs, discount, …`; cotización con `currency` y `exchangeRate`.
Historial: por pieza `part{id,drawingNumber,revision,variant,internalCode,name}` y `quotations[]` con `quotationId, quotationCode, quotationStatus, quotedAt, currency, exchangeRate, itemId, itemPosition, isComponent, quantity, unitPrice, awarded, costDeviation, notes, workOrderId`.

## Permisos

- Permitidos: `EC` (historial, base y alta del ítem); `ERP` además puede leer `GET /quotations/{id}` pero sin desglose.
- Denegados (`403 FORBIDDEN`): JT, ER, AT, AS (y ERP en historial y `POST`).
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: no aplica.
- Otros: ejemplo del contrato COT-98-2 (`quotationId` 4, `AWARDED`, USD, `exchangeRate` 1350, `itemId` 11); caso de costo: lote 15.000, unidad 10.000, cantidad 10, total 115.000.

## Dudas e inconsistencias

1. Rol de la base: la HU y el CU dicen solo EC; `GET /quotations/{id}` admite `ERP` o `EC` (contrato 4431). No es contradicción, pero el ERP no recibe partidas de costo. — `07-matriz-rbac.md:44` dice solo EC; `API_CONTRACT_SPRINT_4.md:4431` dice `ERP` o `EC`.
2. Base que es un componente: el historial ofrece filas con `isComponent: true` (contrato 5225-5227, 5315), pero `GET /quotations/{id}` solo trae ítems de primer nivel; los componentes vienen dentro del conjunto (5388-5389), y el contrato dice que el cliente copia "del ítem elegido". No dice qué se precarga si la base es un componente. — `API_CONTRACT_SPRINT_4.md:5225-5227` vs `:5388-5389`.
3. Material dado de baja en el `POST`: el contrato dice que la API responde `400` "como con cualquier proveedor dado de baja" (5370-5371), pero la tabla de validaciones solo lista proveedor dado de baja (5942) y "Material que no existe" (5944). No fija `field` ni `code` para un material con `active: false`. — `:5367-5371` vs `:5942-5944`.
4. Proveedor dado de baja con `code`: la tabla le asigna `400 VALIDATION_ERROR`, mientras que `SUPPLIER_NOT_FOUND` es `404` "también si está dado de baja" en el recurso proveedores (2795). Cuál aplica en el `POST` del ítem queda ambiguo. — `:5942` vs `:2795`.
5. Tipo de ítem distinto entre la base y el ítem nuevo (p. ej. base conjunto, ítem nuevo pieza individual): ni HU, ni CU-17, ni contrato lo resuelven. — `hu-17:28-33` y `:5352-5354`, sin regla.
6. Base en pesos con cotización actual en dólares (caso inverso): la HU solo cubre dólares a pesos (esc. 13); el contrato dice "otra moneda" (5372). — `hu-17:95-100` vs `:5372-5373`.
7. Alcance del copiado: la HU lista material, procesos propios, tercerizados, pintura y repuestos (y componentes, esc. 3); no dice si se copian `description` ni `documentIds`. El contrato tampoco los menciona (5352-5354). — `hu-17:17` vs `:5352-5354`.
8. Fábrica de la base: la HU (esc. 8) y el contrato (5347-5349) garantizan que el historial solo ofrece cotizaciones de la misma fábrica, pero no definen qué responde `GET /quotations/{id}` si se pide una cotización de otra fábrica o un borrador por id directo. — `hu-17:64-68` vs `:4426-4704`.
9. CU-17 no tiene sección propia de secuencia/alternativas en el documento de casos de uso (solo tabla y A5 de CU-14.1); el escenario 8 de la HU cita el CU-16 y el contrato lo cita como "CU-17, escenario 8". — `04-actores-y-casos-de-uso.md:136, 683`.
