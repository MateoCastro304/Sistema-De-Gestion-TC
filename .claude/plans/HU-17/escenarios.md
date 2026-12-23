# Escenarios — HU-17 Registrar Ítem a partir de Cotización Anterior (CU-17)

Escrito por: analista-spec · 2026-12-22 (actualizado con las resoluciones del desarrollador)
HU: `docs/dominio/historias-de-usuario/sprint4/hu-17-registrar-item-a-partir-de-cotizacion-anterior.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes y las resoluciones del desarrollador. Lo escribe solo el
> analista-spec, sin conocer el diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.
>
> Alcance de API (contrato L5341-5381, D-105 L8446): CU-17 **no tiene endpoint propio**. La base se pide con
> `GET /quotations/{quotationId}` (como `EC`) y el ítem se confirma con un `POST /quotations/{quotationId}/items`
> normal. Lo que suma el Sprint 4 al lado API: `material.active` y `supplier.active` en las partidas de costo del
> recurso ítem. Los escenarios "del cliente" se listan igual, como comportamiento de interfaz (no son endpoints
> nuevos), para que ninguno quede sin ubicar.
>
> Marca PENDIENTE DE DEFINICIÓN CONTRACTUAL: el valor aún no está en el contrato. Los tests no deben comparar ese
> valor (solo status y `code`, y que `details` incluya el `field` indicado cuando esté fijado).

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-17-….md` L11-100 | escenarios 1 a 13 |
| Caso de uso | `04-actores-y-casos-de-uso.md` L136 (fila CU-17), L202 (extend), L683 (A5 de CU-14.1), L1171 (CU-64 paso 6) | CU-17 no tiene ficha propia: solo resumen y A5 de CU-14.1 |
| Reglas de negocio | `02-reglas-de-negocio.md` RN08 L129-141 (también RN12, RN28, RN32, RN46, RN47 citadas por CU-14.1) | reutilización; ítem queda vinculado a la pieza que se cotiza |
| Máquina de estados | `06-maquinas-de-estado.md` | no leída en detalle: CU-17 no cambia estados; el ítem solo se agrega a un `DRAFT` (contrato L5955) |
| Permisos | `07-matriz-rbac.md` L44 (CU-17: solo `EC`), L42 (CU-15: `ERP` y `EC` consultan) | roles |
| Contrato | §`GET /quotations/{quotationId}` L4425-4703; "Ítem a partir de una cotización anterior" L5341-5381; recurso ítem/material L5385-5470; componentes L5473-5564; `POST …/items` L5638-5980; D-105 L8446 | campos, errores |
| Inconsistencias registradas | `docs/seguimiento/inconsistencias-documentales.md` | sin entradas sobre CU-17/DTC-5 |
| Resoluciones del desarrollador | mensaje de la sesión (2026-12-22) | ver "Dudas resueltas" |

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 1; contrato L5349-5354 | EC; cotización base emitida (`QUOTED`/`EXPIRED`/`AWARDED`/`PARTIALLY_AWARDED`) con un ítem de la pieza | `GET /quotations/{id}` de la base | devuelve ítems con `material`, `ownProcesses`, `outsourcedProcesses`, `painting`, `spareParts` y `components` (desglose completo) | `200`, versión `EC` |
| 2 | HU esc. 2; RN08 L140; contrato L5357 | base es P-450 rev A; se cotiza P-450 rev B (`part.mode: EXISTING`, `partId` de rev B) | `POST /quotations/{id}/items` con los datos de la base | el ítem queda vinculado a la pieza rev B, no a la de la base; sin vínculo con la cotización base | `201`, `items[n].part.id` = pieza rev B |
| 3 | HU esc. 2 (variante) | la base es otra variante del mismo plano | ídem escenario 2 | el ítem queda con la pieza que se cotiza | `201`, `part.id` = pieza elegida |
| 4 | HU esc. 3; contrato L5352-5353, L5502-5503 | base conjunto con componentes y subcomponentes | `GET` de la base | componentes en todos los niveles, cada uno con `quantityPerAssembly` y `effectiveQuantity` | `200`, `components[]` anidados |
| 5 | HU esc. 3; RN46; contrato L5503 | `POST` con los componentes de la base (`components` con `quantityPerAssembly`) y `quantity` nueva | se confirma | `effectiveQuantity` = `quantityPerAssembly ×` efectiva del contenedor, según la cantidad del ítem nuevo | `201`, `effectiveQuantity` recalculada |
| 6 | HU esc. 4; contrato L5353-5354 | base con proceso propio `hourlyRate` 20.000 y catálogo hoy 25.000 | `GET` de la base | `ownProcesses[].hourlyRate` = 20.000 (sin actualizar con el catálogo) | `200` |
| 7 | HU esc. 4 | ídem | `POST` ítem con `hourlyRate` 20.000 | el ítem queda con 20.000; el catálogo no cambia | `201`, `hourlyRate` 20000 |
| 8 | HU esc. 5; contrato L5379-5381 | base de 5 ejes, lote 15.000 y 10.000 por unidad; ítem nuevo `quantity` 10 y `deliveryDays` propios | `POST` con las mismas partidas | `totalCost` = 15.000 + 10 × 10.000 | `201`, `costs.totalCost` 115000 |
| 9 | HU esc. 5; contrato L5357-5358 | `POST` sin `quantity` / sin `deliveryDays` (no se copian) | se envía | rechazo | `400 VALIDATION_ERROR`, `details` `quantity` "Ingresá la cantidad" y `deliveryDays` "Ingresá el plazo de entrega" |
| 10 | HU esc. 6; contrato L5362 | ítem precargado y modificado (se quitan procesos) | `POST` ítem; luego `GET` de la base | el ítem nuevo lleva los cambios; la base queda idéntica | `201`; la base sin cambios |
| 11 | HU esc. 7; contrato L5364-5365 | base adjudicada con trabajo finalizado | `GET` de la base | el recurso solo trae importes cotizados; no trae costos reales, compras ni desvíos | `200`, sin esos campos |
| 12 | HU esc. 8; resolución 5 | pieza en un borrador y en una cotización de otra fábrica | el EC elige base | FUERA DE ALCANCE de HU-17: HU-16 (`GET /factories/{id}/parts/history`) filtra las bases ofrecidas (emitidas, misma fábrica). `GET /quotations/{id}` no suma restricciones de estado ni fábrica no documentadas | sin comportamiento nuevo en HU-17; no se prueba acá |
| 13 | HU esc. 9 | historial consultado | "Usar como base" | vuelve a la carga con datos precargados | del cliente (L5346, L5332); comportamiento de interfaz |
| 14 | HU esc. 10 | EC sin base | continúa la carga | sin precarga | del cliente (L5376); no llama a la API |
| 15 | HU esc. 11; contrato L5851-5852, L5376 | ítem precargado sin confirmar | cancela | no se registra ítem ni pieza | del cliente; no llama a la API |
| 16 | HU esc. 12; contrato L5366-5368 | base con material dado de baja | `GET` de la base | `material.active` = `false` | `200` |
| 17 | HU esc. 12; contrato L5435-5437; resolución 3 | base con proveedor dado de baja (material, tercerizado, pintura o repuesto) | `GET` de la base | `supplier.active` = `false` en esa partida; el proveedor sigue apareciendo. `outsourcedProcesses[].supplier` también devuelve `active` (`id`, `legalName`, `active`) | `200` |
| 18 | HU esc. 12; contrato L5368-5370, L5941; resolución 2 | `POST` con `supplierId` de un proveedor dado de baja (existente, del tipo correcto) | se envía | rechazo sobre el campo del proveedor, no `404`; distinto del error de proveedor de tipo incorrecto (esc. 37) | `400 VALIDATION_ERROR`, `details` `field` p. ej. `spareParts[0].supplierId`; `message` específico de la baja: PENDIENTE DE DEFINICIÓN CONTRACTUAL (no comparar) |
| 19 | HU esc. 12; contrato L5368-5370; resolución 1 | `POST` con `materialId` de un material dado de baja (existe) | se envía | rechazo sobre `materialId`; no `404 MATERIAL_NOT_FOUND` porque el material existe | `400 VALIDATION_ERROR`, `details` con `field` sobre `materialId` (ruta exacta del `field`: PENDIENTE DE DEFINICIÓN CONTRACTUAL); `message` PENDIENTE DE DEFINICIÓN CONTRACTUAL (no comparar) |
| 20 | HU esc. 13; contrato L5371-5372 | base en USD | `GET` de la base | trae `currency` y `exchangeRate` de la base | `200`, `currency` "USD", `exchangeRate` |
| 21 | HU esc. 13; RN28 | aviso de importes sin convertir | cliente | del cliente (L5372) | no llama a la API |
| 22 | HU esc. 4 y 5 (avisos) | importes precargados / lote | cliente avisa "revisalos" | del cliente (L5373-5375) | no llama a la API |
| 23 | Contrato L5362; resolución 6 | `POST` con los datos de una base | se confirma | el ítem nuevo no queda vinculado a la base; no hay campo de referencia en el recurso; el POST no verifica procedencia ni coincidencia con la base | `201`, sin campo de base |
| 24 | RBAC L44; contrato L4430, L5645 | usuario sin rol `EC` (p. ej. `ERP`, `JT`, `ER`, `AT`, `AS`) | `POST …/items` | rechazo | `403 FORBIDDEN` |
| 25 | Contrato L4430, L4701, L4179-4183 | usuario `ERP` | `GET /quotations/{id}` | no recibe desglose ni `active` en partidas (no viajan `material`, procesos, pintura, repuestos, `costs`) | `200` versión `ERP` (D-65). No sirve como base |
| 26 | Contrato L4701, L5949 | usuario sin rol de `ERP` ni `EC` | `GET` o `POST` | rechazo | `403 FORBIDDEN` |
| 27 | Convenciones | sin sesión | `GET` / `POST` | rechazo | `401 UNAUTHENTICATED` |
| 28 | Contrato L4703 | `quotationId` inexistente | `GET` | rechazo | `404 QUOTATION_NOT_FOUND` |
| 29 | Contrato L4701 | `quotationId` no numérico | `GET` | rechazo | `400 INVALID_PATH_PARAMETER` |
| 30 | Contrato L5951 | `POST` en cotización inexistente | se envía | rechazo | `404 QUOTATION_NOT_FOUND` |
| 31 | Contrato L5955 | `POST` en cotización que no es `DRAFT` | se envía | rechazo, no registra ítem ni pieza | `409 QUOTATION_NOT_DRAFT` |
| 32 | Contrato L5951 | `POST` con `materialId`/`supplierId`/`processTypeId`/`partId` inexistente | se envía | rechazo, no registra nada | `404 MATERIAL_NOT_FOUND` / `SUPPLIER_NOT_FOUND` / `PROCESS_TYPE_NOT_FOUND` / `PART_NOT_FOUND` |
| 33 | Contrato L5937, L5943 | sin material en `SINGLE_PART` | se envía | rechazo | `400 VALIDATION_ERROR`, `details` `material` "El material es obligatorio: elegilo de la lista o registrá uno nuevo" |
| 34 | Contrato L5974 | ítem precargado cuyo costo total da 0 | se envía | rechazo | `422 ITEM_WITHOUT_COST` |
| 35 | Contrato L5977 | `ASSEMBLY`/`REPAIR` precargado sin componentes | se envía | rechazo | `422 ASSEMBLY_WITHOUT_COMPONENTS` |
| 36 | Contrato L5872-5873 | `POST` con un componente inválido | se envía | no se registra nada (ni ítem ni pieza) | `400` con `details` en la ruta del componente |
| 37 | Contrato L5941; resolución 2 | `POST` con `supplierId` de un proveedor activo pero de tipo incorrecto (no Repuesto) en `spareParts[0]` | se envía | rechazo sobre el campo del proveedor; distinguible del proveedor dado de baja (esc. 18) | `400 VALIDATION_ERROR`, `details` `field` `spareParts[0].supplierId`, `message` "El proveedor no es de tipo Repuesto." |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 201 | — | — | — | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "quantity", "message": "Ingresá la cantidad" }]`, `deliveryDays` "Ingresá el plazo de entrega", `material` "El material es obligatorio: elegilo de la lista o registrá uno nuevo", proveedor de tipo incorrecto `spareParts[0].supplierId` "El proveedor no es de tipo Repuesto."; proveedor de baja p. ej. `spareParts[0].supplierId` (mensaje PENDIENTE DE DEFINICIÓN CONTRACTUAL); material de baja sobre `materialId` (field y mensaje PENDIENTES DE DEFINICIÓN CONTRACTUAL) | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — (el contrato no fija `details`) | |
| 401 | Unauthorized | UNAUTHENTICATED | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | QUOTATION_NOT_FOUND, MATERIAL_NOT_FOUND, PROCESS_TYPE_NOT_FOUND, SUPPLIER_NOT_FOUND, PART_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_NOT_DRAFT | — | |
| 422 | Unprocessable Content | ITEM_WITHOUT_COST, ASSEMBLY_WITHOUT_COMPONENTS | — | "Un conjunto o una reparación tiene que tener al menos un componente." |

## Forma del recurso de éxito

`GET` (EC): recurso cotización con `items[]`. Campos relevantes de CU-17 en cada ítem y componente:
`components[]` (`id`, `position`, `type`, `part`, `description`, `quantityPerAssembly`, `effectiveQuantity`, `documents`, partidas de costo, `components`, `costs`),
`material` (`materialId`, `name`, `quality`, `active`, `presentation`, `unit`, `supplier` {`id`, `legalName`, `active`}, `quantity`, `unitPrice`, `cost`),
`ownProcesses[]` (`id`, `processTypeId`, `processTypeName`, `description`, `hoursPerUnit`, `hourlyRate`, `costPerUnit`),
`outsourcedProcesses[]` (con `supplier` {`id`, `legalName`, `active`}), `painting`, `spareParts[]`, y en la cotización `currency` y `exchangeRate`.
`POST`: `201` con el recurso cotización completo y el ítem nuevo (D-75).

## Permisos

- Permitidos: `EC` (`POST …/items`; `GET` como base con desglose). `GET /quotations/{id}`: `ERP` y `EC`.
- Denegados (`403 FORBIDDEN`): `POST …/items` para todo rol sin `EC`; `GET` para roles sin `ERP` ni `EC`.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: no aplica (nada depende de la fecha).
- Otros: importes del escenario 8: lote 15.000, por unidad 10.000, cantidad 10, `totalCost` 115.000. Escenario 6: 20.000 cotizado, 25.000 en catálogo.

## Dudas resueltas

1. Material dado de baja en el `POST` — resuelto: `400 VALIDATION_ERROR`, error en `details` sobre `materialId`; no `404 MATERIAL_NOT_FOUND` (el material existe). Mensaje y ruta exacta del `field`: pendientes (ver abajo). Escenario 19.
2. Proveedor dado de baja — resuelto: `400 VALIDATION_ERROR`, distinto del proveedor de tipo incorrecto, sobre el campo del proveedor (p. ej. `spareParts[0].supplierId`) y con mensaje específico de la baja. Escenarios 18 y 37.
3. `active` en proveedores de procesos tercerizados — resuelto: `outsourcedProcesses[].supplier` también devuelve `active`, como la definición general del contrato (L5435-5437). Escenario 17.
4. CU-17 sin ficha propia — resuelto: se mantienen los escenarios; no se inventan secuencias ni alternativas; los del cliente se conservan como comportamiento de interfaz, no como endpoints nuevos.
5. Restricción de fábrica y estado de la base — resuelto: HU-16 filtra las bases ofrecidas (emitidas, misma fábrica); `GET /quotations/{id}` no suma restricciones no documentadas. Escenario 12 queda fuera de alcance de HU-17.
6. Validación del `POST` — resuelto: usa las reglas normales de creación de ítems; no verifica procedencia ni coincidencia con la base ni crea vínculo con ella. Escenarios 2, 3, 7, 8 y 23.

## Dudas e inconsistencias

Definiciones contractuales pendientes (no modificar el contrato sin proponer y obtener aprobación):

1. Material dado de baja en el `POST` (resolución 1) — falta fijar en el contrato el `field` exacto sobre `materialId` y el `message` específico. Hoy `API_CONTRACT_SPRINT_4.md:5368-5370` dice `400` sobre ese campo y la tabla de `400` (L5922-5947) no tiene fila para el caso. Los tests no comparan el `message`.
2. Proveedor dado de baja en el `POST` (resolución 2) — falta fijar en el contrato el `field` y el `message` específico de la baja. `API_CONTRACT_SPRINT_4.md:5941` agrupa "Proveedor de otro tipo o dado de baja" con un único mensaje "El proveedor no es de tipo Repuesto."; hay que separarlos. Los tests no comparan el `message` de la baja.
