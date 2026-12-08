# Plan de tests — HU-14.1 Registrar Ítem de Cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

## Escenario → test

Rutas de unitarios bajo `backend/src/subsystems/`; las de integración bajo `backend/`. Los escenarios con `it.each` se agrupan en un solo test parametrizado.

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › POST › pieza nueva con plano y archivos, sin principal | ⏳ |
| 2 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › POST › ítem sin documentIds | ⏳ |
| 3 | → | cubierto por el escenario 2 (mismo comportamiento: lista vacía) en `register-quote-item.use-case.spec.ts › sin archivos` | — |
| 4 | U | `customers/core/domain/entities/part.spec.ts` › register() con plano › sin revisión | ✅ |
| 5 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › POST › EXISTING vincula la pieza sin crear otra | ⏳ |
| 6 | U | `customers/core/domain/entities/part.spec.ts` › register() NEW_REVISION › otra revisión del mismo plano | ✅ |
| 7 | U | `customers/core/domain/entities/part.spec.ts` › register() NEW_REVISION › equivale a NEW | ✅ |
| 8 | U | `customers/core/domain/entities/part.spec.ts` › register() NEW_VARIANT › registra la variante | ✅ |
| 9 | U | `customers/core/domain/entities/part.spec.ts` › register() NEW_VARIANT › exige describir la variante | ✅ |
| 10 | U | `customers/core/domain/entities/part.spec.ts` › register() NEW_VARIANT › sin pieza con ese plano y revisión | ✅ |
| 11 | U | `customers/core/domain/value-objects/part-key.vo.spec.ts` › of() reconoce p450, P 450 y "P-450 " | ✅ |
| 12 | U | `customers/core/domain/entities/part.spec.ts` › register() › pieza que ya existe (NEW, NEW_REVISION, NEW_VARIANT) | ✅ |
| 13 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › POST › PART_DRAWING_EXISTS (it.each con 11/12 para PART_ALREADY_EXISTS) | ⏳ |
| 14 | U | `customers/core/application/use-cases/register-part.use-case.spec.ts` › NEW en otra fábrica crea pieza nueva | ⏳ |
| 15 | U | `customers/core/application/use-cases/register-part.use-case.spec.ts` › EXISTING de otra fábrica | ⏳ |
| 16 | U | `customers/core/application/use-cases/register-part.use-case.spec.ts` › EXISTING pieza sin plano | ⏳ |
| 17 | U | `customers/core/domain/entities/part.spec.ts` › register() NEW_WITHOUT_DRAWING › código interno siguiente | ✅ |
| 18 | U | `customers/core/domain/entities/part.spec.ts` › register() NEW_WITHOUT_DRAWING › primer código | ✅ |
| 19 | U | `quoting/core/application/use-cases/register-quote-item.use-case.spec.ts` › permite la misma pieza en dos ítems | ✅ |
| 20 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › it.each campos obligatorios ausentes (quantity, deliveryDays, description, material) | ⏳ |
| 21 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › it.each quantity inválida | ⏳ |
| 22 | → | cubierto por el escenario 20 (it.each: deliveryDays ausente) | — |
| 23 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › it.each deliveryDays inválido | ⏳ |
| 24 | → | cubierto por el escenario 20 (it.each: material ausente) | — |
| 25 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › material como arreglo (la regla es de la forma del cuerpo: la valida el DTO) | ⏳ |
| 26 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › it.each componentes sin campo obligatorio (material, procesos, tercerizados, repuestos) | ⏳ |
| 27 | → | cubierto por el escenario 26 | — |
| 28 | → | cubierto por el escenario 26 | — |
| 29 | → | cubierto por el escenario 26 (caso painting); la regla de objeto completo en el 93 y 94 | — |
| 30 | → | cubierto por el escenario 26 | — |
| 31 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › it.each números ≤ 0 o con 3 decimales | ⏳ |
| 32 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › it.each largos máximos de textos | ⏳ |
| 33 | U | `quoting/core/domain/entities/quote-item.spec.ts` › proveedores › rechaza un proveedor de otro tipo o dado de baja (el caso de uso lo propaga: `register-quote-item.use-case.spec.ts`) | ✅ |
| 34 | U | `files/core/domain/entities/stored-file.spec.ts` › linkToPart › rechaza el archivo de otra solicitud (regla de la entidad) | ✅ |
| 35 | U | `files/core/domain/entities/stored-file.spec.ts` › linkToPart › rechaza el archivo que ya es de otra pieza; el caso de uso lo cubre en su spec › rechaza el pedido entero | ✅ |
| 36 | U | `files/core/application/use-cases/link-files-to-part.use-case.spec.ts` › asocia a la pieza los archivos sin pieza y los guarda | ✅ |
| 37 | U | `quoting/core/domain/entities/quote-item.spec.ts` › create › ítem solo con material | ✅ |
| 38 | U | `quoting/core/domain/entities/quote-item.spec.ts` › price › lote una vez y por unidad por la cantidad | ✅ |
| 39 | U | `quoting/core/domain/entities/quote-item.spec.ts` › price › pintura y repuestos | ✅ |
| 40 | U | `quoting/core/domain/entities/quote-item.spec.ts` › price › redondea y absorbe los centavos | ✅ |
| 41 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › POST › forma exacta del recurso y costos del ejemplo completo | ⏳ |
| 42 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › POST › hourlyRate propio no cambia el catálogo | ⏳ |
| 43 | U | `quoting/core/domain/entities/quotation.spec.ts` › pricingOf y totals › descuento general a cada ítem | ✅ |
| 44 | U | `quoting/core/domain/entities/quotation.spec.ts` › addItem › posición siguiente; QuoteItem.create › numeración desde 1 | ✅ |
| 45 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › POST › conflicto no deja pieza ni ítem (transacción) | ⏳ |
| 46 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › type distinto de SINGLE_PART | ⏳ |
| 47 | → | cubierto por el escenario 20 (description ausente, vacía o > 300) | — |
| 48 | U | `customers/core/domain/entities/part.spec.ts` › register() con plano › exige el nombre | ✅ |
| 49 | U | `customers/core/domain/entities/part.spec.ts` › register() con plano › exige el número de plano | ✅ |
| 50 | U | `quoting/core/domain/entities/quotation.spec.ts` › addItem › solo en DRAFT | ✅ |
| 51 | U | `quoting/core/application/use-cases/register-quote-item.use-case.spec.ts` › rechaza una cotización inexistente | ✅ |
| 52 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › it.each id de ruta inválido | ⏳ |
| 53 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › sin token | ⏳ |
| 54 | I | `test/modules/quoting/register-quote-item-validation.int.spec.ts` › POST › it.each roles no EC | ⏳ |
| 55 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts › normalización del plano (it.each) | ⏳ |
| 56 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts › issuedQuotationCount con emitidas | ⏳ |
| 57 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts › borradores no cuentan | ⏳ |
| 58 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts › otherVersions con otras revisiones | ⏳ |
| 59 | → | cubierto por el escenario 58 (otherVersions) y 56 (exactMatches) | — |
| 60 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts › plano inexistente | ⏳ |
| 61 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts › otra fábrica | ⏳ |
| 62 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts › pieza sin revisión | ⏳ |
| 63 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts › it.each parámetros inválidos | ⏳ |
| 64 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts › it.each id de fábrica, 401 y 403 | ⏳ |
| 65 | I | `test/modules/quoting/search-parts.int.spec.ts` › GET parts/without-drawing › lista y nextInternalCode | ⏳ |
| 66 | → | cubierto por el escenario 64 (mismas reglas de ruta y permisos) | — |
| 67 | I | `test/modules/quoting/modify-quote-item.int.spec.ts` › PATCH › type o part enviados | ⏳ |
| 68 | I | `test/modules/quoting/modify-quote-item.int.spec.ts` › PATCH › cuerpo vacío | ⏳ |
| 69 | U | `quoting/core/domain/entities/quote-item.spec.ts` › modify › recalcula por unidad con la cantidad nueva | ✅ |
| 70 | U | `quoting/core/domain/entities/quote-item.spec.ts` › modify › modifica, elimina y agrega componentes sin reutilizar números | ✅ |
| 71 | U | `quoting/core/domain/entities/quote-item.spec.ts` › modify › rechaza un número que no es del ítem | ✅ |
| 72 | I | `test/modules/quoting/modify-quote-item.int.spec.ts` › PATCH › material null | ⏳ |
| 73 | U | `quoting/core/domain/entities/quote-item.spec.ts` › modify › modifica solo los campos del material que llegan | ✅ |
| 74 | U | `quoting/core/domain/entities/quote-item.spec.ts` › modify › quita la pintura con null | ✅ |
| 75 | U | `quoting/core/domain/entities/quote-item.spec.ts` › modify › reemplaza la lista completa de archivos | ✅ |
| 76 | → | cubierto por el escenario 35 (regla de `files`; el PATCH usa el mismo caso de uso) | — |
| 77 | I | `test/modules/quoting/modify-quote-item.int.spec.ts` › PATCH › cambio inválido no aplica nada | ⏳ |
| 78 | U | `quoting/core/application/use-cases/modify-quote-item.use-case.spec.ts` › rechaza un ítem que no es de la cotización | ✅ |
| 79 | U | `quoting/core/application/use-cases/modify-quote-item.use-case.spec.ts` › rechaza una cotización inexistente / que no es un borrador | ✅ |
| 80 | I | `test/modules/quoting/modify-quote-item.int.spec.ts` › PATCH › it.each id inválido, 401 y 403 | ⏳ |
| 81 | I | `test/modules/quoting/remove-quote-item.int.spec.ts` › DELETE › elimina ítem y pieza única; archivos sin pieza | ⏳ |
| 82 | I | `test/modules/quoting/remove-quote-item.int.spec.ts` › DELETE › pieza compartida se conserva | ⏳ |
| 83 | I | `test/modules/quoting/remove-quote-item.int.spec.ts` › DELETE › renumera y recalcula | ⏳ |
| 84 | U | `quoting/core/application/use-cases/remove-quote-item.use-case.spec.ts` › rechaza un ítem ajeno, una cotización inexistente o no borrador | ✅ |
| 85 | I | `test/modules/quoting/remove-quote-item.int.spec.ts` › DELETE › it.each id inválido, 401 y 403 | ⏳ |
| 86 | I | `test/modules/quoting/register-quote-item.int.spec.ts` › POST › it.each 404 por recurso (representativo: MATERIAL_NOT_FOUND) | ⏳ |
| 87 | → | cubierto por el escenario 86 (it.each de referencias inexistentes en POST) | — |
| 88 | → | cubierto por el escenario 86 | — |
| 89 | → | cubierto por el escenario 86 | — |
| 90 | → | cubierto por el escenario 86 | — |
| 91 | U | `files/core/application/use-cases/link-files-to-part.use-case.spec.ts` › rechaza el archivo inexistente y no guarda nada (en integración, cubierto por el 86) | ✅ |
| 92 | U | `quoting/core/application/use-cases/modify-quote-item.use-case.spec.ts` › rechaza el material, tipo de proceso o proveedor inexistente | ✅ |
| 93 | U | `quoting/core/domain/entities/quote-item.spec.ts` › modify › pintura incompleta sin pintura previa | ✅ |
| 94 | U | `quoting/core/domain/entities/quote-item.spec.ts` › modify › pintura incompleta con pintura previa | ✅ |
| 95 | → | cubierto por el escenario 25 (mismo DTO de `material` en el alta y en el PATCH) | — |
| 96 | U | `customers/core/domain/entities/part.spec.ts` › register() NEW_WITHOUT_DRAWING › nombre repetido | ✅ |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

- Archivos: el puerto `FileStoragePort` (subsistema `files`, `core/domain/ports/file-storage.port.ts`) con la firma `signedReadUrl(key: string, ttlSeconds: number): Promise<string>`; los tests de integración lo reemplazan por un fake que devuelve `https://files.test/<key>`.
- Los datos de base (cotización, archivos de la solicitud, piezas, material, proveedores, tipos de proceso) se siembran con Prisma en `test/shared/factories/` (existen `quotation`, `material`, `supplier`, `process-type`, `factory`, `manager`; faltan `file` y `part`, que crea el autor-tests).
- Rutas: `POST/PATCH/DELETE /quotations/:quotationId/items[/:itemId]`, `GET /factories/:factoryId/parts[/without-drawing]` y `GET /quotations/:quotationId` (lo usa el test de eliminar para verificar la renumeración).

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~44 escenarios ubicados (varios en el mismo spec) | |
| Integración | ~37 escenarios ubicados (con `it.each`, menos `it`) | |

## Revisión manual

- Redondeo y cálculo del ejemplo 41 contra el contrato (4600-4602).
- `thumbnailUrl` real contra SeaweedFS (`make storage-up`): cargar un objeto a mano y verificar que la URL abre la miniatura.
- Unitario del adaptador `S3FileStorage` con credenciales y fecha fijas: `files/infrastructure/external/s3-file-storage.adapter.spec.ts` (sin escenario propio; cubre el contrato D-84).
- Unitarios sin escenario propio, de piezas que pide el diseño: `technical-catalog/…/get-material-by-id.use-case.spec.ts`, `supplier/…/find-suppliers-by-ids.use-case.spec.ts`, `quoting/…/business-days.vo.spec.ts` (RN30) y la proyección del vencimiento en `get-quotation-detail.use-case.spec.ts`.
