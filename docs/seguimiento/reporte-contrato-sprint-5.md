# Reporte del contrato del Sprint 5

Qué agrega y qué cambia [API_CONTRACT_SPRINT_5.md](../api-contract/API_CONTRACT_SPRINT_5.md) respecto del Sprint 4, por historia de usuario. El detalle (cuerpos, respuestas, mensajes y validaciones) está en el contrato; este reporte es el índice.

| | Cantidad |
| --- | --- |
| Endpoints en total | 90 (eran 72) |
| Nuevos | 18 |
| Existentes que cambian | 11, ninguno rompe a un cliente actual |
| Códigos de error nuevos | 12 |
| Enumerados nuevos | 8 |

Todos los endpoints responden además `401` de sesión, `403 FORBIDDEN` y `500`. Los que reciben datos responden `400 VALIDATION_ERROR`, y los que llevan un identificador en la ruta, `400 INVALID_PATH_PARAMETER`. Las tablas muestran solo los errores propios.

## 1. Endpoints nuevos por historia

### HU-21 · Enviar informe de cotización (DTC-9)

| Endpoint | Rol | Respuesta | Errores propios |
| --- | --- | --- | --- |
| `GET /quotations/{quotationId}/send-document/options` | EC | `200`: canales, destinatario y textos propuestos | `404 QUOTATION_NOT_FOUND` · `409 QUOTATION_NOT_QUOTED`, `QUOTATION_EXPIRED` |
| `POST /quotations/{quotationId}/send-document` | EC | `201`: el envío registrado | Los anteriores · `422 SEND_CHANNEL_UNAVAILABLE`, `RECIPIENT_NOT_AVAILABLE` · `502 REPORT_GENERATION_FAILED`, `DOCUMENT_SEND_FAILED` (el intento queda registrado) |

### HU-25 · Registrar compra de material (DTC-12)

| Endpoint | Rol | Respuesta | Errores propios |
| --- | --- | --- | --- |
| `GET /work-orders/{workOrderId}/material-purchases` | JT, ERP | `200`: materiales cotizados, su compra y las adicionales | `404 WORK_ORDER_NOT_FOUND` |
| `POST /work-orders/{workOrderId}/material-purchases` | JT | `201`: lo mismo que el `GET`. La última compra pendiente pasa la OT a Material pedido | `404 WORK_ORDER_NOT_FOUND`, `SUPPLIER_NOT_FOUND`, `MATERIAL_NOT_FOUND` · `409 WORK_ORDER_INVALID_STATUS`, `MATERIAL_ALREADY_PURCHASED` |
| `PATCH /work-orders/{workOrderId}/material-purchases/{purchaseId}` | JT | `200`: lo mismo que el `GET` | Los anteriores, con `404 MATERIAL_PURCHASE_NOT_FOUND` y sin `MATERIAL_ALREADY_PURCHASED` |

### HU-26 · Registrar recepción de material (DTC-13)

| Endpoint | Rol | Respuesta | Errores propios |
| --- | --- | --- | --- |
| `POST /work-orders/{workOrderId}/material-reception` | JT | `200`: detalle de la OT, en Pendiente de construcción | `404 WORK_ORDER_NOT_FOUND` · `409 WORK_ORDER_INVALID_STATUS` |

### HU-27 · Registrar inicio de construcción (DTC-14)

| Endpoint | Rol | Respuesta | Errores propios |
| --- | --- | --- | --- |
| `POST /work-orders/{workOrderId}/construction` | JT | `200`: detalle de la OT, En construcción y con su hoja de ruta | `404 WORK_ORDER_NOT_FOUND` · `409 WORK_ORDER_INVALID_STATUS` |
| `GET /work-orders/{workOrderId}/route-sheet` | JT, ERP, EC | `200`: hoja en vista previa, vigente o completada | `404 WORK_ORDER_NOT_FOUND` · `409 ROUTE_SHEET_NOT_AVAILABLE` |
| `POST /work-orders/{workOrderId}/route-sheet/document` | JT, ERP, EC | `200`: URL firmada del PDF, por 1 hora | Los anteriores · `502 REPORT_GENERATION_FAILED` |

### HU-28 · Modificar hoja de ruta (DTC-21)

| Endpoint | Rol | Respuesta | Errores propios |
| --- | --- | --- | --- |
| `PUT /work-orders/{workOrderId}/route-sheet` | JT | `200`: la hoja como quedó | `404 WORK_ORDER_NOT_FOUND`, `PROCESS_TYPE_NOT_FOUND` · `409 WORK_ORDER_INVALID_STATUS` |
| `GET /process-types/names` | JT | `200`: tipos de proceso sin precios (también para HU-30) | - |

### HU-30 · Registrar finalización de trabajo (DTC-16)

| Endpoint | Rol | Respuesta | Errores propios |
| --- | --- | --- | --- |
| `GET /work-orders/{workOrderId}/completion` | JT | `200`: procesos, materiales, contrataciones pendientes y avance | `404 WORK_ORDER_NOT_FOUND` · `409 WORK_ORDER_INVALID_STATUS` |
| `PUT /work-orders/{workOrderId}/completion/draft` | JT | `200`: lo mismo que el `GET`, con lo guardado | Los anteriores · `404 EMPLOYEE_NOT_FOUND`, `PROCESS_TYPE_NOT_FOUND` |
| `POST /work-orders/{workOrderId}/completion` | JT | `200`: OT Finalizada y sus desvíos, según el rol | Los mismos que el avance |
| `GET /employees/names` | JT | `200`: empleados activos, solo el nombre | - |

La hoja completada y su PDF (escenario 23) usan los endpoints de HU-27.

### HU-31 · Registrar entrega de trabajo (DTC-23)

| Endpoint | Rol | Respuesta | Errores propios |
| --- | --- | --- | --- |
| `POST /deliveries` | ERP | `201`: la entrega y cómo quedó cada OT | `404 WORK_ORDER_NOT_FOUND` · `409 WORK_ORDER_INVALID_STATUS`, `DELIVERY_NOTE_NUMBER_TAKEN` · `422 DELIVERY_FACTORY_MISMATCH` |

### HU-46 y HU-48 · Modificar y dar de baja empleados (DTC-200 y DTC-202)

| Endpoint | Rol | Respuesta | Errores propios |
| --- | --- | --- | --- |
| `PATCH /employees/{employeeId}` | AS | `200`: el empleado | `404 EMPLOYEE_NOT_FOUND` · `409 EMPLOYEE_ALREADY_INACTIVE`, `EMPLOYEE_DNI_TAKEN` |
| `DELETE /employees/{employeeId}` | AS | `204`. También desactiva su usuario y cierra sus sesiones | `404 EMPLOYEE_NOT_FOUND` · `409 EMPLOYEE_ALREADY_INACTIVE`, `CANNOT_DELETE_SELF`, `LAST_ACTIVE_ADMIN` |

## 2. Cambios en endpoints existentes

| Endpoint | Qué cambia | Historias | ¿Rompe? |
| --- | --- | --- | --- |
| `GET /work-orders` | Suma el filtro `factoryId` y los campos `finishedAt`, `deliveredQuantity` y `pendingDeliveryQuantity`. `delayDays` deja de contar al finalizar | HU-30, HU-31 | No |
| `GET /work-orders/{workOrderId}` | Suma esos campos, `materialReception`, `routeSheet`, `deviations`, `deliveries` y `events` | HU-25 a HU-28, HU-30, HU-31 | No |
| `GET /quotations/{quotationId}` | Suma `documentSends`, también en las escrituras que devuelven la cotización | HU-21 | No |
| `GET /factories/{factoryId}/parts/history` | `costDeviation`, que era siempre `null`, pasa a ser un objeto si el trabajo finalizó | HU-30 (y HU-16) | No |
| `GET /employees/{employeeId}` | Suma `deactivation` y `openAssignedRequests` | HU-48 | No |
| `GET /suppliers`, `POST /suppliers` | Se suma el rol JT | HU-25 | No |
| `GET /materials`, `GET /materials/names`, `POST /materials` | Se suma el rol JT | HU-25 | No |
| `GET /exchange-rate` | Se suma el rol JT | HU-25 | No |

Sin cambiar de forma, también cambia lo que devuelven otros: `GET /users` puede traer usuarios `INACTIVE` por la baja de su empleado, y las órdenes de trabajo ahora avanzan por sus estados.

## 3. Lo que conviene definir antes de implementar

| Tema | Afecta a | Dónde está |
| --- | --- | --- |
| El costo real de tercerizados, pintura y repuestos se registra con CU-63, que no está en el sprint. Sin eso, el desvío total queda parcial y los escenarios 10 y 20 de HU-30 no se completan | HU-30 | P-18, DOC-75 |
| Falta elegir el proveedor de correo y de WhatsApp | HU-21 | P-17 |
| Si se fabrican menos unidades que las pedidas, hoy se puede entregar igual la cantidad pedida | HU-30, HU-31 | P-19, DOC-71 |
| Un material que sale de stock o lo provee el cliente no tiene cómo registrarse sin una compra | HU-25 | P-21 |
| La hoja de ruta impresa no tiene lugar para el material utilizado | HU-27, HU-30 | P-20, DOC-70 |
| La hoja impresa lleva el material cotizado, como el prototipo, aunque se haya comprado otro | HU-27 | P-22 |
| Un proceso no cotizado, en una cotización en dólares, se valoriza con el dólar de la cotización (como el prototipo); CU-30 pide el actual | HU-30 | D-142, DOC-77 |
| Cada tabla nueva necesita su subsistema dueño, según ADR-014 | Todas | §8.4 |

## 4. Dónde el contrato no sigue al prototipo V5.0

| Prototipo | Contrato | Decisión |
| --- | --- | --- |
| Pide litros de pintura y repuestos utilizados al finalizar | No los recibe: su costo real es de CU-63 | D-140 |
| No ofrece compras adicionales en Pendiente de compra de material ni muestra las compras en Pendiente de construcción | Las admite en los cuatro estados anteriores a Finalizado | D-134 |
| Marca si el teléfono del encargado tiene WhatsApp | No existe ese dato: si el número no tiene WhatsApp, el envío falla | D-132 |
