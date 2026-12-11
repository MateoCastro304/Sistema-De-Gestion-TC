# Plan de tests — HU-14 Registrar Cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

Abreviaturas de archivo (unitarios bajo `backend/src/subsystems/quoting/`; integración bajo `backend/test/modules/quoting/`):
`QR` = `core/domain/entities/quote-request.entity.spec.ts` · `QE` = `core/domain/entities/quotation.entity.spec.ts`
· `UC-<x>` = `core/application/use-cases/<x>.use-case.spec.ts` · `INT-C` = `quotations.int.spec.ts` (`POST`)
· `INT-M` = `modify-quotation.int.spec.ts` (`PATCH`) · `INT-D` = `delete-quotation.int.spec.ts` (`DELETE`)
· `INT-I` = `issue-quotation.int.spec.ts` (`issue`) · `INT-G` = `quotation-guards.int.spec.ts` (id, sesión, rol y estado de los 4 endpoints de escritura)
· `INT-R` = `get-quotation-detail.int.spec.ts` (`GET`, de HU-14.1/14.3; HU-14 no lo repite).

## Escenario → test

Cada escenario va **una sola vez**, en el nivel más bajo que lo puede demostrar (`rules/backend-tests.md`).

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | U | `UC-create-quotation` › crea `COT-n-1` en `DRAFT`, responsable = usuario, solicitud pasa a `IN_QUOTATION` | ✅ |
| 1 | I | `INT-C` › `POST /quotations` › forma del `201` y persistencia (cotización, estado de la solicitud) | ✅ |
| 2 | — | sin test: es del cliente (formulario); los datos viajan en `request` y los cubre el 1 | — |
| 3 | → | ya cubierto por `INT-C` › `POST /quotations` › forma del `201` (`request.customerReference` `null`) | — |
| 4 | — | sin test: lo resuelve el frontend (D-61); la API no expone ni impone el plazo | — |
| 5 | — | sin test: pertenece a `GET /exchange-rate` (HU de la cotización del dólar), no a HU-14 | — |
| 6 | U | `UC-create-quotation` › el responsable es quien crea, no el asignado de la solicitud | ✅ |
| 7 | U | `QR` › `openQuotation` › una solicitud en cotización sigue `IN_QUOTATION` ✅ · el número `-2` lo entrega el repositorio: `UC-create-quotation` › con una cotización previa numera `-2` | ✅ |
| 8 | I | `INT-C` › `POST /quotations` › no reutiliza el número de una cotización eliminada (contador real) | ✅ |
| 9 | I | `INT-C` › `POST /quotations` › dos `POST` simultáneos obtienen números distintos | ✅ |
| 10a | U | `QR` › `assertOpen` › `CONCLUDED` lanza `QuotationRequestClosed` | ✅ |
| 10b | U | `QR` › `assertOpen` › `DISMISSED` lanza `QuotationRequestClosed` | ✅ |
| 10a | I | `INT-C` › `POST /quotations` › `409 QUOTATION_REQUEST_CLOSED` sin `details` | ✅ |
| 11a | I | `INT-C` › `POST /quotations` › validación › falta `currency` | ✅ |
| 11b | I | `INT-C` › idem › falta `exchangeRate` | ✅ |
| 11c | I | `INT-C` › idem › `exchangeRate` ≤ 0 | ✅ |
| 11d | I | `INT-C` › idem › `exchangeRate` con 3 decimales | ✅ |
| 11e | I | `INT-C` › idem › falta `validityDays` | ✅ |
| 11f | I | `INT-C` › idem › `validityDays` no entero o ≤ 0 | ✅ |
| 11g | I | `INT-C` › idem › `validityDays` > 365 | ✅ |
| 11h | I | `INT-C` › idem › `notes` > 1000 caracteres | ✅ |
| 11i | U | `UC-create-quotation` › solicitud inexistente lanza validación sobre `requestId` | ✅ |
| 11i | I | `INT-C` › `POST /quotations` › `400` con `details` de `requestId` | ✅ |
| 11j | U | `UC-create-quotation` › `notes` omitido o `null` se crea igual | ✅ |
| 11k | → | ya cubierto por `INT-C` › validación › cada `400` verifica que no hay cotización y la solicitud sigue `PENDING` | — |
| 12 | — | sin test: es del cliente, no llama a la API | — |
| 13 | → | ya cubierto por `INT-R` › para un EC devuelve el detalle completo del borrador, con lo registrado y el vencimiento proyectado | — |
| 14a | U | `UC-modify-general-data` › actualiza dólar, plazo y notas sin cambiar `code` ni crear otra cotización | ✅ |
| 14a | I | `INT-M` › `PATCH /quotations/{id}` › `200` y persistencia | ✅ |
| 14b | I | `INT-M` › `PATCH` › `currency` → `400` "La moneda no se puede modificar" | ✅ |
| 14c | I | `INT-M` › `PATCH` › cuerpo vacío → `400` | ✅ |
| 14d | I | `INT-M` › `PATCH` › mismas restricciones que la creación (`it.each`) | ✅ |
| 14e | U | `QE` › `modifyGeneralData` › no recalcula costos ni precios de los ítems | ✅ |
| 15 | → | ya cubierto por `INT-R` (13): el borrador queda con lo registrado | — |
| 16 | U | `UC-delete-quotation` › única cotización: se elimina y la solicitud vuelve a `PENDING` | ✅ |
| 16 | I | `INT-D` › `DELETE` › `204`, luego `GET` → `404`, ítems y vínculos a archivos eliminados, archivos conservados | ✅ |
| 17 | U | `UC-delete-quotation` › con otra cotización `QUOTED`, la solicitud sigue `IN_QUOTATION` | ✅ |
| 18 | — | sin test: es del cliente, no llama a la API | — |
| 19 | U | `QE` › `issue` › pasa a cotizada, registra la fecha y fija el vencimiento (20/11/2026, 7 días → 2026-12-01, dólar conservado) ✅ · `UC-issue-quotation` › emite con la fecha de hoy del reloj ✅ | ✅ |
| 19 | I | `INT-I` › `POST …/issue` › `200`, recurso `QUOTED`, `projectedExpiresAt` `null` | ✅ |
| 20 | U | `UC-issue-quotation` › un feriado lunes a viernes cuenta como hábil | ✅ |
| 21 | U | `QE` › `issue` › sin ítems lanza `QuotationWithoutItems` | ✅ |
| 21 | I | `INT-I` › `POST …/issue` › `422 QUOTATION_WITHOUT_ITEMS` y sigue `DRAFT` | ✅ |
| 22 | U | `QE` › `issue` › sin condición de pago lanza `PaymentTermsRequired` | ✅ |
| 22 | I | `INT-I` › `POST …/issue` › `422 PAYMENT_TERMS_REQUIRED` y sigue `DRAFT` | ✅ |
| 22b | U | `QE` › `issue` › sin ítems y sin pago prevalece `QuotationWithoutItems` | ✅ |
| 23 | — | sin test: es del cliente, no llama a la API | — |
| 24 | U | `UC-delete-quotation` › `QUOTED` lanza `QuotationNotDraft` | ✅ |
| 25 | U | `UC-modify-general-data` › `QUOTED` lanza `QuotationNotDraft` | ✅ |
| 26 | U | `QE` › `issue` › rechaza emitir otra vez y no cambia las fechas | ✅ |
| 24-26 | I | `INT-G` › `409 QUOTATION_NOT_DRAFT` en `PATCH`, `DELETE` y `issue` (`it.each`) | ✅ |
| 27 | U | `QE` › `issue` › `totals.finalPrice` = suma de precios totales con descuentos (RN25) | ✅ |
| 28 | U | `UC-delete-quotation` › elimina las piezas que solo figuraban en sus ítems (RN47) | ✅ |
| 28 | I | `INT-D` › `DELETE` › piezas solo suyas eliminadas, piezas compartidas conservadas | ✅ |
| 29 | → | ya cubierto por `INT-C` › `POST` › forma del `201` (`code` = `COT-n-seq`) | — |
| 30 | → | ya cubierto por `INT-C` › `POST` › forma del `201` (`quotedAt`/`expiresAt` `null`, `projectedExpiresAt`) | — |
| 31 | I | `INT-M`, `INT-D` e `INT-I` › un EC distinto del creador modifica, elimina y emite el borrador (D-73) | ✅ |
| 32 | — | sin test: el sistema no tiene historial de cotizaciones; no hay nada que verificar (RN32) | — |
| 33 | I | `INT-G` › `quotationId` no entero en `PATCH`, `DELETE` e `issue` (`it.each`) · `INT-R` › 400 `INVALID_PATH_PARAMETER` en `GET` | ✅ |
| 34 | I | `INT-G` › `quotationId` inexistente en `PATCH`, `DELETE` e `issue` (`it.each`) · `INT-R` › 404 `QUOTATION_NOT_FOUND` en `GET` | ✅ |
| 35 | I | `INT-G` › sin sesión en `POST`, `PATCH`, `DELETE` e `issue` (`it.each`) · `INT-R` › permisos › sin sesión en `GET` | ✅ |
| 36 | I | `INT-G` › rol sin `EC` en `POST`, `PATCH`, `DELETE` e `issue` (`it.each`) | ✅ |
| 37 | → | ya cubierto por `INT-R` › para un ERP omite el desglose de costos de cada ítem | — |
| 38 | → | ya cubierto por `INT-R` › permisos › `JT`, `ER`, `AT` y `AS` → `403 FORBIDDEN` | — |
| 39 | → | ya cubierto por `INT-R` › con ERP y EC devuelve la versión del EC | — |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

- `ClockPort` (`backend/src/shared/clock/clock.port.ts`): `today(): string`, `now(): Date`, `endOfDay(date: string): Date`.
  Fijar `today()` en `2026-11-20` para los escenarios 19 y 20. Si el arnés (`startTestApp`) no acepta un override
  de `ClockPort`, avisar: se agrega al arnés en el paso 6.
- `FILE_STORAGE_OVERRIDE` (`backend/test/shared/factories/file.factory.ts`): igual que en HU-14.1, para los
  recursos con ítems que llevan documentos.

Fixtures que el autor-tests arma con Prisma (`create<Entidad>()`): solicitud en cada estado, cotización `DRAFT` y
`QUOTED`, ítems con piezas, y `payment_terms` cargado directo en `quote` (la HU que lo registra es DTC-229,
fuera de alcance).

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | 24 | 54 |
| Integración | 31 | 25 |

## Revisión manual

- 5 y 4: dependen del cliente y de `GET /exchange-rate`; se verifican en HU de frontend.
- 32: se revisa a mano que no exista ninguna escritura de historial en el código nuevo.

Conteo real: cada `it.each` cuenta como una declaración. Unitarias de HU-14: `QuoteRequest` 7, `Quotation` 16 (alta, datos generales, emisión y baja), `GeneralData` 11, casos de uso 19 (crear 7, modificar 3, eliminar 6, emitir 3) y 1 del detalle (`otherItemCount`). Integración: 25 en 5 archivos (el `GET` lo cubre `get-quotation-detail.int.spec.ts`). Quedan sin test, por decisión, los mensajes de `currency` inválida ('EUR') y de `requestId` no entero o ausente (fijados en código y DTO).
