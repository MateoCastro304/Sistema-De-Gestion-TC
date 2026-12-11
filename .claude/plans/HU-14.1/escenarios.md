# Escenarios — HU-14.1 Registrar Ítem de Cotización

Escrito por: analista-spec · 2026-12-07 (actualizado el mismo día con el contrato completado y las decisiones del desarrollador)
HU: `docs/dominio/historias-de-usuario/sprint3/hu-14.1-registrar-item-de-cotizacion.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-14.1-registrar-item-de-cotizacion.md` L13-222 | escenarios 1 a 32 y "Fuera de alcance" |
| Caso de uso | `04-actores-y-casos-de-uso.md` CU-14.1, L445-522 | secuencia principal, A1 a A20, observaciones |
| Reglas de negocio | `02-reglas-de-negocio.md` RN06 (L111), RN07 (L121), RN09, RN10, RN12 (L161), RN14 (L189), RN16, RN17 (L207), RN19 a RN22, RN23 a RN25 (L253-290), RN47 (L171) | unicidad de pieza, revisión/variante, material obligatorio, costos de lote y por unidad, precio |
| Máquina de estados | `06-maquinas-de-estado.md` L14-17, L32, L42-45 | la cotización admite cargar, modificar y eliminar ítems solo en `Borrador` (`DRAFT`) |
| Permisos | `07-matriz-rbac.md` L38; `Matriz de permisos.md` L52 (DTC-228) | solo EC |
| Contrato | `API_CONTRACT_SPRINT_3.md` §3.13 (L4294-4936: pieza, búsquedas, recurso ítem, cálculo, alta con tabla de `400`, `409`, `422` y "Orden de las validaciones" L4774-4792, `PATCH` con su orden L4901-4907, `DELETE` con su orden), `PartMode`, `ItemType`, `MeasureUnit`, "Archivo y pieza" (L5132), §4 Autorización y Comparación de textos, §5.3 (L5924-5939: `QUOTATION_ITEM_NOT_FOUND`, `PART_ALREADY_EXISTS`, `PART_DRAWING_EXISTS`, `ITEM_WITHOUT_COST`, `FILE_BELONGS_TO_OTHER_PART`), §7.4, D-62, D-63, D-64, D-65, D-71, D-72, D-75, D-77, D-94, D-95, P-02, P-06 | endpoints, campos, errores, cálculo, precedencia de validaciones |
| Inconsistencias | `docs/seguimiento/inconsistencias-documentales.md` DOC-14 (L123-125), DOC-23 (L161-163) | unidad del material y foto de la pieza, ya registradas |

Endpoints en alcance: `GET /factories/{factoryId}/parts`, `GET /factories/{factoryId}/parts/without-drawing`,
`POST /quotations/{quotationId}/items`, `PATCH /quotations/{quotationId}/items/{itemId}`,
`DELETE /quotations/{quotationId}/items/{itemId}`.

## Escenarios

Notación: "cot." = cotización en `DRAFT` de una solicitud de la fábrica F (código `OXY`), con moneda fija. "EC" = usuario con rol `EC`.
Ya no quedan filas con dudas abiertas. Las filas 108 en adelante son las agregadas al completarse el contrato.

### Búsqueda de la pieza (`GET /factories/{factoryId}/parts`)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU esc. 4; contrato §3.13 "Comparación" | En F existe la pieza P-450 | EC consulta con `drawingNumber` = `p450`, `P 450` y `P-450 ` (tres consultas); los acentos también se quitan (decisión: vale el contrato) | Las tres devuelven la misma pieza | `200`, `exactMatches` con la pieza de P-450 en las tres |
| 2 | HU esc. 5; CU A19 | En F existe P-450 rev B con 2 cotizaciones emitidas | EC consulta `drawingNumber=P-450&revision=B` | Devuelve la pieza con nombre y cantidad de emitidas | `200`, `exactMatches=[{id,drawingNumber,revision,variant,internalCode,name,issuedQuotationCount:2}]`, `otherVersions=[]` |
| 3 | HU esc. 6; contrato `issuedQuotationCount` | P-450 rev B solo figura en cotizaciones `DRAFT` | EC consulta P-450 rev B | Cuenta 0 | `200`, `exactMatches[0].issuedQuotationCount = 0` |
| 3b | Contrato `issuedQuotationCount` (L4324) | P-450 rev B figura en cotizaciones `QUOTED`, `EXPIRED`, `AWARDED` y `PARTIALLY_AWARDED` y en una `DRAFT` | EC consulta P-450 rev B | Cuenta las no `DRAFT` | `200`, `issuedQuotationCount = 4` |
| 4 | HU esc. 7; CU A20 | En F existe P-450 rev A | EC consulta P-450 rev B | Muestra las otras revisiones | `200`, `exactMatches=[]`, `otherVersions=[pieza rev A]`. Con las dos listas pobladas la API devuelve las dos; elegir lo resuelve el cliente (gana la coincidencia exacta) |
| 5 | HU esc. 5; contrato | P-450 existe con revisión B y con variantes de B | EC consulta P-450 rev B | La pieza y sus variantes van en `exactMatches` | `200`, `exactMatches` con todas |
| 6 | HU esc. 1 y 3; contrato | El plano no existe en F | EC consulta | Listas vacías | `200`, `exactMatches=[]`, `otherVersions=[]` |
| 7 | HU esc. 10; RN06; contrato "Unicidad" | P-450 existe solo en otra fábrica | EC consulta en F | No la ofrece | `200`, ambas listas vacías |
| 8 | Contrato (parámetro `revision`) | P-450 existe sin revisión | EC consulta sin `revision`, y con `revision=` vacío | Busca la pieza sin revisión | `200`, `exactMatches` con la pieza sin revisión (en las dos consultas) |
| 9 | Contrato (parámetros) | — | Falta `drawingNumber`; o `drawingNumber` > 60 caracteres; o `revision` > 20 | Rechaza | `400 VALIDATION_ERROR` con `details` |
| 10 | Contrato | Fábrica inexistente | EC consulta | — | `404 FACTORY_NOT_FOUND` |
| 11 | Contrato | `factoryId` no entero | EC consulta | — | `400 INVALID_PATH_PARAMETER` |

Nota sobre 3b: es una fila agregada fuera de la numeración (el número `3b` evita renumerar); el contrato enumera los estados que cuentan.

### Piezas sin plano (`GET /factories/{factoryId}/parts/without-drawing`)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 12 | HU esc. 11 y 12; contrato; DOC-23 | F tiene OXY-0001 y OXY-0002 sin plano | EC consulta | Lista ordenada por código interno, sin paginar, con el próximo código; sin foto (decisión: sin foto hasta que se defina, DOC-23, P-02) | `200`, `items=[{id,drawingNumber:null,revision:null,variant:null,internalCode:"OXY-0001",name,issuedQuotationCount}, {…"OXY-0002"…}]`, `nextInternalCode:"OXY-0003"`; sin `total`, `page`, `limit`; ningún campo de foto |
| 13 | HU esc. 11; contrato | Las piezas sin plano de F tienen `issuedQuotationCount` | EC consulta | Cada pieza trae `issuedQuotationCount` | `200` |
| 14 | HU esc. 12; contrato | F sin piezas sin plano | EC consulta | La lista es vacía | `200`, `items=[]`, `nextInternalCode` = primer código de F (formato `<código fábrica>-0001`) |
| 15 | Contrato | Fábrica inexistente / `factoryId` no entero | EC consulta | — | `404 FACTORY_NOT_FOUND` / `400 INVALID_PATH_PARAMETER` |

### Alta de ítem (`POST /quotations/{quotationId}/items`), pieza e identidad

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 16 | HU esc. 1; CU pasos 3 a 23; contrato | Cot. COT-123-1; P-450 rev B no existe en F; hay 2 archivos de la solicitud | EC envía `part.mode=NEW` con `drawingNumber`, `revision`, `name`, descripción, `quantity`, `deliveryDays`, `documentIds` y material | Registra la pieza y el ítem; el ítem queda vinculado a los archivos, sin archivo principal; los archivos quedan asociados a la pieza | `201` cotización completa; el ítem tiene `position` siguiente, `type:"SINGLE_PART"`, `part` nuevo (sin `issuedQuotationCount`), `documents` con los 2 archivos |
| 17 | HU esc. 2; contrato `documentIds` | — | EC envía sin `documentIds`, o `[]` | Ítem sin archivos | `201`, `documents=[]` |
| 18 | HU esc. 3 | Plano sin revisión | EC envía `revision: null` (y también omitida) | Pieza sin revisión | `201`, `part.revision=null` |
| 19 | HU esc. 4; RN06 | En F existe P-450 rev B | EC envía `NEW` con `drawingNumber="p450"` y `revision="B"` (o `P 450`, `P-450 `) | Reconoce la misma pieza y no crea otra | `409 PART_ALREADY_EXISTS`, `details` en `part.drawingNumber` |
| 20 | HU esc. 5; CU A19; contrato | En F existe P-450 rev B (id X) | EC envía `part.mode=EXISTING`, `partId=X` | Vincula el ítem a la pieza X; no registra otra; no exige nombre | `201`, `item.part.id = X`; la cantidad de piezas de F no cambia |
| 21 | HU esc. 7; RN07; contrato | En F existe P-450 rev A | EC envía `NEW_REVISION`, P-450 rev B, `name` | Registra pieza distinta con el mismo plano | `201`, `part.id` distinto del de rev A; conviven ambas |
| 22 | Contrato `NEW_REVISION` | El plano no existía en F | EC envía `NEW_REVISION` | Equivale a `NEW` | `201` |
| 23 | Contrato `NEW_REVISION`/`NEW`; D-72 | En F existe P-450 rev B | EC envía `NEW_REVISION` con P-450 rev B | Rechaza | `409 PART_ALREADY_EXISTS`, `details` en `part.drawingNumber` |
| 24 | Contrato `PART_DRAWING_EXISTS`; D-72 | En F existe P-450 rev A | EC envía `NEW` con P-450 rev B | Pide confirmar "revisión nueva" | `409 PART_DRAWING_EXISTS`, `details` en `part.mode` |
| 25 | HU esc. 8; RN07 | En F existe P-450 rev B | EC envía `NEW_VARIANT` con `variant`, `name` | Registra pieza distinta con mismo plano y revisión | `201`, `part.variant` con el texto, `part.id` distinto |
| 26 | HU esc. 9; contrato | — | EC envía `NEW_VARIANT` sin `variant` (o vacío) | No lo permite | `400 VALIDATION_ERROR`, `details=[{field:"part.variant", message:"Describí en qué se diferencia la variante: sin esa descripción no se puede registrar"}]` |
| 27 | Contrato `NEW_VARIANT` | No existe pieza con ese plano y revisión | EC envía `NEW_VARIANT` | No corresponde variante | `400 VALIDATION_ERROR`, `details=[{field:"part.mode", message:"No hay una pieza con ese plano y revisión en la fábrica: no corresponde una variante."}]` |
| 28 | HU esc. 10; contrato "Unicidad" | P-450 existe solo en otra fábrica | EC envía `NEW` con P-450 en una cot. de F | Registra pieza nueva para F | `201`, pieza nueva de F distinta de la de la otra fábrica |
| 29 | Contrato `EXISTING` | `partId` de una pieza de otra fábrica | EC envía `EXISTING` | Rechaza | `400 VALIDATION_ERROR`, `details=[{field:"part.partId", message:"La pieza no es de la fábrica de la solicitud."}]` |
| 30 | HU esc. 11; CU A3/A19 | F tiene una pieza sin plano (OXY-0001) | EC envía `EXISTING` con su `partId` | Vincula el ítem a esa pieza | `201`, `part.internalCode="OXY-0001"`, sin pieza nueva |
| 31 | HU esc. 12; RN06; contrato | F no tiene piezas sin plano | EC envía `NEW_WITHOUT_DRAWING` con `name` | Asigna el código `OXY-0001` | `201`, `part.internalCode="OXY-0001"`, `drawingNumber=null`, `revision=null`, `variant=null` |
| 32 | HU esc. 12; RN06 | F ya tiene OXY-0001; otra fábrica con código `ABC` sin piezas | EC registra otra sin plano en F; luego una en la fábrica `ABC` | F recibe `OXY-0002`; `ABC` recibe `ABC-0001` (correlativo por fábrica) | `201` en ambas con esos `internalCode` |
| 33 | HU esc. 13; RN47 | La cot. ya tiene un ítem con P-450 rev B | EC envía otro ítem con `EXISTING` de esa pieza, otra cantidad | Lo permite; cada ítem con su cantidad, costos y precio | `201`, dos ítems con el mismo `part.id` y `quantity`, `costs`, `unitPrice` propios |
| 34 | RN06; contrato (carrera) | Dos EC registran la misma pieza a la vez | El segundo confirma | Recibe el conflicto | `409 PART_ALREADY_EXISTS` (o `PART_DRAWING_EXISTS`) |
| 35 | Contrato `part` | — | Faltan `part.name` (modo `NEW`), o `part.drawingNumber` (modos con plano) | Rechaza | `400 VALIDATION_ERROR`, `details` `part.name` "Ingresá el nombre de la pieza" / `part.drawingNumber` "Ingresá el número de plano o indicá que la pieza no tiene plano" |
| 36 | Contrato `part` (longitudes); D-77, P-06 | — | `drawingNumber` > 60, `revision` > 20, `variant` > 500 o `name` > 120 (límites tomados como están, decisión del desarrollador) | Rechaza | `400 VALIDATION_ERROR` con `details` en el campo (`part.drawingNumber`, `part.revision`, `part.variant`, `part.name`) |
| 108 | Contrato `PART_ALREADY_EXISTS` (L4754) | En F existe P-450 rev B con la variante "con rosca" | EC envía `NEW_VARIANT` con P-450 rev B y la misma variante | Rechaza | `409 PART_ALREADY_EXISTS`, `details` en `part.drawingNumber` |
| 109 | Contrato tabla de `400` (L4746) | No existe una pieza con ese `partId` | EC envía `EXISTING` | Rechaza | `400 VALIDATION_ERROR`, `details=[{field:"part.partId", message:"La pieza no existe."}]` |

### Alta de ítem: datos del ítem y componentes

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 37 | HU esc. 14; CU A4 | — | Falta `quantity`; o `quantity` ≤ 0, no entera o > 1.000.000 | No confirma el ítem | `400 VALIDATION_ERROR`, `details` `quantity` "Ingresá la cantidad" / "La cantidad tiene que ser un número entero mayor a 0" |
| 38 | HU esc. 14; CU A4 | — | Falta `deliveryDays`; o ≤ 0, no entero o > 365 | No confirma el ítem | `400 VALIDATION_ERROR`, `details` `deliveryDays` "Ingresá el plazo de entrega" / "El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0" |
| 39 | Contrato `description` | — | Falta, vacía o > 300 | Rechaza | `400 VALIDATION_ERROR`, `details` `description` "Ingresá la descripción del ítem" |
| 40 | HU esc. 15; RN12 | — | EC envía sin `material` | Indica que el material es obligatorio; no registra el ítem ni la pieza | `400 VALIDATION_ERROR`, `details=[{field:"material", message:"El material es obligatorio: elegilo de la lista o registrá uno nuevo"}]`; no se crea pieza |
| 41 | HU esc. 16; contrato (L4742) | El ítem tiene un material | EC envía más de un material (una lista en `material`) | No lo permite | `400 VALIDATION_ERROR`, `details=[{field:"material", message:"El ítem lleva un solo material"}]` |
| 42 | HU esc. 17; D-62; DOC-14 | — | EC envía `material.unit` = `KG` y `M`, presentación de texto libre | Acepta ambas unidades; la unidad la elige el EC y no se deduce de la presentación | `201`, `material.unit` igual al enviado |
| 43 | Contrato `unit` | — | `material.unit` ausente o fuera de `KG`/`M` | Rechaza | `400 VALIDATION_ERROR`, `details` `material.unit` "Elegí la unidad de medida" |
| 44 | HU esc. 18; CU A4 | — | Falta un dato del material (`materialId`, `presentation`, `supplierId`, `quantity`, `unitPrice`) | Indica el dato faltante | `400 VALIDATION_ERROR`, un `details` por campo, ruta `material.<campo>`, p. ej. "Ingresá la presentación", "Elegí el proveedor" |
| 45 | HU esc. 18 | — | En un proceso propio falta `processTypeId`, `description`, `hoursPerUnit` o `hourlyRate` | Rechaza | `400 VALIDATION_ERROR`, `details` `ownProcesses[i].<campo>` |
| 46 | HU esc. 18 | — | En un tercerizado falta `name`, `description`, `supplierId` o `totalCost` | Rechaza | `400 VALIDATION_ERROR`, `details` `outsourcedProcesses[i].<campo>` |
| 47 | HU esc. 18 | — | En la pintura falta `paintType`, `supplierId`, `liters`, `pricePerLiter`, `hoursPerUnit` o `hourlyRate` | Rechaza | `400 VALIDATION_ERROR`, `details` `painting.<campo>` |
| 48 | HU esc. 18 | — | En un repuesto falta `description`, `supplierId`, `quantityPerUnit` o `unitPrice` | Rechaza | `400 VALIDATION_ERROR`, `details` `spareParts[i].<campo>` |
| 49 | HU esc. 19; D-35 | — | Horas, precios, litros o cantidades ≤ 0 en cualquier componente | No los acepta | `400 VALIDATION_ERROR`, `details` p. ej. `painting.liters` "Tiene que ser un número mayor a 0 (hasta dos decimales)" |
| 50 | HU esc. 19; contrato | — | Un número con 3 decimales | No lo acepta | `400 VALIDATION_ERROR`, mismo mensaje |
| 51 | Contrato (longitudes); D-77, P-06 | — | `presentation` > 100; descripción de proceso > 300; `name`/`paintType` > 100; descripción de repuesto > 200 (límites tomados como están) | Rechaza | `400 VALIDATION_ERROR` con `details` en el campo del componente (p. ej. `material.presentation`, `spareParts[0].description`) |
| 52 | HU esc. 18; contrato | — | `supplierId` de proveedor de otro tipo (p. ej. `PAINT` en un repuesto) o dado de baja | Rechaza | `400 VALIDATION_ERROR`, `details` p. ej. `spareParts[0].supplierId` "El proveedor no es de tipo Repuesto." (tipos: material `MATERIAL`, tercerizado `PROCESS`, pintura `PAINT`, repuesto `REPLACEMENT`) |
| 53 | Contrato (L4743-4746) | `materialId`, `processTypeId`, `supplierId` o `part.partId` inexistente | EC envía el alta | Resuelta por el contrato | Ver filas 109 a 112 |
| 54 | HU esc. 22; RN12 | Pieza individual con material | EC envía sin procesos propios, tercerizados, pintura ni repuestos | Registra el ítem | `201`, `ownProcesses=[]`, `outsourcedProcesses=[]`, `painting=null`, `spareParts=[]` |
| 55 | HU esc. 20 y 21; RN17; contrato | El tipo de proceso tiene costo hora de catálogo | EC envía `hourlyRate` distinto del de catálogo | El valor vale solo para este ítem; el catálogo no cambia | `201`, `ownProcesses[0].hourlyRate` = el enviado; `GET /process-types/{id}` mantiene sus precios |
| 56 | Contrato (cuerpo) | — | `type` ≠ `SINGLE_PART` (p. ej. `ASSEMBLY`, `REPAIR`) | Rechaza | `400 VALIDATION_ERROR`, `details=[{field:"type", message:"En este sprint solo se cotizan piezas individuales."}]` |
| 57 | Contrato §4 "Campos desconocidos"; orden paso 3 | — | El cuerpo trae un campo no declarado | Rechaza | `400 VALIDATION_ERROR` |
| 58 | HU esc. 1; contrato "documentIds"; D-94 | `documentIds` incluye un archivo de otra solicitud | EC envía el alta | Rechaza | `400 VALIDATION_ERROR`, `details=[{field:"documentIds", message:"Alguno de los archivos no es de la solicitud de esta cotización."}]` |
| 59 | D-94; "Archivo y pieza"; RN47 | Un archivo ya es de la pieza P-450 rev B | EC lo vincula a un ítem de otra pieza | No se puede vincular | `409 FILE_BELONGS_TO_OTHER_PART`, `details` en `documentIds` "El archivo «P-450 rev B Brida ciega.pdf» ya es de la pieza P-450 rev. B: no se puede vincular a otra." |
| 60 | D-94; "Archivo y pieza" | Archivo sin pieza; otro ya de la misma pieza | EC los vincula a un ítem de esa pieza | El primero pasa a ser de la pieza; el segundo no cambia | `201` |
| 61 | HU esc. 1 (sin archivo principal); RN47 | Ítem con archivos | EC consulta el ítem | Los `documents` no marcan archivo principal | `201`; `documents` es el recurso archivo, sin campo de principal |
| 110 | Contrato tabla de `400` (L4743) | No existe el material | EC envía el alta con ese `materialId` | Rechaza | `400 VALIDATION_ERROR`, `details=[{field:"material.materialId", message:"El material no existe."}]` |
| 111 | Contrato tabla de `400` (L4744) | No existe el tipo de proceso | EC envía `ownProcesses[0].processTypeId` inexistente | Rechaza | `400 VALIDATION_ERROR`, `details=[{field:"ownProcesses[0].processTypeId", message:"El tipo de proceso no existe."}]` |
| 112 | Contrato tabla de `400` (L4745) | No existe el proveedor | EC envía `painting.supplierId` inexistente (y análogo en material, tercerizado, repuesto) | Rechaza | `400 VALIDATION_ERROR`, `details=[{field:"painting.supplierId", message:"El proveedor no existe."}]` |
| 113 | Contrato (L4646-4648, L4747) | `documentIds` incluye un UUID inexistente, o uno cuya subida no se confirmó | EC envía el alta | Se rechaza igual que uno de otra solicitud | `400 VALIDATION_ERROR`, `details=[{field:"documentIds", message:"Alguno de los archivos no es de la solicitud de esta cotización."}]` |
| 114 | Contrato orden paso 6 | Coinciden un material inexistente, un proveedor de otro tipo y un archivo de otra solicitud | EC envía el alta | Informa todos juntos | `400 VALIDATION_ERROR` con los tres `details` en la misma respuesta |
| 115 | Contrato orden paso 3 | El cuerpo tiene varios errores de forma (p. ej. `quantity` ≤ 0, `material` ausente, campo desconocido) y referencias inexistentes | EC envía el alta | Informa solo los de forma, todos juntos, sin mirar la base | `400 VALIDATION_ERROR` con todos los `details` del paso 3; ninguno de referencias |

### Alta de ítem: cálculo de costos y precios (D-71)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 62 | HU esc. 24; RN23 a RN25 | `quantity` 5; material 10.000 (lote); tercerizado Galvanizado 5.000; torneado 0,5 h × 20.000 | EC confirma el ítem | Calcula | `201`, `costs.batchCost=15000`, `costs.unitCost=10000`, `costs.totalCost=65000`, `unitPrice=13000`, `totalPrice=65000` (sin descuentos, `grossUnitPrice=13000`, `grossTotalPrice=65000`) |
| 63 | HU esc. 25; RN20, RN22 | `quantity` 5; pintura 2 L × 8.000 (lote), pintado 0,5 h × 1.000; 2 repuestos por unidad × 1.000 | EC confirma | Calcula | `201`, `costs.totalCost=28500` (16.000 + 5 × (500 + 2.000)); el material del ítem se suma según los datos del caso |
| 64 | HU esc. 26; RN25 | Ítem de costo total 100.000 y `quantity` 3 | EC confirma | Redondea el unitario y multiplica | `201`, `unitPrice=33333.33`, `totalPrice=99999.99` |
| 65 | Contrato, ejemplo del alta | Ejemplo del cuerpo del contrato (material 12 × 2.900, torneado 0,5 h × 2.547, tratamiento 15.000, pintura 2 × 8.000 y 0,5 h × 1.000, rodamiento 2 × 1.000, `quantity` 5) | EC envía el alta | Calcula | `201`, `batchCost=65800`, `unitCost=3773.5`, `totalCost=84667.5`, `unitPrice=16933.5`; `material.cost=34800`; `ownProcesses[0].costPerUnit=1273.5`; `painting.supplyCost=16000`, `painting.laborCostPerUnit=500`; `spareParts[0].costPerUnit=2000` |
| 66 | D-71 | Importes cuyos productos tienen más de dos decimales | EC envía el alta | Cada resultado intermedio se redondea a 2 decimales, mitad hacia arriba | `201`, valores redondeados en el orden del contrato |
| 67 | RN24; contrato "No se aplica margen" | — | EC confirma | Costo total = precio sin descuentos | `201`, `grossTotalPrice` consistente con `totalCost` (sin margen) |
| 68 | Contrato "Efectos" | La cot. tiene un descuento general registrado | EC agrega un ítem | El descuento general alcanza al ítem nuevo; se recalculan los totales | `201`, `generalDiscountAmount` ≠ 0 en el ítem nuevo, `unitPrice` y `totalPrice` con descuento |
| 69 | CU A15; RN12; contrato (L4769-4772) | El costo total del ítem da 0,00 | EC confirma | Informa que el ítem debe tener al menos un costo; no se registran el ítem ni la pieza | `422 Unprocessable Content`, `code:"ITEM_WITHOUT_COST"`, sin `details` declarados; `message`: "El ítem tiene que tener al menos un costo: el costo total da $ 0,00." (informativo) |
| 70 | Contrato "Efectos" | La cot. tiene ítems | EC agrega uno | Queda al final; los componentes se numeran desde 1 por tipo (D-95); se recalculan los totales | `201`, `position` = cantidad previa + 1; `ownProcesses[*].id`, `outsourcedProcesses[*].id`, `spareParts[*].id` = 1, 2, … |
| 116 | Contrato (L4770-4771) | Todos los importes > 0 pero el costo total redondea a 0,00 (p. ej. material 0,01 × 0,01, `quantity` 1) | EC envía el alta | Responde sin costo | `422 ITEM_WITHOUT_COST` |
| 117 | Contrato (L4772) | `NEW` con pieza nueva y costo total 0,00 | EC envía el alta | No registra ítem ni pieza | `422 ITEM_WITHOUT_COST`; la pieza no existe en F |

### Alta de ítem: estado, autenticación, permisos y orden de las validaciones

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 71 | 06 (C2-C4); contrato | La cotización no está en `DRAFT` | EC envía el alta | Rechaza | `409 QUOTATION_NOT_DRAFT` |
| 72 | Contrato | Cotización inexistente | EC envía el alta | — | `404 QUOTATION_NOT_FOUND` |
| 73 | Contrato | `quotationId` no entero | EC envía el alta | — | `400 INVALID_PATH_PARAMETER` |
| 74 | Contrato §4; §5.3 | Sin sesión / token vencido / sesión expirada | Cualquiera de los 5 endpoints | — | `401 UNAUTHENTICATED` (o `ACCESS_TOKEN_EXPIRED` / `SESSION_EXPIRED`, según el caso) |
| 75 | 07 L38; Matriz DTC-228; contrato §4 | Usuario con rol `ERP`, `AT`, `JT`, `ER` o `AS` (sin `EC`) | Cualquiera de los 5 endpoints | Rechaza sin datos | `403 FORBIDDEN` |
| 76 | Contrato D-73 | EC que no es el responsable de la cot. | Alta, `PATCH`, `DELETE` | Puede operar cualquier borrador | `2xx` |
| 77 | Contrato (atomicidad) | El alta falla en cualquier validación | EC envía el alta | No se registra el ítem ni la pieza | Error correspondiente; la cot. y las piezas de F no cambian |
| 118 | Contrato orden pasos 3 y 4 | Cotización inexistente y cuerpo inválido | EC envía el alta | Gana el cuerpo inválido | `400 VALIDATION_ERROR` |
| 119 | Contrato orden pasos 3 y 5 | Cotización no `DRAFT` y cuerpo inválido | EC envía el alta | Gana el cuerpo inválido | `400 VALIDATION_ERROR` |
| 120 | Contrato orden pasos 5 y 6 | Cotización no `DRAFT` y material inexistente | EC envía el alta | Gana el estado | `409 QUOTATION_NOT_DRAFT` |
| 121 | Contrato orden pasos 6 y 7 | Material inexistente y `NEW` con una pieza que ya existe | EC envía el alta | Ganan las referencias | `400 VALIDATION_ERROR` (`material.materialId`), no `409` |
| 122 | Contrato orden pasos 7 y 8 | La pieza ya existe y el costo total da 0,00 | EC envía el alta | Gana el conflicto | `409 PART_ALREADY_EXISTS`, no `422` |
| 123 | Contrato orden pasos 7 y 8 | Un archivo ya es de otra pieza y el costo total da 0,00 | EC envía el alta | Gana el conflicto | `409 FILE_BELONGS_TO_OTHER_PART`, no `422` |
| 124 | Contrato orden pasos 1 y 2 | Usuario sin rol `EC` y `quotationId` no entero | Alta, `PATCH` o `DELETE` | Gana el permiso | `403 FORBIDDEN`, no `400` |
| 125 | Contrato orden pasos 2 y 3 | `quotationId` no entero y cuerpo inválido | EC envía el alta | Gana el identificador | `400 INVALID_PATH_PARAMETER` |
| 139 | Contrato orden paso 7 (L4789-4791) | Coinciden la pieza ya existe (p. ej. `NEW` con P-450 rev B ya registrada) y un archivo de `documentIds` que ya es de otra pieza | EC envía el alta | Gana el conflicto de la pieza | `409 PART_ALREADY_EXISTS` (o `PART_DRAWING_EXISTS` según el caso), no `FILE_BELONGS_TO_OTHER_PART` |

### Modificación (`PATCH /quotations/{quotationId}/items/{itemId}`)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 78 | HU esc. 28; CU A17 | Ítem registrado | EC envía `type` o `part` | No son modificables | `400 VALIDATION_ERROR`, `details` con "El tipo de ítem y la pieza no se modifican" |
| 79 | HU esc. 29; RN32; contrato | Ítem de la fila 62 (`quantity` 5) | EC envía `quantity: 10` | Recalcula costos por unidad, no los de lote | `200` cotización completa, `costs.batchCost=15000`, `costs.unitCost=10000`, `costs.totalCost=115000` |
| 80 | D-95 | Ítem con descripción, material y procesos | EC envía solo `description` | Solo cambia lo que llega | `200`, el resto igual |
| 81 | Contrato | — | Cuerpo vacío `{}` | Rechaza | `400 VALIDATION_ERROR` |
| 82 | D-95; ejemplo del contrato | Procesos propios 1 (torneado 1,5 h) y 2 (perforado) | EC envía lista con `{id:1, hoursPerUnit:2,…}` y un proceso nuevo sin `id` | El 1 queda en 2 h, el 2 se elimina, el nuevo recibe el número 3 | `200`, `ownProcesses` con ids 1 y 3; material, tercerizados, pintura, repuestos, cantidad y archivos sin cambios |
| 83 | D-95 | Se eliminó el componente 2 y el último asignado era 3 | EC agrega otro | El número no se reutiliza | El nuevo es el 4 |
| 84 | D-95 | — | Un elemento con `id` ajeno al ítem | Rechaza | `400 VALIDATION_ERROR`, `details=[{field:"ownProcesses[0].id", message:"El ítem no tiene un proceso propio con ese número."}]` |
| 85 | D-95 | — | Un elemento con `id` sin todos sus campos | Rechaza | `400 VALIDATION_ERROR` por campo faltante |
| 86 | D-95; contrato (L4811) | Ítem con pintura | EC envía `painting: null`; luego `painting` con datos | `null` la quita; objeto la crea o modifica | `200`, `painting=null`; luego `painting` con los datos. Objeto parcial sin pintura previa: ver fila 126 |
| 87 | Contrato `material` | Ítem con material | EC envía `material` con solo `unitPrice` | Modifica solo ese campo | `200`, `material.unitPrice` nuevo, resto igual, `material.cost` recalculado |
| 88 | Contrato `material` (L4810); RN12 | Ítem con material | EC envía `material: null` | El ítem siempre tiene material | `400 VALIDATION_ERROR`, `details=[{field:"material", message:"El material es obligatorio: elegilo de la lista o registrá uno nuevo"}]` |
| 89 | D-94; contrato `documentIds` | Ítem con archivos A y B | EC envía `documentIds=[A, C]` | Es la lista completa; C pasa a la pieza | `200`, `documents` = A y C |
| 90 | D-94 | Un archivo de `documentIds` es de otra pieza | EC envía el `PATCH` | Rechaza | `409 FILE_BELONGS_TO_OTHER_PART`, `details` en `documentIds` |
| 91 | Contrato "Efectos" | Un `PATCH` con un dato válido y otro inválido | EC lo envía | Todo o nada | Error; el ítem no cambia |
| 92 | D-71; contrato | La cot. tiene descuentos | EC modifica el ítem | Recalcula costos, precios y totales | `200` |
| 93 | HU esc. 31 | EC cancela la edición | — | No hay llamada a la API; el ítem conserva sus datos | Sin respuesta (del cliente) |
| 94 | Contrato | Ítem inexistente o de otra cotización | EC envía el `PATCH` | — | `404 QUOTATION_ITEM_NOT_FOUND` |
| 95 | Contrato | Cotización inexistente | EC envía el `PATCH` | — | `404 QUOTATION_NOT_FOUND` |
| 96 | Contrato | Cotización no `DRAFT` | EC envía el `PATCH` | — | `409 QUOTATION_NOT_DRAFT` |
| 97 | Contrato | `quotationId` o `itemId` no entero | EC envía el `PATCH` | — | `400 INVALID_PATH_PARAMETER` |
| 98 | Contrato D-77 | — | `PATCH` con `quantity` > 1.000.000, `deliveryDays` > 365 o `description` vacía/> 300 | Rechaza | `400 VALIDATION_ERROR` |
| 126 | Contrato `painting` (L4811) y orden del `PATCH` (L4904-4907) | El ítem no tiene pintura | EC envía `painting` con solo `liters` | Tiene que traer todos los campos; se informa en el paso 6 (con las referencias), un `details` por campo faltante con el mensaje del alta | `400 VALIDATION_ERROR`, `details` `painting.paintType`, `painting.supplierId`, `painting.pricePerLiter`, `painting.hoursPerUnit`, `painting.hourlyRate` con los mensajes del alta; precedencia: después de `404 QUOTATION_ITEM_NOT_FOUND` y `409 QUOTATION_NOT_DRAFT`, junto con las demás referencias (en la misma respuesta) |
| 127 | Contrato `painting` (L4811) | El ítem tiene pintura | EC envía `painting` con solo `liters` | Modifica los campos que llegan | `200`, `painting.liters` nuevo, `supplyCost` recalculado, resto igual |
| 128 | Contrato (L4898-4899) | Después del cambio el costo total da 0,00 | EC envía el `PATCH` | Rechaza; el ítem no cambia | `422 ITEM_WITHOUT_COST` |
| 129 | Contrato (L4887, tabla de `400`) | — | `PATCH` con `material.materialId`, `ownProcesses[0].processTypeId`, `painting.supplierId` inexistentes o un `documentIds` inexistente o no confirmado | Mismos `details` del alta | `400 VALIDATION_ERROR`, `details` "El material no existe." / "El tipo de proceso no existe." / "El proveedor no existe." / "Alguno de los archivos no es de la solicitud de esta cotización." |
| 130 | Contrato orden del `PATCH` (L4901-4903) | Ítem inexistente y cuerpo vacío | EC envía el `PATCH` | Gana el cuerpo | `400 VALIDATION_ERROR` |
| 131 | Contrato orden del `PATCH` | Cotización inexistente e ítem inexistente | EC envía el `PATCH` | Gana la cotización | `404 QUOTATION_NOT_FOUND` |
| 132 | Contrato orden del `PATCH` (L4903-4904) | Ítem inexistente y cotización no `DRAFT` | EC envía el `PATCH` | Gana el ítem | `404 QUOTATION_ITEM_NOT_FOUND` |
| 133 | Contrato orden del `PATCH` (L4904-4905) | Cotización no `DRAFT` y un `id` de componente ajeno | EC envía el `PATCH` | Gana el estado | `409 QUOTATION_NOT_DRAFT` |
| 134 | Contrato orden del `PATCH` | `material` como lista | EC envía el `PATCH` | Mismo rechazo del alta | `400 VALIDATION_ERROR`, `details=[{field:"material", message:"El ítem lleva un solo material"}]` |
| 135 | Contrato orden del `PATCH` | Cotización inexistente y cuerpo con `part` | EC envía el `PATCH` | Gana el cuerpo | `400 VALIDATION_ERROR` |

### Baja (`DELETE /quotations/{quotationId}/items/{itemId}`)

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 99 | HU esc. 32; RN47 | La pieza del ítem no figura en ningún otro ítem (de esta ni de otra cotización) | EC elimina | Se eliminan el ítem y la pieza; los archivos quedan sin pieza | `204`, sin cuerpo; la pieza ya no existe |
| 100 | HU esc. 32; RN47 | La pieza figura en otro ítem (de esta u otra cot.) | EC elimina | Solo se elimina el ítem; la pieza se conserva | `204`; la pieza sigue |
| 101 | Contrato "Efectos" | Cot. con 3 ítems, descuento del ítem y condiciones comerciales | EC elimina el ítem 2 | Se eliminan con él su descuento y sus vínculos con archivos; los demás se renumeran; se recalculan los totales; las condiciones comerciales se conservan | `204`; el `GET /quotations/{id}` muestra `position` 1 y 2 |
| 102 | Contrato | Ítem inexistente o de otra cotización | EC elimina | — | `404 QUOTATION_ITEM_NOT_FOUND` |
| 103 | Contrato | Cotización inexistente | EC elimina | — | `404 QUOTATION_NOT_FOUND` |
| 104 | Contrato | Cotización no `DRAFT` | EC elimina | — | `409 QUOTATION_NOT_DRAFT`; el ítem sigue |
| 105 | Contrato | Identificador no entero | EC elimina | — | `400 INVALID_PATH_PARAMETER` |
| 136 | Contrato orden del `DELETE` (L4934-4936) | Ítem inexistente y cotización no `DRAFT` | EC elimina | Gana el ítem | `404 QUOTATION_ITEM_NOT_FOUND` |
| 137 | Contrato orden del `DELETE` | Cotización inexistente (e ítem inexistente) | EC elimina | Gana la cotización | `404 QUOTATION_NOT_FOUND` |
| 138 | Contrato orden del `DELETE` | Identificador no entero | EC elimina | Gana el identificador sobre los `404` | `400 INVALID_PATH_PARAMETER` |

### Autenticación y permisos de los endpoints de piezas

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 106 | Contrato §4 matriz por recurso | Sin sesión | `GET …/parts` y `GET …/parts/without-drawing` | — | `401 UNAUTHENTICATED` |
| 107 | Contrato §4; 07 | Rol distinto de `EC` (incluso `ERP`, `AT`) | Ambos `GET` | — | `403 FORBIDDEN` |

### Escenarios de la HU resueltos por el cliente (sin respuesta de API; no se prueban en el backend)

| HU esc. | Qué | Fuente |
| --- | --- | --- |
| 11 (foto) | Sin foto de la pieza hasta que se defina | contrato D-63, P-02; DOC-23; decisión del desarrollador |
| 17 | Unidad del precio del material (por kg o por m): la presentación es texto libre y la unidad la elige el EC | contrato D-62, DOC-14 |
| 20 | El formulario propone el costo hora del catálogo según la moneda de la cotización | contrato §3.13 "Lo que resuelve el cliente" |
| 23 | Consulta obligatoria de tercerizaciones (RN21) | contrato §3.13 |
| 27 | Altas durante la carga (`POST /materials`, `/suppliers`, `/process-types`) sin perder lo cargado | contrato §3.13, D-64 |
| 29 (aviso) | Advertencia "Revisá el material, los procesos tercerizados y el insumo de pintura" | contrato `PATCH` |
| 30 y 31 | Cancelar un ítem nuevo / la edición: no llama a la API | contrato §3.13 |
| A20 | Con `exactMatches` y `otherVersions` ambas pobladas, el cliente decide y gana la coincidencia exacta | decisión del desarrollador |

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 200 | — | — | — | — |
| 201 | — | — | — | — |
| 204 | — | — | sin cuerpo | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "<ruta>", "message": "<texto>" }]`, ruta anidada (`material.quantity`, `ownProcesses[0].hourlyRate`); en la misma respuesta van todos los `details` del paso 3, o todos los del paso 6 | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_PATH_PARAMETER | — | |
| 401 | Unauthorized | UNAUTHENTICATED (también ACCESS_TOKEN_EXPIRED, SESSION_EXPIRED) | — | |
| 403 | Forbidden | FORBIDDEN | — | |
| 404 | Not Found | FACTORY_NOT_FOUND / QUOTATION_NOT_FOUND / QUOTATION_ITEM_NOT_FOUND | — | |
| 409 | Conflict | QUOTATION_NOT_DRAFT | — | |
| 409 | Conflict | PART_ALREADY_EXISTS | `part.drawingNumber` | "Esa pieza ya existe en la fábrica: confirmá que el ítem corresponde a ella o registrá una variante nueva." |
| 409 | Conflict | PART_DRAWING_EXISTS | `part.mode` | "Ese plano ya existe con otra revisión: indicá si es una revisión nueva." |
| 409 | Conflict | FILE_BELONGS_TO_OTHER_PART | `documentIds` | "El archivo «…» ya es de la pieza …: no se puede vincular a otra." |
| 422 | Unprocessable Content | ITEM_WITHOUT_COST | — (el contrato no declara `details`) | "El ítem tiene que tener al menos un costo: el costo total da $ 0,00." |

`details` de los `400` del alta y el `PATCH` (`field` → `message`), tal cual el contrato:

| `field` | `message` |
| --- | --- |
| `type` | En este sprint solo se cotizan piezas individuales. |
| `description` | Ingresá la descripción del ítem |
| `quantity` | Ingresá la cantidad / La cantidad tiene que ser un número entero mayor a 0 |
| `deliveryDays` | Ingresá el plazo de entrega / El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0 |
| `part.name` | Ingresá el nombre de la pieza |
| `part.drawingNumber` | Ingresá el número de plano o indicá que la pieza no tiene plano |
| `part.variant` | Describí en qué se diferencia la variante: sin esa descripción no se puede registrar |
| `part.mode` | No hay una pieza con ese plano y revisión en la fábrica: no corresponde una variante. |
| `part.partId` (otra fábrica) | La pieza no es de la fábrica de la solicitud. |
| `part.partId` (inexistente) | La pieza no existe. |
| `material` (falta, o `null` en `PATCH`) | El material es obligatorio: elegilo de la lista o registrá uno nuevo |
| `material` (una lista) | El ítem lleva un solo material |
| `material.materialId` | El material no existe. |
| p. ej. `ownProcesses[0].processTypeId` | El tipo de proceso no existe. |
| p. ej. `painting.supplierId` | El proveedor no existe. |
| componente (p. ej. `material.unit`; también `painting.<campo>` faltante en un `PATCH` a un ítem sin pintura) | Elegí la unidad de medida; Ingresá la presentación; Elegí el proveedor; Ingresá las horas por unidad… |
| número (p. ej. `painting.liters`) | Tiene que ser un número mayor a 0 (hasta dos decimales) |
| proveedor de otro tipo o dado de baja (p. ej. `spareParts[0].supplierId`) | El proveedor no es de tipo Repuesto. |
| `documentIds` (de otra solicitud, inexistente o sin confirmar) | Alguno de los archivos no es de la solicitud de esta cotización. |
| (PATCH) `type`/`part` | El tipo de ítem y la pieza no se modifican |
| (PATCH) `ownProcesses[0].id` | El ítem no tiene un proceso propio con ese número. |

## Forma del recurso de éxito

- Alta (`201`) y `PATCH` (`200`): la cotización completa (§3.12, D-75), con los totales recalculados. El ítem lleva, ordenadas alfabéticamente: `[costs, deliveryDays, description, discount, documents, generalDiscountAmount, grossTotalPrice, grossUnitPrice, id, itemDiscountAmount, material, outsourcedProcesses, ownProcesses, painting, part, position, quantity, spareParts, totalPrice, type, unitPrice]`.
- `part` dentro del ítem: `[drawingNumber, id, internalCode, name, revision, variant]` (sin `issuedQuotationCount`).
- `costs`: `[batchCost, totalCost, unitCost]`. `material`: `[cost, materialId, name, presentation, quality, quantity, supplier, unit, unitPrice]`.
- `GET …/parts`: `{ exactMatches, otherVersions }`, cada pieza con `[drawingNumber, id, internalCode, issuedQuotationCount, name, revision, variant]`.
- `GET …/parts/without-drawing`: `{ items, nextInternalCode }`, sin `total`, `page` ni `limit`, sin foto.
- `DELETE`: `204` sin cuerpo.
- Para el `ERP` los ítems no llevan `material`, `ownProcesses`, `outsourcedProcesses`, `painting`, `spareParts` ni `costs` (D-65); lo ve en `GET /quotations/{id}`, fuera de esta HU.

## Permisos

- Permitidos: `EC` (los 5 endpoints).
- Denegados (`403 FORBIDDEN`): `ERP`, `AT`, `JT`, `ER`, `AS`.
- Sin sesión: `401 UNAUTHENTICATED`.

## Datos fijos

- Reloj: el resultado no depende de la fecha.
- Fábrica de ejemplo: código `OXY`. Otra fábrica de ejemplo: `ABC` (solo para probar el correlativo por fábrica).
- Moneda: la de la cotización (RN28); los importes se cargan en esa moneda.
- Redondeo: cada resultado intermedio a 2 decimales, mitad hacia arriba (D-71).
- Fuera de alcance de la HU: conjuntos y reparaciones (CU-14.2), historial y precarga (CU-16, CU-17), condiciones comerciales (DTC-229), verificación de archivos sin vincular, código interno `XXX-9999` (P-01).

## Dudas e inconsistencias

Sin dudas abiertas.

Resueltas: 1 acentos (vale el contrato), 2 ítem sin costos (`422 ITEM_WITHOUT_COST`), 3 referencias inexistentes (filas 109 a 113), 4 material único y `material: null` (filas 41, 88), 5 foto (sin foto hasta definir, DOC-23), 6 unidad del material (D-62, DOC-14), 7 `issuedQuotationCount` (el contrato enumera los estados, fila 3b), 8 límites (se toman como están), 9 `PATCH` de pintura (filas 126, 127), 10 orden de validaciones (filas 118 a 125, 130 a 139), 11 búsqueda con las dos listas (la resuelve el cliente), 12 precedencia dentro del paso 7 (gana el conflicto de la pieza, fila 139; contrato L4789-4791), 13 pintura incompleta del `PATCH` (paso 6, fila 126; contrato L4904-4907).
