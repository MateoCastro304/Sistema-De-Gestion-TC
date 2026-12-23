# Plan de tests — HU-16 Consultar Historial de Cotizaciones de una Pieza

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

Rutas (bajo `backend/`):

- **E** `src/subsystems/customers/core/domain/entities/part.entity.spec.ts`
- **L** `src/subsystems/customers/core/application/use-cases/list-parts-without-drawing.use-case.spec.ts`
- **A** `src/subsystems/quoting/core/domain/value-objects/part-appearance.vo.spec.ts`
- **H** `src/subsystems/quoting/core/domain/value-objects/part-history.vo.spec.ts`
- **UC** `src/subsystems/quoting/core/application/use-cases/get-part-quotation-history.use-case.spec.ts`
- **INT** `test/modules/quoting/part-quotation-history.int.spec.ts`

**E** prueba la comparación del código interno que usan los escenarios 11 y 18.

## Escenario → test

Cada escenario va **una sola vez**, en el nivel más bajo que lo puede demostrar (`rules/backend-tests.md`).
Los `it` de INT los nombra el autor-tests.

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | INT › `GET /factories/:factoryId/parts/history` › historial del plano en la fábrica | ⏳ |
| 2 | U | UC › un grupo por pieza, con sus cotizaciones de la más reciente a la más antigua | ⏳ |
| 3 | I | INT › datos de cada cotización, con la forma exacta | ⏳ |
| 4 | U | A › `awarded` según el precio pactado del ítem de primer nivel | ⏳ |
| 5 | U | UC › `costDeviation` es siempre `null` | ⏳ |
| 6 | I | INT › solo cotizaciones emitidas, vencidas y no adjudicadas incluidas | ⏳ |
| 7 | → | `test/modules/quoting/get-quotation-detail.int.spec.ts` › `GET /quotations/:quotationId` › consulta › "para un EC devuelve el detalle completo…" | — |
| 8 | I | INT › `workOrderId` de la orden de trabajo del ítem, o `null` | ⏳ |
| 9 | → | `src/subsystems/customers/core/domain/value-objects/part-key.vo.spec.ts` › `of()` › "da la misma clave para %p…" (`it.each` con p450, P 450, P-450 ) | — |
| 10 | I | INT › no trae piezas ni cotizaciones de otra fábrica | ⏳ |
| 11 | U | L › con un código, trae la pieza sin plano de ese código | ⏳ |
| 12 | U | UC › sin piezas, `items` vacío; sin cotizaciones, grupos vacíos | ⏳ |
| 13 | — | sin test: sin endpoint propio, la precarga es del cliente (contrato 5348-5356) | — |
| 14 | — | sin test: navegación del cliente (contrato 5337-5338) | — |
| 15 | I | INT › permisos (`it.each` por rol: JT) | ⏳ |
| 16 | U | UC › reúne todas las revisiones y variantes del plano | ⏳ |
| 17 | U | UC › la variante y la revisión distinguen grupos | ⏳ |
| 18 | U | L › con un código, trae solo esa pieza | ⏳ |
| 19 | → | INT › solo cotizaciones emitidas, vencidas y no adjudicadas incluidas (escenario 6) | — |
| 20 | U | UC › `awarded` y `workOrderId` son por ítem en una adjudicación parcial | ⏳ |
| 21 | → | `test/modules/quoting/delete-quotation.int.spec.ts` › "elimina las piezas que solo figuraban en la cotización y conserva las compartidas" (RN47) | — |
| 22 | U | UC › una pieza solo en borradores va con `quotations: []` | ⏳ |
| 23 | I | INT › estados emitidos (`it.each`: `QUOTED`) | ⏳ |
| 24 | I | INT › estados emitidos (`it.each`: `EXPIRED`) | ⏳ |
| 25 | I | INT › estados emitidos (`it.each`: `AWARDED`) | ⏳ |
| 26 | I | INT › estados emitidos (`it.each`: `PARTIALLY_AWARDED`) | ⏳ |
| 27 | I | INT › permisos (`EC` solo y con otros roles) | ⏳ |
| 28 | I | INT › permisos (`it.each`: `ERP`) | ⏳ |
| 29 | I | INT › permisos (`it.each`: `AT`) | ⏳ |
| 30 | I | INT › permisos (`it.each`: `ER`) | ⏳ |
| 31 | I | INT › permisos (`it.each`: `AS`) | ⏳ |
| 32 | I | INT › sesión: `401` | ⏳ |
| 33 | I | INT › validación: sin `drawing` | ⏳ |
| 34 | I | INT › validación: 61 caracteres | ⏳ |
| 35 | I | INT › validación: 60 caracteres se aceptan | ⏳ |
| 36 | I | INT › validación: parámetro no declarado | ⏳ |
| 37 | I | INT › validación: `factoryId` no entero | ⏳ |
| 38 | I | INT › fábrica inexistente `404` | ⏳ |
| 39 | I | INT › compara el plano completo, no parcial | ⏳ |
| 40 | → | `src/subsystems/customers/core/domain/value-objects/part-key.vo.spec.ts` › `of()` › "ignora acentos y mayúsculas" | — |
| 41 | U | H › orden por revisión y variante, vacías primero | ⏳ |
| 42 | U | A › componente: cantidad efectiva, sin precio, posición del ítem de primer nivel | ⏳ |
| 43 | I | INT › componente de un conjunto adjudicado: `awarded` y OT del conjunto | ⏳ |
| 44 | → | INT › datos de cada cotización, con la forma exacta (escenario 3) | — |
| 45 | → | INT › historial del plano en la fábrica (escenario 1) | — |
| 46 | U | UC › una fila por aparición | ⏳ |
| 47 | U | A › desempate por número de solicitud y de orden | ⏳ |
| 48 | U | A › dentro de una cotización, por posición del ítem de primer nivel | ⏳ |
| 49 | U | UC › una `QUOTED` vencida se informa con su estado guardado | ⏳ |
| 50 | I | INT › `notes` son las de la cotización, no las de la orden de compra | ⏳ |
| 51 | I | INT › validación: `drawing` con solo espacios o guiones | ⏳ |
| 52 | I | INT › validación: ese `drawing` con fábrica inexistente responde `400` | ⏳ |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

Ningún puerto externo nuevo. Se reutiliza `FILE_STORAGE_OVERRIDE` (`test/shared/factories/file.factory.ts`),
como en `search-parts.int.spec.ts`.

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias (escenarios) | 16 | |
| Integración (escenarios) | 27 | |

Sin test nuevo: 2 (13, 14). Ya cubiertos: 7 (7, 9, 19, 21, 40, 44, 45). La proporción queda lejos del 70/30
porque casi todos los de integración son estados, sesión, roles y validaciones HTTP.

## Revisión manual

- Volver desde el detalle o desde el historial sin perder lo cargado (escenarios 7, 13 y 14): es del frontend.
