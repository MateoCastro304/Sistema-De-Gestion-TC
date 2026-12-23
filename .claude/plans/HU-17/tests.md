# Plan de tests — HU-17 Registrar Ítem a partir de Cotización Anterior

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

## Escenario → test

Archivo de integración nuevo: `backend/test/modules/quoting/quote-item-as-base.int.spec.ts` (GET base y POST con baja).
Unitarios: `quote-item.entity.spec.ts`, `register-quote-item.use-case.spec.ts`, `get-quotation-detail.use-case.spec.ts`,
`material.entity.spec.ts`.

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | `quote-item-as-base.int.spec.ts` › `GET … como base` › `material.active` y `supplier.active` en las cuatro partidas, con la forma exacta de cada partida. Sin comparar las claves del ítem completo: no trae `components` (limitación conocida, dependiente de HU-14.2, ver Revisión manual) | ✅ |
| 2 | I | `quote-item-as-base.int.spec.ts` › `POST` › la pieza es la que se cotiza (rev B), no la de la base | ✅ |
| 3 | → | ya cubierto por el 2 (misma regla con otra variante; mismo camino de código) | — |
| 4 | — | sin test: los componentes no existen en el backend; los entrega HU-14.2 (CU-14.2). Se prueba cuando esa HU se implemente | — |
| 5 | — | sin test: ídem 4 (`effectiveQuantity` es de HU-14.2, RN46) | — |
| 6 | I | `quote-item-as-base.int.spec.ts` › `GET` › `hourlyRate` 20.000 tal como se cotizó, con el catálogo en 25.000 | ✅ |
| 7 | → | ya cubierto por `quote-item-as-base.int.spec.ts` › `POST` (el ítem conserva `hourlyRate` 20.000) y › `GET` (precio hora tal como se cotizó); el test de registro de `register-quote-item.int.spec.ts` no mira `hourlyRate` | — |
| 8 | → | ya cubierto por `quote-item.entity.spec.ts:202` (`batchCost` 15000, `unitCost` 10000, `totalCost` 115000) | — |
| 9 | → | ya cubierto por `quote-item-as-base.int.spec.ts` › `POST` › 400 con `quantity` y `deliveryDays` juntos (`register-quote-item-validation.int.spec.ts:34` usa `painting.liters`, no este caso) | — |
| 10 | I | `quote-item-as-base.int.spec.ts` › `POST` ítem modificado y `GET` de la base idéntica | ✅ |
| 11 | → | ya cubierto por `get-quotation-detail.int.spec.ts` (forma exacta del recurso: no trae costos reales); la API no tiene esos datos | — |
| 12 | — | sin test: fuera de alcance de HU-17 (lo resuelve HU-16, `parts/history`) | — |
| 13 | — | sin test: comportamiento de interfaz | — |
| 14 | — | sin test: del cliente, no llama a la API | — |
| 15 | — | sin test: del cliente, no llama a la API | — |
| 16 | — | sin test unitario: `GetQuotationDetail` solo pasa `ref` y `supplier` sin transformarlos; lo cubre la integración | — |
| 16 | I | `quote-item-as-base.int.spec.ts` › `GET` › `material.active` false con material dado de baja | ✅ |
| 17 | — | sin test unitario: ídem 16 | — |
| 17 | I | `quote-item-as-base.int.spec.ts` › `GET` › `supplier.active` en las 4 partidas | ✅ |
| 18 | U | `quote-item.entity.spec.ts` › proveedor dado de baja → `QuotingValidationError` sobre su campo | ✅ |
| 18 | I | `quote-item-as-base.int.spec.ts` › `POST` › 400 sobre `spareParts[0].supplierId` por proveedor dado de baja (sin comparar `message`) | ✅ |
| 19 | U | `quote-item.entity.spec.ts` › material dado de baja → 400 sobre `material.materialId`; al modificar: rechaza cambiar a otro `materialId` dado de baja, permite conservar el mismo y modificar otro campo, y no valida si el cambio no incluye el material (la regla es de la entidad: no se repite en los specs de los casos de uso, `backend-tests.md`) | ✅ |
| 19 | I | `quote-item-as-base.int.spec.ts` › `POST` › 400 por material dado de baja, no `404`, no registra nada (sin comparar `message`) | ✅ |
| 20 | → | ya cubierto por `get-quotation-detail.int.spec.ts` (`currency` y `exchangeRate` en el recurso) | — |
| 21 | — | sin test: del cliente | — |
| 22 | — | sin test: del cliente | — |
| 23 | → | ya cubierto por el 2 y por `register-quote-item.int.spec.ts` (forma exacta: sin campo de base) | — |
| 24 | → | ya cubierto por `register-quote-item-validation.int.spec.ts` › 403 | — |
| 25 | → | ya cubierto por `get-quotation-detail.int.spec.ts` › versión `ERP` (`ERP_ITEM_KEYS`, sin `material` ni partidas, por lo que tampoco trae `active`) | — |
| 26 | → | ya cubierto por `get-quotation-detail.int.spec.ts` › permisos (403 para JT, ER, AT y AS en el `GET`) y por `register-quote-item-validation.int.spec.ts:55` (403 del POST de ítems) | — |
| 27 | I | `quote-item-as-base.int.spec.ts` › `POST` › 401 sin sesión en `POST …/items` (no está en `quotation-guards.int.spec.ts`: sus endpoints son otros). El 401 del `GET` ya lo cubre `get-quotation-detail.int.spec.ts` › permisos | ✅ |
| 28 | → | ya cubierto por `get-quotation-detail.int.spec.ts` (404) | — |
| 29 | → | ya cubierto por `register-quote-item-validation.int.spec.ts` (INVALID_PATH_PARAMETER) y `get-quotation-detail.int.spec.ts` | — |
| 30 | → | cobertura unitaria: `register-quote-item.use-case.spec.ts` (cotización inexistente) y el mapeo del filtro en `quoting-domain-error.filter.spec.ts`; sin test de integración de este `404` del `POST …/items` (anterior a HU-17) | — |
| 31 | → | ya cubierto por `register-quote-item.int.spec.ts:268` (409 QUOTATION_NOT_DRAFT) | — |
| 32 | → | ya cubierto por `register-quote-item.int.spec.ts` › referencias inexistentes (material, proveedor, pieza) y `register-quote-item.use-case.spec.ts` (`PROCESS_TYPE_NOT_FOUND`) | — |
| 33 | → | ya cubierto por `quote-item.entity.spec.ts` (material obligatorio en `create`) | — |
| 34 | — | sin test: la regla `ITEM_WITHOUT_COST` no existe en el backend (no hay código ni test con ese código en `backend/`); es anterior a HU-17 (CU-14.1, RN12) y no se implementa acá | — |
| 35 | — | sin test: ASSEMBLY/REPAIR no existen en el backend; los entrega HU-14.2 | — |
| 36 | — | sin test: ídem 35 (componentes, HU-14.2) | — |
| 37 | I | `quote-item-as-base.int.spec.ts` › `POST` › 400 sobre `spareParts[0].supplierId` por proveedor de otro tipo, en un `it` aparte del 18 (complementa `register-quote-item.int.spec.ts:278`) | ✅ |

Las filas "→" se verifican en el paso 6 (el autor-tests confirma la cita y completa lo que falte). Niveles: **U**
unitario · **I** integración · **—** sin test, con motivo · **→** ya cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

Ninguno nuevo: `CatalogDirectory` ya se arma sobre los casos de uso reales. Hace falta poder dar de baja un
material y un proveedor en el harness (si no hay helper, el autor-tests lo pide con la cita).

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | 6 | 9 (4 de `Material.active`, 5 de `QuoteItem`) |
| Integración | 8 | 11 `it` (14 casos con el `it.each`) |

## Revisión manual

- El ítem de `GET /quotations/{id}` no devuelve `components` (contrato L5352-5353): limitación conocida, dependiente de HU-14.2. Los tests de HU-17 no fijan las claves del ítem completo para no dar por bueno ese desvío.
- En el escenario 10 el test omite la clave `painting`; no prueba que el POST acepte `painting: null`.
- Los escenarios 4, 5, 35 y 36 (componentes) quedan pendientes hasta HU-14.2.
- `field` y `message` del 400 por material y proveedor dados de baja: definición contractual pendiente.
