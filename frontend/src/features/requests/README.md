# Solicitudes de cotización (DTC-2, CU-13; DTC-252, CU-67; DTC-231, CU-62)

Esta feature tiene el listado de solicitudes, el alta de una solicitud con su documentación (CU-13), su detalle (CU-67) y su desestimación (CU-62). La fuente de verdad es el contrato vigente: §3.11 (solicitudes y Encargados de Cotización asignables), §3.10 (`GET /managers`) y §3.15 (archivos). Las pantallas y sus textos salen del prototipo.

| Ruta | Pantalla | Roles |
| --- | --- | --- |
| `/solicitudes` | Listado ("Solicitudes") | `MODULE_ROLES.quotationRequests` |
| `/solicitudes/nueva` | Registrar solicitud | `MODULE_ROLES.requestsCreate`. El botón "+ Registrar solicitud" del listado solo se ve con este permiso |
| `/solicitudes/:id` | Detalle de la solicitud | `MODULE_ROLES.quotationRequests`. Un id que no existe o no es un número muestra "No se encontró la solicitud de cotización." |

## Cómo funciona el listado

| Qué | Cómo | Dónde |
| --- | --- | --- |
| Orden y columnas | Las del contrato vigente: de la más nueva a la más vieja; Solicitud, Cliente, Descripción, Asignada a, Estado, Fecha y "Ver". Tocar la fila abre el detalle. En celular, cada tarjeta suma los archivos de cada grupo | `components/QuotationRequestsTable.tsx` |
| Aspecto | El de los listados del Sprint 4 del prototipo: `AppLayout` le pone al `main` `main--lista main--legible` en el listado y `main--legible` en el detalle (el alta no los lleva). Las filas siguen siendo `Table variant="cards"`, para que en celular sean tarjetas con sus adjuntos | `app/layouts/AppLayout.tsx`, `styles/styles.css` |
| Encabezado | "N solicitudes registradas" cuenta todas, sin la búsqueda ni el filtro (`limit=1` sin filtros) | `pages/QuotationRequestsPage.tsx` |
| "Sólo las asignadas a mí" | Solo con permiso `quoting` (EC). Arranca marcada si el usuario tiene asignadas (`useHasAssignedRequests`, `limit=1`); mientras se averigua no se pide el listado. Marcada, manda `assigneeId`. Sin resultados: "No tenés solicitudes asignadas." (o su versión con búsqueda) con "Ver todas" | `pages/QuotationRequestsPage.tsx`, `api/quotation-requests.queries.ts` |
| "Ofertas vencidas" | Etiqueta junto al estado con `expiredOffersWarning`, solo para quien cotiza | `components/QuotationRequestsTable.tsx` |

## Cómo funciona el detalle

`GET /quotation-requests/{id}` (`useQuotationRequest`). La única acción que resuelve esta feature es "Desestimar" (ver abajo).

| Parte | Qué muestra | Dónde |
| --- | --- | --- |
| Encabezado | "Fábrica · descripción" (cortada a 60 caracteres), el estado y "COT-n · Pedido x · fecha · asignada a …" | `pages/QuotationRequestDetailPage.tsx`, `utils/requestDetail.ts` |
| Acciones | Solo en Pendiente y En cotización. Quien cotiza: "Desestimar" (abre la desestimación) y "Cotizar" o "Nueva cotización" (`/cotizar/:id`). Quien registra: "Modificar" deshabilitado con la etiqueta "A futuro" (CU-68 no tiene endpoint) | `components/RequestActions.tsx` |
| Aviso | Desestimada (fecha, hora, quién y motivo), Concretada, u ofertas vencidas hace N días (solo quien cotiza) | `components/RequestNotice.tsx` |
| Datos | Número, estado, fecha, N.º de pedido ("Sin número"), asignado y descripción | `components/RequestData.tsx` |
| Cliente | Encargado, contacto, fábrica y código, rubro, CUIT y condición de pago. "Ver encargado" solo con permiso `customers` (ERP) | `components/RequestCustomer.tsx` |
| Documentación | Total de adjuntos (sin el PDF de la solicitud) y los cuatro grupos. Un archivo listo abre "Ver en grande"; uno en proceso dice "Procesando…"; uno sin vista previa ofrece "Descargar original" | `components/RequestDocumentation.tsx` |
| Cotizaciones | Número, estado, responsable, ítems, precio final ("sin precio" sin ítems), vencimiento ("vence …" una vez emitida) y "Ver" (`/cotizaciones/:id`, de HU-15). El precio lo ven todos los que entran | `components/RequestQuotations.tsx` |
| Historial | `history` en el orden de la API. Crear la primera cotización son dos cambios a la misma hora: van en una línea ("COT-120-1 creada · En cotización"). Un cambio del sistema dice "Sistema (control diario)" | `components/RequestHistory.tsx`, `utils/requestDetail.ts` |

Los rótulos de los estados de la cotización están repetidos en `utils/requestDetail.ts`: los de `quotations` no se pueden importar, porque esa feature ya depende de esta.

## Cómo funciona la desestimación

Solo quien cotiza (`quoting`), en una solicitud Pendiente o En cotización. `POST /quotation-requests/{id}/dismissal` (`useDismissQuotationRequest`).

| Qué | Cómo | Dónde |
| --- | --- | --- |
| No se puede | Con una cotización adjudicada o Cotizada vigente (vence hoy o después, en Córdoba), "Desestimar" abre "No se puede desestimar" con el motivo, las cotizaciones que lo impiden y "Entendido", sin llamar a la API. Una Cotizada cuyo vencimiento ya pasó no bloquea (D-117) | `components/DismissRequestModal.tsx`, `utils/dismissal.ts` |
| Confirmación | "Desestimar solicitud": la advertencia de que es definitiva, los borradores que se eliminan ("Se elimina con sus ítems"), las vencidas que se conservan ("Se conserva sin cambios") y el campo "Motivo" (obligatorio, hasta 500 caracteres). "Cancelar" no llama a la API | `components/DismissRequestModal.tsx`, `schemas/dismissal.schema.ts` |
| Con éxito | El detalle toma la solicitud que devuelve la API y se invalida todo lo de solicitudes. Aviso `info`: "Solicitud COT-n desestimada." y, si había, "Se eliminó el borrador …" (los borradores se toman del detalle al abrir: la API no los devuelve, D-127) | `api/requests.queries.ts`, `utils/dismissal.ts` |
| Errores | El `409 QUOTATION_REQUEST_NOT_DISMISSABLE` se lee con `validateStatus` (por `blockingQuotations`) y pasa al modal "No se puede desestimar". Un `400` del motivo va al campo. Una falla del servidor avisa "No se pudo desestimar la solicitud. No se guardó ningún cambio: intentá de nuevo." y deja el modal abierto para reintentar | `api/requests.api.ts`, `utils/errorMessages.ts` |

Los textos son los del prototipo (`modalDesestimar`), no el `message` de la API, que es informativo. El formato "jueves 26/11/2026" de "Vigente hasta el …" está repetido en `utils/dismissal.ts` por el mismo motivo que los rótulos de las cotizaciones.

## Cómo funciona el alta

| Paso | Qué pasa | Dónde |
| --- | --- | --- |
| Formulario | Encargado cliente (buscador sobre `GET /managers` con `search`; trae activos de fábricas activas), fecha (propone hoy en Córdoba), referencia, descripción, Encargado de Cotización asignado (`GET /quotation-assignees`) y documentación en cuatro grupos | `components/QuotationRequestForm.tsx`, `ManagerPicker.tsx`, `DocumentsField.tsx`, `schemas/quotation-request.schema.ts` |
| Sin Encargados de Cotización | Si la lista viene vacía, el formulario no se puede enviar: muestra el aviso y "Salir sin registrar" | `QuotationRequestForm.tsx` |
| Archivos | Cada grupo valida formato, tamaño y cantidad (un solo PDF de la solicitud) antes de llamar a la API, con los mensajes del contrato | `utils/documents.ts` (`checkFiles`) |
| Confirmar | "Revisá los campos marcados." si hay errores; si no, el modal "Confirmar solicitud" muestra lo cargado. Cancelar abre "Cancelar solicitud" (no llama a la API) | `QuotationRequestForm.tsx` |
| Alta | `POST /quotation-requests`. Con éxito: toast "Solicitud registrada correctamente. Número: COT-n." y vuelve al listado. Un `400`/`409` de un campo se muestra en ese campo | `pages/NewQuotationRequestPage.tsx`, `utils/errorMessages.ts` |
| Subida | Después del alta, cada archivo se sube en 3 pasos: `POST …/documents` (pide la URL firmada), `PUT` a esa URL y `…/{fileId}/confirm`. Se sube de a uno; si alguno falla, un toast de error por archivo que lo nombra (el mensaje de `details` del 400 o, si no nombra el archivo, «archivo»: mensaje). La solicitud ya quedó registrada | `api/quotation-requests.queries.ts` (`useUploadRequestDocuments`), `api/quotation-requests.api.ts` |

Los mocks guardan las solicitudes en la tabla de `api/requests.db.ts`, la misma que usa la cotización (CU-14). El historial del detalle lo arma `api/requests.mocks.ts` con la solicitud y sus cotizaciones.

El `PUT` va a un host externo (el almacenamiento), así que `http` no le agrega `Authorization` (ver `frontend-shared.md` §2). Se manda con `withCredentials: false`, sin timeout y con los headers que devuelve el `POST …/documents`.

## Textos propios

Los que no están en el prototipo ni en el contrato: el rótulo "Quitar <archivo>" del botón para sacar un archivo, los textos vacíos del buscador de encargado cliente, "No se pudo registrar la solicitud." para un error que no es de un campo y el prefijo «archivo»: del aviso de una subida que falla, cuando el mensaje de la API no nombra el archivo. De la desestimación: "Desestimando…" en el botón mientras se registra y "No se pudo desestimar la solicitud." si un `409` llega sin mensaje.

## Fuera de alcance

- Modificar una solicitud (CU-68) y el detalle de una cotización (HU-15).
- En el historial, "Se eliminaron los borradores …" después del motivo de la desestimación: el contrato no guarda qué borradores se eliminaron (D-127).
- "+ Nuevo cliente" desde el buscador de encargado cliente.

## Inconsistencias registradas

En `docs/seguimiento/inconsistencias-documentales.md`: DOC-21 (formatos admitidos: el prototipo pide "PDF o AutoCAD (DWG)" y el frontend sigue al contrato), DOC-37 (mensajes de validación que el contrato no define) y DOC-40 (el prototipo muestra el número antes de registrar).
