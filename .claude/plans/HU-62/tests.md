# Plan de tests — HU-62 Registrar Desestimación de Solicitud de Cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

Rutas relativas a `backend/`. `Q` = `src/subsystems/quoting`.
`INT` = `test/modules/quoting/dismiss-quotation-request.int.spec.ts`.

## Escenario → test

| # | Nivel | Archivo › qué demuestra | Estado |
| --- | --- | --- | --- |
| 1 | I | `INT` › desestima una pendiente y registra fecha, motivo y EC | ✅ |
| 2 | I | `INT` › elimina el borrador y conserva la vencida | ✅ |
| 3 | U | `Q/core/application/use-cases/quote-request/dismiss-quote-request.use-case.spec.ts` › solo borradores: no pasa por `PENDING` | ✅ |
| 4 | I | `INT` › elimina la pieza huérfana y conserva la compartida | ✅ |
| 5 | I | `INT` › los archivos de la pieza eliminada quedan sin pieza | ✅ |
| 6 | I | `INT` › 409 con `blockingQuotations` y mensaje de vigentes, sin cambios | ✅ |
| 7 | U | `Q/core/domain/entities/quote-request.entity.spec.ts` › adjudicada + vigente | ✅ |
| 8 | U | `…/quote-request.entity.spec.ts` › adjudicada parcial | ✅ |
| 9 | U | `…/quote-request.entity.spec.ts` › adjudicada con un borrador | ✅ |
| 10 | U | `…/quote-request.entity.spec.ts` › todas vencidas | ✅ |
| 11 | U | `…/quote-request.entity.spec.ts` › cotizada vencida por fecha | ✅ |
| 12 | U | `…/quote-request.entity.spec.ts` › vence hoy: bloquea | ✅ |
| 13 | U | `Q/infrastructure/http/dto/dismiss-quote-request.request.dto.spec.ts` › sin motivo | ✅ |
| 14 | U | `…/dismiss-quote-request.request.dto.spec.ts` › motivo vacío | ✅ |
| 15 | U | `…/dismiss-quote-request.request.dto.spec.ts` › 501 caracteres | ✅ |
| 16 | U | `…/dismiss-quote-request.request.dto.spec.ts` › 500 caracteres | ✅ |
| 17 | — | sin test: la confirmación la resuelve el cliente (cubierta en la HU de front) | — |
| 18 | — | sin test: no confirmar no llama a la API (HU de front) | — |
| 19 | I | `INT` › falla al registrar: 500 y rollback completo | ✅ |
| 20 | → | `Q/core/application/use-cases/quote/create-quotation.use-case.spec.ts` › `CONCLUDED`/`DISMISSED` | — |
| 21 | → | `Q/core/application/use-cases/quote-request/request-document-upload.use-case.spec.ts` › rechaza una solicitud cerrada | — |
| 22 | U | `…/quote-request.entity.spec.ts` › concluida: cerrada antes que adjudicada | ✅ |
| 23 | U | `…/quote-request.entity.spec.ts` › ya desestimada | ✅ |
| 24 | I | `INT` › el historial trae el cambio con usuario, fecha y motivo | ✅ |
| 25 | U | `…/dismiss-quote-request.use-case.spec.ts` › un solo cambio `IN_QUOTATION` → `DISMISSED` | ✅ |
| 26 | I | `INT` › el historial del borrador eliminado no aparece | ✅ |
| 27 | I | `INT` › `dismissal` sin `deletedQuotationCodes` | ✅ |
| 28 | I | `INT` › 403 para `ERP`, sin cambios | ✅ |
| 29 | U | `Q/infrastructure/http/controllers/quotation-requests.controller.spec.ts` › exige `quote:manage` | ✅ |
| 30 | I | `INT` › 401 sin sesión | ✅ |
| 31 | I | `INT` › 404 solicitud inexistente | ✅ |
| 32 | I | `INT` › 400 `requestId` no entero | ✅ |
| 33 | U | `…/dismiss-quote-request.request.dto.spec.ts` › solo espacios | ✅ |
| 34 | U | `…/dismiss-quote-request.request.dto.spec.ts` › no texto | ✅ |
| 35 | U | `…/dismiss-quote-request.request.dto.spec.ts` › recorta el motivo | ✅ |
| 36 | I | `INT` › sin permiso y cuerpo inválido: prevalece el acceso | ✅ |
| 37 | I | `INT` › inexistente y cuerpo inválido: 400 | ✅ |
| 38 | → | mismo mecanismo que el 37 (el `ValidationPipe` corre antes del caso de uso) | — |
| 39 | → | mismo mecanismo que el 37 | — |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

Solo para el escenario 19: `QuoteRequestRepository` → un fake que falle en `saveStatusChange`
(`test/shared/fakes/failing-quoting-repositories.fake.ts`, `FailingQuoteRequestRepository`; firma
`saveStatusChange(requestId: number, change: StatusChange<QuoteRequestStatus>): Promise<boolean>`).

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | 18 | 19 `it` nuevos, más 2 filas en tablas que ya existían |
| Integración | 15 | 15 `it` (16 casos ejecutados) |

## Revisión manual

- (ninguna)
