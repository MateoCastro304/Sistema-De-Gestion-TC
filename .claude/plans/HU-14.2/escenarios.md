# Escenarios — HU-14.2 Registrar componentes de conjunto

Escrito por: analista-spec · 2026-12-17 · actualizado 2026-12-24 (DOC-53, DOC-54, decisiones del backend y líneas del contrato)
HU: `docs/dominio/historias-de-usuario/sprint4/hu-14.2-registrar-componentes-de-conjunto.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

Endpoints alcanzados (contrato 3.13): `POST /quotations/{quotationId}/items` (L5643), `PATCH /quotations/{quotationId}/items/{itemId}` (L5988), `DELETE /quotations/{quotationId}/items/{itemId}` (L6171) y la lectura dentro de `GET /quotations/{quotationId}`. El escenario 35 toca además `PUT …/commercial-conditions` (L6232).

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-14.2-….md` L11-121 | escenarios 1 a 16. No tiene "Reglas del contrato" ni "Fuera de alcance" |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-14.2 L713-761; CU-14.1 L632-709 (A2 L680, A18 L696) | flujo principal, A1 a A7, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN10 (L148), RN11 (L153), RN12 (L161), RN24 (L269), RN32 (L372), RN46 (L324), RN47 (L171) | jerarquía, cantidad efectiva, costo recursivo, lote sin recalcular, piezas |
| Máquina de estados | `06-maquinas-de-estado.md` | el ítem no tiene estados propios; el único estado que importa es `DRAFT` de la cotización (contrato L5050, `409 QUOTATION_NOT_DRAFT`) |
| Permisos | `07-matriz-rbac.md` L41 (CU 14, 14.1-14.3: solo EC); `Matriz de permisos.md` L53 (DTC-230: solo EC) | EC permitido; el resto denegado |
| Contrato | §3.13: "Componentes de un conjunto" L5478-5569, "Cálculo" L5573-5639, POST L5643-5984, PATCH L5988-6167, DELETE L6171-6205; §3.14 L6266-6270 y L6348-6359; §3.15 "Archivo y pieza" L6407-6418 y recurso archivo L6482; §5.2 L7910; §5.3 L7954-8054; comparación de textos L7677-7698; D-106 (L8458), D-107 (L8459), D-124 (L8476) | campos, restricciones, efectos, respuestas |
| Inconsistencias | `docs/seguimiento/inconsistencias-documentales.md` DOC-53 (L384-395) y DOC-54 (L397-403) | DOC-53 (a-h): sus propuestas, también para el backend. DOC-54: archivos compartidos dentro de un árbol |
| Decisiones del desarrollador | `.claude/plans/HU-14.2/progreso.md`, entradas 2026-12-17, 2026-12-18 y 2026-12-24 | citadas como **Dec. 0 a Dec. 6** (2026-12-24). Donde difieren del contrato, rigen ellas |

## Escenarios

Notación: **P** = `POST …/items`, **Pa** = `PATCH …/items/{itemId}`, **D** = `DELETE …/items/{itemId}`.
Datos base "reductor": conjunto `ASSEMBLY` de cantidad 3, `deliveryDays` 20, sin material, proceso propio Ensamblaje 1 h × 2.000; componentes Eje (`SINGLE_PART`, 2 por conjunto, material 12 × 1.000, torneado 0,5 h × 2.000) y Carcasa (1 por conjunto, material 30 × 300, fresado 1 h × 2.000) (contrato L5753-5784).
**Árbol** (DOC-54): el ítem raíz y todos sus componentes, en cualquier nivel.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; CU-14.2 paso 5; RN46; contrato L5627 | Cotización `DRAFT` de la fábrica, EC autenticado | P de un conjunto de cantidad 3 con un componente de `quantityPerAssembly` 2 | El componente se registra como ítem hijo con `effectiveQuantity` 2 × 3 = 6 | `201` cotización completa; el componente trae `quantityPerAssembly` 2, `effectiveQuantity` 6, `position` 1 |
| 2 | HU esc. 2; CU-14.1 A2; contrato L5486-5489, L5734-5736 | Alta de un conjunto | P con componente sin `quantity` ni `deliveryDays` | Se acepta: el plazo del componente es el del conjunto | `201`; el componente no expone `quantity` ni `deliveryDays` propios |
| 3 | HU esc. 2; contrato L5932 | Alta de un conjunto | P con `components[0].quantity` informado | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components[0].quantity", "message": "Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto" }]` |
| 4 | HU esc. 2; contrato L5932; DOC-53f | Alta de un conjunto | P con `components[0].deliveryDays` informado | Se rechaza igual que en 3 | `400 VALIDATION_ERROR`, `details` `[{ "field": "components[0].deliveryDays", "message": "Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto" }]` |
| 5 | HU esc. 2; CU-14.2 obs. L761; RN47; contrato L5744; DOC-54; Dec. 5 | El conjunto y el componente (piezas distintas) vinculan el mismo archivo confirmado de la solicitud, sin pieza previa | P con el mismo `documentIds` en el conjunto y en el componente | Ambos quedan vinculados al archivo; no hay `409`; el archivo queda con la pieza del ítem principal | `201`; `documents` del conjunto y del componente incluyen el archivo, con `partId` = pieza del conjunto |
| 6 | HU esc. 3; CU-14.2 A2; contrato L5931 | Alta de un conjunto | P con `components[0].quantityPerAssembly` ausente / vacío | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components[0].quantityPerAssembly", "message": "La cantidad por conjunto tiene que ser un número entero mayor a 0" }]` |
| 7 | HU esc. 3; contrato L5931 | ídem | P con `quantityPerAssembly` 0 | Se rechaza | `400 VALIDATION_ERROR`, mismo `details` que 6 |
| 8 | HU esc. 3; contrato L5931 | ídem | P con `quantityPerAssembly` negativa (−1) | Se rechaza | `400 VALIDATION_ERROR`, mismo `details` que 6 |
| 9 | HU esc. 3; contrato L5931 | ídem | P con `quantityPerAssembly` decimal (1,5) | Se rechaza | `400 VALIDATION_ERROR`, mismo `details` que 6 |
| 10 | Contrato L5743 | ídem | P con `quantityPerAssembly` 1.000.000 | Se acepta (límite superior inclusive) | `201` |
| 11 | Contrato L5743; DOC-53c | ídem | P con `quantityPerAssembly` 1.000.001 | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components[0].quantityPerAssembly", "message": "La cantidad por conjunto puede ser de hasta 1.000.000" }]` |
| 12 | HU esc. 4; CU-14.2 paso 7; contrato L5500-5512 | Conjunto con componentes registrados | Se lee la cotización (`GET /quotations/{quotationId}`) como EC | Cada componente muestra `quantityPerAssembly`, `effectiveQuantity` y `costs.totalCost`; el conjunto muestra `costs.componentsCost` = suma de los `totalCost` de sus componentes | `200`; claves de componente y de `costs` según "Forma del recurso" |
| 13 | HU esc. 5; RN24; RN46; contrato L5563, L5628 | Datos base "reductor" | P del reductor | Eje: `batchCost` 12.000, `unitCost` 1.000, `ownCost` 18.000, `totalCost` 18.000. Carcasa: 9.000 / 2.000 / 15.000 / 15.000. Conjunto: `batchCost` 0, `unitCost` 2.000, `ownCost` 6.000, `componentsCost` 33.000, `totalCost` 39.000, `grossUnitPrice`/`unitPrice` 13.000,00, `totalPrice` 39.000 | `201` con esos valores |
| 14 | HU esc. 6; CU-14.2 A1; RN46; contrato L5629 | Conjunto de cantidad 3 con el componente Caja (1 por conjunto) de tipo `ASSEMBLY` | P con Caja que trae el subcomponente Tapa (4 por conjunto) | Caja `effectiveQuantity` 3; Tapa 4 × 3 = 12 | `201` |
| 15 | HU esc. 6; RN11; contrato L5492-5493, L5746 | Componentes anidados a 4 o más niveles | P | Se acepta sin límite de profundidad; el `totalCost` del conjunto incluye el de todos los niveles | `201` |
| 16 | HU esc. 7; RN32; contrato L5620-5621, L5630, L6043-6045, L6107-6112; DOC-53g | Reductor del escenario 13 (cantidad 3) | Pa `{ "quantity": 5 }` | `effectiveQuantity` Eje 10 y Carcasa 5; costos de lote sin cambios (12.000 y 9.000); Eje `totalCost` 22.000; Carcasa 19.000; conjunto `ownCost` 10.000 y `totalCost` 51.000. La API no devuelve ningún aviso ni indicador: lo muestra la pantalla | `200` cotización completa |
| 17 | HU esc. 8; CU-14.2 A3; contrato L6078-6095; DOC-53g | Reductor con Eje (`id` 62, 2 por conjunto, con subcomponentes) y Carcasa (`id` 63) | Pa `{ "components": [{ "id": 62, "quantityPerAssembly": 3 }, { "id": 63 }] }` | Eje a 3 por conjunto, `effectiveQuantity` 9; se recalculan las cantidades efectivas de todos sus subcomponentes; costos de lote sin cambios; material, procesos, archivos y subcomponentes del Eje quedan como estaban; Carcasa no cambia. Sin aviso en la respuesta | `200` |
| 18 | Contrato L6032-6033 | Componente existente | Pa con el elemento `{ "id": 63 }` solo | El componente queda como está | `200` |
| 19 | HU esc. 9; CU-14.2 A4; RN47; contrato L6039-6041 | Componente con sus propios subcomponentes, cuyas piezas no figuran en otro ítem | Pa con `components` sin ese componente | Se eliminan el componente y todos sus subcomponentes; se eliminan las piezas que solo existían por ellos; se recalculan los totales | `200`; la cotización ya no los trae |
| 20 | HU esc. 9; RN47; contrato L6183-6185 | Componente eliminado cuya pieza figura en otro ítem (de esta u otra cotización) | Pa que lo quita | Los componentes se eliminan; la pieza se conserva | `200` |
| 21 | HU esc. 9 (no confirma); contrato L5051-5054, L6099-6101 | Edición sin confirmar | (el cliente no llama a la API) | Nada cambia. Sin escenario de API | — |
| 22 | HU esc. 10 y 16; CU-14.2 A6; contrato L5051-5054, L5877-5878 | Alta con un componente inválido (p. ej. `quantityPerAssembly` 0) | P | No se registra el conjunto, ni ningún componente, ni ninguna pieza nueva | `400 VALIDATION_ERROR`; la cotización queda sin el ítem |
| 23 | HU esc. 16; contrato L5877-5878, L5956; Dec. 1 | Alta con un componente que referencia material inexistente | P | No se registra nada (ni ítem ni piezas) | `404 MATERIAL_NOT_FOUND`, sin `details` |
| 24 | HU esc. 11; CU-14.2 A7; contrato L5982-5984; DOC-53b, h | Alta de `ASSEMBLY` | P con `components: []` | Se rechaza | `422 ASSEMBLY_WITHOUT_COMPONENTS` ("Un conjunto o una reparación tiene que tener al menos un componente."), sin `details`; no se registra nada |
| 25 | HU esc. 11 y 12; contrato L5982; DOC-53h | Alta de `REPAIR` | P con `components: []` | Se rechaza | `422 ASSEMBLY_WITHOUT_COMPONENTS`, sin `details` |
| 26 | HU esc. 11; contrato L5982 | Alta de un conjunto cuyo componente es `ASSEMBLY` sin componentes propios | P | Se rechaza | `422 ASSEMBLY_WITHOUT_COMPONENTS`, sin `details` |
| 27 | HU esc. 11; contrato L6156-6158 | Conjunto existente | Pa con `components: []` | Se rechaza | `422 ASSEMBLY_WITHOUT_COMPONENTS`, sin `details` |
| 28 | HU esc. 11; contrato L6156-6158 | Conjunto con un componente que es conjunto | Pa que deja ese componente sin `components` (lista vacía) | Se rechaza | `422 ASSEMBLY_WITHOUT_COMPONENTS`, sin `details` |
| 29 | HU esc. 11; contrato L5732, L5982; DOC-53b | Alta de `ASSEMBLY` o `REPAIR` | P sin el campo `components` | Se rechaza igual que con la lista vacía | `422 ASSEMBLY_WITHOUT_COMPONENTS`, sin `details` |
| 30 | HU esc. 12; RN12; RN10; contrato L5727 | Alta de `REPAIR` | P con componentes y sin `material` | Se acepta: el material de la reparación es opcional; los componentes se tratan igual que los de un conjunto | `201`; `material` `null` |
| 31 | HU esc. 13; CU-14.1 A1; RN12; contrato L5727-5731 | Alta de un conjunto | P con material, procesos propios, tercerizados, pintura y repuestos propios además de los componentes | Se registran las partidas del conjunto como tal, numeradas desde 1 (D-95) | `201`; las partidas están en el conjunto, no en los componentes |
| 32 | RN12; RN24; contrato L5979-5981 | Conjunto sin partidas propias pero con componentes de costo mayor a 0 | P | El `totalCost` del conjunto no es 0,00: los componentes cuentan como costo | `201` |
| 33 | RN12; contrato L5979-5981; DOC-53h | Un componente cuyo `totalCost` da 0,00 | P | Se rechaza | `422 ITEM_WITHOUT_COST`, sin `details`; no se registra nada |
| 34 | HU esc. 14; CU-14.2 obs. L758; contrato L5490-5491, L6266-6270 | Conjunto con componentes | Se lee la cotización | El componente no tiene precio ni descuento ni adjudicación propios; solo el ítem de primer nivel tiene `unitPrice`, `totalPrice`, `discount`; los precios se calculan solo sobre el `totalCost` del primer nivel | `200`; el componente no trae campos de precio |
| 35 | HU esc. 14; contrato L6266-6270, L6348-6359; DOC-53d | Cotización `DRAFT` cuyo `itemId` indicado es el de un componente | `PUT …/commercial-conditions` con `itemDiscounts` sobre ese id | El descuento no se admite; las condiciones no cambian | `400 VALIDATION_ERROR`, `details` `[{ "field": "itemDiscounts[0].itemId", "message": "El ítem no es de esta cotización." }]` |
| 36 | HU esc. 15; RN47; contrato L5887-5889 | Pieza Eje (plano P-210) ya registrada como componente de un conjunto | P de otro conjunto con un componente `part.mode: EXISTING` y ese `partId` | Se permite; cada ítem conserva su cantidad y costos | `201`; los dos ítems tienen la misma `part.id` y costos propios; `otherItemCount` 1 |
| 37 | RN47; contrato L5748-5749; Dec. 6 | Alta con dos componentes (o un componente y el ítem) que declaran la misma pieza nueva con plano (mismo plano, revisión y variante) | P | Se registra **una** pieza y los dos la usan; no hay `409` | `201`; misma `part.id` |
| 38 | Contrato L5874-5876 | Componente con `part.mode: NEW` | P | La pieza del componente se registra en la fábrica de la solicitud, en la misma operación | `201` |
| 39 | Contrato L5929, L5933 | Componente con `type` fuera del enumerado | P | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[0].type`, "Elegí el tipo de ítem" |
| 40 | Contrato L5930 | Pieza individual (`SINGLE_PART`) | P con `components` con elementos | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components", "message": "Una pieza individual no tiene componentes" }]` |
| 41 | Contrato L5732 | Pieza individual | P con `components: []` o sin el campo | Se acepta | `201` |
| 42 | Contrato L5745, L5942 | Componente `SINGLE_PART` sin `material` | P | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[0].material`, "El material es obligatorio: elegilo de la lista o registrá uno nuevo" |
| 43 | Contrato L5933, L5945 | Dato inválido en un subcomponente (`unitPrice` 0) | P | Se rechaza con la ruta completa | `400 VALIDATION_ERROR`, `details` sobre `components[1].components[0].material.unitPrice`, "Tiene que ser un número mayor a 0 (hasta dos decimales)" |
| 44 | Contrato L5944 | Falta un dato de partida de un componente (p. ej. `material.unit`) | P | Se rechaza con la ruta del componente | `400 VALIDATION_ERROR`, `details` sobre `components[n].material.unit`, "Elegí la unidad de medida" |
| 45 | Contrato L5961-5964, L5975 | Componente `NEW` con un plano que ya existe con el mismo plano, revisión y variante | P | Se rechaza | `409 PART_ALREADY_EXISTS`, `details` sobre `components[0].part.drawingNumber` |
| 46 | Contrato L5965-5967, L5975 | Componente `NEW` con un plano existente en otra revisión | P | Se rechaza | `409 PART_DRAWING_EXISTS`, `details` sobre `components[0].part.mode` |
| 47 | Contrato L5969-5971, L6414; DOC-54; Dec. 4 | Archivo ya vinculado a una pieza **ajena al árbol** | P o Pa que lo vincula a un componente o al conjunto | Se rechaza; no se aplica nada | `409 FILE_BELONGS_TO_OTHER_PART`, `details` sobre `documentIds` si es del ítem; en un componente, sobre su ruta (`components[0].documentIds`) |
| 48 | Contrato L5941 | Componente `EXISTING` con pieza de otra fábrica | P | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `part.partId` (con ruta del componente), "La pieza no es de la fábrica de la solicitud." |
| 49 | Contrato L5956; Dec. 1 | Componente `EXISTING` con pieza inexistente | P | Se rechaza | `404 PART_NOT_FOUND`, sin `details` |
| 50 | Contrato L5956; Dec. 1 | Componente con `supplierId` / `processTypeId` / `documentIds` inexistente | P | Se rechaza | `404 SUPPLIER_NOT_FOUND`, `404 PROCESS_TYPE_NOT_FOUND`, `404 FILE_NOT_FOUND` respectivamente, sin `details` |
| 51 | Contrato L5946, L7999 | Proveedor de un componente de otro tipo o dado de baja | P | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[n].spareParts[0].supplierId`, "El proveedor no es de tipo Repuesto." (según la partida) |
| 52 | Contrato L5960, L6152, L6201; DOC-53h | Cotización que no está en `DRAFT` | P, Pa o D | Se rechaza | `409 QUOTATION_NOT_DRAFT`, sin `details` |
| 53 | Contrato L5956, L6149 | `quotationId` inexistente | P, Pa o D | Se rechaza | `404 QUOTATION_NOT_FOUND` |
| 54 | Contrato L5996-5998, L6149 | `{itemId}` que es un componente | Pa | Se rechaza | `404 QUOTATION_ITEM_NOT_FOUND` |
| 55 | Contrato L6149-6150 | `{itemId}` inexistente o de otra cotización | Pa | Se rechaza | `404 QUOTATION_ITEM_NOT_FOUND` |
| 56 | Contrato L6122-6126 | Conjunto sin un componente con ese id | Pa con `components: [{ "id": 999 }]` | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components[0].id", "message": "El conjunto no tiene un componente con ese identificador." }]` |
| 57 | Contrato L6122-6126 | Un id de componente de otro nivel (de un subcomponente en la lista del primer nivel) | Pa | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[n].id`, mismo mensaje |
| 58 | Contrato L6033-6036, L6047-6048; DOC-53f | Componente existente | Pa con `type` o `part` en un elemento con `id` | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[0].type` (o `components[0].part`), "El tipo de ítem y la pieza no se modifican" |
| 59 | Contrato L6122-6126 | Pieza individual | Pa con `components` | Se rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "components", "message": "Una pieza individual no tiene componentes" }]` |
| 60 | Contrato L6037-6038 | Conjunto con componentes | Pa con un elemento sin `id` | Es un componente nuevo con la forma del alta (`type`, `part` con `mode`, `quantityPerAssembly`…); `effectiveQuantity` = `quantityPerAssembly` × la del contenedor | `200` |
| 61 | Contrato L6025-6035 | Componente existente | Pa con `components` cuyo elemento con `id` trae `ownProcesses` | Las partidas que llegan son la lista completa de su tipo (por número); lo que no llega no cambia | `200` |
| 62 | Contrato L6106 | Pa con un elemento válido y otro inválido | Pa | No se aplica nada | `400`, `404`, `409` o `422` según el caso; sin cambios |
| 63 | Contrato L6048, L6122 | Cuerpo vacío | Pa | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `body` |
| 64 | Contrato L6179-6187 | Conjunto con componentes y subcomponentes | D del conjunto | Se elimina con todos los componentes de todos los niveles; las piezas que solo existían por ellos se eliminan; se renumeran los ítems y se recalculan los totales | `204` sin cuerpo |
| 65 | Contrato L6181-6182, L6198-6199; DOC-53e | `{itemId}` de un componente | D | No se elimina nada | `404 QUOTATION_ITEM_NOT_FOUND` |
| 66 | Contrato L6198-6205 | D con cotización o ítem inexistente / no `DRAFT` | D | Se rechaza, en el orden `404 QUOTATION_NOT_FOUND` → `404 QUOTATION_ITEM_NOT_FOUND` → `409 QUOTATION_NOT_DRAFT` | El primero que corresponda |
| 67 | Contrato L6122, L6198 | `quotationId` o `itemId` no numérico | D (o P/Pa) | Se rechaza | `400 INVALID_PATH_PARAMETER` |
| 68 | Contrato L5954, L6147, L6198; RBAC L41; Matriz L53 | Usuario con rol ERP, AT, JT, ER o AS (sin EC) | P, Pa o D | Se rechaza | `403 FORBIDDEN` |
| 69 | Contrato L5954, L6147, L6198 | Sin token o con token inválido | P, Pa o D | Se rechaza | `401 UNAUTHENTICATED` |
| 70 | Contrato L5879-5881 | Cotización con descuento general ya registrado | P de un conjunto con componentes | El descuento general alcanza al ítem de primer nivel (no a los componentes, que no tienen precio) | `201`; `totals` recalculados |
| 71 | DOC-54; RN47; contrato L6407-6418 | Archivo que ya es de la pieza de un ítem o componente del árbol (p. ej. de la pieza del Eje) | P o Pa que lo vincula a otra pieza del mismo árbol (el conjunto, otro componente u otro nivel) | Se acepta; el `partId` del archivo sigue siendo el de la primera pieza | `201` (P) / `200` (Pa); `documents` de ese ítem o componente incluye el archivo |
| 72 | DOC-54 ("con el árbol que resulta de él"); Dec. 4 | Archivo cuya pieza es la de un componente que el mismo Pa elimina, y esa pieza se conserva por figurar en otro ítem fuera del árbol | Pa que quita ese componente y vincula el archivo a otro componente que queda | La pieza del archivo ya no es del árbol resultante: se rechaza y no se aplica nada | `409 FILE_BELONGS_TO_OTHER_PART`, `details` sobre `components[n].documentIds` |
| 73 | DOC-54; contrato L6037-6038 | Conjunto existente con un archivo vinculado a la pieza de un componente | Pa que agrega un componente sin `id` (otra pieza) con ese `documentIds` | Se acepta: la pieza del archivo es del árbol que resulta | `200` |
| 74 | Contrato L5421-5423, L5514-5516 (D-65) | Conjunto con componentes en varios niveles | El ERP lee `GET /quotations/{quotationId}` | Cada componente, en todos los niveles, trae solo `id`, `position`, `type`, `part`, `description`, `quantityPerAssembly`, `effectiveQuantity`, `documents` y `components`: sin partidas de costo ni `costs` | `200` |
| 75 | Contrato L6008 | Conjunto o reparación con material, con otro costo mayor a 0 | Pa `{ "material": null }` (o `material: null` en un componente conjunto/reparación) | Se quita el material y se recalculan los costos | `200`; `material` `null` |
| 76 | Contrato L6008, L6145, L6160-6162 | Componente que es pieza individual | Pa con `material: null` en ese componente | Se rechaza | `400 VALIDATION_ERROR`, `details` sobre `components[0].material` (mensaje del alta, L5942) |
| 77 | HU esc. 3 y 8; contrato L6002-6003, L6145 | Componente existente | Pa con `quantityPerAssembly` 0, negativa, decimal o 1.000.001 | Se rechaza con las restricciones del alta | `400 VALIDATION_ERROR`, `details` sobre `components[0].quantityPerAssembly`, mensajes de 6 y 11 |
| 78 | Contrato L6037-6038, L5961-5967; Dec. 3, Dec. 1 | Conjunto existente; el componente nuevo declara un plano que ya existe (o `EXISTING` con pieza inexistente) | Pa con ese componente sin `id` | Se rechaza y no se aplica nada | `409 PART_ALREADY_EXISTS` (`details` sobre `components[n].part.drawingNumber`) / `409 PART_DRAWING_EXISTS` (`components[n].part.mode`) / `404 PART_NOT_FOUND` (sin `details`) |
| 79 | DOC-53a; Dec. 2 | Alta de un conjunto con dos errores a la vez | P | Responde el primero del orden: `400` de forma → `404` → `409` (pieza, borrador, archivos) → `400` que necesita mirar la base → `422 ASSEMBLY_WITHOUT_COMPONENTS` → `422 ITEM_WITHOUT_COST` | P. ej. dato mal formado + material inexistente: `400`; material inexistente + pieza repetida: `404`; cotización no `DRAFT` + proveedor de otro tipo: `409`; proveedor de otro tipo + sin componentes: `400`; sin componentes + sin costo: `422 ASSEMBLY_WITHOUT_COMPONENTS` |
| 80 | Contrato L6160-6164; Dec. 2 | `{itemId}` inexistente y cuerpo vacío, o con `type`/`part` | Pa | Las validaciones de forma van antes que el ítem inexistente | `400 VALIDATION_ERROR` |
| 81 | DOC-54; Dec. 5 | Archivo confirmado sin pieza previa, que el ítem principal no usa | P con ese archivo en dos componentes de piezas distintas | Los dos lo vinculan; el archivo queda con la pieza del primer componente en orden | `201`; `partId` = pieza de `components[0]` en ambos |
| 82 | Dec. 5; contrato L6417-6418; RN47 | Archivo compartido por dos componentes; su `partId` es la pieza del primero, que no figura en otro ítem | Pa que elimina el primer componente | Esa pieza se elimina y el archivo queda sin pieza; el otro componente lo sigue vinculando | `200`; en `documents` del componente que queda, `partId` `null` |
| 83 | Dec. 6; contrato L5798 | Dos componentes (o el ítem y un componente) con `part.mode: NEW_WITHOUT_DRAWING` y el mismo nombre | P | Se registra una sola pieza, con un solo código interno, y los dos la usan (con nombres distintos son dos piezas) | `201`; mismo nombre: misma `part.id` e `internalCode` |
| 84 | Dec. 6; contrato L7696-7698, L5079-5083 | Dos componentes `NEW` con el plano escrito distinto ("P-210" y "p 210"), misma revisión y variante | P | Es el mismo plano: se registra una sola pieza | `201`; misma `part.id` |
| 85 | Contrato L5819-5821, L5952, L5956 | `documentIds` de un componente con un archivo de otra solicitud, o con la subida sin confirmar | P o Pa | Se rechaza y no se aplica nada | Por definir (duda 1): `404 FILE_NOT_FOUND` o `400` sobre `components[0].documentIds`, "Alguno de los archivos no es de la solicitud de esta cotización." |
| 86 | Contrato L6160-6167; Dec. 2 | Cotización que no está en `DRAFT` | Pa con un `id` de componente que no es del ítem | El `409` va antes que el `400` que necesita mirar la base | `409 QUOTATION_NOT_DRAFT` |
| 87 | Contrato L6009, L6165-6167 | Componente sin pintura | Pa con `painting` sin todos sus campos en ese componente | Se rechaza, con un `details` por campo faltante y el mensaje del alta | `400 VALIDATION_ERROR`, `details` sobre `components[0].painting.<campo>` |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 201 | — | — | — (cuerpo: cotización completa) | — |
| 200 | — | — | — (cuerpo: cotización completa, Pa) | — |
| 204 | — | — | sin cuerpo (D) | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[0].quantityPerAssembly", "message": "La cantidad por conjunto tiene que ser un número entero mayor a 0" }]` | "Los datos enviados no son válidos." |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[0].quantityPerAssembly", "message": "La cantidad por conjunto puede ser de hasta 1.000.000" }]` (DOC-53c) | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[0].quantity", "message": "Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto" }]` (también `components[0].deliveryDays`, DOC-53f) | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components", "message": "Una pieza individual no tiene componentes" }]` | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[0].id", "message": "El conjunto no tiene un componente con ese identificador." }]` | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[0].type", "message": "El tipo de ítem y la pieza no se modifican" }]` (también `components[0].part`, DOC-53f) | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "components[1].components[0].material.unitPrice", "message": "Tiene que ser un número mayor a 0 (hasta dos decimales)" }]` | idem |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "itemDiscounts[0].itemId", "message": "El ítem no es de esta cotización." }]` (DOC-53d) | idem |
| 400 | Bad Request | INVALID_PATH_PARAMETER | no especificado | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND · QUOTATION_ITEM_NOT_FOUND · MATERIAL_NOT_FOUND · PROCESS_TYPE_NOT_FOUND · SUPPLIER_NOT_FOUND · PART_NOT_FOUND · FILE_NOT_FOUND | sin `details`, también en un componente (Dec. 1; L7910) | |
| 409 | Conflict | QUOTATION_NOT_DRAFT | sin `details` (DOC-53h; L7910) | |
| 409 | Conflict | PART_ALREADY_EXISTS | sobre `part.drawingNumber` (en un componente: `components[0].part.drawingNumber`) | "Esa pieza ya existe en la fábrica: confirmá que el ítem corresponde a ella o registrá una variante nueva." |
| 409 | Conflict | PART_DRAWING_EXISTS | sobre `part.mode` (en un componente: `components[0].part.mode`) | "Ese plano ya existe con otra revisión: indicá si es una revisión nueva." |
| 409 | Conflict | FILE_BELONGS_TO_OTHER_PART | sobre `documentIds` (en un componente: `components[0].documentIds`, Dec. 4) | "El archivo «P-450 rev B Brida ciega.pdf» ya es de la pieza P-450 rev. B: no se puede vincular a otra." (ejemplo, L5969-5971) |
| 422 | Unprocessable Content | ASSEMBLY_WITHOUT_COMPONENTS | sin `details` (DOC-53h) | "Un conjunto o una reparación tiene que tener al menos un componente." |
| 422 | Unprocessable Content | ITEM_WITHOUT_COST | sin `details` (DOC-53h) | |

## Forma del recurso de éxito

Componente (`EC`), claves ordenadas alfabéticamente: `[components, costs, description, documents, effectiveQuantity, id, material, outsourcedProcesses, ownProcesses, painting, part, position, quantityPerAssembly, spareParts, type]`. `costs` del componente y del ítem: `[batchCost, componentsCost, ownCost, totalCost, unitCost]`. El ítem de primer nivel suma `quantity`, `deliveryDays`, descuentos, precios y adjudicación (L5395-5419); el componente **no** tiene `quantity`, `deliveryDays`, precios, descuento ni adjudicación.
Componente (`ERP`, L5514-5516): `[components, description, documents, effectiveQuantity, id, part, position, quantityPerAssembly, type]`.
`201` y `200`: la cotización completa (D-75).

## Permisos

- Permitidos: `EC` (P, Pa, D).
- Denegados (`403 FORBIDDEN`): `ERP`, `AT`, `JT`, `ER`, `AS` (sin el rol `EC`).
- Lectura de los componentes dentro de la cotización: `EC` completa; `ERP` sin costos (escenario 74).
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: el resultado no depende de la fecha.
- Importes: cada resultado intermedio se redondea a 2 decimales, mitad hacia arriba (D-71). Fórmulas en contrato L5583-5608.
- Reductor (esc. 13): conjunto 3 × 2.000 + 18.000 + 15.000 = 39.000; `unitPrice` 13.000,00.
- Cambio de cantidad a 5 (esc. 16): 10.000 + 22.000 + 19.000 = 51.000.
- Mensajes de la cancelación (esc. 10 y 16 de la HU), la confirmación de borrado (esc. 9) y el aviso de revisar los costos de lote (esc. 7 y 8; DOC-53g) son del cliente: sin escenario de API más allá de la atomicidad (esc. 22 y 23).

## Dudas e inconsistencias

1. Archivo de otra solicitud o sin confirmar (escenario 85; Dec. 1 cubre solo el inexistente) — contrato `API_CONTRACT_SPRINT_4.md:5952` da `400` sobre `documentIds` para "no es de la solicitud, no existe o no está confirmado", y `:5819-5821` dice que el inexistente y el no confirmado se rechazan igual que el de otra solicitud; `progreso.md` (Dec. 1) manda el inexistente a `404`, y el catálogo `:8023` incluye en `FILE_NOT_FOUND` los de otra solicitud y sin confirmar (para `/files` y `confirm`).
2. Mismo plano con otra revisión, dos veces `NEW` en un pedido — Dec. 6 (`progreso.md`) solo une las piezas con igual plano, revisión y variante; contrato `:5965-5967` rechaza con `409 PART_DRAWING_EXISTS` un `NEW` cuyo plano existe en otra revisión "en la fábrica", sin decir si cuenta la del mismo pedido.
