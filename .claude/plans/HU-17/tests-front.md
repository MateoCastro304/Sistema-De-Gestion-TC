# Plan de tests del front — HU-17 Registrar Ítem a partir de Cotización Anterior

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

> 2026-12-27: remapeado a los 37 escenarios de `escenarios.md` del back (traído de `develop`). Reemplaza el
> mapeo preliminar de 29 escenarios.

## Escenario → test

Archivo: `e2e/quotations/item-base/item-base.e2e.spec.ts` › `[DTC-5][CU-17] Registrar ítem a partir de cotización anterior`.

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | item-base › "Usar como base" precarga material, procesos propios, tercerizados, pintura y repuestos, y se pueden modificar | ✅ |
| 2 | E2E | item-base › base de otra revisión: el ítem confirmado queda con la pieza que se cotiza | ✅ |
| 3 | E2E | item-base › base de otra variante del mismo plano: el ítem queda con la pieza que se cotiza | ✅ |
| 4 | E2E | item-base › un conjunto precarga sus componentes en todos los niveles con su cantidad por conjunto | ✅ |
| 5 | E2E | ídem 4 › las cantidades efectivas se recalculan con la cantidad del ítem nuevo | ✅ |
| 6 | E2E | ídem 1 › el costo hora precargado es el cotizado (20.000), no el del catálogo | ✅ |
| 7 | E2E | ídem 2 › el ítem confirmado queda con el costo hora cotizado | ✅ |
| 8 | E2E | item-base › con cantidad 10 el costo total es 15.000 + 10 × 10.000 = 115.000 | ✅ |
| 9 | E2E | item-base › cantidad y plazo quedan vacíos y son obligatorios para avanzar | ✅ |
| 10 | E2E | item-base › lo modificado queda en el ítem nuevo y la cotización base sigue igual | ✅ |
| 11 | — | sin test en el navegador: el recurso cotización no trae costos reales, compras ni desvíos (contrato L5364-5365); la pantalla no tiene qué copiar de más | — |
| 12 | → | fuera de alcance de HU-17 (resolución 5): lo cubre `e2e/quotations/part-history/part-history.e2e.spec.ts` (HU-16) | — |
| 13 | E2E | item-base › desde el historial, "Usar como base" vuelve a la carga del ítem con los datos precargados | ✅ |
| 14 | E2E | item-base › "Quitar la base" deja el ítem sin datos precargados | ✅ |
| 15 | E2E | item-base › cancelar un ítem precargado pregunta y no registra nada | ✅ |
| 16 | E2E | item-base › material dado de baja: lo señala y no deja confirmar hasta elegir otro | ✅ |
| 17 | E2E | ídem 16 › proveedor dado de baja de un tercerizado: lo señala (pintura y repuestos: decisión del desarrollador, como el prototipo, solo material y tercerizados) | ✅ |
| 18 | — | sin test en el navegador: la pantalla no deja confirmar con un proveedor dado de baja de la base (esc. 16-17); en pintura o repuestos el `400` se muestra en su campo como cualquier rechazo (ya cubierto en HU-14.1) | — |
| 19 | — | sin test en el navegador: la pantalla no deja confirmar con un material dado de baja (esc. 16); el `field` y el `message` del contrato siguen pendientes | — |
| 20 | E2E | item-base › base en dólares en una cotización en pesos: indica la moneda y el dólar de la base | ✅ |
| 21 | E2E | ídem 20 › avisa que los importes no están convertidos | ✅ |
| 22 | E2E | ídem 1 y 8 › avisos de revisar los importes y los costos de lote | ✅ |
| 23 | → | ídem 2: el ítem confirmado es un ítem más del borrador, sin referencia a la base | — |
| 24 | → | acceso a la carga del ítem solo `EC`: `e2e/quotations/items/items.e2e.spec.ts` (HU-14.1) | — |
| 25 | — | sin test en el navegador: el ERP no llega a la carga del ítem | — |
| 26 | → | ídem 24 | — |
| 27 | → | `e2e/auth/session.e2e.spec.ts` (sin sesión, a iniciar sesión) | — |
| 28 | — | sin test en el navegador: la base sale del historial, que solo trae cotizaciones existentes | — |
| 29 | — | sin test en el navegador: los ids salen del historial, nunca de algo que escribe el usuario | — |
| 30 | — | ídem 28, para el `POST` | — |
| 31 | → | `QUOTATION_NOT_DRAFT`: `e2e/quotations/items/items.e2e.spec.ts` (HU-14.1) | — |
| 32 | — | sin test en el navegador: los ids salen de los catálogos y del historial | — |
| 33 | → | material obligatorio: `e2e/quotations/items/items.e2e.spec.ts` (HU-14.1) | — |
| 34 | → | `ITEM_WITHOUT_COST`: `e2e/quotations/items/items.e2e.spec.ts` (HU-14.1) | — |
| 35 | → | `ASSEMBLY_WITHOUT_COMPONENTS`: `e2e/quotations/assembly-components/assembly-components.e2e.spec.ts` (HU-14.2) | — |
| 36 | → | error de un componente: `e2e/quotations/assembly-components/assembly-components.e2e.spec.ts` (HU-14.2) | — |
| 37 | → | proveedor de otro tipo: `e2e/quotations/items/items.e2e.spec.ts` (HU-14.1) | — |

Las citas `→` de HU-14.1 y HU-14.2 las confirma el autor-e2e al escribir los tests (si no existen, lo informa).

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/item-base/item-base.e2e.spec.ts`
- Etiqueta: `@sprint4` · Jira: `DTC-5` · CU: `CU-17`
- Mocks de la feature: `frontend/src/features/quotations/api/quotations.db.ts` (COT-117-2 a COT-117-5, borrador COT-120-2),
  `frontend/src/features/parts/api/parts.db.ts` (P-710 rev. A, rev. B, variante "Con chavetero", P-711, P-712),
  `frontend/src/features/parts/api/parts.mocks.ts` (historial)
- Usuarios de prueba por rol: `EC` → `fpaz` (`e2e/support/session.ts`)
- Ruta nueva: ninguna. La carga del ítem es `/cotizar/borrador/:id/items/nuevo`; el historial, el mismo con `?historial=<plano>`
- Textos: los de `BASE_TEXTS` (`frontend/src/features/quotations/utils/itemBase.ts`) y los del prototipo.

## Faltan en los mocks

- A completar cuando se escriban los E2E.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 12 (escenarios agrupados) | |
| Escenarios sin test (—) | 10 | |

## Revisión manual

- El aviso, la marca "Precargado de…" y los estilos contra el prototipo.
