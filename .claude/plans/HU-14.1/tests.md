# Plan de tests — HU-14.1 Registrar Ítem de Cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

## Escenario → test

Rutas de unitarios bajo `backend/src/subsystems/`; las de integración bajo `backend/`. Los escenarios con `it.each` se agrupan en un solo test parametrizado.

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › registro de un ítem › registra la pieza nueva con plano, vincula los archivos y devuelve la cotización con la forma exacta | ✅ |
| 2 | U | `quoting/core/application/use-cases/register-quote-item.use-case.spec.ts` › registra el ítem sin archivos cuando documentIds es undefined o [] | ✅ |
| 3 | → | cubierto por el escenario 2 (mismo comportamiento: lista vacía) en `register-quote-item.use-case.spec.ts › sin archivos` | — |
| 4 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() con plano › sin revisión | ✅ |
| 5 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › registro de un ítem › vincula una pieza existente de la fábrica sin crear otra | ✅ |
| 6 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() NEW_REVISION › otra revisión del mismo plano | ✅ |
| 7 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() NEW_REVISION › equivale a NEW | ✅ |
| 8 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() NEW_VARIANT › registra la variante | ✅ |
| 9 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() NEW_VARIANT › exige describir la variante | ✅ |
| 10 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() NEW_VARIANT › sin pieza con ese plano y revisión | ✅ |
| 11 | U | `customers/core/domain/value-objects/part-key.vo.spec.ts` › of() reconoce p450, P 450 y "P-450 " | ✅ |
| 12 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() › pieza que ya existe (NEW, NEW_REVISION, NEW_VARIANT) | ✅ |
| 13 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() con modo NEW › informa el conflicto de la pieza sobre part.drawingNumber y el del plano en otra revisión sobre part.mode; en integración, el 409 `PART_ALREADY_EXISTS` con `details` | ✅ |
| 14 | U | `customers/core/application/use-cases/register-part.use-case.spec.ts` › NEW en otra fábrica crea pieza nueva | ✅ |
| 15 | U | `customers/core/application/use-cases/register-part.use-case.spec.ts` › EXISTING de otra fábrica | ✅ |
| 16 | U | `customers/core/application/use-cases/register-part.use-case.spec.ts` › EXISTING pieza sin plano | ✅ |
| 17 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() NEW_WITHOUT_DRAWING › código interno siguiente · I: `test/modules/quoting/register-quote-item.int.spec.ts` › registra una pieza sin plano con el código interno siguiente | ✅ |
| 18 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() NEW_WITHOUT_DRAWING › primer código · I: `test/modules/quoting/register-quote-item.int.spec.ts` › asigna códigos internos distintos a dos pedidos simultáneos | ✅ |
| 19 | U | `quoting/core/domain/entities/quotation.entity.spec.ts` › permite la misma pieza en dos ítems | ✅ |
| 20 | U | `quoting/infrastructure/http/dto/quote-item.request.dto.spec.ts` › datos del ítem › rechaza el cuerpo sin description, quantity, deliveryDays o material | ✅ |
| 21 | U | `quoting/infrastructure/http/dto/quote-item.request.dto.spec.ts` › datos del ítem › rechaza quantity con 0, 1.5, "tres" o 1000001 | ✅ |
| 22 | → | cubierto por el escenario 20 (it.each: deliveryDays ausente) | — |
| 23 | U | `quoting/infrastructure/http/dto/quote-item.request.dto.spec.ts` › datos del ítem › rechaza deliveryDays con 366 o -1 | ✅ |
| 24 | → | cubierto por el escenario 20 (it.each: material ausente) | — |
| 25 | U | `quoting/infrastructure/http/dto/quote-item.request.dto.spec.ts` › componentes › rechaza el material como un arreglo, dos materiales o un texto | ✅ |
| 26 | U | `quoting/infrastructure/http/dto/quote-item.request.dto.spec.ts` › componentes › rechaza el cuerpo sin cada campo de material, procesos, tercerizados, pintura y repuestos, con su ruta | ✅ |
| 27 | → | cubierto por el escenario 26 | — |
| 28 | → | cubierto por el escenario 26 | — |
| 29 | → | cubierto por el escenario 26 (caso painting); la regla de objeto completo en el 93 y 94 | — |
| 30 | → | cubierto por el escenario 26 | — |
| 31 | U | `quoting/infrastructure/http/dto/quote-item.request.dto.spec.ts` › componentes › rechaza números ≤ 0 o con 3 decimales; en integración queda `painting.liters` para probar el cableado del 400 | ✅ |
| 32 | U | `quoting/infrastructure/http/dto/quote-item.request.dto.spec.ts` › componentes › rechaza textos con más de N caracteres (componentes y pieza) | ✅ |
| 33 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › proveedores › rechaza un proveedor de otro tipo o dado de baja · I: `test/modules/quoting/register-quote-item.int.spec.ts` › responde 400 si el proveedor del repuesto es de otro tipo | ✅ |
| 34 | U | `files/core/domain/entities/stored-file.entity.spec.ts` › linkToPart › rechaza el archivo de otra solicitud (regla de la entidad) | ✅ |
| 35 | U | `files/core/domain/entities/stored-file.entity.spec.ts` › linkToPart › rechaza el archivo que ya es de otra pieza; `link-files-to-part.use-case.spec.ts` › rechaza el pedido entero; en integración, `test/modules/quoting/register-quote-item.int.spec.ts` › responde 409 FILE_BELONGS_TO_OTHER_PART | ✅ |
| 36 | U | `files/core/application/use-cases/link-files-to-part.use-case.spec.ts` › asocia a la pieza los archivos sin pieza y los guarda | ✅ |
| 37 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › create › ítem solo con material | ✅ |
| 38 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › price › lote una vez y por unidad por la cantidad | ✅ |
| 39 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › price › pintura y repuestos | ✅ |
| 40 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › price › redondea y absorbe los centavos | ✅ |
| 41 | → | cubierto por el escenario 1 (forma exacta del recurso con `Object.keys().sort()`); los importes del ejemplo, en `quote-item.entity.spec.ts` › calcula el ejemplo completo del contrato | — |
| 42 | → | cubierto por el escenario 1: el ítem guarda su propio costo hora y `quoting` no escribe el catálogo (no tiene puerto de escritura sobre él) | — |
| 43 | U | `quoting/core/domain/entities/quotation.entity.spec.ts` › pricingOf y totals › descuento general a cada ítem | ✅ |
| 44 | U | `quoting/core/domain/entities/quotation.entity.spec.ts` › registerItem() › crea el ítem y lo deja al final; `quote-item.entity.spec.ts` › create › numera los componentes desde 1 | ✅ |
| 45 | → | cubierto por los rechazos de integración del escenario 1 (409 y 404), que comparan la base antes y después | — |
| 46 | U | `quoting/infrastructure/http/dto/quote-item.request.dto.spec.ts` › datos del ítem › rechaza un tipo de ítem distinto de pieza individual | ✅ |
| 47 | → | cubierto por el escenario 20 (description ausente, vacía o > 300) | — |
| 48 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() con plano › exige el nombre | ✅ |
| 49 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() con plano › exige el número de plano | ✅ |
| 50 | U | `quoting/core/domain/entities/quotation.entity.spec.ts` › registerItem › solo en DRAFT; en integración, `test/modules/quoting/register-quote-item.int.spec.ts` › conflictos y rechazos de negocio › responde 409 QUOTATION_NOT_DRAFT | ✅ |
| 51 | U | `quoting/core/application/use-cases/register-quote-item.use-case.spec.ts` › rechaza una cotización inexistente | ✅ |
| 52 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › responde 400 INVALID_PATH_PARAMETER si el quotationId no es un entero (la `ParseIntegerPathPipe` es la misma de todas las rutas) | ✅ |
| 53 | → | cubierto por `test/modules/identity/authorization.int.spec.ts` (401 en todas las rutas registradas) | — |
| 54 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › responde 403 con la sesión de un rol sin permiso (solo `EC` tiene `quote:manage`) | ✅ |
| 55 | U | `customers/core/domain/value-objects/part-key.vo.spec.ts` › of() (la normalización la usa `find-parts-by-drawing.use-case.spec.ts`) | ✅ |
| 56 | I | `test/modules/quoting/search-parts.int.spec.ts` › búsqueda por plano › cuenta las cotizaciones emitidas con la pieza y no las del borrador | ✅ |
| 57 | I | `test/modules/quoting/search-parts.int.spec.ts` › búsqueda por plano › cuenta las cotizaciones emitidas con la pieza y no las del borrador | ✅ |
| 58 | I | `test/modules/quoting/search-parts.int.spec.ts` › búsqueda por plano › devuelve la pieza exacta y las otras revisiones del plano, con la forma exacta | ✅ |
| 59 | U | `customers/core/application/use-cases/find-parts-by-drawing.use-case.spec.ts` › separa la pieza y sus variantes de las otras revisiones | ✅ |
| 60 | → | cubierto por el escenario 58 y por `find-parts-by-drawing.use-case.spec.ts` › no muestra piezas de otra fábrica (sin coincidencias, las dos listas salen vacías) | — |
| 61 | U | `customers/core/application/use-cases/find-parts-by-drawing.use-case.spec.ts` › no muestra piezas de otra fábrica | ✅ |
| 62 | U | `customers/core/application/use-cases/find-parts-by-drawing.use-case.spec.ts` › sin revisión busca la pieza sin revisión | ✅ |
| 63 | U | `quoting/infrastructure/http/dto/search-factory-parts.request.dto.spec.ts` › rechaza drawingNumber ausente, vacío o largo y revision larga; en integración queda el 400 sin drawingNumber | ✅ |
| 64 | I | `test/modules/quoting/search-parts.int.spec.ts` › rechazos › responde 404 FACTORY_NOT_FOUND y responde 403 con la sesión de un rol sin permiso; el 400 por falta de `drawingNumber` en el mismo bloque; el `factoryId` no entero lo cubre la `ParseIntegerPathPipe` (escenario 52) | ✅ |
| 65 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts/without-drawing › lista las piezas sin plano por código interno y propone el siguiente código | ✅ |
| 66 | U | `customers/core/application/use-cases/list-parts-without-drawing.use-case.spec.ts` (404 de fábrica); la ruta, el 401 y el 403 son los del escenario 64 y de `authorization.int.spec.ts` | ✅ |
| 67 | I | `test/modules/quoting/modify-quote-item.int.spec.ts` › rechazos › it.each type o part enviados | ✅ |
| 68 | I | `test/modules/quoting/modify-quote-item.int.spec.ts` › rechazos › responde 400 con details sobre body si el cuerpo está vacío | ✅ |
| 69 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › modify › recalcula por unidad con la cantidad nueva · I: `test/modules/quoting/modify-quote-item.int.spec.ts` › cambia la cantidad y recalcula los costos por unidad, no los de lote | ✅ |
| 70 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › modify › modifica, elimina y agrega componentes sin reutilizar números · I: `test/modules/quoting/modify-quote-item.int.spec.ts` › reemplaza la lista de procesos propios sin reutilizar el número eliminado | ✅ |
| 71 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › modify › rechaza un número que no es del ítem | ✅ |
| 72 | U | `quoting/infrastructure/http/dto/quote-item.request.dto.spec.ts` › ModifyQuoteItemRequestDto › rechaza quitar el material con null | ✅ |
| 73 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › modify › modifica solo los campos del material que llegan | ✅ |
| 74 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › modify › quita la pintura con null | ✅ |
| 75 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › modify › reemplaza la lista completa de archivos · I: `test/modules/quoting/modify-quote-item.int.spec.ts` › reemplaza la lista completa de archivos y los asocia a la pieza | ✅ |
| 76 | → | cubierto por el escenario 35 (regla de `files`; el PATCH usa el mismo caso de uso) | — |
| 77 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › modify › no aplica nada si un cambio es inválido; el DTO lo rechaza antes en `quote-item.request.dto.spec.ts` | ✅ |
| 78 | U | `quoting/core/application/use-cases/modify-quote-item.use-case.spec.ts` › rechaza un ítem que no es de la cotización; en integración, `test/modules/quoting/modify-quote-item.int.spec.ts` › rechazos › responde 404 QUOTATION_ITEM_NOT_FOUND | ✅ |
| 79 | U | `quoting/core/application/use-cases/modify-quote-item.use-case.spec.ts` › rechaza una cotización inexistente / que no es un borrador | ✅ |
| 80 | → | cubierto por el escenario 52 (misma `ParseIntegerPathPipe`: `parse-integer-path.pipe.spec.ts`), por `authorization.int.spec.ts` (401) y por el 403 de integración del escenario 54 | — |
| 81 | I | `test/modules/quoting/remove-quote-item.int.spec.ts` › eliminación › elimina el ítem y su pieza única, y deja sin pieza a los archivos | ✅ |
| 82 | I | `test/modules/quoting/remove-quote-item.int.spec.ts` › eliminación › conserva la pieza si figura en un ítem de otra cotización | ✅ |
| 83 | I | `test/modules/quoting/remove-quote-item.int.spec.ts` › eliminación › renumera los demás ítems, recalcula los totales y conserva las condiciones comerciales | ✅ |
| 84 | U | `quoting/core/application/use-cases/remove-quote-item.use-case.spec.ts` › rechaza un ítem ajeno, una cotización inexistente o no borrador; en integración, `test/modules/quoting/remove-quote-item.int.spec.ts` › rechazos (404 y 409) | ✅ |
| 85 | → | cubierto por el escenario 52 (`ParseIntegerPathPipe`), `authorization.int.spec.ts` (401) y el 403 del escenario 54 | — |
| 86 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › referencias inexistentes › it.each 404 por recurso (material, proveedor, pieza, archivo) | ✅ |
| 87 | → | cubierto por el escenario 86 (it.each de referencias inexistentes en POST) | — |
| 88 | → | cubierto por el escenario 86 | — |
| 89 | → | cubierto por el escenario 86 | — |
| 90 | → | cubierto por el escenario 86 | — |
| 91 | U | `files/core/application/use-cases/link-files-to-part.use-case.spec.ts` › rechaza el archivo inexistente y no guarda nada (en integración, cubierto por el 86) | ✅ |
| 92 | U | `quoting/core/application/use-cases/modify-quote-item.use-case.spec.ts` › rechaza el material, tipo de proceso o proveedor inexistente | ✅ |
| 93 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › modify › pintura incompleta sin pintura previa | ✅ |
| 94 | U | `quoting/core/domain/entities/quote-item.entity.spec.ts` › modify › pintura incompleta con pintura previa | ✅ |
| 95 | → | cubierto por el escenario 25 (mismo DTO de `material` en el alta y en el PATCH) | — |
| 96 | U | `customers/core/domain/entities/part.entity.spec.ts` › register() NEW_WITHOUT_DRAWING › nombre repetido | ✅ |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

- Archivos: el puerto `FileStoragePort` (subsistema `files`, `core/domain/ports/file-storage.port.ts`) con la firma `signedReadUrl(key: string, ttlSeconds: number): Promise<string>`; los tests de integración lo reemplazan por un fake que devuelve `https://files.test/<key>`.
- Los datos de base (cotización, archivos de la solicitud, piezas, material, proveedores, tipos de proceso) se siembran con Prisma en `test/shared/factories/` (existen `quotation`, `material`, `supplier`, `process-type`, `factory`, `manager`; faltan `file` y `part`, que crea el autor-tests).
- Rutas: `POST/PATCH/DELETE /quotations/:quotationId/items[/:itemId]`, `GET /factories/:factoryId/parts[/without-drawing]` y `GET /quotations/:quotationId` (lo usa el test de eliminar para verificar la renumeración).

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~44 escenarios ubicados (varios en el mismo spec) | 164 `it` / `it.each` en 29 specs (con las filas de DTO, mapper y filtro) |
| Integración | ~37 escenarios ubicados (con `it.each`, menos `it`) | 29 `it` / `it.each` en 5 archivos de `test/modules/quoting` (131 tests ejecutados antes del recorte, 33 después) |

## Revisión manual

- Redondeo y cálculo del ejemplo 41 contra el contrato (4600-4602).
- `thumbnailUrl` real contra SeaweedFS (`make storage-up`): cargar un objeto a mano y verificar que la URL abre la miniatura.
- Unitario del adaptador `S3FileStorage` con credenciales y fecha fijas: `files/infrastructure/external/s3-file-storage.adapter.spec.ts` (sin escenario propio; cubre el contrato D-84).
- Unitarios sin escenario propio, de piezas que pide el diseño: `technical-catalog/…/get-material-by-id.use-case.spec.ts`, `supplier/…/find-suppliers-by-ids.use-case.spec.ts`, `quoting/…/business-days.vo.spec.ts` (RN30) y la proyección del vencimiento en `get-quotation-detail.use-case.spec.ts`.
