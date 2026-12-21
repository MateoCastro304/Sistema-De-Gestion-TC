# Plan de tests del front — HU-17 Registrar Ítem a partir de Cotización Anterior

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

> **Preliminar (2026-12-21).** Los E2E se escriben cuando HU-16 (DTC-4, historial de la pieza) esté en
> `develop`: la única entrada a la precarga es "Usar como base" del historial. Hasta entonces el plan es
> parcial (pasos 1 a 3 de `progreso-front.md`) y este archivo se revisa al retomar.

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `e2e/quotations/item-base/item-base.e2e.spec.ts` › `[DTC-5][CU-17] …` › precarga material, procesos, tercerizados, pintura y repuestos, y se pueden modificar | ⏳ (espera HU-16) |
| 2 | E2E | ídem › el ítem confirmado lleva la pieza que se cotiza, no la de la base (otra revisión) | ⏳ (espera HU-16) |
| 3 | E2E | ídem › un conjunto precarga sus componentes en todos los niveles y recalcula las cantidades efectivas | ⏳ (espera HU-16) |
| 4 | E2E | ídem › los importes se precargan tal como se cotizaron, con el aviso de revisarlos | ⏳ (espera HU-16) |
| 5 | E2E | ídem › cantidad y plazo vacíos; con cantidad 10 el costo total es 115.000 y avisa revisar los costos de lote | ⏳ (espera HU-16) |
| 6 | E2E | ídem › lo modificado queda en el ítem nuevo y la base sigue igual | ⏳ (espera HU-16) |
| 7 | — | sin test en el navegador: el recurso cotización no trae costos reales, compras ni desvíos (contrato 5365-5366); no hay nada que la pantalla pueda copiar de más | — |
| 8 | → | lo cubren los E2E de HU-16 (DTC-4): el historial no ofrece borradores ni otra fábrica | — |
| 9 | E2E | ídem › "Usar como base" en el historial vuelve a la carga del ítem con lo precargado | ⏳ (espera HU-16) |
| 10 | E2E | ídem › "Quitar la base" deja el ítem sin precarga y sin llamar a la API | ⏳ (espera HU-16) |
| 11 | E2E | ídem › cancelar un ítem precargado no registra nada | ⏳ (espera HU-16) |
| 12 | E2E | ídem › señala el material o proveedor dado de baja y no deja confirmar hasta elegir otro | ⏳ (espera HU-16) |
| 13 | E2E | ídem › base en otra moneda: indica la moneda y el dólar de la base y avisa que no están convertidos | ⏳ (espera HU-16) |
| 14 | — | sin test en el navegador: la pantalla no deja confirmar con un proveedor dado de baja (escenario 12), así que el `400` no se puede provocar desde ella | — |
| 15 | — | ídem 14, para el material; además el contrato no fija la respuesta (duda 3) | — |
| 16 | → | a confirmar al retomar: cantidad y plazo obligatorios, en `e2e/quotations/items/items.e2e.spec.ts` (HU-14.1) | — |
| 17 | → | a confirmar al retomar: `QUOTATION_NOT_DRAFT`, en `e2e/quotations/items/items.e2e.spec.ts` (HU-14.1) | — |
| 18 | → | a confirmar al retomar: `ITEM_WITHOUT_COST`, en `e2e/quotations/items/items.e2e.spec.ts` (HU-14.1) | — |
| 19 | → | a confirmar al retomar: `ASSEMBLY_WITHOUT_COMPONENTS`, en `e2e/quotations/assembly-components/assembly-components.e2e.spec.ts` (HU-14.2) | — |
| 20 | — | sin test en el navegador: la base solo se elige desde el historial, que trae cotizaciones existentes | — |
| 21 | → | lo cubren los E2E de HU-16 (historial) | — |
| 22 | → | lo cubren los E2E de HU-16 (historial) | — |
| 23 | — | sin test en el navegador: los ids salen del historial, nunca de algo que escribe el usuario | — |
| 24 | → | lo cubren los E2E de HU-16 (acceso al historial) | — |
| 25 | → | a confirmar al retomar: la carga del ítem ya es solo del `EC`, en `e2e/quotations/items/items.e2e.spec.ts` | — |
| 26 | — | sin test en el navegador: el ERP no llega a la carga del ítem | — |
| 27 | → | lo cubre `e2e/auth/session.e2e.spec.ts` (sin sesión, a iniciar sesión) | — |
| 28 | → | lo cubren los E2E de HU-16 (filas de componente en el historial) | — |
| 29 | → | lo cubren los E2E de HU-16 (historial vacío) | — |

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/item-base/item-base.e2e.spec.ts`
- Etiqueta: `@sprint4` · Jira: `DTC-5` · CU: `CU-17`
- Mocks de la feature: `frontend/src/features/quotations/api/quotations.db.ts`, `quotations.mocks.ts` (más los del historial de HU-16)
- Usuarios de prueba por rol: a completar al retomar (`EC` de `e2e/support/session.ts`)
- Ruta nueva: ninguna (la carga del ítem ya existe: `/cotizar/borrador/:id/items/nuevo`)

## Faltan en los mocks

- A completar cuando se escriban los E2E.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 11 | |
| Escenarios sin test (—) | 7 | |

## Revisión manual

- Hasta que exista HU-16, la precarga solo se ve por código: no hay forma de llegar a ella desde la pantalla.
