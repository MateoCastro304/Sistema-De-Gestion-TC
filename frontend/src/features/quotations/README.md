# Cotizaciones: registrar cotización (DTC-1 · CU-14)

El Encargado de Cotización (`EC`) arma una cotización a partir de una solicitud: carga los datos generales, la deja en Borrador, la retoma las veces que haga falta y la emite. La fuente de verdad es el contrato vigente (`docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto), en la sección de cotizaciones. Los ítems (HU-14.1 y 14.2), las condiciones comerciales (HU-14.3), el listado y el detalle de solo lectura con "Retomar" (HU-15) son de otras historias: acá los ítems y las condiciones se ven, pero no se cargan.

Rutas, solo para `EC` (módulo `quoting` de `MODULE_ROLES`). No tienen entrada en el menú: se llega desde el botón "Cotizar" de la solicitud (HU-13) y desde "Retomar" (HU-15). Mientras tanto, por URL.

| Ruta | Pantalla |
| --- | --- |
| `/cotizar/:requestId` | `NewQuotationPage`: "Cotizar COT-x", los datos generales de una cotización nueva |
| `/cotizar/borrador/:id` | `QuotationDraftPage`: la carga del borrador |

"Cancelar", "Salir" y "Eliminar borrador" vuelven al detalle de la solicitud, `/solicitudes/:id`, que es de HU-13.

## Datos generales (CU-14, pasos 1 a 7)

| Paso | Qué pasa | Dónde |
| --- | --- | --- |
| Solicitud | `GET /quotation-requests/{id}`: título, subtítulo con la fábrica y el costado "Solicitud" con sus datos y su documentación | `pages/NewQuotationPage.tsx`, `components/RequestSummary.tsx` |
| Avisos | Asignada a otro EC (quien cotiza queda como responsable), sin número de pedido y/o sin documentación, solicitud cerrada | `NewQuotationPage.tsx` |
| Propuestos | El valor del dólar de `GET /exchange-rate` (vacío y con aviso si responde `502`) y 7 días hábiles (valor fijo del front, decisión del desarrollador) | `schemas/general-data.schema.ts` |
| Validación | Moneda obligatoria; valor del dólar mayor a 0 con hasta dos decimales; plazo entero de 1 a 365 días hábiles; observaciones hasta 1000 caracteres. Con errores: "Revisá los campos marcados: la cotización no se creó." | `general-data.schema.ts` |
| Alta | `POST /quotations` → aviso "Cotización COT-x-n creada en Borrador." (más "La solicitud pasó a En cotización." si estaba Pendiente) y a la carga del borrador | `NewQuotationPage.tsx` |
| Rechazos | `409 QUOTATION_REQUEST_CLOSED` como aviso; un `400` con `details` va a su campo | `utils/errorMessages.ts` |

## Carga del borrador

| Qué | Cómo | Dónde |
| --- | --- | --- |
| Encabezado | Número, chip de estado, solicitud · encargado · fábrica; "Eliminar borrador" y "Salir" solo en Borrador | `pages/QuotationDraftPage.tsx` |
| Secciones | Ítems (solo lectura, con acumulado), Datos generales, Condiciones comerciales, Solicitud con su documentación, y el Resumen con "Emitir cotización" | `components/DraftItems.tsx`, `QuotationGeneralData.tsx`, `CommercialConditions.tsx`, `RequestSection.tsx`, `QuotationSummary.tsx` |
| Editar datos generales | Ventana "Datos generales": la moneda no se edita. `PATCH` solo con lo que cambió; sin cambios se cierra sin llamar a la API ni avisar (decisión del desarrollador) | `components/EditGeneralDataModal.tsx` |
| Salir | Aviso "La cotización COT-x quedó en Borrador con todo lo registrado." y a la solicitud | `QuotationDraftPage.tsx` |
| Eliminar borrador | Confirmación con el aviso de si la solicitud vuelve a Pendiente o sigue En cotización; `DELETE` y a la solicitud | `components/DeleteDraftModal.tsx` |
| Emitir | Sin ítems o sin condición de pago: "No se puede emitir". Si no, el resumen con la fecha de hoy y el vencimiento; `POST /quotations/{id}/issue`. Si la API rechaza con `422`, el mismo aviso | `components/IssueModal.tsx` |
| Emitida | Sin acciones: se ve en solo lectura, con su fecha y su vencimiento | `QuotationDraftPage.tsx` |

## Tests (`e2e/quotations/quotations/quotations.e2e.spec.ts`)

29 tests, `@sprint3`. Qué escenario cubre cada uno y cuáles no tienen test (son de la API o de otra historia): `.claude/plans/HU-14/tests-front.md`.

## Qué hace cada archivo

| Archivo | Para qué sirve |
| --- | --- |
| `types/quotation.ts` | `Quotation`, sus ítems, condiciones y totales, `QuotationCreate` y `QuotationUpdate` |
| `api/quotations.api.ts` | Crear, consultar, modificar, eliminar y emitir |
| `api/quotations.keys.ts`, `api/quotations.queries.ts` | Claves y hooks de TanStack Query; cada cambio refresca la solicitud, porque su estado depende de sus cotizaciones |
| `api/quotations.db.ts`, `api/quotations.mocks.ts` | Mocks (ver `docs/arquitectura/frontend-mocks.md`) |
| `schemas/general-data.schema.ts` | Validación y paso del formulario al cuerpo de la API |
| `utils/format.ts` | Monedas, estados, importes y fechas como las muestra el prototipo |
| `utils/errorMessages.ts` | Mensajes de los errores de la API, por `code` |
| `components/GeneralDataFields.tsx` | Los cuatro campos de los datos generales, al crear y al editar (el plazo con "días hábiles" adentro) |
| `components/RequestSummary.tsx`, `RequestSection.tsx`, `RequestDocuments.tsx` | La solicitud: el costado oscuro de "Cotizar", la sección del borrador y la lista de archivos que comparten |
