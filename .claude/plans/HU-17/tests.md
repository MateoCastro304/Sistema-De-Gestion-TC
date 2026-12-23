# Plan de tests — HU-17 Registrar Ítem a partir de Cotización Anterior

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

## Escenario → test

Archivo de integración nuevo: `backend/test/modules/quoting/quote-item-as-base.int.spec.ts` (GET base y POST con baja).
Unitarios: `quote-item.entity.spec.ts`, `register-quote-item.use-case.spec.ts`, `get-quotation-detail.use-case.spec.ts`,
`material.entity.spec.ts`.

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | `quote-item-as-base.int.spec.ts` › `GET /quotations/:id como base` › devuelve el desglose del ítem (sin `components`: ver 4) | ⏳ |
| 2 | I | `quote-item-as-base.int.spec.ts` › `POST` › la pieza es la que se cotiza (rev B), no la de la base | ⏳ |
| 3 | → | ya cubierto por el 2 (misma regla con otra variante; mismo camino de código) | — |
| 4 | — | sin test: los componentes no existen en el backend; los entrega HU-14.2 (CU-14.2). Se prueba cuando esa HU se implemente | — |
| 5 | — | sin test: ídem 4 (`effectiveQuantity` es de HU-14.2, RN46) | — |
| 6 | I | `quote-item-as-base.int.spec.ts` › `GET` › `hourlyRate` 20.000 tal como se cotizó, con el catálogo en 25.000 | ⏳ |
| 7 | → | ya cubierto por `register-quote-item.int.spec.ts` › registro (el POST guarda las tarifas enviadas) y el 6 | — |
| 8 | U | `quote-item.entity.spec.ts` › costos › lote 15.000 + 10 × 10.000 = 115.000 | ⏳ |
| 9 | → | ya cubierto por `register-quote-item-validation.int.spec.ts` › 400 con la ruta anidada (quantity / deliveryDays); si no incluye ambos mensajes, el autor-tests lo completa | — |
| 10 | I | `quote-item-as-base.int.spec.ts` › `POST` ítem modificado y `GET` de la base idéntica | ⏳ |
| 11 | → | ya cubierto por `get-quotation-detail.int.spec.ts` (forma exacta del recurso: no trae costos reales); la API no tiene esos datos | — |
| 12 | — | sin test: fuera de alcance de HU-17 (lo resuelve HU-16, `parts/history`) | — |
| 13 | — | sin test: comportamiento de interfaz | — |
| 14 | — | sin test: del cliente, no llama a la API | — |
| 15 | — | sin test: del cliente, no llama a la API | — |
| 16 | U | `get-quotation-detail.use-case.spec.ts` › `material.active` false | ⏳ |
| 16 | I | `quote-item-as-base.int.spec.ts` › `GET` › `material.active` false con material dado de baja | ⏳ |
| 17 | U | `get-quotation-detail.use-case.spec.ts` › `supplier.active` false en material, tercerizado, pintura y repuesto | ⏳ |
| 17 | I | `quote-item-as-base.int.spec.ts` › `GET` › `supplier.active` en las 4 partidas | ⏳ |
| 18 | U | `quote-item.entity.spec.ts` › proveedor dado de baja → `QuotingValidationError` sobre su campo | → ya cubierto si existe; si no, se agrega |
| 18 | I | `quote-item-as-base.int.spec.ts` › `POST` › 400 sobre `spareParts[0].supplierId` (sin comparar `message`) | ⏳ |
| 19 | U | `quote-item.entity.spec.ts` › material dado de baja → 400 sobre `materialId` | ⏳ |
| 19 | I | `quote-item-as-base.int.spec.ts` › `POST` › 400 por material dado de baja, no `404`, no registra nada (sin comparar `message`) | ⏳ |
| 20 | → | ya cubierto por `get-quotation-detail.int.spec.ts` (`currency` y `exchangeRate` en el recurso) | — |
| 21 | — | sin test: del cliente | — |
| 22 | — | sin test: del cliente | — |
| 23 | → | ya cubierto por el 2 y por `register-quote-item.int.spec.ts` (forma exacta: sin campo de base) | — |
| 24 | → | ya cubierto por `register-quote-item-validation.int.spec.ts` › 403 | — |
| 25 | → | ya cubierto por `get-quotation-detail.int.spec.ts` (versión `ERP` sin desglose); se agrega que tampoco trae `active` en el 17 (I) | — |
| 26 | → | ya cubierto por `quotation-guards.int.spec.ts` / `get-quotation-detail.int.spec.ts` (403) | — |
| 27 | → | ya cubierto por `quotation-guards.int.spec.ts` (401) | — |
| 28 | → | ya cubierto por `get-quotation-detail.int.spec.ts` (404) | — |
| 29 | → | ya cubierto por `register-quote-item-validation.int.spec.ts` (INVALID_PATH_PARAMETER) y `get-quotation-detail.int.spec.ts` | — |
| 30 | → | ya cubierto por `register-quote-item.int.spec.ts` › referencias inexistentes | — |
| 31 | → | ya cubierto por `register-quote-item.int.spec.ts:268` (409 QUOTATION_NOT_DRAFT) | — |
| 32 | → | ya cubierto por `register-quote-item.int.spec.ts:296` (referencias inexistentes) | — |
| 33 | → | ya cubierto por `quote-item.entity.spec.ts` y `register-quote-item-validation.int.spec.ts` | — |
| 34 | → | ya cubierto por `quote-item.entity.spec.ts` (ITEM_WITHOUT_COST) | — |
| 35 | — | sin test: ASSEMBLY/REPAIR no existen en el backend; los entrega HU-14.2 | — |
| 36 | — | sin test: ídem 35 (componentes, HU-14.2) | — |
| 37 | → | ya cubierto por `register-quote-item.int.spec.ts:278` (400 proveedor de otro tipo) | — |

Las filas "→" se verifican en el paso 6 (el autor-tests confirma la cita y completa lo que falte). Niveles: **U**
unitario · **I** integración · **—** sin test, con motivo · **→** ya cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

Ninguno nuevo: `CatalogDirectory` ya se arma sobre los casos de uso reales. Hace falta poder dar de baja un
material y un proveedor en el harness (si no hay helper, el autor-tests lo pide con la cita).

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | 6 | |
| Integración | 8 | |

## Revisión manual

- Los escenarios 4, 5, 35 y 36 (componentes) quedan pendientes hasta HU-14.2.
- `field` y `message` del 400 por material y proveedor dados de baja: definición contractual pendiente.
