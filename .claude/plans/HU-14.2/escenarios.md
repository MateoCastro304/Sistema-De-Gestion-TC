# Escenarios — HU-14.2 Registrar componentes de conjunto

Escrito por: analista-spec · 2026-12-17
HU: `docs/dominio/historias-de-usuario/sprint4/hu-14.2-registrar-componentes-de-conjunto.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

Endpoints alcanzados (contrato 3.13): `POST /quotations/{quotationId}/items` (L5639), `PATCH /quotations/{quotationId}/items/{itemId}` (L5984), `DELETE /quotations/{quotationId}/items/{itemId}` (L6167) y la lectura dentro de `GET /quotations/{quotationId}`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-14.2-….md` L11-121 | escenarios 1 a 16. No tiene "Reglas del contrato" ni "Fuera de alcance" |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-14.2 L713-761; CU-14.1 L630-709 (A2 L680, A18 L696) | flujo principal, A1 a A7, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN10 (L148), RN11 (L153), RN12 (L161), RN24 (L269), RN32 (L372), RN46 (L324), RN47 (L171) | jerarquía, cantidad efectiva, costo recursivo, lote sin recalcular, piezas |
| Máquina de estados | `06-maquinas-de-estado.md` | el ítem no tiene estados propios; el único estado que importa es `DRAFT` de la cotización (contrato L5046, `409 QUOTATION_NOT_DRAFT`) |
| Permisos | `07-matriz-rbac.md` L41 (CU 14, 14.1-14.3: solo EC); `Matriz de permisos.md` L53 (DTC-230: solo EC) | EC permitido; el resto denegado |
| Contrato | §3.13: "Componentes de un conjunto" L5474-5565, "Cálculo" L5569-5635, POST L5639-5980, PATCH L5984-6163, DELETE L6167-6201; D-106, D-107, D-124 (L8119-8121, L8448-8449) | campos, restricciones, efectos, respuestas |
| Inconsistencias | `seguimiento/inconsistencias-documentales.md` | no hay nada registrado sobre HU-14.2 / DTC-230 |

## Escenarios

Notación: **P** = `POST …/items`, **Pa** = `PATCH …/items/{itemId}`, **D** = `DELETE …/items/{itemId}`.
Datos base "reductor": conjunto `ASSEMBLY` de cantidad 3, `deliveryDays` 20, sin material, proceso propio Ensamblaje 1 h × 2.000; componentes Eje (`SINGLE_PART`, 2 por conjunto, material 12 × 1.000, torneado 0,5 h × 2.000) y Carcasa (1 por conjunto, material 30 × 300, fresado 1 h × 2.000) (contrato L5750-5780).

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; CU-14.2 paso 5; RN46; contrato L5623 | Cotización `DRAFT` de la fábrica, EC autenticado | P de un conjunto de cantidad 3 con un componente de `quantityPerAssembly` 2 | El componente se registra como ítem hijo con `effectiveQuantity` 2 × 3 = 6 | `201` cotización completa; el componente trae `quantityPerAssembly` 2, `effectiveQuantity` 6, `position` 1 |
| 2 | HU esc. 2; CU-14.1 A2; contrato L5482-5485, L5731 | Alta de un conjunto | P con componente sin `quantity` ni `deliveryDays` | Se acepta: el plazo del componente es el del conjunto | `201`; el componente no expone `quantity` ni `deliveryDays` propios |
| 3 | HU esc. 2; contrato L5928 | Alta de un conjunto | P con `components[0].quantity` informado | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components[0].quantity", "message": "Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto" }]` |
| 4 | HU esc. 2; contrato L5928 | Alta de un conjunto | P con `components[0].deliveryDays` informado | Se rechaza igual que en 3 | `400 VALIDATION_ERROR`, `details` sobre `components[0].deliveryDays` (mismo mensaje; ver duda 6) |
| 5 | HU esc. 2; CU-14.2 obs. L761; RN47; contrato L5740 | El conjunto y el componente vinculan el mismo archivo confirmado de la solicitud | P con el mismo `documentIds` en el conjunto y en el componente | Ambos quedan vinculados al archivo | `201`; `documents` del conjunto y del componente incluyen el archivo |
| 6 | HU esc. 3; CU-14.2 A2; contrato L5927 | Alta de un conjunto | P con `components[0].quantityPerAssembly` ausente / vacío | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components[0].quantityPerAssembly", "message": "La cantidad por conjunto tiene que ser un número entero mayor a 0" }]` |
| 7 | HU esc. 3; contrato L5927 | ídem | P con `quantityPerAssembly` 0 | Se rechaza | `400 VALIDATION_ERROR`, mismo `details` que 6 |
| 8 | HU esc. 3; contrato L5927 | ídem | P con `quantityPerAssembly` negativa (−1) | Se rechaza | `400 VALIDATION_ERROR`, mismo `details` que 6 |
| 9 | HU esc. 3; contrato L5927 | ídem | P con `quantityPerAssembly` decimal (1,5) | Se rechaza | `400 VALIDATION_ERROR`, mismo `details` que 6 |
| 10 | Contrato L5739 | ídem | P con `quantityPerAssembly` 1.000.000 | Se acepta (límite superior inclusive) | `201` |
| 11 | Contrato L5739 | ídem | P con `quantityPerAssembly` 1.000.001 | Se rechaza (mensaje no definido: duda 3) | `400 VALIDATION_ERROR`, `details` sobre `components[0].quantityPerAssembly` |
| 12 | HU esc. 4; CU-14.2 paso 7; contrato L5496-5508 | Conjunto con componentes registrados | Se lee la cotización (`GET /quotations/{quotationId}`) | Cada componente muestra `quantityPerAssembly`, `effectiveQuantity` y `costs.totalCost`; el conjunto muestra `costs.componentsCost` = suma de los `totalCost` de sus componentes | `200`; claves de componente y de `costs` según "Forma del recurso" |
| 13 | HU esc. 5; RN24; RN46; contrato L5559, L5624 | Datos base "reductor" | P del reductor | Eje: `batchCost` 12.000, `unitCost` 1.000, `ownCost` 18.000, `totalCost` 18.000. Carcasa: 9.000 / 2.000 / 15.000 / 15.000. Conjunto: `batchCost` 0, `unitCost` 2.000, `ownCost` 6.000, `componentsCost` 33.000, `totalCost` 39.000, `grossUnitPrice`/`unitPrice` 13.000,00, `totalPrice` 39.000 | `201` con esos valores |
| 14 | HU esc. 6; CU-14.2 A1; RN46; contrato L5625 | Conjunto de cantidad 3 con el componente Caja (1 por conjunto) de tipo `ASSEMBLY` | P con Caja que trae el subcomponente Tapa (4 por conjunto) | Caja `effectiveQuantity` 3; Tapa 4 × 3 = 12 | `201` |
| 15 | HU esc. 6; RN11; contrato L5488 | Componentes anidados a 4 o más niveles | P | Se acepta sin límite de profundidad; el `totalCost` del conjunto incluye el de todos los niveles | `201` |
| 16 | HU esc. 7; RN32; contrato L5626, L6039-6041, L6103-6105 | Reductor del escenario 13 (cantidad 3) | Pa `{ "quantity": 5 }` | `effectiveQuantity` Eje 10 y Carcasa 5; costos de lote sin cambios (12.000 y 9.000); Eje `totalCost` 22.000; Carcasa 19.000; conjunto `ownCost` 10.000 y `totalCost` 51.000 | `200` cotización completa. La API no devuelve el aviso de "revisar costos de lote" (es del cliente, L5617) |
| 17 | HU esc. 8; CU-14.2 A3; contrato L6074-6091 | Reductor con Eje (`id` 62, 2 por conjunto, con subcomponentes) y Carcasa (`id` 63) | Pa `{ "components": [{ "id": 62, "quantityPerAssembly": 3 }, { "id": 63 }] }` | Eje a 3 por conjunto, `effectiveQuantity` 9; se recalculan las cantidades efectivas de todos sus subcomponentes; costos de lote sin cambios; material, procesos, archivos y subcomponentes del Eje quedan como estaban; Carcasa no cambia | `200` |
| 18 | Contrato L6028-6029 | Componente existente | Pa con el elemento `{ "id": 63 }` solo | El componente queda como está | `200` |
| 19 | HU esc. 9; CU-14.2 A4; RN47; contrato L6035-6037 | Componente con sus propios subcomponentes, cuyas piezas no figuran en otro ítem | Pa con `components` sin ese componente | Se eliminan el componente y todos sus subcomponentes; se eliminan las piezas que solo existían por ellos; se recalculan los totales | `200`; la cotización ya no los trae |
| 20 | HU esc. 9; RN47; contrato L6179-6181 | Componente eliminado cuya pieza figura en otro ítem (de esta u otra cotización) | Pa que lo quita | Los componentes se eliminan; la pieza se conserva | `200` |
| 21 | HU esc. 9 (no confirma); contrato L5048-5050, L6095-6097 | Edición sin confirmar | (el cliente no llama a la API) | Nada cambia. Sin escenario de API | — |
| 22 | HU esc. 10 y 16; CU-14.2 A6; contrato L5048-5050, L5873-5874 | Alta con un componente inválido (p. ej. `quantityPerAssembly` 0) | P | No se registra el conjunto, ni ningún componente, ni ninguna pieza nueva | `400 VALIDATION_ERROR`; la cotización queda sin el ítem |
| 23 | HU esc. 16; contrato L5873-5874, L5952 | Alta con un componente que referencia material inexistente | P | No se registra nada (ni ítem ni piezas) | `404 MATERIAL_NOT_FOUND` |
| 24 | HU esc. 11; CU-14.2 A7; contrato L5978-5980 | Alta de `ASSEMBLY` | P con `components: []` | Se rechaza | `422 ASSEMBLY_WITHOUT_COMPONENTS` ("Un conjunto o una reparación tiene que tener al menos un componente."); no se registra nada |
| 25 | HU esc. 11 y 12; contrato L5978 | Alta de `REPAIR` | P con `components: []` | Se rechaza | `422 ASSEMBLY_WITHOUT_COMPONENTS` |
| 26 | HU esc. 11; contrato L5978 | Alta de un conjunto cuyo componente es `ASSEMBLY` sin componentes propios | P | Se rechaza | `422 ASSEMBLY_WITHOUT_COMPONENTS` |
| 27 | HU esc. 11; contrato L6152-6154 | Conjunto existente | Pa con `components: []` | Se rechaza | `422 ASSEMBLY_WITHOUT_COMPONENTS` |
| 28 | HU esc. 11; contrato L6152-6154 | Conjunto con un componente que es conjunto | Pa que deja ese componente sin `components` (lista vacía) | Se rechaza | `422 ASSEMBLY_WITHOUT_COMPONENTS` |
| 29 | HU esc. 11; contrato L5728 | Alta de `ASSEMBLY` | P sin el campo `components` | Se rechaza (código no definido: duda 2) | `400` o `422 ASSEMBLY_WITHOUT_COMPONENTS` |
| 30 | HU esc. 12; RN12; RN10; contrato L5723 | Alta de `REPAIR` | P con componentes y sin `material` | Se acepta: el material de la reparación es opcional; los componentes se tratan igual que los de un conjunto | `201`; `material` `null` |
| 31 | HU esc. 13; CU-14.1 A1; RN12; contrato L5723-5727 | Alta de un conjunto | P con material, procesos propios, tercerizados, pintura y repuestos propios además de los componentes | Se registran las partidas del conjunto como tal, numeradas desde 1 (D-95) | `201`; las partidas están en el conjunto, no en los componentes |
| 32 | RN12; RN24; contrato L5975-5977 | Conjunto sin partidas propias pero con componentes de costo mayor a 0 | P | El `totalCost` del conjunto no es 0,00: los componentes cuentan como costo | `201` |
| 33 | RN12; contrato L5975-5977 | Un componente cuyo `totalCost` da 0,00 | P | Se rechaza | `422 ITEM_WITHOUT_COST`; no se registra nada |
| 34 | HU esc. 14; CU-14.2 obs. L758; contrato L5486-5487, L6262-6266 | Conjunto con componentes | Se lee la cotización | El componente no tiene precio ni descuento ni adjudicación propios; solo el ítem de primer nivel tiene `unitPrice`, `totalPrice`, `discount`; los precios se calculan solo sobre el `totalCost` del primer nivel | `200`; el componente no trae campos de precio |
| 35 | HU esc. 14; contrato L6262-6266 | Un `itemId` que es de un componente | `PUT …/commercial-conditions` con `itemDiscounts` sobre ese id | El descuento no se admite (status y `field` no definidos: duda 4) | por definir |
| 36 | HU esc. 15; RN47; contrato L5883-5885 | Pieza Eje (plano P-210) ya registrada como componente de un conjunto | P de otro conjunto con un componente `part.mode: EXISTING` y ese `partId` | Se permite; cada ítem conserva su cantidad y costos | `201`; los dos ítems tienen la misma `part.id` y costos propios; `otherItemCount` 1 |
| 37 | RN47; contrato L5744-5745 | Alta con dos componentes (o un componente y el ítem) que declaran la misma pieza nueva | P | Se registra **una** pieza y los dos la usan | `201` |
| 38 | Contrato L5870-5872 | Componente con `part.mode: NEW` | P | La pieza del componente se registra en la fábrica de la solicitud, en la misma operación | `201` |
| 39 | Contrato L5925 | Componente con `type` fuera del enumerado | P | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[0].type`, "Elegí el tipo de ítem" |
| 40 | Contrato L5926 | Pieza individual (`SINGLE_PART`) | P con `components` con elementos | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components", "message": "Una pieza individual no tiene componentes" }]` |
| 41 | Contrato L5728 | Pieza individual | P con `components: []` o sin el campo | Se acepta | `201` |
| 42 | Contrato L5741, L5938 | Componente `SINGLE_PART` sin `material` | P | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[0].material`, "El material es obligatorio: elegilo de la lista o registrá uno nuevo" |
| 43 | Contrato L5929, L5941 | Dato inválido en un subcomponente (`unitPrice` 0) | P | Se rechaza con la ruta completa | `400 VALIDATION_ERROR`, `details` sobre `components[1].components[0].material.unitPrice`, "Tiene que ser un número mayor a 0 (hasta dos decimales)" |
| 44 | Contrato L5940 | Falta un dato de partida de un componente (p. ej. `material.unit`) | P | Se rechaza con la ruta del componente | `400 VALIDATION_ERROR`, `details` sobre `components[n].material.unit`, "Elegí la unidad de medida" |
| 45 | Contrato L5957-5959, L5971 | Componente `NEW` con un plano que ya existe con el mismo plano, revisión y variante | P | Se rechaza | `409 PART_ALREADY_EXISTS`, `details` sobre `components[0].part.drawingNumber` |
| 46 | Contrato L5961-5963, L5971 | Componente `NEW` con un plano existente en otra revisión | P | Se rechaza | `409 PART_DRAWING_EXISTS`, `details` sobre `components[0].part.mode` |
| 47 | Contrato L5965-5967 | Archivo del componente ya vinculado a otra pieza | P o Pa | Se rechaza | `409 FILE_BELONGS_TO_OTHER_PART`, `details` sobre `documentIds` |
| 48 | Contrato L5937 | Componente `EXISTING` con pieza de otra fábrica | P | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `part.partId` (con ruta del componente), "La pieza no es de la fábrica de la solicitud." |
| 49 | Contrato L5952 | Componente `EXISTING` con pieza inexistente | P | Se rechaza | `404 PART_NOT_FOUND` |
| 50 | Contrato L5952 | Componente con `supplierId` / `processTypeId` / `documentIds` inexistente | P | Se rechaza | `404 SUPPLIER_NOT_FOUND`, `404 PROCESS_TYPE_NOT_FOUND`, `404 FILE_NOT_FOUND` respectivamente |
| 51 | Contrato L5942 | Proveedor de un componente de otro tipo o dado de baja | P | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[n].spareParts[0].supplierId`, "El proveedor no es de tipo Repuesto." (según la partida) |
| 52 | Contrato L5956 | Cotización que no está en `DRAFT` | P, Pa o D | Se rechaza | `409 QUOTATION_NOT_DRAFT` |
| 53 | Contrato L5952, L6145 | `quotationId` inexistente | P, Pa o D | Se rechaza | `404 QUOTATION_NOT_FOUND` |
| 54 | Contrato L5992-5994, L6145 | `{itemId}` que es un componente | Pa | Se rechaza | `404 QUOTATION_ITEM_NOT_FOUND` |
| 55 | Contrato L6145 | `{itemId}` inexistente o de otra cotización | Pa | Se rechaza | `404 QUOTATION_ITEM_NOT_FOUND` |
| 56 | Contrato L6118-6122 | Conjunto sin un componente con ese id | Pa con `components: [{ "id": 999 }]` | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components[0].id", "message": "El conjunto no tiene un componente con ese identificador." }]` |
| 57 | Contrato L6118-6122 | Un id de componente de otro nivel (de un subcomponente en la lista del primer nivel) | Pa | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[n].id`, mismo mensaje |
| 58 | Contrato L6029-6032 | Componente existente | Pa con `type` o `part` en un elemento con `id` | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[0].type` (o `components[0].part`) |
| 59 | Contrato L6118-6122 | Pieza individual | Pa con `components` | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components", "message": "Una pieza individual no tiene componentes" }]` |
| 60 | Contrato L6033-6034 | Conjunto con componentes | Pa con un elemento sin `id` | Es un componente nuevo con la forma del alta (`type`, `part` con `mode`, `quantityPerAssembly`…); `effectiveQuantity` = `quantityPerAssembly` × la del contenedor | `200` |
| 61 | Contrato L6021-6027 | Componente existente | Pa con `components` cuyo elemento con `id` trae `ownProcesses` | Las partidas que llegan son la lista completa de su tipo (por número); lo que no llega no cambia | `200` |
| 62 | Contrato L6102 | Pa con un elemento válido y otro inválido | Pa | No se aplica nada | `400` o `404` o `422` según el caso; sin cambios |
| 63 | Contrato L6044, L6118 | Cuerpo vacío | Pa | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `body` |
| 64 | Contrato L6176-6181 | Conjunto con componentes y subcomponentes | D del conjunto | Se elimina con todos los componentes de todos los niveles; las piezas que solo existían por ellos se eliminan; se renumeran los ítems y se recalculan los totales | `204` sin cuerpo |
| 65 | Contrato L6177-6178 | `{itemId}` de un componente | D | No se elimina por esta vía (404 no definido: duda 5) | por definir |
| 66 | Contrato L6194-6197 | D con cotización o ítem inexistente / no `DRAFT` | D | Se rechaza | `404 QUOTATION_NOT_FOUND`, `404 QUOTATION_ITEM_NOT_FOUND`, `409 QUOTATION_NOT_DRAFT` |
| 67 | Contrato L6194 | `quotationId` o `itemId` no numérico | D (o P/Pa) | Se rechaza | `400 INVALID_PATH_PARAMETER` |
| 68 | Contrato L5950, L6143; RBAC L41; Matriz L53 | Usuario con rol ERP, AT, JT, ER o AS (sin EC) | P, Pa o D | Se rechaza | `403 FORBIDDEN` |
| 69 | Contrato L5950, L6143 | Sin token o con token inválido | P, Pa o D | Se rechaza | `401 UNAUTHENTICATED` |
| 70 | Contrato L5875-5877, L5886 | Cotización con descuento general ya registrado | P de un conjunto con componentes | El descuento general alcanza al ítem de primer nivel (no a los componentes, que no tienen precio) | `201`; `totals` recalculados |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 201 | — | — | — (cuerpo: cotización completa) | — |
| 200 | — | — | — (cuerpo: cotización completa, Pa) | — |
| 204 | — | — | sin cuerpo (D) | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[0].quantityPerAssembly", "message": "La cantidad por conjunto tiene que ser un número entero mayor a 0" }]` | "Los datos enviados no son válidos." |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[0].quantity", "message": "Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto" }]` (también `components[0].deliveryDays`) | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components", "message": "Una pieza individual no tiene componentes" }]` | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[0].id", "message": "El conjunto no tiene un componente con ese identificador." }]` | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[0].type", "message": … }]` en Pa con `type`/`part` de un componente existente (mensaje exacto no definido para componentes; para el ítem: "El tipo de ítem y la pieza no se modifican") | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[1].components[0].material.unitPrice", "message": "Tiene que ser un número mayor a 0 (hasta dos decimales)" }]` | idem |
| 400 | Bad Request | INVALID_PATH_PARAMETER | no especificado | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND · QUOTATION_ITEM_NOT_FOUND · MATERIAL_NOT_FOUND · PROCESS_TYPE_NOT_FOUND · SUPPLIER_NOT_FOUND · PART_NOT_FOUND · FILE_NOT_FOUND | no especificado | |
| 409 | Conflict | QUOTATION_NOT_DRAFT | no especificado | |
| 409 | Conflict | PART_ALREADY_EXISTS | sobre `part.drawingNumber` (en un componente: `components[0].part.drawingNumber`) | "Esa pieza ya existe en la fábrica: confirmá que el ítem corresponde a ella o registrá una variante nueva." |
| 409 | Conflict | PART_DRAWING_EXISTS | sobre `part.mode` | "Ese plano ya existe con otra revisión: indicá si es una revisión nueva." |
| 409 | Conflict | FILE_BELONGS_TO_OTHER_PART | sobre `documentIds` | |
| 422 | Unprocessable Content | ASSEMBLY_WITHOUT_COMPONENTS | no especificado | "Un conjunto o una reparación tiene que tener al menos un componente." |
| 422 | Unprocessable Content | ITEM_WITHOUT_COST | no especificado | |

## Forma del recurso de éxito

Componente (`EC`), claves ordenadas alfabéticamente: `[components, costs, description, documents, effectiveQuantity, id, material, outsourcedProcesses, ownProcesses, painting, part, position, quantityPerAssembly, spareParts, type]`. `costs` del componente y del ítem: `[batchCost, componentsCost, ownCost, totalCost, unitCost]`. El ítem de primer nivel suma `quantity`, `deliveryDays`, descuentos y precios (L5391-5415); el componente **no** tiene `quantity`, `deliveryDays`, precios ni descuento.
`201` y `200`: la cotización completa (D-75).

## Permisos

- Permitidos: `EC` (P, Pa, D).
- Denegados (`403 FORBIDDEN`): `ERP`, `AT`, `JT`, `ER`, `AS` (sin el rol `EC`).
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: el resultado no depende de la fecha.
- Importes: cada resultado intermedio se redondea a 2 decimales, mitad hacia arriba (D-71). Fórmulas en contrato L5579-5604.
- Reductor (esc. 13): conjunto 3 × 2.000 + 18.000 + 15.000 = 39.000; `unitPrice` 13.000,00.
- Cambio de cantidad a 5 (esc. 16): 10.000 + 22.000 + 19.000 = 51.000.
- Mensajes de la cancelación (esc. 10 y 16 de la HU) y la confirmación de borrado (esc. 9) son del cliente: sin escenario de API más allá de la atomicidad (esc. 22 y 23).

## Dudas e inconsistencias

1. No hay precedencia entre validaciones del alta — el contrato `API_CONTRACT_SPRINT_4.md:6156-6163` (PATCH) dice "el del alta, con estos cambios" y numera pasos 3, 4 y 6, pero el POST (`:5639-5980`) no tiene bloque "Orden de las validaciones". No queda definido qué gana entre `400` de un componente, `404` de un recurso, `409` de pieza, `422 ASSEMBLY_WITHOUT_COMPONENTS` y `422 ITEM_WITHOUT_COST` cuando coinciden.
2. `components` ausente en `ASSEMBLY`/`REPAIR` — contrato `:5728` lo marca requerido (sugiere `400 VALIDATION_ERROR`); contrato `:5978-5980` y HU `:84-88` dicen `422 ASSEMBLY_WITHOUT_COMPONENTS` para "sin componentes", y la tabla de 400 (`:5923-5948`) no tiene fila para el campo ausente.
3. `quantityPerAssembly` mayor a 1.000.000 — contrato `:5739` fija el tope; la tabla de 400 (`:5927`) solo trae el mensaje "…entero mayor a 0" y no define mensaje para superar el máximo. El mismo mensaje no describe el exceso.
4. Descuento sobre un componente — HU `:103-108` y CU-14.2 `:758` dicen que el componente no admite descuento; contrato `:6262-6266` (`PUT …/commercial-conditions`) responde "El ítem no es de esta cotización." solo para un `itemId` que no está en `items`, y no define el status ni el `field` cuando el id es de un componente (el escenario es de la HU-14.3 también).
5. `DELETE` con `{itemId}` de un componente — contrato `:6177-6178` dice que "un componente se elimina con el `PATCH` de su conjunto"; `:6194-6195` solo lista `404 QUOTATION_ITEM_NOT_FOUND` y no dice si cubre el id de un componente (el `PATCH` sí lo dice en `:5993-5994`).
6. Mensajes de `deliveryDays` y de `type`/`part` en un componente — contrato `:5928` da el ejemplo solo para `components[0].quantity`; contrato `:6029-6032` pide `400` con `details` sobre `components[0].type` pero no define el `message` (el del ítem, `:6043-6044`, es "El tipo de ítem y la pieza no se modifican").
7. Aviso de revisar costos de lote — HU `:54-67` ("el sistema advierte") y CU-14.2 A3 (`04-actores-y-casos-de-uso.md:747`) lo atribuyen al sistema; contrato `:5616-5617` y `:6106-6108` dicen que "es del cliente": la API no lo devuelve. Se toma el contrato; avisar si el backend debería devolver algún indicador.
8. `details` de `409 QUOTATION_NOT_DRAFT`, `422 ASSEMBLY_WITHOUT_COMPONENTS` y `422 ITEM_WITHOUT_COST` — contrato `:5956`, `:5975-5980` no indican si llevan `details`; el escenario 11 del CU (`:751`) habla de volver al paso 1.
