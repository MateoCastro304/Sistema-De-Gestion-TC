# Solicitudes de cotización (DTC-2, CU-13)

Esta feature tiene el listado de solicitudes y el alta de una solicitud con su documentación. La fuente de verdad es el contrato vigente: §3.11 (solicitudes y Encargados de Cotización asignables), §3.10 (`GET /managers`) y §3.15 (subida de documentos). Las pantallas y sus textos salen del prototipo.

| Ruta | Pantalla | Roles |
| --- | --- | --- |
| `/solicitudes` | Listado ("Solicitudes") | `MODULE_ROLES.quotationRequests` |
| `/solicitudes/nueva` | Registrar solicitud | `MODULE_ROLES.requestsCreate`. El botón "+ Registrar solicitud" del listado solo se ve con este permiso |

## Cómo funciona el alta

| Paso | Qué pasa | Dónde |
| --- | --- | --- |
| Formulario | Encargado cliente (buscador sobre `GET /managers` con `search`; trae activos de fábricas activas), fecha (propone hoy en Córdoba), referencia, descripción, Encargado de Cotización asignado (`GET /quotation-assignees`) y documentación en cuatro grupos | `components/QuotationRequestForm.tsx`, `ManagerPicker.tsx`, `DocumentsField.tsx`, `schemas/quotation-request.schema.ts` |
| Sin Encargados de Cotización | Si la lista viene vacía, el formulario no se puede enviar: muestra el aviso y "Salir sin registrar" | `QuotationRequestForm.tsx` |
| Archivos | Cada grupo valida formato, tamaño y cantidad (un solo PDF de la solicitud) antes de llamar a la API, con los mensajes del contrato | `utils/documents.ts` (`checkFiles`) |
| Confirmar | "Revisá los campos marcados." si hay errores; si no, el modal "Confirmar solicitud" muestra lo cargado. Cancelar abre "Cancelar solicitud" (no llama a la API) | `QuotationRequestForm.tsx` |
| Alta | `POST /quotation-requests`. Con éxito: toast "Solicitud registrada correctamente. Número: COT-n." y vuelve al listado. Un `400`/`409` de un campo se muestra en ese campo | `pages/NewQuotationRequestPage.tsx`, `utils/errorMessages.ts` |
| Subida | Después del alta, cada archivo se sube en 3 pasos: `POST …/documents` (pide la URL firmada), `PUT` a esa URL y `…/{fileId}/confirm`. Se sube de a uno; si alguno falla, un toast de error por archivo que lo nombra (el mensaje de `details` del 400 o, si no nombra el archivo, «archivo»: mensaje). La solicitud ya quedó registrada | `api/quotation-requests.queries.ts` (`useUploadRequestDocuments`), `api/quotation-requests.api.ts` |

Los mocks guardan las solicitudes en la tabla de `api/requests.db.ts`, la misma que usa la cotización (CU-14).

El `PUT` va a un host externo (el almacenamiento), así que `http` no le agrega `Authorization` (ver `frontend-shared.md` §2). Se manda con `withCredentials: false`, sin timeout y con los headers que devuelve el `POST …/documents`.

## Textos propios

Los que no están en el prototipo ni en el contrato: el rótulo "Quitar <archivo>" del botón para sacar un archivo, los textos vacíos del buscador de encargado cliente, "No se pudo registrar la solicitud." para un error que no es de un campo y el prefijo «archivo»: del aviso de una subida que falla, cuando el mensaje de la API no nombra el archivo.

## Fuera de alcance

- El detalle de una solicitud: el listado todavía no abre nada.
- "+ Nuevo cliente" desde el buscador de encargado cliente.
- Miniaturas y visores de los documentos (DTC-245).

## Inconsistencias registradas

En `docs/seguimiento/inconsistencias-documentales.md`: DOC-21 (formatos admitidos: el prototipo pide "PDF o AutoCAD (DWG)" y el frontend sigue al contrato), DOC-37 (mensajes de validación que el contrato no define) y DOC-40 (el prototipo muestra el número antes de registrar).
