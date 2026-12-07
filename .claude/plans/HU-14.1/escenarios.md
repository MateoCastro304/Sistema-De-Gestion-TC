# Escenarios — HU-14.1 Registrar Ítem de Cotización

Escrito por: analista-spec · 2026-12-07 (actualizado con las decisiones del desarrollador)
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14.1-registrar-item-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-14.1-….md` 11-220 | escenarios 1 a 32 y "Fuera de alcance" (222) |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-14.1, 445-522 | secuencia, A1-A20, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN06 (111), RN07 (121), RN12 (161), RN14 (189), RN21 (238), RN47 (171); RN16-RN25, RN28, RN32 solo por cita del contrato | unicidad de pieza, comparación, código interno, material obligatorio |
| Máquina de estados | `06-maquinas-de-estado.md` §1 (9-56) | los ítems se cargan/modifican/eliminan solo en `Borrador` |
| Permisos | `07-matriz-rbac.md:38` (14, 14.1-14.3: solo EC), contrato 3.13 y 5573 | EC permitido; el resto denegado |
| Contrato | `API_CONTRACT_SPRINT_3.md` §3.13 (4294-4889), "Archivo y pieza" (5060), catálogo de errores (5799-5866), D-62, D-65, D-71, D-72, D-94, D-95, P-01, P-02 | endpoints, campos, errores, cálculo |
| Decisiones del desarrollador | `progreso.md:38` (2026-12-07), puntos 1 a 9 | escenarios 25, 67 y 86 a 96; dudas cerradas |
| Inconsistencias | `inconsistencias-documentales.md:22,24,125` | DOC-14 (unidad, decidida D-62) y DOC-16 (decidida D-65): no son dudas |

## Escenarios

### POST /quotations/{quotationId}/items

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; contrato 4557 | Borrador; plano EDA-PL-1043 inexistente en la fábrica; `documentIds` de la solicitud | `POST` con `mode: NEW`, `drawingNumber`, `revision`, `name`, descripción, cantidad, plazo, material | Se registra la pieza y el ítem; `documents` trae los archivos, sin principal | `201` cotización completa con el ítem |
| 2 | HU esc. 2; contrato 4611 | Borrador | `POST` sin `documentIds` | Ítem sin archivos | `201`, `documents: []` |
| 3 | HU esc. 2; contrato 4611 | Borrador | `POST` con `documentIds: []` | Ítem sin archivos | `201`, `documents: []` |
| 4 | HU esc. 3; contrato 4623 | Plano sin revisión | `POST` `NEW` con `revision: null` | Pieza sin revisión | `201`, `part.revision: null` |
| 5 | HU esc. 5; contrato 4622, 4629 | Pieza de la fábrica | `POST` `EXISTING` con `partId`, sin nombre | Ítem vinculado a esa pieza; no se crea pieza | `201`, `part.id` = `partId` |
| 6 | HU esc. 7; contrato 4624 | P-450 rev A existe | `POST` `NEW_REVISION` P-450 rev B | Pieza distinta, mismo plano | `201`, `part.id` distinto del de rev A |
| 7 | contrato 4624 | Plano inexistente | `POST` `NEW_REVISION` | Equivale a `NEW` | `201` |
| 8 | HU esc. 8; contrato 4625 | P-450 rev B existe | `POST` `NEW_VARIANT` con `variant` y `name` | Pieza distinta con mismo plano y revisión | `201`, `part.variant` informado |
| 9 | HU esc. 9; contrato 4732 | `NEW_VARIANT` | Sin `variant` | No se registra nada | `400 VALIDATION_ERROR`, `details` en `part.variant` |
| 10 | contrato 4733 | No hay pieza con ese plano y revisión | `POST` `NEW_VARIANT` | Rechazo | `400 VALIDATION_ERROR`, `details` en `part.mode` |
| 11 | HU esc. 4; contrato 4746 | P-450 rev B existe | `POST` `NEW` con "p450", "P 450" o "P-450 " y la misma revisión | Reconoce la misma pieza | `409 PART_ALREADY_EXISTS`, `details` en `part.drawingNumber` |
| 12 | HU esc. 4; contrato 4746 | Ídem | `NEW_REVISION` o `NEW_VARIANT` con plano, revisión y variante ya existentes | Rechazo | `409 PART_ALREADY_EXISTS`, `details` en `part.drawingNumber` |
| 13 | HU esc. 7; contrato 4750 | P-450 existe solo en otra revisión | `POST` `NEW` con otra revisión | Hay que confirmar "revisión nueva" | `409 PART_DRAWING_EXISTS`, `details` en `part.mode` |
| 14 | HU esc. 10; contrato 4333 | P-450 existe solo en otra fábrica | `POST` `NEW` P-450 en cotización de fábrica distinta | Pieza nueva en la fábrica de la solicitud | `201` |
| 15 | contrato 4734 | Pieza de otra fábrica | `POST` `EXISTING` con ese `partId` | Rechazo | `400 VALIDATION_ERROR`, `details` en `part.partId` |
| 16 | HU esc. 11; contrato 4622 | Pieza sin plano de la fábrica | `POST` `EXISTING` con su `partId` | Ítem vinculado | `201` |
| 17 | HU esc. 12; RN06; contrato 4626 | Fábrica OXY con OXY-0001 y OXY-0002 | `POST` `NEW_WITHOUT_DRAWING` con `name` | Código interno correlativo de 4 dígitos | `201`, `part.internalCode: "OXY-0003"`, `drawingNumber: null` |
| 18 | HU esc. 12; RN06 | Fábrica sin piezas sin plano | `POST` `NEW_WITHOUT_DRAWING` | Primer código | `201`, `part.internalCode` = `<código de fábrica>-0001` |
| 19 | HU esc. 13; contrato 4694 | Ítem con P-450 rev B en la cotización | `POST` `EXISTING` con la misma pieza | Se permite; cada ítem con su cantidad, costos y precio | `201`, dos ítems con `part.id` igual |
| 20 | HU esc. 14; contrato 4728 | — | `quantity` ausente | No se confirma | `400`, `details` `quantity` "Ingresá la cantidad" |
| 21 | HU esc. 14; contrato 4609, 4728 | — | `quantity` 0, negativa, decimal, texto o > 1.000.000 | No se confirma | `400`, `details` `quantity` "La cantidad tiene que ser un número entero mayor a 0" |
| 22 | HU esc. 14; contrato 4610, 4729 | — | `deliveryDays` ausente | No se confirma | `400`, `details` `deliveryDays` "Ingresá el plazo de entrega" |
| 23 | HU esc. 14; contrato 4610, 4729 | — | `deliveryDays` 0, negativo, decimal o > 365 | No se confirma | `400`, `details` `deliveryDays` "El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0" |
| 24 | HU esc. 15; contrato 4735 | Pieza individual | `POST` sin `material` | No se registra el ítem | `400`, `details` `material` "El material es obligatorio: elegilo de la lista o registrá uno nuevo" |
| 25 | HU esc. 16; contrato 4612; decisión 6 | — | `material` como arreglo o con más de un material | No se permite | `400 VALIDATION_ERROR`, `details` en `material` |
| 26 | HU esc. 18; contrato 4637, 4736 | — | `material` sin alguno de `materialId`, `presentation`, `unit`, `supplierId`, `quantity`, `unitPrice` | Indica el dato faltante | `400`, `details` en `material.<campo>` |
| 27 | HU esc. 18; contrato 4638 | — | `ownProcesses[i]` sin `processTypeId`, `description`, `hoursPerUnit` o `hourlyRate` | Ídem | `400`, `details` en `ownProcesses[i].<campo>` |
| 28 | HU esc. 18; contrato 4639 | — | `outsourcedProcesses[i]` sin `name`, `description`, `supplierId` o `totalCost` | Ídem | `400`, `details` en `outsourcedProcesses[i].<campo>` |
| 29 | HU esc. 18; contrato 4640; decisión 7 | — | `painting` sin `paintType`, `supplierId`, `liters`, `pricePerLiter`, `hoursPerUnit` o `hourlyRate` | Ídem; siempre `400` | `400`, `details` en `painting.<campo>` |
| 30 | HU esc. 18; contrato 4641 | — | `spareParts[i]` sin `description`, `supplierId`, `quantityPerUnit` o `unitPrice` | Ídem | `400`, `details` en `spareParts[i].<campo>` |
| 31 | HU esc. 19; contrato 4632, 4737 | — | Cualquier número de componente ≤ 0 o con 3 decimales (p. ej. `painting.liters`) | No lo acepta | `400`, `details` "Tiene que ser un número mayor a 0 (hasta dos decimales)" en la ruta |
| 32 | contrato 4637-4641 | — | Textos que superan: `presentation` 100, `description` de proceso 300, `name` tercerizado 100, `paintType` 100, `description` repuesto 200, ítem 300, `part.name` 120, `drawingNumber` 60, `revision` 20, `variant` 500 | Rechazo | `400 VALIDATION_ERROR`, `details` en el campo |
| 33 | contrato 4645, 4738 | Proveedor de otro tipo o dado de baja (p. ej. repuesto con proveedor no `REPLACEMENT`) | `POST` | Rechazo | `400`, `details` en `spareParts[0].supplierId` "El proveedor no es de tipo Repuesto." |
| 34 | contrato 4739 | Archivo que no es de la solicitud de la cotización | `POST` con ese `documentIds` | Rechazo | `400`, `details` en `documentIds` |
| 35 | D-94; contrato 4754, 5067 | Archivo ya asociado a otra pieza | `POST` con ese `documentIds` | Rechazo | `409 FILE_BELONGS_TO_OTHER_PART`, `details` en `documentIds` |
| 36 | D-94; contrato 5065 | Archivo sin pieza | `POST` | El archivo queda asociado a la pieza del ítem | `201` |
| 37 | HU esc. 22; RN12 | Pieza individual con material | `POST` sin procesos, tercerizados, pintura ni repuestos | Se registra | `201`, `ownProcesses: []`, `outsourcedProcesses: []`, `painting: null`, `spareParts: []` |
| 38 | HU esc. 24; D-71; contrato 4542 | 5 unidades; material 10.000 y galvanizado 5.000 (lote); torneado 0,5 h × 20.000 | `POST` | Costos calculados | `201`, `totalCost` 65000, `unitPrice` 13000.00, `totalPrice` 65000 |
| 39 | HU esc. 25; contrato 4543 | 5 unidades; pintura 2 L × 8.000; pintado 0,5 h × 1.000; 2 repuestos × 1.000 | `POST` | Costos calculados | `201`, `totalCost` 28500 |
| 40 | HU esc. 26; contrato 4544 | `totalCost` 100.000, cantidad 3 | `POST` | Redondeo | `201`, `unitPrice` 33333.33, `totalPrice` 99999.99 |
| 41 | contrato 4600 | Ejemplo completo del escenario 1 | `POST` | Cálculo completo | `201`, `costs.batchCost` 65800, `costs.unitCost` 3773.50, `costs.totalCost` 84667.50, `unitPrice` 16933.50 |
| 42 | HU esc. 20, 21; contrato 4658-4661 | Tipo de proceso con costo hora de catálogo | `POST` con `hourlyRate` distinto | El valor enviado se usa solo en el ítem | `201`, `ownProcesses[0].hourlyRate` = enviado; el tipo de proceso del catálogo no cambia |
| 43 | contrato 4687 | Cotización con descuento general | `POST` | El descuento general alcanza al ítem nuevo; se recalculan totales | `201`, `generalDiscountAmount` y totales recalculados |
| 44 | contrato 4690, 4693 | Cotización con ítems | `POST` | `position` siguiente; componentes numerados desde 1 | `201`, `position` = último + 1; `ownProcesses[].id` desde 1 |
| 45 | contrato 4685 | Error de validación o conflicto con `mode` nuevo | `POST` | No queda pieza registrada ni ítem | `400`/`409`; la pieza no existe |
| 46 | contrato 4726 | — | `type` distinto de `SINGLE_PART` | Rechazo | `400`, `details` en `type` |
| 47 | contrato 4727, 4608 | — | `description` ausente, vacía o > 300 | Rechazo | `400`, `details` en `description` |
| 48 | contrato 4730 | `mode` `NEW`, `NEW_REVISION`, `NEW_VARIANT` o `NEW_WITHOUT_DRAWING` | Sin `part.name` | Rechazo | `400`, `details` en `part.name` "Ingresá el nombre de la pieza" |
| 49 | contrato 4731 | `mode` con plano | Sin `part.drawingNumber` | Rechazo | `400`, `details` en `part.drawingNumber` |
| 50 | CU-14.1 pre; 06:32; contrato 4745, 5856; decisión 1 | Cotización no `DRAFT` | `POST` | Rechazo (solo `DRAFT`) | `409 QUOTATION_NOT_DRAFT` |
| 51 | contrato 4741, 5851 | Cotización inexistente | `POST` | — | `404 QUOTATION_NOT_FOUND` |
| 52 | contrato 5800 | `quotationId` no entero | `POST` | — | `400 INVALID_PATH_PARAMETER` |
| 53 | permisos | Sin token | `POST` | — | `401 UNAUTHENTICATED` |
| 54 | RBAC 07:38; contrato 5573 | JT, ERP, ER, AT o AS autenticado | `POST` | — | `403 FORBIDDEN` |

### GET /factories/{factoryId}/parts y /parts/without-drawing

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 55 | HU esc. 4; contrato 4326 | Existe P-450 | `GET …/parts?drawingNumber=` "p450", "P 450" o "P-450 " | Misma pieza | `200`, `exactMatches` con P-450 |
| 56 | HU esc. 5; contrato 4364 | P-450 rev B con 2 cotizaciones emitidas | Búsqueda con `revision=B` | Pieza con nombre y cantidad | `200`, `exactMatches[0].issuedQuotationCount: 2`, `name` |
| 57 | HU esc. 6; contrato 4324 | P-450 rev B solo en borradores | Búsqueda | Cuenta 0 | `200`, `issuedQuotationCount: 0` |
| 58 | HU esc. 7; contrato 4366, 4384 | Existe solo P-450 rev A | Búsqueda con `revision=B` | Muestra revisiones existentes | `200`, `exactMatches: []`, `otherVersions` con rev A |
| 59 | HU esc. 8; contrato 4374 | P-450 rev B y su variante | Búsqueda rev B | Pieza y variantes juntas | `200`, ambas en `exactMatches` |
| 60 | contrato 4382 | Plano inexistente | Búsqueda | Pieza nueva | `200`, ambas listas vacías |
| 61 | HU esc. 10; contrato 4333 | P-450 solo en otra fábrica | Búsqueda en esta fábrica | No se ofrece | `200`, listas vacías |
| 62 | contrato 4355 | Pieza P-450 sin revisión | Búsqueda sin `revision` o vacío | Busca la pieza sin revisión | `200`, `exactMatches` con `revision: null` |
| 63 | contrato 4354, 4386 | — | Sin `drawingNumber`, o > 60 / `revision` > 20 caracteres | Rechazo | `400 VALIDATION_ERROR` |
| 64 | contrato 4386-4387 | — | `factoryId` no entero / inexistente / sin token / rol distinto de EC | — | `400 INVALID_PATH_PARAMETER` / `404 FACTORY_NOT_FOUND` / `401` / `403` |
| 65 | HU esc. 11; contrato 4406, 4413 | Piezas sin plano OXY-0002 y OXY-0001 | `GET …/parts/without-drawing` | Lista por código interno con `nextInternalCode` | `200`, `items` ordenados por `internalCode`, `nextInternalCode: "OXY-0003"`, sin paginar |
| 66 | HU esc. 11; contrato 4419 | — | `factoryId` no entero / inexistente / sin token / rol distinto de EC | — | `400 INVALID_PATH_PARAMETER` / `404 FACTORY_NOT_FOUND` / `401` / `403` |

### PATCH /quotations/{quotationId}/items/{itemId}

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 67 | HU esc. 28; contrato 4793; decisión 5 | Ítem registrado | `PATCH` con `type` o `part` | Rechazo | `400 VALIDATION_ERROR`, `details` con `field` = `type` o `part` según el campo enviado ("El tipo de ítem y la pieza no se modifican") |
| 68 | contrato 4772, 4838 | — | `PATCH` con cuerpo vacío | Rechazo | `400 VALIDATION_ERROR` (`field`: ver duda 1) |
| 69 | HU esc. 29; contrato 4545, 4823 | Ítem del escenario 38, cantidad 5 | `PATCH {quantity: 10}` | Recalcula por unidad, no el lote | `200`, `costs.totalCost` 115000 |
| 70 | D-95; contrato 4796-4811 | Procesos propios 1 y 2 | `PATCH ownProcesses` con `id` 1 modificado y uno sin `id` | El 2 se elimina; el nuevo toma el 3; el resto no cambia | `200`, ids 1 y 3 |
| 71 | contrato 4850 | — | `ownProcesses[0].id` que no es del ítem | Rechazo | `400`, `details` `ownProcesses[0].id` "El ítem no tiene un proceso propio con ese número." |
| 72 | contrato 4778 | — | `PATCH {material: null}` | No admitido | `400 VALIDATION_ERROR` |
| 73 | contrato 4778 | Ítem con material | `PATCH material` con algunos campos | Cambian solo los que llegan | `200` |
| 74 | contrato 4779 | Ítem con pintura | `PATCH {painting: null}` | Se quita la pintura | `200`, `painting: null` |
| 75 | contrato 4781, 4829 | Ítem con archivos | `PATCH documentIds` | Es la lista completa | `200` |
| 76 | D-94; contrato 4860 | Archivo de otra pieza | `PATCH documentIds` | Rechazo | `409 FILE_BELONGS_TO_OTHER_PART` |
| 77 | contrato 4822 | Cambio válido y otro inválido | `PATCH` | No se aplica nada | `400`; el ítem no cambia |
| 78 | contrato 4857 | Ítem de otra cotización o inexistente | `PATCH` | — | `404 QUOTATION_ITEM_NOT_FOUND` |
| 79 | contrato 4857, 4860 | Cotización inexistente / no `DRAFT` | `PATCH` | — | `404 QUOTATION_NOT_FOUND` / `409 QUOTATION_NOT_DRAFT` |
| 80 | contrato 4838, 4855 | `itemId` no entero / sin token / rol distinto de EC | `PATCH` | — | `400 INVALID_PATH_PARAMETER` / `401` / `403` |

### DELETE /quotations/{quotationId}/items/{itemId}

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 81 | HU esc. 32; RN47; contrato 4874 | Pieza solo en este ítem | `DELETE` | Se eliminan ítem y pieza; archivos quedan sin pieza | `204` sin cuerpo |
| 82 | HU esc. 32; RN47 | Pieza en otro ítem (esta u otra cotización) | `DELETE` | Solo se elimina el ítem | `204`; la pieza existe |
| 83 | contrato 4876 | Varios ítems, condiciones comerciales | `DELETE` | Renumera, recalcula totales, conserva condiciones | `204` |
| 84 | contrato 4887-4889 | Ítem de otra cotización o inexistente / cotización inexistente / no `DRAFT` | `DELETE` | — | `404 QUOTATION_ITEM_NOT_FOUND` / `404 QUOTATION_NOT_FOUND` / `409 QUOTATION_NOT_DRAFT` |
| 85 | contrato 4886 | Id no entero / sin token / rol distinto de EC | `DELETE` | — | `400 INVALID_PATH_PARAMETER` / `401` / `403` |

### Escenarios por decisiones del desarrollador (`progreso.md:38`, 2026-12-07; requieren cambio al contrato, a proponer)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 86 | decisión 4 | Borrador | `POST` con `material.materialId` inexistente | Rechazo, no se registra nada | `404 MATERIAL_NOT_FOUND` |
| 87 | decisión 4 | Borrador | `POST` con `ownProcesses[i].processTypeId` inexistente | Rechazo | `404 PROCESS_TYPE_NOT_FOUND` |
| 88 | decisión 4 | Borrador | `POST` con `material.supplierId` inexistente | Rechazo | `404 SUPPLIER_NOT_FOUND` |
| 89 | decisión 4 | Borrador | `POST` con `supplierId` inexistente en `outsourcedProcesses[i]`, `painting` o `spareParts[i]` (un caso por componente) | Rechazo | `404 SUPPLIER_NOT_FOUND` |
| 90 | decisión 4 | Borrador | `POST` `EXISTING` con `partId` inexistente | Rechazo | `404 PART_NOT_FOUND` |
| 91 | decisión 4 | Borrador | `POST` con `documentIds` inexistente | Rechazo | `404 FILE_NOT_FOUND` |
| 92 | decisión 4 | Ítem registrado | `PATCH` con `materialId`, `processTypeId`, `supplierId` o `documentIds` inexistentes | Rechazo, el ítem no cambia | `404` `MATERIAL_NOT_FOUND` / `PROCESS_TYPE_NOT_FOUND` / `SUPPLIER_NOT_FOUND` / `FILE_NOT_FOUND` según el recurso |
| 93 | decisión 7 | Ítem sin pintura | `PATCH painting` como objeto con campos faltantes | El objeto se reemplaza completo: rechazo | `400 VALIDATION_ERROR`, `details` en `painting.<campo>`; sigue sin pintura |
| 94 | decisión 7 | Ítem con pintura | `PATCH painting` como objeto con campos faltantes | Rechazo, no se completa con la pintura previa | `400 VALIDATION_ERROR`, `details` en `painting.<campo>`; la pintura no cambia |
| 95 | decisión 6 | Ítem con material | `PATCH material` como arreglo o con más de un material | No se permite | `400 VALIDATION_ERROR`, `details` en `material` |
| 96 | decisión 8 | Ya existe una pieza sin plano con el mismo `name` en la fábrica | `POST` `NEW_WITHOUT_DRAWING` con ese `name` | No hay conflicto; se asigna el siguiente código interno | `201`, sin `PART_ALREADY_EXISTS` |

### Escenarios de la HU que no son de la API (contrato 4647-4681, 4813-4818)

HU esc. 17 (unidad, D-62), 20 (propuesta del costo hora), 23 (consulta de tercerizaciones, RN21; la API no la valida, decisión 2), 27 (altas durante la carga: usan `POST /materials`, `/suppliers`, `/process-types`), 30 y 31 (cancelar) y el aviso de cambio de cantidad (esc. 29) son del cliente. Para la API: `material.unit` acepta `KG` o `M` y es obligatorio. Sin escenario: foto de pieza sin plano (decisión 3) e ítem sin costos (decisión 9).

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 201 / 200 | — | — | — | cotización completa |
| 204 | — | — | — | sin cuerpo (DELETE) |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "<ruta o nombre del campo enviado>", "message": "<texto de la tabla>" }]` | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND / QUOTATION_ITEM_NOT_FOUND / FACTORY_NOT_FOUND | — | |
| 404 | Not Found | MATERIAL_NOT_FOUND / PROCESS_TYPE_NOT_FOUND / SUPPLIER_NOT_FOUND / PART_NOT_FOUND / FILE_NOT_FOUND (decisión 4) | — | |
| 409 | Conflict | QUOTATION_NOT_DRAFT | — | |
| 409 | Conflict | PART_ALREADY_EXISTS | `part.drawingNumber` | "Esa pieza ya existe en la fábrica: confirmá que el ítem corresponde a ella o registrá una variante nueva." |
| 409 | Conflict | PART_DRAWING_EXISTS | `part.mode` | "Ese plano ya existe con otra revisión: indicá si es una revisión nueva." |
| 409 | Conflict | FILE_BELONGS_TO_OTHER_PART | `documentIds` | |

## Forma del recurso de éxito

Ítem (dentro de `items` de la cotización), claves en orden alfabético: `costs` (`batchCost`, `totalCost`, `unitCost`), `deliveryDays`, `description`, `discount`, `documents`, `generalDiscountAmount`, `grossTotalPrice`, `grossUnitPrice`, `id`, `itemDiscountAmount`, `material`, `outsourcedProcesses`, `ownProcesses`, `painting`, `part`, `position`, `quantity`, `spareParts`, `totalPrice`, `type`, `unitPrice`. `part` (sin `issuedQuotationCount`): `drawingNumber`, `id`, `internalCode`, `name`, `revision`, `variant`. La cotización completa sigue `GET /quotations/{quotationId}` (contrato, D-75). Pieza de búsqueda: las de `part` más `issuedQuotationCount`.

## Permisos

- Permitidos: `EC` (RBAC 07:38; contrato 4297).
- Denegados (`403 FORBIDDEN`): `JT`, `ERP`, `ER`, `AT`, `AS` en todos los endpoints (el `ERP` solo lee los ítems por `GET /quotations/{id}`, sin costos, D-65).
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: no interviene.
- Otros: redondeo a 2 decimales, mitad hacia arriba, en cada resultado intermedio (D-71). Montos en la moneda de la cotización. Las cantidades de los componentes: mayores a 0, hasta 2 decimales.

## Dudas e inconsistencias

Resueltas por el desarrollador (`progreso.md:38`, 2026-12-07): solo `DRAFT` (esc. 50), la API no valida tercerizaciones, sin foto de pieza sin plano, `404` por recurso, `field` = campo enviado, un solo material, `painting` incompleto siempre `400`, `NEW_WITHOUT_DRAWING` sin `PART_ALREADY_EXISTS`, sin escenario de ítem sin costos. Las decisiones 4 a 8 contradicen o completan el contrato: hay que proponer el cambio (no se edita).

1. Cuerpo vacío en `PATCH` — `API_CONTRACT_SPRINT_3.md:4772, 4838` define el `message`, pero no el `field` de `details` (la decisión 5 usa el campo enviado y acá no se envió ninguno).
2. Código interno al llegar a `XXX-9999` — `hu-14.1…:222`, RN06 (`02:117`) y P-01 (contrato 6190): pendiente de definir. Fuera de alcance.
3. Precedencia entre errores — la decisión 4 agrega `404` por referencia inexistente; ni el contrato (`4741-4760`) ni la decisión dicen si va antes o después de `400` de validación, `409 QUOTATION_NOT_DRAFT` y `409` de pieza cuando coinciden varios.
