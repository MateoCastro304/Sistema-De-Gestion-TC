# API Contract — Sprint 5

Contrato de la API de Castro Tornería S.R.L. al cierre del **Sprint 5**. Describe
**la API completa**: lo que el Sprint 5 agrega y todo el contrato del Sprint 4
(`API_CONTRACT_SPRINT_4.md`), con lo que el Sprint 5 le cambia. El Sprint 4 ya
incluía el Sprint 3, el Sprint 2 y los endpoints del Sprint 1.

Este documento es la **fuente de verdad** de la API. Ante cualquier diferencia
con `docs/api-contract/openapi/`, manda este documento.

| Campo            | Valor |
| ---------------- | ----- |
| Versión          | Sprint 5 |
| Fecha            | 31/12/2026 |
| Sprint           | DTC Sprint 5 (Jira, proyecto DTC) |
| Versión anterior | `docs/api-contract/API_CONTRACT_SPRINT_4.md` (14/12/2026, con sus revisiones), incluida completa en esta |
| Fuente de verdad | `docs/prototipo/Castro Torneria - Prototipo (un solo archivo) V5.0.html` |
| Criterios        | Las historias de `docs/dominio/historias-de-usuario/sprint5/`, copia de las tareas del sprint en Jira |
| Relacionado      | `docs/dominio/02-reglas-de-negocio.md`, `06-maquinas-de-estado.md`, `07-matriz-rbac.md`, `docs/dominio/Matriz de permisos.md` y el resto de `docs/dominio/` |
| Sprint 1         | Endpoints descriptos a partir de los tests de integración del backend (`backend/test/`), que reflejan lo implementado |

Cuando una historia de usuario, los documentos de `docs/dominio` y el prototipo
no coinciden, este contrato **sigue al prototipo** y lo deja asentado en la
[sección 8](#8-observaciones). Los documentos se usan para lo que el prototipo
no define (reglas de seguridad, trazabilidad, formatos). Las pocas veces que se
sigue al dominio y no al prototipo están en
[8.3](#83-visto-en-el-prototipo-y-fuera-de-este-contrato).

**Alcance del Sprint 5:** las historias del sprint "DTC Sprint 5". Los escenarios
que cita cada sección nueva ("escenario 5") son los de su historia.

| Jira | CU | Historia | Endpoints |
| ---- | -- | -------- | --------- |
| DTC-9 | 21 | Enviar informe de cotización | `GET /quotations/{quotationId}/send-document/options`, `POST /quotations/{quotationId}/send-document` |
| DTC-12 | 25 | Registrar compra de material | `GET`, `POST` y `PATCH /work-orders/{workOrderId}/material-purchases…` |
| DTC-13 | 26 | Registrar recepción de material | `POST /work-orders/{workOrderId}/material-reception` |
| DTC-14 | 27 | Registrar inicio de construcción | `POST /work-orders/{workOrderId}/construction`, `GET /work-orders/{workOrderId}/route-sheet` y su `document` |
| DTC-21 | 28 | Modificar hoja de ruta | `PUT /work-orders/{workOrderId}/route-sheet`, `GET /process-types/names` |
| DTC-16 | 30 | Registrar finalización de trabajo | `GET` y `POST /work-orders/{workOrderId}/completion` y su `draft`, `GET /employees/names` |
| DTC-23 | 31 | Registrar entrega de trabajo | `POST /deliveries` |
| DTC-200 | 46 | Modificar empleado | `PATCH /employees/{employeeId}` |
| DTC-202 | 48 | Registrar baja de empleado | `DELETE /employees/{employeeId}` |

El detalle de lo que los sprints anteriores habían definido (alcance, decisiones
D-01 a D-129) se conserva en las secciones 7, 8 y 9.

## Tabla de contenidos

- [1. Resumen de Endpoints](#1-resumen-de-endpoints)
- [2. Enumerados](#2-enumerados)
- [3. Endpoints](#3-endpoints)
    - [3.1 Sesión: /auth](#31-sesión-auth)
    - [3.2 Empleados: /employees](#32-empleados-employees)
    - [3.3 Usuarios: /users](#33-usuarios-users)
    - [3.4 Tipos de proceso: /process-types](#34-tipos-de-proceso-process-types)
    - [3.5 Tipo de cambio: /exchange-rate](#35-tipo-de-cambio-exchange-rate)
    - [3.6 Materiales: /materials](#36-materiales-materials)
    - [3.7 Proveedores: /suppliers](#37-proveedores-suppliers)
    - [3.8 Rubros: /categories](#38-rubros-categories)
    - [3.9 Fábricas: /factories](#39-fábricas-factories)
    - [3.10 Encargados: /managers](#310-encargados-managers)
    - [3.11 Solicitudes de cotización](#311-solicitudes-de-cotización)
    - [3.12 Cotizaciones](#312-cotizaciones)
    - [3.13 Ítems y piezas](#313-ítems-y-piezas)
    - [3.14 Condiciones comerciales](#314-condiciones-comerciales)
    - [3.15 Archivos: /files](#315-archivos-files)
    - [3.16 Órdenes de compra](#316-órdenes-de-compra)
    - [3.17 Órdenes de trabajo: /work-orders](#317-órdenes-de-trabajo-work-orders)
    - [3.18 Entregas: /deliveries](#318-entregas-deliveries)
- [4. Información general](#4-información-general)
- [5. Convenciones de respuestas](#5-convenciones-de-respuestas)
- [6. Códigos HTTP](#6-códigos-http)
- [7. Cambios respecto del Sprint 4](#7-cambios-respecto-del-sprint-4)
- [8. Observaciones](#8-observaciones)
- [9. Resumen por historia](#9-resumen-por-historia)

---

## 1. Resumen de Endpoints

| Método   | Endpoint                                                     | Autenticación | Rol (lectura / escritura) | Descripción                                 | CU         | Sprint |
| -------- | ------------------------------------------------------------ | :-----------: | ------------------------- | ------------------------------------------- | ---------- | :----: |
| `POST`   | `/auth/login`                                                |      No       | -                         | Iniciar sesión                              | 53         |   2    |
| `POST`   | `/auth/refresh`                                              |   Cookie ¹    | -                         | Renovar el token de acceso                  | 53         |   2    |
| `POST`   | `/auth/logout`                                               |   Cookie ¹    | -                         | Cerrar sesión                               | 52         |   2    |
| `POST`   | `/auth/change-password`                                      |      Sí       | Cualquiera (US)           | Cambiar la contraseña propia                | 54         |   3    |
| `GET`    | `/health/db`                                                 |      No       | -                         | Estado del servicio y de la base            | -          |   1    |
| `POST`   | `/employees`                                                 |      Sí       | `AS`                      | Registrar empleado                          | 45         |   2    |
| `GET`    | `/employees`                                                 |      Sí       | `AS`                      | Consultar empleados                         | 47         |   2    |
| `GET`    | `/employees/{employeeId}`                                    |      Sí       | `AS`                      | Consultar empleado                          | 47         | 2 ² |
| `GET` | `/employees/names` | Sí | `JT` | Nombres de los empleados activos | 30 | **5** |
| `PATCH` | `/employees/{employeeId}` | Sí | `AS` | Modificar empleado | 46 | **5** |
| `DELETE` | `/employees/{employeeId}` | Sí | `AS` | Dar de baja empleado (con su usuario) | 48 | **5** |
| `POST`   | `/users`                                                     |      Sí       | `AS`                      | Registrar usuario                           | 05         |   2    |
| `GET`    | `/users`                                                     |      Sí       | `AS`                      | Consultar usuarios                          | 07         |   2    |
| `GET`    | `/users/{userId}`                                            |      Sí       | `AS`                      | Consultar usuario                           | 07         |   2    |
| `POST`   | `/process-types`                                             |      Sí       | `AT` o `EC`               | Registrar tipo de proceso                   | 09         |   2    |
| `GET`    | `/process-types`                                             |      Sí       | `AT` o `EC`               | Consultar tipos de proceso                  | 11         |   2    |
| `GET`    | `/process-types/{processTypeId}`                             |      Sí       | `AT` o `EC`               | Consultar tipo de proceso                   | 11         |   2    |
| `PATCH`  | `/process-types/{processTypeId}`                             |      Sí       | `AT` o `EC`               | Modificar tipo de proceso                   | 10         |   2    |
| `GET`    | `/process-types/{processTypeId}/history`                     |      Sí       | `AT` o `EC`               | Consultar el historial de precios           | 10, 11     |   2    |
| `GET` | `/process-types/names` | Sí | `JT` | Tipos de proceso, sin precios | 28, 30 | **5** |
| `GET`    | `/exchange-rate`                                             |      Sí       | `AT`, `EC` o `JT` | Consultar el tipo de cambio actual          | 09, 10, 14 | 2 ² |
| `POST`   | `/materials`                                                 |      Sí       | `AT`, `EC` o `JT` | Registrar material                          | 37         | 2 ² |
| `GET`    | `/materials`                                                 |      Sí       | `AT`, `EC` o `JT` | Consultar materiales (`search` nuevo)       | 39, 14.1   | 2 ² |
| `GET`    | `/materials/names`                                           |      Sí       | `AT`, `EC` o `JT` | Consultar los nombres de material           | 37, 39     | 2 ² |
| `POST`   | `/suppliers`                                                 |      Sí       | `AT`, `EC` o `JT` | Registrar proveedor                         | 33         | 1 ² |
| `GET`    | `/suppliers`                                                 |      Sí       | `AT`, `EC` o `JT` | Consultar proveedores                       | 35         | 1 ² |
| `GET`    | `/suppliers/{supplierId}`                                    |      Sí       | `AT` o `EC`               | Consultar proveedor                         | 35         |   1    |
| `PATCH`  | `/suppliers/{supplierId}`                                    |      Sí       | `AT` o `EC`               | Modificar proveedor                         | 34         |   1    |
| `DELETE` | `/suppliers/{supplierId}`                                    |      Sí       | `AT` o `EC`               | Dar de baja proveedor                       | 36         |   1    |
| `POST`   | `/categories`                                                |      Sí       | `ERP`                     | Registrar rubro                             | 41         |   1    |
| `GET`    | `/categories`                                                |      Sí       | `ERP`                     | Consultar rubros                            | 43         |   1    |
| `GET`    | `/categories/{categoryId}`                                   |      Sí       | `ERP`                     | Consultar rubro                             | 43         |   1    |
| `PATCH`  | `/categories/{categoryId}`                                   |      Sí       | `ERP`                     | Modificar rubro                             | 42         |   1    |
| `POST`   | `/categories/{categoryId}/restore`                           |      Sí       | `ERP`                     | Reactivar rubro                             | 44         |   1    |
| `DELETE` | `/categories/{categoryId}`                                   |      Sí       | `ERP`                     | Dar de baja rubro                           | 44         |   1    |
| `POST`   | `/factories`                                                 |      Sí       | `ERP`                     | Registrar fábrica                           | 58         |  1 ²   |
| `GET`    | `/factories`                                                 |      Sí       | `ERP` o `EC`              | Consultar fábricas                          | 60, 15     |  1 ²   |
| `GET`    | `/factories/{factoryId}`                                     |      Sí       | `ERP` o `EC`              | Consultar fábrica                           | 60         |  1 ²   |
| `PATCH`  | `/factories/{factoryId}`                                     |      Sí       | `ERP`                     | Modificar fábrica                           | 59         |  1 ²   |
| `DELETE` | `/factories/{factoryId}`                                     |      Sí       | `ERP`                     | Dar de baja fábrica (con sus encargados)    | 61         |  1 ²   |
| `POST`   | `/factories/{factoryId}/managers`                            |      Sí       | `ERP`                     | Registrar encargado                         | 01         |   1    |
| `GET`    | `/managers`                                                  |      Sí       | `ERP` o `EC`              | Consultar encargados                        | 03, 13, 15 |  1 ²   |
| `GET`    | `/factories/{factoryId}/managers/{managerId}`                |      Sí       | `ERP`                     | Consultar encargado                         | 03         |   1    |
| `PATCH`  | `/factories/{factoryId}/managers/{managerId}`                |      Sí       | `ERP`                     | Modificar encargado                         | 02         |   1    |
| `DELETE` | `/factories/{factoryId}/managers/{managerId}`                |      Sí       | `ERP`                     | Dar de baja encargado                       | 04         |   1    |
| `GET`    | `/factories/{factoryId}/parts`                               |      Sí       | `EC`                      | Buscar piezas por número de plano           | 14.1       |   3    |
| `GET`    | `/factories/{factoryId}/parts/without-drawing`               |      Sí       | `EC`                      | Consultar piezas sin plano                  | 14.1       |   3    |
| `GET`    | `/factories/{factoryId}/parts/history`                       |      Sí       | `EC`                      | Historial de cotizaciones de un plano       | 16, 17     | 4 ² |
| `POST`   | `/quotation-requests`                                        |      Sí       | `ERP`                     | Registrar solicitud de cotización           | 13         |   3    |
| `GET`    | `/quotation-requests`                                        |      Sí       | `ERP` o `EC`              | Consultar solicitudes                       | 13, 14, 67 |  3 ²   |
| `GET`    | `/quotation-requests/{requestId}`                            |      Sí       | `ERP` o `EC`              | Consultar solicitud                         | 13, 14, 67 |  3 ²   |
| `POST`   | `/quotation-requests/{requestId}/dismissal`                  |      Sí       | `EC`                      | Desestimar solicitud                        | 62         | 4  |
| `GET`    | `/quotation-assignees`                                       |      Sí       | `ERP` o `EC`              | Nombres de los EC activos                   | 13         |   3    |
| `POST`   | `/quotation-requests/{requestId}/documents`                  |      Sí       | `ERP`                     | Pedir la subida de un archivo               | 13         |   3    |
| `POST`   | `/quotation-requests/{requestId}/documents/{fileId}/confirm` |      Sí       | `ERP`                     | Confirmar la subida                         | 13         |   3    |
| `GET`    | `/files/{fileId}`                                            |      Sí       | `ERP`, `EC` o `JT` ⁴      | Consultar archivo (estado y miniatura)      | 13, 14.1, 19 |  3 ²   |
| `GET`    | `/files/{fileId}/preview`                                    |      Sí       | `ERP`, `EC` o `JT` ⁴      | Vista previa para la web                    | 13, 14.1, 19 |  3 ²   |
| `GET`    | `/files/{fileId}/printable`                                  |      Sí       | `ERP`, `EC` o `JT` ⁴      | PDF imprimible de un modelo 3D              | 14.1, 19   |  3 ²   |
| `GET`    | `/files/{fileId}/download`                                   |      Sí       | `ERP`, `EC` o `JT` ⁴      | Descargar el original (auditado)            | 13, 14.1, 19 |  3 ²   |
| `POST`   | `/quotations`                                                |      Sí       | `EC`                      | Crear cotización (borrador)                 | 14         |   3    |
| `GET`    | `/quotations`                                                |      Sí       | `ERP` o `EC`              | Consultar cotizaciones                      | 15         |   3    |
| `GET`    | `/quotations/{quotationId}`                                  |      Sí       | `ERP` o `EC` ³            | Consultar cotización                        | 14 – 17, 23 | 3 ² |
| `PATCH`  | `/quotations/{quotationId}`                                  |      Sí       | `EC`                      | Modificar datos generales del borrador      | 14         |   3    |
| `DELETE` | `/quotations/{quotationId}`                                  |      Sí       | `EC`                      | Eliminar borrador                           | 14         |   3    |
| `POST`   | `/quotations/{quotationId}/issue`                            |      Sí       | `EC`                      | Emitir cotización                           | 14         |   3    |
| `POST`   | `/quotations/{quotationId}/report`                           |      Sí       | `EC`                      | Generar el informe en PDF                   | 20         | 4  |
| `GET` | `/quotations/{quotationId}/send-document/options` | Sí | `EC` | Canales, destinatario y textos propuestos | 21 | **5** |
| `POST` | `/quotations/{quotationId}/send-document` | Sí | `EC` | Enviar el informe por correo o WhatsApp | 21 | **5** |
| `GET`    | `/quotation-responsibles`                                    |      Sí       | `ERP` o `EC`              | Nombres de los responsables de cotizaciones | 15         |   3    |
| `POST`   | `/quotations/{quotationId}/items`                            |      Sí       | `EC`                      | Agregar ítem (con componentes)              | 14.1, 14.2, 17 |  3 ²   |
| `PATCH`  | `/quotations/{quotationId}/items/{itemId}`                   |      Sí       | `EC`                      | Modificar ítem (con componentes)            | 14.1, 14.2 |  3 ²   |
| `DELETE` | `/quotations/{quotationId}/items/{itemId}`                   |      Sí       | `EC`                      | Eliminar ítem                               | 14.1       |   3    |
| `PUT`    | `/quotations/{quotationId}/commercial-conditions`            |      Sí       | `EC`                      | Registrar condiciones comerciales           | 14.3       |   3    |
| `POST`   | `/quotations/{quotationId}/purchase-order-documents`         |      Sí       | `ERP`                     | Pedir la subida del documento de la OC      | 23         | 4  |
| `POST`   | `/quotations/{quotationId}/purchase-order-documents/{fileId}/confirm` |  Sí   | `ERP`                     | Confirmar la subida del documento de la OC  | 23         | 4  |
| `POST`   | `/quotations/{quotationId}/purchase-order`                   |      Sí       | `ERP`                     | Registrar orden de compra (adjudicar)       | 23         | 4  |
| `GET`    | `/work-orders`                                               |      Sí       | `JT` o `ERP`              | Consultar órdenes de trabajo                | 19, 29     | 4 ² |
| `GET`    | `/work-orders/{workOrderId}`                                 |      Sí       | `JT` o `ERP`              | Consultar orden de trabajo                  | 19         | 4 ² |
| `GET` | `/work-orders/{workOrderId}/material-purchases` | Sí | `JT` o `ERP` | Consultar materiales cotizados y compras | 25, 26 | **5** |
| `POST` | `/work-orders/{workOrderId}/material-purchases` | Sí | `JT` | Registrar compra de material | 25 | **5** |
| `PATCH` | `/work-orders/{workOrderId}/material-purchases/{purchaseId}` | Sí | `JT` | Corregir una compra | 25 | **5** |
| `POST` | `/work-orders/{workOrderId}/material-reception` | Sí | `JT` | Registrar recepción de material | 26 | **5** |
| `POST` | `/work-orders/{workOrderId}/construction` | Sí | `JT` | Iniciar la construcción | 27 | **5** |
| `GET` | `/work-orders/{workOrderId}/route-sheet` | Sí | `JT`, `ERP` o `EC` | Consultar la hoja de ruta | 16, 27, 28, 30 | **5** |
| `PUT` | `/work-orders/{workOrderId}/route-sheet` | Sí | `JT` | Modificar la hoja de ruta | 28 | **5** |
| `POST` | `/work-orders/{workOrderId}/route-sheet/document` | Sí | `JT`, `ERP` o `EC` | Generar el PDF de la hoja de ruta | 27, 30 | **5** |
| `GET` | `/work-orders/{workOrderId}/completion` | Sí | `JT` | Datos para registrar la finalización | 30 | **5** |
| `PUT` | `/work-orders/{workOrderId}/completion/draft` | Sí | `JT` | Guardar el avance de la finalización | 30 | **5** |
| `POST` | `/work-orders/{workOrderId}/completion` | Sí | `JT` | Registrar la finalización | 30 | **5** |
| `POST` | `/deliveries` | Sí | `ERP` | Registrar entrega de trabajo | 31 | **5** |

¹ No llevan `Authorization`: la sesión se identifica con la cookie
`refresh_token` que emite el login (ver [§3.1](#31-sesión-auth)).

² Endpoint de un sprint anterior que un sprint posterior modifica. Los cambios
del Sprint 5 están en [§7.2](#72-endpoints-de-sprints-anteriores-que-cambian);
los de los sprints 3 y 4, en el historial de la sección 7.

³ El Encargado de Recepción la recibe sin el desglose de costos de los ítems
(D-65).

⁴ El Jefe de Taller, solo los archivos vinculados al ítem de una orden de
trabajo o a sus componentes (D-110, D-123).

En total, **90 endpoints**: 22 del Sprint 1, 18 del Sprint 2, 24 del Sprint 3
(el contrato del Sprint 3 decía 25, pero su tabla tiene 24), 8 del Sprint 4 y
**18 nuevos del Sprint 5**. La columna **Rol** sale de la
[matriz de permisos](#permisos-por-rol) de la sección 4. "`AT` o `EC`" significa
que alcanza con tener uno de los dos.

Los controles diarios de vencimiento de ofertas (CU-22) y de trabajos demorados
(CU-29) no tienen endpoint: los corre el backend
([Procesos programados](#procesos-programados)).

---

## 2. Enumerados

Valores cerrados del contrato. El backend envía y recibe el código; el rótulo en
castellano lo pone el cliente al mostrarlo.

### `Role`

| Código | Rótulo                    | Descripción (la que muestra el prototipo al asignar roles)                                                           |
| ------ | ------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `JT`   | Jefe de Taller            | Coordina y supervisa las órdenes de trabajo en el taller. No ve precios ni costos.                                   |
| `ERP`  | Encargado de Recepción    | Registra las solicitudes de cotización y mantiene clientes, fábricas y rubros.                                       |
| `EC`   | Encargado de Cotización   | Elabora y administra las cotizaciones solicitadas por los clientes. Incluye los permisos del Administrativo Técnico. |
| `ER`   | Encargado de Reportes     | Obtiene información estadística y gerencial de la actividad.                                                         |
| `AT`   | Administrativo Técnico    | Administra los catálogos de materiales, tipos de proceso y proveedores.                                              |
| `AS`   | Administrador del Sistema | Gestiona empleados y usuarios, y asigna sus roles.                                                                   |

La descripción del `JT` es la del prototipo. Desde el Sprint 5 ve algunos importes: los
de las compras y los desvíos que no son de mano de obra (RN42; D-136, DOC-76).

Es un catálogo cerrado (RN44): los roles se corresponden con los actores internos
del sistema y no se administran. Un usuario puede tener **más de un rol**; sus
permisos son la suma de los de cada uno.

El orden de la tabla es el del prototipo. Las listas de roles que devuelve la API
vienen siempre en ese orden, sin importar el orden en que se enviaron.

### `EmployeePosition`

Puesto del empleado.

| Código           | Rótulo         |
| ---------------- | -------------- |
| `ADMINISTRATION` | Administración |
| `WORKSHOP_HEAD`  | Jefe de taller |
| `HEAD`           | Jefe           |
| `EMPLOYEE`       | Empleado       |

No confundir con `Role`: el puesto es un dato del empleado; el rol es un permiso
del usuario (RN44). Un empleado con puesto "Jefe de taller" no tiene el rol `JT`
salvo que su usuario lo tenga asignado.

### `UserStatus`

Estado de un usuario. Lo calcula el backend; no se envía en ningún cuerpo.

| Código     | Rótulo    | Significado                                                              |
| ---------- | --------- | ------------------------------------------------------------------------ |
| `ACTIVE`   | Activo    | Puede iniciar sesión                                                     |
| `BLOCKED`  | Bloqueado | Tiene un bloqueo temporal vigente por intentos fallidos. Se levanta solo |
| `INACTIVE` | Inactivo  | Dado de baja (o su empleado fue dado de baja). No puede iniciar sesión   |

Si un usuario está dado de baja y además bloqueado, su estado es `INACTIVE`.

El bloqueo es **temporal y automático** (D-06, D-53): no es un dato del usuario sino
un contador de intentos fallidos con vencimiento, así que se levanta solo al pasar
el tiempo y no hay nada que desbloquear a mano.

### `SupplierType`

Tipo de proveedor (Sprint 1). Un proveedor tiene **un solo tipo**.

| Código        | Rótulo      | Se elige en el ítem de cotización como proveedor de… |
| ------------- | ----------- | ---------------------------------------------------- |
| `MATERIAL`    | Material    | El material                                          |
| `PROCESS`     | Tercerizado | Un proceso tercerizado                               |
| `PAINT`       | Pintura     | El insumo de pintura                                 |
| `REPLACEMENT` | Repuesto    | Un repuesto                                          |

El prototipo permite varios tipos por proveedor; lo implementado admite uno
solo (ver DOC-07 en `docs/seguimiento/inconsistencias-documentales.md`). Este
contrato sigue lo implementado.

### `QuotationRequestStatus`

Estado de una solicitud de cotización (RN45, `06-maquinas-de-estado.md` §2). Lo
calcula el backend; no se envía en ningún cuerpo.

| Código         | Rótulo        | Significado                                                                          |
| -------------- | ------------- | ------------------------------------------------------------------------------------ |
| `PENDING`      | Pendiente     | Registrada, sin cotizaciones. Está en la cola del Encargado de Cotización asignado   |
| `IN_QUOTATION` | En cotización | Tiene al menos una cotización y la demanda sigue abierta                             |
| `CONCLUDED`    | Concretada    | Todas sus cotizaciones están en un estado final y al menos una fue adjudicada. Final |
| `DISMISSED`    | Desestimada   | La demanda terminó sin trabajo. Final                                                |

Solo `PENDING` e `IN_QUOTATION` admiten nuevas cotizaciones. Desde el Sprint 4
se llega a `CONCLUDED` (al adjudicar o al vencer la última cotización abierta,
CU-23 y CU-22) y a `DISMISSED` (al desestimarla, CU-62).

| Pasa a         | Cuándo                                                                                                                                                                                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `IN_QUOTATION` | Se crea su primera cotización                                                                                                                                                                                                                                             |
| `PENDING`      | Se elimina su único borrador                                                                                                                                                                                                                                              |
| `CONCLUDED`    | Una de sus cotizaciones llega a un estado final (`EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED`) o se elimina un borrador, y entonces **todas** sus cotizaciones están en un estado final con al menos una adjudicada. Si todas vencieron sin adjudicarse, sigue en `IN_QUOTATION` |
| `DISMISSED`    | Un Encargado de Cotización la desestima ([`POST …/dismissal`](#post-quotation-requestsrequestiddismissal))                                                                                                                                                                |

### `QuotationStatus`

Estado de una cotización (RN31, `06-maquinas-de-estado.md` §1). Lo calcula el
backend.

| Código              | Rótulo             | Significado                                          |
| ------------------- | ------------------ | ---------------------------------------------------- |
| `DRAFT`             | Borrador           | Creada, en carga. Se modifica, se elimina y se emite |
| `QUOTED`            | Cotizado           | Emitida y vigente                                    |
| `EXPIRED`           | Vencido            | Venció sin adjudicarse. Final                        |
| `AWARDED`           | Adjudicado         | El cliente aprobó todos los ítems. Final             |
| `PARTIALLY_AWARDED` | Adjudicado parcial | El cliente aprobó algunos ítems. Final               |

| Pasa a                          | Cuándo                                                                                                                       |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `QUOTED`                        | Se emite (`POST …/issue`)                                                                                                    |
| `EXPIRED`                       | El control diario la encuentra en `QUOTED` con `expiresAt` anterior a la fecha del día ([Procesos programados](#procesos-programados)) |
| `AWARDED` / `PARTIALLY_AWARDED` | Se registra su orden de compra con todos sus ítems o con algunos ([3.16](#316-órdenes-de-compra))                            |

Una cotización `QUOTED` cuyo `expiresAt` ya pasó pero que el control diario
todavía no marcó **se trata como vencida**: no se adjudica y no impide desestimar
la solicitud, y cuenta como vencida para el aviso de ofertas vencidas (D-117). Modificar una cotización emitida (CU-18) y recotizar una
vencida (CU-64) son de sprints posteriores.

### `Currency`

Moneda de una cotización (RN28). Se elige al crearla y no cambia.

| Código | Rótulo        |
| ------ | ------------- |
| `ARS`  | Pesos (ARS)   |
| `USD`  | Dólares (USD) |

### `ItemType`

Tipo de ítem de cotización (RN10).

| Código        | Rótulo           |
| ------------- | ---------------- |
| `SINGLE_PART` | Pieza individual |
| `ASSEMBLY`    | Conjunto         |
| `REPAIR`      | Reparación       |

Desde el Sprint 4 se aceptan los tres (CU-14.2). Un conjunto o una reparación
tiene **componentes**, que son a su vez ítems de cualquiera de los tres tipos, en
cualquier nivel de profundidad (RN11); en un conjunto o una reparación el
material es opcional (RN12). El tipo no cambia después del alta.

### `DocumentType`

Tipo de un archivo: los cuatro grupos de la documentación de una solicitud
(HU-13) y, desde el Sprint 4, el documento de una orden de compra (CU-23) y el
documento de una cotización (CU-20).

| Código           | Rótulo                     | Extensiones admitidas                                | Cantidad                     |
| ---------------- | -------------------------- | ---------------------------------------------------- | ---------------------------- |
| `REQUEST_PDF`    | PDF de la solicitud        | `pdf`                                                | 0 o 1 por solicitud          |
| `DRAWING`        | Planos                     | `pdf`, `dwg`, `dxf`                                  | 0 o más por solicitud        |
| `PATTERN_PHOTO`  | Fotos de pieza patrón      | `jpg`, `jpeg`, `png`                                 | 0 o más por solicitud        |
| `MODEL_3D`       | Diseños 3D                 | `step`, `stp`, `iges`, `igs`, `sldprt`, `stl`, `obj` | 0 o más por solicitud        |
| `PURCHASE_ORDER` | Documento de orden de compra | `pdf`, `xlsx`, `jpg`, `jpeg`, `png`                | 0 o 1 por orden de compra    |
| `QUOTE_DOCUMENT` | Documento de la cotización | `pdf`                                                | 1 por informe generado       |

Las extensiones se comparan sin distinguir mayúsculas. No hay tope de archivos
por solicitud; cada archivo pesa como máximo **50 MB** (RNF07). IGES, STL y OBJ
se suman a los formatos de HU-13 (D-59). `PURCHASE_ORDER` no se sube con la
solicitud sino con la cotización ([3.16](#316-órdenes-de-compra)). `QUOTE_DOCUMENT`
no se sube: lo genera el backend con el informe de la cotización
([3.12](#312-cotizaciones), D-128).

### `FileCategory`

Clase de vista previa de un archivo. Sale de su extensión ([3.15](#315-archivos-files)).

| Código    | Rótulo | Extensiones                                          | Visor del cliente |
| --------- | ------ | ---------------------------------------------------- | ----------------- |
| `TWO_D`   | 2D     | `pdf`, `dwg`, `dxf`                                  | pdf.js            |
| `THREE_D` | 3D     | `step`, `stp`, `iges`, `igs`, `sldprt`, `stl`, `obj` | three.js          |
| `IMAGE`   | Imagen | `jpg`, `jpeg`, `png`                                 | `<img>` con zoom  |
| `OTHER`   | Otro   | `xlsx` (Sprint 4)                                    | Ninguno: se descarga |

Un archivo `OTHER` no se procesa: al confirmarse la subida queda directamente en
`NO_PREVIEW` y solo se descarga. Un `.sldprt` tampoco tiene conversor (ADR-017) y
termina en el mismo estado.

### `PreviewStatus`

Estado de la vista previa de un archivo. Lo calcula el backend.

| Código       | Rótulo           | Significado                                                                             |
| ------------ | ---------------- | --------------------------------------------------------------------------------------- |
| `PROCESSING` | Procesando       | Se está generando la miniatura y la vista web                                           |
| `READY`      | Listo            | Miniatura y vista web disponibles                                                       |
| `NO_PREVIEW` | Sin vista previa | La conversión falló: se muestra el ícono del tipo y solo se puede descargar el original |

### `PreviewFormat`

Formato de la vista web de un archivo.

| Código  | Qué es                                                         |
| ------- | -------------------------------------------------------------- |
| `PDF`   | Un PDF: el original, o el generado a partir de un DWG o un DXF |
| `GLB`   | Un modelo glTF binario, comprimido con Draco si viene de CAD   |
| `IMAGE` | La imagen original (JPG o PNG)                                 |

### `MeasureUnit`

Unidad en la que se cotiza el material de un ítem (RN14).

| Código | Rótulo         | El precio del material es… |
| ------ | -------------- | -------------------------- |
| `KG`   | Kilogramo (kg) | Por kilogramo              |
| `M`    | Metro (m)      | Por metro                  |

La elige el Encargado de Cotización al cargar el material; no se deduce de la
presentación, que es texto libre (D-62).

### `PartMode`

Cómo se identifica la pieza de un ítem nuevo (HU-14.1, escenarios 1 a 12). Se
usa en el cuerpo de [`POST /quotations/{quotationId}/items`](#post-quotationsquotationiditems)
y, desde el Sprint 4, en cada componente nuevo de un conjunto o una reparación
(también dentro de un `PATCH`).

| Código                | Cuándo                                                                                     | Efecto                                                         |
| --------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| `EXISTING`            | El EC confirma que el ítem corresponde a una pieza de la fábrica (con plano o sin plano)   | El ítem se vincula a esa pieza                                 |
| `NEW`                 | El número de plano no existe en la fábrica                                                 | Se registra una pieza con ese plano y revisión                 |
| `NEW_REVISION`        | El plano existe en la fábrica con otras revisiones y el EC indica "revisión nueva"         | Se registra una pieza distinta con el mismo plano              |
| `NEW_VARIANT`         | El plano y la revisión existen y el EC indica "variante nueva", describiendo la diferencia | Se registra una pieza distinta con el mismo plano y revisión   |
| `NEW_WITHOUT_DRAWING` | La pieza no tiene plano y no está entre las piezas sin plano de la fábrica                 | Se registra una pieza con un código interno nuevo (`OXY-0003`) |

### `WorkOrderStatus`

Estado de una orden de trabajo (RN37, `06-maquinas-de-estado.md` §3). Lo calcula
el backend. El orden de la tabla es el del avance del trabajo.

| Código                      | Rótulo                          | Significado                                                                 |
| --------------------------- | ------------------------------- | --------------------------------------------------------------------------- |
| `PENDING_MATERIAL_PURCHASE` | Pendiente de compra de material | Estado inicial si el ítem o algún componente tiene material cotizado        |
| `MATERIAL_ORDERED`          | Material pedido                 | Todos los materiales tienen su compra registrada (CU-25)                    |
| `PENDING_CONSTRUCTION`      | Pendiente de construcción       | Estado inicial si no hay material cotizado; o el material ya se recibió     |
| `IN_CONSTRUCTION`           | En construcción                 | Se inició la construcción y se generó la hoja de ruta (CU-27)               |
| `FINISHED`                  | Finalizado                      | Se registró la hoja de ruta completada (CU-30)                              |
| `DELIVERED`                 | Entregado                       | Se entregó toda la cantidad (CU-31)                                         |
| `INVOICED`                  | Facturado                       | Se facturó toda la cantidad (CU-32). Final                                  |
| `CANCELLED`                 | Cancelado                       | Se canceló antes de finalizar (CU-24). Final                                |

Una orden de trabajo **nace** en `PENDING_MATERIAL_PURCHASE` o en
`PENDING_CONSTRUCTION` (CU-23) y desde el Sprint 5 avanza hasta `DELIVERED`: las
transiciones están en [3.17](#317-órdenes-de-trabajo-work-orders). `INVOICED` (CU-32) y
`CANCELLED` (CU-24) son de sprints posteriores: se definen para que el listado y sus
filtros no cambien cuando lleguen.

**Demorada** no es un estado sino una marca (`delayed`), que no cambia el estado
(RN38, [3.17](#317-órdenes-de-trabajo-work-orders)).

### `PurchaseOrderType`

Tipo de orden de compra (RN33, CU-23).

| Código     | Rótulo   | Qué es                                                                        |
| ---------- | -------- | ----------------------------------------------------------------------------- |
| `FORMAL`   | Formal   | Documento del cliente (PDF o Excel por correo): número, fecha y documento     |
| `INFORMAL` | Informal | Aprobación por WhatsApp: sin número; la referencia interna es `OCI-COT-123-1` |

### `ReportComponents`

Cómo muestra el informe de cotización los componentes de los conjuntos y las
reparaciones (RN30, CU-20).

| Código        | Rótulo                 | Qué muestra                                                                                                                  |
| ------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `NONE`        | No mostrarlos          | Solo el ítem de primer nivel con su precio                                                                                   |
| `DESCRIPTION` | Descripción sin precio | Cada componente con su pieza, descripción y cantidad, sin importes                                                           |
| `WITH_PRICE`  | Con precio             | El costo total de cada componente de primer nivel y una línea "Trabajos propios del conjunto", sin desglose. Exige `ITEMIZED` |

### `ReportDiscounts`

Cómo muestra el informe los descuentos (RN30, CU-20).

| Código     | Rótulo         | Qué muestra                                                            |
| ---------- | -------------- | ---------------------------------------------------------------------- |
| `ITEMIZED` | Discriminados  | Por ítem: el importe, cada descuento y el total del ítem               |
| `INCLUDED` | Incluidos      | Solo el precio unitario y el total, ya con los descuentos, sin nombrarlos |

### `HistoryActor`

Quién produjo un cambio de estado del historial (RN49).

| Código   | Rótulo  | Cuándo                                                                     |
| -------- | ------- | -------------------------------------------------------------------------- |
| `USER`   | Usuario | Una operación de un usuario: viene con su `id`, nombre y apellido          |
| `SYSTEM` | Sistema | Un control automático (vencimiento de ofertas); el prototipo dice "Sistema (control diario)" |

### `PurchaseUnit`

**Sprint 5.** Unidad en la que se compra un material (CU-25). Es más amplia que
[`MeasureUnit`](#measureunit), la de la cotización (D-135).

| Código | Rótulo         |
| ------ | -------------- |
| `KG`   | Kilogramo (kg) |
| `M`    | Metro (m)      |
| `UNIT` | Unidad (u)     |
| `L`    | Litro (L)      |

### `PurchaseKind`

**Sprint 5.** Tipo de una compra de material (CU-25).

| Código       | Rótulo           | Qué es                                                    |
| ------------ | ---------------- | --------------------------------------------------------- |
| `QUOTED`     | Compra cotizada  | Satisface un material cotizado. Una por material          |
| `ADDITIONAL` | Compra adicional | No estaba cotizada. No cambia el estado de la orden       |

### `RouteSheetStatus`

**Sprint 5.** En qué punto está una hoja de ruta. Lo calcula el backend a partir del
estado de la OT.

| Código        | Significado                                                        |
| ------------- | ------------------------------------------------------------------ |
| `PREVIEW`     | Todavía no existe: es lo que se generaría al iniciar la construcción |
| `IN_PROGRESS` | Vigente: se puede modificar y completar                            |
| `COMPLETED`   | Completada al finalizar el trabajo. No cambia más                  |

### `RouteProcessOrigin`

**Sprint 5.** De dónde sale un proceso de la hoja de ruta (RN39).

| Código      | Rótulo          | Cuándo                                                       |
| ----------- | --------------- | ------------------------------------------------------------ |
| `QUOTED`    | Cotizado        | Copia de un proceso o del pintado cotizado (CU-27)           |
| `ADDED`     | No cotizado     | Agregado al modificar la hoja (CU-28)                        |
| `UNPLANNED` | No planificado  | Agregado al registrar la finalización (CU-30)                |

### `WorkOrderEventType`

**Sprint 5.** Qué registra cada elemento de `events` de una OT
([3.17](#el-historial-de-modificaciones-events)).

| Código                           | Rótulo                                | CU |
| -------------------------------- | ------------------------------------- | -- |
| `PURCHASE_REGISTERED`            | Compra de material registrada         | 25 |
| `ADDITIONAL_PURCHASE_REGISTERED` | Compra adicional registrada           | 25 |
| `PURCHASE_CORRECTED`             | Compra corregida                      | 25 |
| `MATERIAL_RECEIVED_LATE`         | Recepción registrada con fecha anterior | 26 |
| `ROUTE_SHEET_MODIFIED`           | Hoja de ruta modificada               | 28 |
| `UNPLANNED_PROCESSES`            | Procesos no planificados              | 30 |
| `COMPLETION_REGISTERED`          | Hoja de ruta completada               | 30 |
| `DELIVERY_REGISTERED`            | Entrega registrada                    | 31 |

### `SendChannel`

**Sprint 5.** Canal de envío del informe (CU-21).

| Código     | Rótulo   |
| ---------- | -------- |
| `EMAIL`    | Correo   |
| `WHATSAPP` | WhatsApp |

### `SendResult`

**Sprint 5.** Resultado de un envío (CU-21).

| Código   | Rótulo  | Significado                                          |
| -------- | ------- | ---------------------------------------------------- |
| `SENT`   | Enviado | El servicio aceptó el envío                          |
| `FAILED` | Falló   | El servicio no respondió a tiempo o rechazó el envío |

### `RecipientProblem`

**Sprint 5.** Por qué no se le puede enviar el informe a un encargado por un canal
(CU-21, escenario 7).

| Código    | Significado                                                  |
| --------- | ------------------------------------------------------------ |
| `MISSING` | El encargado no tiene cargado el correo o el teléfono        |
| `INVALID` | Lo tiene cargado, pero no es un correo o un teléfono válido  |

---

## 3. Endpoints

### 3.1 Sesión: /auth

Iniciar, renovar y cerrar sesión (CU-53 y CU-52) y cambiar la contraseña
(CU-54). Las reglas completas
(duración, inactividad, bloqueo, revocación) están en [Sesión](#sesión), en la
sección 4.

La sesión usa **dos tokens**:

| Token         | Dura                         | Dónde viaja                                                                  | Para qué                                              |
| ------------- | ---------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------- |
| `accessToken` | **15 minutos**               | En el cuerpo de la respuesta; el cliente lo manda en `Authorization: Bearer` | Autenticar cada petición a la API                     |
| Refresh token | **7 días**, desde el ingreso | Solo en la cookie `refresh_token` (`HttpOnly`); nunca en el cuerpo           | Pedir un `accessToken` nuevo con `POST /auth/refresh` |

Los 7 días del refresh token son la **duración máxima de la sesión**: pasado ese
plazo hay que volver a ingresar, aunque se haya usado el sistema sin parar.
Dentro de esos 7 días, la sesión además se cierra tras **30 minutos sin
actividad** (RNF08).

La sesión también vive **en el servidor**: cada ingreso registra una sesión en
la base, con su inicio, su última actividad y, cuando termina, su fin y su
motivo. Cada petición la verifica, así que cerrar sesión la invalida de verdad
en el momento, aunque al `accessToken` le queden minutos (CU-52, escenario 3). El
último acceso de un usuario sale de sus sesiones.

---

#### `POST /auth/login`

Inicia una sesión con el nombre de usuario y la contraseña (CU-53).

**Autenticación requerida:** No.

**Cuerpo de la petición**

```json
{
	"username": "wcastro",
	"password": "Castro1977"
}
```

| Campo      | Tipo   | Requerido | Restricciones                                                |
| ---------- | ------ | :-------: | ------------------------------------------------------------ |
| `username` | String |    Sí     | No vacío. Se compara sin distinguir mayúsculas de minúsculas |
| `password` | String |    Sí     | No vacía. Se compara tal cual                                |

**Parámetros de consulta**

No requiere parámetros de consulta.

**Efectos**

- **Ingreso correcto.** Se abre una sesión nueva, el contador de intentos
  fallidos vuelve a `0` y el inicio de la sesión pasa a ser el "Último acceso"
  del usuario (`lastAccessAt`).
- **Datos incorrectos.** Suma un intento fallido. Al **quinto intento fallido
  consecutivo** desde el mismo usuario y la misma IP, el ingreso se bloquea
  **temporalmente** (RNF08) y la respuesta ya es la del bloqueo. Cada bloqueo
  nuevo dura más que el anterior: 90 segundos, 5, 15 y 30 minutos, y 1 hora.
- **Bloqueo vigente.** Se rechaza con `423` **aunque la contraseña sea
  correcta**. No suma intentos y no alarga el bloqueo. Termina solo.
- **Usuario inexistente o dado de baja.** Se rechaza con el mismo mensaje que
  una contraseña incorrecta y **cuenta como intento fallido**, igual que una
  contraseña incorrecta: así la respuesta no revela si el usuario existe.
- **Las sesiones abiertas no se cortan.** El bloqueo frena nuevos ingresos; no
  cierra las sesiones que el usuario ya tenía abiertas.
- **Campo vacío.** Se rechaza con `400` antes de intentar autenticar y **no
  cuenta como intento** (CU-53, escenario 9).

**Cómo lo usa el prototipo**

| Pantalla                             | Respuesta                 | Qué muestra                                                                                    |
| ------------------------------------ | ------------------------- | ---------------------------------------------------------------------------------------------- |
| Ingreso, usuario o contraseña vacíos | `400 VALIDATION_ERROR`    | El error debajo de cada campo vacío                                                            |
| Ingreso, datos incorrectos           | `401 INVALID_CREDENTIALS` | "Usuario o contraseña incorrectos"; conserva el usuario y limpia la contraseña                 |
| Ingreso, usuario bloqueado           | `423 USER_BLOCKED`        | El mensaje del bloqueo; conserva el usuario y limpia la contraseña                             |
| Ingreso correcto                     | `200`                     | La primera pantalla que permiten los roles, o "Todavía no hay módulos disponibles para tu rol" |

**Respuestas**

**`200 OK`**

```json
{
	"accessToken": "eyJhbGciOi...",
	"tokenType": "Bearer",
	"expiresIn": 900,
	"inactivityTimeoutSeconds": 1800,
	"sessionExpiresAt": "2026-10-22T12:30:00.000Z",
	"user": {
		"id": 1,
		"username": "wcastro",
		"employee": {
			"id": 1,
			"firstName": "Walter",
			"lastName": "Castro"
		},
		"roles": ["AS"],
		"status": "ACTIVE",
		"lastAccessAt": "2026-10-15T12:30:00.000Z",
		"createdAt": "2026-03-12T12:00:00.000Z"
	}
}
```

Además, la respuesta emite la cookie del refresh token:

```http
Set-Cookie: refresh_token=<valor opaco>; HttpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=604800
```

| Campo                      | Tipo              | Descripción                                                                                                                                             |
| -------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accessToken`              | String            | Token que el cliente envía en `Authorization: Bearer` en todas las peticiones. Opaco para el cliente                                                    |
| `tokenType`                | String            | Siempre `Bearer`                                                                                                                                        |
| `expiresIn`                | Integer           | Segundos de vida del `accessToken`: `900` (15 minutos)                                                                                                  |
| `inactivityTimeoutSeconds` | Integer           | Tiempo sin actividad tras el que la sesión se cierra, en segundos: `1800` (30 minutos). Permite que el cliente lleve su propio reloj, como el prototipo |
| `sessionExpiresAt`         | String (ISO 8601) | Fin de la sesión por su duración máxima: el ingreso más 7 días. Es también el vencimiento del refresh token                                             |
| `user`                     | Object            | El usuario de la sesión, con la misma estructura que [`GET /users/{userId}`](#get-usersuserid)                                                          |

**Sobre la cookie:** el refresh token viaja **solo** en ella, nunca en el
cuerpo, y `HttpOnly` impide que el código del navegador la lea. `Path=/api/auth`
hace que el navegador la mande únicamente a los endpoints de sesión, no al
resto de la API. `Max-Age` son los 7 días. El frontend y la API comparten origen
(nginx deriva `/api` al backend), por eso alcanza con `SameSite=Strict`.

**Sobre el `accessToken`:** el cliente lo guarda **en memoria**, no en
`localStorage`: al recargar la página se pierde y se pide uno nuevo con
[`POST /auth/refresh`](#post-authrefresh), que usa la cookie.

`user.employee` trae el nombre de la persona: es lo que el prototipo muestra en
el menú de usuario y en "Hola, Walter". `user.roles` es lo que el cliente usa
para armar el menú (ver [Permisos por rol](#permisos-por-rol)).

En esta respuesta `lastAccessAt` es el inicio de la sesión que se acaba de abrir.

**`400 Bad Request`**

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/auth/login",
	"timestamp": "2026-10-15T12:30:00.000Z",
	"details": [
		{ "field": "username", "message": "Ingresá tu nombre de usuario" },
		{ "field": "password", "message": "Ingresá tu contraseña" }
	]
}
```

**`401 Unauthorized`**

```json
{
	"statusCode": 401,
	"error": "Unauthorized",
	"code": "INVALID_CREDENTIALS",
	"message": "Usuario o contraseña incorrectos",
	"path": "/api/auth/login",
	"timestamp": "2026-10-15T12:30:00.000Z"
}
```

El mensaje es el mismo si el usuario no existe, si la contraseña es incorrecta o
si el usuario está dado de baja (CU-53, escenarios 2 y 4): no revela cuál de los
dos datos falló.

**`423 Locked`**

```json
{
	"statusCode": 423,
	"error": "Locked",
	"code": "USER_BLOCKED",
	"message": "Demasiados intentos fallidos. Esperá antes de volver a intentar.",
	"path": "/api/auth/login",
	"timestamp": "2026-10-15T12:30:00.000Z"
}
```

Se responde en el quinto intento fallido consecutivo y en todo intento posterior
mientras dure el bloqueo, con la contraseña correcta o no. **El bloqueo es
temporal**: la respuesta trae el encabezado `Retry-After` con los segundos que
faltan para poder volver a intentar, y pasado ese tiempo el ingreso vuelve a
funcionar sin que nadie intervenga (D-06, D-53).

```
Retry-After: 90
```

Además del bloqueo por usuario e IP hay uno por **solo el usuario** (25 fallos en
una hora, 15 minutos de espera), para contener los ataques repartidos entre
varias IP. La respuesta es la misma.

---

#### `POST /auth/refresh`

Entrega un `accessToken` nuevo a partir del refresh token de la cookie
`refresh_token` (CU-53).

**Autenticación requerida:** la cookie `refresh_token`, no el `accessToken`. El
`accessToken` puede estar vencido; la sesión se identifica con la cookie. El
endpoint no recibe cuerpo ni encabezado `Authorization`.

El cliente lo usa en dos momentos:

| Momento                                          | Qué pasa                                                                                                                                                                                |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Una petición responde `401 ACCESS_TOKEN_EXPIRED` | Pide un token nuevo y repite la petición. El usuario no se entera                                                                                                                       |
| Al cargar o recargar la página                   | Como el `accessToken` vive en memoria, lo pide de nuevo. Si responde `200`, la sesión sigue y el prototipo vuelve a la pantalla en la que estaba; si responde `401`, muestra el ingreso |

**Cuerpo de la petición**

No requiere cuerpo.

**Parámetros de consulta**

No requiere parámetros de consulta.

**Efectos**

- **Rotación.** En cada uso el refresh token se **reemplaza** por uno nuevo, que
  viaja en la misma cookie, y el anterior queda revocado. El nuevo vence **en el
  mismo momento** que el original (`sessionExpiresAt`): renovar no estira la
  sesión más allá de los 7 días desde el ingreso.
- **Reuso de un refresh revocado.** Si llega un refresh token que ya fue
  reemplazado, se considera robado y se **cierra la sesión entera**. La única
  excepción son los 30 segundos siguientes a la rotación, para que dos pestañas
  que renuevan a la vez no se cierren la sesión entre ellas (D-47).
- **No cuenta como actividad.** Renovar el token no corre el reloj de
  inactividad: si no, una pestaña abierta que renueva sola cada 15 minutos
  mantendría la sesión viva para siempre. Cuenta la actividad del usuario, es
  decir, las peticiones a la API con el `accessToken` (D-46).

**Respuestas**

**`200 OK`**

```json
{
	"accessToken": "eyJhbGciOi...",
	"tokenType": "Bearer",
	"expiresIn": 900,
	"inactivityTimeoutSeconds": 1800,
	"sessionExpiresAt": "2026-10-22T14:02:00.000Z",
	"user": {
		"id": 7,
		"username": "dcastro",
		"employee": {
			"id": 7,
			"firstName": "Daniel",
			"lastName": "Castro"
		},
		"roles": ["ERP", "EC"],
		"status": "ACTIVE",
		"lastAccessAt": "2026-10-15T14:02:00.000Z",
		"createdAt": "2026-03-12T12:00:00.000Z"
	}
}
```

Además, la respuesta trae la cookie con el refresh token rotado:

```http
Set-Cookie: refresh_token=<nuevo valor opaco>; HttpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=<segundos hasta sessionExpiresAt>
```

Misma estructura que la respuesta de `POST /auth/login`. `user` trae los datos
**vigentes**: si el Administrador cambió los roles del usuario después del
ingreso, ya vienen los nuevos. `lastAccessAt` sigue siendo el inicio de esta
sesión.

**`401 Unauthorized`**

La sesión se cerró por 30 minutos de inactividad:

```json
{
	"statusCode": 401,
	"error": "Unauthorized",
	"code": "SESSION_EXPIRED",
	"message": "Tu sesión expiró por inactividad",
	"path": "/api/auth/refresh",
	"timestamp": "2026-10-15T15:00:00.000Z"
}
```

O se cumplieron los 7 días desde el ingreso:

```json
{
	"statusCode": 401,
	"error": "Unauthorized",
	"code": "SESSION_EXPIRED",
	"message": "Tu sesión expiró. Volvé a ingresar.",
	"path": "/api/auth/refresh",
	"timestamp": "2026-10-22T12:31:00.000Z"
}
```

O no hay una sesión válida por cualquier otro motivo: no hay cookie, el refresh
token no existe, la sesión se cerró con `POST /auth/logout`, se detectó el reuso
de un refresh revocado, o el usuario quedó inactivo:

```json
{
	"statusCode": 401,
	"error": "Unauthorized",
	"code": "UNAUTHENTICATED",
	"message": "La autenticación es requerida.",
	"path": "/api/auth/refresh",
	"timestamp": "2026-10-15T15:00:00.000Z"
}
```

En todos los casos, la respuesta borra la cookie:

```http
Set-Cookie: refresh_token=; HttpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=0
```

y el cliente muestra el ingreso, con "Tu sesión expiró por inactividad" cuando
el `code` es `SESSION_EXPIRED`.

---

#### `POST /auth/logout`

Cierra la sesión del usuario (CU-52).

**Autenticación requerida:** No (nunca responde `401`). La sesión se identifica
con la cookie `refresh_token` o, si no llega, con el `accessToken` de
`Authorization`. Así se puede cerrar sesión aunque el `accessToken` esté vencido.

**Cuerpo de la petición**

No requiere cuerpo.

**Parámetros de consulta**

No requiere parámetros de consulta.

**Efectos**

- La sesión queda cerrada en el servidor, con su fecha y hora de fin y el motivo
  `MANUAL`. Desde la próxima petición, el `accessToken` de esa sesión responde
  `401 UNAUTHENTICATED` aunque no hayan pasado sus 15 minutos, y el refresh token
  deja de servir (CU-52, escenario 3).
- No afecta otras sesiones del mismo usuario en otros equipos.
- La confirmación "Se van a perder los datos que no guardaste" es del cliente:
  la pide antes de llamar a este endpoint.

**Respuestas**

**`204 No Content`**

La respuesta no contiene cuerpo y borra la cookie:

```http
Set-Cookie: refresh_token=; HttpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=0
```

Responde `204` **siempre**, también si la sesión ya había expirado, ya estaba
cerrada o no llegó ningún token: el usuario quería salir y ya está afuera, así
que no hay error que mostrar (CU-52, escenario 5).

---

#### `POST /auth/change-password`

Cambia la contraseña del usuario de la sesión (CU-54).

**Autenticación requerida:** Sí (`Authorization: Bearer`). Lo puede usar
cualquier usuario autenticado, tenga el rol que tenga (actor US).

**Cuerpo de la petición**

```json
{
	"currentPassword": "Castro1977",
	"newPassword": "Torno2026x"
}
```

| Campo             | Tipo   | Requerido | Restricciones                                                                                 |
| ----------------- | ------ | :-------: | --------------------------------------------------------------------------------------------- |
| `currentPassword` | String |    Sí     | "Contraseña actual". No vacía. Se compara tal cual                                            |
| `newPassword`     | String |    Sí     | "Nueva contraseña". Mínimo 8 caracteres, al menos un número (RNF08), máximo 72 bytes en UTF-8 |

**Lo que resuelve el cliente, no la API**

- **"Repetir nueva contraseña"** se compara en el formulario. Si no coincide, el
  cliente muestra "Las contraseñas nuevas no coinciden" y **no llama a la API**
  (CA-3.3). A la API llega una sola contraseña nueva.

**Orden de las validaciones**

1. Campos vacíos y política de la contraseña nueva → `400 VALIDATION_ERROR`.
2. Contraseña actual incorrecta → `400 INVALID_CURRENT_PASSWORD`.
3. Contraseña nueva igual a la actual → `400 PASSWORD_REUSED`.

**Efectos**

- La contraseña se guarda con el mismo hash con sal que en el alta (RNF08). La
  anterior deja de servir para iniciar sesión (CA-3.1).
- **Se cierran las demás sesiones abiertas del usuario**, en otros equipos o
  navegadores, con el motivo `PASSWORD_CHANGED`: desde su petición siguiente
  responden `401 UNAUTHENTICATED`. **La sesión desde la que se hizo el cambio
  sigue abierta**, con el mismo `accessToken` y el mismo refresh token (D-55).
- **Una contraseña actual incorrecta no cuenta como intento fallido** para el
  bloqueo del ingreso (D-55): ese contador es de `POST /auth/login`.
- La regla "al menos un número" se aplica solo aquí. `POST /users` mantiene su
  regla de 8 caracteres como mínimo (D-56).

**Cómo lo usa el prototipo**

"Cambiar contraseña", en el menú de usuario, abre una ventana con "Contraseña
actual", "Nueva contraseña" y "Repetir nueva contraseña". Los errores se marcan
debajo de cada campo; al terminar, muestra "Contraseña actualizada. La anterior
ya no sirve para ingresar."

**Respuestas**

**`204 No Content`**

Sin cuerpo.

**`400 Bad Request`**

Campos vacíos o contraseña nueva que no cumple la política (CA-3.4). El mensaje
indica qué requisito falta:

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/auth/change-password",
	"timestamp": "2026-11-20T12:30:00.000Z",
	"details": [
		{
			"field": "newPassword",
			"message": "La contraseña no cumple con los requisitos establecidos. Falta: al menos un número."
		}
	]
}
```

| Situación                | `field`           | `message`                                                                                                                  |
| ------------------------ | ----------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Actual vacía             | `currentPassword` | "Ingresá tu contraseña actual"                                                                                             |
| Nueva vacía              | `newPassword`     | "Ingresá la nueva contraseña"                                                                                              |
| Nueva fuera de política  | `newPassword`     | "La contraseña no cumple con los requisitos establecidos. Falta: mínimo 8 caracteres y al menos un número." (lo que falte) |
| Nueva de más de 72 bytes | `newPassword`     | "La contraseña admite como máximo 72 caracteres"                                                                           |

El tope de 72 se mide en **bytes** (UTF-8), no en caracteres: el algoritmo de hash ignora en
silencio lo que pasa del byte 72. Con letras comunes y números son lo mismo; con acentos o emojis
un carácter ocupa más de un byte y el tope se alcanza antes. El texto del mensaje no cambia.

Contraseña actual incorrecta (CA-3.2). La contraseña vigente no cambia:

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "INVALID_CURRENT_PASSWORD",
	"message": "La contraseña actual es incorrecta",
	"path": "/api/auth/change-password",
	"timestamp": "2026-11-20T12:30:00.000Z",
	"details": [
		{
			"field": "currentPassword",
			"message": "La contraseña actual es incorrecta"
		}
	]
}
```

Contraseña nueva igual a la actual (CA-3.5):

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "PASSWORD_REUSED",
	"message": "La nueva contraseña tiene que ser distinta de la actual. Elegí otra.",
	"path": "/api/auth/change-password",
	"timestamp": "2026-11-20T12:30:00.000Z",
	"details": [
		{
			"field": "newPassword",
			"message": "La nueva contraseña tiene que ser distinta de la actual. Elegí otra."
		}
	]
}
```

`INVALID_CURRENT_PASSWORD` es un `400` y no un `401` a propósito: un `401` haría
que el cliente intente renovar la sesión o la cierre (ver [Sesión](#sesión)), y
lo que corresponde es marcar el campo.

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

---

### 3.2 Empleados: /employees

**Autenticación requerida:** Sí.
**Rol requerido:** `AS`, salvo [`GET /employees/names`](#get-employeesnames) (`JT`).

Personal de la empresa (CU-45 a CU-48). Un empleado puede existir sin usuario:
no todo el personal del taller usa el sistema.

El recurso empleado tiene la siguiente estructura:

| Campo       | Tipo               | Nulo | Descripción                                             |
| ----------- | ------------------ | :--: | ------------------------------------------------------- |
| `id`        | Integer            |  No  | Identificador único                                     |
| `firstName` | String             |  No  | Nombre                                                  |
| `lastName`  | String             |  No  | Apellido                                                |
| `dni`       | String             |  No  | DNI, solo números (7 u 8). Único                        |
| `position`  | `EmployeePosition` |  No  | Puesto                                                  |
| `address`   | String \| `null`   |  Sí  | Dirección                                               |
| `email`     | String \| `null`   |  Sí  | Correo electrónico                                      |
| `phone`     | String \| `null`   |  Sí  | Teléfono                                                |
| `active`    | Boolean            |  No  | `false` si fue dado de baja                             |
| `user`      | Object \| `null`   |  Sí  | Su usuario del sistema, o `null` si no tiene. Ver abajo |
| `createdAt` | String (ISO 8601)  |  No  | Fecha y hora del alta                                   |
| `updatedAt` | String (ISO 8601)  |  No  | Fecha y hora de la última modificación                  |
| `deactivation` | Object \| `null` | Sí | **Sprint 5.** Solo en el detalle. Datos de la baja, o `null` si está activo. Ver abajo |
| `openAssignedRequests` | Object[] | No | **Sprint 5.** Solo en el detalle. Solicitudes abiertas asignadas a su usuario. Ver abajo |

`user` es un resumen del usuario, para las columnas "Usuario" y "Roles" del
listado y el recuadro "Usuario del sistema" del detalle:

| Campo      | Tipo         | Descripción               |
| ---------- | ------------ | ------------------------- |
| `id`       | Integer      | Identificador del usuario |
| `username` | String       | Nombre de usuario         |
| `roles`    | `Role[]`     | Roles asignados           |
| `status`   | `UserStatus` | Estado del usuario        |

**Sobre `active`:** a diferencia de los proveedores del Sprint 1, un empleado
dado de baja **no desaparece**: el prototipo lo sigue mostrando en el listado,
en gris y con el estado "Inactivo", cuando se tilda "Incluir dados de baja"
(D-17). La baja es [`DELETE /employees/{employeeId}`](#delete-employeesemployeeid)
(CU-48, Sprint 5).

**`deactivation` y `openAssignedRequests`** (Sprint 5) vienen en
`GET /employees/{employeeId}` y en la respuesta de su `PATCH`; el listado y el alta no
los traen.

- `deactivation`: `at` (ISO 8601), `reason` (String, o `null` en una baja anterior al
  Sprint 5) y `by` (`id`, `firstName` y `lastName` del responsable, o `null` por lo
  mismo).
- `openAssignedRequests`: las solicitudes en `PENDING` o `IN_QUOTATION` que tiene
  asignadas, cada una con `id`, `code`, `status` (`QuotationRequestStatus`) y
  `description`, por número. Vacía si no tiene. Alimenta el aviso de la baja (CU-48,
  escenario 4).

**Sobre `dni`:** viaja sin puntos. No puede haber dos empleados con el mismo DNI,
**incluidos los dados de baja** (D-15).

---

#### `POST /employees`

Registra un empleado (CU-45).

También lo usa el formulario de usuario: "+ Registrar empleado" abre el mismo
formulario en una ventana y, al registrarlo, el empleado queda elegido para el
usuario nuevo.

**Cuerpo de la petición**

```json
{
	"firstName": "Julián",
	"lastName": "Ferreyra",
	"dni": "42345678",
	"position": "EMPLOYEE",
	"address": null,
	"email": null,
	"phone": "+54 351 555-1013"
}
```

| Campo       | Tipo               | Requerido | Restricciones                                                     |
| ----------- | ------------------ | :-------: | ----------------------------------------------------------------- |
| `firstName` | String             |    Sí     | "Nombre". No vacío. Hasta 100 caracteres                          |
| `lastName`  | String             |    Sí     | "Apellido". No vacío. Hasta 100 caracteres                        |
| `dni`       | String             |    Sí     | "DNI". 7 u 8 dígitos, sin puntos. Único entre todos los empleados |
| `position`  | `EmployeePosition` |    Sí     | "Puesto"                                                          |
| `address`   | String \| `null`   |    No     | "Dirección". Hasta 200 caracteres                                 |
| `email`     | String \| `null`   |    No     | "Email". Formato de correo válido. Hasta 120 caracteres           |
| `phone`     | String \| `null`   |    No     | "Teléfono". Hasta 50 caracteres                                   |

Los textos se guardan sin espacios al principio ni al final. Un campo opcional
vacío (`""`) se guarda como `null`.

**Efectos del alta**

- El empleado queda **activo** y **sin usuario** (`user` en `null`).
- No se avisa de un posible homónimo (D-18): lo que identifica a la persona es
  el DNI.

**Respuestas**

**`201 Created`**

```json
{
	"id": 13,
	"firstName": "Julián",
	"lastName": "Ferreyra",
	"dni": "42345678",
	"position": "EMPLOYEE",
	"address": null,
	"email": null,
	"phone": "+54 351 555-1013",
	"active": true,
	"user": null,
	"createdAt": "2026-10-15T13:05:00.000Z",
	"updatedAt": "2026-10-15T13:05:00.000Z"
}
```

**`400 Bad Request`**

Faltan los obligatorios:

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/employees",
	"timestamp": "2026-10-15T13:05:00.000Z",
	"details": [
		{ "field": "firstName", "message": "Ingresá el nombre" },
		{ "field": "lastName", "message": "Ingresá el apellido" },
		{ "field": "dni", "message": "Ingresá el DNI" },
		{ "field": "position", "message": "Elegí el puesto" }
	]
}
```

Formato inválido:

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/employees",
	"timestamp": "2026-10-15T13:05:00.000Z",
	"details": [
		{ "field": "dni", "message": "El DNI tiene que tener 7 u 8 números" },
		{ "field": "email", "message": "Revisá el formato del email" }
	]
}
```

**`401 Unauthorized`**

```json
{
	"statusCode": 401,
	"error": "Unauthorized",
	"code": "UNAUTHENTICATED",
	"message": "La autenticación es requerida.",
	"path": "/api/employees",
	"timestamp": "2026-10-15T13:05:00.000Z"
}
```

**`403 Forbidden`**

```json
{
	"statusCode": 403,
	"error": "Forbidden",
	"code": "FORBIDDEN",
	"message": "No tenés permisos para realizar esta operación.",
	"path": "/api/employees",
	"timestamp": "2026-10-15T13:05:00.000Z"
}
```

**`409 Conflict`**

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "EMPLOYEE_DNI_TAKEN",
	"message": "Ya existe un empleado con ese DNI",
	"path": "/api/employees",
	"timestamp": "2026-10-15T13:05:00.000Z",
	"details": [
		{ "field": "dni", "message": "Ya existe un empleado con ese DNI" }
	]
}
```

---

#### `GET /employees`

Obtiene una lista paginada de empleados (CU-47), ordenada por apellido y nombre.

**Parámetros de consulta**

| Parámetro         | Tipo    | Requerido | Valor por defecto | Restricciones        | Descripción                                                                                 |
| ----------------- | ------- | :-------: | ----------------- | -------------------- | ------------------------------------------------------------------------------------------- |
| `page`            | Integer |    No     | `1`               | Mayor o igual a `1`  | Número de página                                                                            |
| `limit`           | Integer |    No     | `20`              | Entre `1` y `100`    | Cantidad máxima de elementos por página                                                     |
| `search`          | String  |    No     | -                 | Hasta 120 caracteres | Busca en nombre, apellido, DNI y el rótulo del puesto. Sin distinguir mayúsculas ni acentos |
| `includeInactive` | Boolean |    No     | `false`           | `true` o `false`     | `true` incluye a los empleados dados de baja                                                |
| `hasUser`         | Boolean |    No     | -                 | `true` o `false`     | `true`: solo los que tienen usuario; `false`: solo los que no tienen                        |

Ejemplo:

```http
GET /api/employees?page=1&limit=20&search=castro&includeInactive=false
```

**Cómo lo usa el prototipo**

| Pantalla                                                          | Petición                                                                                        |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Empleados → listado ("Buscar por nombre, apellido, DNI o puesto") | `search` con lo escrito; `includeInactive=true` si está tildado "Incluir dados de baja"         |
| Empleados → encabezado ("11 empleados activos")                   | `limit=1` sin filtros; el número es `total`                                                     |
| Nuevo usuario → buscador de empleado                              | `search` con lo escrito, `limit=8`. Los que tienen `user` llevan la etiqueta "Ya tiene usuario" |

El buscador del usuario nuevo muestra solo empleados activos, que es lo que
devuelve el listado sin `includeInactive`.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"id": 6,
			"firstName": "Gabriela",
			"lastName": "Torres",
			"dni": "28789012",
			"position": "ADMINISTRATION",
			"address": null,
			"email": "gtorres@castrotorneria.com.ar",
			"phone": null,
			"active": true,
			"user": {
				"id": 6,
				"username": "gtorres",
				"roles": ["ER"],
				"status": "ACTIVE"
			},
			"createdAt": "2026-03-12T12:00:00.000Z",
			"updatedAt": "2026-03-12T12:00:00.000Z"
		},
		{
			"id": 11,
			"firstName": "Carla",
			"lastName": "Videla",
			"dni": "41234567",
			"position": "EMPLOYEE",
			"address": null,
			"email": null,
			"phone": null,
			"active": true,
			"user": null,
			"createdAt": "2026-03-12T12:00:00.000Z",
			"updatedAt": "2026-03-12T12:00:00.000Z"
		}
	],
	"total": 11,
	"page": 1,
	"limit": 20
}
```

Sin resultados, `items` vacío y `total` en `0`: no es un error. El prototipo
muestra "No hay empleados que coincidan con la búsqueda."

**`400 Bad Request`**

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los parámetros de consulta no son válidos.",
	"path": "/api/employees?page=0",
	"timestamp": "2026-10-15T13:05:00.000Z",
	"details": [
		{
			"field": "page",
			"message": "Debe ser un número entero mayor o igual a 1."
		}
	]
}
```

**`401 Unauthorized`**

`ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`, según el estado
de la sesión (ver [Sesión](#sesión)). Desde acá, el resto de los endpoints lo
indican como "`401` de sesión".

**`403 Forbidden`**

```json
{
	"statusCode": 403,
	"error": "Forbidden",
	"code": "FORBIDDEN",
	"message": "No tenés permisos para realizar esta operación.",
	"path": "/api/employees",
	"timestamp": "2026-10-15T13:05:00.000Z"
}
```

---

#### `GET /employees/{employeeId}`

Obtiene un empleado (CU-47). Es la pantalla de detalle del empleado, con el
recuadro "Usuario del sistema".

**Parámetros de ruta**

| Parámetro    | Tipo    | Descripción                      |
| ------------ | ------- | -------------------------------- |
| `employeeId` | Integer | Identificador único del empleado |

**Respuestas**

**`200 OK`**

```json
{
	"id": 1,
	"firstName": "Walter",
	"lastName": "Castro",
	"dni": "20112233",
	"position": "HEAD",
	"address": "Av. Colón 1820, Córdoba",
	"email": "wcastro@castrotorneria.com.ar",
	"phone": "+54 351 555-1001",
	"active": true,
	"user": {
		"id": 1,
		"username": "wcastro",
		"roles": ["AS"],
		"status": "ACTIVE"
	},
	"createdAt": "2026-03-12T12:00:00.000Z",
	"updatedAt": "2026-03-12T12:00:00.000Z",
	"deactivation": null,
	"openAssignedRequests": []
}
```

En un empleado con solicitudes asignadas:

```json
{
	"openAssignedRequests": [
		{ "id": 123, "code": "COT-123", "status": "PENDING", "description": "Ejes de transmisión" }
	]
}
```

Un empleado dado de baja también se devuelve, con `active` en `false` y su
`deactivation`:

```json
{
	"deactivation": {
		"at": "2026-12-22T13:05:00.000Z",
		"reason": "Renuncia",
		"by": { "id": 1, "firstName": "Walter", "lastName": "Castro" }
	}
}
```

Con `user` en `null`, el prototipo muestra "Este empleado todavía no tiene
usuario." y el enlace "Crear usuario" (que abre el alta de usuario con el
empleado ya elegido).

**`400 Bad Request`**

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "INVALID_PATH_PARAMETER",
	"message": "El identificador del empleado no es válido.",
	"path": "/api/employees/abc",
	"timestamp": "2026-10-15T13:05:00.000Z",
	"details": [
		{
			"field": "employeeId",
			"message": "Debe ser un número entero válido."
		}
	]
}
```

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

`FORBIDDEN`, igual que en `GET /employees`.

**`404 Not Found`**

```json
{
	"statusCode": 404,
	"error": "Not Found",
	"code": "EMPLOYEE_NOT_FOUND",
	"message": "No se encontró el empleado solicitado.",
	"path": "/api/employees/99",
	"timestamp": "2026-10-15T13:05:00.000Z"
}
```

---

#### `GET /employees/names`

**Sprint 5.** Devuelve los **nombres** de los empleados activos, para elegir el
responsable de cada proceso al registrar la finalización de un trabajo (CU-30,
DTC-16, escenario 2; HU-48, escenario 7).

**Rol requerido:** `JT` (D-137). Es un endpoint propio para que el Jefe de Taller
no acceda a `/employees`, que expone los datos personales de todo el personal. El
segmento `names` es fijo: no se interpreta como un `employeeId`.

**Parámetros de consulta:** no requiere. La lista **no se pagina**.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{ "id": 13, "firstName": "Julián", "lastName": "Ferreyra" },
		{ "id": 11, "firstName": "Carla", "lastName": "Videla" }
	]
}
```

Ordenados por apellido y nombre. Solo empleados con `active` en `true`: uno
eliminado deja de ofrecerse. Si la persona no está, el prototipo avisa que la
registra el Administrador del Sistema (CU-45) y permite guardar el avance
(escenario 16).

**`401 Unauthorized`** · **`403 Forbidden`**: `401` de sesión y `FORBIDDEN`
(cualquier rol sin `JT`).

---

#### `PATCH /employees/{employeeId}`

**Sprint 5.** Modifica un empleado activo (CU-46, DTC-200).

**Rol requerido:** `AS` (escenario 14).

**Parámetros de ruta**

| Parámetro    | Tipo    | Descripción                      |
| ------------ | ------- | -------------------------------- |
| `employeeId` | Integer | Identificador único del empleado |

**Cuerpo de la petición**

Todos los campos son opcionales, pero tiene que llegar al menos uno. Lo que no
llega no cambia.

```json
{
	"phone": "+54 351 555-2020",
	"email": null
}
```

| Campo       | Tipo               | Restricciones                                                                     |
| ----------- | ------------------ | --------------------------------------------------------------------------------- |
| `firstName` | String             | No vacío ni `null`. Hasta 100 caracteres                                          |
| `lastName`  | String             | No vacío ni `null`. Hasta 100 caracteres                                          |
| `dni`       | String             | 7 u 8 dígitos, sin puntos. Único entre todos los empleados, incluidos los eliminados |
| `position`  | `EmployeePosition` | Valor del enumerado, no `null`                                                    |
| `address`   | String \| `null`   | Hasta 200 caracteres. `null` o `""` lo borra (escenario 7)                        |
| `email`     | String \| `null`   | Formato de correo válido. Hasta 120 caracteres. `null` o `""` lo borra            |
| `phone`     | String \| `null`   | Hasta 50 caracteres. `null` o `""` lo borra                                       |

`active`, `user` y cualquier otro campo no se aceptan (`400 VALIDATION_ERROR`):
la baja es [`DELETE`](#delete-employeesemployeeid) y no hay reactivación.

**Lo que resuelve el cliente, no la API**

- El aviso "No hay cambios para guardar" (escenario 10): el cliente compara antes
  de enviar. Si igual llega un cuerpo que no cambia nada, la API responde `200`
  sin tocar el registro ni su `updatedAt` (D-31).
- "Cancelar" (escenario 11) no llama a la API.

**Efectos**

- Se guardan los cambios y se actualiza `updatedAt` (escenario 1). El formulario se
  precarga con el `GET` del empleado (escenario 2).
- **El propio DNI no cuenta como repetido** (escenario 6).
- **El puesto no cambia los permisos** (escenario 8): los roles del usuario quedan
  iguales (RN44).
- **El nombre de usuario no cambia** al corregir el nombre o el apellido (escenario
  9). El nombre corregido se ve en su usuario, en las hojas de ruta y en todo lo
  que registró, porque esos lugares leen al empleado y no una copia.

**Respuestas**

**`200 OK`**: el recurso empleado, con la forma de
[`GET /employees/{employeeId}`](#get-employeesemployeeid).

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`:

| Situación                                        | `field`     | `message`                               |
| ------------------------------------------------ | ----------- | --------------------------------------- |
| Cuerpo vacío                                     | `body`      | "Indicá al menos un dato para modificar" |
| Nombre vacío (escenario 3)                       | `firstName` | "Ingresá el nombre"                     |
| Apellido vacío                                   | `lastName`  | "Ingresá el apellido"                   |
| DNI vacío                                        | `dni`       | "Ingresá el DNI"                        |
| DNI sin 7 u 8 dígitos (escenario 4)              | `dni`       | "El DNI tiene que tener 7 u 8 números"  |
| Puesto vacío o fuera del enumerado               | `position`  | "Elegí el puesto"                       |
| Correo con formato inválido                      | `email`     | "Revisá el formato del email"           |
| Texto más largo que su máximo (N)                | el campo    | "Hasta N caracteres"                    |

También `INVALID_PATH_PARAMETER` si `employeeId` no es un entero.

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN`.

**`404 Not Found`**: `EMPLOYEE_NOT_FOUND`.

**`409 Conflict`**

- `EMPLOYEE_ALREADY_INACTIVE`, si el empleado está eliminado (escenario 12):

    ```json
    {
    	"statusCode": 409,
    	"error": "Conflict",
    	"code": "EMPLOYEE_ALREADY_INACTIVE",
    	"message": "El empleado está eliminado: no se puede modificar.",
    	"path": "/api/employees/13",
    	"timestamp": "2026-12-22T13:05:00.000Z"
    }
    ```

- `EMPLOYEE_DNI_TAKEN`, si otro empleado, activo o eliminado, tiene ese DNI
  (escenario 5), con `details` sobre `dni`: "Ya existe un empleado con ese DNI".

**Orden de las validaciones:** `401` · `403` → `400` → `404` →
`EMPLOYEE_ALREADY_INACTIVE` → `EMPLOYEE_DNI_TAKEN`. Con cualquier error no se
guarda ningún cambio (escenarios 3, 4 y 13).

---

#### `DELETE /employees/{employeeId}`

**Sprint 5.** Da de baja a un empleado (CU-48, DTC-202). La baja es lógica: el
registro se conserva como "Inactivo". El prototipo la llama "Eliminar" (DOC-73).

**Rol requerido:** `AS` (escenario 15).

**Parámetros de ruta**

| Parámetro    | Tipo    | Descripción                      |
| ------------ | ------- | -------------------------------- |
| `employeeId` | Integer | Identificador único del empleado |

**Cuerpo de la petición:** obligatorio.

```json
{ "reason": "Renuncia" }
```

| Campo    | Tipo   | Requerido | Restricciones                                                                |
| -------- | ------ | :-------: | ---------------------------------------------------------------------------- |
| `reason` | String |    Sí     | "Motivo de la eliminación". No vacío ni solo espacios. Hasta 300 caracteres  |

**Cómo lo usa el prototipo**

"Eliminar", en el detalle del empleado, abre la confirmación con lo que trae
[`GET /employees/{employeeId}`](#get-employeesemployeeid): el usuario que se va a
desactivar con sus roles (`user`; escenario 3) y las solicitudes abiertas que
tiene asignadas (`openAssignedRequests`; escenario 4), con el aviso de que el
Encargado de Recepción tiene que reasignarlas (CU-68). Las solicitudes **no
impiden** la baja. Si el AS no confirma, no se llama a la API (escenario 13).

**Efectos** (todos en la misma operación; si algo falla no cambia nada, escenario
14)

- El empleado queda con `active` en `false`. Se registran el motivo, la fecha y
  hora y el responsable (el usuario de la sesión): se ven en `deactivation`
  (escenario 1).
- Si tiene un usuario sin dar de baja, **se desactiva** (`status` `INACTIVE`) con el
  motivo "Empleado eliminado: " seguido del ingresado (escenario 2). Ese motivo queda
  registrado, pero `/users` no lo devuelve: se ve en `deactivation` del empleado.
- **Se cierran todas sus sesiones** con el motivo de cierre `REVOKED`: la petición
  siguiente responde `401 UNAUTHENTICATED` y un ingreso nuevo,
  `401 INVALID_CREDENTIALS`.
- Lo que hizo **se conserva** con su nombre: hojas de ruta, cotizaciones e
  historiales (escenario 6). Las solicitudes que tenía asignadas siguen a su
  nombre hasta que se reasignen (CU-68, posterior).
- Deja de ofrecerse para crearle un usuario y como responsable de un proceso
  (escenario 7). No aparece en la lista inicial y sí con `includeInactive=true`
  (escenario 8).
- **Su DNI no se libera** (escenario 9; D-15).

No hay reactivación en este sprint.

**Respuestas**

**`204 No Content`**: sin cuerpo.

**`400 Bad Request`**

`VALIDATION_ERROR` sobre `reason`: "Indicá el motivo de la eliminación" si falta o
está vacío (escenario 5); "Hasta 300 caracteres" si se pasa. También
`INVALID_PATH_PARAMETER`.

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN`.

**`404 Not Found`**: `EMPLOYEE_NOT_FOUND`.

**`409 Conflict`**

| `code`                      | Situación                                                                    | `message`                                                                                                                              |
| --------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `EMPLOYEE_ALREADY_INACTIVE` | Ya estaba eliminado (escenario 12)                                           | "El empleado ya está eliminado."                                                                                                       |
| `CANNOT_DELETE_SELF`        | Es el empleado del usuario de la sesión y hay otro `AS` activo (escenario 11)                       | "No podés eliminarte: la baja la tiene que registrar otro Administrador del Sistema."                                                  |
| `LAST_ACTIVE_ADMIN`         | Su usuario es el único con rol `AS` activo (escenario 10)                    | "El usuario «wcastro» es el único Administrador del Sistema activo: tiene que quedar al menos uno. Registrá otro usuario con ese rol antes de eliminar al empleado."      |

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "CANNOT_DELETE_SELF",
	"message": "No podés eliminarte: la baja la tiene que registrar otro Administrador del Sistema.",
	"path": "/api/employees/1",
	"timestamp": "2026-12-22T13:05:00.000Z"
}
```

"Activo" es un usuario con `status` `ACTIVE` o `BLOCKED`: el bloqueo es temporal y
no le quita el rol. Dos bajas simultáneas no pueden dejar al sistema sin
administradores: la segunda responde `LAST_ACTIVE_ADMIN`.

**Orden de las validaciones:** `401` · `403` → `400` → `404` →
`EMPLOYEE_ALREADY_INACTIVE` → `LAST_ACTIVE_ADMIN` → `CANNOT_DELETE_SELF`. Así, el único
`AS` activo que intenta eliminarse recibe el motivo de fondo (escenario 10) y no que lo
haga otro administrador, que no existe.

---

### 3.3 Usuarios: /users

**Autenticación requerida:** Sí.
**Rol requerido:** `AS`.

Cuentas de acceso al sistema (CU-05 y CU-07). Cada usuario pertenece a un
empleado; el nombre de la persona es el del empleado.

El recurso usuario tiene la siguiente estructura:

| Campo          | Tipo                        | Nulo | Descripción                                                           |
| -------------- | --------------------------- | :--: | --------------------------------------------------------------------- |
| `id`           | Integer                     |  No  | Identificador único                                                   |
| `username`     | String                      |  No  | Nombre de usuario. Único                                              |
| `employee`     | Object                      |  No  | Empleado del usuario: `id`, `firstName` y `lastName`                  |
| `roles`        | `Role[]`                    |  No  | Al menos uno, sin repetir, en el orden de la tabla de [`Role`](#role) |
| `status`       | `UserStatus`                |  No  | Activo, bloqueado o inactivo. Calculado                               |
| `lastAccessAt` | String (ISO 8601) \| `null` |  Sí  | Inicio de su última sesión. `null` si nunca ingresó ("Nunca ingresó") |
| `createdAt`    | String (ISO 8601)           |  No  | Fecha y hora del alta                                                 |

**La contraseña no se devuelve en ninguna respuesta**, ni en texto plano ni
cifrada (RNF08). Se guarda con un algoritmo de hash con sal y no se escribe en
los registros del servidor.

**Sobre `status`:** un usuario dado de baja o bloqueado sigue apareciendo en la
API, porque el prototipo lo muestra en el listado y en el detalle con su estado.
Los bloqueados se listan siempre; los inactivos, solo con `includeInactive`.

---

#### `POST /users`

Registra un usuario para un empleado (CU-05).

**Cuerpo de la petición**

```json
{
	"employeeId": 9,
	"username": "mcastro",
	"password": "Tz8kq4Rmw2",
	"roles": ["EC", "ER"]
}
```

| Campo        | Tipo     | Requerido | Restricciones                                                                                                             |
| ------------ | -------- | :-------: | ------------------------------------------------------------------------------------------------------------------------- |
| `employeeId` | Integer  |    Sí     | "Empleado". Un empleado registrado, activo y sin usuario                                                                  |
| `username`   | String   |    Sí     | "Nombre de usuario". No vacío. Hasta 30 caracteres. Único sin distinguir mayúsculas, incluidos los usuarios dados de baja |
| `password`   | String   |    Sí     | "Contraseña". Mínimo 8 caracteres, máximo 72                                                                              |
| `roles`      | `Role[]` |    Sí     | "Permisos". Al menos un rol, sin repetir                                                                                  |

**Lo que resuelve el cliente, no la API**

- **"Repetir contraseña"** se compara en el formulario; a la API llega una sola
  contraseña (D-24).
- **"Generar"** arma una contraseña al azar en el navegador.
- **El nombre de usuario propuesto** (inicial del nombre + apellido, con un
  número si ya existe: `mcastro`, `mcastro2`) lo arma el cliente al elegir el
  empleado (D-23). Si choca con uno existente, la API lo rechaza igual con
  `409 USERNAME_TAKEN`.

**Efectos del alta**

- El usuario queda **activo**, sin intentos fallidos y sin sesiones
  (`lastAccessAt` en `null`).
- Puede iniciar sesión de inmediato con esa contraseña. No hay contraseña
  provisoria ni cambio obligatorio en el primer ingreso (D-25).

**Respuestas**

**`201 Created`**

```json
{
	"id": 10,
	"username": "mcastro",
	"employee": {
		"id": 9,
		"firstName": "Matías",
		"lastName": "Castro"
	},
	"roles": ["EC", "ER"],
	"status": "ACTIVE",
	"lastAccessAt": null,
	"createdAt": "2026-10-15T13:10:00.000Z"
}
```

**`400 Bad Request`**

Faltan obligatorios o no cumplen el formato:

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/users",
	"timestamp": "2026-10-15T13:10:00.000Z",
	"details": [
		{ "field": "employeeId", "message": "Elegí el empleado" },
		{ "field": "username", "message": "Ingresá el nombre de usuario" },
		{
			"field": "password",
			"message": "La contraseña debe tener al menos 8 caracteres"
		},
		{ "field": "roles", "message": "Asigná al menos un rol" }
	]
}
```

`employeeId` de un empleado que no existe también es un `400` sobre ese campo
(D-21): es un dato del formulario a corregir.

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/users",
	"timestamp": "2026-10-15T13:10:00.000Z",
	"details": [
		{
			"field": "employeeId",
			"message": "No existe un empleado con ese identificador."
		}
	]
}
```

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

```json
{
	"statusCode": 403,
	"error": "Forbidden",
	"code": "FORBIDDEN",
	"message": "No tenés permisos para realizar esta operación.",
	"path": "/api/users",
	"timestamp": "2026-10-15T13:10:00.000Z"
}
```

**`409 Conflict`**

Nombre de usuario repetido (CU-05, escenario 3):

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "USERNAME_TAKEN",
	"message": "El nombre de usuario ya está en uso",
	"path": "/api/users",
	"timestamp": "2026-10-15T13:10:00.000Z",
	"details": [
		{
			"field": "username",
			"message": "El nombre de usuario ya está en uso"
		}
	]
}
```

El empleado ya tiene usuario (CU-05, escenario 4):

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "EMPLOYEE_ALREADY_HAS_USER",
	"message": "Este empleado ya tiene el usuario «gtorres»",
	"path": "/api/users",
	"timestamp": "2026-10-15T13:10:00.000Z",
	"details": [
		{
			"field": "employeeId",
			"message": "Este empleado ya tiene el usuario «gtorres»"
		}
	]
}
```

Son dos códigos distintos porque el prototipo los resuelve distinto: el primero
marca el campo "Nombre de usuario"; el segundo muestra el aviso en el buscador de
empleado con el enlace al usuario existente.

**`422 Unprocessable Content`**

```json
{
	"statusCode": 422,
	"error": "Unprocessable Content",
	"code": "EMPLOYEE_INACTIVE",
	"message": "El empleado está dado de baja: no se le puede crear un usuario.",
	"path": "/api/users",
	"timestamp": "2026-10-15T13:10:00.000Z"
}
```

---

#### `GET /users`

Obtiene una lista paginada de usuarios (CU-07), ordenada por nombre de usuario.

**Parámetros de consulta**

| Parámetro         | Tipo    | Requerido | Valor por defecto | Restricciones        | Descripción                                                                                                |
| ----------------- | ------- | :-------: | ----------------- | -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `page`            | Integer |    No     | `1`               | Mayor o igual a `1`  | Número de página                                                                                           |
| `limit`           | Integer |    No     | `20`              | Entre `1` y `100`    | Cantidad máxima de elementos por página                                                                    |
| `search`          | String  |    No     | -                 | Hasta 120 caracteres | Busca en el nombre de usuario y en el nombre y apellido del empleado. Sin distinguir mayúsculas ni acentos |
| `role`            | `Role`  |    No     | -                 | Rol válido           | Solo los usuarios que tienen ese rol                                                                       |
| `includeInactive` | Boolean |    No     | `false`           | `true` o `false`     | `true` incluye a los usuarios dados de baja                                                                |

Ejemplo:

```http
GET /api/users?page=1&limit=20&role=EC
```

**Cómo lo usa el prototipo**

| Pantalla                                             | Petición                                                                  |
| ---------------------------------------------------- | ------------------------------------------------------------------------- |
| Usuarios → listado ("Buscar por usuario o empleado") | `search` con lo escrito                                                   |
| Usuarios → filtro "Todos los roles"                  | `role` con el rol elegido; sin el parámetro, todos                        |
| Usuarios → "Incluir dados de baja"                   | `includeInactive=true`                                                    |
| Usuarios → encabezado ("8 usuarios activos")         | `limit=1` sin filtros; el número es `total` (cuenta activos y bloqueados) |

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"id": 7,
			"username": "dcastro",
			"employee": {
				"id": 7,
				"firstName": "Daniel",
				"lastName": "Castro"
			},
			"roles": ["ERP", "EC"],
			"status": "ACTIVE",
			"lastAccessAt": "2026-10-14T11:02:00.000Z",
			"createdAt": "2026-03-12T12:00:00.000Z"
		},
		{
			"id": 8,
			"username": "hfunes",
			"employee": {
				"id": 8,
				"firstName": "Hugo",
				"lastName": "Funes"
			},
			"roles": ["AT"],
			"status": "BLOCKED",
			"lastAccessAt": "2026-10-06T11:40:00.000Z",
			"createdAt": "2026-03-12T12:00:00.000Z"
		}
	],
	"total": 8,
	"page": 1,
	"limit": 20
}
```

Sin resultados, `items` vacío y `total` en `0`. El prototipo muestra "No se
encontraron usuarios con ese criterio" y ofrece "+ Nuevo usuario".

**`400 Bad Request`**

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los parámetros de consulta no son válidos.",
	"path": "/api/users?role=XX",
	"timestamp": "2026-10-15T13:10:00.000Z",
	"details": [
		{ "field": "role", "message": "No existe un rol con ese código." }
	]
}
```

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

`FORBIDDEN`, igual que en `POST /users`.

---

#### `GET /users/{userId}`

Obtiene un usuario (CU-07). Es la pantalla de detalle del usuario.

**Parámetros de ruta**

| Parámetro | Tipo    | Descripción                     |
| --------- | ------- | ------------------------------- |
| `userId`  | Integer | Identificador único del usuario |

**Respuestas**

**`200 OK`**

```json
{
	"id": 8,
	"username": "hfunes",
	"employee": {
		"id": 8,
		"firstName": "Hugo",
		"lastName": "Funes"
	},
	"roles": ["AT"],
	"status": "BLOCKED",
	"lastAccessAt": "2026-10-06T11:40:00.000Z",
	"createdAt": "2026-03-12T12:00:00.000Z"
}
```

Un usuario dado de baja también se devuelve, con `status` en `INACTIVE`. El
prototipo muestra el aviso que corresponde a cada estado:

| `status`   | Aviso del prototipo                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------- |
| `INACTIVE` | "Este usuario está inactivo: no puede ingresar al sistema."                                         |
| `BLOCKED`  | "Este usuario tiene el ingreso bloqueado por intentos fallidos. Se habilita solo pasado un tiempo." |

**`400 Bad Request`**

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "INVALID_PATH_PARAMETER",
	"message": "El identificador del usuario no es válido.",
	"path": "/api/users/abc",
	"timestamp": "2026-10-15T13:10:00.000Z",
	"details": [
		{ "field": "userId", "message": "Debe ser un número entero válido." }
	]
}
```

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

`FORBIDDEN`.

**`404 Not Found`**

```json
{
	"statusCode": 404,
	"error": "Not Found",
	"code": "USER_NOT_FOUND",
	"message": "No se encontró el usuario solicitado.",
	"path": "/api/users/99",
	"timestamp": "2026-10-15T13:10:00.000Z"
}
```

---

### 3.4 Tipos de proceso: /process-types

**Autenticación requerida:** Sí.
**Rol requerido:** `AT` o `EC`, para la lectura y para la escritura, salvo
[`GET /process-types/names`](#get-process-typesnames) (`JT`).

Procesos propios del taller con su precio por hora (CU-09, CU-10 y CU-11). El
Encargado de Cotización los elige al cargar los procesos propios de un ítem y el
sistema le propone el costo hora en la moneda de la cotización (CU-14.1, ver
[3.13](#313-ítems-y-piezas)).

El recurso tipo de proceso tiene la siguiente estructura:

| Campo           | Tipo              | Nulo | Descripción                                                                                           |
| --------------- | ----------------- | :--: | ----------------------------------------------------------------------------------------------------- |
| `id`            | Integer           |  No  | Identificador único. No cambia nunca, aunque se renombre el tipo                                      |
| `name`          | String            |  No  | Nombre: "Mecanizado Torno CNC". Único                                                                 |
| `description`   | String \| `null`  |  Sí  | Qué incluye el proceso                                                                                |
| `hourlyRateArs` | Number            |  No  | Precio hora en pesos. Mayor a 0, hasta dos decimales                                                  |
| `hourlyRateUsd` | Number            |  No  | Precio hora en dólares. Mayor a 0, hasta dos decimales                                                |
| `exchangeRate`  | Number            |  No  | Tipo de cambio (pesos por dólar) con el que se vincularon los dos precios la última vez que cambiaron |
| `createdAt`     | String (ISO 8601) |  No  | Fecha y hora del alta ("Alta")                                                                        |
| `updatedAt`     | String (ISO 8601) |  No  | Fecha y hora del último cambio; igual a `createdAt` si nunca cambió ("Última actualización")          |

**Sobre los precios:** cada tipo de proceso tiene su precio hora en pesos y en
dólares (RN16). En el formulario los dos están **vinculados por el tipo de
cambio**:

| Cuando el usuario cambia… | El formulario recalcula…                                        |
| ------------------------- | --------------------------------------------------------------- |
| El precio en pesos        | Dólares = pesos ÷ tipo de cambio                                |
| El precio en dólares      | Pesos = dólares × tipo de cambio                                |
| El tipo de cambio         | Dólares = pesos ÷ tipo de cambio (los pesos se mantienen, RN18) |

Todos los resultados se redondean a dos decimales. **El cálculo lo hace el
cliente**: la API recibe los dos precios y el tipo de cambio, y guarda los
precios tal como llegan, sin recalcularlos (D-29). Así lo que el usuario vio en
pantalla es exactamente lo que queda guardado.

`exchangeRate` es el tipo de cambio de la última modificación de precios (D-52):
coincide con el `exchangeRate` del registro más reciente del historial, si lo
hay, o con el del alta.

**Sobre `name`:** no puede haber dos tipos de proceso con el mismo nombre, sin
distinguir mayúsculas, acentos ni espacios repetidos: "mecanizado torno manual"
choca con "Mecanizado Torno Manual" (D-34).

**Sobre `updatedAt`:** es la columna "Última actualización" del listado. Cambia
con cualquier modificación (nombre, descripción o precios). Como el historial
solo registra cambios de precio, `updatedAt` coincide con el registro más
reciente del historial únicamente si la última modificación fue de precio.

**Sobre las cotizaciones:** modificar un precio no toca las cotizaciones ya
cargadas: cada una conserva el costo hora con el que se cotizó (RN17).

---

#### `POST /process-types`

Registra un tipo de proceso (CU-09).

**Cuerpo de la petición**

```json
{
	"name": "Mecanizado Torno CNC 5 ejes",
	"description": null,
	"hourlyRateArs": 3100,
	"hourlyRateUsd": 2.24,
	"exchangeRate": 1385.5
}
```

| Campo           | Tipo             | Requerido | Restricciones                                                |
| --------------- | ---------------- | :-------: | ------------------------------------------------------------ |
| `name`          | String           |    Sí     | "Nombre". No vacío. Hasta 100 caracteres. Único (ver arriba) |
| `description`   | String \| `null` |    No     | "Descripción". Hasta 500 caracteres                          |
| `hourlyRateArs` | Number           |    Sí     | "Precio hora en pesos". Mayor a 0. Hasta dos decimales       |
| `hourlyRateUsd` | Number           |    Sí     | "Precio hora en dólares". Mayor a 0. Hasta dos decimales     |
| `exchangeRate`  | Number           |    Sí     | "Tipo de cambio (USD → ARS)". Mayor a 0. Hasta dos decimales |

El formulario precarga `exchangeRate` con [`GET /exchange-rate`](#get-exchange-rate);
el usuario lo puede cambiar.

**Efectos del alta**

- El tipo de proceso queda disponible en el catálogo con `createdAt` y
  `updatedAt` iguales.
- **El alta no genera registros en el historial**: el historial empieza con la
  primera modificación (en el prototipo, "Todavía no hubo cambios en este tipo
  de proceso").

**Respuestas**

**`201 Created`**

```json
{
	"id": 8,
	"name": "Mecanizado Torno CNC 5 ejes",
	"description": null,
	"hourlyRateArs": 3100,
	"hourlyRateUsd": 2.24,
	"exchangeRate": 1385.5,
	"createdAt": "2026-10-15T13:20:00.000Z",
	"updatedAt": "2026-10-15T13:20:00.000Z"
}
```

**`400 Bad Request`**

Faltan los obligatorios:

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/process-types",
	"timestamp": "2026-10-15T13:20:00.000Z",
	"details": [
		{ "field": "name", "message": "Ingresá el nombre del tipo de proceso" },
		{
			"field": "hourlyRateArs",
			"message": "Ingresá el precio hora en pesos"
		},
		{
			"field": "hourlyRateUsd",
			"message": "Ingresá el precio hora en dólares"
		},
		{
			"field": "exchangeRate",
			"message": "Ingresá un tipo de cambio mayor a 0, con hasta dos decimales"
		}
	]
}
```

Precios inválidos (CU-09, escenario 3):

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/process-types",
	"timestamp": "2026-10-15T13:20:00.000Z",
	"details": [
		{
			"field": "hourlyRateArs",
			"message": "El precio hora en pesos tiene que ser un número mayor a 0"
		},
		{
			"field": "hourlyRateUsd",
			"message": "El precio hora en dólares admite como máximo dos decimales"
		}
	]
}
```

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

```json
{
	"statusCode": 403,
	"error": "Forbidden",
	"code": "FORBIDDEN",
	"message": "No tenés permisos para realizar esta operación.",
	"path": "/api/process-types",
	"timestamp": "2026-10-15T13:20:00.000Z"
}
```

**`409 Conflict`**

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "PROCESS_TYPE_NAME_TAKEN",
	"message": "Ya existe un tipo de proceso con ese nombre",
	"path": "/api/process-types",
	"timestamp": "2026-10-15T13:20:00.000Z",
	"details": [
		{
			"field": "name",
			"message": "Ya existe un tipo de proceso con ese nombre"
		}
	]
}
```

---

#### `GET /process-types`

Obtiene una lista paginada de tipos de proceso (CU-11), ordenada por nombre.

**Parámetros de consulta**

| Parámetro | Tipo    | Requerido | Valor por defecto | Restricciones        | Descripción                                                               |
| --------- | ------- | :-------: | ----------------- | -------------------- | ------------------------------------------------------------------------- |
| `page`    | Integer |    No     | `1`               | Mayor o igual a `1`  | Número de página                                                          |
| `limit`   | Integer |    No     | `20`              | Entre `1` y `100`    | Cantidad máxima de elementos por página                                   |
| `search`  | String  |    No     | -                 | Hasta 120 caracteres | Tipos cuyo nombre contiene el texto. Sin distinguir mayúsculas ni acentos |

Ejemplo:

```http
GET /api/process-types?page=1&limit=20&search=torno
```

**Cómo lo usa el prototipo**

| Pantalla                                                         | Petición                                    |
| ---------------------------------------------------------------- | ------------------------------------------- |
| Tipos de proceso → listado ("Buscar por nombre")                 | `search` con lo escrito                     |
| Tipos de proceso → encabezado ("7 tipos de proceso registrados") | `limit=1` sin filtros; el número es `total` |

Columnas del listado: nombre y descripción, "Precio hora en pesos", "Precio hora
en dólares" y "Última actualización" (`updatedAt`).

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"id": 7,
			"name": "Armado / Desarmado",
			"description": "Desarme, inspección y rearmado en trabajos de reparación.",
			"hourlyRateArs": 1180,
			"hourlyRateUsd": 0.85,
			"exchangeRate": 1385.5,
			"createdAt": "2026-06-02T11:34:00.000Z",
			"updatedAt": "2026-06-02T11:34:00.000Z"
		},
		{
			"id": 2,
			"name": "Mecanizado Torno CNC",
			"description": "Torneado por control numérico para series y piezas de precisión.",
			"hourlyRateArs": 2547,
			"hourlyRateUsd": 1.85,
			"exchangeRate": 1376.76,
			"createdAt": "2026-03-12T12:14:00.000Z",
			"updatedAt": "2026-10-01T13:24:00.000Z"
		}
	],
	"total": 7,
	"page": 1,
	"limit": 20
}
```

Sin resultados, `items` vacío y `total` en `0`. El prototipo muestra "No se
encontraron tipos de proceso con ese criterio" y ofrece "+ Nuevo tipo de
proceso".

**`400 Bad Request`**

`VALIDATION_ERROR` sobre `page` o `limit`, igual que en `GET /employees`.

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

`FORBIDDEN`. Lo reciben también el Jefe de Taller, el Encargado de Recepción y el
Encargado de Reportes: el precio hora es información interna (D-13).

---

#### `GET /process-types/{processTypeId}`

Obtiene un tipo de proceso (CU-11). Es el bloque "Datos del tipo de proceso" y
el recuadro "Registro" del detalle; el historial se pide aparte con
[`GET /process-types/{processTypeId}/history`](#get-process-typesprocesstypeidhistory).

**Parámetros de ruta**

| Parámetro       | Tipo    | Descripción                             |
| --------------- | ------- | --------------------------------------- |
| `processTypeId` | Integer | Identificador único del tipo de proceso |

**Respuestas**

**`200 OK`**

```json
{
	"id": 1,
	"name": "Mecanizado Torno Manual",
	"description": "Torneado convencional: cilindrado, refrentado, roscado y ranurado.",
	"hourlyRateArs": 1557,
	"hourlyRateUsd": 1.13,
	"exchangeRate": 1377.88,
	"createdAt": "2026-03-12T12:10:00.000Z",
	"updatedAt": "2026-10-01T13:22:00.000Z"
}
```

**`400 Bad Request`**

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "INVALID_PATH_PARAMETER",
	"message": "El identificador del tipo de proceso no es válido.",
	"path": "/api/process-types/abc",
	"timestamp": "2026-10-15T13:20:00.000Z",
	"details": [
		{
			"field": "processTypeId",
			"message": "Debe ser un número entero válido."
		}
	]
}
```

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

`FORBIDDEN`.

**`404 Not Found`**

```json
{
	"statusCode": 404,
	"error": "Not Found",
	"code": "PROCESS_TYPE_NOT_FOUND",
	"message": "No se encontró el tipo de proceso solicitado.",
	"path": "/api/process-types/99",
	"timestamp": "2026-10-15T13:20:00.000Z"
}
```

---

#### `PATCH /process-types/{processTypeId}`

Modifica un tipo de proceso (CU-10).

**Parámetros de ruta**

| Parámetro       | Tipo    | Descripción                             |
| --------------- | ------- | --------------------------------------- |
| `processTypeId` | Integer | Identificador único del tipo de proceso |

**Cuerpo de la petición**

Todos los campos son opcionales, pero tiene que llegar al menos uno. Mismas
restricciones que en el alta.

Actualización por variación del dólar (CU-10, escenario 1): el usuario cambia el
tipo de cambio, los pesos se mantienen y los dólares se recalculan.

```json
{
	"hourlyRateUsd": 1.12,
	"exchangeRate": 1390
}
```

| Campo           | Tipo             | Descripción                                                                                             |
| --------------- | ---------------- | ------------------------------------------------------------------------------------------------------- |
| `name`          | String           | Nuevo nombre                                                                                            |
| `description`   | String \| `null` | Nueva descripción. `null` o `""` la borra                                                               |
| `hourlyRateArs` | Number           | Nuevo precio hora en pesos                                                                              |
| `hourlyRateUsd` | Number           | Nuevo precio hora en dólares                                                                            |
| `exchangeRate`  | Number           | Tipo de cambio con el que se calcularon los precios. **Obligatorio si llega alguno de los dos precios** |

**Efectos de la modificación**

- Si cambió **alguno de los dos precios hora** (`hourlyRateArs` o
  `hourlyRateUsd`), se agrega **un** registro al historial de precios con el
  precio hora en dólares anterior y el nuevo, el tipo de cambio usado, el
  usuario de la sesión y la fecha y hora (RNF10). Es lo que muestra la tabla
  "Historial de precios" del prototipo: fecha y hora, usuario, valor anterior
  (US$), valor nuevo (US$) y tipo de cambio (D-32).
- Cambiar solo el nombre o la descripción **no genera registro**: el historial
  es de precios.
- **El tipo de cambio solo se guarda junto con un cambio de precio** (D-52): es
  el que vincula los dos precios. Si llega `exchangeRate` y ninguno de los dos
  precios cambia, se ignora: no genera registro ni modifica el `exchangeRate`
  guardado.
- Un campo que llega con el mismo valor que ya tenía no cuenta como cambio.
- `updatedAt` pasa a ser la fecha y hora de la modificación.
- **Sin cambios** (CU-10, escenario 6): si ningún campo cambió, la respuesta es
  `200` con el tipo de proceso tal como estaba, sin registros nuevos en el
  historial y sin tocar `updatedAt` (D-31). El cliente igual compara antes de
  enviar y muestra "No hay cambios para guardar" sin llamar a la API.

**Cómo lo usa el prototipo**

"Modificar" abre el formulario con los valores actuales y el tipo de cambio de
[`GET /exchange-rate`](#get-exchange-rate). Al guardar, el prototipo muestra el
modal "Confirmar cambios" con cada campo modificado como "anterior → nuevo",
armado por el cliente con los valores que ya tiene; recién al confirmar se envía
el `PATCH` con los campos que cambiaron.

**Respuestas**

**`200 OK`**

```json
{
	"id": 1,
	"name": "Mecanizado Torno Manual",
	"description": "Torneado convencional: cilindrado, refrentado, roscado y ranurado.",
	"hourlyRateArs": 1557,
	"hourlyRateUsd": 1.12,
	"exchangeRate": 1390,
	"createdAt": "2026-03-12T12:10:00.000Z",
	"updatedAt": "2026-10-15T13:30:00.000Z"
}
```

**`400 Bad Request`**

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/process-types/1",
	"timestamp": "2026-10-15T13:30:00.000Z",
	"details": [
		{
			"field": "exchangeRate",
			"message": "Ingresá un tipo de cambio mayor a 0, con hasta dos decimales"
		}
	]
}
```

Un cuerpo vacío (`{}`) también es `400 VALIDATION_ERROR`, con el mensaje "Enviá
al menos un campo para modificar."

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

`FORBIDDEN`.

**`404 Not Found`**

`PROCESS_TYPE_NOT_FOUND`, igual que en `GET /process-types/{processTypeId}`.

**`409 Conflict`**

`PROCESS_TYPE_NAME_TAKEN`, igual que en el alta, cuando el nombre nuevo ya es de
**otro** tipo de proceso (CU-10, escenario 5).

---

#### `GET /process-types/{processTypeId}/history`

Obtiene el historial de precios de un tipo de proceso, **del más reciente al más
antiguo** (CU-10, escenario 4). Es la tabla "Historial de precios" del detalle.
Solo tiene registros de las modificaciones que cambiaron algún precio hora.

El historial no se puede modificar ni borrar por ningún rol (RNF10): no existe
ningún endpoint de escritura sobre él.

**Parámetros de ruta**

| Parámetro       | Tipo    | Descripción                             |
| --------------- | ------- | --------------------------------------- |
| `processTypeId` | Integer | Identificador único del tipo de proceso |

**Parámetros de consulta**

No requiere parámetros de consulta. La lista **no se pagina** (D-32): un tipo de
proceso cambia unas pocas veces al año y el prototipo la muestra completa, sin
paginador.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"id": 14,
			"changedAt": "2026-10-01T13:22:00.000Z",
			"changedBy": {
				"id": 4,
				"username": "lbenitez"
			},
			"exchangeRate": 1377.88,
			"previousValueUsd": 1.21,
			"newValueUsd": 1.13
		},
		{
			"id": 6,
			"changedAt": "2026-07-04T14:05:00.000Z",
			"changedBy": {
				"id": 3,
				"username": "fpaz"
			},
			"exchangeRate": 1287.5,
			"previousValueUsd": 1.1,
			"newValueUsd": 1.21
		}
	]
}
```

| Campo              | Tipo              | Descripción                                                             |
| ------------------ | ----------------- | ----------------------------------------------------------------------- |
| `id`               | Integer           | Identificador del registro                                              |
| `changedAt`        | String (ISO 8601) | "Fecha y hora"                                                          |
| `changedBy`        | Object            | "Usuario": `id` y `username` del usuario que hizo el cambio             |
| `exchangeRate`     | Number            | "Tipo de cambio": pesos por dólar con el que se calculó el precio nuevo |
| `previousValueUsd` | Number            | "Valor anterior (US$)": precio hora en dólares antes del cambio         |
| `newValueUsd`      | Number            | "Valor nuevo (US$)": precio hora en dólares después del cambio          |

El ejemplo es el historial del tipo de proceso `1` ("Mecanizado Torno Manual"):
el registro más reciente coincide con su `hourlyRateUsd` (`1.13`), su
`exchangeRate` (`1377.88`) y su `updatedAt`.

Los dos valores van **siempre en dólares**: son las columnas "Valor anterior
(US$)" y "Valor nuevo (US$)" de la tabla del detalle (D-32).

Un tipo de proceso sin cambios devuelve `items` vacío. El prototipo muestra
"Todavía no hubo cambios en este tipo de proceso."

**`400 Bad Request`**

`INVALID_PATH_PARAMETER`, igual que en `GET /process-types/{processTypeId}`.

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

`FORBIDDEN`.

**`404 Not Found`**

`PROCESS_TYPE_NOT_FOUND`.

---

#### `GET /process-types/names`

**Sprint 5.** Devuelve los tipos de proceso **sin precios**, para que el Jefe de
Taller elija el de un proceso que agrega a la hoja de ruta (CU-28, DTC-21,
escenario 2) o que no estaba planificado (CU-30, DTC-16, escenario 14).

**Rol requerido:** `JT` (D-137). El precio hora es información reservada (RN42,
nivel (c)): por eso no usa `GET /process-types`. El segmento `names` es fijo: no se
interpreta como un `processTypeId`.

**Parámetros de consulta:** no requiere. La lista **no se pagina**.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{ "id": 3, "name": "Fresado", "description": "Fresadora universal y CNC" },
		{ "id": 2, "name": "Mecanizado Torno CNC", "description": null }
	]
}
```

| Campo         | Tipo             | Nulo | Descripción            |
| ------------- | ---------------- | :--: | ---------------------- |
| `id`          | Integer          |  No  | Tipo de proceso        |
| `name`        | String           |  No  | Nombre                 |
| `description` | String \| `null` |  Sí  | Qué incluye el proceso |

Ordenados por nombre. Si el tipo no está, el cliente informa que lo da de alta el
Administrativo Técnico (CU-28, escenario 13).

**`401 Unauthorized`** · **`403 Forbidden`**: `401` de sesión y `FORBIDDEN`
(cualquier rol sin `JT`).

---

### 3.5 Tipo de cambio: /exchange-rate

**Autenticación requerida:** Sí.
**Rol requerido:** `AT` o `EC`; desde el Sprint 5, también `JT`, para la compra de
material en otra moneda (CU-25, escenario 8; D-137).

El formulario de tipo de proceso precarga el tipo de cambio "con la cotización
del backend" y muestra cuándo se actualizó ("Cotización actualizada al
15/10/2026 09:30"). Si el usuario lo cambia, el formulario avisa "Valor
modificado" y ofrece "↺ Restablecer cotización actual", que vuelve a este valor.

---

#### `GET /exchange-rate`

Devuelve la cotización actual del dólar en pesos.

**Parámetros de consulta**

No requiere parámetros de consulta.

**Respuestas**

**`200 OK`**

```json
{
	"rate": 1385.5,
	"updatedAt": "2026-10-15T12:30:00.000Z"
}
```

| Campo       | Tipo              | Descripción                                                       |
| ----------- | ----------------- | ----------------------------------------------------------------- |
| `rate`      | Number            | Pesos por dólar, con dos decimales                                |
| `updatedAt` | String (ISO 8601) | Momento de la cotización. Es el "actualizada al …" del formulario |

La cotización sale de una **API externa gratuita** (D-48). Cuál se usa y cada
cuánto se renueva son detalles de implementación: el contrato fija solo la forma
de la respuesta, así que cambiar de proveedor no cambia el endpoint.

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

`FORBIDDEN`.

**`502 Bad Gateway`**

```json
{
	"statusCode": 502,
	"error": "Bad Gateway",
	"code": "EXCHANGE_RATE_UNAVAILABLE",
	"message": "No se pudo obtener la cotización del dólar. Ingresá el tipo de cambio a mano.",
	"path": "/api/exchange-rate",
	"timestamp": "2026-10-15T13:20:00.000Z"
}
```

Solo si el backend nunca pudo obtener una cotización. Si tiene una anterior,
responde `200` con ella y su `updatedAt` real, que el formulario muestra. Ante
el `502` el formulario deja el campo vacío para que el usuario lo complete: el
alta y la modificación de tipos de proceso no dependen de este endpoint.

---

### 3.6 Materiales: /materials

**Autenticación requerida:** Sí.
**Rol requerido:** `AT` o `EC`; desde el Sprint 5, también `JT`, para la compra de
material (CU-25, escenario 9; D-137).

Catálogo de materiales (CU-37 y CU-39). Un material se identifica por su
**nombre y su calidad**: "Acero 1010" y "Acero 1045" son dos materiales
distintos, porque se cotizan a precios distintos. El catálogo no guarda precio,
proveedor ni presentación: eso se elige al cotizar (Modelo de Dominio V1.1).

El recurso material tiene la siguiente estructura:

| Campo       | Tipo              | Nulo | Descripción                           |
| ----------- | ----------------- | :--: | ------------------------------------- |
| `id`        | Integer           |  No  | Identificador único                   |
| `name`      | String            |  No  | Material: "Acero", "Bronce", "Nylon"  |
| `quality`   | String            |  No  | Calidad: "1045", "SAE 65", "AISI 304" |
| `createdAt` | String (ISO 8601) |  No  | Fecha y hora del alta                 |

**Sobre la unicidad:** la combinación de nombre y calidad no se repite, sin
distinguir mayúsculas, acentos ni espacios repetidos (D-36).

**Sobre `name`:** el formulario ofrece los nombres que ya existen y permite
escribir uno nuevo. Si el nombre que llega coincide con uno existente (con el
mismo criterio de comparación), **se guarda con la grafía del existente**: un
"acero" escrito a mano queda como "Acero" y no abre un nombre nuevo en el filtro
(D-37).

---

#### `POST /materials`

Registra un material (CU-37). Es la ventana "Nuevo material" del listado.

**Cuerpo de la petición**

```json
{
	"name": "Acero",
	"quality": "4140"
}
```

| Campo     | Tipo   | Requerido | Restricciones                             |
| --------- | ------ | :-------: | ----------------------------------------- |
| `name`    | String |    Sí     | "Material". No vacío. Hasta 60 caracteres |
| `quality` | String |    Sí     | "Calidad". No vacío. Hasta 60 caracteres  |

**Respuestas**

**`201 Created`**

```json
{
	"id": 14,
	"name": "Acero",
	"quality": "4140",
	"createdAt": "2026-10-15T13:40:00.000Z"
}
```

**`400 Bad Request`**

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/materials",
	"timestamp": "2026-10-15T13:40:00.000Z",
	"details": [
		{ "field": "name", "message": "Ingresá el material" },
		{ "field": "quality", "message": "Ingresá la calidad" }
	]
}
```

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

```json
{
	"statusCode": 403,
	"error": "Forbidden",
	"code": "FORBIDDEN",
	"message": "No tenés permisos para realizar esta operación.",
	"path": "/api/materials",
	"timestamp": "2026-10-15T13:40:00.000Z"
}
```

**`409 Conflict`**

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "MATERIAL_ALREADY_EXISTS",
	"message": "Ya existe un material registrado con ese nombre y calidad",
	"path": "/api/materials",
	"timestamp": "2026-10-15T13:40:00.000Z",
	"details": [
		{
			"field": "quality",
			"message": "Ya existe un material registrado con ese nombre y calidad"
		}
	]
}
```

El error va sobre `quality` porque así lo marca el prototipo: el nombre puede
repetirse, lo que no se repite es la calidad dentro de ese nombre.

---

#### `GET /materials`

Obtiene una lista paginada de materiales (CU-39), ordenada por nombre y, dentro
de cada nombre, por calidad (con orden natural de los números: "SAE 62" antes
que "SAE 65", "1010" antes que "1045").

**Parámetros de consulta**

| Parámetro | Tipo    | Requerido | Valor por defecto | Restricciones        | Descripción                                                                                                                                     |
| --------- | ------- | :-------: | ----------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `page`    | Integer |    No     | `1`               | Mayor o igual a `1`  | Número de página                                                                                                                                |
| `limit`   | Integer |    No     | `20`              | Entre `1` y `100`    | Cantidad máxima de elementos por página                                                                                                         |
| `name`    | String  |    No     | -                 | Hasta 60 caracteres  | Solo los materiales con ese nombre. Coincidencia exacta, sin distinguir mayúsculas ni acentos                                                   |
| `quality` | String  |    No     | -                 | Hasta 60 caracteres  | Materiales cuya calidad contiene el texto. Sin distinguir mayúsculas ni acentos                                                                 |
| `search`  | String  |    No     | -                 | Hasta 120 caracteres | **(Sprint 3)** Materiales cuyo nombre y calidad, unidos por un espacio ("Acero 1045"), contienen el texto. Sin distinguir mayúsculas ni acentos |

Ejemplo:

```http
GET /api/materials?page=1&limit=20&name=Acero&quality=10
```

**Cómo lo usa el prototipo**

| Pantalla                                               | Petición                                                |
| ------------------------------------------------------ | ------------------------------------------------------- |
| Materiales → filtro "Todos los materiales"             | `name` con el material elegido; sin el parámetro, todos |
| Materiales → buscador ("Buscar por calidad")           | `quality` con lo escrito                                |
| Materiales → encabezado ("13 materiales registrados")  | `limit=1` sin filtros; el número es `total`             |
| Ítem de cotización → "Seleccionar material" (Sprint 3) | `search` con lo escrito, `limit=100`                    |

Columnas del listado: "Material" y "Calidad". El listado no tiene detalle ni
acciones por fila.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"id": 1,
			"name": "Acero",
			"quality": "1010",
			"createdAt": "2026-03-12T12:00:00.000Z"
		},
		{
			"id": 2,
			"name": "Acero",
			"quality": "1045",
			"createdAt": "2026-03-12T12:00:00.000Z"
		}
	],
	"total": 2,
	"page": 1,
	"limit": 20
}
```

Sin resultados, `items` vacío y `total` en `0`. El prototipo muestra "No se
encontraron materiales con ese criterio" y ofrece "+ Nuevo material".

**`400 Bad Request`**

`VALIDATION_ERROR` sobre `page` o `limit`, igual que en `GET /employees`.

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

`FORBIDDEN`.

---

#### `GET /materials/names`

Devuelve los nombres de material distintos, en orden alfabético.

Lo usan dos lugares del prototipo: el filtro "Todos los materiales" del listado y
el campo "Material" de la ventana "Nuevo material" ("Elegí uno de la lista o
escribí uno nuevo").

**Parámetros de consulta**

No requiere parámetros de consulta. La lista **no se pagina** (D-38): son unas
decenas de nombres como mucho.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		"Acero",
		"Acero inoxidable",
		"Aluminio",
		"Bronce",
		"Fundición gris",
		"Nylon",
		"POM",
		"Teflón"
	]
}
```

**`401 Unauthorized`**

`401` de sesión: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**

`FORBIDDEN`.

---

### 3.7 Proveedores: /suppliers

**Autenticación requerida:** Sí.
**Rol requerido:** `AT` o `EC`, para la lectura y para la escritura. Desde el Sprint 5,
el `JT` también usa `GET /suppliers` y `POST /suppliers`, para la compra de material
(CU-25, escenario 9; D-137); el resto de esta sección le responde `403`.

Proveedores de material, servicios tercerizados, pintura y repuestos (CU-33 a
CU-36, Sprint 1). En el Sprint 3 el Encargado de Cotización los elige en cada
componente de un ítem y puede dar de alta uno nuevo sin salir del ítem
([3.13](#313-ítems-y-piezas)).

Esta sección describe lo implementado en el Sprint 1 tal como lo verifican los
tests de integración del backend (`backend/test/modules/supplier/`), con las
convenciones de error del Sprint 2 (D-78).

El recurso proveedor tiene la siguiente estructura:

| Campo          | Tipo              | Se omite si está vacío | Descripción                                                    |
| -------------- | ----------------- | :--------------------: | -------------------------------------------------------------- |
| `id`           | Integer           |           No           | Identificador único                                            |
| `legalName`    | String            |           No           | Razón social                                                   |
| `supplierType` | `SupplierType`    |           No           | Tipo de proveedor. Uno solo y no se modifica                   |
| `cuit`         | String            |           Sí           | CUIT con guiones (`30-70987654-3`), aunque se guarde sin ellos |
| `contactName`  | String            |           Sí           | Persona de contacto                                            |
| `contactEmail` | String            |           Sí           | Email de contacto                                              |
| `contactPhone` | String            |           Sí           | Teléfono de contacto                                           |
| `address`      | String            |           Sí           | Dirección                                                      |
| `observation`  | String            |           Sí           | Observaciones                                                  |
| `active`       | Boolean           |           No           | Siempre `true`: un proveedor dado de baja no se devuelve       |
| `createdAt`    | String (ISO 8601) |           No           | Fecha y hora del alta                                          |
| `updatedAt`    | String (ISO 8601) |           No           | Fecha y hora de la última modificación                         |

**Sobre los opcionales:** a diferencia del resto de la API, un opcional vacío
**no viaja como `null`: se omite** del cuerpo. Es como responde lo implementado.

**Sobre la baja:** es lógica (la fila se conserva para los registros que la
referencian) pero, desde afuera, el proveedor deja de existir: no aparece en el
listado, su `GET` responde `404`, su razón social y su CUIT quedan libres y **no
hay reactivación**.

**Sobre la unicidad:** la razón social (sin distinguir mayúsculas) y el CUIT no
se repiten **entre los proveedores activos**.

---

#### `POST /suppliers`

Registra un proveedor (CU-33).

También lo usa la carga de un ítem de cotización: "+ Nuevo proveedor" registra
un proveedor con solo la razón social y, opcionalmente, el CUIT, con el tipo que
corresponde al paso del ítem en el que se está (material → `MATERIAL`,
tercerizado → `PROCESS`, pintura → `PAINT`, repuesto → `REPLACEMENT`). Ver
[3.13](#313-ítems-y-piezas).

**Cuerpo de la petición**

```json
{
	"legalName": "Aceros del Sur S.A.",
	"supplierType": "MATERIAL",
	"cuit": "30-70987656-9",
	"contactName": "Diego Fernández",
	"contactEmail": "ventas@acerosdelsur.com",
	"contactPhone": "+54 9 351 444-5678",
	"address": "Av. Circunvalación 4500, Córdoba",
	"observation": "Entrega los martes"
}
```

| Campo          | Tipo           | Requerido | Restricciones                                                                          |
| -------------- | -------------- | :-------: | -------------------------------------------------------------------------------------- |
| `legalName`    | String         |    Sí     | "Razón social". No vacía. Hasta 80 caracteres. Única entre los activos                 |
| `supplierType` | `SupplierType` |    Sí     | "Tipo"                                                                                 |
| `cuit`         | String         |    No     | "CUIT". Formato `XX-XXXXXXXX-X` con dígito verificador válido. Único entre los activos |
| `contactName`  | String         |    No     | "Persona de contacto"                                                                  |
| `contactEmail` | String         |    No     | "Email". Formato de correo válido                                                      |
| `contactPhone` | String         |    No     | "Teléfono"                                                                             |
| `address`      | String         |    No     | "Dirección"                                                                            |
| `observation`  | String         |    No     | "Observaciones"                                                                        |

Solo `legalName` y `supplierType` son obligatorios.

**Respuestas**

**`201 Created`**

```json
{
	"id": 13,
	"legalName": "Aceros del Sur S.A.",
	"supplierType": "MATERIAL",
	"cuit": "30-70987656-9",
	"contactName": "Diego Fernández",
	"contactEmail": "ventas@acerosdelsur.com",
	"contactPhone": "+54 9 351 444-5678",
	"address": "Av. Circunvalación 4500, Córdoba",
	"observation": "Entrega los martes",
	"active": true,
	"createdAt": "2026-11-20T12:30:00.000Z",
	"updatedAt": "2026-11-20T12:30:00.000Z"
}
```

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`: falta `legalName` o `supplierType`, la razón
social supera los 80 caracteres, el tipo no existe, el CUIT no tiene el formato o
su dígito verificador es inválido, el email no tiene formato válido, o llega un
campo que el endpoint no declara.

**`401 Unauthorized`** · **`403 Forbidden`**

`401` de sesión y `FORBIDDEN`.

**`409 Conflict`**

`SUPPLIER_LEGAL_NAME_TAKEN` (sobre `legalName`) o `SUPPLIER_CUIT_TAKEN` (sobre
`cuit`), con `details`.

---

#### `GET /suppliers`

Obtiene una lista paginada de proveedores activos (CU-35).

**Parámetros de consulta**

| Parámetro | Tipo           | Requerido | Valor por defecto | Restricciones       | Descripción                                                                                                                    |
| --------- | -------------- | :-------: | ----------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `page`    | Integer        |    No     | `1`               | Mayor o igual a `1` | Número de página                                                                                                               |
| `limit`   | Integer        |    No     | `20`              | Entre `1` y `100`   | Cantidad máxima de elementos por página                                                                                        |
| `search`  | String         |    No     | -                 | -                   | Busca en razón social, persona de contacto y CUIT (con o sin guiones). Sin distinguir mayúsculas. Un texto en blanco se ignora |
| `type`    | `SupplierType` |    No     | -                 | Tipo válido         | Solo los proveedores de ese tipo                                                                                               |

**Cómo lo usa el prototipo**

| Pantalla                                                     | Petición                                                                           |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Proveedores → listado                                        | `search` con lo escrito                                                            |
| Ítem de cotización → selector "Proveedor" de cada componente | `type` según el paso (`MATERIAL`, `PROCESS`, `PAINT` o `REPLACEMENT`), `limit=100` |

**Respuestas**

**`200 OK`**: `{ items, total, page, limit }` con el recurso proveedor.

**`400 Bad Request`**: `VALIDATION_ERROR` sobre `page`, `limit` o `type`.

**`401 Unauthorized`** · **`403 Forbidden`**: `401` de sesión y `FORBIDDEN`.

---

#### `GET /suppliers/{supplierId}`

Obtiene un proveedor activo (CU-35).

**Respuestas**

**`200 OK`**: el recurso proveedor.

**`400 Bad Request`**: `INVALID_PATH_PARAMETER`.

**`401`** · **`403`**: de sesión y `FORBIDDEN`.

**`404 Not Found`**: `SUPPLIER_NOT_FOUND`, también si está dado de baja.

---

#### `PATCH /suppliers/{supplierId}`

Modifica un proveedor activo (CU-34).

**Cuerpo de la petición**

Cualquiera de los campos del alta, salvo `supplierType`, con las mismas
restricciones. Un opcional enviado en `null` se borra.

- `supplierType` **no se modifica**: si llega, responde `400 VALIDATION_ERROR`.
- `active` **no se acepta**: no hay reactivación por este medio; si llega,
  responde `400 VALIDATION_ERROR`.

**Respuestas**

**`200 OK`**: el recurso proveedor modificado.

**`400 Bad Request`**: `VALIDATION_ERROR` o `INVALID_PATH_PARAMETER`.

**`401`** · **`403`**: de sesión y `FORBIDDEN`.

**`404 Not Found`**: `SUPPLIER_NOT_FOUND`, también si está dado de baja.

**`409 Conflict`**: `SUPPLIER_LEGAL_NAME_TAKEN` o `SUPPLIER_CUIT_TAKEN` cuando el
valor ya es de **otro proveedor activo** (el de uno dado de baja se puede tomar).

---

#### `DELETE /suppliers/{supplierId}`

Da de baja un proveedor (CU-36). La baja es lógica: la fila se conserva.

**Respuestas**

**`204 No Content`**: sin cuerpo.

**`400 Bad Request`**: `INVALID_PATH_PARAMETER`.

**`401`** · **`403`**: de sesión y `FORBIDDEN`.

**`404 Not Found`**: `SUPPLIER_NOT_FOUND`, también si ya estaba dado de baja.

---

### 3.8 Rubros: /categories

**Autenticación requerida:** Sí.
**Rol requerido:** `ERP`, para la lectura y para la escritura.

Rubros para clasificar las fábricas (CU-41 a CU-44, Sprint 1). Descripto a partir
de `backend/test/modules/customers/categories.int.spec.ts`.

El recurso rubro tiene la siguiente estructura:

| Campo       | Tipo              | Nulo | Descripción                            |
| ----------- | ----------------- | :--: | -------------------------------------- |
| `id`        | Integer           |  No  | Identificador único                    |
| `name`      | String            |  No  | Nombre                                 |
| `active`    | Boolean           |  No  | `false` si fue dado de baja            |
| `createdAt` | String (ISO 8601) |  No  | Fecha y hora del alta                  |
| `updatedAt` | String (ISO 8601) |  No  | Fecha y hora de la última modificación |

---

#### `POST /categories`

Registra un rubro (CU-41).

**Cuerpo de la petición**

```json
{ "name": "Metalúrgica" }
```

| Campo  | Tipo   | Requerido | Restricciones                               |
| ------ | ------ | :-------: | ------------------------------------------- |
| `name` | String |    Sí     | "Nombre". No vacío. Único entre los activos |

**Efectos:** si existe un rubro **dado de baja** con el mismo nombre, **se
reactiva** en lugar de crear uno nuevo: la respuesta es `201` con el `id` del
rubro existente y `active: true`.

**Respuestas**

**`201 Created`**: el recurso rubro.

**`400 Bad Request`**: `VALIDATION_ERROR` sobre `name`.

**`401`** · **`403`**: de sesión y `FORBIDDEN`.

**`409 Conflict`**: `CATEGORY_NAME_TAKEN`, con `details` sobre `name`.

---

#### `GET /categories`

Obtiene una lista paginada de rubros (CU-43).

**Parámetros de consulta**

| Parámetro | Tipo    | Requerido | Valor por defecto | Restricciones       | Descripción                                                   |
| --------- | ------- | :-------: | ----------------- | ------------------- | ------------------------------------------------------------- |
| `page`    | Integer |    No     | `1`               | Mayor o igual a `1` | Número de página                                              |
| `limit`   | Integer |    No     | `20`              | Entre `1` y `100`   | Cantidad máxima de elementos por página                       |
| `active`  | Boolean |    No     | `true`            | `true` o `false`    | `true`: solo los activos; `false`: **solo** los dados de baja |

**Respuestas**

**`200 OK`**: `{ items, total, page, limit }` con el recurso rubro.

**`400 Bad Request`**: `VALIDATION_ERROR` sobre `page`, `limit` o `active`.

**`401`** · **`403`**: de sesión y `FORBIDDEN`.

---

#### `GET /categories/{categoryId}`

Obtiene un rubro (CU-43).

**`200 OK`** con el recurso rubro · **`400`** `INVALID_PATH_PARAMETER` ·
**`401`** · **`403`** · **`404`** `CATEGORY_NOT_FOUND`.

---

#### `PATCH /categories/{categoryId}`

Modifica el nombre de un rubro (CU-42).

**Cuerpo de la petición:** `{ "name": "Autopartes" }`, con las restricciones del
alta.

**`200 OK`** con el recurso rubro · **`400`** `VALIDATION_ERROR` o
`INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`** `CATEGORY_NOT_FOUND`
· **`409`** `CATEGORY_NAME_TAKEN` (nombre de **cualquier** otro rubro) o
`CATEGORY_INACTIVE` (el rubro está dado de baja: hay que restaurarlo antes).

---

#### `POST /categories/{categoryId}/restore`

Reactiva un rubro dado de baja (CU-44).

**Cuerpo de la petición:** no requiere cuerpo.

**`200 OK`** con el recurso rubro, `active: true` · **`400`**
`INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`** `CATEGORY_NOT_FOUND`.

---

#### `DELETE /categories/{categoryId}`

Da de baja un rubro (CU-44). La baja es lógica: el registro se conserva.

**`204 No Content`** · **`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`**
· **`404`** `CATEGORY_NOT_FOUND`.

**`409 Conflict`**: `CATEGORY_HAS_ACTIVE_FACTORIES`, si alguna fábrica activa lo
tiene asignado. No lleva `details`; el cuerpo agrega `factories`, la lista de esas
fábricas (`id` y `name`):

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "CATEGORY_HAS_ACTIVE_FACTORIES",
	"message": "No se puede dar de baja el rubro: tiene fábricas activas.",
	"path": "/api/categories/2",
	"timestamp": "2026-11-20T12:30:00.000Z",
	"factories": [{ "id": "3", "name": "Fundición Norte" }]
}
```

---

### 3.9 Fábricas: /factories

**Autenticación requerida:** Sí.
**Rol requerido:** lectura (`GET`) `ERP` o `EC`; escritura `ERP`.

Fábricas cliente (CU-58 a CU-61). Esta sección parte de lo implementado en el
Sprint 1 (`backend/test/modules/customers/factories.int.spec.ts`) y le aplica el
**ajuste de fábricas del Sprint 3**, descripto en
`docs/dominio/historias-de-usuario/sprint3/fix-fabricas-codigo-condicion-de-pago-y-baja.md`
a partir del prototipo V3.1: código de fábrica, condición de pago, CUIT opcional
y modificable, baja en cascada con sus encargados y consulta de las dadas de baja.
Lo que cambia respecto de lo implementado está marcado **(Sprint 3)**.

El Encargado de Cotización tiene lectura para filtrar la consulta de
cotizaciones por fábrica (HU-15) (D-67).

El recurso fábrica tiene la siguiente estructura:

| Campo                | Tipo             | Nulo | Descripción                                                                                                         |
| -------------------- | ---------------- | :--: | ------------------------------------------------------------------------------------------------------------------- |
| `id`                 | String           |  No  | Identificador único: un entero que viaja como texto (`"3"`), como en lo implementado (D-79)                         |
| `legalName`          | String           |  No  | "Nombre" de la fábrica                                                                                              |
| `code`               | String           |  No  | **(Sprint 3)** Código de 3 caracteres en mayúsculas (`OXY`). Único, no se modifica ni se reutiliza (RN01)           |
| `cuit`               | String \| `null` |  Sí  | CUIT, 11 dígitos sin guiones (`30712345671`). **(Sprint 3)** Opcional                                               |
| `categoryId`         | String           |  No  | Rubro, como texto (`"2"`)                                                                                           |
| `address`            | String \| `null` |  Sí  | Dirección                                                                                                           |
| `paymentTerms`       | String \| `null` |  Sí  | **(Sprint 3)** Condición de pago, texto libre (RN02). Se sugiere en las condiciones comerciales de sus cotizaciones |
| `active`             | Boolean          |  No  | **(Sprint 3)** `false` si fue dada de baja                                                                          |
| `activeManagerCount` | Integer          |  No  | **(Sprint 3)** Cantidad de encargados activos. Es la columna "Encargados" del listado                               |

---

#### `POST /factories`

Registra una fábrica (CU-58).

Lo usan dos pantallas: "+ Nueva fábrica" del listado de fábricas y "+ Nuevo
cliente" del alta de solicitud de cotización (HU-13, escenario 13), que registra
la fábrica y enseguida su encargado con
[`POST /factories/{factoryId}/managers`](#post-factoriesfactoryidmanagers).

**Cuerpo de la petición**

```json
{
	"legalName": "Metalúrgica San Justo",
	"code": "msj",
	"cuit": "30-71555999-4",
	"categoryId": 2,
	"address": "Bv. Los Granaderos 2350, Córdoba",
	"paymentTerms": "30 días fecha factura"
}
```

| Campo          | Tipo             | Requerido | Restricciones                                                                                                                                                                                                                                 |
| -------------- | ---------------- | :-------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `legalName`    | String           |    Sí     | "Nombre". No vacío. Hasta 100 caracteres. Único entre las activas                                                                                                                                                                             |
| `code`         | String           |    Sí     | **(Sprint 3)** "Código". Exactamente 3 letras o números (`^[A-Za-z0-9]{3}$`). Se guarda en mayúsculas. Único sin distinguir mayúsculas entre **todas** las fábricas, incluidas las dadas de baja                                              |
| `cuit`         | String \| `null` |    No     | "CUIT". **(Sprint 3)** Opcional. Formato `XX-XXXXXXXX-X` con dígito verificador válido. Único entre **todas** las fábricas (D-81); si coincide con el de una fábrica **dada de baja**, no se rechaza: se la reactiva (ver "Efectos del alta") |
| `categoryId`   | Integer          |    Sí     | "Rubro". Un rubro activo                                                                                                                                                                                                                      |
| `address`      | String \| `null` |    No     | "Dirección". Hasta 200 caracteres                                                                                                                                                                                                             |
| `paymentTerms` | String \| `null` |    No     | **(Sprint 3)** "Condición de pago". Hasta 200 caracteres                                                                                                                                                                                      |

**Efectos del alta:** la fábrica queda **activa** y sin encargados.

**Reactivación automática (Sprint 3, D-96):** si el `cuit` del cuerpo coincide con
el de una fábrica **dada de baja**, no se crea otra: se **reactiva** esa misma
fábrica, en una sola transacción:

- Conserva su `id` y su código. El `code` del cuerpo es obligatorio y tiene que
  coincidir con el de la fábrica (sin distinguir mayúsculas); si no, `409
FACTORY_CODE_TAKEN`.
- Sus datos pasan a ser los del cuerpo: `legalName`, `categoryId`, `address` y
  `paymentTerms`. Lo que no llega queda en `null`. Se aplican las mismas
  validaciones que en el alta (nombre único entre las activas, rubro activo).
- Se reactivan **solo** los encargados que se dieron de baja junto con la fábrica
  (motivo de baja "fábrica dada de baja" y la misma fecha de baja que ella). Los
  que se habían dado de baja por separado siguen inactivos, y ya no se pueden
  reactivar.
- Se limpian la fecha, el motivo y el responsable de la baja de la fábrica y de
  los encargados reactivados.
- Una fábrica sin CUIT no se reactiva nunca: el alta crea una nueva (si repite el
  código de la dada de baja, `409 FACTORY_CODE_TAKEN`).
- Si falla cualquier paso, no cambia nada.

**Respuestas**

**`201 Created`**

```json
{
	"id": "11",
	"legalName": "Metalúrgica San Justo",
	"code": "MSJ",
	"cuit": "30715559994",
	"categoryId": "2",
	"address": "Bv. Los Granaderos 2350, Córdoba",
	"paymentTerms": "30 días fecha factura",
	"active": true,
	"activeManagerCount": 0
}
```

**`200 OK`** **(Sprint 3)**: se reactivó una fábrica dada de baja. El cuerpo es el
mismo recurso fábrica, con su `id` anterior, `active: true` y
`activeManagerCount` con los encargados reactivados.

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`:

| Situación               | `field`      | `message`                                                                                                           |
| ----------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Falta el nombre         | `legalName`  | "Ingresá el nombre de la fábrica"                                                                                   |
| Falta el código         | `code`       | "El código es obligatorio"                                                                                          |
| Código con otro formato | `code`       | "Formato inválido: el código tiene exactamente 3 caracteres, letras, números o ambos (por ejemplo, OXY, 123 o A1B)" |
| CUIT con otro formato   | `cuit`       | "El formato debe ser XX-XXXXXXXX-X"                                                                                 |
| Falta el rubro          | `categoryId` | "Elegí el rubro"                                                                                                    |

**`401`** · **`403`**: de sesión y `FORBIDDEN`.

**`409 Conflict`**

`FACTORY_CODE_TAKEN` **(Sprint 3)**, `FACTORY_CUIT_TAKEN` o `FACTORY_NAME_TAKEN`,
con `details` sobre el campo:

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "FACTORY_CODE_TAKEN",
	"message": "El código ya está en uso",
	"path": "/api/factories",
	"timestamp": "2026-11-20T12:30:00.000Z",
	"details": [{ "field": "code", "message": "El código ya está en uso" }]
}
```

El mensaje de `FACTORY_CUIT_TAKEN` es "Ya existe una fábrica registrada con ese
CUIT XX-XXXXXXXX-X." En el alta solo se informa si el CUIT es de una fábrica
**activa** (si es de una dada de baja, se reactiva).

`FACTORY_NAME_TAKEN` informa `field: "legalName"` y el mensaje "Ya existe una
fábrica activa con ese nombre". En la reactivación, `FACTORY_CODE_TAKEN` con el
`code` distinto del de la fábrica dada de baja lleva el mensaje "El código no
coincide con el de la fábrica dada de baja".

El rubro inactivo o inexistente responde `400 VALIDATION_ERROR` sobre
`categoryId`, con "Elegí un rubro activo". Los campos desconocidos del cuerpo se
ignoran.

---

#### `GET /factories`

Obtiene una lista paginada de fábricas (CU-60), ordenada por nombre.

**Parámetros de consulta** (todos salvo `page` y `limit` son **(Sprint 3)**)

| Parámetro         | Tipo    | Requerido | Valor por defecto | Restricciones        | Descripción                                                          |
| ----------------- | ------- | :-------: | ----------------- | -------------------- | -------------------------------------------------------------------- |
| `page`            | Integer |    No     | `1`               | Mayor o igual a `1`  | Número de página                                                     |
| `limit`           | Integer |    No     | `20`              | Entre `1` y `100`    | Cantidad máxima de elementos por página                              |
| `search`          | String  |    No     | -                 | Hasta 120 caracteres | Busca en nombre, código y CUIT. Sin distinguir mayúsculas ni acentos |
| `categoryId`      | Integer |    No     | -                 | -                    | Solo las fábricas de ese rubro                                       |
| `includeInactive` | Boolean |    No     | `false`           | `true` o `false`     | `true` incluye a las fábricas dadas de baja                          |

**Cómo lo usa el prototipo**

| Pantalla                                                         | Petición                                         |
| ---------------------------------------------------------------- | ------------------------------------------------ |
| Fábricas → listado ("Buscar por nombre, código o CUIT")          | `search`; `categoryId` con el rubro elegido      |
| Fábricas → "Incluir dadas de baja"                               | `includeInactive=true`                           |
| Fábricas → encabezado ("9 fábricas activas")                     | `limit=1` sin filtros; el número es `total`      |
| Encargados → "Agregar encargado" y "+ Nuevo cliente" → "Fábrica" | Sin `includeInactive`: solo activas, `limit=100` |
| Cotizaciones → filtro "Fábrica" (ERP y EC)                       | `includeInactive=true`, `limit=100`              |

**Respuestas**

**`200 OK`**: `{ items, total, page, limit }` con el recurso fábrica. Una fábrica
dada de baja se muestra en gris, con la etiqueta "Dada de baja".

**`400`** `VALIDATION_ERROR` · **`401`** · **`403`**.

---

#### `GET /factories/{factoryId}`

Obtiene una fábrica (CU-60), también si está dada de baja **(Sprint 3)**.

En el detalle, el prototipo muestra los datos de la fábrica y sus encargados
(con [`GET /managers?factoryId=…`](#get-managers)). Si está dada de baja, muestra
"Esta fábrica está dada de baja, igual que sus encargados. Su código OXY no se
puede volver a usar." y no ofrece ninguna acción.

**`200 OK`** con el recurso fábrica · **`400`** `INVALID_PATH_PARAMETER` ·
**`401`** · **`403`** · **`404`** `FACTORY_NOT_FOUND`.

---

#### `PATCH /factories/{factoryId}`

Modifica una fábrica activa (CU-59).

**Cuerpo de la petición**

Cualquiera de estos campos, con las restricciones del alta: `legalName`,
`cuit` **(Sprint 3: ahora modificable; `null` lo borra)**, `categoryId`,
`address` y `paymentTerms` **(Sprint 3)**. Tiene que llegar al menos uno.

- `code` **no se modifica** (RN01): si llega, responde `400 VALIDATION_ERROR`.

**Respuestas**

**`200 OK`**: el recurso fábrica modificado.

**`400 Bad Request`**: `VALIDATION_ERROR` o `INVALID_PATH_PARAMETER`.

**`401`** · **`403`**: de sesión y `FORBIDDEN`.

**`404 Not Found`**: `FACTORY_NOT_FOUND`.

**`409 Conflict`**: `FACTORY_CUIT_TAKEN` o `FACTORY_NAME_TAKEN` (con `details`), o
`FACTORY_INACTIVE` **(Sprint 3)**: una fábrica dada de baja no se modifica.

---

#### `DELETE /factories/{factoryId}`

Da de baja una fábrica (CU-61). La baja es lógica: el registro se conserva.
**(Sprint 3, D-69)** Reemplaza a `PATCH /factories/{factoryId}/deactivate`, que deja
de existir.

**Cuerpo de la petición:** opcional.

```json
{ "reason": "Dejó de operar" }
```

| Campo    | Tipo             | Requerido | Restricciones                                                                          |
| -------- | ---------------- | :-------: | -------------------------------------------------------------------------------------- |
| `reason` | String \| `null` |    No     | "Motivo de la baja". Hasta 255 caracteres. Vacío o solo espacios: se guarda sin motivo |

**Efectos** **(Sprint 3)**

- La fábrica queda `active: false`. Se registran la **fecha**, el **motivo** (si
  llegó) y el **responsable** (el usuario de la sesión) de la baja. Estos datos no
  viajan en el recurso fábrica.
- **Todos sus encargados activos se dan de baja en la misma operación** (RN01,
  HU-04 escenario 2), con la misma fecha, el mismo responsable y el motivo "fábrica
  dada de baja". Los encargados que ya estaban de baja conservan sus datos. Si
  falla cualquier paso, no cambia nada.
- **Se rechaza si la fábrica tiene cotizaciones que no están en un estado final**
  (`DRAFT` o `QUOTED`; los finales son `EXPIRED`, `AWARDED` y `PARTIALLY_AWARDED`,
  ver `06-maquinas-de-estado.md`): `409 FACTORY_HAS_ACTIVE_QUOTATIONS`.
- **(Sprint 4)** Se rechaza también si la fábrica tiene **órdenes de trabajo en
  curso**: en `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`,
  `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION` o `FINISHED` (HU-61, escenario 2;
  D-122). La advertencia por órdenes entregadas sin facturar (HU-61, escenario 3)
  queda para cuando exista la facturación (CU-32; D-145).
- Su código **no se vuelve a usar**.
- Sus encargados dejan de ofrecerse al registrar una solicitud y **no se pueden
  reactivar** por separado.
- **Reactivación:** no hay una operación para reactivar. Registrar una fábrica con
  el CUIT de una dada de baja la reactiva, junto con los encargados que se dieron de
  baja con ella (ver [`POST /factories`](#post-factories)).

**Cómo lo usa el prototipo**

"Dar de baja" abre la confirmación "¿Seguro que querés dar de baja EDASA? Su
código EDA no se va a poder volver a usar.", con la lista de encargados activos
y el aviso "También se dan de baja sus 2 encargados (los de la lista)". El
cliente arma la lista con [`GET /managers?factoryId=…`](#get-managers).

**Respuestas**

**`204 No Content`**: sin cuerpo.

**`400`** `VALIDATION_ERROR` (`reason` de más de 255 caracteres o que no es texto:
`field: "reason"`, "Hasta 255 caracteres") · `INVALID_PATH_PARAMETER` · **`401`** ·
**`403`** · **`404`** `FACTORY_NOT_FOUND`.

**`409 Conflict`**

- `FACTORY_INACTIVE`, si ya estaba dada de baja.
- `FACTORY_HAS_ACTIVE_QUOTATIONS`: tiene cotizaciones sin estado final. El
  mensaje es "No es posible dar de baja el cliente: tiene N cotizaciones en
  curso" y el cuerpo agrega `blockingQuotations`, la lista de esas cotizaciones
  (`id` y `number`). Ni la fábrica ni sus encargados cambian.
- `FACTORY_HAS_ACTIVE_WORK_ORDERS` **(Sprint 4)**: no tiene cotizaciones que lo
  impidan pero sí órdenes de trabajo en curso. El cuerpo agrega
  `blockingWorkOrders` (`id` y `code`).
- Si tiene las dos cosas, responde `FACTORY_HAS_ACTIVE_QUOTATIONS` con
  `blockingQuotations` y `blockingWorkOrders`, y el mensaje de HU-61: "No es
  posible dar de baja el cliente: tiene 1 cotización vigente y 2 órdenes de
  trabajo en curso".

Orden de las validaciones: `404`, `FACTORY_INACTIVE`, `400` del cuerpo, bloqueo por
cotizaciones y órdenes de trabajo.

---

### 3.10 Encargados: /managers

**Autenticación requerida:** Sí.
**Rol requerido:** `ERP`; `GET /managers` también `EC` **(Sprint 3)**.

Encargados cliente: las personas de cada fábrica que piden cotizaciones (CU-01 a
CU-04). Descripto a partir de `backend/test/modules/customers/managers.int.spec.ts`
y del ajuste de fábricas del Sprint 3.

Un encargado pertenece a una fábrica y su identificador es **por fábrica**: se
identifica con el par `factoryId` + `id`.

El recurso encargado tiene la siguiente estructura:

| Campo       | Tipo             | Nulo | Descripción                                                                                         |
| ----------- | ---------------- | :--: | --------------------------------------------------------------------------------------------------- |
| `id`        | String           |  No  | Identificador dentro de su fábrica, como texto (`"2"`)                                              |
| `factoryId` | String           |  No  | Fábrica a la que pertenece, como texto                                                              |
| `firstName` | String           |  No  | Nombre                                                                                              |
| `lastName`  | String \| `null` |  Sí  | Apellido. Puede ser `null` en encargados cargados sin apellido                                      |
| `mail`      | String \| `null` |  Sí  | Email                                                                                               |
| `phone`     | String \| `null` |  Sí  | Teléfono                                                                                            |
| `isActive`  | Boolean          |  No  | `false` si fue dado de baja (así se llama en lo implementado; el resto de la API usa `active`)      |
| `factory`   | Object           |  No  | **(Sprint 3)** Resumen de su fábrica: `id`, `legalName`, `code` y `active`. Solo en `GET /managers` |

---

#### `POST /factories/{factoryId}/managers`

Registra un encargado en una fábrica activa (CU-01).

**Cuerpo de la petición**

```json
{
	"firstName": "Laura",
	"lastName": "Gómez",
	"phone": "+54 351 555-0001",
	"mail": "compras@edasa.com"
}
```

| Campo       | Tipo             | Requerido | Restricciones                                                             |
| ----------- | ---------------- | :-------: | ------------------------------------------------------------------------- |
| `firstName` | String           |    Sí     | "Nombre". No vacío                                                        |
| `lastName`  | String           |    Sí     | "Apellido". No vacío                                                      |
| `mail`      | String \| `null` |    No¹    | "Email". Formato válido. Único entre los encargados activos de la fábrica |
| `phone`     | String \| `null` |    No¹    | "Teléfono"                                                                |

¹ Tiene que llegar **al menos uno de los dos** (HU-01, escenario 3). El prototipo
pide el email como obligatorio; lo implementado sigue la HU (ver §8).

**Respuestas**

**`201 Created`**: el recurso encargado, con `isActive: true`.

**`400`** `VALIDATION_ERROR` (nombre vacío, email con formato inválido, o sin
email ni teléfono) · **`401`** · **`403`**.

**`404 Not Found`**: `FACTORY_NOT_FOUND`.

**`409 Conflict`**: `MANAGER_MAIL_TAKEN` (con `details` sobre `mail`), o
`FACTORY_INACTIVE`, si la fábrica está dada de baja.

---

#### `GET /managers`

Obtiene una lista paginada de encargados de todas las fábricas (CU-03), ordenada
por nombre y apellido.

**Parámetros de consulta** (todos salvo `page` y `limit` son **(Sprint 3)**)

| Parámetro         | Tipo    | Requerido | Valor por defecto | Restricciones        | Descripción                                                                                   |
| ----------------- | ------- | :-------: | ----------------- | -------------------- | --------------------------------------------------------------------------------------------- |
| `page`            | Integer |    No     | `1`               | Mayor o igual a `1`  | Número de página                                                                              |
| `limit`           | Integer |    No     | `20`              | Entre `1` y `100`    | Cantidad máxima de elementos por página                                                       |
| `search`          | String  |    No     | -                 | Hasta 120 caracteres | Busca en nombre, apellido, email y nombre de la fábrica. Sin distinguir mayúsculas ni acentos |
| `factoryId`       | Integer |    No     | -                 | -                    | Solo los encargados de esa fábrica                                                            |
| `includeInactive` | Boolean |    No     | `false`           | `true` o `false`     | `true` incluye a los encargados dados de baja                                                 |

Sin `includeInactive`, el listado trae **solo encargados activos de fábricas
activas**: como la baja de una fábrica da de baja a sus encargados, un encargado
activo siempre es de una fábrica activa. Un `factoryId` inexistente responde `200`
con la lista vacía.

**Cómo lo usa el prototipo**

| Pantalla                                                             | Petición                                                  |
| -------------------------------------------------------------------- | --------------------------------------------------------- |
| Encargados → listado ("Buscar por nombre, apellido, mail o fábrica") | `search`; `includeInactive=true` si está tildado          |
| Detalle de fábrica → encargados ("Incluir dados de baja")            | `factoryId`; `includeInactive=true` si está tildado       |
| Nueva solicitud → buscador "Encargado cliente" (HU-13, escenario 4)  | `search` con lo escrito, `limit=8`, sin `includeInactive` |
| Cotizaciones → filtro "Cliente" (ERP y EC)                           | `search` con lo escrito, `includeInactive=true`           |

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"id": "1",
			"factoryId": "1",
			"firstName": "Laura",
			"lastName": "Gómez",
			"mail": "compras@edasa.com",
			"phone": "+54 351 555-0001",
			"isActive": true,
			"factory": {
				"id": "1",
				"legalName": "EDASA",
				"code": "EDA",
				"active": true
			}
		}
	],
	"total": 9,
	"page": 1,
	"limit": 20
}
```

**`400`** `VALIDATION_ERROR` · **`401`** · **`403`**.

---

#### `GET /factories/{factoryId}/managers/{managerId}`

Obtiene un encargado (CU-03), también si está dado de baja.

**`200 OK`** con el recurso encargado · **`400`** `INVALID_PATH_PARAMETER` ·
**`401`** · **`403`** · **`404`** `MANAGER_NOT_FOUND`.

---

#### `PATCH /factories/{factoryId}/managers/{managerId}`

Modifica un encargado (CU-02). La fábrica no se cambia.

**Cuerpo de la petición:** cualquiera de `firstName`, `lastName`, `mail` y
`phone`, con las restricciones del alta.

**`200 OK`** con el recurso encargado · **`400`** `VALIDATION_ERROR` ·
**`401`** · **`403`** · **`404`** `MANAGER_NOT_FOUND` · **`409`**
`MANAGER_MAIL_TAKEN`, si el email es de otro encargado activo de la fábrica, o
`FACTORY_INACTIVE` **(Sprint 3)**, si su fábrica está dada de baja.

---

#### `DELETE /factories/{factoryId}/managers/{managerId}`

Da de baja un encargado (CU-04). La baja es lógica: conserva su historial y las
solicitudes que lo referencian.

**(Sprint 3, D-69)** Reemplaza a `PATCH …/managers/{managerId}/deactivate`, que deja de existir. Se registran la fecha, el motivo y el responsable (el usuario de la
sesión) de la baja; estos datos no viajan en el recurso encargado. El cuerpo es
opcional: `{ "reason": string }`, con el motivo hasta 255 caracteres. **No hay
reactivación individual de encargados** (D-69): la reactivación de una fábrica
reactiva a los que se dieron de baja con ella.

**`204 No Content`** · **`400`** `INVALID_PATH_PARAMETER` · **`401`** ·
**`403`** · **`404`** `MANAGER_NOT_FOUND` · **`409`** `MANAGER_INACTIVE`, si ya
estaba dado de baja.

---

#### Reactivación de encargados

**(Sprint 3, D-69)** No existe `POST …/managers/{managerId}/restore`: un encargado
dado de baja no se reactiva por separado. Los encargados que se dieron de baja
junto con su fábrica vuelven a estar activos cuando la fábrica se reactiva (ver
[`POST /factories`](#post-factories)). El prototipo muestra, para un encargado de
una fábrica dada de baja, "Este encargado está inactivo porque su fábrica fue dada
de baja: no se puede reactivar." y no ofrece "Reactivar".

---

### 3.11 Solicitudes de cotización

**Autenticación requerida:** Sí.
**Rol requerido:** lectura `ERP` o `EC`; alta `ERP`; desestimación `EC`.

Pedidos de cotización que llegan por mail o WhatsApp (CU-13, CU-62, CU-67, RN03,
RN45, RN48). Una solicitud identifica al encargado cliente que la pidió, se
asigna a un Encargado de Cotización y guarda la documentación técnica del pedido.
**Al registrarse no se crea ninguna cotización**: la primera la crea un Encargado
de Cotización con [`POST /quotations`](#post-quotations).

La consulta de solicitudes (listado, búsqueda y detalle) es CU-67 (DTC-252), que
el Sprint 4 incorpora: la lectura es del ERP y del EC (`07-matriz-rbac.md`). El EC
solo consulta: no registra ni modifica solicitudes (escenario 17). Modificar o
reasignar una solicitud (CU-68) no es de este sprint: no hay `PATCH` (D-119).

El recurso solicitud tiene la siguiente estructura:

| Campo               | Tipo                     | Nulo | Descripción                                                                                                |
| ------------------- | ------------------------ | :--: | ---------------------------------------------------------------------------------------------------------- |
| `id`                | Integer                  |  No  | Identificador único                                                                                        |
| `number`            | Integer                  |  No  | Número correlativo, empieza en `1` (D-60)                                                                  |
| `code`              | String                   |  No  | Número para mostrar: `COT-` + `number` (`COT-123`)                                                         |
| `status`            | `QuotationRequestStatus` |  No  | Estado, calculado a partir de sus cotizaciones                                                             |
| `requestDate`       | String (fecha)           |  No  | "Fecha de solicitud", `AAAA-MM-DD` (ver [Formato de intercambio](#formato-de-intercambio))                 |
| `customerReference` | String \| `null`         |  Sí  | "N.º de pedido o nota del cliente". `null`: "Sin número"                                                   |
| `description`       | String                   |  No  | "Descripción del trabajo solicitado"                                                                       |
| `manager`           | Object                   |  No  | Encargado cliente solicitante: `factoryId` y `id` (como texto, D-79), `firstName`, `lastName` (String \| `null`), `mail`, `phone` y `active` |
| `factory`           | Object                   |  No  | Su fábrica: `id` (como texto, D-79), `legalName`, `code`, `cuit`, `categoryName`, `paymentTerms` y `active`                   |
| `assignee`          | Object                   |  No  | Encargado de Cotización asignado: `id`, `firstName` y `lastName` (los de su empleado)                      |
| `documents`         | Object[]                 |  No  | Documentación adjunta, puede estar vacía. Ver abajo                                                        |
| `quotations`        | Object[]                 |  No  | Sus cotizaciones, por número de orden. Ver abajo                                                           |
| `dismissal`         | Object \| `null`         |  Sí  | La desestimación, si la hubo; `null` en los demás estados. Ver abajo (Sprint 4, D-103)                     |
| `expiredOffersWarning` | Boolean               |  No  | Aviso "Ofertas vencidas": la solicitud está en `IN_QUOTATION` y todas sus cotizaciones están vencidas (Sprint 4, D-100, D-117) |
| `history`           | Object[]                 |  No  | Historial de la solicitud y de sus cotizaciones, del más antiguo al más reciente. Ver abajo (Sprint 4, D-101) |
| `createdAt`         | String (ISO 8601)        |  No  | Fecha y hora del registro                                                                                  |

`manager` y `factory` traen los **datos vigentes** del encargado y de la fábrica,
no los del momento del registro: son el recuadro "Cliente" del detalle.
`factory.categoryName` es el nombre del rubro, que el EC no puede consultar en
`/categories`.

Cada elemento de `documents` es el [recurso archivo](#el-recurso-archivo) de
[3.15](#315-archivos-files): grupo, nombre, tamaño, estado de la vista previa y
miniatura.

Cada elemento de `quotations` es el resumen que muestra el detalle de la
solicitud ("Responsable: Daniel Castro · 1 ítem · $ 218.262,00 · vence
26/11/2026"):

| Campo         | Tipo                     | Nulo | Descripción                                           |
| ------------- | ------------------------ | :--: | ----------------------------------------------------- |
| `id`          | Integer                  |  No  | Identificador de la cotización                        |
| `code`        | String                   |  No  | `COT-120-1`                                           |
| `status`      | `QuotationStatus`        |  No  | Estado                                                |
| `responsible` | Object                   |  No  | `id`, `firstName` y `lastName`                        |
| `itemCount`   | Integer                  |  No  | Cantidad de ítems                                     |
| `currency`    | `Currency`               |  No  | Moneda                                                |
| `finalPrice`  | Number \| `null`         |  Sí  | Precio final; `null` si no tiene ítems ("sin precio") |
| `expiresAt`   | String (fecha) \| `null` |  Sí  | Vencimiento de la oferta; `null` hasta que se emite   |

**Sobre el estado:** lo calcula el backend a partir de las cotizaciones (RN45):
sin cotizaciones es `PENDING`; con alguna, `IN_QUOTATION`, salvo que todas estén
en un estado final y al menos una adjudicada (`CONCLUDED`). Pasa de `PENDING` a
`IN_QUOTATION` al crearse su primera cotización y vuelve a `PENDING` si se
elimina su único borrador. `DISMISSED` no se calcula: lo produce la
desestimación. Las transiciones están en
[`QuotationRequestStatus`](#quotationrequeststatus).

`dismissal` (Sprint 4), solo en `DISMISSED` (CU-67, escenario 15; CU-62,
escenario 1):

| Campo    | Tipo              | Descripción                                                                 |
| -------- | ----------------- | --------------------------------------------------------------------------- |
| `at`     | String (ISO 8601) | Fecha y hora de la desestimación                                            |
| `reason` | String            | "Motivo"                                                                    |
| `by`     | Object            | El Encargado de Cotización que la desestimó: `id`, `firstName` y `lastName` |

No guarda qué borradores se eliminaron al desestimarla (D-127).

El prototipo lo muestra en el aviso del detalle: "Solicitud desestimada el
20/11/2026 a las 11:40 por Federico Paz. Motivo: El cliente canceló el pedido.
No admite nuevas cotizaciones: un nuevo pedido del cliente se registra como una
nueva solicitud."

`expiredOffersWarning` (Sprint 4, CU-67 escenario 19): es `true` cuando la
solicitud está en `IN_QUOTATION`, tiene al menos una cotización y **todas** están
vencidas: en `EXPIRED`, o `QUOTED` con `expiresAt` anterior a la fecha del día
(D-117). Con una cotización `DRAFT` o `QUOTED` vigente es `false`. No hay días de
gracia (decisión del Product Owner). El prototipo muestra la etiqueta "Ofertas
vencidas" y el aviso del detalle solo al EC: "Todas las cotizaciones de esta
solicitud vencieron hace N días. Decidí si creás una nueva cotización o si la
desestimás.", con N los días desde el vencimiento más reciente.

`history` (Sprint 4, CU-67 escenario 8 y CU-62 escenario 13) sigue el
[historial de estados](#historial-de-estados) de la sección 4. Reúne los cambios
de estado de la solicitud y los de **sus cotizaciones** (creación, emisión,
vencimiento, adjudicación), porque así lo muestra el detalle de la solicitud.
Cada elemento suma `quotationCode`: `null` si el cambio es de la solicitud, o el
número de la cotización (`COT-120-1`). Los cambios de un borrador que después se
eliminó, a mano o al desestimar, no aparecen: se eliminan con él (D-126), y no
queda registro de su número (D-127).

**Sobre los archivos:** se suben, se procesan, se ven y se descargan como se
describe en [3.15](#315-archivos-files). El original se guarda en S3 tal como
llegó, sin alterarlo (RNF17), y la API nunca devuelve el contenido de un archivo.

---

#### `POST /quotation-requests`

Registra una solicitud de cotización (CU-13).

**Rol requerido:** `ERP`.

La documentación se sube **después**, ya asociada a la solicitud, con
[`POST /quotation-requests/{requestId}/documents`](#post-quotation-requestsrequestiddocuments)
y su confirmación ([3.15](#315-archivos-files)). Esta petición registra solo los
datos (D-57).

**Cuerpo de la petición**

```json
{
	"factoryId": 1,
	"managerId": 1,
	"requestDate": "2026-11-19",
	"customerReference": "4512",
	"description": "Eje de transmisión para la línea de envasado, según plano EDA-PL-1043.",
	"assigneeId": 3
}
```

| Campo               | Tipo             | Requerido | Restricciones                                                                                                                   |
| ------------------- | ---------------- | :-------: | ------------------------------------------------------------------------------------------------------------------------------- |
| `factoryId`         | Integer \| String |    Sí     | Fábrica del encargado solicitante. Un entero, o ese entero como texto, como lo devuelve [`GET /managers`](#310-encargados-managers) (D-79) |
| `managerId`         | Integer \| String |    Sí     | "Encargado cliente", con el mismo criterio de tipo que `factoryId`. Un encargado activo de esa fábrica (y, por lo tanto, de una fábrica activa)                                |
| `requestDate`       | String (fecha)   |    Sí     | "Fecha de solicitud". `AAAA-MM-DD`. No posterior a la fecha del día en Córdoba                                                  |
| `customerReference` | String \| `null` |    No     | "N.º de pedido o nota del cliente". Hasta 60 caracteres. Vacío se guarda como `null`                                            |
| `description`       | String           |    Sí     | "Descripción del trabajo solicitado". No vacía. Hasta 1000 caracteres                                                           |
| `assigneeId`        | Integer          |    Sí     | "Encargado de cotización asignado". Un usuario activo con rol `EC` (ver [`GET /quotation-assignees`](#get-quotation-assignees)) |

El encargado se identifica con el par `factoryId` + `managerId` porque su
identificador es por fábrica ([3.10](#310-encargados-managers)). La fábrica de la
solicitud es la del encargado: "al elegirlo se recupera su fábrica".

**Lo que resuelve el cliente, no la API**

- **La fecha propuesta** (la del día) la pone el formulario.
- **Los archivos elegidos en el formulario** se validan en el navegador (formato
  y 50 MB) y se guardan en memoria. Recién al confirmar se registra la solicitud
  y, después, se sube cada archivo ([3.15](#315-archivos-files)). Si la API
  rechaza alguno por formato o tamaño (HU-13, escenarios 9 y 10), el formulario
  informa cuál es y permite reemplazarlo.
- **La confirmación** con el resumen ("Confirmar solicitud") y la cancelación
  con "Se van a perder los datos y los archivos cargados" (escenario 16): al
  cancelar no se llamó a la API, así que no se registra nada ni se guarda ningún
  archivo.
- **Si falla la subida de un archivo** después del alta, la solicitud ya está
  registrada: el detalle de la solicitud permite reintentarla con
  `POST …/documents`.
- **Sin Encargados de Cotización activos** (escenario 3): si
  [`GET /quotation-assignees`](#get-quotation-assignees) devuelve una lista
  vacía, el formulario muestra "No hay ningún usuario activo con rol Encargado de
  Cotización: no es posible asignar la solicitud, así que no se puede registrar."
  y solo ofrece "Salir sin registrar".
- **"+ Nuevo cliente"** (escenarios 13 y 14): registra la fábrica con
  [`POST /factories`](#post-factories) y el encargado con
  [`POST /factories/{factoryId}/managers`](#post-factoriesfactoryidmanagers), y
  vuelve al formulario con el encargado elegido. Son dos peticiones: si la
  segunda falla, la fábrica queda registrada y el ERP puede reintentar con
  "Encargado nuevo de una fábrica existente".

**Efectos del alta**

- La solicitud queda en `PENDING`, asignada al EC elegido, y entra en su cola de
  trabajo. **No se crea ninguna cotización.**
- Recibe el **número correlativo** siguiente (`COT-1`, `COT-2`, …). Dos altas
  simultáneas reciben números distintos (escenario 17).
- Nace sin documentación: `documents` vacío.

**Respuestas**

**`201 Created`**

```json
{
	"id": 123,
	"number": 123,
	"code": "COT-123",
	"status": "PENDING",
	"requestDate": "2026-11-19",
	"customerReference": "4512",
	"description": "Eje de transmisión para la línea de envasado, según plano EDA-PL-1043.",
	"manager": {
		"factoryId": "1",
		"id": "1",
		"firstName": "Laura",
		"lastName": "Gómez",
		"mail": "compras@edasa.com",
		"phone": "+54 351 555-0001",
		"active": true
	},
	"factory": {
		"id": "1",
		"legalName": "EDASA",
		"code": "EDA",
		"cuit": "30712345671",
		"categoryName": "Autopartes",
		"paymentTerms": "30 días fecha factura",
		"active": true
	},
	"assignee": { "id": 3, "firstName": "Federico", "lastName": "Paz" },
	"documents": [],
	"quotations": [],
	"dismissal": null,
	"expiredOffersWarning": false,
	"history": [
		{
			"at": "2026-11-20T12:41:00.000Z",
			"quotationCode": null,
			"from": null,
			"to": "PENDING",
			"actor": "USER",
			"user": { "id": 2, "firstName": "Mónica", "lastName": "Ríos" },
			"reason": null
		}
	],
	"createdAt": "2026-11-20T12:41:00.000Z"
}
```

Después de subir los archivos, el detalle de la solicitud los trae en
`documents`:

```json
"documents": [
	{ "id": "6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b01", "type": "REQUEST_PDF", "category": "TWO_D", "fileName": "Pedido 4512.pdf", "extension": "pdf", "sizeBytes": 245760, "status": "READY", "thumbnailUrl": "https://…/thumbnail.png?…", "hasPrintable": false, "partId": null },
	{ "id": "6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b02", "type": "DRAWING", "category": "TWO_D", "fileName": "EDA-PL-1043 Eje transmisión.pdf", "extension": "pdf", "sizeBytes": 1863680, "status": "READY", "thumbnailUrl": "https://…/thumbnail.png?…", "hasPrintable": false, "partId": null },
	{ "id": "6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b03", "type": "DRAWING", "category": "TWO_D", "fileName": "EDA-PL-1043 Eje transmisión.dwg", "extension": "dwg", "sizeBytes": 624640, "status": "PROCESSING", "thumbnailUrl": null, "hasPrintable": false, "partId": null }
]
```

El prototipo muestra "Solicitud registrada correctamente. Número: COT-123." y abre
el detalle.

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`:

| Situación                            | `field`       | `message`                                                     |
| ------------------------------------ | ------------- | ------------------------------------------------------------- |
| Falta el encargado                   | `managerId`   | "Elegí el encargado cliente solicitante"                      |
| Encargado inexistente en esa fábrica | `managerId`   | "No existe un encargado con ese identificador en la fábrica." |
| Falta la fecha                       | `requestDate` | "Ingresá la fecha de solicitud"                               |
| Fecha futura (escenario 12)          | `requestDate` | "La fecha de solicitud no puede ser futura"                   |
| Falta la descripción                 | `description` | "Describí el trabajo solicitado"                              |
| Falta el Encargado de Cotización     | `assigneeId`  | "Elegí el Encargado de Cotización al que se asigna"           |

**`401 Unauthorized`** · **`403 Forbidden`**

`401` de sesión y `FORBIDDEN` (cualquier rol que no sea `ERP`, incluido el `EC`).

**`422 Unprocessable Content`**

El encargado está dado de baja o es de una fábrica dada de baja (escenario 4):

```json
{
	"statusCode": 422,
	"error": "Unprocessable Content",
	"code": "REQUESTER_INACTIVE",
	"message": "El encargado cliente está dado de baja o pertenece a una fábrica dada de baja.",
	"path": "/api/quotation-requests",
	"timestamp": "2026-11-20T12:41:00.000Z"
}
```

El usuario asignado no es un Encargado de Cotización activo (escenarios 2 y 3):

```json
{
	"statusCode": 422,
	"error": "Unprocessable Content",
	"code": "ASSIGNEE_NOT_AVAILABLE",
	"message": "El usuario elegido no es un Encargado de Cotización activo. Elegí otro.",
	"path": "/api/quotation-requests",
	"timestamp": "2026-11-20T12:41:00.000Z"
}
```

---

#### `GET /quotation-requests`

Obtiene una lista paginada de solicitudes (CU-67), de la más reciente a la más
antigua: por fecha de solicitud y, a igual fecha, por número, descendentes
(escenario 1). Es el orden del prototipo; el contrato del Sprint 3 ordenaba solo
por número.

**Rol requerido:** `ERP` o `EC`.

**Parámetros de consulta**

| Parámetro    | Tipo    | Requerido | Valor por defecto | Restricciones        | Descripción                                                                                                                                              |
| ------------ | ------- | :-------: | ----------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page`       | Integer |    No     | `1`               | Mayor o igual a `1`  | Número de página                                                                                                                                         |
| `limit`      | Integer |    No     | `20`              | Entre `1` y `100`    | Cantidad máxima de elementos por página                                                                                                                  |
| `search`     | String  |    No     | -                 | Hasta 120 caracteres | Busca en el código (`COT-123`), nombre y apellido del encargado, nombre de la fábrica, N.º de pedido y descripción. Sin distinguir mayúsculas ni acentos (escenarios 2 a 4) |
| `assigneeId` | Integer |    No     | -                 | Mayor o igual a `1`  | **Sprint 4.** Solo las solicitudes asignadas a ese Encargado de Cotización ("Sólo las asignadas a mí", escenario 18). Un id que no es de un usuario devuelve la lista vacía |

Los filtros se combinan, y la paginación mantiene el orden y los filtros
aplicados (escenario 7).

**Cómo lo usa el prototipo**

| Pantalla                                                                           | Petición                                    |
| ---------------------------------------------------------------------------------- | ------------------------------------------- |
| Solicitudes → listado ("Buscar por cliente, fábrica, N.º de pedido o descripción") | `search` con lo escrito, a medida que se escribe |
| Solicitudes → encabezado ("10 solicitudes registradas")                            | `limit=1` sin filtros; el número es `total` |
| "Sólo las asignadas a mí" (solo el EC, a confirmar por el Product Owner)           | `assigneeId` con el `id` del usuario de la sesión (el que devolvió `POST /auth/login`) |

**"Sólo las asignadas a mí"** (escenario 18, a confirmar; D-99): para el EC
arranca activado **solo si tiene solicitudes asignadas**. El cliente lo sabe con
`GET /quotation-requests?assigneeId=<id>&limit=1` (`total` mayor a 0); si no
tiene ninguna, arranca con todas. Sin resultados con el filtro activo: "No tenés
solicitudes asignadas." con "Ver todas", que quita `assigneeId`.

**Sin resultados:** con `search`, "No hay solicitudes que coincidan con la
búsqueda." con "Limpiar búsqueda" (escenario 5). Sin ninguna solicitud
registrada (`total` en `0` sin filtros), el aviso de lista vacía; al ERP le
ofrece "Registrar solicitud" (escenario 6).

Columnas del listado (prototipo V4.0): "Solicitud", "Cliente" (encargado y
fábrica), "Descripción", "Asignada a", "Estado" y "Fecha" al final. El EC ve
además la etiqueta "Ofertas vencidas" junto al estado cuando
`expiredOffersWarning` es `true` (escenario 19). En el celular, cada tarjeta
muestra la cantidad de archivos de cada grupo.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"id": 123,
			"number": 123,
			"code": "COT-123",
			"status": "PENDING",
			"requestDate": "2026-11-19",
			"customerReference": "4512",
			"description": "Eje de transmisión para la línea de envasado, según plano EDA-PL-1043.",
			"manager": {
				"factoryId": "1",
				"id": "1",
				"firstName": "Laura",
				"lastName": "Gómez"
			},
			"factory": { "id": "1", "legalName": "EDASA", "code": "EDA" },
			"assignee": { "id": 3, "firstName": "Federico", "lastName": "Paz" },
			"documentCounts": {
				"REQUEST_PDF": 1,
				"DRAWING": 2,
				"PATTERN_PHOTO": 0,
				"MODEL_3D": 0
			},
			"expiredOffersWarning": false
		}
	],
	"total": 10,
	"page": 1,
	"limit": 20
}
```

Cada elemento es un resumen: `manager`, `factory` y `assignee` traen solo los
datos que muestra el listado, en lugar de `documents` viene `documentCounts`, la
cantidad de archivos por `DocumentType`, y suma `expiredOffersWarning` (Sprint
4). No trae `quotations`, `dismissal` ni `history`. Sin resultados, `items`
vacío y `total` en `0`.

**Tiempo de respuesta** (escenario 20): la consulta y la búsqueda responden en
no más de 3 segundos con el conjunto completo de solicitudes (RNF05). Lo cubre el
índice por fecha y número de la tabla de solicitudes.

**`400`** `VALIDATION_ERROR` · **`401`** · **`403`**: `FORBIDDEN` para cualquier
rol sin `ERP` ni `EC`, por ejemplo el Jefe de Taller (escenario 21).

---

#### `GET /quotation-requests/{requestId}`

Obtiene una solicitud con su documentación, sus cotizaciones, su desestimación y
su historial (CU-67, escenarios 8 a 16).

**Rol requerido:** `ERP` o `EC`.

**Cómo lo usa el prototipo**

- **Detalle de la solicitud** (escenario 8): "Datos" (número, estado, fecha, N.º
  de pedido, encargado asignado y descripción), recuadro "Cliente" (encargado,
  contacto, fábrica y código, rubro, CUIT y condición de pago), "Documentación"
  agrupada (PDF de la solicitud, planos, fotos de pieza patrón y diseños 3D, con
  las miniaturas de [3.15](#315-archivos-files)), "Cotizaciones" (número, estado,
  responsable, ítems, precio final y vencimiento) e "Historial" (`history`).
- **Sin documentación, pedido ni cotizaciones** (escenario 9): "Sin número",
  "Sin documentación adjunta" y "Todavía no hay cotizaciones".
- **Ver la documentación** (escenario 10): PDF, planos e imágenes en el visor
  ([`GET /files/{fileId}/preview`](#get-filesfileidpreview)); un STEP se descarga
  sin alterarlo ([`…/download`](#get-filesfileiddownload)).
- **Ver una cotización** (escenario 11): cada cotización de la lista tiene "Ver",
  que abre [`GET /quotations/{quotationId}`](#get-quotationsquotationid).
- **Ver al encargado cliente** (escenario 16): el recuadro "Cliente" muestra sus
  datos (`manager` trae nombre, mail, teléfono y si está activo); al ERP le ofrece
  además "Ver encargado", que abre su ficha
  ([`GET /factories/{factoryId}/managers/{managerId}`](#get-factoriesfactoryidmanagersmanagerid)).
  El EC no tiene acceso a esa ficha y no la necesita (D-121).
- **Acciones según el rol y el estado** (escenarios 12 a 15):

    | Estado                    | EC                                                                                       | ERP                                       |
    | ------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------- |
    | `PENDING`, `IN_QUOTATION` | "Cotizar" (sin cotizaciones) o "Nueva cotización", y "Desestimar"                        | "Modificar" (CU-68, "A futuro": sin endpoint) |
    | `CONCLUDED`               | Ninguna: "Solicitud concretada: … No admite nuevas cotizaciones."                         | Ninguna                                   |
    | `DISMISSED`               | Ninguna: el aviso con fecha, usuario y motivo de `dismissal`                              | Ninguna                                   |

    Con `expiredOffersWarning` en `true`, al EC le muestra el aviso de ofertas
    vencidas (escenario 19).

- **Cotizar** (CU-14, escenarios 2 y 3): los datos de la solicitud y la lista de
  documentos junto a los datos generales. Si `customerReference` es `null` y
  `documents` está vacío: "La solicitud no tiene número de pedido ni
  documentación adjunta. Podés cargar los datos generales igual."
- **Carga de un ítem:** los archivos que se pueden vincular al ítem.

**Respuestas**

**`200 OK`**: el recurso solicitud, como en el alta. Ejemplo de una solicitud
desestimada (CU-62, escenario 2):

```json
{
	"id": 115,
	"number": 115,
	"code": "COT-115",
	"status": "DISMISSED",
	"requestDate": "2026-11-02",
	"customerReference": null,
	"description": "Bujes de bronce para bomba de agua.",
	"manager": { "factoryId": "2", "id": "1", "firstName": "Martín", "lastName": "Pérez", "mail": "mperez@oxycam.com", "phone": "+54 351 555-0102", "active": true },
	"factory": { "id": "2", "legalName": "OxyCAM", "code": "OXY", "cuit": "30709876541", "categoryName": "Petróleo", "paymentTerms": "Cheque a 60 días", "active": true },
	"assignee": { "id": 3, "firstName": "Federico", "lastName": "Paz" },
	"documents": [],
	"quotations": [
		{
			"id": 14,
			"code": "COT-115-2",
			"status": "EXPIRED",
			"responsible": { "id": 3, "firstName": "Federico", "lastName": "Paz" },
			"itemCount": 1,
			"currency": "ARS",
			"finalPrice": 84500,
			"expiresAt": "2026-11-13"
		}
	],
	"dismissal": {
		"at": "2026-11-20T14:40:00.000Z",
		"reason": "El cliente canceló el pedido",
		"by": { "id": 3, "firstName": "Federico", "lastName": "Paz" }
	},
	"expiredOffersWarning": false,
	"history": [
		{ "at": "2026-11-02T13:10:00.000Z", "quotationCode": null, "from": null, "to": "PENDING", "actor": "USER", "user": { "id": 2, "firstName": "Mónica", "lastName": "Ríos" }, "reason": null },
		{ "at": "2026-11-03T13:00:00.000Z", "quotationCode": null, "from": "PENDING", "to": "IN_QUOTATION", "actor": "USER", "user": { "id": 3, "firstName": "Federico", "lastName": "Paz" }, "reason": null },
		{ "at": "2026-11-04T13:00:00.000Z", "quotationCode": "COT-115-2", "from": null, "to": "DRAFT", "actor": "USER", "user": { "id": 3, "firstName": "Federico", "lastName": "Paz" }, "reason": null },
		{ "at": "2026-11-05T15:20:00.000Z", "quotationCode": "COT-115-2", "from": "DRAFT", "to": "QUOTED", "actor": "USER", "user": { "id": 3, "firstName": "Federico", "lastName": "Paz" }, "reason": null },
		{ "at": "2026-11-14T03:05:00.000Z", "quotationCode": "COT-115-2", "from": "QUOTED", "to": "EXPIRED", "actor": "SYSTEM", "user": null, "reason": null },
		{ "at": "2026-11-20T14:40:00.000Z", "quotationCode": null, "from": "IN_QUOTATION", "to": "DISMISSED", "actor": "USER", "user": { "id": 3, "firstName": "Federico", "lastName": "Paz" }, "reason": "El cliente canceló el pedido" }
	],
	"createdAt": "2026-11-02T13:10:00.000Z"
}
```

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`**.

**`404 Not Found`**: `QUOTATION_REQUEST_NOT_FOUND`.

---

#### `POST /quotation-requests/{requestId}/dismissal`

Desestima una solicitud: registra que terminó sin trabajo, con su motivo (CU-62,
DTC-231; RN45; transiciones T6 y T7 de `06-maquinas-de-estado.md` §2).

**Rol requerido:** `EC` (escenario 14).

**Cuerpo de la petición**

```json
{
	"reason": "El cliente canceló el pedido"
}
```

| Campo    | Tipo   | Requerido | Restricciones                                |
| -------- | ------ | :-------: | -------------------------------------------- |
| `reason` | String |    Sí     | "Motivo". No vacío. Hasta 500 caracteres     |

**Cuándo se admite** (D-102)

| Situación de la solicitud                                                                                   | Resultado                                           |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `PENDING`, sin cotizaciones (escenario 1)                                                                   | Se desestima                                        |
| `IN_QUOTATION`, con borradores, vencidas o ambas (escenarios 2 y 6)                                         | Se desestima y se eliminan los borradores           |
| Alguna cotización `QUOTED` **vigente** (`expiresAt` igual o posterior a la fecha del día) (escenario 4)     | `409 QUOTATION_REQUEST_NOT_DISMISSABLE`             |
| Alguna cotización `AWARDED` o `PARTIALLY_AWARDED` (escenario 5)                                             | `409 QUOTATION_REQUEST_NOT_DISMISSABLE`             |
| `CONCLUDED` o `DISMISSED` (escenario 12)                                                                    | `409 QUOTATION_REQUEST_CLOSED`                      |

Una `QUOTED` cuyo `expiresAt` ya pasó, aunque el control diario todavía no la
haya marcado, cuenta como vencida y **no impide** desestimar (D-117). Se conserva
como está: la marca después el control.

**Lo que resuelve el cliente, no la API**

- **La confirmación** (escenario 8): el prototipo abre "Desestimar solicitud" con
  el campo "Motivo" y la advertencia "¿Seguro que querés desestimar la solicitud
  COT-123? La desestimación es definitiva: la solicitud no va a admitir nuevas
  cotizaciones. Si el cliente vuelve a pedir el trabajo, se registra como una
  nueva solicitud." Lista los borradores que se eliminan ("Se elimina con sus
  ítems") y las vencidas que se conservan ("Se conserva sin cambios"), que salen
  de `quotations` del detalle. La API se llama recién al confirmar.
- **El bloqueo antes de abrir el formulario** (escenarios 4 y 5): con las
  `quotations` del detalle, el prototipo muestra "No se puede desestimar" con las
  cotizaciones que lo impiden, sin llamar a la API. La API lo vuelve a verificar.
- **El motivo vacío** (escenario 7) se marca en el campo: "Ingresá el motivo de
  la desestimación". La API responde lo mismo si llega vacío.
- **No confirmar** (escenario 9) no llama a la API: la solicitud y sus borradores
  quedan como estaban.

**Efectos** (todo en una sola transacción: si algo falla, no cambia nada y se
puede reintentar; escenario 10)

- Se **eliminan los borradores** de la solicitud, con sus ítems (escenario 2),
  igual que con [`DELETE /quotations/{quotationId}`](#delete-quotationsquotationid).
  Sus entradas del historial se eliminan con ellos (D-126) y no queda registro
  de sus números (D-127).
- Se eliminan las **piezas que solo existían por los ítems** de esos borradores;
  las que figuran en ítems de otras cotizaciones se conservan (RN47; escenario 3).
  Los archivos de una pieza eliminada quedan sin pieza.
- Las cotizaciones `EXPIRED` (y las `QUOTED` vencidas por fecha) **no cambian**.
- La solicitud pasa a `DISMISSED` y registra `dismissal`: fecha y hora, motivo,
  el usuario de la sesión y los números de los borradores eliminados
  (escenario 1).
- Queda en `history` el cambio de estado con el usuario, la fecha y hora y el
  motivo (escenario 13; RN49).
- Desde ahí la solicitud no admite cotizaciones ni documentación nueva
  (`409 QUOTATION_REQUEST_CLOSED` en `POST /quotations` y en
  `POST …/documents`; escenario 11).

**Respuestas**

**`200 OK`**: el recurso solicitud, ya en `DISMISSED`. El prototipo muestra
"Solicitud COT-123 desestimada. Se eliminó el borrador COT-123-1." y el detalle
con el aviso de la desestimación.

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`:

| Situación             | `field`  | `message`                                     |
| --------------------- | -------- | --------------------------------------------- |
| Falta el motivo       | `reason` | "Ingresá el motivo de la desestimación"       |
| Más de 500 caracteres | `reason` | "El motivo admite hasta 500 caracteres"       |

También `INVALID_PATH_PARAMETER` si `requestId` no es un entero.

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN` (cualquier rol sin `EC`,
también el `ERP`; escenario 14).

**`404 Not Found`**: `QUOTATION_REQUEST_NOT_FOUND`.

**`409 Conflict`**

La solicitud tiene cotizaciones vigentes o adjudicadas (escenarios 4 y 5). El
cuerpo trae `blockingQuotations`, las cotizaciones que lo impiden, como
`FACTORY_HAS_ACTIVE_QUOTATIONS`:

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "QUOTATION_REQUEST_NOT_DISMISSABLE",
	"message": "La solicitud COT-123 tiene cotizaciones vigentes: se podrá cerrar cuando venzan.",
	"path": "/api/quotation-requests/123/dismissal",
	"timestamp": "2026-11-20T14:40:00.000Z",
	"blockingQuotations": [
		{ "id": 31, "code": "COT-123-2", "status": "QUOTED", "expiresAt": "2026-11-27" }
	]
}
```

Con una adjudicada, el mensaje es "La solicitud COT-123 tiene cotizaciones
adjudicadas: el cliente aprobó un trabajo, así que no terminó sin trabajo. Se
cierra como Concretada cuando todas sus cotizaciones lleguen a un estado final."

`QUOTATION_REQUEST_CLOSED` si ya está en `CONCLUDED` o `DISMISSED`.

---

#### `GET /quotation-assignees`

Devuelve los **nombres** de los Encargados de Cotización activos, para asignar
una solicitud (HU-13, escenarios 2 y 3).

**Rol requerido:** `ERP` o `EC` (D-66). Es un endpoint propio para que el ERP no
necesite leer `/users`, que expone datos de acceso de todos los usuarios.

**Parámetros de consulta:** no requiere. La lista **no se pagina**.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{ "id": 7, "firstName": "Daniel", "lastName": "Castro" },
		{ "id": 3, "firstName": "Federico", "lastName": "Paz" }
	]
}
```

Solo usuarios **activos** (no dados de baja) con el rol `EC`, ordenados por
nombre y apellido de su empleado. Un usuario bloqueado temporalmente por intentos
fallidos sigue activo y aparece. El desplegable muestra "Daniel Castro"; el
prototipo agrega el nombre de usuario ("Daniel Castro (dcastro)"), pero la API
devuelve solo el nombre y el apellido (D-66). Con
`items` vacío, el alta de solicitud no se puede completar.

**`401`** · **`403`**.

---

### 3.12 Cotizaciones

**Autenticación requerida:** Sí.
**Rol requerido:** lectura `ERP` o `EC`; escritura `EC`.

Ofertas formales de una solicitud (CU-14, CU-15, CU-20, CU-22, CU-23, RN04,
RN05, RN25, RN28 a RN31, RN33, RN48, RN49). Una solicitud puede tener varias
cotizaciones; cada una tiene su número (`COT-123-1`), su moneda, su valor del
dólar, sus ítems ([3.13](#313-ítems-y-piezas)), sus condiciones comerciales
([3.14](#314-condiciones-comerciales)) y, si se adjudica, su orden de compra
([3.16](#316-órdenes-de-compra)).

**Ciclo:** se crea en `DRAFT` con los datos generales, se le cargan ítems y
condiciones comerciales, y se emite (`QUOTED`). Mientras está en `DRAFT` se
modifica y se elimina, y esos cambios **no** van al historial de modificaciones
(RN32). Desde el Sprint 4, una `QUOTED` **vence** sola al pasar su
`expiresAt` (CU-22, [Procesos programados](#procesos-programados)) o **se
adjudica** total o parcialmente con su orden de compra (CU-23). De una cotización
emitida se genera el **informe** en PDF (CU-20) y, desde el Sprint 5, se **envía** al
encargado cliente (CU-21). Modificar una cotización emitida (CU-18) y recotizar una
vencida (CU-64) son de sprints posteriores.

**Quién opera un borrador:** cualquier usuario con rol `EC`, sea o no el
responsable de la cotización o el asignado a la solicitud (D-73).

El recurso cotización tiene la siguiente estructura:

| Campo                  | Tipo                     | Nulo | Descripción                                                                                                     |
| ---------------------- | ------------------------ | :--: | --------------------------------------------------------------------------------------------------------------- |
| `id`                   | Integer                  |  No  | Identificador único                                                                                             |
| `code`                 | String                   |  No  | Número de la cotización: número de la solicitud + número de orden (`COT-120-1`) (RN04)                          |
| `sequence`             | Integer                  |  No  | Número de orden dentro de la solicitud (`1`). Nunca se reutiliza                                                |
| `status`               | `QuotationStatus`        |  No  | Estado                                                                                                          |
| `request`              | Object                   |  No  | Su solicitud, ver abajo                                                                                         |
| `responsible`          | Object                   |  No  | Responsable: el EC que la creó (`id`, `firstName`, `lastName`). Puede no ser el asignado a la solicitud (RN48)  |
| `currency`             | `Currency`               |  No  | Moneda. No cambia después de crearla                                                                            |
| `exchangeRate`         | Number                   |  No  | "Valor del dólar": pesos por dólar, con dos decimales. Se conserva al emitir                                    |
| `validityDays`         | Integer                  |  No  | "Plazo de validez", en días hábiles                                                                             |
| `notes`                | String \| `null`         |  Sí  | "Observaciones". Se imprimen en el informe (CU-20)                                                              |
| `createdAt`            | String (ISO 8601)        |  No  | Fecha y hora de creación ("Creada")                                                                             |
| `quotedAt`             | String (fecha) \| `null` |  Sí  | "Fecha de cotización": la de emisión. `null` en `DRAFT` ("Se registra al emitir")                               |
| `expiresAt`            | String (fecha) \| `null` |  Sí  | "Vencimiento de la oferta". `null` en `DRAFT` ("Se calcula al emitir")                                          |
| `projectedExpiresAt`   | String (fecha) \| `null` |  Sí  | Solo en `DRAFT`: el vencimiento si se emitiera hoy ("Si se emite hoy, vence el …"). `null` en los demás estados |
| `items`                | Object[]                 |  No  | Ítems de primer nivel, en su orden, con sus componentes. Ver [3.13](#313-ítems-y-piezas). Puede estar vacía en `DRAFT` |
| `commercialConditions` | Object \| `null`         |  Sí  | Condiciones comerciales; `null` si todavía no se registraron. Ver [3.14](#314-condiciones-comerciales)          |
| `purchaseOrder`        | Object \| `null`         |  Sí  | **Sprint 4.** Su orden de compra; `null` salvo en `AWARDED` y `PARTIALLY_AWARDED`. Ver [3.16](#316-órdenes-de-compra) |
| `history`              | Object[]                 |  No  | **Sprint 4.** Sus cambios de estado, del más antiguo al más reciente ([historial de estados](#historial-de-estados)): creación, emisión, vencimiento y adjudicación |
| `documentSends` | Object[] | No | **Sprint 5.** Sus envíos del informe, también los fallidos, del más antiguo al más reciente ([forma](#post-quotationsquotationidsend-document)): "Envíos del informe". Lo reciben los dos roles. Vacía si no tiene |
| `totals`               | Object                   |  No  | Totales, ver abajo                                                                                              |

`request` es el resumen de la solicitud que el prototipo muestra junto a la
cotización:

| Campo               | Tipo                     | Descripción                                                                          |
| ------------------- | ------------------------ | ------------------------------------------------------------------------------------ |
| `id`, `code`        | Integer, String          | Solicitud (`COT-120`)                                                                |
| `status`            | `QuotationRequestStatus` | Estado de la solicitud                                                               |
| `requestDate`       | String (fecha)           | Fecha de solicitud                                                                   |
| `customerReference` | String \| `null`         | N.º de pedido del cliente                                                            |
| `description`       | String                   | Descripción del trabajo                                                              |
| `manager`           | Object                   | Encargado cliente: `factoryId`, `id`, `firstName`, `lastName`                        |
| `factory`           | Object                   | Fábrica: `id`, `legalName`, `code` y `paymentTerms` (la condición de pago a sugerir) |
| `assignee`          | Object                   | EC asignado a la solicitud: `id`, `firstName`, `lastName`                            |

La documentación de la solicitud se pide con
[`GET /quotation-requests/{requestId}`](#get-quotation-requestsrequestid).

`totals`:

| Campo                   | Tipo             | Descripción                                                                                 |
| ----------------------- | ---------------- | ------------------------------------------------------------------------------------------- |
| `subtotal`              | Number           | "Subtotal sin descuentos": suma de los precios totales de los ítems **sin** descuentos      |
| `generalDiscountAmount` | Number           | "Descuento general": lo que resta el descuento general, sumado en todos los ítems           |
| `itemDiscountsAmount`   | Number           | "Descuentos por ítem": lo que restan los descuentos de los ítems, sumados                   |
| `discountTotal`         | Number           | "Total de descuentos": `subtotal − finalPrice`                                              |
| `finalPrice`            | Number           | Precio final: suma de los precios totales de los ítems con descuentos (RN25). `0` sin ítems |
| `downPaymentAmount`     | Number \| `null` | Monto de la seña (RN27); `null` si no hay seña                                              |

**Información según el rol (RN42, D-65).** El Encargado de Cotización recibe la
cotización completa, con el **desglose de costos** de cada ítem: material,
procesos propios, procesos tercerizados, pintura, repuestos y costos de lote, por
unidad y total. **El Encargado de Recepción no lo recibe:** para él, cada ítem
trae solo la pieza, la descripción, la cantidad, el plazo, los archivos
vinculados, el descuento y los precios, y los campos del desglose **no viajan en
la respuesta** (no llegan en `null`: no están). El detalle de cada caso está en
[3.13](#313-ítems-y-piezas). Datos generales, condiciones comerciales y totales
son iguales para los dos.

**Sobre la numeración:** el número de orden se asigna al crear la cotización: el
siguiente al último **asignado** en la solicitud, aunque esa cotización se haya
eliminado (HU-14, escenario 8). Dos creaciones simultáneas sobre la misma
solicitud reciben números distintos (escenario 9).

---

#### `POST /quotations`

Crea una cotización en `DRAFT` para una solicitud, con sus datos generales
(CU-14, pasos 1 a 6).

**Rol requerido:** `EC`.

**Cuerpo de la petición**

```json
{
	"requestId": 123,
	"currency": "ARS",
	"exchangeRate": 1385.5,
	"validityDays": 7,
	"notes": null
}
```

| Campo          | Tipo             | Requerido | Restricciones                                      |
| -------------- | ---------------- | :-------: | -------------------------------------------------- |
| `requestId`    | Integer          |    Sí     | Solicitud existente, en `PENDING` o `IN_QUOTATION` |
| `currency`     | `Currency`       |    Sí     | "Moneda"                                           |
| `exchangeRate` | Number           |    Sí     | "Valor del dólar". Mayor a 0, hasta dos decimales  |
| `validityDays` | Integer          |    Sí     | "Plazo de validez". Entero mayor a 0, hasta 365    |
| `notes`        | String \| `null` |    No     | "Observaciones". Hasta 1000 caracteres             |

**Lo que resuelve el cliente, no la API**

- **El valor del dólar propuesto** sale de [`GET /exchange-rate`](#get-exchange-rate)
  (HU-14, escenario 4). Si responde `502`, el campo queda vacío para que el EC lo
  ingrese (escenario 5): "No se pudo obtener el valor del dólar de la API
  externa: ingresalo manualmente."
- **El plazo de validez propuesto** (7 días hábiles) es un **valor fijo del
  frontend** (D-61). La API no lo expone ni lo impone.
- **El aviso de responsable distinto** (escenario 6): si el usuario de la sesión
  no es el `assignee` de la solicitud, el formulario avisa "La solicitud está
  asignada a Federico Paz. Si la cotizás vos, quedás como responsable de la
  cotización y la solicitud sigue asignada a Federico Paz."
- **Cancelar** antes de confirmar no llama a la API (escenario 12).

**Efectos**

- Se crea la cotización en `DRAFT`, sin ítems ni condiciones, con el usuario de
  la sesión como `responsible` y el número de orden siguiente (`COT-123-1`,
  `COT-123-2`, …).
- Si la solicitud estaba en `PENDING`, pasa a `IN_QUOTATION` (escenario 1); si ya
  estaba en `IN_QUOTATION`, sigue igual (escenario 7). La solicitud **sigue
  asignada** al mismo EC (escenario 6).
- Quedan en el historial la creación de la cotización (`null` → `DRAFT`) y, si
  lo hubo, el cambio de estado de la solicitud (Sprint 4, RN49).

**Respuestas**

**`201 Created`**: el recurso cotización. El prototipo abre la carga del borrador
y muestra "Cotización COT-123-1 creada en Borrador. La solicitud pasó a En
cotización."

**`400 Bad Request`**

`VALIDATION_ERROR` con `details` (escenario 11):

| Situación                         | `field`        | `message`                                                                      |
| --------------------------------- | -------------- | ------------------------------------------------------------------------------ |
| Falta la moneda                   | `currency`     | "Elegí la moneda de la cotización"                                             |
| Falta el valor del dólar          | `exchangeRate` | "Ingresá el valor del dólar"                                                   |
| Valor del dólar ≤ 0 o 3 decimales | `exchangeRate` | "El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)"   |
| Falta el plazo de validez         | `validityDays` | "Ingresá el plazo de validez"                                                  |
| Plazo no entero o ≤ 0             | `validityDays` | "El plazo de validez tiene que ser un número entero de días hábiles mayor a 0" |
| Solicitud inexistente             | `requestId`    | "No existe una solicitud con ese identificador."                               |

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN` (cualquier rol sin `EC`).

**`409 Conflict`**

La solicitud está en `CONCLUDED` o `DISMISSED` (escenario 10):

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "QUOTATION_REQUEST_CLOSED",
	"message": "La solicitud está cerrada: no admite nuevas cotizaciones.",
	"path": "/api/quotations",
	"timestamp": "2026-11-20T12:50:00.000Z"
}
```

---

#### `GET /quotations`

Consulta las cotizaciones (CU-15), **incluidos los borradores**, ordenadas por
fecha de solicitud de la más reciente a la más antigua; a igual fecha, por número
de solicitud y número de orden, descendentes.

**Rol requerido:** `ERP` o `EC`.

**Parámetros de consulta**

| Parámetro         | Tipo              | Requerido | Valor por defecto | Restricciones                                 | Descripción                                                                                                                                                                                                                                             |
| ----------------- | ----------------- | :-------: | ----------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page`            | Integer           |    No     | `1`               | Mayor o igual a `1`                           | Número de página                                                                                                                                                                                                                                        |
| `limit`           | Integer           |    No     | `20`              | Entre `1` y `100`                             | Cantidad máxima de elementos por página                                                                                                                                                                                                                 |
| `factoryId`       | Integer           |    No     | -                 | -                                             | "Fábrica": solo las cotizaciones de solicitudes de esa fábrica (escenario 3)                                                                                                                                                                            |
| `managerId`       | Integer           |    No     | -                 | Requiere `factoryId`                          | "Cliente": solo las de solicitudes de ese encargado (escenario 2). El encargado se identifica con `factoryId` + `managerId`                                                                                                                             |
| `drawing`         | String            |    No     | -                 | Hasta 60 caracteres                           | "N.º de plano o código interno": las que tienen al menos un ítem cuya pieza tiene un número de plano o un código interno que **contiene** el texto, en cualquier revisión o variante, sin distinguir mayúsculas, espacios ni guiones (escenarios 4 y 5) |
| `status`          | `QuotationStatus` |    No     | -                 | Estado válido                                 | "Estado" (escenario 6)                                                                                                                                                                                                                                  |
| `responsibleId`   | Integer           |    No     | -                 | -                                             | "Responsable": el usuario que creó la cotización, no el asignado a la solicitud (escenario 7)                                                                                                                                                           |
| `search`          | String            |    No     | -                 | Hasta 120 caracteres                          | "Descripción": la descripción del trabajo de la solicitud **contiene** el texto, sin distinguir mayúsculas ni acentos (escenario 8)                                                                                                                     |
| `requestDateFrom` | String (fecha)    |    No     | -                 | `AAAA-MM-DD`                                  | "Fecha de solicitud desde", inclusive (escenario 9)                                                                                                                                                                                                     |
| `requestDateTo`   | String (fecha)    |    No     | -                 | `AAAA-MM-DD`, no anterior a `requestDateFrom` | "Hasta", inclusive                                                                                                                                                                                                                                      |

Los filtros se combinan (escenario 11). Ejemplo:

```http
GET /api/quotations?factoryId=2&status=QUOTED&drawing=p45&requestDateFrom=2026-11-01&requestDateTo=2026-11-30
```

**Cómo lo usa el prototipo**

| Filtro                                          | Opciones                                                                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| "Cliente"                                       | Buscador con [`GET /managers?includeInactive=true&search=…`](#get-managers); envía `factoryId` y `managerId` del elegido |
| "Fábrica"                                       | [`GET /factories?includeInactive=true&limit=100`](#get-factories)                                                        |
| "Estado"                                        | Los cinco valores de `QuotationStatus`                                                                                   |
| "Responsable"                                   | [`GET /quotation-responsibles`](#get-quotation-responsibles)                                                             |
| "N.º de plano", "Descripción", "Desde", "Hasta" | Texto y fechas                                                                                                           |

Columnas: número, fábrica y encargado, fecha de solicitud, estado, responsable,
moneda, precio final y vencimiento (escenario 1). Sin resultados (escenario 12):
"No hay cotizaciones para esos filtros." con "Limpiar filtros".

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"id": 2,
			"code": "COT-120-1",
			"status": "QUOTED",
			"request": {
				"id": 120,
				"code": "COT-120",
				"requestDate": "2026-11-10",
				"description": "Bridas ciegas de 4\" para cabezal de pozo (plano P-450 rev. B) y tapas de inspección sin plano."
			},
			"manager": {
				"factoryId": "2",
				"id": "1",
				"firstName": "Martín",
				"lastName": "Pérez"
			},
			"factory": { "id": "2", "legalName": "OxyCAM", "code": "OXY" },
			"responsible": {
				"id": 7,
				"firstName": "Daniel",
				"lastName": "Castro"
			},
			"currency": "ARS",
			"itemCount": 1,
			"finalPrice": 218262,
			"expiresAt": "2026-11-26"
		},
		{
			"id": 3,
			"code": "COT-120-2",
			"status": "DRAFT",
			"request": {
				"id": 120,
				"code": "COT-120",
				"requestDate": "2026-11-10",
				"description": "Bridas ciegas de 4\" para cabezal de pozo (plano P-450 rev. B) y tapas de inspección sin plano."
			},
			"manager": {
				"factoryId": "2",
				"id": "1",
				"firstName": "Martín",
				"lastName": "Pérez"
			},
			"factory": { "id": "2", "legalName": "OxyCAM", "code": "OXY" },
			"responsible": {
				"id": 3,
				"firstName": "Federico",
				"lastName": "Paz"
			},
			"currency": "ARS",
			"itemCount": 1,
			"finalPrice": 66360,
			"expiresAt": null
		}
	],
	"total": 7,
	"page": 1,
	"limit": 20
}
```

`finalPrice` es `null` si la cotización no tiene ítems (el prototipo muestra "Sin
ítems"); en un borrador es el precio con lo cargado hasta el momento.

**`400 Bad Request`**

`VALIDATION_ERROR` sobre los parámetros. El rango de fechas invertido (escenario 10) no busca:

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los parámetros de consulta no son válidos.",
	"path": "/api/quotations?requestDateFrom=2026-11-30&requestDateTo=2026-11-15",
	"timestamp": "2026-11-20T12:50:00.000Z",
	"details": [
		{
			"field": "requestDateTo",
			"message": "El rango de fechas es inválido: la fecha «desde» es posterior a la fecha «hasta»."
		}
	]
}
```

`managerId` sin `factoryId` también es `VALIDATION_ERROR`.

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN` (escenario 17: el Jefe de
Taller y el resto de los roles sin `ERP` ni `EC`).

---

#### `GET /quotations/{quotationId}`

Obtiene una cotización (CU-15, escenario 13; CU-14, escenario 13; CU-16,
escenario 7; CU-17, la cotización base; CU-23, escenario 1).

**Rol requerido:** `ERP` o `EC`. El contenido de los ítems depende del rol (ver
[Información según el rol](#312-cotizaciones)).

**Cómo lo usa el prototipo**

- **Detalle en solo lectura** (los dos roles): datos generales, ítems con sus
  precios, condiciones comerciales, totales, estado, fechas, la solicitud, la
  orden de compra con sus órdenes de trabajo (si la tiene) y el "Historial"
  (`history`). Al EC, cada ítem tiene además "Desglose", con sus componentes en
  todos los niveles. En una cotización adjudicada, cada ítem dice "Adjudicado" o
  "No adjudicado" (`awarded`).
- **Acciones** según el rol y el estado:

    | Acción                         | Quién | Estados                                         | Endpoint                                                                                      |
    | ------------------------------ | ----- | ----------------------------------------------- | --------------------------------------------------------------------------------------------- |
    | "Retomar"                      | `EC`  | `DRAFT` (CU-15, escenarios 14 a 16)              | Ninguno: pasa a la carga del borrador                                                         |
    | "Generar informe"              | `EC`  | `QUOTED`, `EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED` | [`POST …/report`](#post-quotationsquotationidreport)                                     |
    | "Enviar informe" | `EC` | `QUOTED` vigente (CU-21) | [`POST …/send-document`](#post-quotationsquotationidsend-document) |
    | "Registrar orden de compra"    | `ERP` | `QUOTED` (CU-23, escenario 2)                   | [`POST …/purchase-order`](#post-quotationsquotationidpurchase-order)                          |
    | "Modificar"                    | `EC`  | `QUOTED`                                        | Ninguno: CU-18, "A futuro"                                                                    |

- **Avisos por estado:** "Borrador en carga: solo lo puede retomar un Encargado
  de Cotización." para el `ERP`; en `EXPIRED`, "La oferta venció el … sin
  adjudicarse. Es un estado final: si el cliente sigue interesado, se crea una
  nueva cotización de la misma solicitud."; en `AWARDED`, "El cliente aprobó
  todos los ítems. Estado final: la cotización ya no se modifica."; en
  `PARTIALLY_AWARDED`, "El cliente aprobó algunos ítems. Estado final: los ítems
  no adjudicados quedan sin adjudicar en forma definitiva."
- **Volver al historial de la pieza** (CU-16, escenario 7): si se abrió desde el
  historial, "Volver" regresa a él sin perder la consulta; es del cliente.

**Respuestas**

**`200 OK`**

Para un usuario con rol `EC`:

```json
{
	"id": 2,
	"code": "COT-120-1",
	"sequence": 1,
	"status": "QUOTED",
	"request": {
		"id": 120,
		"code": "COT-120",
		"status": "IN_QUOTATION",
		"requestDate": "2026-11-10",
		"customerReference": "OC-2026-125",
		"description": "Bridas ciegas de 4\" para cabezal de pozo (plano P-450 rev. B) y tapas de inspección sin plano.",
		"manager": {
			"factoryId": "2",
			"id": "1",
			"firstName": "Martín",
			"lastName": "Pérez"
		},
		"factory": {
			"id": "2",
			"legalName": "OxyCAM",
			"code": "OXY",
			"paymentTerms": "Cheque a 60 días"
		},
		"assignee": { "id": 3, "firstName": "Federico", "lastName": "Paz" }
	},
	"responsible": { "id": 7, "firstName": "Daniel", "lastName": "Castro" },
	"currency": "ARS",
	"exchangeRate": 1380,
	"validityDays": 10,
	"notes": null,
	"createdAt": "2026-11-11T13:05:00.000Z",
	"quotedAt": "2026-11-12",
	"expiresAt": "2026-11-26",
	"projectedExpiresAt": null,
	"items": [
		{
			"id": 2,
			"position": 1,
			"type": "SINGLE_PART",
			"part": {
				"id": 2,
				"drawingNumber": "P-450",
				"revision": "B",
				"variant": null,
				"internalCode": null,
				"name": "Brida ciega 4\"",
				"otherItemCount": 1
			},
			"description": "Brida ciega 4\" galvanizada",
			"quantity": 4,
			"deliveryDays": 20,
			"documents": [
				{
					"id": "a3e9d7c5-2b14-4f68-8e0a-7d9c1b3f5e21",
					"type": "DRAWING",
					"category": "TWO_D",
					"fileName": "P-450 rev B Brida ciega.pdf",
					"extension": "pdf",
					"sizeBytes": 972800,
					"status": "READY",
					"thumbnailUrl": "https://…/files/a3e9d7c5…/thumbnail.png?…",
					"hasPrintable": false,
					"partId": 2
				},
				{
					"id": "a3e9d7c5-2b14-4f68-8e0a-7d9c1b3f5e23",
					"type": "MODEL_3D",
					"category": "THREE_D",
					"fileName": "brida-p450.step",
					"extension": "step",
					"sizeBytes": 4403200,
					"status": "READY",
					"thumbnailUrl": "https://…/files/a3e9d7c5…/thumbnail.png?…",
					"hasPrintable": false,
					"partId": 2
				}
			],
			"material": {
				"materialId": 2,
				"name": "Acero",
				"quality": "1045",
				"presentation": "Chapa",
				"active": true,
				"unit": "KG",
				"supplier": { "id": 9, "legalName": "Hierros Ferreyra", "active": true },
				"quantity": 48,
				"unitPrice": 2900,
				"cost": 139200
			},
			"ownProcesses": [
				{
					"id": 1,
					"processTypeId": 2,
					"processTypeName": "Mecanizado Torno CNC",
					"description": "Torneado de caras y centrado",
					"hoursPerUnit": 1.5,
					"hourlyRate": 2547,
					"costPerUnit": 3820.5
				},
				{
					"id": 2,
					"processTypeId": 3,
					"processTypeName": "Fresado",
					"description": "Perforado de agujeros",
					"hoursPerUnit": 0.5,
					"hourlyRate": 1890,
					"costPerUnit": 945
				}
			],
			"outsourcedProcesses": [
				{
					"id": 1,
					"name": "Galvanizado",
					"description": "Galvanizado en caliente",
					"supplier": {
						"id": 12,
						"legalName": "Cromados San Vicente",
						"active": true
					},
					"totalCost": 60000
				}
			],
			"painting": null,
			"spareParts": [],
			"components": [],
			"costs": {
				"batchCost": 199200,
				"unitCost": 4765.5,
				"ownCost": 218262,
				"componentsCost": 0,
				"totalCost": 218262
			},
			"discount": null,
			"generalDiscountAmount": 0,
			"itemDiscountAmount": 0,
			"grossUnitPrice": 54565.5,
			"grossTotalPrice": 218262,
			"unitPrice": 54565.5,
			"totalPrice": 218262,
			"awarded": null,
			"agreedUnitPrice": null,
			"agreedTotalPrice": null,
			"workOrder": null
		}
	],
	"commercialConditions": {
		"paymentTerms": "Cheque a 60 días",
		"generalDiscount": null,
		"downPaymentPercentage": 30
	},
	"totals": {
		"subtotal": 218262,
		"generalDiscountAmount": 0,
		"itemDiscountsAmount": 0,
		"discountTotal": 0,
		"finalPrice": 218262,
		"downPaymentAmount": 65478.6
	},
	"purchaseOrder": null,
	"documentSends": [],
	"history": [
		{ "at": "2026-11-11T13:05:00.000Z", "from": null, "to": "DRAFT", "actor": "USER", "user": { "id": 7, "firstName": "Daniel", "lastName": "Castro" }, "reason": null },
		{ "at": "2026-11-12T16:30:00.000Z", "from": "DRAFT", "to": "QUOTED", "actor": "USER", "user": { "id": 7, "firstName": "Daniel", "lastName": "Castro" }, "reason": null }
	]
}
```

Una cotización adjudicada trae además `purchaseOrder` y, en cada ítem,
`awarded`, el precio pactado y su orden de trabajo: el ejemplo está en
[`POST …/purchase-order`](#post-quotationsquotationidpurchase-order).

Para un usuario con rol `ERP` (sin `EC`), el mismo ítem llega así:

```json
{
	"id": 2,
	"position": 1,
	"type": "SINGLE_PART",
	"part": {
		"id": 2,
		"drawingNumber": "P-450",
		"revision": "B",
		"variant": null,
		"internalCode": null,
		"name": "Brida ciega 4\"",
		"otherItemCount": 1
	},
	"description": "Brida ciega 4\" galvanizada",
	"quantity": 4,
	"deliveryDays": 20,
	"documents": [
		{
			"id": "a3e9d7c5-2b14-4f68-8e0a-7d9c1b3f5e21",
			"type": "DRAWING",
			"category": "TWO_D",
			"fileName": "P-450 rev B Brida ciega.pdf",
			"extension": "pdf",
			"sizeBytes": 972800,
			"status": "READY",
			"thumbnailUrl": "https://…/files/a3e9d7c5…/thumbnail.png?…",
			"hasPrintable": false,
			"partId": 2
		},
		{
			"id": "a3e9d7c5-2b14-4f68-8e0a-7d9c1b3f5e23",
			"type": "MODEL_3D",
			"category": "THREE_D",
			"fileName": "brida-p450.step",
			"extension": "step",
			"sizeBytes": 4403200,
			"status": "READY",
			"thumbnailUrl": "https://…/files/a3e9d7c5…/thumbnail.png?…",
			"hasPrintable": false,
			"partId": 2
		}
	],
	"components": [],
	"discount": null,
	"generalDiscountAmount": 0,
	"itemDiscountAmount": 0,
	"grossUnitPrice": 54565.5,
	"grossTotalPrice": 218262,
	"unitPrice": 54565.5,
	"totalPrice": 218262,
	"awarded": null,
	"agreedUnitPrice": null,
	"agreedTotalPrice": null,
	"workOrder": null
}
```

Un usuario con los dos roles recibe la versión del `EC`. `purchaseOrder` y
`history` son iguales para los dos roles.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`**.

**`404 Not Found`**: `QUOTATION_NOT_FOUND`.

---

#### `PATCH /quotations/{quotationId}`

Modifica los datos generales de un borrador (CU-14, A4; HU-14, escenario 14).

**Rol requerido:** `EC`.

**Cuerpo de la petición**

Cualquiera de `exchangeRate`, `validityDays` y `notes`, con las restricciones de
la creación. Tiene que llegar al menos uno.

- `currency` **no se modifica**: si llega, responde `400 VALIDATION_ERROR` ("La
  moneda no se puede modificar").

**Efectos**

- Se actualizan los datos sin crear otra cotización: el número no cambia.
- **No se registra en ningún historial** (RN32).
- Cambiar el valor del dólar **no recalcula** los costos ni los precios de los
  ítems: los importes se cargan en la moneda de la cotización y el valor del
  dólar es informativo (RN28).

**Respuestas**

**`200 OK`**: el recurso cotización. El prototipo muestra "Datos generales
actualizados. La cotización sigue siendo COT-123-1."

**`400`** `VALIDATION_ERROR` (también con el cuerpo vacío) o
`INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`**
`QUOTATION_NOT_FOUND`.

**`409 Conflict`**: `QUOTATION_NOT_DRAFT`, si no está en `DRAFT`:

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "QUOTATION_NOT_DRAFT",
	"message": "La cotización ya fue emitida: solo se modifica un borrador.",
	"path": "/api/quotations/2",
	"timestamp": "2026-11-20T12:55:00.000Z"
}
```

---

#### `DELETE /quotations/{quotationId}`

Elimina un borrador (CU-14, A10; HU-14, escenarios 16 a 18 y 24).

**Rol requerido:** `EC`.

**Efectos**

- La cotización deja de existir con sus ítems, sus condiciones comerciales y sus
  vínculos con los archivos de la solicitud (los archivos se conservan).
- Las piezas que solo figuraban en sus ítems **se eliminan** (RN47).
- **Su número no se reutiliza** (escenario 8).
- Si era la única cotización de la solicitud, la solicitud vuelve a `PENDING`
  (escenario 16); si no, sigue en `IN_QUOTATION` (escenario 17), salvo que todas
  las que quedan estén en un estado final con alguna adjudicada: entonces pasa a
  `CONCLUDED` (Sprint 4, transición T5).
- El historial de la cotización se va con ella, y sus entradas dejan de aparecer
  en el historial de la solicitud (D-126); el de la solicitud registra su propio
  cambio de estado, si lo hay.

La confirmación ("¿Seguro que querés eliminar el borrador COT-123-1? Se eliminan
también sus ítems y el número no se vuelve a usar.") es del cliente (escenario
18).

**Respuestas**

**`204 No Content`**: sin cuerpo.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`**
`QUOTATION_NOT_FOUND`.

**`409 Conflict`**: `QUOTATION_NOT_DRAFT`, si no está en `DRAFT` (escenario 24:
"solo se eliminan borradores").

---

#### `POST /quotations/{quotationId}/issue`

Emite un borrador: pasa a `QUOTED` (CU-14, pasos 13 a 15; HU-14, escenarios 19 a
23).

**Rol requerido:** `EC`.

**Cuerpo de la petición:** no requiere cuerpo.

**Efectos**

- `quotedAt` pasa a ser la **fecha del día** en Córdoba.
- Se conserva el `exchangeRate` cargado en el borrador.
- Se recalculan los precios de los ítems y el precio final con los datos
  vigentes (RN25), igual que al guardar.
- `expiresAt` = `quotedAt` + `validityDays` **días hábiles**: lunes a viernes, sin
  considerar feriados (un feriado que cae de lunes a viernes cuenta como hábil)
  (RN29, escenario 20). Ejemplo: emitida el viernes 20/11/2026 con 7 días
  hábiles, vence el martes 01/12/2026 (escenario 19).
- `status` pasa a `QUOTED`. Desde ahí corre el plazo de validez.
- Queda en `history` el cambio `DRAFT` → `QUOTED` con el usuario y la fecha y
  hora (Sprint 4, RN49).

El resumen previo ("Emitir cotización", con "Volver" y "Confirmar emisión") lo
arma el cliente con la cotización que ya tiene; si el EC no confirma, no llama a
la API (escenario 23).

**Respuestas**

**`200 OK`**: el recurso cotización, en `QUOTED`. El prototipo muestra "COT-123-1
emitida: pasó a Cotizado y vence el martes 01/12/2026."

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`**
`QUOTATION_NOT_FOUND`.

**`409 Conflict`**: `QUOTATION_NOT_DRAFT`.

**`422 Unprocessable Content`**

Sin ítems (escenario 21):

```json
{
	"statusCode": 422,
	"error": "Unprocessable Content",
	"code": "QUOTATION_WITHOUT_ITEMS",
	"message": "La cotización no tiene ítems. Agregá al menos uno para poder emitirla.",
	"path": "/api/quotations/1/issue",
	"timestamp": "2026-11-20T13:00:00.000Z"
}
```

Sin condición de pago (escenario 22):

```json
{
	"statusCode": 422,
	"error": "Unprocessable Content",
	"code": "PAYMENT_TERMS_REQUIRED",
	"message": "Registrá la condición de pago en las condiciones comerciales antes de emitir la cotización.",
	"path": "/api/quotations/1/issue",
	"timestamp": "2026-11-20T13:00:00.000Z"
}
```

Si faltan las dos cosas, responde `QUOTATION_WITHOUT_ITEMS`.

---

#### `POST /quotations/{quotationId}/report`

Genera el **informe de la cotización** en PDF, con el formato de Tornería Castro
y el nivel de detalle elegido (CU-20, DTC-8; RN30, RN42; `07-matriz-rbac.md` §3).

**Rol requerido:** `EC` (escenario 17).

**Estados admitidos:** `QUOTED`, `EXPIRED`, `AWARDED` y `PARTIALLY_AWARDED`; en
`DRAFT`, `409 QUOTATION_NOT_ISSUED` (escenario 14). Es lo que ofrece el
prototipo; RN31 lo limita a `Cotizado` (D-108, inconsistencia registrada).

**Cuerpo de la petición**

```json
{
	"components": "WITH_PRICE",
	"discounts": "ITEMIZED"
}
```

| Campo        | Tipo               | Requerido | Restricciones                                                                                                      |
| ------------ | ------------------ | :-------: | ------------------------------------------------------------------------------------------------------------------ |
| `components` | `ReportComponents` |    No     | Por defecto `NONE`. Solo cambia algo si la cotización tiene conjuntos o reparaciones con componentes                |
| `discounts`  | `ReportDiscounts`  |    Sí     | Con `components` en `WITH_PRICE`, tiene que ser `ITEMIZED` (escenario 9)                                            |

**La elección no se guarda** (escenario 5): cada pedido trae sus opciones y el
cliente las vuelve a pedir cada vez.

**Lo que resuelve el cliente, no la API**

- **El formulario "Generar informe"** (escenario 4): "Elegí el nivel de detalle
  del informe de COT-123-1. El informe nunca muestra costos internos: material,
  horas, costo hora, tercerizados ni proveedores." Muestra "Componentes de
  conjuntos y reparaciones" solo si la cotización tiene componentes, y deshabilita
  "Incluidos" con "Con precio": "No disponible con componentes con precio: esa
  opción exige descuentos discriminados."
- **La vista previa:** el prototipo muestra el PDF en una ventana con "Descargar
  PDF", "Imprimir" y "Cerrar"; las tres trabajan sobre `url`.

**Contenido del PDF** (escenarios 1 a 3 y 6 a 13; solo información al cliente,
nivel (a) de RN42)

- **Encabezado:** logo y datos de Tornería Castro; número de cotización, fecha de
  cotización (`quotedAt`) y vencimiento (`expiresAt`).
- **Datos:** cliente (fábrica) y "Atención" (encargado), solicitud y N.º de
  pedido, condición de pago, moneda y validez de la oferta en días hábiles.
- **Por ítem:** número, identificación de la pieza ("P-450 rev. B" o "OXY-0001")
  con su nombre (escenario 2), descripción, cantidad, plazo de entrega en días
  hábiles, precio unitario y precio total. El total de cada ítem es el precio
  unitario por la cantidad (escenario 13).
- **Componentes**, según `components`:
    - `NONE`: solo el ítem de primer nivel con su precio (escenario 6).
    - `DESCRIPTION`: cada componente, en todos los niveles, con su pieza, su
      descripción y su cantidad efectiva, sin importes; el precio del ítem no
      cambia (escenario 7).
    - `WITH_PRICE`: el costo total (`costs.totalCost`) de cada componente de
      **primer nivel**, una línea "Trabajos propios del conjunto" con
      `costs.ownCost` del ítem, sin desglose, y al final del ítem los descuentos
      discriminados y el total del ítem, que es la suma de las líneas
      (escenario 8: Eje 18.000, Carcasa 15.000, trabajos propios 6.000, total
      39.000).
- **Descuentos**, según `discounts`:
    - `ITEMIZED`: en el ítem con descuentos, "Importe" (`costs.totalCost`),
      "Descuento general 3 %" (`− generalDiscountAmount`), "Descuento del ítem
      10 %" (`− itemDiscountAmount`) y "Total del ítem"; al pie, "Subtotal" y
      "Descuentos" (escenario 10).
    - `INCLUDED`: solo el precio unitario y el total, ya con descuentos, sin
      nombrarlos (escenario 11).
- **Al pie:** precio final, seña con su porcentaje (si hay) y observaciones (si
  hay; escenario 3).
- **Nunca:** material, horas, costo hora, procesos tercerizados, repuestos,
  proveedores, costos de lote o por unidad, desvíos ni historial (escenario 12).
- **Moneda:** los importes van en la moneda de la cotización, con dos decimales
  (escenario 13).
- **Datos vigentes:** el informe se arma con la cotización como está al pedirlo
  (escenario 15).

Ejemplo de HU (escenarios 1, 10 y 11): ítem 1 con costo total 100.000 y cantidad
1; ítem 2 con 50.000 y cantidad 4; descuento general 3 %, descuento del ítem 1
10 %, seña 30 %:

| Línea                         | `ITEMIZED`                                    | `INCLUDED`              |
| ----------------------------- | --------------------------------------------- | ----------------------- |
| Ítem 1                        | 100.000,00 · − 3.000,00 · − 9.700,00 · **87.300,00** | 87.300,00 c/u · 87.300,00 |
| Ítem 2                        | 50.000,00 · − 1.500,00 · **48.500,00**        | 12.125,00 c/u · 48.500,00 |
| Precio final                  | **135.800,00**                                | **135.800,00**          |
| Seña 30 %                     | **40.740,00**                                 | **40.740,00**           |

**Efectos**

- El backend arma el PDF con el servicio de PDF y lo guarda en S3, asociado a la
  cotización, como un archivo de tipo `QUOTE_DOCUMENT` (D-128). **La cotización no cambia** (escenario 16).
- Cada pedido genera un PDF nuevo; no se reutiliza uno anterior.
- Generar el informe no se registra en el historial de la cotización.

**Respuestas**

**`200 OK`**

```json
{
	"fileName": "Cotización COT-125-1 - Tornería Castro.pdf",
	"url": "https://<bucket>.s3.amazonaws.com/reports/COT-125-1/…pdf?X-Amz-Expires=3600&X-Amz-Signature=…",
	"expiresAt": "2026-11-20T15:00:00.000Z"
}
```

| Campo       | Tipo              | Descripción                                                                         |
| ----------- | ----------------- | ----------------------------------------------------------------------------------- |
| `fileName`  | String            | Nombre del PDF: `Cotización <número> - Tornería Castro.pdf`                         |
| `url`       | String            | URL firmada del PDF, **vence en 1 hora** (como la vista de un archivo, D-84). Se ve en el navegador; para descargar, el cliente usa `fileName` |
| `expiresAt` | String (ISO 8601) | Vencimiento de la URL                                                               |

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`:

| Situación                                  | `field`      | `message`                                                                    |
| ------------------------------------------ | ------------ | ---------------------------------------------------------------------------- |
| Falta `discounts`                          | `discounts`  | "Elegí cómo mostrar los descuentos"                                          |
| `WITH_PRICE` con `INCLUDED` (escenario 9)  | `discounts`  | "Con componentes con precio, los descuentos tienen que ir discriminados"     |
| Valor fuera del enumerado                  | el campo     | "Elegí una de las opciones"                                                  |

También `INVALID_PATH_PARAMETER` si `quotationId` no es un entero.

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN` (cualquier rol sin `EC`;
escenario 17).

**`404 Not Found`**: `QUOTATION_NOT_FOUND`.

**`409 Conflict`**: `QUOTATION_NOT_ISSUED`, si está en `DRAFT` (escenario 14):
"La cotización está en borrador: emitila para generar el informe."

**`502 Bad Gateway`**: `REPORT_GENERATION_FAILED`, si el servicio de PDF no pudo
generarlo (escenario 16): "No se pudo generar el PDF del informe. No se guardó
ningún cambio: intentá de nuevo." El cliente ofrece reintentar.

---

#### `GET /quotations/{quotationId}/send-document/options`

**Sprint 5.** Lo que hace falta para preparar el envío del informe: los canales
disponibles, el destinatario de cada uno y los textos propuestos (CU-21, DTC-9,
escenarios 2, 3, 6, 7 y 14).

**Rol requerido:** `EC`.

**Estados admitidos:** los mismos que
[`POST …/send-document`](#post-quotationsquotationidsend-document).

**Parámetros de consulta:** no requiere.

**Respuestas**

**`200 OK`**

```json
{
	"hasComponents": true,
	"channels": [
		{
			"channel": "EMAIL",
			"available": true,
			"recipient": "compras@fabrica.com",
			"recipientProblem": null
		},
		{
			"channel": "WHATSAPP",
			"available": false,
			"recipient": null,
			"recipientProblem": "MISSING"
		}
	],
	"email": {
		"subject": "4500012345",
		"body": "Hola Laura, ¿cómo estás?\n\nTe adjuntamos la cotización COT-123-1 de Tornería Castro. La oferta es válida hasta el 28/12/2026.\n\nQuedamos a disposición por cualquier consulta.\n\nSaludos,\nDaniel Castro\nTornería Castro S.R.L."
	},
	"whatsapp": {
		"message": "Hola Laura, te enviamos la cotización COT-123-1 de Tornería Castro (válida hasta el 28/12/2026)."
	}
}
```

| Campo                         | Tipo                       | Nulo | Descripción                                                                                                                       |
| ----------------------------- | -------------------------- | :--: | --------------------------------------------------------------------------------------------------------------------------------- |
| `hasComponents`               | Boolean                    |  No  | `true` si algún ítem tiene componentes: el cliente pregunta cómo mostrarlos solo en ese caso                                       |
| `channels`                    | Object[]                   |  No  | Siempre los dos canales, `EMAIL` primero                                                                                          |
| `channels[].channel`          | `SendChannel`              |  No  | Canal                                                                                                                             |
| `channels[].available`        | Boolean                    |  No  | `false` si el servidor no tiene ese canal configurado (escenario 14). No depende del destinatario                                 |
| `channels[].recipient`        | String \| `null`           |  Sí  | Correo o teléfono del encargado de la solicitud, tal como está cargado. `null` si no tiene                                        |
| `channels[].recipientProblem` | `RecipientProblem` \| `null` | Sí | Por qué no se le puede enviar por ese canal (escenario 7); `null` si el dato sirve                                                |
| `email.subject`               | String                     |  No  | Asunto propuesto: el N.º de pedido del cliente (`customerReference`) o, si no tiene, `Cotización COT-123-1` (escenarios 2 y 3)    |
| `email.body`                  | String                     |  No  | Mensaje propuesto, con el número, el vencimiento y el nombre del usuario de la sesión. Los saltos de línea van como `\n`          |
| `whatsapp.message`            | String                     |  No  | Mensaje predeterminado. Es informativo: **no se edita ni se envía** en el cuerpo del `POST` (escenario 6)                         |

**Destinatario válido** (D-132): el correo, si tiene formato de correo; el
teléfono, si tiene entre 8 y 15 dígitos sin contar espacios, guiones, paréntesis
ni el `+`. Que el número tenga WhatsApp solo se sabe al enviar.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** (cualquier rol sin
`EC`; escenario 16) · **`404`** `QUOTATION_NOT_FOUND` · **`409`**
`QUOTATION_NOT_QUOTED` o `QUOTATION_EXPIRED`, como en el `POST`.

---

#### `POST /quotations/{quotationId}/send-document`

**Sprint 5.** Genera el informe de la cotización en PDF y lo **envía al encargado
cliente** por correo o por WhatsApp (CU-21, DTC-9; RN30, RN42).

**Rol requerido:** `EC` (escenario 16).

**Estados admitidos:** solo `QUOTED` con `expiresAt` igual o posterior a la fecha
del día (escenario 8). Es más estricto que
[`POST …/report`](#post-quotationsquotationidreport): un informe vencido se puede
generar, pero no enviar.

**Cuerpo de la petición**

Por correo:

```json
{
	"channel": "EMAIL",
	"components": "NONE",
	"discounts": "ITEMIZED",
	"subject": "4500012345",
	"body": "Hola Laura, ¿cómo estás?\n\nTe adjuntamos la cotización COT-123-1 de Tornería Castro."
}
```

Por WhatsApp:

```json
{
	"channel": "WHATSAPP",
	"components": "NONE",
	"discounts": "INCLUDED"
}
```

| Campo        | Tipo               | Requerido          | Restricciones                                                                                     |
| ------------ | ------------------ | :----------------: | ------------------------------------------------------------------------------------------------- |
| `channel`    | `SendChannel`      |         Sí         | "Canal"                                                                                           |
| `components` | `ReportComponents` |         No         | Igual que en `POST …/report`: por defecto `NONE` (escenario 5)                                    |
| `discounts`  | `ReportDiscounts`  |         Sí         | Con `components` en `WITH_PRICE`, tiene que ser `ITEMIZED`                                        |
| `subject`    | String             | Solo con `EMAIL`   | "Asunto". No vacío. Hasta 200 caracteres, sin saltos de línea. Con `WHATSAPP` no se acepta        |
| `body`       | String             | Solo con `EMAIL`   | "Mensaje". No vacío. Texto plano de hasta 5000 caracteres. Con `WHATSAPP` no se acepta            |

**El destinatario no se envía:** la API usa el correo o el teléfono que el
encargado tiene cargado en ese momento. Para cambiarlo, se corrige en Encargados.

**Lo que resuelve el cliente, no la API**

- El asunto y el mensaje propuestos salen de
  [`GET …/send-document/options`](#get-quotationsquotationidsend-documentoptions);
  la API no los completa si llegan vacíos.
- Si el envío falla, el cliente conserva lo que se escribió y ofrece reintentar
  (escenario 9). "Cancelar" no llama a la API (escenario 15).

**Efectos**

1. Se genera el PDF como en [`POST …/report`](#post-quotationsquotationidreport),
   con los datos vigentes, y queda guardado como `QUOTE_DOCUMENT` (D-128).
2. Se envía desde la cuenta institucional, como adjunto del correo o documento de
   WhatsApp (escenarios 1 y 6).
3. Se registra el envío con canal, destinatario, opciones del informe, asunto (si
   es correo), fecha y hora, usuario y resultado (escenario 11). **También se
   registra si falla**, con `result` `FAILED` (escenario 9; D-131).
4. **La cotización no cambia**: ni su estado, ni sus precios, ni su vencimiento, ni
   su `history` (escenario 13).

Cada pedido es un envío nuevo: un reenvío agrega un registro y no modifica el
anterior (escenario 12). El cuerpo del mensaje no se guarda.

**Tiempo de respuesta** (escenario 10): la API responde en **30 segundos** como
máximo. Si el servicio no contestó en ese plazo, el intento queda como `FAILED`.

**Respuestas**

**`201 Created`**: el registro del envío.

```json
{
	"id": 8,
	"channel": "EMAIL",
	"recipient": "compras@fabrica.com",
	"components": "NONE",
	"discounts": "ITEMIZED",
	"subject": "4500012345",
	"at": "2026-12-14T15:30:00.000Z",
	"user": { "id": 7, "firstName": "Daniel", "lastName": "Castro" },
	"result": "SENT"
}
```

Es un elemento de `documentSends` ([recurso cotización](#312-cotizaciones)):

| Campo        | Tipo               | Nulo | Descripción                                                                                      |
| ------------ | ------------------ | :--: | ------------------------------------------------------------------------------------------------ |
| `id`         | Integer            |  No  | Identificador único                                                                              |
| `channel`    | `SendChannel`      |  No  | Canal                                                                                            |
| `recipient`  | String             |  No  | Correo o teléfono al que se envió. Es una copia: no cambia si después se modifica al encargado   |
| `components` | `ReportComponents` |  No  | Opción elegida                                                                                   |
| `discounts`  | `ReportDiscounts`  |  No  | Opción elegida                                                                                   |
| `subject`    | String \| `null`   |  Sí  | Asunto, si fue por correo; `null` por WhatsApp                                                   |
| `at`         | String (ISO 8601)  |  No  | Fecha y hora del intento                                                                         |
| `user`       | Object             |  No  | Quién lo envió: `id`, `firstName` y `lastName`                                                   |
| `result`     | `SendResult`       |  No  | `SENT` o `FAILED`                                                                                |

`SENT` significa que el servicio aceptó el envío; el sistema no sigue si el
cliente lo recibió o lo leyó.

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`:

| Situación                                      | `field`      | `message`                                                                |
| ---------------------------------------------- | ------------ | ------------------------------------------------------------------------ |
| Falta el canal o no es del enumerado           | `channel`    | "Elegí el canal"                                                         |
| `components` fuera del enumerado               | `components` | "Elegí una de las opciones"                                              |
| Falta `discounts` o no es del enumerado        | `discounts`  | "Elegí cómo mostrar los descuentos"                                      |
| `WITH_PRICE` con `INCLUDED`                    | `discounts`  | "Con componentes con precio, los descuentos tienen que ir discriminados" |
| Asunto vacío, por correo (escenario 4)         | `subject`    | "Escribí el asunto"                                                      |
| Mensaje vacío, por correo (escenario 4)        | `body`       | "Escribí el mensaje"                                                     |
| Asunto o mensaje más largo que su máximo (N)   | el campo     | "Hasta N caracteres"                                                     |
| `subject` o `body` con `WHATSAPP`              | el campo     | "El mensaje de WhatsApp no se puede modificar"                           |

También `INVALID_PATH_PARAMETER`.

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN`.

**`404 Not Found`**: `QUOTATION_NOT_FOUND`.

**`409 Conflict`**

- `QUOTATION_NOT_QUOTED`: no está en `QUOTED`. "Solo se envía el informe de una
  cotización Cotizado."
- `QUOTATION_EXPIRED`: está en `QUOTED` pero su `expiresAt` ya pasó. "La oferta
  venció el 28/12/2026: no se puede enviar."

**`422 Unprocessable Content`** (no se envía ni se registra nada)

| `code`                    | Situación                                                | `message`                                                             |
| ------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------- |
| `SEND_CHANNEL_UNAVAILABLE` | El canal no está configurado (escenario 14)             | "WhatsApp no está disponible: usá el correo" o "El correo no está disponible: usá WhatsApp" |
| `RECIPIENT_NOT_AVAILABLE` | El encargado no tiene correo (escenario 7)               | "El encargado no tiene correo: cargalo en Encargados"                 |
| `RECIPIENT_NOT_AVAILABLE` | Su correo no es válido                                   | "El correo del encargado no es válido: corregilo en Encargados"       |
| `RECIPIENT_NOT_AVAILABLE` | El encargado no tiene teléfono                           | "El encargado no tiene teléfono: cargalo en Encargados"               |
| `RECIPIENT_NOT_AVAILABLE` | Su teléfono no es válido                                 | "El teléfono del encargado no es válido: corregilo en Encargados"     |

**`502 Bad Gateway`**

- `REPORT_GENERATION_FAILED`: no se pudo generar el PDF. No llegó a haber un envío:
  **no se registra** ningún intento.
- `DOCUMENT_SEND_FAILED`: el servicio no respondió o rechazó el envío (escenario
  9). El intento **quedó registrado** y viene en `documentSend`:

```json
{
	"statusCode": 502,
	"error": "Bad Gateway",
	"code": "DOCUMENT_SEND_FAILED",
	"message": "El servidor de correo no respondió y el informe no se envió. Podés reintentar.",
	"path": "/api/quotations/31/send-document",
	"timestamp": "2026-12-14T15:30:20.000Z",
	"documentSend": {
		"id": 9,
		"channel": "EMAIL",
		"recipient": "compras@fabrica.com",
		"components": "NONE",
		"discounts": "ITEMIZED",
		"subject": "4500012345",
		"at": "2026-12-14T15:30:00.000Z",
		"user": { "id": 7, "firstName": "Daniel", "lastName": "Castro" },
		"result": "FAILED"
	}
}
```

Por WhatsApp, el mensaje dice "El servicio de WhatsApp no respondió…".

**Orden de las validaciones:** `401` · `403` → `400` → `404` →
`QUOTATION_NOT_QUOTED` → `QUOTATION_EXPIRED` → `SEND_CHANNEL_UNAVAILABLE` →
`RECIPIENT_NOT_AVAILABLE` → `502`.

---

#### `GET /quotation-responsibles`

Devuelve los **nombres** de los usuarios que son responsables de al menos una
cotización, para el filtro "Responsable" de la consulta (HU-15, escenario 7).

**Rol requerido:** `ERP` o `EC` (D-66).

**Parámetros de consulta:** no requiere. La lista **no se pagina**.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{ "id": 7, "firstName": "Daniel", "lastName": "Castro" },
		{ "id": 3, "firstName": "Federico", "lastName": "Paz" }
	]
}
```

Incluye a los usuarios que hoy están dados de baja o ya no tienen el rol `EC`,
si crearon alguna cotización: el filtro tiene que poder encontrarlas. Ordenados
por nombre y apellido.

**`401`** · **`403`**.

---

### 3.13 Ítems y piezas

**Autenticación requerida:** Sí.
**Rol requerido:** `EC`. La lectura de los ítems viene dentro de
[`GET /quotations/{quotationId}`](#get-quotationsquotationid), también para el `ERP`.

Cada ítem de una cotización es una pieza a fabricar, con su cantidad, su plazo de
entrega y sus costos: material, procesos propios, procesos tercerizados, pintura
y repuestos (CU-14.1, RN06, RN07, RN12 a RN25, RN47). Desde el Sprint 4 un ítem
puede ser una **pieza individual**, un **conjunto** o una **reparación**; los dos
últimos tienen **componentes**, que son ítems hijos en cualquier nivel de
profundidad (CU-14.2, RN10, RN11, RN46).

**Vocabulario (Sprint 4).** En este contrato, **componente** es un ítem hijo de un
conjunto o una reparación, como en CU-14.2 y el prototipo. Lo que el contrato del
Sprint 3 llamaba "componentes" del ítem (material, procesos propios,
tercerizados, pintura y repuestos) se llama ahora **partidas de costo**.

Los ítems se cargan, modifican y eliminan **solo en una cotización en `DRAFT`**.
Un conjunto se registra **entero, con todos sus componentes, en un solo pedido**
(D-106): el prototipo carga los componentes dentro de la carga del conjunto y
recién al confirmar el conjunto llama a la API, así que cancelar un componente o
el conjunto no registra nada (CU-14.2, escenarios 10 y 16).

Esta sección incluye también el historial de cotizaciones de una pieza (CU-16) y
la carga de un ítem a partir de una cotización anterior (CU-17).

#### La pieza

Una pieza pertenece a una fábrica y se identifica por su **número de plano, su
revisión y su variante**, o por su **código interno** si no tiene plano (RN06,
RN07). La pieza **no se registra sola**: se registra junto con el primer ítem
que la usa, y se elimina con el último ítem que la usaba (RN47).

El recurso pieza:

| Campo                  | Tipo             | Nulo | Descripción                                                                                                                                                                                                                                                                                                                                        |
| ---------------------- | ---------------- | :--: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                   | Integer          |  No  | Identificador único                                                                                                                                                                                                                                                                                                                                |
| `drawingNumber`        | String \| `null` |  Sí  | Número de plano, tal como se ingresó (`P-450`). `null` en una pieza sin plano                                                                                                                                                                                                                                                                      |
| `revision`             | String \| `null` |  Sí  | Revisión, en el formato del plano (`A`, `B`, `1.2`). `null` si el plano no la indica                                                                                                                                                                                                                                                               |
| `variant`              | String \| `null` |  Sí  | En qué se diferencia de la otra pieza con el mismo plano y revisión. `null` si no es variante                                                                                                                                                                                                                                                      |
| `internalCode`         | String \| `null` |  Sí  | Código interno de una pieza sin plano: código de la fábrica + correlativo de 4 dígitos por fábrica (`OXY-0001`). `null` si tiene plano                                                                                                                                                                                                             |
| `name`                 | String           |  No  | "Nombre de la pieza" (`Brida ciega 4"`)                                                                                                                                                                                                                                                                                                            |
| `issuedQuotationCount` | Integer          |  No  | Solo en las búsquedas de piezas: cantidad de cotizaciones **emitidas** con algún ítem de esta pieza, en cualquier estado distinto de `DRAFT` (`QUOTED`, `EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED`). Los borradores no cuentan (HU-14.1, escenarios 5 y 6)                                                                                          |
| `otherItemCount`       | Integer          |  No  | Solo en la pieza de un ítem (`items[].part`): cantidad de **otros** ítems con esta pieza, de esta o de otra cotización y en cualquier estado, borradores incluidos. `0` quiere decir que, si se elimina el ítem, la pieza también se elimina (RN47; HU-14.1, escenarios 99 y 100). Es lo que usa el cliente para la confirmación de la baja (D-97) |

**Comparación de números de plano:** se pasan a minúsculas y se quitan los
acentos, los espacios y los guiones: "p450", "P 450" y "P-450 " son el mismo
plano (escenario 4). La revisión y la variante se comparan igual. Lo usan la
búsqueda de piezas, la unicidad de la pieza y el filtro `drawing` de
[`GET /quotations`](#get-quotations).

**Unicidad:** dentro de una fábrica no se repiten plano + revisión + variante, ni
el código interno. Un mismo plano de **otra fábrica** es otra pieza
(escenario 10).

**Foto de la pieza sin plano:** HU-14.1 (escenario 11) muestra la foto de las
piezas sin plano. De dónde sale está pendiente de definir (punto abierto P-02):
en este contrato la pieza no tiene foto.

---

#### `GET /factories/{factoryId}/parts`

Busca las piezas de una fábrica con un número de plano (HU-14.1, escenarios 4 a
10). Es el paso "Pieza" de la carga del ítem: el cliente usa la fábrica de la
solicitud (`request.factory.id` de la cotización).

**Rol requerido:** `EC`.

**Parámetros de consulta**

| Parámetro       | Tipo   | Requerido | Restricciones       | Descripción                                                      |
| --------------- | ------ | :-------: | ------------------- | ---------------------------------------------------------------- |
| `drawingNumber` | String |    Sí     | Hasta 60 caracteres | Número de plano, con la comparación de arriba                    |
| `revision`      | String |    No     | Hasta 20 caracteres | Revisión. Sin el parámetro, o vacío, busca la pieza sin revisión |

**Respuestas**

**`200 OK`**

```json
{
	"exactMatches": [
		{
			"id": 2,
			"drawingNumber": "P-450",
			"revision": "B",
			"variant": null,
			"internalCode": null,
			"name": "Brida ciega 4\"",
			"issuedQuotationCount": 2
		}
	],
	"otherVersions": [
		{
			"id": 1,
			"drawingNumber": "P-450",
			"revision": "A",
			"variant": null,
			"internalCode": null,
			"name": "Brida ciega 4\"",
			"issuedQuotationCount": 1
		}
	]
}
```

| Campo           | Descripción                                                        |
| --------------- | ------------------------------------------------------------------ |
| `exactMatches`  | Piezas con ese plano **y esa revisión** (la pieza y sus variantes) |
| `otherVersions` | Piezas con ese plano y **otra revisión**                           |

Cómo decide el cliente, con el `mode` que después envía en el alta del ítem
([`PartMode`](#partmode)):

| Resultado                 | Pantalla                                                                                                           | `mode` posible             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| Las dos listas vacías     | "Pieza nueva": pide el nombre                                                                                      | `NEW`                      |
| `exactMatches` con piezas | Muestra cada una con su nombre y "2 cotizaciones emitidas anteriores"; el EC confirma una o elige "variante nueva" | `EXISTING` o `NEW_VARIANT` |
| Solo `otherVersions`      | Muestra las revisiones y variantes existentes; el EC confirma "revisión nueva"                                     | `NEW_REVISION`             |

**`400`** `VALIDATION_ERROR` (falta `drawingNumber`) o `INVALID_PATH_PARAMETER`
· **`401`** · **`403`** · **`404`** `FACTORY_NOT_FOUND`.

---

#### `GET /factories/{factoryId}/parts/without-drawing`

Lista las piezas sin plano de una fábrica (HU-14.1, escenarios 11 y 12).

**Rol requerido:** `EC`.

**Parámetros de consulta:** no requiere. La lista **no se pagina**.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"id": 4,
			"drawingNumber": null,
			"revision": null,
			"variant": null,
			"internalCode": "OXY-0001",
			"name": "Buje de bronce",
			"issuedQuotationCount": 1
		},
		{
			"id": 5,
			"drawingNumber": null,
			"revision": null,
			"variant": null,
			"internalCode": "OXY-0002",
			"name": "Tapa de inspección",
			"issuedQuotationCount": 0
		}
	],
	"nextInternalCode": "OXY-0003"
}
```

`items` va ordenada por código interno. `nextInternalCode` es el código que
recibiría una pieza sin plano nueva **si se registrara ahora**: el prototipo lo
muestra en "Pieza nueva sin plano". Es informativo: el código definitivo se asigna
al confirmar el ítem y puede ser otro si en el medio se registró otra pieza sin
plano de la fábrica.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`**
`FACTORY_NOT_FOUND`.

---

#### `GET /factories/{factoryId}/parts/history`

**Sprint 4.** Historial de cotizaciones de un número de plano (o de un código
interno) en una fábrica, con todas sus revisiones y variantes agrupadas por pieza
(CU-16, DTC-4; RN08). Desde ahí el EC elige una cotización para usarla como base
del ítem que está cargando (CU-17).

**Rol requerido:** `EC` (escenario 15).

**Parámetros de consulta**

| Parámetro | Tipo   | Requerido | Restricciones       | Descripción                                                                                                                                                   |
| --------- | ------ | :-------: | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `drawing` | String |    Sí     | Hasta 60 caracteres | Número de plano **o** código interno, comparado **completo** (no parcial) con la [comparación de planos](#la-pieza): "p450", "P 450" y "P-450 " traen lo mismo (escenario 9) |

Busca las piezas **de esa fábrica** (escenario 10) cuyo número de plano es el
buscado, en cualquier revisión y variante, o, si no tienen plano, cuyo código
interno es el buscado (escenario 11). El cliente usa la fábrica de la solicitud
de la cotización que se está cargando.

**Qué cotizaciones trae** (escenario 6; CU-17, escenario 8): las **emitidas**
(`QUOTED`, `EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED`), vigentes o no, adjudicadas
o no, con algún ítem **de primer nivel o componente** de esa pieza. Los
borradores no aparecen.

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"part": {
				"id": 1,
				"drawingNumber": "P-450",
				"revision": "A",
				"variant": null,
				"internalCode": null,
				"name": "Brida ciega 4\""
			},
			"quotations": [
				{
					"quotationId": 9,
					"quotationCode": "COT-120-1",
					"quotationStatus": "EXPIRED",
					"quotedAt": "2026-11-12",
					"currency": "ARS",
					"exchangeRate": 1380,
					"itemId": 21,
					"itemPosition": 1,
					"isComponent": false,
					"quantity": 4,
					"unitPrice": 54565.5,
					"awarded": false,
					"costDeviation": null,
					"notes": null,
					"workOrderId": null
				},
				{
					"quotationId": 4,
					"quotationCode": "COT-98-2",
					"quotationStatus": "AWARDED",
					"quotedAt": "2026-09-30",
					"currency": "USD",
					"exchangeRate": 1350,
					"itemId": 11,
					"itemPosition": 2,
					"isComponent": false,
					"quantity": 10,
					"unitPrice": 41.2,
					"awarded": true,
					"costDeviation": { "amount": 38.5, "percentage": 9.34, "currency": "USD", "partial": false },
					"notes": "Precio especial por volumen.",
					"workOrderId": 33
				}
			]
		},
		{
			"part": {
				"id": 2,
				"drawingNumber": "P-450",
				"revision": "B",
				"variant": "con chaveta",
				"internalCode": null,
				"name": "Brida ciega 4\" con chaveta"
			},
			"quotations": []
		}
	]
}
```

- `items` trae un grupo por pieza (escenario 2), ordenado por revisión y
  variante; dentro de cada grupo, `quotations` va de la más reciente a la más
  antigua por `quotedAt` (escenario 2). Una pieza sin cotizaciones emitidas viene
  con `quotations` vacía. La lista **no se pagina**. Las piezas sin revisión o sin
  variante van primero y los números se ordenan por su valor (`2` antes que `10`); a
  igual `quotedAt`, primero la solicitud de número más alto, después la cotización de
  orden más alto y después la posición del ítem (D-150).
- Cada cotización trae (escenario 3): fecha de cotización, número, si el ítem fue
  adjudicado (escenario 4), valor del dólar de ese momento, observaciones y,
  además, la moneda, la cantidad y el precio unitario del ítem, que el prototipo
  muestra ("$ 54.565,50 c/u · 4 u.").
- `awarded`: `true` si el ítem (o el conjunto que lo contiene) fue adjudicado;
  `false` en cualquier otro caso, también en una vencida o todavía vigente.
- `costDeviation`: el desvío económico total del trabajo, **solo si se realizó**
  (escenario 5): `amount` (importe, en la moneda de la cotización), `percentage`
  (sobre el costo cotizado), `currency` y `partial` (`true` si falta el costo real de
  alguna contratación), con los valores de `deviations.total`
  ([los desvíos](#los-desvíos)). `null` ("Sin desvío") si no se adjudicó, si la OT
  todavía no finalizó o si la fila es de un componente (D-143).
- `workOrderId`: la orden de trabajo del ítem, si se adjudicó; `null` si no
  (escenario 8). Con ese `id`, el `EC` consulta la **hoja de ruta** en
  [`GET /work-orders/{workOrderId}/route-sheet`](#get-work-ordersworkorderidroute-sheet)
  (Sprint 5; D-139); si responde `ROUTE_SHEET_NOT_AVAILABLE`, el trabajo todavía no
  la tiene.
- `isComponent`: `true` si la pieza aparece como componente de un conjunto; en
  ese caso `itemId` es el del componente (D-150),
  `quantity` es su cantidad efectiva y `unitPrice` es `null` (los
  componentes no tienen precio).
- Sin piezas para ese plano en la fábrica, `items` vacío. El cliente muestra "No
  hay cotizaciones anteriores de P-450 en OxyCAM." cuando `items` está vacío o
  ningún grupo tiene cotizaciones (escenario 12).

**Cómo lo usa el prototipo**

- **"Consultar historial"** (escenario 1): un botón en la fila de "N.º de plano"
  y "Revisión" del paso "Pieza" de la carga del ítem, habilitado cuando hay
  plano escrito o una pieza sin plano elegida, con la línea "Historial: 2
  cotizaciones emitidas de P-450 en OxyCAM". Lo cargado del ítem queda en el
  cliente.
- Cada fila del historial tiene **"Ver"** (abre
  [`GET /quotations/{quotationId}`](#get-quotationsquotationid) en solo lectura,
  con "Volver" al historial; escenario 7), **"Hoja de ruta"** (si hay `workOrderId`) y
  **"Usar como base"** (CU-17, [abajo](#ítem-a-partir-de-una-cotización-anterior)).
- **"Volver a la carga del ítem"** (escenario 14) vuelve al paso en que estaba,
  con lo ya ingresado; es del cliente.

**`400`** `VALIDATION_ERROR` (falta `drawing`, tiene solo
espacios o guiones, o pasa de 60 caracteres) o
`INVALID_PATH_PARAMETER` · **`401`** · **`403`** (cualquier rol sin `EC`; el
Jefe de Taller, escenario 15) · **`404`** `FACTORY_NOT_FOUND`.

---

#### Ítem a partir de una cotización anterior

**Sprint 4** (CU-17, DTC-5; RN08). Usar una cotización anterior como base es una
**precarga del cliente**: no tiene endpoint propio (D-105).

1. El EC elige "Usar como base" en el historial de la pieza
   ([`GET …/parts/history`](#get-factoriesfactoryidpartshistory)), que solo
   ofrece cotizaciones emitidas de la misma fábrica (escenario 8).
2. El cliente pide la cotización base con
   [`GET /quotations/{quotationId}`](#get-quotationsquotationid) (como `EC`, con el
   desglose) y copia del ítem elegido el material, los procesos propios, los
   tercerizados, la pintura, los repuestos y los componentes en todos los
   niveles con su cantidad por conjunto (escenarios 1 y 3), **con los importes
   tal como se cotizaron** (escenario 4), sin actualizarlos con el catálogo.
3. El EC revisa y modifica lo precargado y confirma: el cliente envía un
   [`POST /quotations/{quotationId}/items`](#post-quotationsquotationiditems)
   normal, con la pieza que **se está cotizando** (escenario 2) y la cantidad y
   el plazo que el EC ingresa (no se copian; escenario 5).

Consecuencias:

- La cotización base **no cambia** (escenario 6) y el ítem nuevo no queda
  vinculado a ella: es un ítem como cualquier otro.
- Se copian **los importes cotizados**, nunca costos reales, compras ni desvíos
  (escenario 7): el recurso cotización no los tiene.
- **Material o proveedor dado de baja** (escenario 12): el ítem de la base trae
  `material.active` y `supplier.active` en cada partida. Si alguno es `false`, el
  cliente lo señala ("Material: el proveedor Galvanizados Cuyo S.R.L. fue dado de
  baja.") y pide elegir otro; si llega igual, la API responde `400` sobre ese
  campo, como con cualquier proveedor dado de baja.
- **Otra moneda** (escenario 13): la base trae `currency` y `exchangeRate`; el
  cliente avisa que los importes no están convertidos.
- **Avisos**: "Los importes precargados se cotizaron el …: revisalos." y, al
  ingresar la cantidad, que revise los costos de lote (escenarios 4 y 5); son del
  cliente.
- **"Quitar la base"** o cancelar el ítem (escenarios 10 y 11) no llaman a la
  API: no se registra nada.

Ejemplo (escenario 5): la base es de 5 ejes con costos de lote de 15.000 y de
10.000 por unidad; el ítem nuevo, de 10 unidades, cuesta 15.000 + 10 × 10.000 =
**115.000**.

---

#### El recurso ítem

Viene en `items` de la cotización (solo los ítems de **primer nivel**; los
componentes vienen dentro de su conjunto). Para el `EC`:

| Campo                   | Tipo             | Nulo | Descripción                                                                                                                           |
| ----------------------- | ---------------- | :--: | ------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                    | Integer          |  No  | Identificador único                                                                                                                   |
| `position`              | Integer          |  No  | Número del ítem en la cotización (`1`, `2`, …). Se renumera al eliminar uno                                                           |
| `type`                  | `ItemType`       |  No  | "Pieza individual", "Conjunto" o "Reparación". No cambia después del alta                                                             |
| `part`                  | Object           |  No  | La pieza, sin `issuedQuotationCount` y con `otherItemCount`                                                                           |
| `description`           | String           |  No  | "Descripción del ítem"                                                                                                                |
| `quantity`              | Integer          |  No  | "Cantidad", en unidades                                                                                                               |
| `deliveryDays`          | Integer          |  No  | "Plazo de entrega", en días hábiles. Es también el de sus componentes                                                                 |
| `documents`             | Object[]         |  No  | Archivos de la solicitud vinculados al ítem ([recurso archivo](#el-recurso-archivo)), sin archivo principal (RN47). Puede estar vacía |
| `material`              | Object \| `null` |  Sí  | El material (uno solo). Obligatorio en una pieza individual; opcional en un conjunto o una reparación (`null` si no lleva). Ver abajo |
| `ownProcesses`          | Object[]         |  No  | Procesos propios. Puede estar vacía                                                                                                   |
| `outsourcedProcesses`   | Object[]         |  No  | Procesos tercerizados. Puede estar vacía                                                                                              |
| `painting`              | Object \| `null` |  Sí  | Pintura (como máximo una). `null` si no lleva                                                                                         |
| `spareParts`            | Object[]         |  No  | Repuestos. Puede estar vacía                                                                                                          |
| `components`            | Object[]         |  No  | **Sprint 4.** Componentes de un conjunto o una reparación, en su orden ([abajo](#componentes-de-un-conjunto)). Vacía en una pieza individual |
| `costs`                 | Object           |  No  | `batchCost` (costo de lote), `unitCost` (costo por unidad), `ownCost` (costo propio), `componentsCost` (suma de los componentes) y `totalCost` (costo total). `ownCost` y `componentsCost` son del Sprint 4 |
| `discount`              | Object \| `null` |  Sí  | Descuento del ítem: `percentage` y `reason` ([3.14](#314-condiciones-comerciales))                                                    |
| `generalDiscountAmount` | Number           |  No  | Lo que le resta el descuento general: `totalCost − con descuento general`                                                             |
| `itemDiscountAmount`    | Number           |  No  | Lo que le resta su propio descuento: "Descuento 10 % · − $ 9.700,00" (D-93)                                                           |
| `grossUnitPrice`        | Number           |  No  | Precio unitario **sin** descuentos                                                                                                    |
| `grossTotalPrice`       | Number           |  No  | Precio total sin descuentos                                                                                                           |
| `unitPrice`             | Number           |  No  | Precio unitario con el descuento general y el del ítem                                                                                |
| `totalPrice`            | Number           |  No  | Precio total con descuentos: `unitPrice × quantity`                                                                                   |
| `awarded`, `agreedUnitPrice`, `agreedTotalPrice`, `workOrder` | | | **Sprint 4.** Adjudicación y orden de trabajo del ítem, descriptos en [3.16](#316-órdenes-de-compra). `null` antes de la orden de compra |

Para el `ERP` (D-65) **no viajan** `material`, `ownProcesses`,
`outsourcedProcesses`, `painting`, `spareParts` ni `costs`. Sí viajan
`components`, sin esos mismos campos en cada componente.

`material`:

| Campo          | Tipo          | Descripción                                                    |
| -------------- | ------------- | -------------------------------------------------------------- |
| `materialId`   | Integer       | Material del catálogo                                          |
| `name`         | String        | Nombre del material (`Acero`)                                  |
| `quality`      | String        | Calidad (`1045`)                                               |
| `active`       | Boolean       | **Sprint 4.** `false` si el material se dio de baja del catálogo (CU-40, posterior). Sirve a CU-17 (D-105) |
| `presentation` | String        | "Presentación", texto libre (`Barra redonda Ø 2"`) (D-62)      |
| `unit`         | `MeasureUnit` | "Unidad de medida": en qué se expresan la cantidad y el precio |
| `supplier`     | Object        | Proveedor: `id`, `legalName` y, desde el Sprint 4, `active` (`false` si se dio de baja) |
| `quantity`     | Number        | "Cantidad" para todo el lote, en kg o en metros                |
| `unitPrice`    | Number        | "Precio por kilogramo" o "Precio por metro"                    |
| `cost`         | Number        | `quantity × unitPrice` (costo de lote)                         |

En todas las partidas de costo, `supplier` trae `id`, `legalName` y `active`
(Sprint 4): un proveedor dado de baja sigue apareciendo en los ítems que lo usan,
con `active` en `false`.

Cada elemento de `ownProcesses`:

| Campo             | Tipo    | Descripción                                                                                                         |
| ----------------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
| `id`              | Integer | Número del proceso dentro del ítem (1, 2, …). No se reutiliza (D-95)                                                |
| `processTypeId`   | Integer | Tipo de proceso del catálogo                                                                                        |
| `processTypeName` | String  | Su nombre                                                                                                           |
| `description`     | String  | "Descripción"                                                                                                       |
| `hoursPerUnit`    | Number  | "Horas por unidad", con el tiempo de preparación del lote prorrateado (RN16)                                        |
| `hourlyRate`      | Number  | "Costo hora" usado en esta cotización. Se propone el del catálogo y se puede cambiar solo para la cotización (RN17) |
| `costPerUnit`     | Number  | `hoursPerUnit × hourlyRate` (costo por unidad)                                                                      |

Cada elemento de `outsourcedProcesses`: `id` (su número dentro del ítem), `name` ("Nombre": Galvanizado),
`description`, `supplier` (`id`, `legalName`) y `totalCost` ("Costo total" del
servicio para todo el lote).

`painting`: `paintType` ("Tipo de pintura"), `supplier`, `liters` ("Litros" para
el lote), `pricePerLiter`, `supplyCost` (`liters × pricePerLiter`, costo de
lote), `hoursPerUnit` (horas de pintado por unidad), `hourlyRate` ("Precio hora")
y `laborCostPerUnit` (`hoursPerUnit × hourlyRate`, costo por unidad).

Cada elemento de `spareParts`: `id` (su número dentro del ítem), `description`, `supplier`, `quantityPerUnit`
("Cantidad por unidad": por cada pieza), `unitPrice` ("Precio unitario") y
`costPerUnit` (`quantityPerUnit × unitPrice`).

**Números de las partidas de costo (D-95):** los procesos propios, los
tercerizados y los repuestos se numeran dentro de su ítem (1, 2, 3…), cada tipo
por separado. El número identifica a la partida en la modificación del ítem
([`PATCH`](#patch-quotationsquotationiditemsitemid)) y **no se reutiliza**: si se
elimina el 2, la próxima partida nueva es la 3. El material y la pintura no
llevan número: hay uno solo por ítem.

---

#### Componentes de un conjunto

**Sprint 4** (CU-14.2, DTC-230; RN11, RN12, RN46, RN47). Un ítem de tipo
`ASSEMBLY` o `REPAIR` tiene **al menos un componente** (escenario 11). Cada
componente es un ítem con su pieza, su descripción, sus archivos y sus partidas
de costo, igual que un ítem de primer nivel, con estas diferencias (escenarios 2
y 14):

- **no tiene cantidad ni plazo propios**: tiene `quantityPerAssembly`, cuántas
  unidades lleva **una** unidad del ítem que lo contiene, y su
  `effectiveQuantity` la calcula el backend; el plazo es el del ítem de primer
  nivel;
- **no tiene precio ni descuento** frente al cliente: solo el ítem de primer nivel
  tiene precio, descuento y adjudicación;
- puede ser a su vez un conjunto o una reparación, **sin límite de profundidad**
  (escenario 6);
- puede vincular los mismos archivos que el conjunto (RN47);
- la misma pieza puede ser componente de distintos conjuntos, cada uno con su
  cantidad y sus costos (escenario 15).

Cada elemento de `components`, para el `EC`:

| Campo                 | Tipo             | Nulo | Descripción                                                                                       |
| --------------------- | ---------------- | :--: | ------------------------------------------------------------------------------------------------- |
| `id`                  | Integer          |  No  | Identificador del componente (es un ítem: identificador único en la cotización)                   |
| `position`            | Integer          |  No  | Su orden dentro del ítem que lo contiene (`1`, `2`, …)                                            |
| `type`                | `ItemType`       |  No  | Tipo del componente. No cambia después del alta                                                   |
| `part`                | Object           |  No  | La pieza, con `otherItemCount`                                                                    |
| `description`         | String           |  No  | "Descripción del componente"                                                                      |
| `quantityPerAssembly` | Integer          |  No  | "Cantidad por conjunto": unidades por cada unidad del ítem que lo contiene                        |
| `effectiveQuantity`   | Integer          |  No  | "Cantidad efectiva": `quantityPerAssembly ×` la cantidad efectiva del que lo contiene (RN46)      |
| `documents`           | Object[]         |  No  | Archivos vinculados                                                                               |
| `material`, `ownProcesses`, `outsourcedProcesses`, `painting`, `spareParts` | | | Partidas de costo, como en el ítem. `material` es obligatorio si el componente es una pieza individual |
| `components`          | Object[]         |  No  | Sus propios componentes, si es un conjunto o una reparación. Vacía si no                          |
| `costs`               | Object           |  No  | `batchCost`, `unitCost`, `ownCost`, `componentsCost` y `totalCost`, calculados con su `effectiveQuantity` |

Para el `ERP` (D-65), cada componente trae `id`, `position`, `type`, `part`,
`description`, `quantityPerAssembly`, `effectiveQuantity`, `documents` y
`components`: sin partidas de costo ni `costs`.

Ejemplo (escenario 5): conjunto de 3 reductores, con ensamblaje propio y los
componentes Eje y Carcasa. Solo se muestran los campos que importan al cálculo:

```json
{
	"id": 61,
	"position": 1,
	"type": "ASSEMBLY",
	"description": "Reductor de velocidad",
	"quantity": 3,
	"deliveryDays": 20,
	"material": null,
	"ownProcesses": [
		{ "id": 1, "processTypeId": 7, "processTypeName": "Ensamblaje", "description": "Armado del reductor", "hoursPerUnit": 1, "hourlyRate": 2000, "costPerUnit": 2000 }
	],
	"components": [
		{
			"id": 62,
			"position": 1,
			"type": "SINGLE_PART",
			"description": "Eje",
			"quantityPerAssembly": 2,
			"effectiveQuantity": 6,
			"material": { "materialId": 2, "name": "Acero", "quality": "1045", "active": true, "presentation": "Barra redonda Ø 1\"", "unit": "KG", "supplier": { "id": 9, "legalName": "Hierros Ferreyra", "active": true }, "quantity": 12, "unitPrice": 1000, "cost": 12000 },
			"ownProcesses": [
				{ "id": 1, "processTypeId": 2, "processTypeName": "Mecanizado Torno CNC", "description": "Torneado", "hoursPerUnit": 0.5, "hourlyRate": 2000, "costPerUnit": 1000 }
			],
			"components": [],
			"costs": { "batchCost": 12000, "unitCost": 1000, "ownCost": 18000, "componentsCost": 0, "totalCost": 18000 }
		},
		{
			"id": 63,
			"position": 2,
			"type": "SINGLE_PART",
			"description": "Carcasa",
			"quantityPerAssembly": 1,
			"effectiveQuantity": 3,
			"material": { "materialId": 4, "name": "Fundición gris", "quality": "FG 20", "active": true, "presentation": "Pieza fundida", "unit": "KG", "supplier": { "id": 11, "legalName": "Fundición Córdoba", "active": true }, "quantity": 30, "unitPrice": 300, "cost": 9000 },
			"ownProcesses": [
				{ "id": 1, "processTypeId": 3, "processTypeName": "Fresado", "description": "Fresado de asientos", "hoursPerUnit": 1, "hourlyRate": 2000, "costPerUnit": 2000 }
			],
			"components": [],
			"costs": { "batchCost": 9000, "unitCost": 2000, "ownCost": 15000, "componentsCost": 0, "totalCost": 15000 }
		}
	],
	"costs": { "batchCost": 0, "unitCost": 2000, "ownCost": 6000, "componentsCost": 33000, "totalCost": 39000 },
	"grossUnitPrice": 13000,
	"grossTotalPrice": 39000,
	"unitPrice": 13000,
	"totalPrice": 39000
}
```

---

#### Cálculo de costos y precios

El backend calcula y guarda los costos y los precios cada vez que cambia un ítem
o las condiciones comerciales (RN23 a RN27). El cliente puede mostrar una vista
previa con las mismas fórmulas, pero **los importes que valen son los de la
respuesta**.

Cada resultado intermedio se **redondea a dos decimales** (mitad hacia arriba),
en este orden (D-71):

```
costo material         = r2(material.quantity × material.unitPrice)
costo proceso propio   = r2(hoursPerUnit × hourlyRate)                 (cada uno)
costo repuesto         = r2(quantityPerUnit × unitPrice)               (cada uno)
insumo de pintura      = r2(liters × pricePerLiter)
mano de obra pintura   = r2(hoursPerUnit × hourlyRate)

batchCost   (lote)       = r2(costo material + Σ totalCost tercerizados + insumo de pintura)
unitCost    (por unidad) = r2(Σ costos procesos propios + mano de obra pintura + Σ costos repuestos)
ownCost     (propio)     = r2(batchCost + q × unitCost)
componentsCost           = r2(Σ totalCost de sus componentes)          (0 sin componentes)
totalCost                = r2(ownCost + componentsCost)

q = quantity en un ítem de primer nivel;
q = effectiveQuantity en un componente = quantityPerAssembly × q del que lo contiene

con descuento general  = r2(totalCost × (1 − general / 100))            (si hay)
con descuento del ítem = r2(anterior × (1 − delÍtem / 100))            (si hay)
generalDiscountAmount  = r2(totalCost − con descuento general)
itemDiscountAmount     = r2(con descuento general − con descuento del ítem)
unitPrice              = r2(con descuentos / quantity)
totalPrice             = r2(unitPrice × quantity)

grossUnitPrice         = r2(totalCost / quantity)
grossTotalPrice        = r2(grossUnitPrice × quantity)
```

No se aplica margen: el costo total es el precio (RN24). La diferencia de
centavos del redondeo se absorbe en el total del ítem (RN25).

**Conjuntos y reparaciones (Sprint 4, RN24 recursivo, RN46).** Cada componente se
calcula como un ítem con su cantidad efectiva, en todos los niveles, y su
`totalCost` se suma al de quien lo contiene. Los descuentos y los precios
(`unitPrice`, `totalPrice`…) se calculan **solo** en el ítem de primer nivel,
sobre su `totalCost`. Cuando cambia la cantidad de un ítem, o la cantidad por
conjunto de un componente, se recalculan las cantidades efectivas de todo lo que
cuelga de él y sus costos por unidad, pero **no los costos de lote**, que se
cargaron para la cantidad anterior (RN32; CU-14.2, escenarios 7 y 8). El aviso
"revisá los costos de lote" es del cliente.

Ejemplos de CU-14.2 (DTC-230):

| Escenario | Datos                                                                                                                                       | Resultado                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1         | Conjunto de 3; componente con 2 por conjunto                                                                                                | `effectiveQuantity` 2 × 3 = **6**                                                                      |
| 5         | 3 reductores; ensamblaje 1 h × 2.000 por unidad; Eje 2 por conjunto (lote 12.000, torneado 0,5 h × 2.000); Carcasa 1 por conjunto (lote 9.000, fresado 1 h × 2.000) | Eje 12.000 + 6 × 1.000 = 18.000; Carcasa 9.000 + 3 × 2.000 = 15.000; conjunto 3 × 2.000 + 18.000 + 15.000 = **39.000**; `unitPrice` **13.000,00** |
| 6         | Componente Caja (1 por conjunto) que es un conjunto con Tapa (4 por conjunto), dentro del conjunto de 3                                     | Caja **3**; Tapa 4 × 3 = **12**                                                                        |
| 7         | El conjunto del escenario 5 pasa a 5 unidades                                                                                               | Eje 10, Carcasa 5; 10.000 + 22.000 + 19.000 = **51.000**, con los lotes sin cambios                     |

Ejemplos de HU-14.1:

| Escenario | Datos                                                                                            | Resultado                                                               |
| --------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| 24        | 5 unidades; material 10.000 y galvanizado 5.000 (lote); torneado 0,5 h × 20.000 (por unidad)     | `totalCost` 15.000 + 5 × 10.000 = **65.000**; `unitPrice` **13.000,00** |
| 25        | 5 unidades; pintura 2 L × 8.000 (lote); pintado 0,5 h × 1.000 y 2 repuestos × 1.000 (por unidad) | 16.000 + 5 × (500 + 2.000) = **28.500**                                 |
| 26        | `totalCost` 100.000, cantidad 3                                                                  | `unitPrice` **33.333,33**; `totalPrice` **99.999,99**                   |
| 29        | El ítem del escenario 24 pasa a 10 unidades                                                      | 15.000 + 10 × 10.000 = **115.000**: el lote no se recalcula             |

---

#### `POST /quotations/{quotationId}/items`

Agrega un ítem a un borrador y registra la pieza si es nueva (CU-14.1). Desde el
Sprint 4, también un conjunto o una reparación **con todos sus componentes**, en
un solo pedido (CU-14.2), y un ítem precargado de una cotización anterior
(CU-17, [abajo](#ítem-a-partir-de-una-cotización-anterior)).

**Rol requerido:** `EC`.

**Cuerpo de la petición**

Ejemplo: pieza nueva con plano (escenario 1), con todos los componentes.

```json
{
	"type": "SINGLE_PART",
	"part": {
		"mode": "NEW",
		"drawingNumber": "EDA-PL-1043",
		"revision": null,
		"name": "Eje de transmisión"
	},
	"description": "Eje de transmisión Ø 40 × 320 mm",
	"quantity": 5,
	"deliveryDays": 15,
	"documentIds": [
		"6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b02",
		"6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b03"
	],
	"material": {
		"materialId": 2,
		"presentation": "Barra redonda Ø 2\"",
		"unit": "KG",
		"supplierId": 9,
		"quantity": 12,
		"unitPrice": 2900
	},
	"ownProcesses": [
		{
			"processTypeId": 2,
			"description": "Torneado de caras y centrado",
			"hoursPerUnit": 0.5,
			"hourlyRate": 2547
		}
	],
	"outsourcedProcesses": [
		{
			"name": "Tratamiento térmico",
			"description": "Templado y revenido",
			"supplierId": 10,
			"totalCost": 15000
		}
	],
	"painting": {
		"paintType": "Epoxi gris RAL 7035",
		"supplierId": 6,
		"liters": 2,
		"pricePerLiter": 8000,
		"hoursPerUnit": 0.5,
		"hourlyRate": 1000
	},
	"spareParts": [
		{
			"description": "Rodamiento 6205 2RS",
			"supplierId": 8,
			"quantityPerUnit": 2,
			"unitPrice": 1000
		}
	]
}
```

Resultado de ese ítem: `batchCost` 34.800 + 15.000 + 16.000 = **65.800**;
`unitCost` 1.273,50 + 500 + 2.000 = **3.773,50**; `totalCost` 65.800 + 5 ×
3.773,50 = **84.667,50**; `unitPrice` **16.933,50**.

| Campo                 | Tipo             | Requerido | Restricciones                                                                                                                                                      |
| --------------------- | ---------------- | :-------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `type`                | `ItemType`       |    Sí     | `SINGLE_PART`, `ASSEMBLY` o `REPAIR` (los dos últimos desde el Sprint 4)                                                                                           |
| `part`                | Object           |    Sí     | Identificación de la pieza, según `mode` (ver abajo)                                                                                                               |
| `description`         | String           |    Sí     | "Descripción del ítem". No vacía. Hasta 300 caracteres                                                                                                             |
| `quantity`            | Integer          |    Sí     | "Cantidad". Entero mayor a 0, hasta 1.000.000                                                                                                                      |
| `deliveryDays`        | Integer          |    Sí     | "Plazo de entrega" en días hábiles. Entero mayor a 0, hasta 365                                                                                                    |
| `documentIds`         | String[] (UUID)  |    No     | Archivos de **la solicitud de esta cotización**, de cualquier grupo. Quedan asociados a la pieza del ítem (D-94). Sin el campo o vacío: sin archivos (escenario 2) |
| `material`            | Object \| `null` | `SINGLE_PART` | Obligatorio en una pieza individual (escenario 15); opcional en un conjunto o una reparación (CU-14.2, escenario 12). Uno solo (escenario 16)                  |
| `ownProcesses`        | Object[]         |    No     | Procesos propios                                                                                                                                                   |
| `outsourcedProcesses` | Object[]         |    No     | Procesos tercerizados                                                                                                                                              |
| `painting`            | Object \| `null` |    No     | Pintura                                                                                                                                                            |
| `spareParts`          | Object[]         |    No     | Repuestos                                                                                                                                                          |
| `components`          | Object[]         | `ASSEMBLY`, `REPAIR` | **Sprint 4.** Los componentes, al menos uno (CU-14.2, escenario 11). No se envía, o llega vacía, en una pieza individual (ver abajo)                    |

`components` (Sprint 4): cada elemento es un componente nuevo, con los campos del
ítem **salvo** `quantity`, `deliveryDays` y cualquier dato de precio, y con
`quantityPerAssembly`:

| Campo                 | Tipo            | Requerido | Restricciones                                                                                           |
| --------------------- | --------------- | :-------: | ------------------------------------------------------------------------------------------------------- |
| `type`                | `ItemType`      |    Sí     | El componente puede ser a su vez un conjunto o una reparación (escenario 6)                             |
| `part`                | Object          |    Sí     | Igual que en el ítem, con los mismos `mode`. La pieza es de la fábrica de la solicitud                  |
| `description`         | String          |    Sí     | "Descripción del componente". Hasta 300 caracteres                                                     |
| `quantityPerAssembly` | Integer         |    Sí     | "Cantidad por conjunto". Entero mayor a 0, hasta 1.000.000 (escenario 3)                                |
| `documentIds`         | String[] (UUID) |    No     | Archivos de la solicitud, como en el ítem; pueden ser los mismos que los del conjunto (escenario 2)     |
| `material`, `ownProcesses`, `outsourcedProcesses`, `painting`, `spareParts` | | | Como en el ítem: `material` obligatorio si el componente es una pieza individual |
| `components`          | Object[]        | Si es `ASSEMBLY` o `REPAIR` | Sus propios componentes, con esta misma forma, sin límite de profundidad                |

Si dos componentes nuevos (o un componente y el ítem) declaran la misma pieza
nueva, se registra **una** pieza y los dos la usan.

Ejemplo (CU-14.2, escenario 5): un conjunto nuevo con dos componentes nuevos.

```json
{
	"type": "ASSEMBLY",
	"part": { "mode": "NEW", "drawingNumber": "RED-100", "revision": "A", "name": "Reductor de velocidad" },
	"description": "Reductor de velocidad",
	"quantity": 3,
	"deliveryDays": 20,
	"documentIds": ["6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b02"],
	"material": null,
	"ownProcesses": [
		{ "processTypeId": 7, "description": "Armado del reductor", "hoursPerUnit": 1, "hourlyRate": 2000 }
	],
	"components": [
		{
			"type": "SINGLE_PART",
			"part": { "mode": "NEW", "drawingNumber": "P-210", "revision": null, "name": "Eje" },
			"description": "Eje",
			"quantityPerAssembly": 2,
			"documentIds": ["6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b02"],
			"material": { "materialId": 2, "presentation": "Barra redonda Ø 1\"", "unit": "KG", "supplierId": 9, "quantity": 12, "unitPrice": 1000 },
			"ownProcesses": [{ "processTypeId": 2, "description": "Torneado", "hoursPerUnit": 0.5, "hourlyRate": 2000 }]
		},
		{
			"type": "SINGLE_PART",
			"part": { "mode": "NEW", "drawingNumber": "P-211", "revision": null, "name": "Carcasa" },
			"description": "Carcasa",
			"quantityPerAssembly": 1,
			"material": { "materialId": 4, "presentation": "Pieza fundida", "unit": "KG", "supplierId": 11, "quantity": 30, "unitPrice": 300 },
			"ownProcesses": [{ "processTypeId": 3, "description": "Fresado de asientos", "hoursPerUnit": 1, "hourlyRate": 2000 }]
		}
	]
}
```

Resultado: `totalCost` **39.000** y `unitPrice` **13.000,00** (el recurso
completo está en [Componentes de un conjunto](#componentes-de-un-conjunto)).

`part`, según `mode`:

| `mode`                | Campos                                                    | Reglas                                                                                                                 |
| --------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `EXISTING`            | `partId`                                                  | Una pieza de la fábrica de la solicitud (escenarios 5 y 11)                                                            |
| `NEW`                 | `drawingNumber`, `revision` (opcional), `name`            | Ninguna pieza de la fábrica tiene ese plano (escenarios 1 y 3)                                                         |
| `NEW_REVISION`        | `drawingNumber`, `revision` (opcional), `name`            | Ninguna pieza de la fábrica tiene ese plano **y esa revisión** (escenario 7). Si el plano no existía, equivale a `NEW` |
| `NEW_VARIANT`         | `drawingNumber`, `revision` (opcional), `variant`, `name` | Existe una pieza con ese plano y revisión; la variante describe la diferencia y es obligatoria (escenarios 8 y 9)      |
| `NEW_WITHOUT_DRAWING` | `name`                                                    | Se le asigna el código interno siguiente de la fábrica (escenario 12)                                                  |

`drawingNumber` hasta 60 caracteres, `revision` hasta 20, `variant` hasta 500 y
`name` hasta 120. En `EXISTING` no se envía el nombre: el formulario precarga la
descripción del ítem con el de la pieza (escenario 5).

Partidas de costo (del ítem y de cada componente). Todos los números, **mayores
a 0 y con hasta dos decimales** (escenario 19); todos los campos, obligatorios en
cada elemento (escenario 18):

| Partida                 | Campos                                                                                         | Proveedor de tipo |
| ----------------------- | ---------------------------------------------------------------------------------------------- | ----------------- |
| `material`              | `materialId`, `presentation` (hasta 100), `unit`, `supplierId`, `quantity`, `unitPrice`        | `MATERIAL`        |
| `ownProcesses[]`        | `processTypeId`, `description` (hasta 300), `hoursPerUnit`, `hourlyRate`                       | -                 |
| `outsourcedProcesses[]` | `name` (hasta 100), `description` (hasta 300), `supplierId`, `totalCost`                       | `PROCESS`         |
| `painting`              | `paintType` (hasta 100), `supplierId`, `liters`, `pricePerLiter`, `hoursPerUnit`, `hourlyRate` | `PAINT`           |
| `spareParts[]`          | `description` (hasta 200), `supplierId`, `quantityPerUnit`, `unitPrice`                        | `REPLACEMENT`     |

Los importes se cargan **en la moneda de la cotización** (RN28). Los
identificadores (`materialId`, `processTypeId`, `supplierId`, `part.partId`)
tienen que ser de registros existentes; los proveedores, además, activos y del
tipo de la tabla. Los `documentIds` tienen que ser archivos **confirmados** de la
solicitud de esta cotización: uno que no existe o cuya subida no se confirmó se
rechaza igual que uno de otra solicitud.

**Lo que resuelve el cliente, no la API**

- **La búsqueda de la pieza:** [`GET /factories/{factoryId}/parts`](#get-factoriesfactoryidparts)
  y [`…/parts/without-drawing`](#get-factoriesfactoryidpartswithout-drawing).
  La pieza sin plano se elige con un buscador por "código · nombre" sobre esa
  lista ("No hay piezas sin plano con ese código o nombre. Si es una pieza
  nueva, usá «Nueva pieza sin plano».") o con "+ Nueva pieza sin plano".
- **Los selectores:** material con [`GET /materials?search=…`](#get-materials),
  tipos de proceso con [`GET /process-types?limit=100`](#get-process-types) y
  proveedores con [`GET /suppliers?type=…&limit=100`](#get-suppliers), con el
  tipo del paso en que está el EC.
- **El costo hora propuesto** (escenario 20): al elegir el tipo de proceso, el
  formulario completa `hourlyRate` con el `hourlyRateArs` o el `hourlyRateUsd`
  del tipo, según la moneda de la cotización. Si el EC lo cambia, el valor nuevo
  vale solo para este ítem y el catálogo no cambia (escenario 21).
- **Las altas durante la carga** (escenario 27), sin perder lo cargado:
    - material: [`POST /materials`](#post-materials). Desde el ítem **no** se
      modifican materiales: CU-38 no es de este sprint (D-64);
    - proveedor: [`POST /suppliers`](#post-suppliers) con `legalName`, `cuit`
      opcional y el `supplierType` del paso (D-64);
    - tipo de proceso: [`POST /process-types`](#post-process-types) con el nombre
      y el precio hora en pesos; el formulario calcula el precio en dólares con el
      tipo de cambio de [`GET /exchange-rate`](#get-exchange-rate) y lo envía junto
      con ese `exchangeRate` (D-64).
- **La consulta obligatoria de tercerizaciones** (RN21, escenario 23): al
  confirmar el ítem, el formulario pregunta "¿El ítem requiere tratamiento
  térmico, tratamiento superficial u otra tercerización que todavía no
  cargaste?". "Sí, falta cargar" vuelve a "Tercerizados"; "No, confirmar ítem"
  envía el alta. Es de la interfaz: la API no recibe la respuesta.
- **Los archivos vinculados** se ven en todos los pasos de la carga, en "Plano
  del ítem", como miniaturas con "Ver en grande", "Descargar original" e
  "Imprimir" ([3.15](#315-archivos-files)). Salen de los `documents` de la
  solicitud.
- **Cancelar** un ítem nuevo no llama a la API: no se registran el ítem ni la
  pieza (escenario 30).
- **Los componentes** (Sprint 4): el prototipo suma el paso "Componentes" después
  del primero en un conjunto o una reparación. Cada componente se carga en un
  recuadro propio dentro del conjunto ("Agregando un componente a «Reductor»"),
  con sus pasos (pieza y cantidad por conjunto, material, procesos, tercerizados,
  pintura, repuestos y costos), y vuelve a la lista con "Agregar al conjunto". La
  lista muestra la cantidad por conjunto, la efectiva, el costo total de cada
  uno y la suma (escenario 4). Todo queda en el cliente hasta confirmar el
  conjunto: "Cancelar componente" vuelve a la lista sin registrar nada
  (escenario 10) y cancelar el conjunto no registra ni el conjunto ni sus
  componentes (escenario 16). Eliminar un componente de la lista pide
  confirmación y se lleva sus subcomponentes (escenario 9).
- **La consulta obligatoria de tercerizaciones** se hace una sola vez, al
  confirmar el ítem de primer nivel.

**Efectos**

- Si `mode` no es `EXISTING`, **se registra la pieza** en la fábrica de la
  solicitud, en la misma operación que el ítem. Lo mismo con la pieza de cada
  componente nuevo (Sprint 4).
- El ítem y todos sus componentes se registran juntos: si alguno no es válido,
  no se registra nada.
- Se calculan los costos y los precios del ítem, aplicando las condiciones
  comerciales que la cotización ya tenga (el descuento general alcanza al ítem
  nuevo), y se recalculan los totales.
- El ítem queda al final (`position` siguiente).
- Los archivos de `documentIds` quedan asociados a la pieza del ítem, con la
  regla de [3.15](#archivo-y-pieza).
- Las partidas de costo se numeran desde 1 dentro de cada ítem y de cada
  componente (D-95).
- La misma pieza puede estar en varios ítems de la cotización, cada uno con su
  cantidad, costos y precio (escenario 13), y como componente de distintos
  conjuntos (CU-14.2, escenario 15).

**Respuestas**

**`201 Created`**: el recurso cotización completo, con el ítem nuevo y los
totales recalculados (D-75). El prototipo vuelve al borrador y muestra "Ítem
registrado junto con la pieza nueva EDA-PL-1043."

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`. Los campos de los componentes se informan con
su ruta (`material.quantity`, `ownProcesses[0].hourlyRate`):

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/quotations/1/items",
	"timestamp": "2026-11-20T13:10:00.000Z",
	"details": [
		{
			"field": "quantity",
			"message": "La cantidad tiene que ser un número entero mayor a 0"
		},
		{
			"field": "material",
			"message": "El material es obligatorio: elegilo de la lista o registrá uno nuevo"
		},
		{
			"field": "ownProcesses[0].hourlyRate",
			"message": "Tiene que ser un número mayor a 0 (hasta dos decimales)"
		}
	]
}
```

| Situación                                                         | `field`                                | `message`                                                                                                      |
| ----------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Tipo que no es del enumerado                                      | `type`                                 | "Elegí el tipo de ítem"                                                                                        |
| `components` en una pieza individual                              | `components`                           | "Una pieza individual no tiene componentes"                                                                    |
| Cantidad por conjunto vacía, 0, negativa o decimal (CU-14.2, esc. 3) | p. ej. `components[0].quantityPerAssembly` | "La cantidad por conjunto tiene que ser un número entero mayor a 0"                                       |
| `quantity` o `deliveryDays` en un componente                      | p. ej. `components[0].quantity`        | "Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto"                            |
| Un dato inválido de un componente                                 | su ruta, p. ej. `components[1].components[0].material.unitPrice` | Los mismos mensajes que en el ítem                                                   |
| Falta la descripción                                              | `description`                          | "Ingresá la descripción del ítem"                                                                              |
| Falta la cantidad / no es entero > 0                              | `quantity`                             | "Ingresá la cantidad" / "La cantidad tiene que ser un número entero mayor a 0"                                 |
| Falta el plazo / no es entero > 0                                 | `deliveryDays`                         | "Ingresá el plazo de entrega" / "El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0" |
| Falta el nombre de una pieza nueva                                | `part.name`                            | "Ingresá el nombre de la pieza"                                                                                |
| Falta el plano                                                    | `part.drawingNumber`                   | "Ingresá el número de plano o indicá que la pieza no tiene plano"                                              |
| Variante sin descripción (escenario 9)                            | `part.variant`                         | "Describí en qué se diferencia la variante: sin esa descripción no se puede registrar"                         |
| `NEW_VARIANT` sin pieza con ese plano y revisión                  | `part.mode`                            | "No hay una pieza con ese plano y revisión en la fábrica: no corresponde una variante."                        |
| `EXISTING` con una pieza de otra fábrica                          | `part.partId`                          | "La pieza no es de la fábrica de la solicitud."                                                                |
| Sin material (escenario 15), o más de uno (`material` como lista) | `material`                             | "El material es obligatorio: elegilo de la lista o registrá uno nuevo"                                         |
| `painting` con campos faltantes                                   | p. ej. `painting.liters`               | "Ingresá los litros"                                                                                           |
| Falta un dato de un componente (escenario 18)                     | p. ej. `material.unit`                 | "Elegí la unidad de medida", "Ingresá la presentación", "Elegí el proveedor", "Ingresá las horas por unidad"…  |
| Número ≤ 0 o con 3 decimales (escenario 19)                       | p. ej. `painting.liters`               | "Tiene que ser un número mayor a 0 (hasta dos decimales)"                                                      |
| Proveedor de otro tipo o dado de baja                             | p. ej. `spareParts[0].supplierId`      | "El proveedor no es de tipo Repuesto."                                                                         |
| Llega más de un material (una lista) (escenario 16)               | `material`                             | "El ítem lleva un solo material"                                                                               |
| Material que no existe                                            | `material.materialId`                  | "El material no existe."                                                                                       |
| Tipo de proceso que no existe                                     | p. ej. `ownProcesses[0].processTypeId` | "El tipo de proceso no existe."                                                                                |
| Proveedor que no existe                                           | p. ej. `painting.supplierId`           | "El proveedor no existe."                                                                                      |
| `EXISTING` con una pieza que no existe                            | `part.partId`                          | "La pieza no existe."                                                                                          |
| Archivo que no es de la solicitud, no existe o no está confirmado | `documentIds`                          | "Alguno de los archivos no es de la solicitud de esta cotización."                                             |

**`401`** · **`403`**.

**`404 Not Found`**: `QUOTATION_NOT_FOUND`, o el recurso que el ítem usa y no existe, cada uno con su `code`: `MATERIAL_NOT_FOUND`, `PROCESS_TYPE_NOT_FOUND`, `SUPPLIER_NOT_FOUND`, `PART_NOT_FOUND` (`EXISTING` con una pieza inexistente) o `FILE_NOT_FOUND` (un `documentIds` inexistente). Un pedido rechazado no registra el ítem ni la pieza.

**`409 Conflict`**

- `QUOTATION_NOT_DRAFT`: la cotización no está en `DRAFT`.
- `PART_ALREADY_EXISTS` (con `details` sobre `part.drawingNumber`): `NEW`,
  `NEW_REVISION` o `NEW_VARIANT` con una pieza que ya existe con ese plano,
  revisión y variante. "Esa pieza ya existe en la fábrica: confirmá que el ítem
  corresponde a ella o registrá una variante nueva."
- `PART_DRAWING_EXISTS` (con `details` sobre `part.mode`): `NEW` con un plano
  que ya existe en la fábrica en otra revisión. "Ese plano ya existe con otra
  revisión: indicá si es una revisión nueva."

- `FILE_BELONGS_TO_OTHER_PART` (con `details` sobre `documentIds`): un archivo ya
  es de otra pieza. "El archivo «P-450 rev B Brida ciega.pdf» ya es de la pieza
  P-450 rev. B: no se puede vincular a otra."

`PART_ALREADY_EXISTS` y `PART_DRAWING_EXISTS` resuelven también el caso de dos EC
que registran la misma pieza a la vez: el segundo recibe el conflicto y elige la pieza ya registrada.
En un componente, `details` lleva su ruta (`components[0].part.drawingNumber`).

**`422 Unprocessable Content`**

- `ITEM_WITHOUT_COST`: el costo total del ítem, o el de un componente, da 0,00
  (RN12: todo ítem tiene al menos un costo). En un conjunto, sus componentes
  cuentan como costo.
- `ASSEMBLY_WITHOUT_COMPONENTS` (Sprint 4): un `ASSEMBLY` o un `REPAIR`, de
  primer nivel o componente, sin componentes (CU-14.2, escenario 11): "Un
  conjunto o una reparación tiene que tener al menos un componente."

---

#### `PATCH /quotations/{quotationId}/items/{itemId}`

Modifica un ítem de un borrador (CU-14.1, A17; HU-14.1, escenarios 28 y 29) y,
desde el Sprint 4, sus componentes (CU-14.2, escenarios 7 a 9). Solo cambia lo
que llega (D-95).

**Rol requerido:** `EC`.

`{itemId}` es un ítem de **primer nivel**: los componentes se modifican dentro
del `PATCH` de su conjunto (D-107). Un `{itemId}` de un componente responde
`404 QUOTATION_ITEM_NOT_FOUND`.

**Cuerpo de la petición**

Cualquiera de estos campos, con las restricciones del alta. Tiene que llegar al
menos uno.

| Campo                                               | Si no llega | Si llega                                                                               |
| --------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------- |
| `description`, `quantity`, `deliveryDays`           | No cambia   | Reemplaza el valor                                                                     |
| `material`                                          | No cambia   | Se modifican los campos que llegan. En una pieza individual no admite `null`; en un conjunto o una reparación, `null` quita el material |
| `painting`                                          | No cambia   | Objeto: crea o modifica la pintura con los campos que llegan. `null`: quita la pintura |
| `ownProcesses`, `outsourcedProcesses`, `spareParts` | No cambia   | Es la **lista completa** que tiene que quedar (ver abajo)                              |
| `documentIds`                                       | No cambia   | Es la lista completa de archivos vinculados                                            |
| `components` (Sprint 4)                             | No cambia   | Es la **lista completa** de componentes que tiene que quedar (ver abajo). Solo en `ASSEMBLY` y `REPAIR` |

En las listas de partidas de costo (`ownProcesses`, `outsourcedProcesses`,
`spareParts`):

- un elemento **con `id`** modifica esa partida y conserva su número; tiene
  que traer todos sus campos;
- un elemento **sin `id`** es una partida nueva y toma el número siguiente del
  ítem;
- una partida que existía y **no figura** en la lista se elimina;
- **los números no se reutilizan**: el siguiente es el último asignado más uno,
  aunque esa partida ya no exista.

En `components` (Sprint 4, D-107 y D-124), la lista dice **qué componentes
quedan**, y cada componente se modifica con **la misma regla que el ítem**: solo
cambia lo que llega.

- un elemento **con `id`** (el de un componente de ese mismo nivel) **modifica**
  ese componente con la tabla de arriba: un campo que no llega no cambia
  (`description`, `quantityPerAssembly`, `material`, `painting`, `documentIds`);
  las partidas que llegan son la lista completa de su tipo (por número), y sus
  `components`, si llegan, siguen esta misma regla. Un elemento con solo el `id`
  deja el componente como está. Su `type` y su `part` **no cambian**: si llegan,
  `400 VALIDATION_ERROR` con `details` sobre esa ruta
  (`components[0].type`);
- un elemento **sin `id`** es un componente nuevo, con la forma del alta
  (`type`, `part` con su `mode`, `quantityPerAssembly`…);
- un componente que existía y **no figura** se elimina **con todos sus
  subcomponentes** (escenario 9), y las piezas que solo existían por ellos se
  eliminan (RN47).

Cambiar `quantity` del ítem o `quantityPerAssembly` de un componente recalcula
las cantidades efectivas de todo lo que cuelga de él, sin tocar los costos de
lote (escenarios 7 y 8).

`type` y `part` **no se modifican** (escenario 28): si llegan, responde
`400 VALIDATION_ERROR` ("El tipo de ítem y la pieza no se modifican") con `details` sobre `type` o `part`. Un cuerpo vacío responde `400 VALIDATION_ERROR` con `details` sobre `body`.

**Ejemplo.** El ítem tiene los procesos propios 1 (torneado, 1,5 h) y 2
(perforado). El EC sube el torneado a 2 h, quita el perforado y agrega un
rectificado; el resto del ítem no cambia:

```json
{
	"ownProcesses": [
		{
			"id": 1,
			"processTypeId": 2,
			"description": "Torneado de caras y centrado",
			"hoursPerUnit": 2,
			"hourlyRate": 2547
		},
		{
			"processTypeId": 5,
			"description": "Rectificado de caras",
			"hoursPerUnit": 0.5,
			"hourlyRate": 2210
		}
	]
}
```

Resultado: el proceso 1 queda con 2 h, el 2 se elimina y el rectificado se crea
con el número **3** (el 2 no se reutiliza). Material, tercerizados, pintura,
repuestos, cantidad y archivos quedan como estaban.

**Ejemplo con componentes** (CU-14.2, escenario 8). El reductor (`id` 61) tiene
los componentes Eje (`id` 62, 2 por conjunto) y Carcasa (`id` 63). El EC cambia
el Eje a 3 por conjunto; la Carcasa y el resto del ítem no cambian:

```json
{
	"components": [
		{ "id": 62, "quantityPerAssembly": 3 },
		{ "id": 63 }
	]
}
```

Resultado: el Eje pasa a 3 por conjunto y se recalculan su cantidad efectiva (9)
y la de sus subcomponentes, sin tocar sus costos de lote; su material, sus
procesos, sus archivos y sus subcomponentes quedan como estaban. La Carcasa no
cambia. Si la lista no trajera `{ "id": 63 }`, la Carcasa se eliminaría con sus
subcomponentes (escenario 9).

**Lo que resuelve el cliente, no la API**

- La edición se hace en la carga guiada y **se envía una sola vez, al confirmar
  el ítem**. Cancelar la edición no llama a la API: el ítem conserva sus datos
  (escenario 31).
- El aviso de cambio de cantidad (abajo) es del cliente.

**Efectos**

- Todo el `PATCH` se aplica junto o no se aplica nada.
- Se recalculan los costos y los precios. **Si cambia la cantidad**, los costos
  por unidad se multiplican por la cantidad nueva y **los de lote quedan como
  están** (RN32, escenario 29): son importes cargados para la cantidad anterior.
  El aviso "Cambiaste la cantidad de 5 a 10: se recalcularon los costos por
  unidad, pero no los de lote. Revisá el material, los procesos tercerizados y el
  insumo de pintura." es del cliente.
- Los archivos nuevos de `documentIds` quedan asociados a la pieza del ítem, con
  la regla de [3.15](#archivo-y-pieza).

**Respuestas**

**`200 OK`**: el recurso cotización completo.

**`400 Bad Request`**

`VALIDATION_ERROR` (también con el cuerpo vacío) o `INVALID_PATH_PARAMETER`. Un
`id` de partida o de componente que no es de ese ítem (o de ese nivel) se
informa sobre su ruta ("El conjunto no tiene un componente con ese
identificador." en `components[0].id`; `components` en una pieza individual:
"Una pieza individual no tiene componentes"):

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "VALIDATION_ERROR",
	"message": "Los datos enviados no son válidos.",
	"path": "/api/quotations/2/items/2",
	"timestamp": "2026-11-20T13:20:00.000Z",
	"details": [
		{
			"field": "ownProcesses[0].id",
			"message": "El ítem no tiene un proceso propio con ese número."
		}
	]
}
```

Los demás `details` son los del alta, con los mismos `field` y `message`.

**`401`** · **`403`**.

**`404 Not Found`**: `QUOTATION_NOT_FOUND`, `QUOTATION_ITEM_NOT_FOUND` si el
ítem no existe o no es de esa cotización, o el recurso nuevo que no existe, cada uno con su `code`: `MATERIAL_NOT_FOUND`, `PROCESS_TYPE_NOT_FOUND`, `SUPPLIER_NOT_FOUND` o `FILE_NOT_FOUND`.

**`409 Conflict`**: `QUOTATION_NOT_DRAFT`, o `FILE_BELONGS_TO_OTHER_PART` si un
archivo de `documentIds` ya es de otra pieza.

**`422 Unprocessable Content`**: `ITEM_WITHOUT_COST`, como en el alta, si después
del cambio el costo total da 0,00; `ASSEMBLY_WITHOUT_COMPONENTS` si `components`
llega vacía en un conjunto o una reparación, o deja sin componentes a un
componente que es conjunto (Sprint 4).

**Orden de las validaciones:** el del alta, con estos cambios: en el paso 3
también se rechazan el cuerpo vacío, `type`, `part` y `material: null` en una
pieza individual; después
del paso 4 va el ítem que no existe o no es de la cotización
(`404 QUOTATION_ITEM_NOT_FOUND`); y en el paso 6 también van un `id` de componente
que no es del ítem y la pintura que llega sin todos sus campos a un ítem que no
tenía pintura (hay que mirar el ítem para saberlo), con un `details` por campo
faltante y el mensaje del alta.

---

#### `DELETE /quotations/{quotationId}/items/{itemId}`

Elimina un ítem de un borrador (CU-14, A6; HU-14.1, escenario 32).

**Rol requerido:** `EC`.

**Efectos**

- Se elimina el ítem con su descuento y sus vínculos con los archivos y, si es un
  conjunto o una reparación, **con todos sus componentes** en todos los niveles
  (Sprint 4). `{itemId}` es un ítem de primer nivel: un componente se elimina con
  el `PATCH` de su conjunto.
- **Si su pieza no figura en ningún otro ítem**, de esta ni de otra cotización,
  la pieza también se elimina; si figura, se conserva (RN47). Lo mismo con la
  pieza de cada componente eliminado.
- Los demás ítems se renumeran y se recalculan los totales. Las condiciones
  comerciales registradas se conservan.

La confirmación ("¿Seguro que querés eliminar el ítem …? La pieza P-450 rev. B no
figura en ningún otro ítem: también se elimina.") es del cliente: la arma con
`part.otherItemCount` del ítem (`0`: la pieza también se elimina; mayor a `0`:
se conserva) (D-97).

**Respuestas**

**`204 No Content`**: sin cuerpo.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`**
`QUOTATION_NOT_FOUND` o `QUOTATION_ITEM_NOT_FOUND`.

**`409 Conflict`**: `QUOTATION_NOT_DRAFT`.

**Orden de las validaciones:** `401` · `403` → `400 INVALID_PATH_PARAMETER` →
`404 QUOTATION_NOT_FOUND` → `404 QUOTATION_ITEM_NOT_FOUND` →
`409 QUOTATION_NOT_DRAFT`.

---

### 3.14 Condiciones comerciales

**Autenticación requerida:** Sí.
**Rol requerido:** `EC`. La lectura viene dentro de
[`GET /quotations/{quotationId}`](#get-quotationsquotationid).

La condición de pago, el descuento general, los descuentos por ítem y la seña de
una cotización (CU-14.3, RN02, RN25, RN26, RN27).

`commercialConditions` de la cotización:

| Campo                   | Tipo             | Nulo | Descripción                                                                         |
| ----------------------- | ---------------- | :--: | ----------------------------------------------------------------------------------- |
| `paymentTerms`          | String           |  No  | "Condición de pago" de la cotización (RN02)                                         |
| `generalDiscount`       | Object \| `null` |  Sí  | Descuento general: `percentage` y `reason`                                          |
| `downPaymentPercentage` | Number \| `null` |  Sí  | Porcentaje de la seña; `null` sin seña. El monto está en `totals.downPaymentAmount` |

Los descuentos por ítem están en el `discount` de cada ítem.
`commercialConditions` es `null` mientras no se registraron por primera vez
(escenario 11).

---

#### `PUT /quotations/{quotationId}/commercial-conditions`

Registra o reemplaza las condiciones comerciales de un borrador (CU-14.3).

**Rol requerido:** `EC`.

**Cuerpo de la petición**

Ejemplo de HU-14.3, escenario 1:

```json
{
	"paymentTerms": "30 días fecha factura",
	"generalDiscount": { "percentage": 3, "reason": "Cliente frecuente" },
	"itemDiscounts": [{ "itemId": 11, "percentage": 10, "reason": "Volumen" }],
	"downPaymentPercentage": 30
}
```

| Campo                   | Tipo             | Requerido | Restricciones                                                                                                                  |
| ----------------------- | ---------------- | :-------: | ------------------------------------------------------------------------------------------------------------------------------ |
| `paymentTerms`          | String           |    Sí     | "Condición de pago". No vacía (escenario 4). Hasta 200 caracteres. Sin el campo, `null` o solo espacios: se rechaza como vacía |
| `generalDiscount`       | Object \| `null` |    No     | `percentage` y `reason`, los dos obligatorios. `null` o sin el campo: sin descuento general                                    |
| `itemDiscounts`         | Object[]         |    No     | `itemId`, `percentage` y `reason`. Un ítem de esta cotización, sin repetir. Los ítems que no figuran quedan sin descuento      |
| `downPaymentPercentage` | Number \| `null` |    No     | "Seña". `null` o sin el campo: sin seña                                                                                        |

Porcentajes (descuentos y seña): **mayores a 0 y menores a 100, con hasta dos
decimales** (RN26, RN27): se aceptan de 0,01 a 99,99; 0, 100, −5 y 150 no
(escenario 7). Un porcentaje con más de dos decimales (`10.555`) se rechaza con
el mismo mensaje que uno fuera de rango. Motivo: no vacío, hasta 200 caracteres
(escenario 5). La condición de pago y el motivo se recortan (sin espacios al
principio ni al final) antes de validarlos: solo espacios cuenta como vacío, y
los 200 caracteres se cuentan sin esos espacios.

Los descuentos por ítem son de los ítems de la cotización (`items`), que son
todos de primer nivel (RN25): el material, los procesos, la pintura y los
repuestos son componentes del ítem, no ítems, y no tienen descuento propio. Un
`itemId` que no está en `items` de esta cotización responde "El ítem no es de
esta cotización.".

Es un **reemplazo completo**: quitar un descuento (escenario 10) es no enviarlo;
cambiarlo (escenario 9) es enviarlo con el porcentaje nuevo. Cada ítem tiene
como máximo un descuento, y un mismo descuento es general o de un ítem, nunca
las dos cosas (RN26).

**Lo que resuelve el cliente, no la API**

- **La condición de pago sugerida** (escenarios 2 y 3): si la cotización no
  tiene condiciones, el formulario propone `request.factory.paymentTerms` de la
  cotización ("Sugerida según la condición de pago de OxyCAM. La podés
  modificar."); si la fábrica no tiene, el campo queda vacío ("Metalúrgica
  Tecnovial no tiene condición de pago registrada: ingresala manualmente."). Si
  la cotización ya tiene condiciones, propone las registradas.
- **La vista previa** de precios mientras se edita y **el resumen** ("Confirmar
  condiciones") se calculan en el cliente con las fórmulas de
  [Cálculo de costos y precios](#cálculo-de-costos-y-precios). **Recién al
  confirmar el resumen** se llama a este endpoint (escenario 1); si el EC vuelve
  sin confirmar, no se registra nada y se conservan las condiciones anteriores
  (escenario 11).
- **Sin ítems** (escenario 12): la opción "Cargar condiciones" no está
  disponible.

**Efectos**

- Se registran la condición de pago, los descuentos y la seña.
- Se recalculan los precios de cada ítem —primero el descuento general y después
  el del ítem— y el precio final, y la seña sobre el precio final (RN25 a RN27).
  Si cambia un descuento, la seña se recalcula (escenario 8).
- No se registra en ningún historial (RN32).

Ejemplo del escenario 1 (ítem 1: costo 100.000, cantidad 1; ítem 2: costo
50.000, cantidad 4):

| Ítem      | Cálculo                                              | `unitPrice` | `totalPrice`   |
| --------- | ---------------------------------------------------- | ----------- | -------------- |
| 1         | 100.000 × 0,97 = 97.000; 97.000 × 0,90 = 87.300; ÷ 1 | 87.300,00   | 87.300,00      |
| 2         | 50.000 × 0,97 = 48.500; ÷ 4                          | 12.125,00   | 48.500,00      |
| **Final** | 87.300 + 48.500                                      |             | **135.800,00** |
| **Seña**  | 135.800 × 0,30                                       |             | **40.740,00**  |

En `totals`: `subtotal` 150.000, `generalDiscountAmount` 4.500 (3.000 + 1.500),
`itemDiscountsAmount` 9.700, `discountTotal` 14.200 y `downPaymentAmount`
40.740. El resumen del prototipo los muestra como "Subtotal sin descuentos",
"Descuento general · 3 %", "Descuentos por ítem", "Total de descuentos",
"Precio final" y "Seña · 30 %" ("A cobrar por adelantado").

**Respuestas**

**`200 OK`**: el recurso cotización completo, con las condiciones y los precios
recalculados. El prototipo muestra "Condiciones comerciales registradas. Precio
final: $ 135.800,00."

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`:

| Situación                                                              | `field`                                                     | `message`                                                                          |
| ---------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Condición de pago vacía, ausente, `null` o solo espacios (escenario 4) | `paymentTerms`                                              | "La condición de pago es obligatoria"                                              |
| Condición de pago de más de 200 caracteres                             | `paymentTerms`                                              | "La condición de pago admite hasta 200 caracteres"                                 |
| Descuento sin motivo (escenario 5)                                     | `generalDiscount.reason`, `itemDiscounts[0].reason`         | "El motivo del descuento es obligatorio"                                           |
| Motivo de más de 200 caracteres                                        | `generalDiscount.reason`, `itemDiscounts[0].reason`         | "El motivo del descuento admite hasta 200 caracteres"                              |
| Descuento sin porcentaje                                               | `generalDiscount.percentage`, `itemDiscounts[0].percentage` | "Ingresá el porcentaje del descuento"                                              |
| Porcentaje fuera de rango o con más de dos decimales (escenario 7)     | `…percentage`, `downPaymentPercentage`                      | "El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)" |
| Ítem que no es de la cotización                                        | `itemDiscounts[0].itemId`                                   | "El ítem no es de esta cotización."                                                |
| Ítem repetido                                                          | `itemDiscounts[1].itemId`                                   | "Cada ítem admite un solo descuento."                                              |

**`401`** · **`403`** · **`404`** `QUOTATION_NOT_FOUND`.

**`409 Conflict`**: `QUOTATION_NOT_DRAFT`. Cambiar las condiciones de una
cotización emitida es CU-18, de un sprint posterior.

**`422 Unprocessable Content`**: `QUOTATION_WITHOUT_ITEMS` (escenario 12), con el
mensaje "Las condiciones comerciales se cargan cuando la cotización tiene al
menos un ítem."

**Orden de las validaciones**

Si coinciden varios errores, responde el primero de esta lista:

1. Sin sesión o sin permiso → `401` · `403`.
2. Cuerpo inválido (campos, porcentajes y motivos de la tabla del `400`, sin
   mirar la cotización) → `400 VALIDATION_ERROR`, con todos los `details` de
   este paso juntos.
3. La cotización no existe → `404 QUOTATION_NOT_FOUND`.
4. Ítems que no son de la cotización o repetidos → `400 VALIDATION_ERROR`.
5. La cotización no está en `DRAFT` → `409 QUOTATION_NOT_DRAFT`.
6. La cotización no tiene ítems → `422 QUOTATION_WITHOUT_ITEMS`.

---

### 3.15 Archivos: /files

**Autenticación requerida:** Sí.
**Rol requerido:** subida `ERP` (a través de la solicitud o, desde el Sprint 4, de
la cotización); lectura `ERP` o `EC` y, desde el Sprint 4, `JT` para los
archivos de las órdenes de trabajo.

Documentación técnica de las solicitudes: PDF de la solicitud, planos, fotos de
pieza patrón y modelos 3D (CU-13, RN03, RN06, RN47, RNF07, RNF17) y, desde el
Sprint 4, el documento de la orden de compra
([3.16](#316-órdenes-de-compra)). Esta sección
define cómo se suben, cómo se preparan sus vistas previas y cómo se ven, se
imprimen y se descargan (D-83). La tarea
`docs/dominio/historias-de-usuario/sprint3/task-archivos-y-previsualizaciones.md`
(DTC-245) describe el flujo completo, con sus criterios de aceptación.

**Principio:** el backend prepara todo cuando se sube el archivo. El cliente
nunca convierte formatos: solo muestra versiones ya listas para la web. **La
descarga siempre entrega el archivo original**, nunca el convertido.

#### Ciclo de un archivo

```
1. POST /quotation-requests                                     → se registra la solicitud
2. POST /quotation-requests/{requestId}/documents               → registro del archivo + URL firmada de subida
3. PUT <uploadUrl>                                              → el cliente sube el original directo a S3
4. POST /quotation-requests/{requestId}/documents/{fileId}/confirm → el backend verifica y encola el procesamiento
5. (worker)                                                     → miniatura y vista web → READY o NO_PREVIEW
```

**Todo archivo pertenece a una solicitud desde que se crea**: no hay archivos
sueltos (D-87). La excepción es el documento de una orden de compra, que
pertenece a la cotización desde que se crea y se usa en la orden de compra; si a
las 24 horas ninguna orden lo usó, se elimina (Sprint 4, D-109). La subida la hace el subsistema dueño de la solicitud, que la
valida y registra el archivo en `files` (ADR-014). Si el ERP cancela el alta
antes de confirmar, no se registró nada y no se subió ningún archivo (HU-13,
escenario 16).

Un archivo cuyo registro se creó pero cuya subida **nunca se confirmó** (el
navegador se cerró, la subida falló) no aparece en `documents` y el backend lo
elimina 24 horas después de creado. Mientras tanto, el ERP puede reintentar.

Un archivo **no se modifica**: si cambia, se sube como un archivo nuevo (D-86).

#### Archivo y pieza

Un archivo puede quedar asociado a **una pieza** (D-94). Cuando el EC vincula un
archivo a un ítem ([3.13](#313-ítems-y-piezas)):

- si el archivo todavía no tiene pieza, pasa a ser de la pieza del ítem;
- si ya es de la misma pieza, no cambia;
- si es de **otra** pieza, se rechaza con `409 FILE_BELONGS_TO_OTHER_PART`.

Así, los planos de una pieza a lo largo del tiempo son los archivos con su
`partId`, aunque hayan llegado en solicitudes distintas. Si la pieza se elimina
(RN47), los archivos quedan sin pieza.

#### Procesamiento en segundo plano

Al confirmar la subida, el backend encola una tarea. Un proceso aparte (worker)
genera dos **derivados** por archivo y los guarda junto al original:

| Original             | `category` | Miniatura (`thumbnailUrl`)            | Vista web (`GET …/preview`) | `previewFormat` |
| -------------------- | ---------- | ------------------------------------- | --------------------------- | --------------- |
| PDF                  | `TWO_D`    | PNG de la primera página              | El mismo PDF                | `PDF`           |
| DWG, DXF             | `TWO_D`    | PNG                                   | PDF generado del dibujo     | `PDF`           |
| STEP, STP, IGES, IGS | `THREE_D`  | PNG renderizado en vista isométrica ¹ | GLB comprimido con Draco    | `GLB`           |
| STL, OBJ             | `THREE_D`  | PNG renderizado ¹                     | GLB                         | `GLB`           |
| SLDPRT               | `THREE_D`  | No tiene                              | No tiene                    | -               |
| JPG, JPEG, PNG       | `IMAGE`    | PNG reducido                          | La misma imagen             | `IMAGE`         |
| XLSX (Sprint 4)      | `OTHER`    | No tiene                              | No tiene                    | -               |

¹ Hasta 10 MB (10.485.760 bytes) inclusive se dibuja del modelo; por encima es una
miniatura genérica, la misma para todos (D-129).

- Mientras procesa, el archivo está en `PROCESSING`. Al terminar pasa a `READY`.
- Si la conversión falla, pasa a `NO_PREVIEW` y el backend registra el error en
  su log. **El original se sigue pudiendo descargar.**
- Un archivo que no entra en los límites de tiempo o memoria de la conversión
  también queda en `NO_PREVIEW`, aunque esté dentro del tamaño máximo (D-129).
- Los derivados **no se regeneran**.
- Para los modelos 3D, el backend **puede** generar además un **PDF imprimible**
  con las vistas estándar (frente, lateral e isométrica). Es opcional: si existe,
  `hasPrintable` es `true` (D-85).
- La cola y los conversores son decisiones de implementación (ADR-017 y
  ADR-026). El contrato fija solo los estados y los formatos de salida.

#### El recurso archivo

Es lo que devuelven estos endpoints y lo que viene en `documents` de una
solicitud ([3.11](#311-solicitudes-de-cotización)) y de cada ítem
([3.13](#313-ítems-y-piezas)):

```json
{
	"id": "c4d8e2f6-9a13-4b57-8c0d-2e4f6a8b0c12",
	"type": "MODEL_3D",
	"category": "THREE_D",
	"fileName": "P-4501 Camisa bomba.step",
	"extension": "step",
	"sizeBytes": 3993600,
	"status": "READY",
	"thumbnailUrl": "https://<bucket>.s3.amazonaws.com/files/c4d8e2f6-…/thumbnail.png?X-Amz-Expires=3600&X-Amz-Signature=…",
	"hasPrintable": false,
	"partId": 3
}
```

| Campo          | Tipo              | Nulo | Descripción                                                                                         |
| -------------- | ----------------- | :--: | --------------------------------------------------------------------------------------------------- |
| `id`           | String (UUID)     |  No  | Identificador único. Es un UUID, no un entero (D-91)                                                |
| `type`         | `DocumentType`    |  No  | Grupo de la solicitud: PDF de la solicitud, plano, foto de pieza patrón o modelo 3D; o documento de orden de compra o de cotización (Sprint 4) |
| `category`     | `FileCategory`    |  No  | Clase de vista: `TWO_D`, `THREE_D`, `IMAGE` u `OTHER` (Sprint 4). Sale de la extensión              |
| `fileName`     | String            |  No  | Nombre original, con su extensión                                                                   |
| `extension`    | String            |  No  | Extensión en minúsculas                                                                             |
| `sizeBytes`    | Integer           |  No  | Tamaño del original en bytes                                                                        |
| `status`       | `PreviewStatus`   |  No  | `PROCESSING`, `READY` o `NO_PREVIEW`                                                                |
| `thumbnailUrl` | String \| `null`  |  Sí  | URL firmada de la miniatura, **vence en 1 hora**. `null` si `status` no es `READY`                  |
| `hasPrintable` | Boolean           |  No  | `true` si hay un PDF imprimible generado (solo modelos 3D, ver arriba)                              |
| `partId`       | Integer \| `null` |  Sí  | Pieza a la que quedó asociado el archivo al vincularlo a un ítem; `null` si todavía no tiene (D-94) |

**Las URLs firmadas se piden cada vez y nunca se guardan en el cliente** (D-84):
cada respuesta trae URLs nuevas.

**Quién accede (D-88, D-110, D-123):** los archivos los ven y los descargan los
usuarios con acceso a las solicitudes y cotizaciones (`ERP` o `EC`). Desde el
Sprint 4, el **Jefe de Taller** (`JT`) ve y descarga los archivos vinculados al
ítem de una orden de trabajo **y a sus componentes, en todos los niveles** (los
`documents` de
[`GET /work-orders/{workOrderId}`](#get-work-ordersworkorderid)), porque los
necesita para fabricar (`07-matriz-rbac.md`, "Ver o descargar planos y diseños
3D"). Para cualquier otro usuario, o para el `JT` con un archivo que no es de una
OT, el archivo no existe: `404 FILE_NOT_FOUND`. El documento de una cotización
(`QUOTE_DOCUMENT`) lo ven `ERP` y `EC`; el `JT` no (D-128).

**Cómo lo usa el prototipo**

- **Miniaturas.** En el detalle de la solicitud (fotos) y en los pasos de carga
  del ítem ("Plano del ítem", cada archivo vinculado con su miniatura y su tipo:
  "Plano DWG", "Modelo 3D"). Se muestra `thumbnailUrl` directo.
    - `PROCESSING`: indicador de carga; el cliente consulta
      [`GET /files/{fileId}`](#get-filesfileid) periódicamente hasta que cambie.
    - `NO_PREVIEW`: el ícono del tipo de archivo y solo la opción de descargar.
- **"Ver en grande".** Al tocar una miniatura se abre una ventana con la vista
  previa grande. **Recién al abrirla** se pide
  [`GET /files/{fileId}/preview`](#get-filesfileidpreview) y se cargan los visores
  con import dinámico (no están en el bundle inicial):
    - `PDF`: pdf.js, con zoom y cambio de páginas. El pie dice "Vista generada por
      el sistema a partir del DWG (convertido a PDF)." o "Vista del PDF original.";
    - `GLB`: three.js con `GLTFLoader`, `DRACOLoader` y `OrbitControls` ("Arrastrá
      para girar · rueda para acercar"). Pie: "Vista generada por el sistema a
      partir del STEP (convertido a un formato liviano para la web).";
    - `IMAGE`: la imagen, con zoom.

    Al cerrar la ventana, el cliente libera los recursos de three.js (geometrías,
    materiales, texturas y renderer).

- **Botones de la ventana:** "Descargar original", "Imprimir" y, en los 3D,
  "Restablecer vista" (solo del cliente: vuelve la cámara a la vista inicial).
    - "Descargar original": [`GET /files/{fileId}/download`](#get-filesfileiddownload)
      y navegar a la URL devuelta.
    - "Imprimir", 2D: cargar el PDF de la vista en un iframe oculto y llamar a
      `print()`, para que salga a escala. Imágenes: imprimir la imagen.
    - "Imprimir", 3D: si `hasPrintable`, el PDF de
      [`GET /files/{fileId}/printable`](#get-filesfileidprintable); si no, capturar
      la vista actual del visor como imagen e imprimirla.

**Almacenamiento (S3):** tiene que permitir CORS desde el origen del frontend y
peticiones parciales (`Range`), que usan pdf.js y three.js (D-84).

**Identificador en la ruta:** `{fileId}` es un UUID. Si no lo es, la respuesta es
`400 INVALID_PATH_PARAMETER`.

---

#### `POST /quotation-requests/{requestId}/documents`

Pide permiso para subir un archivo a una solicitud (CU-13, paso 13).

**Rol requerido:** `ERP`.

Se usa justo después del alta de la solicitud, una vez por archivo, y también para
reintentar una subida que falló. La solicitud tiene que estar en `PENDING` o
`IN_QUOTATION`.

**Cuerpo de la petición**

```json
{
	"type": "MODEL_3D",
	"fileName": "P-4501 Camisa bomba.step",
	"mimeType": "application/step",
	"sizeBytes": 3993600
}
```

| Campo       | Tipo           | Requerido | Restricciones                                                                                     |
| ----------- | -------------- | :-------: | ------------------------------------------------------------------------------------------------- |
| `type`      | `DocumentType` |    Sí     | El grupo del formulario en el que se cargó                                                        |
| `fileName`  | String         |    Sí     | Nombre original. No vacío. Hasta 255 caracteres. Su extensión tiene que ser una de las del `type` |
| `mimeType`  | String         |    Sí     | Tipo MIME que informa el navegador. Informativo: lo que se valida es la extensión                 |
| `sizeBytes` | Integer        |    Sí     | Tamaño en bytes. Mayor a 0 y hasta **50 MB** (52.428.800) (RNF07)                                 |

**Efectos**

- Se crea el registro del archivo, **ya asociado a la solicitud**, en
  `PROCESSING` y a nombre del usuario de la sesión. No aparece en `documents`
  hasta que se confirma la subida.
- Se devuelve una **URL firmada de subida** a S3, que vence en **30 minutos**.

**Respuestas**

**`201 Created`**

```json
{
	"file": {
		"id": "c4d8e2f6-9a13-4b57-8c0d-2e4f6a8b0c12",
		"type": "MODEL_3D",
		"category": "THREE_D",
		"fileName": "P-4501 Camisa bomba.step",
		"extension": "step",
		"sizeBytes": 3993600,
		"status": "PROCESSING",
		"thumbnailUrl": null,
		"hasPrintable": false,
		"partId": null
	},
	"upload": {
		"method": "PUT",
		"url": "https://<bucket>.s3.amazonaws.com/files/c4d8e2f6-…/original?X-Amz-Expires=1800&X-Amz-Signature=…",
		"headers": { "Content-Type": "application/step" },
		"expiresAt": "2026-11-20T13:11:00.000Z"
	}
}
```

El cliente sube el archivo con `upload.method` a `upload.url`, con los
`upload.headers` tal cual, **sin** `Authorization` y sin pasar por la API.

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`. Es donde se rechaza un archivo por formato o
tamaño (HU-13, escenarios 9 y 10):

| Situación                   | `field`     | `message`                                                                                   |
| --------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| Formato no permitido        | `fileName`  | "El archivo «plano.doc» no tiene un formato permitido. Formatos admitidos: PDF, DWG o DXF." |
| Más de 50 MB                | `sizeBytes` | "«brida.step» supera el tamaño máximo permitido: 50 MB por archivo."                        |
| Segundo PDF de la solicitud | `type`      | "Se admite un solo PDF de la solicitud."                                                    |
| Falta un dato               | el campo    | "Ingresá …"                                                                                 |

También `INVALID_PATH_PARAMETER` si `requestId` no es un entero.

**`401`** · **`403`** · **`404`** `QUOTATION_REQUEST_NOT_FOUND`.

**`409 Conflict`**: `QUOTATION_REQUEST_CLOSED`, si la solicitud está en
`CONCLUDED` o `DISMISSED`.

---

#### `POST /quotation-requests/{requestId}/documents/{fileId}/confirm`

Confirma que el archivo ya se subió y encola su procesamiento.

**Rol requerido:** `ERP`.

**Cuerpo de la petición:** no requiere cuerpo.

**Efectos**

- El backend verifica que el original esté en S3 y que su tamaño coincida con
  `sizeBytes`.
- Desde ahí, el archivo aparece en los `documents` de la solicitud.
- Encola la generación de los derivados. El archivo sigue en `PROCESSING` hasta
  que el worker termine.
- Confirmar dos veces no encola dos tareas: la segunda responde `200` con el
  estado actual.

**Respuestas**

**`200 OK`**: el recurso archivo.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`**
`QUOTATION_REQUEST_NOT_FOUND`, o `FILE_NOT_FOUND` si el archivo no es de esa
solicitud.

**`409 Conflict`**: `FILE_NOT_UPLOADED`, si el original no está en S3 (la subida
no terminó o falló). El cliente puede reintentar la subida mientras la URL esté
vigente, o pedir otra con `POST …/documents`.

**`422 Unprocessable Content`**: `FILE_SIZE_MISMATCH`, si el tamaño subido no
coincide con el declarado o supera los 50 MB. El archivo se descarta.

---

#### `GET /files/{fileId}`

Obtiene un archivo con su estado y su miniatura. Lo usa el cliente para
consultar periódicamente un archivo en `PROCESSING`.

**Rol requerido:** `ERP` o `EC`; `JT` para los archivos de una orden de trabajo (D-110, D-123).

**`200 OK`** con el recurso archivo · **`400`** `INVALID_PATH_PARAMETER` ·
**`401`** · **`403`** · **`404`** `FILE_NOT_FOUND` (también si la subida nunca se
confirmó).

---

#### `GET /files/{fileId}/preview`

Devuelve la vista web del archivo, para la ventana "Ver en grande".

**Rol requerido:** `ERP` o `EC`; `JT` para los archivos de una orden de trabajo (D-110, D-123).

**Respuestas**

**`200 OK`**

```json
{
	"fileId": "c4d8e2f6-9a13-4b57-8c0d-2e4f6a8b0c12",
	"category": "THREE_D",
	"previewFormat": "GLB",
	"url": "https://<bucket>.s3.amazonaws.com/files/c4d8e2f6-…/preview.glb?X-Amz-Expires=3600&X-Amz-Signature=…",
	"expiresAt": "2026-11-20T14:11:00.000Z"
}
```

| Campo           | Tipo              | Descripción                                                  |
| --------------- | ----------------- | ------------------------------------------------------------ |
| `fileId`        | String (UUID)     | El archivo                                                   |
| `category`      | `FileCategory`    | Clase de vista                                               |
| `previewFormat` | `PreviewFormat`   | `PDF`, `GLB` o `IMAGE`: qué visor usar                       |
| `url`           | String            | URL firmada de la vista, **vence en 1 hora**. Admite `Range` |
| `expiresAt`     | String (ISO 8601) | Vencimiento de la URL                                        |

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`**
`FILE_NOT_FOUND`.

**`409 Conflict`**

- `PREVIEW_NOT_READY`: el archivo está en `PROCESSING`.
- `PREVIEW_NOT_AVAILABLE`: el archivo está en `NO_PREVIEW`; solo se puede
  descargar el original.

---

#### `GET /files/{fileId}/printable`

Devuelve el PDF imprimible de un modelo 3D, con sus vistas estándar.

**Rol requerido:** `ERP` o `EC`; `JT` para los archivos de una orden de trabajo (D-110, D-123).

**`200 OK`**: `{ fileId, url, expiresAt }`, con una URL firmada del PDF que vence
en 1 hora.

**`400`** · **`401`** · **`403`** · **`404`** `FILE_NOT_FOUND`, o
`PRINTABLE_NOT_AVAILABLE` si el archivo no tiene PDF imprimible (`hasPrintable` en
`false`). En ese caso el cliente imprime la vista actual del visor.

---

#### `GET /files/{fileId}/download`

Devuelve la URL para descargar el **archivo original**, tal como se subió
(RNF17). Disponible en cualquier `status`, también en `NO_PREVIEW`.

**Rol requerido:** `ERP` o `EC`; `JT` para los archivos de una orden de trabajo (D-110, D-123).

**Efectos:** **cada pedido queda registrado** en la auditoría de descargas, con
el usuario, el archivo y la fecha y hora (D-89). El registro no se expone por la
API y no se puede modificar ni borrar.

**Respuestas**

**`200 OK`**

```json
{
	"fileId": "6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b02",
	"url": "https://<bucket>.s3.amazonaws.com/files/6b1f2c3d-…/original?response-content-disposition=attachment…&X-Amz-Expires=300&X-Amz-Signature=…",
	"expiresAt": "2026-11-20T12:46:00.000Z",
	"fileName": "EDA-PL-1043 Eje transmisión.pdf"
}
```

La URL **vence en 5 minutos** y descarga el archivo con su nombre original. El
cliente navega a ella apenas la recibe.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`**
`FILE_NOT_FOUND`.

---

### 3.16 Órdenes de compra

**Autenticación requerida:** Sí.
**Rol requerido:** `ERP` para registrarla; la lectura viene dentro de
[`GET /quotations/{quotationId}`](#get-quotationsquotationid) (`ERP` o `EC`).

La orden de compra es la aprobación del cliente: adjudica la cotización total o
parcialmente y hace que cada ítem aprobado pase a producción con su precio y su
fecha de entrega (CU-23, DTC-10; RN33, RN34, RN37, RN38; transiciones C8, C9 y O1
de `06-maquinas-de-estado.md`). Es **única** para cada cotización: los ítems que
no incluye quedan sin adjudicar en forma definitiva.

| Tipo       | Número                                     | Fecha       | Documento                                                     |
| ---------- | ------------------------------------------ | ----------- | ------------------------------------------------------------- |
| `FORMAL`   | Obligatorio (el del cliente)               | Obligatoria | Obligatorio: PDF, XLSX, JPG o PNG, hasta 50 MB                |
| `INFORMAL` | No tiene: referencia interna `OCI-COT-123-1` | Obligatoria | Opcional (por ejemplo, la captura del mensaje de WhatsApp)    |

**Cómo se registra** (D-109, D-111):

```
1. POST /quotations/{quotationId}/purchase-order-documents             → registro del documento + URL firmada (si hay documento)
2. PUT <uploadUrl>                                                      → el cliente sube el documento directo a S3
3. POST /quotations/{quotationId}/purchase-order-documents/{fileId}/confirm → el backend verifica la subida
4. POST /quotations/{quotationId}/purchase-order                        → registra la orden con documentId: adjudica y crea las OT
```

El documento se sube **antes** de registrar la orden, asociado a la cotización,
para que la orden se registre en un solo paso atómico (RNF11). Un documento que
ninguna orden de compra usa a las **24 horas** de subido se elimina, igual que
una subida sin confirmar (D-87).

El recurso orden de compra viene en `purchaseOrder` de la cotización:

| Campo            | Tipo                | Nulo | Descripción                                                                                       |
| ---------------- | ------------------- | :--: | ------------------------------------------------------------------------------------------------- |
| `type`           | `PurchaseOrderType` |  No  | "Formal" o "Informal"                                                                             |
| `number`         | String \| `null`    |  Sí  | "N.º de orden de compra" del cliente. `null` en una informal                                      |
| `reference`      | String              |  No  | Lo que se muestra como número: `number` en una formal; `OCI-` + número de la cotización en una informal (`OCI-COT-123-1`) |
| `date`           | String (fecha)      |  No  | "Fecha" de la orden de compra, `AAAA-MM-DD`                                                       |
| `document`       | Object \| `null`    |  Sí  | El documento ([recurso archivo](#el-recurso-archivo), `type` `PURCHASE_ORDER`); `null` si no tiene |
| `notes`          | String \| `null`    |  Sí  | "Observaciones": la justificación de los precios ajustados                                        |
| `totalAmount`    | Number              |  No  | "Total pactado": suma de `agreedTotalPrice` de los ítems adjudicados                               |
| `registeredAt`   | String (ISO 8601)   |  No  | Fecha y hora del registro                                                                          |
| `registeredBy`   | Object              |  No  | El ERP que la registró: `id`, `firstName` y `lastName`                                             |

Y cada ítem de **primer nivel** de la cotización suma (en todos los estados; con
valor desde la adjudicación):

| Campo              | Tipo              | Nulo | Descripción                                                                                                           |
| ------------------ | ----------------- | :--: | --------------------------------------------------------------------------------------------------------------------- |
| `awarded`          | Boolean \| `null` |  Sí  | `true` si la orden de compra lo incluyó, `false` si no (sin adjudicar en forma definitiva). `null` antes de la orden |
| `agreedUnitPrice`  | Number \| `null`  |  Sí  | "Precio pactado" por unidad. Fijo desde la adjudicación: no se modifica nunca (RN34). `null` si no está adjudicado   |
| `agreedTotalPrice` | Number \| `null`  |  Sí  | `agreedUnitPrice × quantity`, a dos decimales. `null` si no está adjudicado                                          |
| `workOrder`        | Object \| `null`  |  Sí  | Su orden de trabajo: `id`, `code`, `status`, `delayed` y `agreedDeliveryDate` ([3.17](#317-órdenes-de-trabajo-work-orders)). `null` si no está adjudicado |

Los componentes de un conjunto no tienen estos campos: se adjudica el conjunto
entero y genera **una** orden de trabajo (escenario 6).

El **ajuste del precio pactado no va al historial** de la cotización (RN32,
escenario 9): queda justificado en `notes`. El historial registra solo el cambio
de estado a `AWARDED` o `PARTIALLY_AWARDED`.

---

#### `POST /quotations/{quotationId}/purchase-order-documents`

Pide permiso para subir el documento de una orden de compra (CU-23, paso del
documento; escenario 16). Es el paso 2 del
[ciclo de un archivo](#ciclo-de-un-archivo) de 3.15, sobre la cotización en lugar
de la solicitud.

**Rol requerido:** `ERP`.

La cotización tiene que estar en `QUOTED` y vigente. Se puede pedir más de una
vez (por ejemplo, para reemplazar un documento elegido por error): la orden usa
el que indique su `documentId`.

**Cuerpo de la petición**

```json
{
	"fileName": "OC 4587 EDASA.pdf",
	"mimeType": "application/pdf",
	"sizeBytes": 184320
}
```

| Campo       | Tipo    | Requerido | Restricciones                                                                     |
| ----------- | ------- | :-------: | --------------------------------------------------------------------------------- |
| `fileName`  | String  |    Sí     | Nombre original. No vacío. Hasta 255 caracteres. Extensión `pdf`, `xlsx`, `jpg`, `jpeg` o `png` |
| `mimeType`  | String  |    Sí     | Tipo MIME que informa el navegador. Informativo: lo que se valida es la extensión |
| `sizeBytes` | Integer |    Sí     | Tamaño en bytes. Mayor a 0 y hasta **50 MB** (52.428.800)                         |

El `type` no se envía: siempre es `PURCHASE_ORDER`.

**Efectos**

- Se crea el registro del archivo, **asociado a la cotización**, a nombre del
  usuario de la sesión, y se devuelve una URL firmada de subida que vence en
  **30 minutos**, igual que en
  [`POST /quotation-requests/{requestId}/documents`](#post-quotation-requestsrequestiddocuments).
- El documento no aparece en la cotización hasta que una orden de compra lo usa.

**Respuestas**

**`201 Created`**: `{ file, upload }`, con la forma de
[`POST /quotation-requests/{requestId}/documents`](#post-quotation-requestsrequestiddocuments).
`file.type` es `PURCHASE_ORDER`; un XLSX tiene `category` `OTHER`.

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`. Es donde se rechaza el documento por formato o
tamaño, sin perder los demás datos del formulario (escenario 16):

| Situación            | `field`     | `message`                                                                  |
| -------------------- | ----------- | -------------------------------------------------------------------------- |
| Formato no permitido | `fileName`  | "«orden.doc» no es un formato admitido: subí un PDF, XLSX, JPG o PNG."     |
| Más de 50 MB         | `sizeBytes` | "«orden.pdf» pesa 62,4 MB: el máximo es 50 MB."                            |
| Falta un dato        | el campo    | "Ingresá …"                                                                |

También `INVALID_PATH_PARAMETER` si `quotationId` no es un entero.

**`401`** · **`403`** (cualquier rol sin `ERP`) · **`404`** `QUOTATION_NOT_FOUND`.

**`409 Conflict`**: `QUOTATION_NOT_QUOTED` si no está en `QUOTED`;
`QUOTATION_EXPIRED` si está en `QUOTED` pero su `expiresAt` ya pasó.

---

#### `POST /quotations/{quotationId}/purchase-order-documents/{fileId}/confirm`

Confirma que el documento ya se subió.

**Rol requerido:** `ERP`.

**Cuerpo de la petición:** no requiere cuerpo.

**Efectos:** los de
[`POST …/documents/{fileId}/confirm`](#post-quotation-requestsrequestiddocumentsfileidconfirm):
verifica el original en S3 y su tamaño y encola la vista previa (un PDF, una
imagen); un XLSX queda directamente en `NO_PREVIEW`. Confirmar dos veces responde
`200` con el estado actual.

**Respuestas**

**`200 OK`**: el recurso archivo.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`**
`QUOTATION_NOT_FOUND`, o `FILE_NOT_FOUND` si el archivo no es un documento de
orden de compra de esa cotización.

**`409 Conflict`**: `FILE_NOT_UPLOADED`, si el original no está en S3.

**`422 Unprocessable Content`**: `FILE_SIZE_MISMATCH`, si el tamaño no coincide o
supera los 50 MB. El archivo se descarta.

---

#### `POST /quotations/{quotationId}/purchase-order`

Registra la orden de compra de una cotización: la adjudica total o parcialmente y
crea una orden de trabajo por cada ítem adjudicado (CU-23).

**Rol requerido:** `ERP` (escenario 23).

**Cuerpo de la petición**

Orden formal que adjudica los dos ítems, sin ajustar precios (escenario 1):

```json
{
	"type": "FORMAL",
	"number": "4587",
	"date": "2026-12-14",
	"documentId": "9d2e4f60-7a81-4b3c-9e5d-1f2a3b4c5d6e",
	"notes": null,
	"items": [
		{ "itemId": 41, "agreedUnitPrice": 87300 },
		{ "itemId": 42, "agreedUnitPrice": 12125 }
	]
}
```

Orden informal que adjudica los dos ítems y ajusta el precio del ítem 2
(escenarios 9 y 13):

```json
{
	"type": "INFORMAL",
	"number": null,
	"date": "2026-12-14",
	"documentId": null,
	"notes": "El cliente negoció 12.000 por unidad por teléfono.",
	"items": [
		{ "itemId": 41, "agreedUnitPrice": 87300 },
		{ "itemId": 42, "agreedUnitPrice": 12000 }
	]
}
```

| Campo                       | Tipo                | Requerido | Restricciones                                                                                                                                  |
| --------------------------- | ------------------- | :-------: | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`                      | `PurchaseOrderType` |    Sí     | "Formal" o "Informal"                                                                                                                          |
| `number`                    | String \| `null`    |  Formal   | "N.º de orden de compra". Obligatorio en `FORMAL`, hasta 60 caracteres. En `INFORMAL` tiene que venir `null` o no venir (D-111)               |
| `date`                      | String (fecha)      |    Sí     | "Fecha", `AAAA-MM-DD`. Entre `quotedAt` de la cotización y la fecha del día, ambos inclusive (escenario 15)                                     |
| `documentId`                | String (UUID) \| `null` | Formal | El documento subido con [`POST …/purchase-order-documents`](#post-quotationsquotationidpurchase-order-documents) y confirmado. Obligatorio en `FORMAL`; opcional en `INFORMAL` |
| `notes`                     | String \| `null`    | Si se ajusta un precio | "Observaciones", hasta 1000 caracteres. Obligatorias si algún `agreedUnitPrice` difiere del `unitPrice` cotizado del ítem (escenario 10) |
| `items`                     | Object[]            |    Sí     | Los ítems **adjudicados**, al menos uno (escenario 7). Los que no vienen quedan sin adjudicar                                                   |
| `items[].itemId`            | Integer             |    Sí     | Un ítem de **primer nivel** de esta cotización (escenario 6), sin repetir                                                                      |
| `items[].agreedUnitPrice`   | Number              |    Sí     | "Precio pactado" por unidad: mayor a 0, hasta dos decimales (escenario 11). El cliente lo precarga con `unitPrice` del ítem, descuentos incluidos (escenario 8) |

**Cuándo se admite**

| Situación de la cotización                                                     | Resultado                       |
| ------------------------------------------------------------------------------ | ------------------------------- |
| `QUOTED` con `expiresAt` igual o posterior a la fecha del día                  | Se registra                     |
| `QUOTED` con `expiresAt` anterior a la fecha del día (escenario 17)            | `409 QUOTATION_EXPIRED`         |
| `DRAFT`, `EXPIRED`, `AWARDED` o `PARTIALLY_AWARDED` (escenarios 2 y 12)        | `409 QUOTATION_NOT_QUOTED`      |

Dos registros simultáneos de la misma cotización: el segundo responde
`409 QUOTATION_NOT_QUOTED` (la orden es única).

**Lo que resuelve el cliente, no la API**

- **La opción** (escenario 2): "Registrar orden de compra" se ofrece solo al ERP
  y solo en `QUOTED`. Si `expiresAt` ya pasó, el prototipo no abre el formulario:
  "La oferta de COT-123-1 venció el … y no puede adjudicarse, aunque el control
  diario todavía no la marcó como Vencido. Si el cliente sigue interesado, el
  Encargado de Cotización puede recotizarla." (escenario 17).
- **El formulario:** tipo (segmentado "Formal / Informal"), número, fecha (hoy por
  defecto; "Entre el 04/12/2026 (emisión de la cotización) y hoy."), documento,
  observaciones y la tabla de ítems de primer nivel, todos seleccionados, con su
  precio pactado precargado, su total y su entrega pactada
  (`date` + `deliveryDays` días hábiles). Un conjunto dice "conjunto con 2
  componentes".
- **El resumen y la confirmación** (escenario 20): "Registrar orden de compra"
  con número o referencia, fecha, ítems adjudicados, total y el estado al que
  pasa la cotización, y el aviso "La orden de compra es única para esta
  cotización. Los ítems no seleccionados (ítem 2) no podrán adjudicarse después.
  Los precios pactados no podrán modificarse." La API se llama recién al
  confirmar.
- **Cancelar o no confirmar** (escenario 21) no llama a la API: "Se descartan los
  datos cargados: la orden de compra no se registra y la cotización sigue en
  Cotizado." Un documento ya subido y no usado se elimina a las 24 horas.

**Efectos** (todo en una sola transacción: si algo falla, no cambia nada, la
cotización sigue en `QUOTED` y el cliente conserva los datos para reintentar;
escenario 22; RNF11)

- Se registra la orden de compra con su tipo, número o referencia, fecha,
  documento, observaciones, el usuario de la sesión y la fecha y hora
  (escenarios 1 y 13).
- Cada ítem de primer nivel queda `awarded` en `true` (con su
  `agreedUnitPrice`) o en `false` en forma definitiva (escenario 5).
- La cotización pasa a `AWARDED` si se adjudicaron **todos** sus ítems, o a
  `PARTIALLY_AWARDED` si quedó alguno afuera (escenarios 1 y 5). El cambio queda
  en `history` con el usuario.
- Se crea **una orden de trabajo por ítem adjudicado** (no por componente;
  escenario 6), con número correlativo `OT-0001`, `OT-0002`… (D-113), la cantidad
  y la descripción del ítem, y:
    - **estado inicial** `PENDING_MATERIAL_PURCHASE` si el ítem o **alguno de sus
      componentes**, en cualquier nivel, tiene material cotizado; si no,
      `PENDING_CONSTRUCTION` (escenarios 3 y 4; RN37);
    - **fecha de entrega pactada** = `date` + `deliveryDays` del ítem en **días
      hábiles** (lunes a viernes; un feriado que cae de lunes a viernes cuenta
      como hábil, como el vencimiento) (escenario 1; RN38);
    - el precio pactado del ítem queda congelado (RN34);
    - su historial empieza con su estado inicial.
- La solicitud **evalúa su cierre** (T5): si todas sus cotizaciones quedaron en
  un estado final, pasa a `CONCLUDED` (escenario 18); si tiene otra cotización
  `DRAFT` o `QUOTED`, sigue en `IN_QUOTATION` (escenario 19).
- El documento queda vinculado a la orden de compra.

Ejemplo de HU (escenario 1): `COT-123-1` emitida el 04/12/2026, ítem 1 (1 unidad,
87.300,00, plazo 10 días hábiles, con material) e ítem 2 (4 unidades, 12.125,00,
plazo 5 días hábiles, sin material); orden formal del lunes 14/12/2026 con los
dos ítems:

| Ítem | Precio pactado | Total pactado | Orden de trabajo                                   | Entrega pactada      |
| ---- | -------------- | ------------- | -------------------------------------------------- | -------------------- |
| 1    | 87.300,00      | 87.300,00     | `OT-0051`, `PENDING_MATERIAL_PURCHASE`             | lunes 28/12/2026     |
| 2    | 12.125,00      | 48.500,00     | `OT-0052`, `PENDING_CONSTRUCTION`                  | lunes 21/12/2026     |
|      |                | **135.800,00** | `COT-123-1` → `AWARDED`; si es su única cotización, `COT-123` → `CONCLUDED` |  |

Con el ajuste del escenario 9 (ítem 2 a 12.000,00), el total del ítem es
48.000,00 y el de la orden, **135.300,00**.

**Respuestas**

**`201 Created`**: el recurso cotización, ya adjudicado, con la versión que
corresponde al rol (el `ERP` la recibe sin desglose de costos, D-65). El
prototipo muestra el detalle de la cotización con la orden de compra y sus
órdenes de trabajo (escenario 1): "Orden de compra registrada. COT-123-1 pasó a
Adjudicado y se crearon las órdenes de trabajo OT-0051, OT-0052."

Lo que cambia en la cotización:

```json
{
	"id": 31,
	"code": "COT-123-1",
	"status": "AWARDED",
	"items": [
		{
			"id": 41,
			"position": 1,
			"…": "…",
			"unitPrice": 87300,
			"totalPrice": 87300,
			"awarded": true,
			"agreedUnitPrice": 87300,
			"agreedTotalPrice": 87300,
			"workOrder": {
				"id": 51,
				"code": "OT-0051",
				"status": "PENDING_MATERIAL_PURCHASE",
				"delayed": false,
				"agreedDeliveryDate": "2026-12-28"
			}
		},
		{
			"id": 42,
			"position": 2,
			"…": "…",
			"unitPrice": 12125,
			"totalPrice": 48500,
			"awarded": true,
			"agreedUnitPrice": 12125,
			"agreedTotalPrice": 48500,
			"workOrder": {
				"id": 52,
				"code": "OT-0052",
				"status": "PENDING_CONSTRUCTION",
				"delayed": false,
				"agreedDeliveryDate": "2026-12-21"
			}
		}
	],
	"purchaseOrder": {
		"type": "FORMAL",
		"number": "4587",
		"reference": "4587",
		"date": "2026-12-14",
		"document": {
			"id": "9d2e4f60-7a81-4b3c-9e5d-1f2a3b4c5d6e",
			"type": "PURCHASE_ORDER",
			"category": "TWO_D",
			"fileName": "OC 4587 EDASA.pdf",
			"extension": "pdf",
			"sizeBytes": 184320,
			"status": "READY",
			"thumbnailUrl": "https://…/thumbnail.png?…",
			"hasPrintable": false,
			"partId": null
		},
		"notes": null,
		"totalAmount": 135800,
		"registeredAt": "2026-12-14T13:20:00.000Z",
		"registeredBy": { "id": 2, "firstName": "Mónica", "lastName": "Ríos" }
	},
	"history": [
		{ "at": "2026-12-03T12:00:00.000Z", "from": null, "to": "DRAFT", "actor": "USER", "user": { "id": 3, "firstName": "Federico", "lastName": "Paz" }, "reason": null },
		{ "at": "2026-12-04T15:00:00.000Z", "from": "DRAFT", "to": "QUOTED", "actor": "USER", "user": { "id": 3, "firstName": "Federico", "lastName": "Paz" }, "reason": null },
		{ "at": "2026-12-14T13:20:00.000Z", "from": "QUOTED", "to": "AWARDED", "actor": "USER", "user": { "id": 2, "firstName": "Mónica", "lastName": "Ríos" }, "reason": null }
	]
}
```

**`400 Bad Request`**

`VALIDATION_ERROR` con `details`:

| Situación                                                   | `field`                     | `message`                                                                                              |
| ----------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------ |
| Formal sin número (escenario 14)                            | `number`                    | "Ingresá el número de la orden de compra"                                                              |
| Formal sin documento (escenario 14)                         | `documentId`                | "Adjuntá el documento de la orden de compra"                                                           |
| Informal con número                                         | `number`                    | "Una orden de compra informal no lleva número: se identifica con su referencia interna"                |
| Sin fecha (escenario 14)                                    | `date`                      | "Ingresá la fecha de la orden de compra"                                                               |
| Fecha anterior a la emisión o posterior al día (escenario 15) | `date`                    | "La fecha es inválida: tiene que estar entre el 04/12/2026 (emisión de la cotización) y hoy"           |
| `documentId` que no es un documento confirmado de esta cotización | `documentId`          | "El documento no se subió o no es de esta cotización: adjuntalo de nuevo"                              |
| Ningún ítem (escenario 7)                                   | `items`                     | "Tiene que adjudicarse al menos un ítem"                                                               |
| Ítem que no es de primer nivel de la cotización, o repetido | `items[0].itemId`           | "El ítem no es de esta cotización"                                                                     |
| Precio ≤ 0 o con más de dos decimales (escenario 11)        | `items[0].agreedUnitPrice`  | "Tiene que ser un número mayor a 0 (hasta dos decimales)"                                              |
| Precio ajustado sin observaciones (escenario 10)            | `notes`                     | "Ajustaste un precio: las observaciones son obligatorias para justificarlo"                            |

También `INVALID_PATH_PARAMETER` si `quotationId` no es un entero.

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN` (cualquier rol sin `ERP`,
también el `EC`; escenario 23).

**`404 Not Found`**: `QUOTATION_NOT_FOUND`.

**`409 Conflict`**

`QUOTATION_EXPIRED` (escenario 17):

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "QUOTATION_EXPIRED",
	"message": "La oferta de COT-123-1 venció el 11/12/2026 y no puede adjudicarse. Si el cliente sigue interesado, el Encargado de Cotización puede recotizarla.",
	"path": "/api/quotations/31/purchase-order",
	"timestamp": "2026-12-14T13:20:00.000Z"
}
```

`QUOTATION_NOT_QUOTED` si la cotización no está en `QUOTED`: "La cotización no
está en Cotizado: no admite una orden de compra." (escenarios 2 y 12; también una
cotización ya adjudicada, cuyo precio pactado no se puede cambiar).

---

### 3.17 Órdenes de trabajo: /work-orders

**Autenticación requerida:** Sí.
**Rol requerido:** consulta `JT` o `ERP` (la hoja de ruta, también `EC`); registro de
la producción `JT`.

Una orden de trabajo (OT) es un ítem adjudicado que pasa a producción (RN33,
RN37). Nace con la orden de compra ([3.16](#316-órdenes-de-compra)), una por
ítem de primer nivel adjudicado. En el Sprint 4 se consulta (CU-19) y se marca como
demorada cada día (CU-29). **Desde el Sprint 5 avanza por sus estados:**

| De                          | A                      | Operación                                                                                                      | CU  |
| --------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------- | --- |
| `PENDING_MATERIAL_PURCHASE` | `MATERIAL_ORDERED`     | La última [compra](#post-work-ordersworkorderidmaterial-purchases) de un material cotizado                     | 25  |
| `MATERIAL_ORDERED`          | `PENDING_CONSTRUCTION` | La [recepción del material](#post-work-ordersworkorderidmaterial-reception)                                    | 26  |
| `PENDING_CONSTRUCTION`      | `IN_CONSTRUCTION`      | El [inicio de la construcción](#post-work-ordersworkorderidconstruction), que genera la hoja de ruta           | 27  |
| `IN_CONSTRUCTION`           | `FINISHED`             | La [finalización](#post-work-ordersworkorderidcompletion)                                                      | 30  |
| `FINISHED`                  | `DELIVERED`            | La [entrega](#318-entregas-deliveries) que completa la cantidad                                                | 31  |

La facturación (CU-32) y la cancelación (CU-24) son de sprints posteriores: en el
Sprint 5 ninguna operación lleva a `INVOICED` ni a `CANCELLED`.

**Quién la consulta (D-114):** el Jefe de Taller y el Encargado de Recepción
(CU-19, escenario 12), como en el prototipo ("Taller" en el menú).

**Qué importes ve cada rol (RN42; D-136).** La OT nunca trae precio pactado,
precios al cliente, descuentos, seña, costo hora ni costo de mano de obra, para
ningún rol. El resto:

| Dato                                                                                                     | `JT`                                                      | `ERP`                              |
| -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------- |
| Precio cotizado y real de cada **material**                                                              | En [las compras](#get-work-ordersworkorderidmaterial-purchases); no en el detalle | En las compras |
| Desvíos de horas, **en horas**                                                                           | Sí                                                        | Sí                                 |
| Desvíos de material, tercerizados, pintura y repuestos, **en cantidad**                                  | Sí                                                        | Sí                                 |
| Esos mismos desvíos, **en importe**                                                                      | En la respuesta de la finalización; no en el detalle      | En el detalle                      |
| Importe del desvío **de horas** y desvío económico **total**                                             | **Nunca**: los campos no viajan                           | En el detalle                      |

Un usuario con los dos roles recibe la versión del `ERP`. "No viaja" significa que
el campo no está en la respuesta, no que llega en `null`.

El recurso orden de trabajo:

| Campo                | Tipo                   | Nulo | Descripción                                                                                                          |
| -------------------- | ---------------------- | :--: | -------------------------------------------------------------------------------------------------------------------- |
| `id`                 | Integer                |  No  | Identificador único                                                                                                  |
| `code`               | String                 |  No  | "N.º de OT": `OT-` + correlativo global de al menos 4 dígitos (`OT-0031`) (D-113)                                    |
| `status`             | `WorkOrderStatus`      |  No  | Estado                                                                                                               |
| `delayed`            | Boolean                |  No  | Marca de demorada (RN38). Ver abajo                                                                                  |
| `delayedAt`          | String (ISO 8601) \| `null` | Sí | Cuándo la marcó el control diario; `null` si no está demorada                                                   |
| `delayDays`          | Integer                |  No  | "Días de atraso", en días corridos desde `agreedDeliveryDate`; `0` si no está demorada. Ver abajo                    |
| `description`        | String                 |  No  | "Descripción del trabajo": la descripción del ítem                                                                   |
| `quantity`           | Integer                |  No  | "Cantidad de piezas": la cantidad del ítem                                                                           |
| `deliveredQuantity`  | Integer                |  No  | **Sprint 5.** "Entregada": suma de sus entregas. `0` si no tiene                                                     |
| `pendingDeliveryQuantity` | Integer           |  No  | **Sprint 5.** "Pendiente": `quantity − deliveredQuantity`                                                            |
| `agreedDeliveryDate` | String (fecha)         |  No  | "Entrega pactada": fecha de la orden de compra + plazo del ítem en días hábiles (RN38)                               |
| `createdAt`          | String (ISO 8601)      |  No  | "Alta de la orden": cuándo se registró la orden de compra                                                            |
| `finishedAt`         | String (ISO 8601) \| `null` | Sí | **Sprint 5.** Cuándo se registró la finalización; `null` si no se finalizó                                      |
| `quotation`          | Object                 |  No  | "Cotización de origen": `id`, `code` (`COT-123-1`), `itemId` e `itemPosition`                                        |
| `factory`            | Object                 |  No  | Fábrica cliente: `id`, `legalName` y `code`                                                                          |
| `manager`            | Object                 |  No  | Encargado cliente: `factoryId`, `id`, `firstName` y `lastName`                                                       |
| `part`               | Object                 |  No  | La pieza: `id`, `drawingNumber`, `revision`, `variant`, `internalCode` y `name`                                      |

El detalle ([`GET /work-orders/{workOrderId}`](#get-work-ordersworkorderid)) suma:

| Campo                | Tipo              | Nulo | Descripción                                                                                                      |
| -------------------- | ----------------- | :--: | ---------------------------------------------------------------------------------------------------------------- |
| `itemType`           | `ItemType`        |  No  | Tipo del ítem: un conjunto se describe "(conjunto con 3 componentes)"                                            |
| `componentCount`     | Integer           |  No  | Cantidad de componentes del ítem, en todos los niveles. `0` en una pieza individual                              |
| `deliveryDays`       | Integer           |  No  | "Plazo cotizado", en días hábiles                                                                                |
| `plannedSteps`       | Object[]          |  No  | El **plan cotizado**, sin importes (D-115). Ver abajo                                                            |
| `documents`          | Object[]          |  No  | Los archivos vinculados al ítem y a sus componentes, en todos los niveles ([recurso archivo](#el-recurso-archivo) con `componentPath`): "Plano y archivos". Ver abajo (D-123) |
| `materialReception`  | Object \| `null`  |  Sí  | **Sprint 5.** La recepción del material: `date` (fecha), `registeredAt` (ISO 8601) y `registeredBy` (`id`, `firstName`, `lastName`). `null` si no se registró o si la OT no lleva material |
| `routeSheet`         | Object \| `null`  |  Sí  | **Sprint 5.** La [hoja de ruta](#la-hoja-de-ruta). `null` hasta que se inicia la construcción                    |
| `deviations`         | Object \| `null`  |  Sí  | **Sprint 5.** Los [desvíos](#los-desvíos), según el rol. `null` hasta que se finaliza                            |
| `deliveries`         | Object[]          |  No  | **Sprint 5.** Sus entregas, de la más antigua a la más reciente. Ver abajo. Vacía si no tiene                    |
| `cancellationReason` | String \| `null`  |  Sí  | Motivo de la cancelación (CU-24, posterior). `null` en este sprint                                               |
| `history`            | Object[]          |  No  | Cambios de estado ([historial de estados](#historial-de-estados)), del más antiguo al más reciente              |
| `events`             | Object[]          |  No  | **Sprint 5.** Lo que se registró o se modificó sin ser un cambio de estado ([abajo](#el-historial-de-modificaciones-events)), del más antiguo al más reciente |

Las compras no vienen en el detalle: tienen su
[consulta](#get-work-ordersworkorderidmaterial-purchases).

**La marca de demorada (RN38, CU-29):** el control diario
([Procesos programados](#procesos-programados)) marca `delayed` en `true` cuando
la OT está en `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`,
`PENDING_CONSTRUCTION` o `IN_CONSTRUCTION` y la fecha del día es **posterior** a
`agreedDeliveryDate` (el mismo día de la entrega no se marca; escenarios 1 y 2).
La marca **no cambia el estado** (escenario 3) y no se pone en una OT finalizada,
entregada, facturada o cancelada (escenarios 4 y 5). Al finalizar, la OT **conserva
la marca** que tenía (CU-30, escenario 22), pero el cliente ya no la muestra como
demorada: el prototipo marca "Demorada" solo en los cuatro estados abiertos. La
marca no tiene entrada en `history` ni en `events`: la fecha queda en `delayedAt` y
el prototipo la muestra como "Marcada como demorada · Sistema (control diario)".

**`delayDays` (D-146):** en los cuatro estados abiertos se cuenta hasta la fecha del
día. Al pasar a `FINISHED` **se congela** en los días que llevaba ese día, y se
conserva en `DELIVERED` e `INVOICED`; al cancelar una OT, igual.

**El plan cotizado (`plannedSteps`, D-115):** los pasos que salen del ítem
cotizado y de sus componentes, en este orden por nivel: material, procesos
propios, procesos tercerizados, pintura y repuestos; los de cada componente
siguen a los del ítem, con su ruta. Es **información de producción sin importes**
(RN42, nivel (b) sin montos). **No cambia nunca:** lo que se modifica al producir es
la [hoja de ruta](#la-hoja-de-ruta), que nace de él. El prototipo lo muestra
mientras `routeSheet` es `null`.

| Campo          | Tipo              | Nulo | Descripción                                                                                     |
| -------------- | ----------------- | :--: | ----------------------------------------------------------------------------------------------- |
| `position`     | Integer           |  No  | Número del paso (`1`, `2`, …)                                                                   |
| `kind`         | String            |  No  | `MATERIAL`, `OWN_PROCESS`, `OUTSOURCED_PROCESS`, `PAINTING` o `SPARE_PART`                      |
| `componentPath`| String[]          |  No  | Descripciones de los componentes desde el ítem (`["Caja", "Tapa"]`); vacía si es del ítem       |
| `name`         | String            |  No  | Material ("Acero 1045"), tipo de proceso, nombre del tercerizado, tipo de pintura o repuesto    |
| `description`  | String \| `null`  |  Sí  | Presentación del material o descripción del proceso, del tercerizado o del repuesto              |
| `hoursPerUnit` | Number \| `null`  |  Sí  | Horas por unidad, en procesos propios y pintura; `null` en el resto                             |
| `quantity`     | Number \| `null`  |  Sí  | Cantidad de material (para todo el lote) o de repuestos por unidad; `null` en el resto          |
| `unit`         | `MeasureUnit` \| `null` | Sí | Unidad del material; `null` en el resto                                                   |
| `supplier`     | Object \| `null`  |  Sí  | Proveedor cotizado (`id`, `legalName`) del material, el tercerizado, la pintura o el repuesto; `null` en un proceso propio |

**Los archivos (`documents`, D-123):** los vinculados al ítem y a cada uno de sus
componentes, en todos los niveles, porque el taller fabrica cada componente con
su propio plano. Cada elemento es el [recurso archivo](#el-recurso-archivo) con
un campo más:

| Campo           | Tipo     | Nulo | Descripción                                                                                                      |
| --------------- | -------- | :--: | ---------------------------------------------------------------------------------------------------------------- |
| `componentPath` | String[] |  No  | Descripciones de los componentes desde el ítem (`["Caja", "Tapa"]`), como en `plannedSteps`; vacía si el archivo está vinculado al ítem |

Van primero los del ítem y después los de cada componente, en el mismo orden que
`plannedSteps`. Un archivo vinculado en más de un nivel (un componente puede
vincular los mismos archivos que el conjunto; CU-14.2, escenario 2) aparece una
vez por cada vínculo, con su `componentPath`. El `JT` puede ver y descargar
cualquiera de ellos ([3.15](#315-archivos-files)).

**Las entregas (`deliveries`)**, una por cada remito que incluyó a la OT:

| Campo                | Tipo              | Nulo | Descripción                                                                      |
| -------------------- | ----------------- | :--: | -------------------------------------------------------------------------------- |
| `id`                 | Integer           |  No  | Identificador de la entrega                                                      |
| `deliveryNoteNumber` | String            |  No  | N.º de remito                                                                    |
| `date`               | String (fecha)    |  No  | Fecha del remito                                                                 |
| `quantity`           | Integer           |  No  | Unidades de **esta** OT que se entregaron con ese remito                         |
| `registeredAt`       | String (ISO 8601) |  No  | Cuándo se registró                                                               |
| `registeredBy`       | Object            |  No  | Quién la registró: `id`, `firstName` y `lastName`                                |
| `otherWorkOrders`    | Object[]          |  No  | Las otras OT del mismo remito: `id` y `code`. Vacía si era la única              |

#### Las piezas de una orden

Las compras, la hoja de ruta y la finalización se refieren a una **pieza** de la
OT: el ítem adjudicado o uno de sus componentes, en cualquier nivel. Se identifica
siempre con `itemId`, el `id` de ese ítem o componente en la
[cotización](#componentes-de-un-conjunto). Las tres consultas traen la lista en
`pieces`, para los selectores "Pieza":

| Campo               | Tipo     | Nulo | Descripción                                                                            |
| ------------------- | -------- | :--: | -------------------------------------------------------------------------------------- |
| `itemId`            | Integer  |  No  | Identificador del ítem o del componente                                                |
| `componentPath`     | String[] |  No  | Descripciones de los componentes desde el ítem; vacía si es el ítem                    |
| `description`       | String   |  No  | Descripción del ítem o del componente                                                  |
| `effectiveQuantity` | Integer  |  No  | Unidades de esa pieza en toda la OT (RN46): la cantidad de la OT, si es el ítem        |

Un `itemId` que no es de la OT responde `400 VALIDATION_ERROR` sobre su campo:
"La pieza no es de esta orden de trabajo".

#### El historial de modificaciones: events

Cada elemento de `events` (RNF10; CU-25, CU-26, CU-28, CU-30 y CU-31):

| Campo     | Tipo                 | Nulo | Descripción                                                                                    |
| --------- | -------------------- | :--: | ---------------------------------------------------------------------------------------------- |
| `at`      | String (ISO 8601)    |  No  | Fecha y hora                                                                                   |
| `type`    | `WorkOrderEventType` |  No  | Qué pasó                                                                                       |
| `user`    | Object               |  No  | Quién: `id`, `firstName` y `lastName`                                                          |
| `reason`  | String \| `null`     |  Sí  | Motivo, si la operación lo pide y se ingresó (CU-28)                                           |
| `changes` | Object[]             |  No  | Los datos registrados o modificados. Puede estar vacía                                         |

Cada elemento de `changes`:

| Campo      | Tipo                       | Nulo | Descripción                                                                                   |
| ---------- | -------------------------- | :--: | --------------------------------------------------------------------------------------------- |
| `field`    | String                     |  No  | Qué dato cambió: uno de la tabla de abajo                                                     |
| `subject`  | String \| `null`           |  Sí  | A qué se refiere, para mostrar: la pieza ("Eje") o el proceso ("Torneado · Eje")              |
| `previous` | String \| Number \| Boolean \| `null` |  Sí  | Valor anterior; en una compra cotizada, el **cotizado**. `null` si no había                   |
| `current`  | String \| Number \| Boolean \| `null` |  Sí  | Valor nuevo; en una compra, el **real**. `null` si se quitó                                   |

| `type`                           | `changes`: valores de `field`                                                                                                                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PURCHASE_REGISTERED`            | Solo los datos **distintos** de lo cotizado: `supplier`, `material`, `presentation`, `unit`, `quantity`, `convertedTotal`. Vacía si se compró igual                                                  |
| `ADDITIONAL_PURCHASE_REGISTERED` | Los datos de la compra, con `previous` en `null`: `supplier`, `material`, `presentation`, `unit`, `quantity`, `totalPrice`, `currency`, `exchangeRate` (si lo hay), `date`                           |
| `PURCHASE_CORRECTED`             | Los datos corregidos: los de la compra adicional                                                                                                                                                      |
| `MATERIAL_RECEIVED_LATE`         | `receptionDate`: la fecha de recepción, anterior a la de registro                                                                                                                                     |
| `ROUTE_SHEET_MODIFIED`           | `plannedHours`, `description`, `processType`, `piece`, `processAdded` (`current`: horas), `processRemoved` (`previous`: horas), `processOrder` (nombres en orden, separados por coma) e `initialObservation` |
| `UNPLANNED_PROCESSES`            | `processAdded`, uno por proceso no planificado (`current`: horas reales)                                                                                                                              |
| `COMPLETION_REGISTERED`          | `completedQuantity`, `reworked` (`true` o `false`) y `delayReason` (si se ingresó), con `previous` en `null`                                                                                      |
| `DELIVERY_REGISTERED`            | `deliveryNoteNumber`, `deliveredQuantity` (unidades de esa entrega) y `pendingDeliveryQuantity` (las que quedan), con `previous` en `null`                                                            |

Los nombres (proveedor, material, tipo de proceso) se guardan como texto en el
momento del cambio. `material` es el nombre y la calidad unidos por un espacio ("Acero
SAE 1045"), así que un cambio de calidad también se registra. Las fechas van como `AAAA-MM-DD`. **Para el `JT`, los cambios de
`convertedTotal`, `totalPrice`, `currency` y `exchangeRate` no viajan** en el
detalle (D-136); el evento, sí.

Lo que se registra en `events` no se modifica ni se elimina. El cliente arma una
sola línea de tiempo con `history` y `events`, ordenados por `at`; a igual `at`, el
evento va antes que el cambio de estado que produjo.

#### Operaciones fuera de estado

Las operaciones de esta sección y la entrega responden
**`409 WORK_ORDER_INVALID_STATUS`** si la OT no está en un estado que las admita
(D-149). El cuerpo suma `currentStatus`, para que el cliente actualice la pantalla:

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "WORK_ORDER_INVALID_STATUS",
	"message": "La recepción del material de OT-0054 ya está registrada: la orden está en Pendiente de construcción.",
	"path": "/api/work-orders/54/material-reception",
	"timestamp": "2026-12-18T13:05:00.000Z",
	"currentStatus": "PENDING_CONSTRUCTION"
}
```

| Operación                                       | Estados que la admiten                                                                   | `message` en los demás                                                                          |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Compra de un material cotizado                  | `PENDING_MATERIAL_PURCHASE`                                                              | "Los materiales cotizados de OT-0054 ya están comprados: la orden está en …"                    |
| Compra adicional; corrección de una compra      | `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION` | "OT-0054 está en …: ya no admite cambios en sus compras."                                     |
| Recepción del material                          | `MATERIAL_ORDERED`                                                                       | "La recepción del material de OT-0054 ya está registrada: la orden está en …"; en `PENDING_MATERIAL_PURCHASE`, "Falta comprar material de OT-0054." |
| Inicio de la construcción                       | `PENDING_CONSTRUCTION`                                                                   | "No se puede iniciar la construcción de OT-0054: la orden está en …"                            |
| Modificación de la hoja de ruta                 | `IN_CONSTRUCTION`                                                                        | "No se puede modificar la hoja de ruta de OT-0054: la orden está en …"                          |
| Finalización: consulta, avance y registro       | `IN_CONSTRUCTION`                                                                        | "No se puede registrar la finalización de OT-0054: la orden está en …"                          |
| Entrega                                         | `FINISHED`                                                                               | "No se puede entregar OT-0054: la orden está en …"                                              |

"…" es el rótulo del estado. **Dos usuarios a la vez:** la primera operación que se
confirma cambia el estado y la segunda recibe este error, sin duplicar nada
(CU-26, escenario 10). Todas las operaciones son atómicas: si algo falla, no se
guarda ningún cambio (CU-25 escenario 17, CU-26 escenario 11, CU-27 escenario 12,
CU-28 escenario 17, CU-30 escenario 26).

---

#### `GET /work-orders`

Consulta las órdenes de trabajo (CU-19).

**Rol requerido:** `JT` o `ERP` (escenario 12).

**Parámetros de consulta**

| Parámetro | Tipo              | Requerido | Valor por defecto | Restricciones                  | Descripción                                                                                                                         |
| --------- | ----------------- | :-------: | ----------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `page`    | Integer           |    No     | `1`               | Mayor o igual a `1`            | Número de página                                                                                                                    |
| `limit`   | Integer           |    No     | `20`              | Entre `1` y `100`              | Cantidad máxima de elementos por página                                                                                             |
| `status`  | `WorkOrderStatus` |    No     | -                 | Estado válido                  | "Estado" (escenario 2). **Sin `status`, la lista excluye `INVOICED` y `CANCELLED`** (escenario 1); con `status` en uno de esos dos, los trae (escenario 3) |
| `factoryId` | String          |    No     | -                 | Hasta 20 caracteres            | **Sprint 5.** Solo las OT de esa fábrica. Una fábrica inexistente devuelve la lista vacía                                          |
| `delayed` | Boolean           |    No     | -                 | `true` o `false`               | `true`: solo las demoradas que están en uno de los cuatro estados abiertos ("Demorados"). `false`: las que no cuentan como demoradas: sin la marca, o con la marca en un estado que no es abierto (por ejemplo, una `FINISHED` que se terminó tarde). Sin `delayed`, todas (D-125) |
| `search`  | String            |    No     | -                 | Hasta 120 caracteres           | "Descripción": la descripción del trabajo **contiene** el texto, sin distinguir mayúsculas ni acentos (escenario 4)                 |
| `order`   | String            |    No     | `desc`            | `desc` o `asc`                 | Por alta de la orden (y, a igual alta, por número): `desc`, de la más reciente a la más antigua; `asc`, al revés (escenario 7)      |

Los filtros se combinan (escenario 5). `delayed` se combina también con la
exclusión de `INVOICED` y `CANCELLED` cuando no llega `status`: `delayed=true` y
`delayed=false` reparten entre sí la lista que se vería sin `delayed`.

**Cómo lo usa el prototipo**

| Pantalla                                             | Petición                                                                     |
| ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| Taller → Órdenes de trabajo (sin filtros)            | Sin parámetros                                                               |
| Filtro "Estado"                                      | `status`; la opción "Demorados" envía `delayed=true` sin `status`            |
| Buscador "Buscar por descripción"                    | `search`                                                                     |
| "Más recientes primero" / "Más antiguas primero"     | `order`                                                                      |
| Indicadores (clickeables)                            | `summary`; al tocar uno, el filtro correspondiente                            |
| Registrar entrega → órdenes del remito (Sprint 5)    | `status=FINISHED`, `factoryId` con la fábrica de la OT y `limit=100` (CU-31, escenario 6). Una `FINISHED` siempre tiene unidades pendientes |

Columnas: "N.º de OT", "Cotización" (`COT-123-1`), "Descripción", "Cantidad",
"Estado" (con la etiqueta "Demorada · 3 días de atraso" si `delayed` y está en un
estado abierto) y "Entrega pactada", con "Ver" por fila. Sin resultados
(escenario 6): "No hay órdenes de trabajo para esos filtros." con "Limpiar
filtros".

**Respuestas**

**`200 OK`**

```json
{
	"items": [
		{
			"id": 52,
			"code": "OT-0052",
			"status": "PENDING_CONSTRUCTION",
			"delayed": true,
			"delayedAt": "2026-12-22T03:05:00.000Z",
			"delayDays": 2,
			"description": "Eje de transmisión Ø 40 × 320 mm",
			"quantity": 4,
			"deliveredQuantity": 0,
			"pendingDeliveryQuantity": 4,
			"agreedDeliveryDate": "2026-12-21",
			"createdAt": "2026-12-14T13:20:00.000Z",
			"finishedAt": null,
			"quotation": { "id": 31, "code": "COT-123-1", "itemId": 42, "itemPosition": 2 },
			"factory": { "id": "1", "legalName": "EDASA", "code": "EDA" },
			"manager": { "factoryId": "1", "id": "1", "firstName": "Laura", "lastName": "Gómez" },
			"part": { "id": 7, "drawingNumber": "EDA-PL-1043", "revision": null, "variant": null, "internalCode": null, "name": "Eje de transmisión" }
		}
	],
	"total": 6,
	"page": 1,
	"limit": 20,
	"summary": {
		"pendingMaterialPurchase": 1,
		"pendingConstruction": 1,
		"inConstruction": 3,
		"delayed": 1
	}
}
```

(El ejemplo es del miércoles 23/12/2026, con la OT marcada el 22/12.)

`summary` son los **indicadores** (escenario 9): cuántas OT hay en
`PENDING_MATERIAL_PURCHASE` ("Por comprar material"), en `PENDING_CONSTRUCTION`
("Por construir"), en `IN_CONSTRUCTION` ("En construcción") y demoradas en un
estado abierto ("Demorados"), **sobre todas las OT**, sin aplicar los filtros de
la consulta. Es un campo más de la colección paginada (D-03 admite campos
propios del listado).

**`400`** `VALIDATION_ERROR` (por ejemplo, un `status` u `order` inválido) ·
**`401`** · **`403`**: `FORBIDDEN` para cualquier rol sin `JT` ni `ERP`
(escenario 12).

---

#### `GET /work-orders/{workOrderId}`

Obtiene una orden de trabajo con su plan cotizado, su hoja de ruta, sus desvíos,
sus entregas, sus archivos y su historial (CU-19, escenario 10).

**Rol requerido:** `JT` o `ERP`. El contenido de `deviations` y de `events` depende
del rol.

**Cómo lo usa el prototipo**

- **Detalle** (escenario 10): "Datos" (número, estado, cotización de origen e
  ítem, cliente, pieza, cantidad, alta, entrega pactada, plazo cotizado y
  descripción del trabajo), el aviso de demora ("La fecha de entrega pactada
  (lunes 21/12/2026) ya pasó: el trabajo lleva 2 días de atraso. Sigue En
  construcción hasta que se registre su finalización.", escenario 8), "Hoja de
  ruta" con `routeSheet` (o `plannedSteps`, mientras es `null`), "Compras de
  material" con [`GET …/material-purchases`](#get-work-ordersworkorderidmaterial-purchases),
  "Entregas", "Desvíos de horas", los demás desvíos, "Desvío económico total" (solo
  el `ERP`), "Plano y archivos" con `documents`, agrupados por `componentPath` (ver,
  descargar e imprimir, [3.15](#315-archivos-files)) e "Historial". El prototipo
  muestra solo los archivos del ítem; los de los componentes los suma el contrato
  (D-123). En "Compras de material" el prototipo no le muestra los precios al `JT`:
  eso lo resuelve el cliente.
- **Acciones según el estado:**

    | Acción                            | Quién       | Estados                                                | Endpoint                                                                                                  |
    | --------------------------------- | ----------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
    | "Registrar compra de material", "Compras" | `JT` | `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION` | [`…/material-purchases`](#post-work-ordersworkorderidmaterial-purchases) |
    | "Registrar recepción de material" | `JT`        | `MATERIAL_ORDERED`                                     | [`…/material-reception`](#post-work-ordersworkorderidmaterial-reception)                                 |
    | "Iniciar construcción"            | `JT`        | `PENDING_CONSTRUCTION`                                 | [`…/construction`](#post-work-ordersworkorderidconstruction)                                             |
    | "Imprimir hoja de ruta"           | `JT`        | `IN_CONSTRUCTION`                                      | [`…/route-sheet/document`](#post-work-ordersworkorderidroute-sheetdocument)                              |
    | "Modificar hoja de ruta"          | `JT`        | `IN_CONSTRUCTION`                                      | [`PUT …/route-sheet`](#put-work-ordersworkorderidroute-sheet)                                            |
    | "Registrar finalización"          | `JT`        | `IN_CONSTRUCTION`                                      | [`…/completion`](#post-work-ordersworkorderidcompletion)                                                 |
    | "Hoja de ruta completada"         | `JT`, `ERP` | `FINISHED`, `DELIVERED`, `INVOICED`                    | [`…/route-sheet/document`](#post-work-ordersworkorderidroute-sheetdocument)                              |
    | "Registrar entrega"               | `ERP`       | `FINISHED`                                             | [`POST /deliveries`](#post-deliveries)                                                                   |
    | "Registrar facturación"           | -           | `DELIVERED`                                            | Ninguno: CU-32, "A futuro"                                                                               |

    El prototipo no muestra las compras en `PENDING_CONSTRUCTION`; el contrato las
    admite (D-134).

- Desde el detalle de una cotización adjudicada, cada OT tiene "Ver" para quien
  tenga acceso a las OT (el ERP).

**Respuestas**

**`200 OK`**

Una OT sin avance:

```json
{
	"id": 53,
	"code": "OT-0053",
	"status": "PENDING_MATERIAL_PURCHASE",
	"delayed": false,
	"delayedAt": null,
	"delayDays": 0,
	"description": "Reductor de velocidad",
	"quantity": 3,
	"deliveredQuantity": 0,
	"pendingDeliveryQuantity": 3,
	"agreedDeliveryDate": "2026-12-28",
	"createdAt": "2026-12-14T13:20:00.000Z",
	"finishedAt": null,
	"quotation": { "id": 35, "code": "COT-124-1", "itemId": 61, "itemPosition": 1 },
	"factory": { "id": "1", "legalName": "EDASA", "code": "EDA" },
	"manager": { "factoryId": "1", "id": "1", "firstName": "Laura", "lastName": "Gómez" },
	"part": { "id": 20, "drawingNumber": "RED-100", "revision": "A", "variant": null, "internalCode": null, "name": "Reductor de velocidad" },
	"itemType": "ASSEMBLY",
	"componentCount": 2,
	"deliveryDays": 10,
	"plannedSteps": [
		{ "position": 1, "kind": "OWN_PROCESS", "componentPath": [], "name": "Ensamblaje", "description": "Armado del reductor", "hoursPerUnit": 1, "quantity": null, "unit": null, "supplier": null },
		{ "position": 2, "kind": "MATERIAL", "componentPath": ["Eje"], "name": "Acero 1045", "description": "Barra redonda Ø 1\"", "hoursPerUnit": null, "quantity": 12, "unit": "KG", "supplier": { "id": 9, "legalName": "Hierros Ferreyra" } },
		{ "position": 3, "kind": "OWN_PROCESS", "componentPath": ["Eje"], "name": "Mecanizado Torno CNC", "description": "Torneado", "hoursPerUnit": 0.5, "quantity": null, "unit": null, "supplier": null },
		{ "position": 4, "kind": "MATERIAL", "componentPath": ["Carcasa"], "name": "Fundición gris FG 20", "description": "Pieza fundida", "hoursPerUnit": null, "quantity": 30, "unit": "KG", "supplier": { "id": 11, "legalName": "Fundición Córdoba" } },
		{ "position": 5, "kind": "OWN_PROCESS", "componentPath": ["Carcasa"], "name": "Fresado", "description": "Fresado de asientos", "hoursPerUnit": 1, "quantity": null, "unit": null, "supplier": null }
	],
	"documents": [
		{ "id": "6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b02", "type": "DRAWING", "category": "TWO_D", "fileName": "RED-100 rev A Reductor.pdf", "extension": "pdf", "sizeBytes": 845312, "status": "READY", "thumbnailUrl": "https://<bucket>.s3.amazonaws.com/files/6b1f2c3d-…/thumbnail.png?X-Amz-Expires=3600&X-Amz-Signature=…", "hasPrintable": false, "partId": 20, "componentPath": [] },
		{ "id": "a7c3e9f1-2b64-4d08-8e15-7f2a9c4b6d30", "type": "DRAWING", "category": "TWO_D", "fileName": "P-210 Eje.dwg", "extension": "dwg", "sizeBytes": 412160, "status": "READY", "thumbnailUrl": "https://<bucket>.s3.amazonaws.com/files/a7c3e9f1-…/thumbnail.png?X-Amz-Expires=3600&X-Amz-Signature=…", "hasPrintable": false, "partId": 21, "componentPath": ["Eje"] }
	],
	"materialReception": null,
	"routeSheet": null,
	"deviations": null,
	"deliveries": [],
	"cancellationReason": null,
	"history": [
		{ "at": "2026-12-14T13:20:00.000Z", "from": null, "to": "PENDING_MATERIAL_PURCHASE", "actor": "USER", "user": { "id": 2, "firstName": "Mónica", "lastName": "Ríos" }, "reason": null }
	],
	"events": []
}
```

La OT nace en `PENDING_MATERIAL_PURCHASE` porque sus componentes tienen material,
aunque el conjunto no (CU-23, escenario 4).

Lo que cambia en una OT con una entrega registrada (los demás campos, como arriba;
`routeSheet` y `deviations` están en [la hoja de ruta](#la-hoja-de-ruta) y en
[los desvíos](#los-desvíos)):

```json
{
	"id": 54,
	"code": "OT-0054",
	"status": "DELIVERED",
	"quantity": 4,
	"deliveredQuantity": 4,
	"pendingDeliveryQuantity": 0,
	"finishedAt": "2026-12-21T19:40:00.000Z",
	"materialReception": {
		"date": "2026-12-17",
		"registeredAt": "2026-12-18T12:10:00.000Z",
		"registeredBy": { "id": 5, "firstName": "Jorge", "lastName": "Luna" }
	},
	"deliveries": [
		{
			"id": 3,
			"deliveryNoteNumber": "0001-00000123",
			"date": "2026-12-22",
			"quantity": 4,
			"registeredAt": "2026-12-22T14:00:00.000Z",
			"registeredBy": { "id": 2, "firstName": "Mónica", "lastName": "Ríos" },
			"otherWorkOrders": [{ "id": 55, "code": "OT-0055" }]
		}
	],
	"events": [
		{
			"at": "2026-12-15T13:10:00.000Z",
			"type": "PURCHASE_REGISTERED",
			"user": { "id": 5, "firstName": "Jorge", "lastName": "Luna" },
			"reason": null,
			"changes": [
				{ "field": "quantity", "subject": "Eje de transmisión", "previous": 43.16, "current": 50 },
				{ "field": "convertedTotal", "subject": "Eje de transmisión", "previous": 172640, "current": 200000 }
			]
		},
		{
			"at": "2026-12-18T12:10:00.000Z",
			"type": "MATERIAL_RECEIVED_LATE",
			"user": { "id": 5, "firstName": "Jorge", "lastName": "Luna" },
			"reason": null,
			"changes": [
				{ "field": "receptionDate", "subject": null, "previous": null, "current": "2026-12-17" }
			]
		},
		{
			"at": "2026-12-21T19:40:00.000Z",
			"type": "COMPLETION_REGISTERED",
			"user": { "id": 5, "firstName": "Jorge", "lastName": "Luna" },
			"reason": null,
			"changes": [
				{ "field": "completedQuantity", "subject": null, "previous": null, "current": 4 },
				{ "field": "reworked", "subject": null, "previous": null, "current": false }
			]
		},
		{
			"at": "2026-12-22T14:00:00.000Z",
			"type": "DELIVERY_REGISTERED",
			"user": { "id": 2, "firstName": "Mónica", "lastName": "Ríos" },
			"reason": null,
			"changes": [
				{ "field": "deliveryNoteNumber", "subject": null, "previous": null, "current": "0001-00000123" },
				{ "field": "deliveredQuantity", "subject": null, "previous": null, "current": 4 },
				{ "field": "pendingDeliveryQuantity", "subject": null, "previous": null, "current": 0 }
			]
		}
	]
}
```

Es la versión del `ERP`: al `JT` no le llega el cambio de `convertedTotal`.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`**.

**`404 Not Found`**: `WORK_ORDER_NOT_FOUND`.

---

#### `GET /work-orders/{workOrderId}/material-purchases`

**Sprint 5.** Los materiales cotizados de la OT, con la compra de cada uno, y las
compras adicionales (CU-25, DTC-12, escenarios 2, 3 y 15; CU-26, DTC-13, escenario
5).

**Rol requerido:** `JT` o `ERP`, en cualquier estado de la OT.

**Parámetros de consulta:** no requiere. No se pagina.

**Respuestas**

**`200 OK`**

```json
{
	"workOrder": { "id": 54, "code": "OT-0054", "status": "MATERIAL_ORDERED" },
	"currency": "ARS",
	"purchaseOrderDate": "2026-12-14",
	"lastPurchaseDate": "2026-12-15",
	"quotedMaterials": [
		{
			"itemId": 71,
			"componentPath": [],
			"description": "Eje de transmisión",
			"quoted": {
				"material": { "id": 2, "name": "Acero", "quality": "SAE 1045", "active": true },
				"supplier": { "id": 9, "legalName": "Hierros Ferreyra", "active": true },
				"presentation": "Barra redonda Ø 50 mm",
				"unit": "KG",
				"quantity": 43.16,
				"unitPrice": 4000,
				"cost": 172640
			},
			"purchase": {
				"id": 12,
				"kind": "QUOTED",
				"itemId": 71,
				"componentPath": [],
				"material": { "id": 2, "name": "Acero", "quality": "SAE 1045" },
				"supplier": { "id": 9, "legalName": "Hierros Ferreyra" },
				"presentation": "Barra redonda Ø 50 mm",
				"unit": "KG",
				"quantity": 50,
				"currency": "ARS",
				"totalPrice": 200000,
				"exchangeRate": null,
				"convertedTotal": 200000,
				"date": "2026-12-15",
				"registeredAt": "2026-12-15T13:10:00.000Z",
				"registeredBy": { "id": 5, "firstName": "Jorge", "lastName": "Luna" }
			}
		}
	],
	"additionalPurchases": [],
	"pieces": [
		{ "itemId": 71, "componentPath": [], "description": "Eje de transmisión", "effectiveQuantity": 4 }
	]
}
```

| Campo                 | Tipo                     | Nulo | Descripción                                                                                                                     |
| --------------------- | ------------------------ | :--: | ------------------------------------------------------------------------------------------------------------------------------- |
| `workOrder`           | Object                   |  No  | La OT: `id`, `code` y `status`                                                                                                  |
| `currency`            | `Currency`               |  No  | Moneda de la cotización: la de los importes cotizados y de `convertedTotal`                                                     |
| `purchaseOrderDate`   | String (fecha)           |  No  | Fecha de la orden de compra: la mínima para una compra                                                                          |
| `lastPurchaseDate`    | String (fecha) \| `null` |  Sí  | La fecha de compra más reciente, entre todas: la mínima para la recepción. `null` sin compras                                  |
| `quotedMaterials`     | Object[]                 |  No  | Uno por cada pieza con material cotizado, en el orden de `plannedSteps`. Vacía si la OT no lleva material                      |
| `additionalPurchases` | Object[]                 |  No  | Compras no cotizadas, de la más antigua a la más reciente                                                                       |
| `pieces`              | Object[]                 |  No  | Las [piezas](#las-piezas-de-una-orden) de la OT, para elegir la de una compra adicional                                         |

Cada elemento de `quotedMaterials` trae la pieza (`itemId`, `componentPath` y
`description`), lo cotizado (`quoted`) y su compra (`purchase`, `null` si está
pendiente). `quoted` trae los mismos datos que el
[material del ítem](#el-recurso-ítem), con el material agrupado en `material`; su `unit` es un `MeasureUnit` y `active` dice si
el material o el proveedor siguen en el catálogo.

**El recurso compra** (`purchase` y cada elemento de `additionalPurchases`):

| Campo            | Tipo              | Nulo | Descripción                                                                                                    |
| ---------------- | ----------------- | :--: | -------------------------------------------------------------------------------------------------------------- |
| `id`             | Integer           |  No  | Identificador único                                                                                            |
| `kind`           | `PurchaseKind`    |  No  | `QUOTED` o `ADDITIONAL`                                                                                        |
| `itemId`         | Integer           |  No  | La pieza a la que corresponde                                                                                  |
| `componentPath`  | String[]          |  No  | Su ruta; vacía si es el ítem                                                                                   |
| `material`       | Object            |  No  | Material comprado: `id`, `name` y `quality`                                                                    |
| `supplier`       | Object            |  No  | Proveedor: `id` y `legalName`                                                                                  |
| `presentation`   | String            |  No  | "Presentación y medidas", texto libre                                                                          |
| `unit`           | `PurchaseUnit`    |  No  | Unidad de `quantity`                                                                                           |
| `quantity`       | Number            |  No  | Cantidad comprada                                                                                              |
| `currency`       | `Currency`        |  No  | Moneda en la que se pagó                                                                                       |
| `totalPrice`     | Number            |  No  | "Precio total real", en `currency`                                                                             |
| `exchangeRate`   | Number \| `null`  |  Sí  | "Valor del dólar" usado, en pesos por dólar; `null` si se pagó en la moneda de la cotización                   |
| `convertedTotal` | Number            |  No  | `totalPrice` en la moneda de la cotización. Igual a `totalPrice` si es la misma                                |
| `date`           | String (fecha)    |  No  | "Fecha de compra"                                                                                              |
| `registeredAt`   | String (ISO 8601) |  No  | Cuándo se registró                                                                                             |
| `registeredBy`   | Object            |  No  | Quién la registró: `id`, `firstName` y `lastName`. No cambia al corregirla: la corrección queda en `events`    |

**Conversión** (escenario 7): si la cotización es en pesos y la compra en dólares,
`convertedTotal = totalPrice × exchangeRate`; al revés, `totalPrice ÷
exchangeRate`. Se redondea a dos decimales, con la mitad hacia arriba. USD 160,00
con un dólar de 1.100,00 son **$ 176.000,00**.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** (cualquier rol sin `JT`
ni `ERP`) · **`404`** `WORK_ORDER_NOT_FOUND`.

---

#### `POST /work-orders/{workOrderId}/material-purchases`

**Sprint 5.** Registra la compra real de un material cotizado, o una compra
adicional que no estaba cotizada (CU-25, DTC-12; RN15, RN35, RN37).

**Rol requerido:** `JT` (escenario 18).

**Cuerpo de la petición**

```json
{
	"kind": "QUOTED",
	"itemId": 71,
	"materialId": 2,
	"supplierId": 9,
	"presentation": "Barra redonda Ø 50 mm",
	"unit": "KG",
	"quantity": 50,
	"currency": "USD",
	"totalPrice": 160,
	"exchangeRate": 1100,
	"date": "2026-12-15"
}
```

| Campo          | Tipo             | Requerido | Restricciones                                                                                                                       |
| -------------- | ---------------- | :-------: | ----------------------------------------------------------------------------------------------------------------------------------- |
| `kind`         | `PurchaseKind`   |    Sí     | `QUOTED`: satisface el material cotizado de `itemId`. `ADDITIONAL`: no cotizada                                                    |
| `itemId`       | Integer          |    Sí     | "Pieza". Con `QUOTED`, una pieza con material cotizado sin comprar; con `ADDITIONAL`, cualquier pieza de la OT                      |
| `materialId`   | Integer          |    Sí     | "Material" del catálogo, activo. Puede no ser el cotizado                                                                           |
| `supplierId`   | Integer          |    Sí     | "Proveedor" activo, de tipo `MATERIAL`. Puede no ser el cotizado                                                                    |
| `presentation` | String           |    Sí     | "Presentación y medidas". No vacía. Hasta 100 caracteres                                                                            |
| `unit`         | `PurchaseUnit`   |    Sí     | "Unidad de medida"                                                                                                                  |
| `quantity`     | Number           |    Sí     | "Cantidad". Mayor a 0, hasta dos decimales                                                                                          |
| `currency`     | `Currency`       |    Sí     | "Moneda"                                                                                                                            |
| `totalPrice`   | Number           |    Sí     | "Precio total real", por toda la cantidad. Mayor a 0, hasta dos decimales                                                           |
| `exchangeRate` | Number \| `null` | Según `currency` | "Valor del dólar". Obligatorio, mayor a 0 y con hasta dos decimales si `currency` no es la de la cotización; si es la misma, `null` o ausente |
| `date`         | String (fecha)   |    Sí     | "Fecha de compra". Entre la fecha de la orden de compra y la del día, inclusive                                                     |

**Lo que resuelve el cliente, no la API**

- **La precarga** (escenario 2): todo sale de `quoted`, salvo el precio total, que
  se pide vacío, y la fecha, que propone la del día. La API no completa nada.
- **La cantidad se carga a mano** y la presentación lleva sus medidas como texto: no
  hay calculadora ni largo total (escenario 10; DTC-293).
- **El valor del dólar propuesto** (escenario 8): sale de
  [`GET /exchange-rate`](#get-exchange-rate). Si el servicio externo no responde, ese
  endpoint devuelve el último valor conocido, con su `updatedAt`, y se propone ese; con
  `502` (nunca hubo uno), el campo queda vacío.
- **"+ Nuevo proveedor" y "+ Nuevo material"** (escenario 9):
  [`POST /suppliers`](#post-suppliers), con `supplierType` `MATERIAL`, y
  [`POST /materials`](#post-materials). Los selectores usan
  `GET /suppliers` con `type=MATERIAL` y `limit=100`, y `GET /materials` con
  `limit=100`; los dos buscan con `search`.
- El resumen antes de confirmar y "Cancelar" (escenario 16) no llaman a la API.

**Efectos**

- Se registra la compra con el usuario y la fecha y hora (escenario 1) y se calcula
  `convertedTotal`.
- **`QUOTED`:** queda vinculada al material cotizado y se agrega el evento
  `PURCHASE_REGISTERED`, con cada dato que difiere de lo cotizado (escenario 6).
  **Cada material cotizado admite una sola compra** (D-133); si hizo falta otra, es
  adicional.
- **Cambio de estado:** si con esa compra **todos** los materiales cotizados quedaron
  comprados, la OT pasa a `MATERIAL_ORDERED` en la misma operación y queda en su
  `history` (escenarios 1 y 5). Si falta alguno, sigue en
  `PENDING_MATERIAL_PURCHASE` (escenario 4).
- **`ADDITIONAL`:** se agrega el evento `ADDITIONAL_PURCHASE_REGISTERED`. No se
  vincula a ningún material cotizado, **no cambia el estado** y no cuenta para pasar
  a `MATERIAL_ORDERED` (escenario 12). Después de la recepción no pide una recepción
  nueva.
- Ni la cotización ni el precio pactado cambian (escenario 6).

**Respuestas**

**`201 Created`**: lo mismo que
[`GET …/material-purchases`](#get-work-ordersworkorderidmaterial-purchases), ya con
la compra. `workOrder.status` dice si la OT avanzó. El prototipo muestra "Compra
registrada. OT-0054 pasó a Material pedido." o "Compra registrada. Falta comprar 1
material."

**`400 Bad Request`**

`VALIDATION_ERROR` con `details` (escenario 11):

| Situación                                               | `field`        | `message`                                                                                          |
| ------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------- |
| `kind` ausente o fuera del enumerado                    | `kind`         | "Indicá si la compra es cotizada o adicional"                                                      |
| Falta la pieza                                          | `itemId`       | "Indicá a qué pieza corresponde"                                                                   |
| La pieza no es de la OT                                 | `itemId`       | "La pieza no es de esta orden de trabajo"                                                          |
| `QUOTED` con una pieza sin material cotizado            | `itemId`       | "La pieza no tiene material cotizado: registrala como compra adicional"                            |
| Falta el proveedor                                      | `supplierId`   | "Elegí el proveedor"                                                                               |
| Proveedor dado de baja                                  | `supplierId`   | "El proveedor fue dado de baja: elegí otro"                                                        |
| Proveedor de otro tipo                                  | `supplierId`   | "El proveedor no es de materiales"                                                                 |
| Falta el material                                       | `materialId`   | "Elegí el material"                                                                                |
| Material dado de baja                                   | `materialId`   | "El material fue dado de baja: elegí otro"                                                         |
| Presentación vacía                                      | `presentation` | "Ingresá la presentación y sus medidas"                                                            |
| Presentación de más de 100 caracteres                   | `presentation` | "Hasta 100 caracteres"                                                                             |
| Falta la unidad o no es del enumerado                   | `unit`         | "Elegí la unidad de medida"                                                                        |
| Falta la cantidad                                       | `quantity`     | "Ingresá la cantidad comprada"                                                                     |
| Falta la moneda o no es del enumerado                   | `currency`     | "Elegí la moneda"                                                                                  |
| Falta el precio                                         | `totalPrice`   | "Ingresá el precio total real"                                                                     |
| Otra moneda sin valor del dólar                         | `exchangeRate` | "Ingresá el valor del dólar"                                                                       |
| Valor del dólar con la moneda de la cotización          | `exchangeRate` | "El valor del dólar solo va si la compra es en otra moneda"                                        |
| Cantidad, precio o dólar ≤ 0 o con más de dos decimales | el campo       | "Tiene que ser un número mayor a 0, con hasta dos decimales"                                       |
| Falta la fecha o no es una fecha                        | `date`         | "Ingresá la fecha de compra"                                                                       |
| Fecha fuera de rango                                    | `date`         | "La fecha es inválida: tiene que estar entre el 14/12/2026 (orden de compra) y hoy"                |

También `INVALID_PATH_PARAMETER`.

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN`.

**`404 Not Found`**: `WORK_ORDER_NOT_FOUND`; `SUPPLIER_NOT_FOUND` o
`MATERIAL_NOT_FOUND`, si el proveedor o el material no existen.

**`409 Conflict`**

- `WORK_ORDER_INVALID_STATUS`, con `currentStatus`
  ([estados admitidos](#operaciones-fuera-de-estado); escenario 14).
- `MATERIAL_ALREADY_PURCHASED`: el material cotizado de esa pieza ya tiene su compra
  y la OT sigue en `PENDING_MATERIAL_PURCHASE`. "El material de Eje ya tiene una
  compra registrada: corregila o registrá una compra adicional."

**Orden de las validaciones:** el
[general del Sprint 5](#orden-de-las-validaciones-sprint-5).

---

#### `PATCH /work-orders/{workOrderId}/material-purchases/{purchaseId}`

**Sprint 5.** Corrige una compra registrada, cotizada o adicional (CU-25, DTC-12,
escenario 13; CU-26, DTC-13, escenario 7).

**Rol requerido:** `JT`.

**Parámetros de ruta**

| Parámetro     | Tipo    | Descripción                         |
| ------------- | ------- | ----------------------------------- |
| `workOrderId` | Integer | Identificador de la OT              |
| `purchaseId`  | Integer | Identificador de la compra de esa OT |

**Cuerpo de la petición**

Cualquiera de los campos del alta salvo `kind` e `itemId`, con las mismas
restricciones. Tiene que llegar al menos uno; lo que no llega no cambia.

```json
{ "quantity": 48 }
```

- `kind` e `itemId` **no se modifican**: si llegan, `400 VALIDATION_ERROR` ("La
  pieza y el tipo de compra no se pueden modificar").
- Las reglas se aplican sobre la compra **como queda**: si `currency` pasa a ser
  otra que la de la cotización, tiene que llegar `exchangeRate`; si vuelve a ser la
  misma, `exchangeRate` se borra solo.
- Un proveedor o un material dado de baja se acepta si es el que la compra ya
  tenía; para cambiarlo, hay que elegir uno activo.

**Efectos**

- Se guardan los cambios, se recalcula `convertedTotal` y se agrega el evento
  `PURCHASE_CORRECTED` con el valor anterior y el nuevo de cada dato.
- **El estado de la OT no cambia.** La fecha no se vuelve a comparar con una
  recepción ya registrada.
- Si nada cambia, responde `200` sin registrar nada (D-31).

Una compra no se elimina: no hay `DELETE`.

**Respuestas**

**`200 OK`**: lo mismo que
[`GET …/material-purchases`](#get-work-ordersworkorderidmaterial-purchases).

**`400`** `VALIDATION_ERROR`, con los mensajes del alta (y, con el cuerpo vacío,
`body`: "Indicá al menos un dato para modificar"), o `INVALID_PATH_PARAMETER` ·
**`401`** · **`403`**.

**`404 Not Found`**: `WORK_ORDER_NOT_FOUND`; `MATERIAL_PURCHASE_NOT_FOUND`, si la
compra no existe o es de otra OT; `SUPPLIER_NOT_FOUND`; `MATERIAL_NOT_FOUND`.

**`409 Conflict`**: `WORK_ORDER_INVALID_STATUS`, con `currentStatus` (escenario 14).

**Orden de las validaciones:** el
[general del Sprint 5](#orden-de-las-validaciones-sprint-5).

---

#### `POST /work-orders/{workOrderId}/material-reception`

**Sprint 5.** Registra que llegó **todo** el material de la OT (CU-26, DTC-13;
RN37). No hay recepciones parciales: si falta algo, no se registra (escenario 6).

**Rol requerido:** `JT` (escenario 12).

**Cuerpo de la petición**

```json
{ "date": "2026-12-17" }
```

| Campo  | Tipo           | Requerido | Restricciones                                                                                               |
| ------ | -------------- | :-------: | ----------------------------------------------------------------------------------------------------------- |
| `date` | String (fecha) |    Sí     | "Fecha de recepción". Entre `lastPurchaseDate` (cotizadas y adicionales) y la fecha del día, inclusive      |

El cliente propone la fecha del día (escenario 2), muestra las compras con
[`GET …/material-purchases`](#get-work-ordersworkorderidmaterial-purchases)
(escenario 5) y, desde ahí, permite corregir una compra o agregar una adicional
(escenarios 7 y 8).

**Efectos**

- Se registran la fecha, el usuario y la fecha y hora (`materialReception`).
- La OT pasa a `PENDING_CONSTRUCTION`, con su entrada en `history` (escenario 1).
- Si `date` es anterior a la fecha del día, se agrega el evento
  `MATERIAL_RECEIVED_LATE` (escenario 3).

**Respuestas**

**`200 OK`**: el detalle de la OT, como en
[`GET /work-orders/{workOrderId}`](#get-work-ordersworkorderid).

**`400 Bad Request`**

`VALIDATION_ERROR` sobre `date` (escenario 4):

| Situación                       | `message`                                                  |
| ------------------------------- | ---------------------------------------------------------- |
| Falta o no es una fecha         | "Ingresá la fecha de recepción"                            |
| Posterior a la del día          | "La fecha de recepción no puede ser futura"                |
| Anterior a la última compra     | "No puede ser anterior a la última compra (15/12/2026)"    |

También `INVALID_PATH_PARAMETER`.

**`401`** · **`403`** · **`404`** `WORK_ORDER_NOT_FOUND`.

**`409 Conflict`**: `WORK_ORDER_INVALID_STATUS`, con `currentStatus`. Si otro
usuario ya registró la recepción, no se duplica (escenario 10) y el cliente vuelve a
pedir el detalle.

**Orden de las validaciones:** el
[general del Sprint 5](#orden-de-las-validaciones-sprint-5).

---

#### `POST /work-orders/{workOrderId}/construction`

**Sprint 5.** Inicia la construcción y genera la hoja de ruta (CU-27, DTC-14; RN35,
RN37, RN39).

**Rol requerido:** `JT` (escenario 13).

**Cuerpo de la petición:** opcional.

```json
{ "initialObservation": "Usar la mordaza blanda para no marcar el asiento." }
```

| Campo                | Tipo             | Requerido | Restricciones                                                                       |
| -------------------- | ---------------- | :-------: | ----------------------------------------------------------------------------------- |
| `initialObservation` | String \| `null` |    No     | "Observación inicial". Hasta 1000 caracteres. Vacía se guarda como `null` (escenario 4) |

Antes de confirmar, el cliente muestra los procesos con
[`GET …/route-sheet`](#get-work-ordersworkorderidroute-sheet), que en
`PENDING_CONSTRUCTION` devuelve la vista previa (escenario 3).

**Efectos**

- La OT pasa a `IN_CONSTRUCTION`, con su entrada en `history`.
- Se genera la [hoja de ruta](#la-hoja-de-ruta) como **copia** de los procesos
  propios y del pintado cotizados del ítem y de todos sus componentes (escenarios 1
  y 2). La cotización no cambia, tampoco si después se modifica la hoja (escenario
  9).
- Si no hay procesos cotizados, la hoja queda vacía y se le agregan después
  (escenario 5).

**Respuestas**

**`200 OK`**: el detalle de la OT, como en
[`GET /work-orders/{workOrderId}`](#get-work-ordersworkorderid), ya con
`routeSheet`. El cliente ofrece imprimirla o modificarla (escenarios 7 y 8).

**`400`** `VALIDATION_ERROR` (`initialObservation`: "Hasta 1000 caracteres") o
`INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`**
`WORK_ORDER_NOT_FOUND` · **`409`** `WORK_ORDER_INVALID_STATUS`, con `currentStatus`
(escenario 11).

---

#### La hoja de ruta

Es la lista ordenada de procesos que el taller hace para la OT (RN39). Nace al
iniciar la construcción, se modifica mientras está en construcción (CU-28) y se
completa al finalizar (CU-30). **No tiene importes, para ningún rol.**

```json
{
	"workOrder": { "id": 54, "code": "OT-0054", "status": "FINISHED", "quantity": 4 },
	"status": "COMPLETED",
	"initialObservation": "Usar la mordaza blanda para no marcar el asiento.",
	"processes": [
		{
			"id": 21,
			"position": 1,
			"origin": "QUOTED",
			"kind": "OWN_PROCESS",
			"itemId": 71,
			"componentPath": [],
			"processType": { "id": 2, "name": "Mecanizado Torno CNC" },
			"name": "Mecanizado Torno CNC",
			"description": "Torneado de ambos extremos",
			"quotedHours": 8,
			"plannedHours": 8,
			"execution": {
				"performed": true,
				"date": "2026-12-19",
				"responsible": { "id": 13, "firstName": "Julián", "lastName": "Ferreyra", "active": true },
				"startTime": "07:30",
				"endTime": "17:30",
				"hours": 10,
				"observations": null
			}
		}
	],
	"totalPlannedHours": 8,
	"totalActualHours": 10,
	"closing": {
		"completedQuantity": 4,
		"reworked": false,
		"delayReason": null,
		"registeredAt": "2026-12-21T19:40:00.000Z",
		"registeredBy": { "id": 5, "firstName": "Jorge", "lastName": "Luna" }
	},
	"draft": null,
	"pieces": [
		{ "itemId": 71, "componentPath": [], "description": "Eje de transmisión", "effectiveQuantity": 4 }
	]
}
```

| Campo                | Tipo               | Nulo | Descripción                                                                                                                       |
| -------------------- | ------------------ | :--: | --------------------------------------------------------------------------------------------------------------------------------- |
| `workOrder`          | Object             |  No  | La OT: `id`, `code`, `status` y `quantity` ("Cantidad inicial")                                                                   |
| `status`             | `RouteSheetStatus` |  No  | `PREVIEW`, `IN_PROGRESS` o `COMPLETED`                                                                                            |
| `initialObservation` | String \| `null`   |  Sí  | "Observación inicial"                                                                                                             |
| `processes`          | Object[]           |  No  | Los procesos, en su orden. Puede estar vacía                                                                                      |
| `totalPlannedHours`  | Number             |  No  | Suma de `plannedHours`                                                                                                            |
| `totalActualHours`   | Number \| `null`   |  Sí  | Suma de las horas reales, solo en `COMPLETED`; `null` antes                                                                       |
| `closing`            | Object \| `null`   |  Sí  | El cierre, solo en `COMPLETED`: `completedQuantity`, `reworked`, `delayReason` (o `null`), `registeredAt` y `registeredBy`        |
| `draft`              | Object \| `null`   |  Sí  | En `IN_PROGRESS`, si hay un avance guardado: `savedAt` y `savedBy`. `null` en los demás casos                                     |
| `pieces`             | Object[]           |  No  | Las [piezas](#las-piezas-de-una-orden) de la OT, para agregar un proceso                                                          |

Cada elemento de `processes`:

| Campo           | Tipo                 | Nulo | Descripción                                                                                                                         |
| --------------- | -------------------- | :--: | ----------------------------------------------------------------------------------------------------------------------------------- |
| `id`            | Integer \| `null`    |  Sí  | Identificador del proceso en la hoja. `null` en `PREVIEW`, porque todavía no existe                                                 |
| `position`      | Integer              |  No  | Su orden (`1`, `2`, …)                                                                                                              |
| `origin`        | `RouteProcessOrigin` |  No  | `QUOTED`: copia de uno cotizado. `ADDED`: agregado a la hoja (CU-28), "No cotizado". `UNPLANNED`: agregado al finalizar (CU-30)    |
| `kind`          | String               |  No  | `OWN_PROCESS` o `PAINTING`                                                                                                          |
| `itemId`        | Integer              |  No  | La pieza a la que corresponde                                                                                                       |
| `componentPath` | String[]             |  No  | Su ruta; vacía si es el ítem                                                                                                        |
| `processType`   | Object \| `null`     |  Sí  | Tipo de proceso: `id` y `name`. `null` en el pintado                                                                                |
| `name`          | String               |  No  | Lo que se muestra: el nombre del tipo de proceso, o "Pintado"                                                                       |
| `description`   | String \| `null`     |  Sí  | Descripción. En el pintado cotizado, el tipo de pintura                                                                             |
| `quotedHours`   | Number \| `null`     |  Sí  | Horas cotizadas para toda la OT. `null` si no estaba cotizado. No cambia                                                            |
| `plannedHours`  | Number \| `null`     |  Sí  | "Planificado": horas para toda la OT; nace igual a `quotedHours`. `null` solo en `UNPLANNED`                                        |
| `execution`     | Object \| `null`     |  Sí  | Lo que se hizo. En `COMPLETED`, siempre. En `IN_PROGRESS`, lo del avance guardado, que puede estar incompleto. `null` si no hay nada |

`execution`:

| Campo          | Tipo             | Nulo | Descripción                                                                                              |
| -------------- | ---------------- | :--: | -------------------------------------------------------------------------------------------------------- |
| `performed`    | Boolean          |  No  | `false` si se marcó "No se realizó"                                                                      |
| `date`         | String (fecha) \| `null` | Sí | Fecha. `null` si no se realizó                                                                     |
| `responsible`  | Object \| `null` |  Sí  | Empleado: `id`, `firstName`, `lastName` y `active` (`false` si fue eliminado). `null` si no se realizó   |
| `startTime`    | String \| `null` |  Sí  | "Horas de inicio", `HH:mm` de 24 horas                                                                   |
| `endTime`      | String \| `null` |  Sí  | "Horas de final", `HH:mm`                                                                                |
| `hours`        | Number \| `null` |  Sí  | "Horas totales" reales, para todas las unidades. `0` si no se realizó; `null` solo en un avance          |
| `observations` | String \| `null` |  Sí  | "Observaciones"                                                                                          |

**Horas cotizadas** (HU-27, escenarios 1 y 2): `quotedHours` son las horas por
unidad cotizadas por la **cantidad efectiva** de la pieza, redondeadas a dos
decimales. Con 4 unidades, un torneado de 2,00 h por unidad son **8,00 h** y un
pintado de 0,50 h, **2,00 h**.

**Orden inicial:** el de `plannedSteps`, solo con los procesos propios y el pintado:
primero los del ítem y después los de cada componente, recursivamente.

---

#### `GET /work-orders/{workOrderId}/route-sheet`

**Sprint 5.** Obtiene la hoja de ruta (CU-27, DTC-14; CU-28, DTC-21; CU-30,
DTC-16, escenario 23; CU-16, escenario 8).

**Rol requerido:** `JT`, `ERP` o `EC`. El `EC` la consulta desde el historial de la
pieza, para analizar un trabajo anterior (D-139).

**Respuestas**

**`200 OK`**: la [hoja de ruta](#la-hoja-de-ruta), según el estado de la OT:

| Estado de la OT                       | `status`      | Qué trae                                                                                                          |
| ------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------- |
| `PENDING_CONSTRUCTION`                | `PREVIEW`     | Los procesos cotizados, como quedarían al iniciar. No existe todavía: los `id` son `null` (HU-27, escenario 3)    |
| `IN_CONSTRUCTION`                     | `IN_PROGRESS` | La hoja vigente, con lo que haya en el avance                                                                     |
| `FINISHED`, `DELIVERED` o `INVOICED`  | `COMPLETED`   | La hoja completada, con lo registrado y su cierre                                                                 |

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** (cualquier rol sin `JT`,
`ERP` ni `EC`) · **`404`** `WORK_ORDER_NOT_FOUND`.

**`409 Conflict`**: `ROUTE_SHEET_NOT_AVAILABLE`, en `PENDING_MATERIAL_PURCHASE`,
`MATERIAL_ORDERED` o `CANCELLED`: "OT-0053 todavía no tiene hoja de ruta." o "OT-0053
está cancelada.".

---

#### `PUT /work-orders/{workOrderId}/route-sheet`

**Sprint 5.** Modifica la hoja de ruta: edita, agrega, quita y reordena procesos y
cambia la observación inicial, todo junto (CU-28, DTC-21; RN35).

**Rol requerido:** `JT` (escenario 18).

**Cuerpo de la petición**

Es la hoja **como tiene que quedar**, no los cambios:

```json
{
	"initialObservation": "Usar la mordaza blanda para no marcar el asiento.",
	"reason": "El torneado lleva más pasadas por el material duro.",
	"processes": [
		{ "id": 21, "description": "Torneado de ambos extremos", "plannedHours": 10 },
		{ "itemId": 71, "processTypeId": 3, "description": "Chavetero", "plannedHours": 3 }
	]
}
```

| Campo                       | Tipo             | Requerido | Restricciones                                                                                                                |
| --------------------------- | ---------------- | :-------: | ---------------------------------------------------------------------------------------------------------------------------- |
| `initialObservation`        | String \| `null` |    Sí     | "Observación inicial". Hasta 1000 caracteres. `null` o `""` la borra                                                         |
| `reason`                    | String \| `null` |    No     | "Motivo". Hasta 500 caracteres (escenario 9)                                                                                 |
| `processes`                 | Object[]         |    Sí     | **Todos** los procesos, en el orden nuevo. El que no está, se quita. Puede estar vacía                                       |
| `processes[].id`            | Integer          | Si ya existe | El `id` del proceso en la hoja vigente, sin repetir. Sin `id`, es un proceso nuevo                                        |
| `processes[].itemId`        | Integer          | Ver abajo | "Pieza"                                                                                                                      |
| `processes[].processTypeId` | Integer          | Ver abajo | "Tipo de proceso"                                                                                                            |
| `processes[].description`   | String \| `null` |    No     | "Descripción". Hasta 300 caracteres. Si no llega, queda vacía                                                                |
| `processes[].plannedHours`  | Number           |    Sí     | "Horas" para todas las unidades. Mayor a 0, hasta dos decimales                                                              |

**`itemId` y `processTypeId`** son obligatorios en un proceso nuevo y en uno de
`origin` `ADDED`, donde se pueden cambiar. En uno `QUOTED` no se envían: su pieza y
su tipo no se modifican. Un proceso nuevo es siempre `OWN_PROCESS`: el pintado no se
agrega, porque no tiene tipo de proceso.

**Lo que resuelve el cliente, no la API**

- La lista de "Procesos quitados" y volver a agregar uno antes de confirmar
  (escenarios 3 y 4): mientras no se confirma, basta con volver a incluir su `id`.
  Después de confirmar, ese `id` ya no existe.
- El aviso al quitar un proceso con horas reales guardadas (escenario 5): el
  cliente lo sabe por `execution.hours`. La API no lo pide confirmar.
- El resumen de valores anteriores y nuevos (escenario 8) y el aviso "No hiciste
  ningún cambio en la hoja de ruta." (escenario 10). Si no confirma, no se llama a la
  API (escenario 16).
- Si el tipo de proceso no está en
  [`GET /process-types/names`](#get-process-typesnames), lo da de alta el
  Administrativo Técnico (escenario 13).

**Efectos**

- Se aplican **todos los cambios juntos o ninguno** (escenarios 8 y 17). Un proceso
  nuevo queda con `origin` `ADDED` (escenario 2).
- Se agrega **un** evento `ROUTE_SHEET_MODIFIED` con todos los cambios y el motivo
  (escenarios 1, 3, 6, 7 y 9). Si nada cambia, responde `200` sin registrar nada,
  aunque llegue un motivo (D-31).
- Al quitar un proceso se pierde lo que tuviera en el
  [avance](#put-work-ordersworkorderidcompletiondraft); el resto del avance queda.
- **No cambian** la cotización, el precio pactado ni `quotedHours` (escenario 11): el
  desvío se mide siempre contra lo cotizado (escenario 12). Quitar un proceso
  cotizado cuenta, al finalizar, como 0 horas reales.
- Si dos usuarios la modifican a la vez, queda la última que se confirma (D-139);
  los dos cambios quedan en `events`. Si la primera quitó un proceso que la segunda
  todavía incluye, la segunda recibe `400` sobre ese `id` y el cliente vuelve a pedir
  la hoja.

**Respuestas**

**`200 OK`**: la [hoja de ruta](#la-hoja-de-ruta) como quedó.

**`400 Bad Request`**

`VALIDATION_ERROR` con `details` (escenario 14). `[i]` es la posición en la lista,
desde 0:

| Situación                                               | `field`                      | `message`                                                          |
| ------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------ |
| Falta `processes` o no es una lista                     | `processes`                  | "Enviá la lista completa de procesos"                              |
| Falta `initialObservation`                              | `initialObservation`         | "Enviá la observación inicial, aunque esté vacía"                  |
| Horas vacías                                            | `processes[i].plannedHours`  | "Ingresá las horas"                                                |
| Horas ≤ 0 o con más de dos decimales                    | `processes[i].plannedHours`  | "Tienen que ser mayores a 0, con hasta dos decimales"              |
| Proceso nuevo o agregado sin tipo                       | `processes[i].processTypeId` | "Elegí el tipo de proceso"                                         |
| Proceso nuevo o agregado sin pieza                      | `processes[i].itemId`        | "Indicá la pieza"                                                  |
| La pieza no es de la OT                                 | `processes[i].itemId`        | "La pieza no es de esta orden de trabajo"                          |
| `itemId` o `processTypeId` en un proceso cotizado       | el campo                     | "La pieza y el tipo de un proceso cotizado no se pueden modificar" |
| El `id` no es de la hoja vigente, o está repetido       | `processes[i].id`            | "El proceso no está en la hoja de ruta"                            |
| Texto más largo que su máximo (N)                       | el campo                     | "Hasta N caracteres"                                               |

También `INVALID_PATH_PARAMETER`.

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN`.

**`404 Not Found`**: `WORK_ORDER_NOT_FOUND`; `PROCESS_TYPE_NOT_FOUND`, si el tipo no
existe.

**`409 Conflict`**: `WORK_ORDER_INVALID_STATUS`, con `currentStatus` (escenario 15).

**Orden de las validaciones:** el
[general del Sprint 5](#orden-de-las-validaciones-sprint-5).

---

#### `POST /work-orders/{workOrderId}/route-sheet/document`

**Sprint 5.** Genera el PDF de la hoja de ruta, para verla, imprimirla o descargarla
(CU-27, DTC-14, escenarios 6 a 8; CU-30, DTC-16, escenario 23; RNF04).

**Rol requerido:** `JT`, `ERP` o `EC`, como la consulta.

**Cuerpo de la petición:** no lleva.

**Estados admitidos:** `IN_CONSTRUCTION` (hoja para completar) y `FINISHED`,
`DELIVERED` o `INVOICED` (hoja completada).

**Contenido del PDF:** A4 apaisado, legible en blanco y negro y **sin importes**.

- **Encabezado:** número de OT destacado, denominación (el nombre de la pieza),
  cliente, número de plano y revisión (o código interno), material **cotizado** (nombre,
  calidad y presentación; en un conjunto, el de cada pieza; "—" si no lleva; P-22), observación inicial y cantidad
  inicial.
- **Tabla de procesos**, en su orden: proceso con su descripción y su pieza (en un
  conjunto), fecha, responsable, observaciones, horas de inicio, horas de final y
  horas totales.
    - Para completar: esas seis columnas van en blanco, aunque haya un avance
      guardado, con al menos dos filas vacías al final.
    - Completada: con lo registrado, incluidos los procesos no planificados. Uno no
      realizado lleva "No se realizó" con su observación y 0,00 h.
- **Pie:** total de horas, cantidad realizada, retrabajos (sí o no) y motivo del
  retraso; en blanco o con lo registrado.

**Efectos:** el PDF se guarda en S3 y se genera de nuevo en cada pedido, con la hoja
como está en ese momento (escenario 8). No es un archivo de `documents` ni se
registra en `events`. La OT no cambia.

**Respuestas**

**`200 OK`**

```json
{
	"fileName": "Hoja de ruta OT-0054.pdf",
	"url": "https://<bucket>.s3.amazonaws.com/route-sheets/OT-0054/…pdf?X-Amz-Expires=3600&X-Amz-Signature=…",
	"expiresAt": "2026-12-18T14:05:00.000Z"
}
```

Los campos son los de [`POST …/report`](#post-quotationsquotationidreport): la URL
vence en 1 hora.

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** (cualquier rol sin `JT`,
`ERP` ni `EC`) · **`404`** `WORK_ORDER_NOT_FOUND`.

**`409 Conflict`**: `ROUTE_SHEET_NOT_AVAILABLE`, en los demás estados, también en
`PENDING_CONSTRUCTION`: "OT-0053 todavía no tiene hoja de ruta."

**`502 Bad Gateway`**: `REPORT_GENERATION_FAILED`: "No se pudo generar el PDF de la
hoja de ruta. Intentá de nuevo."

---

#### `GET /work-orders/{workOrderId}/completion`

**Sprint 5.** Lo que hace falta para registrar la finalización: los procesos, los
materiales comprados, las contrataciones pendientes y el avance guardado (CU-30,
DTC-16, escenarios 2, 5, 19 y 21).

**Rol requerido:** `JT`. Solo en `IN_CONSTRUCTION`.

**Respuestas**

**`200 OK`**

```json
{
	"workOrder": {
		"id": 54,
		"code": "OT-0054",
		"status": "IN_CONSTRUCTION",
		"quantity": 4,
		"agreedDeliveryDate": "2026-12-28",
		"delayed": false
	},
	"currency": "ARS",
	"delayReasonRequired": false,
	"processes": [
		{
			"id": 21,
			"position": 1,
			"origin": "QUOTED",
			"kind": "OWN_PROCESS",
			"itemId": 71,
			"componentPath": [],
			"processType": { "id": 2, "name": "Mecanizado Torno CNC" },
			"name": "Mecanizado Torno CNC",
			"description": "Torneado de ambos extremos",
			"quotedHours": 8,
			"plannedHours": 8,
			"execution": {
				"performed": true,
				"date": "2026-12-19",
				"responsible": { "id": 13, "firstName": "Julián", "lastName": "Ferreyra", "active": true },
				"startTime": null,
				"endTime": null,
				"hours": null,
				"observations": null
			}
		}
	],
	"unplannedProcesses": [],
	"materials": [
		{
			"purchaseId": 12,
			"kind": "QUOTED",
			"itemId": 71,
			"componentPath": [],
			"material": { "id": 2, "name": "Acero", "quality": "SAE 1045" },
			"presentation": "Barra redonda Ø 50 mm",
			"unit": "KG",
			"purchasedQuantity": 50,
			"quotedQuantity": 43.16,
			"quotedUnit": "KG",
			"usedQuantity": null
		}
	],
	"closing": {
		"completedQuantity": 4,
		"reworked": null,
		"delayReason": null
	},
	"pendingContracts": [
		{
			"kind": "OUTSOURCED_PROCESS",
			"itemId": 71,
			"componentPath": [],
			"name": "Tratamiento térmico",
			"supplier": { "id": 12, "legalName": "Térmicos Córdoba" },
			"quotedCost": 30000
		}
	],
	"draft": {
		"savedAt": "2026-12-19T20:15:00.000Z",
		"savedBy": { "id": 5, "firstName": "Jorge", "lastName": "Luna" }
	},
	"pieces": [
		{ "itemId": 71, "componentPath": [], "description": "Eje de transmisión", "effectiveQuantity": 4 }
	]
}
```

| Campo                 | Tipo             | Nulo | Descripción                                                                                                                                  |
| --------------------- | ---------------- | :--: | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `workOrder`           | Object           |  No  | La OT: `id`, `code`, `status`, `quantity` ("Cantidad inicial"), `agreedDeliveryDate` y `delayed`                                             |
| `currency`            | `Currency`       |  No  | Moneda de la cotización: la de `quotedCost`                                                                                                  |
| `delayReasonRequired` | Boolean          |  No  | `true` si el motivo del retraso es obligatorio: la OT está marcada como demorada o la fecha del día es posterior a `agreedDeliveryDate` (escenario 7) |
| `processes`           | Object[]         |  No  | Los de la [hoja de ruta](#la-hoja-de-ruta) vigente, con lo cargado en el avance en `execution`                                              |
| `unplannedProcesses`  | Object[]         |  No  | Procesos no planificados del avance. Ver abajo                                                                                               |
| `materials`           | Object[]         |  No  | Una fila por **compra**, primero las cotizadas y después las adicionales. Vacía si la OT no lleva material                                   |
| `closing`             | Object           |  No  | El cierre del avance. Sin avance, `completedQuantity` propone la cantidad de la OT (escenario 5) y los otros dos son `null`                 |
| `pendingContracts`    | Object[]         |  No  | Tercerizados, insumos de pintura y repuestos cotizados sin costo real registrado (escenario 19). Ver abajo                                   |
| `draft`               | Object \| `null` |  Sí  | Cuándo y quién guardó el avance; `null` si no hay                                                                                            |
| `pieces`              | Object[]         |  No  | Las [piezas](#las-piezas-de-una-orden) de la OT, para un proceso no planificado                                                              |

- **`materials`**: `usedQuantity` es lo cargado en el avance (o `null`), en la
  unidad de la compra (`unit`). `quotedQuantity` y `quotedUnit` son `null` en una
  adicional.
- **`unplannedProcesses`**: cada uno trae `itemId`, `processType` (`id`, `name`),
  `date`, `responsible`, `startTime`, `endTime`, `hours` y `observations`; cualquiera
  puede ser `null` en un avance.
- **`pendingContracts`**: `kind` es `OUTSOURCED_PROCESS`, `PAINTING` o `SPARE_PART`,
  como en `plannedSteps`; `quotedCost`, el costo cotizado para toda la OT, que el
  `JT` puede ver (RN42, nivel (b)). El costo real se registra con CU-63, que **no es
  de este sprint**: hasta que exista, la lista trae siempre **todos** los cotizados
  (P-18).
- Los responsables se eligen con [`GET /employees/names`](#get-employeesnames) y los
  tipos de proceso, con [`GET /process-types/names`](#get-process-typesnames).

**`400`** `INVALID_PATH_PARAMETER` · **`401`** · **`403`** (cualquier rol sin `JT`) ·
**`404`** `WORK_ORDER_NOT_FOUND` · **`409`** `WORK_ORDER_INVALID_STATUS`, con
`currentStatus` (escenario 25).

---

#### `PUT /work-orders/{workOrderId}/completion/draft`

**Sprint 5.** Guarda el avance de la carga de la finalización, aunque esté
incompleto (CU-30, DTC-16, escenarios 16 y 21).

**Rol requerido:** `JT`. Solo en `IN_CONSTRUCTION`.

**Cuerpo de la petición**

La misma forma que [`POST …/completion`](#post-work-ordersworkorderidcompletion),
con todo opcional: cualquier campo puede faltar o ser `null`, y las listas pueden
estar incompletas.

```json
{
	"processes": [
		{ "processId": 21, "date": "2026-12-19", "responsibleId": 13 }
	],
	"closing": { "completedQuantity": 4 }
}
```

Es un **reemplazo completo**: lo que no llega queda sin cargar. Hay un solo avance
por OT, que comparten todos los Jefes de Taller; queda el último que se guarda.

**Qué se valida (D-141):**

- La **forma** de lo que llega: tipos, fechas `AAAA-MM-DD`, horas `HH:mm`, números no
  negativos con hasta dos decimales y largo de los textos.
- Que los identificadores existan: `processId` y `purchaseId` de la OT, `itemId` de
  la OT, `responsibleId` y `processTypeId` registrados, sin repetir un `processId` ni
  un `purchaseId`.
- Que cada responsable sea un empleado **activo**, salvo que ya estuviera en ese mismo
  proceso en el avance anterior (D-151).
- **No** se validan los obligatorios ni las reglas del trabajo (fechas futuras, horas
  de inicio y final, material de más, cantidad realizada): eso se hace al finalizar.

**Efectos:** se guarda el avance con el usuario y la fecha y hora. La OT sigue en
`IN_CONSTRUCTION` y no se registra nada en `history` ni en `events`. Al finalizar, el
avance se elimina.

**Respuestas**

**`200 OK`**: lo mismo que
[`GET …/completion`](#get-work-ordersworkorderidcompletion), con lo guardado.

**`400`** `VALIDATION_ERROR`, con las rutas y los mensajes de la finalización, o
`INVALID_PATH_PARAMETER` · **`401`** · **`403`** · **`404`** `WORK_ORDER_NOT_FOUND`,
`EMPLOYEE_NOT_FOUND` o `PROCESS_TYPE_NOT_FOUND` · **`409`**
`WORK_ORDER_INVALID_STATUS`, con `currentStatus`.

---

#### `POST /work-orders/{workOrderId}/completion`

**Sprint 5.** Registra la hoja de ruta completada y el material utilizado, calcula
los desvíos y finaliza el trabajo (CU-30, DTC-16; RN39, RN40).

**Rol requerido:** `JT` (escenario 27).

**Cuerpo de la petición**

Va completo: la API no toma nada del avance guardado.

```json
{
	"processes": [
		{
			"processId": 21,
			"performed": true,
			"date": "2026-12-19",
			"responsibleId": 13,
			"startTime": "07:30",
			"endTime": "17:30",
			"hours": 10,
			"observations": null
		}
	],
	"unplannedProcesses": [],
	"materials": [{ "purchaseId": 12, "usedQuantity": 45 }],
	"closing": {
		"completedQuantity": 4,
		"reworked": false,
		"delayReason": null
	}
}
```

| Campo                | Tipo     | Requerido | Restricciones                                                                                                  |
| -------------------- | -------- | :-------: | -------------------------------------------------------------------------------------------------------------- |
| `processes`          | Object[] |    Sí     | **Todos** los procesos de la hoja vigente, una vez cada uno. Vacía si la hoja está vacía                       |
| `unplannedProcesses` | Object[] |    Sí     | Procesos que se hicieron y no estaban en la hoja (escenario 14). Puede estar vacía                             |
| `materials`          | Object[] |    Sí     | **Todas** las compras de la OT, una vez cada una. Vacía si no tiene                                            |
| `closing`            | Object   |    Sí     | El cierre de la hoja (escenario 5)                                                                             |

Cada elemento de `processes`:

| Campo           | Tipo             | Requerido                  | Restricciones                                                                                             |
| --------------- | ---------------- | :------------------------: | --------------------------------------------------------------------------------------------------------- |
| `processId`     | Integer          |             Sí             | El `id` del proceso en la hoja                                                                            |
| `performed`     | Boolean          |             No             | Por defecto `true`. `false`: "No se realizó" (escenario 13)                                               |
| `date`          | String (fecha)   | Si se realizó              | "Fecha". No posterior a la del día                                                                        |
| `responsibleId` | Integer          | Si se realizó              | "Responsable": un empleado activo                                                                         |
| `startTime`     | String \| `null` |             No             | "Hs inicio", `HH:mm`. Las dos horas o ninguna (escenario 4)                                               |
| `endTime`       | String \| `null` |             No             | "Hs final", `HH:mm`. Posterior a `startTime`, el mismo día                                                |
| `hours`         | Number           | Si se realizó              | "Hs totales" para todas las unidades. Mayor a 0, hasta dos decimales                                      |
| `observations`  | String \| `null` | Si **no** se realizó       | "Observaciones". Hasta 500 caracteres                                                                     |

Con `performed` en `false`, `date`, `responsibleId`, `startTime`, `endTime` y
`hours` no se envían o van en `null`: se registran 0,00 h.

Cada elemento de `unplannedProcesses`: `itemId` ("Pieza") y `processTypeId`,
obligatorios, y `date`, `responsibleId`, `startTime`, `endTime`, `hours` y
`observations`, con las reglas de un proceso realizado.

Cada elemento de `materials`: `purchaseId` y `usedQuantity` ("Material utilizado"),
los dos obligatorios. `usedQuantity` va en la unidad de la compra: 0 o más, con hasta
dos decimales, y no más de lo comprado (escenario 18).

`closing`:

| Campo               | Tipo             | Requerido | Restricciones                                                                                                       |
| ------------------- | ---------------- | :-------: | ------------------------------------------------------------------------------------------------------------------- |
| `completedQuantity` | Integer          |    Sí     | "Cantidad realizada". Entre 1 y la cantidad de la OT (escenario 6; D-148)                                           |
| `reworked`          | Boolean          |    Sí     | "¿Hubo retrabajos?"                                                                                                 |
| `delayReason`       | String \| `null` | Según el atraso | "Motivo del retraso". Obligatorio si `delayReasonRequired`; si no, opcional. Hasta 500 caracteres (escenario 7) |

**Lo que resuelve el cliente, no la API**

- **Las horas totales a partir del inicio y el final** (escenario 3): 08:00 a 12:30
  son 4,50 h, que se pueden modificar. La API no las calcula ni exige que coincidan.
- **El aviso de contrataciones pendientes** (escenario 19): sale de
  `pendingContracts`. La API finaliza igual, con el desvío parcial.
- **El resumen** antes de confirmar (escenario 24) y ofrecer una compra adicional
  cuando se usó más de lo comprado (escenario 18).
- **La pintura y los repuestos:** el prototipo pide los litros y las cantidades
  utilizados. La API **no los recibe** (D-140): su costo real sale de la contratación
  (CU-63), como dicen la HU, CU-30 y RN40.

**Efectos** (todos en la misma operación)

- Se registran la ejecución de cada proceso, el material utilizado y el cierre, con
  usuario, fecha y hora (escenario 1).
- Cada proceso no planificado se agrega **al final de la hoja**, con `origin`
  `UNPLANNED`, y se registra el evento `UNPLANNED_PROCESSES`.
- Se registra el evento `COMPLETION_REGISTERED` con el cierre (escenarios 5 y 6).
- Se calculan los [desvíos](#los-desvíos).
- La OT pasa a `FINISHED`, con `finishedAt` y su entrada en `history`. Conserva la
  marca de demorada y `delayDays` se congela (escenario 22; D-146).
- El avance guardado se elimina.
- La cotización y el precio pactado no cambian. La cantidad de la OT tampoco, aunque
  se hayan hecho menos unidades: la entrega sigue limitada por la cantidad pedida
  (RN41; P-19).

**Respuestas**

**`200 OK`**: el resultado, con los desvíos que puede ver el Jefe de Taller
(escenario 11). No es el detalle de la OT: acá los desvíos de material, tercerizados,
pintura y repuestos **vienen con importe** (D-136).

```json
{
	"workOrder": {
		"id": 54,
		"code": "OT-0054",
		"status": "FINISHED",
		"delayed": false,
		"finishedAt": "2026-12-21T19:40:00.000Z"
	},
	"deviations": {
		"currency": "ARS",
		"partial": true,
		"processes": [
			{
				"processId": 21,
				"origin": "QUOTED",
				"kind": "OWN_PROCESS",
				"itemId": 71,
				"componentPath": [],
				"name": "Mecanizado Torno CNC",
				"performed": true,
				"quotedHours": 8,
				"actualHours": 10,
				"hoursDeviation": 2
			}
		],
		"materials": [
			{
				"purchaseId": 12,
				"kind": "QUOTED",
				"itemId": 71,
				"componentPath": [],
				"material": { "id": 2, "name": "Acero", "quality": "SAE 1045" },
				"presentation": "Barra redonda Ø 50 mm",
				"unit": "KG",
				"quotedUnit": "KG",
				"quotedQuantity": 43.16,
				"purchasedQuantity": 50,
				"usedQuantity": 45,
				"quantityDeviation": 1.84,
				"quotedCost": 172640,
				"actualCost": 200000,
				"amount": 27360
			}
		],
		"outsourcedProcesses": [
			{
				"itemId": 71,
				"componentPath": [],
				"name": "Tratamiento térmico",
				"pending": true,
				"quotedCost": 30000,
				"actualCost": null,
				"amount": null
			}
		],
		"painting": [],
		"spareParts": []
	}
}
```

Un usuario con los roles `JT` y `ERP` recibe además los campos del `ERP`.

**`400 Bad Request`**

`VALIDATION_ERROR` con `details` (escenario 17). Vienen juntos todos los de forma y,
si no hay ninguno, todos los de contenido
([pasos 3 y 8](#orden-de-las-validaciones-sprint-5)). `p` es
`processes[i]` o `unplannedProcesses[i]`:

| Situación                                                       | `field`                             | `message`                                                              |
| --------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------- |
| Falta un proceso de la hoja                                     | `processes`                         | "Falta cargar un proceso de la hoja de ruta: Fresado"                  |
| `processId` que no es de la hoja vigente, o repetido            | `processes[i].processId`            | "El proceso no está en la hoja de ruta"                                |
| No realizado sin observación                                    | `processes[i].observations`         | "Explicá por qué no se realizó"                                        |
| No realizado con fecha, responsable u horas                     | el campo                            | "Un proceso no realizado no lleva este dato"                           |
| Sin fecha                                                       | `p.date`                            | "Ingresá la fecha"                                                     |
| Fecha posterior a la del día                                    | `p.date`                            | "No puede ser futura"                                                  |
| Sin responsable                                                 | `p.responsibleId`                   | "Elegí el responsable"                                                 |
| Responsable eliminado (ver abajo)                               | `p.responsibleId`                   | "El responsable fue dado de baja: elegí otro"                          |
| Solo la hora de inicio                                          | `p.endTime`                         | "Completá la hora final"                                               |
| Solo la hora final                                              | `p.startTime`                       | "Completá la hora de inicio"                                           |
| Hora final igual o anterior a la de inicio                      | `p.endTime`                         | "Tiene que ser posterior a la de inicio"                               |
| Hora sin formato `HH:mm`                                        | el campo                            | "Usá el formato HH:mm"                                                 |
| Sin horas totales                                               | `p.hours`                           | "Ingresá las horas reales"                                             |
| Horas ≤ 0 o con más de dos decimales                            | `p.hours`                           | "Tienen que ser mayores a 0, con hasta dos decimales"                  |
| No planificado sin tipo                                         | `unplannedProcesses[i].processTypeId` | "Elegí el tipo de proceso"                                           |
| No planificado sin pieza                                        | `unplannedProcesses[i].itemId`      | "Indicá la pieza"                                                      |
| La pieza no es de la OT                                         | `unplannedProcesses[i].itemId`      | "La pieza no es de esta orden de trabajo"                              |
| Falta una compra                                                | `materials`                         | "Falta cargar el material utilizado de Eje de transmisión"             |
| `purchaseId` que no es de la OT, o repetido                     | `materials[i].purchaseId`           | "La compra no es de esta orden de trabajo"                             |
| Sin cantidad utilizada                                          | `materials[i].usedQuantity`         | "Ingresá el material utilizado"                                        |
| Cantidad negativa o con más de dos decimales                    | `materials[i].usedQuantity`         | "Tiene que ser 0 o más, con hasta dos decimales"                       |
| Más que lo comprado (escenario 18)                              | `materials[i].usedQuantity`         | "Se usó más de lo comprado (50,00 kg): falta registrar una compra"     |
| Sin cantidad realizada                                          | `closing.completedQuantity`         | "Ingresá la cantidad realizada"                                        |
| Cantidad realizada menor a 1 o no entera                        | `closing.completedQuantity`         | "Tiene que ser un número entero mayor a 0"                             |
| Cantidad realizada mayor que la de la OT                        | `closing.completedQuantity`         | "No puede superar la cantidad inicial (4)"                             |
| Sin indicar retrabajos                                          | `closing.reworked`                  | "Indicá si hubo retrabajos"                                            |
| Sin motivo del retraso cuando es obligatorio                    | `closing.delayReason`               | "Contá el motivo del retraso: la orden pasó la fecha de entrega"       |
| Falta `processId` o `purchaseId`                                | el campo                            | "Indicá el proceso" o "Indicá la compra"                               |
| Falta una de las tres listas o `closing`                        | el campo                            | "Enviá este dato, aunque la lista esté vacía"                          |
| Texto más largo que su máximo (N)                               | el campo                            | "Hasta N caracteres"                                                   |

También `INVALID_PATH_PARAMETER`.

**Responsable eliminado** (HU-48, escenarios 6 y 7; D-151): un empleado dado de baja no se
puede elegir, pero se acepta si **ya estaba** en ese mismo proceso en el avance
guardado: el trabajo lo hizo antes de irse. En un proceso no planificado, si estaba
en alguno de los no planificados del avance.

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN`.

**`404 Not Found`**: `WORK_ORDER_NOT_FOUND`; `EMPLOYEE_NOT_FOUND` o
`PROCESS_TYPE_NOT_FOUND`, si el responsable o el tipo de proceso no existen.

**`409 Conflict`**: `WORK_ORDER_INVALID_STATUS`, con `currentStatus` (escenario 25).

**Orden de las validaciones:** el
[general del Sprint 5](#orden-de-las-validaciones-sprint-5).

---

#### Los desvíos

Lo que costó y llevó el trabajo contra lo **cotizado** (RN40), nunca contra la hoja
de ruta. Un valor positivo es más que lo cotizado. Se calculan al finalizar y vienen
en la respuesta de la finalización y en `deviations` del detalle, **según el rol**
(D-136):

| Campos                                                                                                            | `JT`, al finalizar | `JT`, en el detalle | `ERP`, en el detalle |
| ----------------------------------------------------------------------------------------------------------------- | :----------------: | :-----------------: | :------------------: |
| `currency`, `partial` y todo lo que no es un importe                                                              |         ✓          |          ✓          |          ✓           |
| `quotedCost`, `actualCost` y `amount` de `materials`, `outsourcedProcesses`, `painting` y `spareParts`            |         ✓          |          —          |          ✓           |
| `amount` de `processes`                                                                                           |         —          |          —          |          ✓           |
| `total`                                                                                                           |         —          |          —          |          ✓           |

"—" es que el campo **no viaja** (escenario 11). El costo hora no viaja para nadie.

**`processes`**, uno por proceso de la hoja (también los no planificados) y uno por
cada proceso cotizado que se quitó de ella:

| Campo                                                     | Tipo              | Nulo | Descripción                                                                                       |
| --------------------------------------------------------- | ----------------- | :--: | ------------------------------------------------------------------------------------------------- |
| `processId`                                               | Integer \| `null` |  Sí  | El proceso en la hoja; `null` si era cotizado y se quitó                                          |
| `origin`, `kind`, `itemId`, `componentPath`, `name`       |                   |  No  | Como en la [hoja de ruta](#la-hoja-de-ruta)                                                       |
| `performed`                                               | Boolean           |  No  | `false` si no se realizó o se quitó de la hoja                                                    |
| `quotedHours`                                             | Number            |  No  | Horas cotizadas; `0` si no estaba cotizado                                                        |
| `actualHours`                                             | Number            |  No  | Horas reales; `0` si no se realizó                                                                |
| `hoursDeviation`                                          | Number            |  No  | `actualHours − quotedHours`                                                                       |
| `amount`                                                  | Number            |  No  | Solo `ERP`. Ver el cálculo                                                                        |

**`materials`**, uno por compra:

| Campo                                                                            | Tipo                     | Nulo | Descripción                                                                                                |
| -------------------------------------------------------------------------------- | ------------------------ | :--: | ---------------------------------------------------------------------------------------------------------- |
| `purchaseId`, `kind`, `itemId`, `componentPath`, `material`, `presentation`, `unit` |                       |  No  | Los de la compra                                                                                           |
| `quotedUnit`                                                                     | `MeasureUnit` \| `null`  |  Sí  | Unidad cotizada; `null` en una adicional                                                                   |
| `quotedQuantity`                                                                 | Number                   |  No  | Cantidad cotizada; `0` en una adicional                                                                    |
| `purchasedQuantity`, `usedQuantity`                                              | Number                   |  No  | Comprada y utilizada, en `unit`                                                                            |
| `quantityDeviation`                                                              | Number \| `null`         |  Sí  | Desvío técnico: `usedQuantity − quotedQuantity`. `null` si se compró en otra unidad que la cotizada: no son comparables |
| `quotedCost`                                                                     | Number                   |  No  | Costo cotizado; `0` en una adicional                                                                       |
| `actualCost`                                                                     | Number                   |  No  | `convertedTotal` de la compra                                                                              |
| `amount`                                                                         | Number                   |  No  | Desvío económico: `actualCost − quotedCost`. No depende de lo utilizado                                    |

**`outsourcedProcesses`**, **`painting`** y **`spareParts`**, uno por cada uno
cotizado en el ítem y en sus componentes:

| Campo                             | Tipo             | Nulo | Descripción                                                                                                  |
| --------------------------------- | ---------------- | :--: | ------------------------------------------------------------------------------------------------------------ |
| `itemId`, `componentPath`, `name` |                  |  No  | La pieza y el nombre del tercerizado, el tipo de pintura o el repuesto                                       |
| `pending`                         | Boolean          |  No  | `true` si no tiene costo real registrado (CU-63)                                                             |
| `quotedCost`                      | Number           |  No  | Costo cotizado para toda la OT. En los repuestos, su costo por unidad por la cantidad efectiva               |
| `actualCost`                      | Number \| `null` |  Sí  | Costo real, en la moneda de la cotización; `null` si `pending`                                               |
| `amount`                          | Number \| `null` |  Sí  | `actualCost − quotedCost`; `null` si `pending`                                                               |
| `quotedQuantity`                  | Number           |  No  | Solo en `painting` (litros) y `spareParts` (unidades para toda la OT)                                        |
| `actualQuantity`                  | Number \| `null` |  Sí  | Solo en `painting` y `spareParts`: cantidad real; `null` si `pending`                                        |
| `quantityDeviation`               | Number \| `null` |  Sí  | Solo en `painting` y `spareParts`: `actualQuantity − quotedQuantity`; `null` si `pending`                    |

**`partial`** es `true` si alguno está `pending`. Hasta CU-63 (P-18), toda OT con
tercerizados, pintura o repuestos cotizados queda parcial.

**`total`** (solo `ERP`; escenario 12):

| Campo          | Tipo              | Nulo | Descripción                                                                                                  |
| -------------- | ----------------- | :--: | ------------------------------------------------------------------------------------------------------------ |
| `amount`       | Number            |  No  | "Desvío económico total": suma de todos los `amount`; los pendientes no suman                                |
| `percentage`   | Number            |  No  | "Sobre el costo cotizado": `amount ÷` costo total cotizado del ítem (`costs.totalCost`) `× 100`, con dos decimales |
| `registeredAt` | String (ISO 8601) |  No  | Cuándo se finalizó                                                                                           |
| `registeredBy` | Object            |  No  | Quién: `id`, `firstName` y `lastName`                                                                        |

El recorte para el `ERP` del ejemplo de arriba (costo cotizado del ítem 214.640,00):

```json
{
	"processes": [
		{
			"processId": 21,
			"origin": "QUOTED",
			"kind": "OWN_PROCESS",
			"itemId": 71,
			"componentPath": [],
			"name": "Mecanizado Torno CNC",
			"performed": true,
			"quotedHours": 8,
			"actualHours": 10,
			"hoursDeviation": 2,
			"amount": 3000
		}
	],
	"total": {
		"amount": 30360,
		"percentage": 14.14,
		"registeredAt": "2026-12-21T19:40:00.000Z",
		"registeredBy": { "id": 5, "firstName": "Jorge", "lastName": "Luna" }
	}
}
```

**Cálculo del importe de las horas**

- **Proceso cotizado:** `hoursDeviation ×` el **costo hora cotizado** (en el pintado,
  su precio hora), aunque el catálogo haya cambiado (escenario 8): (10 − 8) × 1.500 =
  **3.000,00**. No realizado o quitado de la hoja, el desvío es negativo: −8,00 h
  (escenario 13).
- **Proceso no cotizado** (`ADDED` o `UNPLANNED`): `actualHours ×` el precio hora en
  pesos de su tipo, **vigente al finalizar** (escenario 14): 3 × 1.557 =
  **4.671,00**. Si la cotización es en dólares, se divide por el valor del dólar **de
  la cotización** (D-142) y se redondea al final: 4.671 ÷ 1.100 = **USD 4,25**
  (escenario 15).

Todos los importes van en la moneda de la cotización, redondeados a dos decimales con
la mitad hacia arriba; el total suma los importes ya redondeados.

**Ejemplo de la HU** (escenarios 8 a 10): horas 3.000,00 + material 200.000 −
172.640 = 27.360,00 + tratamiento térmico 32.000 − 30.000 = 2.000,00 → total
**32.360,00**. Con la contratación pendiente, el total es 30.360,00 y `partial` es
`true`. Cuando se registre el costo real (CU-63), el desvío se recalcula y la OT
conserva su estado (escenario 20).

---

### 3.18 Entregas: /deliveries

**Autenticación requerida:** Sí.
**Rol requerido:** `ERP`.

**Sprint 5** (CU-31, DTC-23; RN41). Una entrega es el registro de un **remito**: qué
cantidad de cada OT se le entregó a la fábrica. El remito se emite fuera del sistema.

Es un recurso propio, y no una subruta de una OT, porque **un remito puede incluir
varias OT** de la misma fábrica y se registra entero o no se registra (D-144). Las
entregas de una OT se ven en `deliveries` de
[su detalle](#get-work-ordersworkorderid). Una entrega no se modifica ni se elimina
en este sprint, y no hay un listado de entregas.

---

#### `POST /deliveries`

Registra una entrega.

**Rol requerido:** `ERP` (escenario 15).

**Cuerpo de la petición**

```json
{
	"deliveryNoteNumber": "0001-00000123",
	"date": "2026-12-22",
	"items": [
		{ "workOrderId": 54, "quantity": 4 },
		{ "workOrderId": 55, "quantity": 5 }
	]
}
```

| Campo                 | Tipo           | Requerido | Restricciones                                                                                                        |
| --------------------- | -------------- | :-------: | -------------------------------------------------------------------------------------------------------------------- |
| `deliveryNoteNumber`  | String         |    Sí     | "N.º de remito". 4 números, un guion y 8 números (escenario 10). Único entre todas las entregas (escenario 8)       |
| `date`                | String (fecha) |    Sí     | "Fecha del remito". Entre la finalización más reciente de las OT elegidas y la fecha del día, inclusive (escenario 11) |
| `items`               | Object[]       |    Sí     | Al menos uno. Sin repetir una OT                                                                                     |
| `items[].workOrderId` | Integer        |    Sí     | Una OT en `FINISHED`. Todas de la misma fábrica (escenario 6)                                                       |
| `items[].quantity`    | Integer        |    Sí     | "Cantidad". Entre 1 y su `pendingDeliveryQuantity` (escenario 7)                                                    |

La finalización se compara por el día de `finishedAt` en Córdoba.

**Cómo lo usa el prototipo**

"Registrar entrega", en el detalle de una OT finalizada, abre el formulario con esa
OT elegida y su cantidad pendiente propuesta (escenario 4). Las demás salen de
[`GET /work-orders`](#get-work-orders) con `status=FINISHED` y `factoryId`. El
resumen antes de confirmar (escenario 12) no llama a la API.

**Efectos**

- Se registra la entrega con el usuario y la fecha y hora (escenario 1).
- En cada OT se suma la cantidad a `deliveredQuantity` y se agrega el evento
  `DELIVERY_REGISTERED`.
- La OT que completa su cantidad pasa a `DELIVERED`, con su entrada en `history`; la
  que no, **sigue en `FINISHED`** (escenarios 2, 3 y 5).
- Es **atómica**: si falla con una OT, no se registra con ninguna (escenario 14).
- El tope es la cantidad **pedida**, aunque la cantidad realizada haya sido menor
  (RN41; P-19).

**Respuestas**

**`201 Created`**

```json
{
	"id": 3,
	"deliveryNoteNumber": "0001-00000123",
	"date": "2026-12-22",
	"factory": { "id": "1", "legalName": "EDASA", "code": "EDA" },
	"registeredAt": "2026-12-22T14:00:00.000Z",
	"registeredBy": { "id": 2, "firstName": "Mónica", "lastName": "Ríos" },
	"items": [
		{
			"workOrder": { "id": 54, "code": "OT-0054", "description": "Eje de transmisión", "status": "DELIVERED" },
			"quantity": 4,
			"orderedQuantity": 4,
			"deliveredQuantity": 4,
			"pendingDeliveryQuantity": 0
		},
		{
			"workOrder": { "id": 55, "code": "OT-0055", "description": "Buje de bronce", "status": "FINISHED" },
			"quantity": 5,
			"orderedQuantity": 10,
			"deliveredQuantity": 5,
			"pendingDeliveryQuantity": 5
		}
	]
}
```

| Campo                                                     | Tipo              | Descripción                                                              |
| --------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------ |
| `id`                                                      | Integer           | Identificador único                                                      |
| `deliveryNoteNumber`                                      | String            | N.º de remito                                                            |
| `date`                                                    | String (fecha)    | Fecha del remito                                                         |
| `factory`                                                 | Object            | La fábrica de las OT: `id`, `legalName` y `code`                         |
| `registeredAt`                                            | String (ISO 8601) | Cuándo se registró                                                       |
| `registeredBy`                                            | Object            | Quién: `id`, `firstName` y `lastName`                                    |
| `items[].workOrder`                                       | Object            | La OT: `id`, `code`, `description` y su `status` **después** de la entrega |
| `items[].quantity`                                        | Integer           | Lo que se entregó con este remito                                        |
| `items[].orderedQuantity`                                 | Integer           | La cantidad de la OT                                                     |
| `items[].deliveredQuantity`, `items[].pendingDeliveryQuantity` | Integer      | Totales de la OT después de la entrega                                   |

**`400 Bad Request`**

`VALIDATION_ERROR` con `details` (escenarios 7, 9, 10 y 11):

| Situación                                | `field`                | `message`                                                                                     |
| ---------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------- |
| Falta el número de remito                | `deliveryNoteNumber`   | "Ingresá el número de remito"                                                                 |
| No tiene el formato                      | `deliveryNoteNumber`   | "El formato es 0001-00000123: 4 números, un guion y 8 números"                                |
| Falta la fecha o no es una fecha         | `date`                 | "Ingresá la fecha del remito"                                                                 |
| Fecha fuera de rango                     | `date`                 | "La fecha es inválida: tiene que estar entre el 21/12/2026 (finalización) y hoy"              |
| Falta `items` o está vacía               | `items`                | "Elegí al menos una orden de trabajo"                                                         |
| Falta la OT de un elemento               | `items[i].workOrderId` | "Elegí la orden de trabajo"                                                                   |
| Una OT repetida                          | `items[i].workOrderId` | "La orden de trabajo está repetida"                                                           |
| Falta la cantidad                        | `items[i].quantity`    | "Ingresá la cantidad"                                                                         |
| Cantidad 0, negativa o decimal           | `items[i].quantity`    | "Tiene que ser un número entero mayor a 0"                                                    |
| Mayor que la pendiente                   | `items[i].quantity`    | "No puede superar las 8 pendientes"                                                           |

**`401`** · **`403`**: `401` de sesión y `FORBIDDEN`.

**`404 Not Found`**: `WORK_ORDER_NOT_FOUND`, si alguna OT no existe: "No se encontró
la orden de trabajo 99."

**`409 Conflict`**

- `WORK_ORDER_INVALID_STATUS`: alguna OT no está en `FINISHED` (escenario 13). El
  mensaje nombra la primera y `currentStatus` es el suyo
  ([formato](#operaciones-fuera-de-estado)).
- `DELIVERY_NOTE_NUMBER_TAKEN` (escenario 8), con `details`:

    ```json
    {
    	"statusCode": 409,
    	"error": "Conflict",
    	"code": "DELIVERY_NOTE_NUMBER_TAKEN",
    	"message": "El remito 0001-00000123 ya está registrado",
    	"path": "/api/deliveries",
    	"timestamp": "2026-12-22T14:00:00.000Z",
    	"details": [
    		{ "field": "deliveryNoteNumber", "message": "El remito 0001-00000123 ya está registrado" }
    	]
    }
    ```

**`422 Unprocessable Content`**: `DELIVERY_FACTORY_MISMATCH`, si las OT no son todas
de la misma fábrica: "Todas las órdenes de un remito tienen que ser de la misma
fábrica."

**Orden de las validaciones:** el
[general del Sprint 5](#orden-de-las-validaciones-sprint-5). Dos entregas simultáneas
no pueden superar la cantidad de una OT: la segunda se valida con lo que quedó.

---

## 4. Información general

### Base URL

```text
/api
```

Igual que en el Sprint 1: el frontend llama a `/api` y el proxy (nginx) lo deriva
al backend. Las rutas de este documento se escriben sin el prefijo.

### Autenticación

Todos los endpoints, salvo los de sesión (`/auth/login`, `/auth/refresh` y
`/auth/logout`) y `GET /health/db`, requieren el `accessToken` de la sesión:

```http
Authorization: Bearer <accessToken>
```

Esto incluye a **los endpoints del Sprint 1**, que eran públicos hasta el
Sprint 2 (ver [7.2 del historial](#72-endpoints-del-sprint-1-que-cambian)).

`GET /health/db` es público (D-80): responde `200` cuando el servicio y su base
de datos están operativos. Su cuerpo no forma parte de este contrato.

### Sesión

Reglas de CU-53, CU-52 y RNF08.

**Tiempos**

| Qué                             | Tiempo                      | Qué pasa al cumplirse                                                                                                                      |
| ------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Vida del `accessToken`          | **15 minutos**              | La API responde `401 ACCESS_TOKEN_EXPIRED`; el cliente pide otro con `POST /auth/refresh` y repite la petición, sin que el usuario lo note |
| Inactividad                     | **30 minutos**              | La sesión se cierra (motivo `INACTIVITY`) y responde `401 SESSION_EXPIRED`                                                                 |
| Duración máxima (refresh token) | **7 días** desde el ingreso | La sesión se cierra (motivo `EXPIRED`) y responde `401 SESSION_EXPIRED`, aunque haya habido actividad                                      |

Los tres tiempos son configuración del servidor. Lo contractual es cómo se
informan: `expiresIn`, `inactivityTimeoutSeconds` y `sessionExpiresAt` en la
respuesta del login y del refresh, y los códigos de error.

**Reglas**

- **Una sesión por ingreso.** Cada `POST /auth/login` correcto abre una sesión
  nueva en el servidor, con su propio refresh token. Un usuario puede tener
  varias abiertas (en distintos equipos).
- **La sesión se verifica en cada petición.** El `accessToken` no alcanza por sí
  solo: el backend comprueba además que su sesión siga abierta. Por eso un cierre
  de sesión o una baja cortan el acceso desde la petición siguiente,
  sin esperar a que el `accessToken` venza (CU-52, escenario 3).
- **Qué es actividad.** Cada petición a la API con el `accessToken` renueva la
  última actividad de la sesión. **`POST /auth/refresh` no la renueva** (D-46).
  El prototipo, además, cuenta la inactividad en la pantalla y cierra la sesión
  por su cuenta; `inactivityTimeoutSeconds` le dice cuánto esperar.
- **Rotación del refresh token.** Cada `POST /auth/refresh` reemplaza el refresh
  token por uno nuevo con el mismo vencimiento. Presentar uno ya reemplazado,
  pasados 30 segundos de la rotación, cierra la sesión (motivo `REVOKED`).
- **Cierre manual.** `POST /auth/logout` cierra la sesión con motivo `MANUAL`.
- **Cambio de contraseña.** `POST /auth/change-password` cierra las demás
  sesiones del usuario con motivo `PASSWORD_CHANGED`; la sesión desde la que se
  hizo el cambio sigue abierta (D-55).
- **Bloqueo.** Cinco intentos fallidos consecutivos bloquean el ingreso
  **temporalmente** (`423 USER_BLOCKED` con `Retry-After`). El contador vuelve a
  `0` con cada ingreso correcto. El bloqueo no cierra las sesiones que el usuario
  ya tenía abiertas: si alguien prueba contraseñas desde otro equipo, el usuario
  no pierde su trabajo (D-53).
- **Roles en cada petición.** Los permisos se verifican en el backend en cada
  operación con los roles vigentes del usuario (RNF09), no con los que tenía al
  ingresar.
- **Usuario que deja de estar activo.** Si un usuario pasa a inactivo con
  sesiones abiertas, la petición siguiente responde `401 UNAUTHENTICATED`.
  Desde el Sprint 5 ocurre al dar de baja a su empleado, que además cierra esas
  sesiones con motivo `REVOKED` (CU-48).

**Qué hace el cliente con cada `401`**

| `code`                 | Qué hace el cliente                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `ACCESS_TOKEN_EXPIRED` | Llama a `POST /auth/refresh` y repite la petición. Si el refresh también falla, sigue según su `code` |
| `SESSION_EXPIRED`      | Pantalla de ingreso con el mensaje de la respuesta ("Tu sesión expiró por inactividad")               |
| `UNAUTHENTICATED`      | Pantalla de ingreso sin mensaje                                                                       |

Los mensajes de `SESSION_EXPIRED` y `UNAUTHENTICATED` están en
[`POST /auth/refresh`](#post-authrefresh). El de `ACCESS_TOKEN_EXPIRED` no se
muestra al usuario:

```json
{
	"statusCode": 401,
	"error": "Unauthorized",
	"code": "ACCESS_TOKEN_EXPIRED",
	"message": "El token de acceso expiró.",
	"path": "/api/employees",
	"timestamp": "2026-10-15T13:05:00.000Z"
}
```

Si varias peticiones reciben `ACCESS_TOKEN_EXPIRED` a la vez, el cliente hace
**un solo** refresh y las repite todas con el token nuevo.

Después de ingresar de nuevo, el prototipo vuelve a la pantalla en la que
estaba (CU-53, escenario 6) si los roles la permiten.

Los datos de la sesión que guarda el servidor son los del CU-53 más los del
refresh token: usuario, inicio, última actividad, vencimiento, refresh token
vigente (guardado como hash, nunca en claro), fin y motivo de cierre (`MANUAL`,
`INACTIVITY`, `EXPIRED`, `REVOKED` o `PASSWORD_CHANGED`). No se exponen como recurso en este sprint;
lo único que sale de ellos es el `lastAccessAt` de cada usuario.

### Autorización

Un endpoint indicado con un rol requiere que el usuario lo tenga. Cuando se
indican dos roles ("`AT` o `EC`"), alcanza con **uno**. Un usuario con varios
roles tiene la suma de sus permisos. Si no tiene ninguno de los roles pedidos,
la respuesta es `403 FORBIDDEN` y no devuelve ningún dato de la operación
(CU-53, escenario 8).

#### Permisos por rol

Tomada de `docs/dominio/Matriz de permisos.md`, de `docs/dominio/07-matriz-rbac.md`
y de los permisos del prototipo V5.0 (`PERM`), con las lecturas que el Sprint 3
agrega para que el ERP y el EC operen las solicitudes y las cotizaciones (D-66,
D-67), lo que agrega el Sprint 4 y los accesos del `JT` del Sprint 5 (D-137):

| Funcionalidad                                                 | CU               | US  | ERP | EC  | AT  | JT  | ER  | AS  |
| ------------------------------------------------------------- | ---------------- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Iniciar y cerrar sesión, cambiar la contraseña propia         | 52, 53, 54       |  ✓  |     |     |     |     |     |     |
| Registrar, modificar, consultar y dar de baja empleados | 45 – 48 |  |  |  |  |  |  | ✓ |
| Registrar y consultar usuarios                                | 05, 07           |     |     |     |     |     |     |  ✓  |
| Registrar, modificar y consultar tipos de proceso             | 09, 10, 11       |     |     | ✓¹  |  ✓  |     |     |     |
| Consultar nombres de empleados y de tipos de proceso, sin precios | 28, 30 |  |  |  |  | ✓ |  |  |
| Registrar y consultar materiales; consultar el tipo de cambio | 37, 39 |  |  | ✓¹ | ✓ | ✓ |  |  |
| Registrar y consultar proveedores (listado) | 33, 35 |  |  | ✓¹ | ✓ | ✓ |  |  |
| Modificar y dar de baja proveedores | 34, 36 |  |  | ✓¹ | ✓ |  |  |  |
| Administrar rubros                                            | 41 – 44          |     |  ✓  |     |     |     |     |     |
| Administrar fábricas y encargados                             | 01 – 04, 58 – 61 |     |  ✓  |     |     |     |     |     |
| Consultar fábricas y el listado de encargados                 | 03, 60 (para 15) |     |  ✓  | ✓²  |     |     |     |     |
| Registrar solicitud de cotización                             | 13               |     |  ✓  |     |     |     |     |     |
| Consultar solicitudes, su documentación y los EC asignables   | 13, 14, 67       |     |  ✓  |  ✓  |     |     |     |     |
| Desestimar solicitud                                          | 62               |     |     |  ✓  |     |     |     |     |
| Registrar cotización, sus ítems, componentes y condiciones    | 14, 14.1 – 14.3, 17 |  |     |  ✓  |     |     |     |     |
| Consultar el historial de cotizaciones de una pieza           | 16               |     |     |  ✓  |     |     |     |     |
| Consultar cotizaciones                                        | 15               |     | ✓³  |  ✓  |     |     |     |     |
| Generar el informe de una cotización                          | 20               |     |     |  ✓  |     |     |     |     |
| Enviar el informe de una cotización | 21 |  |  | ✓ |  |  |  |  |
| Registrar orden de compra                                     | 23               |     |  ✓  |     |     |     |     |     |
| Consultar órdenes de trabajo y sus archivos                   | 19               |     | ✓⁴  |     |     |  ✓  |     |     |
| Consultar la hoja de ruta y su PDF | 16, 27, 30 |  | ✓ | ✓⁵ |  | ✓ |  |  |
| Consultar las compras de material de una OT | 25, 26 |  | ✓ |  |  | ✓ |  |  |
| Registrar compras y recepción, iniciar la construcción, modificar la hoja de ruta y finalizar | 25 – 28, 30 |  |  |  |  | ✓ |  |  |
| Registrar entrega | 31 |  | ✓ |  |  |  |  |  |

**US** es cualquier usuario autenticado, tenga el rol que tenga.

¹ El Encargado de Cotización hereda los permisos del Administrativo Técnico.

² Solo lectura: la necesita para los filtros "Cliente" y "Fábrica" de la
consulta de cotizaciones (D-67).

³ Sin el desglose de costos de los ítems (D-65).

⁴ Como el prototipo, la historia (DTC-7, escenario 12) y las dos matrices (D-114). Los archivos de una OT los ve el `ERP` por su acceso
general a los archivos.

⁵ Desde el historial de la pieza (CU-16, escenario 8; D-139). El resto de la OT no.

Lo que cada rol recibe dentro de una OT (importes y desvíos) está en
[3.17](#317-órdenes-de-trabajo-work-orders).

Desde el Sprint 4 el Jefe de Taller tiene las órdenes de trabajo (menú "Taller",
compartido con el ERP). El Encargado de Reportes sigue **sin ningún endpoint**,
más allá de la sesión y del cambio de contraseña: el prototipo le muestra
"Todavía no hay módulos disponibles para tu rol".

#### Matriz por recurso

| Recurso                                                                                      | Lectura (`GET`) | Escritura                                                                                                           |
| -------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------- |
| `/auth`                                                                                      | -               | Público (`login`); con la cookie de sesión (`refresh`, `logout`); cualquier usuario autenticado (`change-password`) |
| `/health/db`                                                                                 | Público         | -                                                                                                                   |
| `/employees`                                                                                 | `AS`            | `AS`                                                                                                                |
| `/employees/names` | `JT` | - |
| `/users`                                                                                     | `AS`            | `AS`                                                                                                                |
| `/process-types`                                                                             | `AT` o `EC`     | `AT` o `EC`                                                                                                         |
| `/process-types/{id}/history`                                                                | `AT` o `EC`     | -                                                                                                                   |
| `/process-types/names` | `JT` | - |
| `/exchange-rate` | `AT`, `EC` o `JT` | - |
| `/materials`, `/materials/names` | `AT`, `EC` o `JT` | `AT`, `EC` o `JT` (alta) |
| `/suppliers` | `AT`, `EC` o `JT` | `AT`, `EC` o `JT` (alta) |
| `/suppliers/{id}` | `AT` o `EC` | `AT` o `EC` |
| `/categories`                                                                                | `ERP`           | `ERP`                                                                                                               |
| `/factories`, `/factories/{id}`                                                              | `ERP` o `EC`    | `ERP`                                                                                                               |
| `/factories/{id}/parts`, `/factories/{id}/parts/without-drawing`, `/factories/{id}/parts/history` | `EC`       | -                                                                                                                   |
| `/managers`                                                                                  | `ERP` o `EC`    | -                                                                                                                   |
| `/factories/{factoryId}/managers` y sus subrutas                                             | `ERP`           | `ERP`                                                                                                               |
| `/quotation-requests`, `/quotation-requests/{id}`                                            | `ERP` o `EC`    | `ERP` (alta)                                                                                                        |
| `/quotation-requests/{id}/dismissal`                                                         | -               | `EC`                                                                                                                |
| `/files/{id}`, `/files/{id}/preview`, `/files/{id}/printable`, `/files/{id}/download`        | `ERP` o `EC`; `JT` los de una OT | -                                                                                                  |
| `/quotation-requests/{id}/documents` y su `confirm`                                          | -               | `ERP`                                                                                                               |
| `/quotation-assignees`                                                                       | `ERP` o `EC`    | -                                                                                                                   |
| `/quotations`, `/quotations/{id}`                                                            | `ERP` o `EC`    | `EC`                                                                                                                |
| `/quotations/{id}/items`, `/quotations/{id}/commercial-conditions`, `/quotations/{id}/issue`, `/quotations/{id}/report` | - | `EC`                                                                                                     |
| `/quotations/{id}/send-document` y sus `options` | `EC` | `EC` |
| `/quotations/{id}/purchase-order-documents` y su `confirm`, `/quotations/{id}/purchase-order` | -              | `ERP`                                                                                                               |
| `/quotation-responsibles`                                                                    | `ERP` o `EC`    | -                                                                                                                   |
| `/work-orders`, `/work-orders/{id}`                                                          | `JT` o `ERP`    | -                                                                                                                   |
| `/work-orders/{id}/material-purchases` | `JT` o `ERP` | `JT` |
| `/work-orders/{id}/material-reception`, `/work-orders/{id}/construction` | - | `JT` |
| `/work-orders/{id}/route-sheet` | `JT`, `ERP` o `EC` | `JT` |
| `/work-orders/{id}/route-sheet/document` | - | `JT`, `ERP` o `EC` (generar el PDF) |
| `/work-orders/{id}/completion` y su `draft` | `JT` | `JT` |
| `/deliveries` | - | `ERP` |

### Formato de intercambio

Todas las solicitudes y respuestas usan JSON.

```http
Content-Type: application/json
Accept: application/json
```

Las excepciones son dos: el refresh token, que viaja en la cookie
`refresh_token` (ver [§3.1](#31-sesión-auth)), y los archivos, que se suben y se
bajan directo de S3 con URLs firmadas, nunca a través de la API
([3.15](#315-archivos-files)).

- **Identificadores:** enteros. Excepción: las fábricas y los encargados, cuyos
  identificadores viajan como texto (`"3"`), como en lo implementado (D-79).
- **Nombres de campos:** en inglés y `camelCase`, como en el Sprint 1. Los
  valores que ve el usuario (mensajes, nombres) van en castellano.
- **Fechas y horas:** ISO 8601 en UTC, como en el Sprint 1:
  `2026-10-15T12:30:00.000Z`. El cliente las muestra en la hora de Córdoba
  (`America/Argentina/Cordoba`): ese ejemplo es "15/10/2026 09:30".
- **Montos y tipo de cambio:** números JSON con hasta dos decimales (`1557`,
  `1.13`, `1385.5`). El backend los guarda como decimales exactos de dos
  posiciones, no como punto flotante. El formato con separadores
  ("$ 1.557,00", "US$ 1,13") lo pone el cliente.
- **Textos:** se guardan sin espacios al principio ni al final. Un campo
  opcional que llega vacío (`""`) se guarda como `null`.
- **Campos desconocidos:** un cuerpo o una consulta con campos que el endpoint no
  declara responde `400 VALIDATION_ERROR`, igual que en el Sprint 1.
- **Fechas sin hora** (Sprint 3): las fechas de calendario (`requestDate`,
  `quotedAt`, `expiresAt`, `requestDateFrom`, `requestDateTo` y, desde el
  Sprint 4, la `date` de la orden de compra y `agreedDeliveryDate`; desde el
  Sprint 5, las de compras, recepción, procesos y entregas) viajan como
  `AAAA-MM-DD`, sin hora ni zona: `2026-11-20`. Son días de Córdoba. "La fecha del
  día" es la fecha actual en `America/Argentina/Cordoba` (D-74).
- **Horas del día** (Sprint 5): `startTime` y `endTime` van como texto `HH:mm` de 24
  horas, en hora de Córdoba.
- **Días hábiles** (Sprint 3 y 4): de lunes a viernes; un feriado que cae de
  lunes a viernes **cuenta como hábil** (RN29). Se usan en el vencimiento de la
  oferta y en la entrega pactada de una orden de trabajo.
- **Cantidades del ítem** (Sprint 3): horas, litros, cantidades de material y de
  repuestos y porcentajes van, como los montos, con hasta dos decimales. Cantidad
  de unidades, plazos y días, enteros.
- **Opcionales vacíos:** viajan como `null`. Excepción: los proveedores los
  omiten (ver [3.7](#37-proveedores-suppliers)).

### Comparación de textos

Varias reglas comparan textos "sin distinguir mayúsculas, acentos ni espacios
repetidos". Significa: se pasan a minúsculas, se quitan los acentos, se quitan
los espacios de los extremos y se reduce a uno cada grupo de espacios. Con ese
criterio, "Teflón", "teflon" y " TEFLON " son el mismo texto. Lo usan:

| Regla                                    | Dónde                           |
| ---------------------------------------- | ------------------------------- |
| Unicidad del nombre de tipo de proceso   | `POST` y `PATCH /process-types` |
| Unicidad de nombre y calidad de material | `POST /materials`               |
| Grafía del nombre de material            | `POST /materials`               |
| Búsquedas (`search`, `name`, `quality`)  | Todos los listados              |
| Unicidad del nombre de fábrica           | `POST` y `PATCH /factories`     |

El nombre de usuario se compara solo sin distinguir mayúsculas: "MCastro" y
"mcastro" son el mismo usuario. El código de fábrica, igual: "oxy" y "OXY" son el
mismo código.

Los **números de plano**, las revisiones y las variantes se comparan además sin
espacios ni guiones: "p450", "P 450" y "P-450" son el mismo plano (RN06, ver
[3.13](#313-ítems-y-piezas)).

### Estado de los registros

| Recurso         | Baja                                                                        | Cómo se ve un registro dado de baja                                  |
| --------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Empleado | Lógica, sin reactivación (CU-48, Sprint 5) | `active: false`, con `deactivation` en su `GET`; aparece con `includeInactive=true` |
| Usuario | Solo con la baja de su empleado (CU-48, Sprint 5); la propia (CU-08) es posterior | `status: INACTIVE`; aparece con `includeInactive=true` y en su `GET` |
| Tipo de proceso | No en este sprint (CU-12)                                                   | -                                                                    |
| Material        | No en este sprint (CU-40)                                                   | -                                                                    |
| Proveedor       | Lógica, sin reactivación (CU-36)                                            | No aparece: el listado lo excluye y su `GET` responde `404`          |
| Rubro           | Lógica, con reactivación (CU-44)                                            | `active: false`; aparece con `active=false` y en su `GET`            |
| Fábrica         | Lógica, en cascada; se reactiva al registrarla de nuevo con su CUIT (CU-61) | `active: false`; aparece con `includeInactive=true` y en su `GET`    |
| Encargado       | Lógica; solo se reactiva con su fábrica (CU-04)                             | `isActive: false`; aparece con `includeInactive=true` y en su `GET`  |
| Solicitud       | No se elimina; se desestima (CU-62, Sprint 4)                               | `status: DISMISSED`, con `dismissal`                                 |
| Cotización      | Solo el borrador, y es física (CU-14; también al desestimar la solicitud)   | Deja de existir; su número no se reutiliza                           |
| Pieza           | Física, con su último ítem (RN47)                                           | Deja de existir                                                      |
| Orden de trabajo | No se elimina; se cancela (CU-24, posterior)                               | `status: CANCELLED`                                                  |
| Compra de material, entrega | No se eliminan; la compra se corrige (Sprint 5) | - |

### Historial de estados

**Sprint 4** (RN49; CU-62 escenario 13, CU-22 escenario 5, CU-67 escenario 8).
Cada cambio de estado de una solicitud, una cotización o una orden de trabajo
queda registrado y **no se modifica**. El historial viene en `history` del
detalle de cada uno (D-101), del más antiguo al más reciente, con esta forma:

| Campo    | Tipo                 | Nulo | Descripción                                                                                     |
| -------- | -------------------- | :--: | ----------------------------------------------------------------------------------------------- |
| `at`     | String (ISO 8601)    |  No  | Fecha y hora del cambio                                                                         |
| `from`   | String \| `null`     |  Sí  | Estado anterior, con el enumerado de la entidad. `null` en la creación                          |
| `to`     | String               |  No  | Estado nuevo                                                                                    |
| `actor`  | `HistoryActor`       |  No  | `USER` o `SYSTEM`                                                                               |
| `user`   | Object \| `null`     |  Sí  | Con `actor` `USER`: `id`, `firstName` y `lastName`. `null` con `SYSTEM`                         |
| `reason` | String \| `null`     |  Sí  | El motivo, cuando la operación lo pide (desestimación; cancelación de una OT, posterior)        |

El historial de la solicitud suma `quotationCode` en cada elemento, porque reúne
los cambios de sus cotizaciones ([3.11](#311-solicitudes-de-cotización)).

Qué se registra:

| Entidad          | Cambios                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| Solicitud        | Alta (`PENDING`), primera cotización (`IN_QUOTATION`), vuelta a `PENDING`, `CONCLUDED`, `DISMISSED` (con motivo)  |
| Cotización       | Creación (`DRAFT`), emisión (`QUOTED`), vencimiento (`EXPIRED`, actor `SYSTEM`), adjudicación                     |
| Orden de trabajo | Creación con su estado inicial y, desde el Sprint 5, cada avance: `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION`, `FINISHED` y `DELIVERED`. Lo que no es un cambio de estado va en [`events`](#el-historial-de-modificaciones-events) |

Las modificaciones de un borrador no se registran (RN32); el historial de
modificaciones de una cotización emitida es de CU-18. Las solicitudes y
cotizaciones registradas antes del Sprint 4 traen solo lo que se pueda
reconstruir al migrar (P-13).

**Borrador eliminado (D-126).** Un borrador que se elimina, con
[`DELETE /quotations/{quotationId}`](#delete-quotationsquotationid) o al
desestimar la solicitud, deja de existir **con su historial**: su creación en
`DRAFT` deja de aparecer también en el historial de la solicitud. La solicitud
conserva sus propios cambios de estado (la vuelta a `PENDING`, el paso a
`DISMISSED`); no queda registro de los números de los borradores eliminados
(D-127). Es la única excepción a que el historial no se
modifica (RN49; DOC-51).

### Procesos programados

**Sprint 4.** El backend corre **una vez por día** dos controles automáticos, sin
endpoint ni usuario (D-117). En los dos:

- corren a las **00:05 de Córdoba**, así que "la fecha del día" es la del día que
  empieza (la hora es configuración del servidor);
- son **idempotentes**: correrlos dos veces en el mismo día no cambia ni duplica
  nada (CU-22, escenario 9; CU-29, escenario 6);
- **recuperan los días omitidos**: si un día no corrieron, la ejecución siguiente
  procesa también lo que debió procesarse antes (CU-22, escenario 10; CU-29,
  escenario 8);
- procesan cada registro **por separado**: si uno falla, los demás se procesan y
  el que falló queda como estaba hasta la ejecución siguiente (CU-22, escenario
  11; CU-29, escenario 9); la falla va al registro del servidor (RNF13).

**Vencimiento de ofertas (CU-22, DTC-20; RN29, transición C7).** Cada cotización
`QUOTED` con `expiresAt` **anterior** a la fecha del día pasa a `EXPIRED`
(escenarios 1, 2 y 4): una que vence el martes 01/12/2026 sigue en `QUOTED` el
01/12 y pasa a `EXPIRED` el 02/12. Ningún otro estado cambia (escenario 3). Por
cada una:

- queda en su `history` el cambio `QUOTED` → `EXPIRED` con `actor` `SYSTEM` y la
  fecha y hora (escenario 5);
- su solicitud **evalúa su cierre**: pasa a `CONCLUDED` si todas sus cotizaciones
  quedaron en un estado final con al menos una adjudicada (escenario 6); si todas
  vencieron sin adjudicarse, o queda alguna `DRAFT` o `QUOTED`, sigue en
  `IN_QUOTATION` (escenarios 7 y 8) y el EC decide si cotiza de nuevo o la
  desestima.

**Trabajos demorados (CU-29, DTC-15; RN38).** Cada orden de trabajo en
`PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION` o
`IN_CONSTRUCTION`, sin la marca, con `agreedDeliveryDate` **anterior** a la fecha
del día, queda con `delayed` en `true` y `delayedAt` con la fecha y hora
(escenarios 1, 2 y 7). El estado no cambia (escenario 3); las finalizadas,
entregadas, facturadas y canceladas no se marcan (escenarios 4 y 5). La marca se
ve en la consulta y cuenta en el indicador "Demorados" (escenario 10).

Hasta que corre el control, la API trata a una `QUOTED` con `expiresAt` pasado
como vencida en las operaciones que dependen de eso (no se adjudica, no impide
desestimar). Cómo se programa la ejecución (un planificador dentro del backend o
uno externo) es infraestructura y se decide con un ADR antes de implementarse
(P-12).

---

## 5. Convenciones de respuestas

### 5.1 Respuestas exitosas

Se mantienen las del Sprint 1.

**POST / PATCH / GET — Recurso individual**

El recurso, sin sobre:

```json
{
	"id": 1,
	"name": "Mecanizado Torno Manual"
}
```

**GET — Colección paginada**

```json
{
	"items": [],
	"total": 57,
	"page": 1,
	"limit": 20
}
```

`total` cuenta los registros que cumplen los filtros en todas las páginas, no los
de esta página. `page` y `limit` repiten los aplicados, porque el servidor
completa los valores por defecto. Una colección sin resultados devuelve `items`
vacío y `total` en `0`.

**GET — Colección no paginada**

Las listas cortas se devuelven completas, con el mismo `items` pero sin `total`,
`page` ni `limit`:

```json
{
	"items": []
}
```

| Endpoint                                           | Por qué no se pagina                                         |
| -------------------------------------------------- | ------------------------------------------------------------ |
| `GET /process-types/{processTypeId}/history`       | Pocos cambios por tipo; el prototipo la muestra completa     |
| `GET /materials/names`                             | Unas decenas de nombres; alimenta un desplegable             |
| `GET /quotation-assignees`                         | Los EC activos; alimenta un desplegable                      |
| `GET /quotation-responsibles`                      | Los responsables; alimenta un filtro                         |
| `GET /factories/{factoryId}/parts/without-drawing` | Las piezas sin plano de una fábrica; suma `nextInternalCode` |
| `GET /factories/{factoryId}/parts/history`         | Las piezas de un plano en una fábrica, con sus cotizaciones (Sprint 4) |
| `GET /employees/names` | Los empleados activos; alimenta un desplegable (Sprint 5) |
| `GET /process-types/names` | Los tipos de proceso, sin precios; alimenta un desplegable (Sprint 5) |

`GET /factories/{factoryId}/parts` tiene su propia forma (`exactMatches` y
`otherVersions`), descripta en [3.13](#313-ítems-y-piezas).

`GET /work-orders` (Sprint 4) es una colección paginada que suma `summary`, los
indicadores de la consulta ([3.17](#317-órdenes-de-trabajo-work-orders)).

**Respuestas que no son un recurso** (Sprint 4 y 5): `POST …/report` y
`POST …/route-sheet/document` devuelven `{ fileName, url, expiresAt }`, como las URLs
firmadas de [3.15](#315-archivos-files).

**Operaciones sobre una orden de trabajo** (Sprint 5): qué devuelve cada una.

| Endpoint | Respuesta |
| -------- | --------- |
| `POST …/material-reception`, `POST …/construction` | `200` con el detalle de la OT |
| `POST …/material-purchases` | `201` con las compras de la OT, como su `GET` |
| `PATCH …/material-purchases/{purchaseId}` | `200` con las compras de la OT, como su `GET` |
| `PUT …/route-sheet` | `200` con la hoja de ruta, como su `GET` |
| `PUT …/completion/draft` | `200` con los datos de la finalización, como su `GET` |
| `POST …/completion` | `200` con el resultado y los desvíos |
| `POST /deliveries` | `201` con la entrega |

**Escrituras sobre partes de una cotización** (Sprint 3): `POST` y `PATCH` de ítems
y `PUT` de condiciones comerciales devuelven la **cotización completa** (D-75).
Desde el Sprint 4, también `POST …/purchase-order` (`201`); y
`POST …/dismissal` devuelve la solicitud completa (`200`).

**DELETE / logout / change-password / deactivate — Sin contenido**

`204 No Content`, sin cuerpo.

### 5.2 Respuesta de error

Todas las respuestas de error usan la estructura del Sprint 1
(`docs/openapi/components/schemas/Error.yaml`), con un campo nuevo, `code`:

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "USERNAME_TAKEN",
	"message": "El nombre de usuario ya está en uso",
	"path": "/api/users",
	"timestamp": "2026-10-15T13:10:00.000Z",
	"details": [
		{
			"field": "username",
			"message": "El nombre de usuario ya está en uso"
		}
	]
}
```

| Campo        | Descripción                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `statusCode` | Código HTTP, repetido en el cuerpo                                                                                                     |
| `error`      | Nombre corto del código HTTP ("Bad Request", "Conflict")                                                                               |
| `code`       | **Nuevo.** Código del [catálogo](#53-catálogo-de-códigos-de-error). Es lo que el cliente usa para decidir qué hacer                    |
| `message`    | Mensaje para el usuario, en castellano. Cuando el error es de un campo, es el mismo texto que el prototipo muestra debajo del campo    |
| `path`       | Ruta de la petición, con su query string si la tuvo (`/api/employees?page=0`)                                                          |
| `timestamp`  | Momento del error (ISO 8601)                                                                                                           |
| `details`    | Lista `{ field, message }`, una entrada por campo. Aparece en los `400` de validación y en los `409` de unicidad; se omite en el resto |

**El cliente decide por `code`, no por el texto de `message`.** Dos situaciones
que la pantalla resuelve distinto tienen códigos distintos aunque compartan el
código HTTP: `USERNAME_TAKEN` y `EMPLOYEE_ALREADY_HAS_USER` son ambos `409`, pero
uno marca un campo y el otro muestra un aviso en el buscador.

**`details` en los `409`.** En el Sprint 1 cada módulo informaba el campo de un
`409` a su manera (`field` suelto en proveedores, `details` en rubros, fábricas
y encargados). Desde este sprint **todos los `409` de unicidad usan
`details`**, igual que los `400`, así el formulario marca el campo con la misma
lógica en los dos casos. Los `409` que no son de un campo (un rubro con fábricas
activas, una fábrica ya dada de baja) no lo llevan.

**Campos anidados** (Sprint 3). En los cuerpos con objetos y listas, `field` es la
ruta del campo: `material.quantity`, `ownProcesses[0].hourlyRate`,
`itemDiscounts[1].itemId`.

**Lo implementado del Sprint 1** no sigue todavía esta estructura en todos los
módulos: proveedores responde los `400` de forma con `message` como lista y los
`409` con `field` y `value`, sin `code`, `path` ni `timestamp`. El contrato
mantiene la estructura de esta sección (D-41, D-51, D-78); la diferencia es una
deuda de implementación ([§8.4](#84-impacto-sobre-lo-ya-implementado)).

#### Orden de las validaciones (Sprint 5)

En los endpoints nuevos del Sprint 5, si coinciden varios errores responde el primero
de esta lista. Los que tienen un orden propio lo dicen en su sección.

1. Sin sesión o sin permiso → `401` · `403`.
2. Identificador de la ruta inválido → `400 INVALID_PATH_PARAMETER`.
3. **Forma** del cuerpo, sin mirar datos guardados: campos desconocidos, obligatorios,
   tipos, formatos, enumerados, decimales, largos, mínimos fijos y relaciones entre
   campos del propio cuerpo → `400 VALIDATION_ERROR`.
4. El recurso de la ruta no existe → `404`.
5. Un registro que el cuerpo nombra no existe (proveedor, material, empleado, tipo de
   proceso, OT de una entrega) → `404`.
6. El estado no admite la operación → `409`.
7. Las OT de una entrega no son de la misma fábrica → `422`.
8. **Contenido** del cuerpo contra los datos guardados: fechas contra otras fechas,
   cantidades contra otras cantidades, piezas y procesos de la OT, registros dados de
   baja, valor del dólar según la moneda de la cotización, motivo del retraso →
   `400 VALIDATION_ERROR`.
9. Unicidad, o un material cotizado que ya tiene su compra → `409`.
10. Falla de un servicio externo → `502`.

Los pasos 3 y 8 devuelven **todos** los `details` de ese paso juntos. Un pedido
rechazado no guarda nada, salvo el intento de envío fallido de
[`POST …/send-document`](#post-quotationsquotationidsend-document).

**General — `500 Internal Server Error`**

```json
{
	"statusCode": 500,
	"error": "Internal Server Error",
	"code": "INTERNAL_SERVER_ERROR",
	"message": "Ocurrió un error inesperado.",
	"path": "/api/process-types",
	"timestamp": "2026-10-15T13:20:00.000Z"
}
```

El detalle del error va al registro del servidor (RNF13: fecha, hora, usuario y
descripción), nunca al cliente.

### 5.3 Catálogo de códigos de error

**Generales y del Sprint 2**

| Código                      | HTTP | Situación                                                                                                  |
| --------------------------- | :--: | ---------------------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`          | 400  | Datos del cuerpo o de la consulta inválidos. Incluye `details` campo por campo                             |
| `INVALID_PATH_PARAMETER`    | 400  | Identificador de la ruta que no es un entero                                                               |
| `INVALID_CREDENTIALS`       | 401  | Usuario o contraseña incorrectos, o usuario dado de baja. Exclusivo de `POST /auth/login`                  |
| `ACCESS_TOKEN_EXPIRED`      | 401  | El `accessToken` pasó sus 15 minutos y la sesión sigue abierta: hay que renovarlo con `POST /auth/refresh` |
| `SESSION_EXPIRED`           | 401  | La sesión se cerró por 30 minutos de inactividad o por cumplir sus 7 días                                  |
| `UNAUTHENTICATED`           | 401  | Sin token, token desconocido o adulterado, sesión cerrada o revocada, o usuario inactivo                   |
| `FORBIDDEN`                 | 403  | Usuario autenticado sin ninguno de los roles que pide el endpoint                                          |
| `EMPLOYEE_NOT_FOUND`        | 404  | Empleado inexistente                                                                                       |
| `USER_NOT_FOUND`            | 404  | Usuario inexistente                                                                                        |
| `PROCESS_TYPE_NOT_FOUND`    | 404  | Tipo de proceso inexistente, también el que se usa en un ítem de cotización                                |
| `MATERIAL_NOT_FOUND`        | 404  | Material inexistente al usarlo en un ítem de cotización                                                    |
| `PART_NOT_FOUND`            | 404  | Pieza inexistente al usarla (`EXISTING`) en un ítem de cotización                                          |
| `RESOURCE_NOT_FOUND`        | 404  | Ruta inexistente                                                                                           |
| `EMPLOYEE_DNI_TAKEN`        | 409  | DNI ya registrado en otro empleado                                                                         |
| `USERNAME_TAKEN`            | 409  | Nombre de usuario ya registrado, aunque sea de un usuario dado de baja                                     |
| `EMPLOYEE_ALREADY_HAS_USER` | 409  | El empleado ya tiene un usuario                                                                            |
| `PROCESS_TYPE_NAME_TAKEN`   | 409  | Nombre de tipo de proceso ya registrado                                                                    |
| `MATERIAL_ALREADY_EXISTS`   | 409  | Combinación de nombre y calidad ya registrada                                                              |
| `EMPLOYEE_INACTIVE`         | 422  | Alta de usuario para un empleado dado de baja                                                              |
| `USER_BLOCKED`              | 423  | Ingreso bloqueado temporalmente por intentos fallidos; trae `Retry-After`. Exclusivo de `POST /auth/login` |
| `INTERNAL_SERVER_ERROR`     | 500  | Error interno inesperado                                                                                   |
| `EXCHANGE_RATE_UNAVAILABLE` | 502  | El backend no pudo obtener ninguna cotización del dólar                                                    |

**Del Sprint 1** (D-51)

Los errores propios de los endpoints del Sprint 1, que hasta ahora se
distinguían solo por el código HTTP y el texto. Salen de cómo responde hoy el
backend; lo único nuevo es el `code` (y `details` en los `409` de unicidad).

| Código                            | HTTP | Endpoint                                                                                                                                | Situación                                                                                                                                                                              |
| --------------------------------- | :--: | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CATEGORY_NOT_FOUND`              | 404  | `/categories/{id}`, `/categories/{id}/restore`                                                                                          | Rubro inexistente                                                                                                                                                                      |
| `CATEGORY_NAME_TAKEN`             | 409  | `POST /categories`, `PATCH /categories/{id}`                                                                                            | Nombre ya usado por otro rubro activo (o por cualquier otro rubro, al renombrar)                                                                                                       |
| `CATEGORY_INACTIVE`               | 409  | `PATCH /categories/{id}`                                                                                                                | Modificar un rubro dado de baja: hay que restaurarlo antes                                                                                                                             |
| `CATEGORY_HAS_ACTIVE_FACTORIES`   | 409  | `DELETE /categories/{id}`                                                                                                               | Baja de un rubro con fábricas activas. El cuerpo trae `factories` (`id`, `name`)                                                                                                       |
| `FACTORY_NOT_FOUND`               | 404  | `/factories/{id}`, `POST /factories/{factoryId}/managers`                                                                               | Fábrica inexistente                                                                                                                                                                    |
| `FACTORY_CUIT_TAKEN`              | 409  | `POST /factories`, `PATCH /factories/{id}`                                                                                              | CUIT ya registrado en otra fábrica. En el alta, solo si es de una activa (si es de una dada de baja, se la reactiva); al modificar, también si es de una dada de baja (Sprint 3, D-81) |
| `FACTORY_NAME_TAKEN`              | 409  | `POST /factories`, `PATCH /factories/{id}`                                                                                              | Nombre ya registrado en otra fábrica activa                                                                                                                                            |
| `FACTORY_INACTIVE`                | 409  | `PATCH /factories/{id}`, `DELETE /factories/{id}`, `POST /factories/{factoryId}/managers`, `PATCH /factories/{factoryId}/managers/{id}` | La fábrica está dada de baja (modificarla, darla de baja de nuevo o modificar a un encargado, desde el Sprint 3)                                                                       |
| ~~`FACTORY_HAS_ACTIVE_MANAGERS`~~ | 409  | -                                                                                                                                       | **Deja de usarse en el Sprint 3**: la baja de la fábrica da de baja a sus encargados (D-68)                                                                                            |
| `MANAGER_NOT_FOUND`               | 404  | `/factories/{factoryId}/managers/{id}`                                                                                                  | Encargado inexistente en esa fábrica                                                                                                                                                   |
| `MANAGER_MAIL_TAKEN`              | 409  | `POST` y `PATCH` de encargados                                                                                                          | Mail ya usado por otro encargado activo de la misma fábrica                                                                                                                            |
| `MANAGER_INACTIVE`                | 409  | `DELETE /factories/{factoryId}/managers/{id}`                                                                                           | El encargado ya está dado de baja                                                                                                                                                      |
| `SUPPLIER_NOT_FOUND`              | 404  | `/suppliers/{id}`, `POST` y `PATCH` de ítems de cotización                                                                              | Proveedor inexistente o dado de baja; en un ítem, solo el inexistente (el dado de baja es `400` sobre su campo)                                                                        |
| `SUPPLIER_CUIT_TAKEN`             | 409  | `POST /suppliers`, `PATCH /suppliers/{id}`                                                                                              | CUIT ya registrado en otro proveedor activo                                                                                                                                            |
| `SUPPLIER_LEGAL_NAME_TAKEN`       | 409  | `POST /suppliers`, `PATCH /suppliers/{id}`                                                                                              | Razón social ya registrada en otro proveedor activo                                                                                                                                    |

**Del Sprint 3**

| Código                          | HTTP | Endpoint                                                               | Situación                                                                                                                                          |
| ------------------------------- | :--: | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `INVALID_CURRENT_PASSWORD`      | 400  | `POST /auth/change-password`                                           | La contraseña actual es incorrecta. Lleva `details` sobre `currentPassword`                                                                        |
| `PASSWORD_REUSED`               | 400  | `POST /auth/change-password`                                           | La contraseña nueva es igual a la actual. Lleva `details` sobre `newPassword`                                                                      |
| `QUOTATION_REQUEST_NOT_FOUND`   | 404  | `/quotation-requests/{requestId}` y sus subrutas                       | Solicitud inexistente                                                                                                                              |
| `QUOTATION_NOT_FOUND`           | 404  | `/quotations/{quotationId}` y sus subrutas                             | Cotización inexistente (o borrador eliminado)                                                                                                      |
| `QUOTATION_ITEM_NOT_FOUND`      | 404  | `PATCH` y `DELETE /quotations/{quotationId}/items/{itemId}`            | Ítem inexistente o de otra cotización                                                                                                              |
| `FACTORY_CODE_TAKEN`            | 409  | `POST /factories`                                                      | Código ya usado por otra fábrica, aunque esté dada de baja; o, al reactivar una fábrica, un código distinto del suyo. Lleva `details` sobre `code` |
| `FACTORY_HAS_ACTIVE_QUOTATIONS` | 409  | `DELETE /factories/{id}`                                               | Baja de una fábrica con cotizaciones sin estado final (`DRAFT`, `QUOTED`). El cuerpo trae `blockingQuotations` (`id`, `number`) (Sprint 3, D-96)   |
| `QUOTATION_REQUEST_CLOSED`      | 409  | `POST /quotations`, `POST /quotation-requests/{requestId}/documents`   | La solicitud está `CONCLUDED` o `DISMISSED`: no admite cotizaciones ni documentación nueva                                                         |
| `QUOTATION_NOT_DRAFT`           | 409  | `PATCH`, `DELETE` y `POST …/issue` de cotizaciones; ítems; condiciones | La cotización no está en `DRAFT`                                                                                                                   |
| `PART_ALREADY_EXISTS`           | 409  | `POST /quotations/{quotationId}/items`                                 | Ya existe una pieza con ese plano, revisión y variante en la fábrica. Lleva `details`                                                              |
| `PART_DRAWING_EXISTS`           | 409  | `POST /quotations/{quotationId}/items`                                 | `NEW` con un plano que existe en otra revisión: hay que confirmar "revisión nueva". Lleva `details`                                                |
| `REQUESTER_INACTIVE`            | 422  | `POST /quotation-requests`                                             | El encargado cliente o su fábrica están dados de baja                                                                                              |
| `ASSIGNEE_NOT_AVAILABLE`        | 422  | `POST /quotation-requests`                                             | El usuario asignado no es un Encargado de Cotización activo                                                                                        |
| `QUOTATION_WITHOUT_ITEMS`       | 422  | `POST …/issue`, `PUT …/commercial-conditions`                          | La cotización no tiene ítems                                                                                                                       |
| `PAYMENT_TERMS_REQUIRED`        | 422  | `POST …/issue`                                                         | La cotización no tiene condición de pago registrada                                                                                                |
| `ITEM_WITHOUT_COST`             | 422  | `POST` y `PATCH` de ítems                                              | El costo total del ítem da 0,00                                                                                                                    |
| `FILE_NOT_FOUND`                | 404  | `/files/{fileId}` y sus subrutas, `…/documents/{fileId}/confirm`       | Archivo inexistente, de otra solicitud o con la subida sin confirmar                                                                               |
| `PRINTABLE_NOT_AVAILABLE`       | 404  | `GET /files/{fileId}/printable`                                        | El archivo no tiene PDF imprimible                                                                                                                 |
| `FILE_NOT_UPLOADED`             | 409  | `POST …/documents/{fileId}/confirm`                                    | El original todavía no está en S3: la subida no terminó o falló                                                                                    |
| `FILE_BELONGS_TO_OTHER_PART`    | 409  | `POST` y `PATCH` de ítems                                              | Un archivo de `documentIds` ya está asociado a otra pieza. Lleva `details` sobre `documentIds`                                                     |
| `PREVIEW_NOT_READY`             | 409  | `GET /files/{fileId}/preview`                                          | El archivo está en `PROCESSING`                                                                                                                    |
| `PREVIEW_NOT_AVAILABLE`         | 409  | `GET /files/{fileId}/preview`                                          | El archivo está en `NO_PREVIEW`: solo se descarga el original                                                                                      |
| `FILE_SIZE_MISMATCH`            | 422  | `POST …/documents/{fileId}/confirm`                                    | El archivo subido no tiene el tamaño declarado o supera los 50 MB. Se descarta                                                                     |

Los endpoints de piezas (`/factories/{factoryId}/parts…`) responden
`FACTORY_NOT_FOUND` si la fábrica no existe.

**Del Sprint 4**

| Código                              | HTTP | Endpoint                                                                 | Situación                                                                                                                                                      |
| ----------------------------------- | :--: | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WORK_ORDER_NOT_FOUND`              | 404  | `GET /work-orders/{workOrderId}`                                         | Orden de trabajo inexistente                                                                                                                                   |
| `FACTORY_HAS_ACTIVE_WORK_ORDERS`    | 409  | `DELETE /factories/{factoryId}`                                          | Baja de una fábrica con órdenes de trabajo en curso (y sin cotizaciones que lo impidan). El cuerpo trae `blockingWorkOrders` (`id`, `code`) (D-122)            |
| `QUOTATION_REQUEST_NOT_DISMISSABLE` | 409  | `POST /quotation-requests/{requestId}/dismissal`                         | La solicitud tiene cotizaciones `QUOTED` vigentes o adjudicadas. El cuerpo trae `blockingQuotations` (`id`, `code`, `status`, `expiresAt`)                     |
| `QUOTATION_NOT_ISSUED`              | 409  | `POST /quotations/{quotationId}/report`                                  | La cotización está en `DRAFT`: el informe es de una cotización emitida                                                                                         |
| `QUOTATION_NOT_QUOTED`              | 409  | `POST …/purchase-order-documents`, `POST …/purchase-order`               | La cotización no está en `QUOTED`: no admite orden de compra (también si ya se adjudicó)                                                                       |
| `QUOTATION_EXPIRED`                 | 409  | `POST …/purchase-order-documents`, `POST …/purchase-order`               | La cotización está en `QUOTED` pero su `expiresAt` ya pasó: no se adjudica aunque el control diario todavía no la haya marcado                                 |
| `ASSEMBLY_WITHOUT_COMPONENTS`       | 422  | `POST` y `PATCH` de ítems                                                | Un conjunto o una reparación, de primer nivel o componente, sin componentes                                                                                    |
| `REPORT_GENERATION_FAILED` | 502 | `POST …/report`, `POST …/send-document`, `POST …/route-sheet/document` | El servicio de PDF no pudo generar el documento. Nada cambia; se puede reintentar |

**Cambian de alcance en el Sprint 4:** `QUOTATION_REQUEST_CLOSED` (también en
`POST …/dismissal`, sobre una solicitud ya concretada o desestimada);
`QUOTATION_NOT_FOUND` (también en las rutas de informe y de orden de compra);
`FILE_NOT_FOUND`, `FILE_NOT_UPLOADED` y `FILE_SIZE_MISMATCH` (también en
`…/purchase-order-documents/{fileId}/confirm`); `FILE_NOT_FOUND` (también para el
`JT` con un archivo que no es de una orden de trabajo); `ITEM_WITHOUT_COST`
(también en cada componente); `PART_ALREADY_EXISTS` y `PART_DRAWING_EXISTS`
(también en la pieza de un componente, con la ruta del componente en `details`).

**Del Sprint 5**

| Código | HTTP | Endpoint | Situación |
| ------ | :--: | -------- | --------- |
| `EMPLOYEE_ALREADY_INACTIVE` | 409 | `PATCH` y `DELETE /employees/{employeeId}` | El empleado ya está eliminado |
| `CANNOT_DELETE_SELF` | 409 | `DELETE /employees/{employeeId}` | Es el empleado del usuario de la sesión |
| `LAST_ACTIVE_ADMIN` | 409 | `DELETE /employees/{employeeId}` | Su usuario es el único `AS` activo |
| `SEND_CHANNEL_UNAVAILABLE` | 422 | `POST /quotations/{quotationId}/send-document` | El canal elegido no está configurado |
| `RECIPIENT_NOT_AVAILABLE` | 422 | `POST /quotations/{quotationId}/send-document` | El encargado no tiene un correo o un teléfono válido |
| `DOCUMENT_SEND_FAILED` | 502 | `POST /quotations/{quotationId}/send-document` | El servicio de correo o de WhatsApp falló. El cuerpo trae `documentSend`, el intento registrado |
| `WORK_ORDER_INVALID_STATUS` | 409 | Escrituras y `GET …/completion` de `/work-orders/{workOrderId}`, `POST /deliveries` | El estado de la OT no admite la operación. El cuerpo trae `currentStatus` |
| `MATERIAL_ALREADY_PURCHASED` | 409 | `POST …/material-purchases` | El material cotizado de esa pieza ya tiene su compra |
| `MATERIAL_PURCHASE_NOT_FOUND` | 404 | `PATCH …/material-purchases/{purchaseId}` | Compra inexistente o de otra OT |
| `ROUTE_SHEET_NOT_AVAILABLE` | 409 | `GET …/route-sheet`, `POST …/route-sheet/document` | La OT todavía no tiene hoja de ruta, o está cancelada |
| `DELIVERY_NOTE_NUMBER_TAKEN` | 409 | `POST /deliveries` | El número de remito ya está registrado. Lleva `details` |
| `DELIVERY_FACTORY_MISMATCH` | 422 | `POST /deliveries` | Las OT no son todas de la misma fábrica |

**Cambian de alcance en el Sprint 5:** `WORK_ORDER_NOT_FOUND` (todas las subrutas de
`/work-orders/{workOrderId}` y `POST /deliveries`); `EMPLOYEE_NOT_FOUND` y
`PROCESS_TYPE_NOT_FOUND` (también en la hoja de ruta y la finalización);
`SUPPLIER_NOT_FOUND` y `MATERIAL_NOT_FOUND` (también en las compras; solo si no
existen: dados de baja, `400` sobre su campo); `EMPLOYEE_DNI_TAKEN` (también al
modificar); `QUOTATION_NOT_FOUND`, `QUOTATION_NOT_QUOTED` y `QUOTATION_EXPIRED`
(también en `…/send-document`); `REPORT_GENERATION_FAILED` (también en el envío del
informe y en el PDF de la hoja de ruta).

---

## 6. Códigos HTTP

| Código | Nombre                  | Uso                                                                   |
| ------ | ----------------------- | --------------------------------------------------------------------- |
| `200`  | `OK`                    | Solicitud procesada                                                   |
| `201`  | `Created`               | Recurso creado                                                        |
| `204`  | `No Content`            | Operación sin cuerpo de respuesta                                     |
| `400`  | `Bad Request`           | Datos o parámetros inválidos                                          |
| `401`  | `Unauthorized`          | Sin sesión válida o credenciales incorrectas                          |
| `403`  | `Forbidden`             | Sesión válida sin el rol requerido                                    |
| `404`  | `Not Found`             | Recurso inexistente                                                   |
| `409`  | `Conflict`              | Unicidad, o una operación que el estado del registro no admite (D-70) |
| `422`  | `Unprocessable Content` | Datos válidos que una regla de negocio no admite                      |
| `423`  | `Locked`                | Ingreso bloqueado temporalmente                                       |
| `500`  | `Internal Server Error` | Error interno inesperado                                              |
| `502`  | `Bad Gateway`           | Un servicio externo del que depende la operación no respondió         |

Los sprints 3, 4 y 5 no incorporan códigos HTTP. `422`, `423` y `502` se
incorporaron en el Sprint 2. En el Sprint 4, `502` se usa también cuando falla el
servicio de PDF del informe (`REPORT_GENERATION_FAILED`), y en el Sprint 5, cuando
falla el envío por correo o WhatsApp (`DOCUMENT_SEND_FAILED`).

`409` y `422` tampoco: `409` dice que el registro está en un estado que no admite
la operación (una cotización ya emitida, una solicitud cerrada); `422`, que falta
algo para hacerla (ítems, condición de pago) o que un dato elegido ya no está
disponible (D-70).

`400` y `422` no son intercambiables: `400` señala datos a corregir en el
formulario; `422` dice que los datos están bien pero la operación no procede, y
se informa como aviso.

`423` se usa solo para el bloqueo del ingreso: el usuario existe y la petición
está bien formada, pero el ingreso está frenado por un tiempo. El encabezado
`Retry-After` dice cuántos segundos faltan.

`502` separa una falla ajena (la fuente de la cotización del dólar, el servicio
de PDF, el correo o WhatsApp) de un error propio (`500`): para el cliente es "seguí sin ese dato" o
"reintentá", no "algo se rompió".

---

## 7. Cambios respecto del Sprint 4

**Ningún cambio rompe a un cliente del Sprint 4.** El Sprint 5 agrega endpoints,
campos, parámetros, valores y roles. Ningún cuerpo de petición deja de ser válido y
ningún campo cambia de nombre. Un campo cambia de forma, `costDeviation`, pero hasta
ahora era siempre `null`.

### 7.1 Endpoints incorporados

| Endpoint | CU | Motivo |
| -------- | -- | ------ |
| `GET /employees/names` | 30 | Responsables para la finalización, sin datos personales |
| `PATCH /employees/{employeeId}` | 46 | Modificar un empleado |
| `DELETE /employees/{employeeId}` | 48 | Dar de baja a un empleado y a su usuario |
| `GET /process-types/names` | 28, 30 | Tipos de proceso para el taller, sin precios |
| `GET /quotations/{quotationId}/send-document/options` | 21 | Canales, destinatario y textos propuestos |
| `POST /quotations/{quotationId}/send-document` | 21 | Enviar el informe por correo o WhatsApp |
| `GET /work-orders/{workOrderId}/material-purchases` | 25, 26 | Materiales cotizados y compras |
| `POST /work-orders/{workOrderId}/material-purchases` | 25 | Registrar una compra cotizada o adicional |
| `PATCH /work-orders/{workOrderId}/material-purchases/{purchaseId}` | 25 | Corregir una compra |
| `POST /work-orders/{workOrderId}/material-reception` | 26 | Registrar la recepción del material |
| `POST /work-orders/{workOrderId}/construction` | 27 | Iniciar la construcción y generar la hoja de ruta |
| `GET /work-orders/{workOrderId}/route-sheet` | 27, 28, 30, 16 | Hoja de ruta: vista previa, vigente o completada |
| `PUT /work-orders/{workOrderId}/route-sheet` | 28 | Modificar la hoja de ruta |
| `POST /work-orders/{workOrderId}/route-sheet/document` | 27, 30 | PDF de la hoja de ruta |
| `GET /work-orders/{workOrderId}/completion` | 30 | Datos para registrar la finalización y avance guardado |
| `PUT /work-orders/{workOrderId}/completion/draft` | 30 | Guardar el avance |
| `POST /work-orders/{workOrderId}/completion` | 30 | Finalizar el trabajo y calcular los desvíos |
| `POST /deliveries` | 31 | Registrar un remito con una o más OT |

### 7.2 Endpoints de sprints anteriores que cambian

| Endpoint | Antes (Sprint 4) | Desde el Sprint 5 | ¿Rompe? | Decisión |
| -------- | ---------------- | ----------------- | :-----: | -------- |
| `GET /work-orders` | Sin entregas; filtros `status`, `delayed`, `search` y `order` | Suma el filtro `factoryId`; cada elemento suma `finishedAt`, `deliveredQuantity` y `pendingDeliveryQuantity`; `delayDays` se congela al finalizar | No (suma) | D-144, D-146 |
| `GET /work-orders/{workOrderId}` | Solo el plan cotizado | Además de lo del listado, suma `materialReception`, `routeSheet`, `deviations`, `deliveries` y `events`; lo económico de los desvíos, solo para el `ERP` | No (suma) | D-136, D-138 |
| `GET /quotations/{quotationId}` | Sin envíos | Suma `documentSends`, que viene en todo lugar donde se devuelve el recurso cotización | No (suma) | D-130, D-131 |
| `GET /factories/{factoryId}/parts/history` | `costDeviation` siempre `null`; hoja de ruta "a futuro" | `costDeviation` es un objeto si el trabajo finalizó; con `workOrderId`, el `EC` abre la hoja de ruta | No (era `null`) | D-139, D-143 |
| `GET /employees/{employeeId}` | Sin datos de la baja | Suma `deactivation` y `openAssignedRequests` | No (suma) | D-147 |
| `GET /suppliers`, `POST /suppliers` | `AT` o `EC` | También `JT` | No (suma) | D-137 |
| `GET /materials`, `GET /materials/names`, `POST /materials` | `AT` o `EC` | También `JT` | No (suma) | D-137 |
| `GET /exchange-rate` | `AT` o `EC` | También `JT` | No (suma) | D-137 |

Son **11 endpoints**. Cambian además, sin cambiar de forma: los usuarios, que ahora
pueden pasar a `INACTIVE` por la baja de su empleado (con sus sesiones cerradas), y
las órdenes de trabajo, que ahora avanzan por sus estados.

### 7.3 Enumerados incorporados

| Enumerado | Motivo |
| --------- | ------ |
| `PurchaseUnit` | Unidad en la que se compra un material |
| `PurchaseKind` | Compra cotizada o adicional |
| `RouteSheetStatus` | Vista previa, vigente o completada |
| `RouteProcessOrigin` | Cotizado, agregado o no planificado |
| `WorkOrderEventType` | Tipo de cada elemento de `events` |
| `SendChannel` | Correo o WhatsApp |
| `SendResult` | Resultado de un envío |
| `RecipientProblem` | Por qué no se le puede enviar al encargado |

Ningún enumerado anterior suma valores.

### 7.4 Códigos de error y códigos HTTP

**Códigos de error incorporados:** los doce de "Del Sprint 5" en
[§5.3](#53-catálogo-de-códigos-de-error). **Cambian de alcance:** los que lista esa
sección.

**Códigos HTTP:** no se incorporan. `502` suma las fallas del correo y de WhatsApp.

### 7.5 Convenciones incorporadas

- **[Orden de las validaciones](#orden-de-las-validaciones-sprint-5)** único para los
  endpoints nuevos, que separa la forma del cuerpo de su contenido.
- **Un código para "el estado no lo admite"** en las órdenes de trabajo
  (`WORK_ORDER_INVALID_STATUS`), con `currentStatus` en el cuerpo.
- **Historial de modificaciones** (`events`), aparte del historial de estados.
- **Proyección por rol dentro de un mismo objeto:** en `deviations` y en `events`, lo
  que un rol no puede ver no viaja.
- **Horas del día:** texto `HH:mm`, en hora de Córdoba.

### Historial: cambios del Sprint 4 respecto del Sprint 3

Lo que sigue es la sección 7 del contrato del Sprint 4, sin cambios.

**Ningún cambio rompe a un cliente del Sprint 3.** El Sprint 4 agrega
endpoints, campos, parámetros, valores de enumerados y efectos; los cuerpos y las
respuestas exitosas del Sprint 3 siguen valiendo, con dos matices que el cliente
tiene que tener en cuenta: el orden del listado de solicitudes (ahora por fecha) y
`dismissal`, que cambia de forma pero era siempre `null`.

#### 7.1 Endpoints incorporados en el Sprint 4

| Endpoint                                                                                                        | CU     | Motivo                                                          |
| --------------------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------- |
| `POST /quotation-requests/{requestId}/dismissal`                                                                | 62     | Desestimar una solicitud con su motivo                          |
| `GET /factories/{factoryId}/parts/history`                                                                      | 16, 17 | Historial de cotizaciones de un plano y elección de la base     |
| `POST /quotations/{quotationId}/report`                                                                         | 20     | Informe de la cotización en PDF, por URL firmada                |
| `POST /quotations/{quotationId}/purchase-order-documents` y `…/{fileId}/confirm`                                | 23     | Subida del documento de la orden de compra                      |
| `POST /quotations/{quotationId}/purchase-order`                                                                 | 23     | Adjudicación total o parcial con creación de las OT             |
| `GET /work-orders`, `GET /work-orders/{workOrderId}`                                                            | 19, 29 | Consulta de órdenes de trabajo, indicadores y demoras           |

Además, dos **procesos programados** sin endpoint: el vencimiento de ofertas
(CU-22) y la marca de trabajos demorados (CU-29)
([Procesos programados](#procesos-programados)).

#### 7.2 Endpoints de sprints anteriores que cambian en el Sprint 4

| Endpoint                                            | Antes (Sprint 3)                                          | Desde el Sprint 4                                                                                                                            |  ¿Rompe?  | Decisión     |
| --------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | :-------: | ------------ |
| `GET /quotation-requests`                           | Solo `search`; orden por número                           | Suma `assigneeId`; cada elemento suma `expiredOffersWarning`; orden por fecha de solicitud y número                                          | No (suma) | D-99, D-100  |
| `GET /quotation-requests/{requestId}`               | `dismissal` siempre `null` (`date`, `reason`, `by`)       | `dismissal` con `at`, `reason` y `by`; suma `history` y `expiredOffersWarning`                                                              | No        | D-101, D-103, D-127 |
| `POST /quotation-requests`                          | -                                                         | La respuesta suma `history` y `expiredOffersWarning`                                                                                         | No (suma) | D-101        |
| `GET /quotations/{quotationId}`                     | Sin historial ni adjudicación                             | Suma `history` y `purchaseOrder`; cada ítem suma `components`, `awarded`, `agreedUnitPrice`, `agreedTotalPrice` y `workOrder`; `costs` suma `ownCost` y `componentsCost`; `material` y los proveedores suman `active` | No (suma) | D-101, D-105, D-106, D-111 |
| `POST /quotations/{quotationId}/items`              | Solo `SINGLE_PART`; `material` obligatorio                | `ASSEMBLY` y `REPAIR` con `components` recursivos; `material` opcional en conjuntos y reparaciones                                          | No (suma) | D-106        |
| `PATCH /quotations/{quotationId}/items/{itemId}`    | Sin componentes                                           | Suma `components` (lista completa; cada componente con `id` se modifica como el ítem: lo que no llega no cambia); `material: null` en un conjunto o una reparación | No (suma) | D-107, D-124 |
| `DELETE /quotations/{quotationId}/items/{itemId}`   | Elimina el ítem                                           | Elimina también sus componentes y las piezas que solo existían por ellos                                                                     | No        | D-106        |
| `DELETE /factories/{factoryId}`                     | Bloqueada solo por cotizaciones sin estado final          | También por órdenes de trabajo en curso                                                                                                      | No        | D-122        |
| `DELETE /quotations/{quotationId}`                  | La solicitud vuelve a `PENDING` o sigue `IN_QUOTATION`    | También puede pasar a `CONCLUDED` si lo que queda está en estados finales con alguna adjudicada                                              | No        | T5           |
| `GET /files/{fileId}` y sus subrutas                | `ERP` o `EC`                                              | También `JT`, para los archivos de una orden de trabajo y de sus componentes                                                                 | No (suma) | D-110, D-123 |
| `QuotationStatus`, `QuotationRequestStatus`         | Solo se llegaba a `DRAFT`, `QUOTED`, `PENDING` e `IN_QUOTATION` | Se llega a `EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED`, `CONCLUDED` y `DISMISSED`                                                       | No        | -            |

Ningún cuerpo de petición del Sprint 3 deja de ser válido.

#### 7.3 Enumerados incorporados en el Sprint 4

| Enumerado           | Motivo                                                                   |
| ------------------- | ------------------------------------------------------------------------ |
| `WorkOrderStatus`   | Estado de la orden de trabajo (RN37)                                     |
| `PurchaseOrderType` | Orden de compra formal o informal (RN33)                                 |
| `ReportComponents`  | Detalle de los componentes en el informe (RN30)                          |
| `ReportDiscounts`   | Detalle de los descuentos en el informe (RN30)                           |
| `HistoryActor`      | Quién produjo un cambio de estado: un usuario o el sistema (RN49)        |

Enumerados que **suman valores**: `DocumentType` (`PURCHASE_ORDER` y `QUOTE_DOCUMENT`) y
`FileCategory` (`OTHER`). `ItemType` acepta los tres valores.

#### 7.4 Códigos de error y códigos HTTP en el Sprint 4

**Códigos de error incorporados:** los ocho de "Del Sprint 4" en
[§5.3](#53-catálogo-de-códigos-de-error). **Cambian de alcance:** los que lista
esa sección.

**Códigos HTTP:** no se incorporan. `502` suma la falla del servicio de PDF.

#### 7.5 Convenciones incorporadas en el Sprint 4

- **Historial de estados** en el detalle de la solicitud, la cotización y la orden
  de trabajo, con el sistema como posible responsable
  ([Historial de estados](#historial-de-estados)).
- **Procesos programados** diarios, idempotentes y con recuperación de días
  omitidos ([Procesos programados](#procesos-programados)).
- **Estructuras recursivas:** los componentes de un conjunto se envían y se
  devuelven como un árbol dentro del ítem, y `details` usa la ruta completa
  (`components[1].components[0].material.unitPrice`).
- **Proyección sin importes** en las órdenes de trabajo, para todos los roles.
- **Colección paginada con indicadores:** `GET /work-orders` suma `summary`.
- **"Vencida por fecha":** una cotización `QUOTED` con `expiresAt` pasado se trata
  como vencida aunque el control diario todavía no la haya marcado.

### Historial: cambios del Sprint 3 respecto del Sprint 2

Lo que sigue es la sección 7 del contrato del Sprint 3, sin cambios.

**Un cambio rompe a un cliente del Sprint 2: `POST /factories` exige `code`.**
El resto agrega endpoints, campos opcionales, parámetros o cambia efectos sin
cambiar la forma de los cuerpos.

#### 7.1 Endpoints incorporados en el Sprint 3

| Endpoint                                                                                  | CU       | Motivo                                                        |
| ----------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------- |
| `POST /auth/change-password`                                                              | 54       | Cambio de contraseña propia                                   |
| `GET /factories/{factoryId}/parts`, `GET /factories/{factoryId}/parts/without-drawing`    | 14.1     | Identificación de la pieza del ítem                           |
| `POST /quotation-requests`                                                                | 13       | Alta de solicitud; la documentación se sube después           |
| `GET /quotation-requests`, `GET /quotation-requests/{requestId}`                          | 13, 14   | Listado y detalle de solicitudes                              |
| `POST /quotation-requests/{requestId}/documents` y `…/{fileId}/confirm`                   | 13       | Subida directa a S3, asociada a la solicitud                  |
| `GET /files/{fileId}`, `…/preview`, `…/printable`, `…/download`                           | 13, 14.1 | Miniatura, "Ver en grande", "Imprimir" y "Descargar original" |
| `GET /quotation-assignees`                                                                | 13       | Nombres de los EC activos para asignar                        |
| `POST /quotations`, `PATCH /quotations/{quotationId}`, `DELETE /quotations/{quotationId}` | 14       | Crear, modificar y eliminar el borrador                       |
| `POST /quotations/{quotationId}/issue`                                                    | 14       | Emitir                                                        |
| `GET /quotations`, `GET /quotations/{quotationId}`                                        | 14, 15   | Consulta con filtros y detalle                                |
| `GET /quotation-responsibles`                                                             | 15       | Nombres para el filtro "Responsable"                          |
| `POST`, `PATCH`, `DELETE /quotations/{quotationId}/items…`                                | 14.1     | Ítems de la cotización                                        |
| `PUT /quotations/{quotationId}/commercial-conditions`                                     | 14.3     | Condiciones comerciales                                       |

Además, este contrato **describe por primera vez los endpoints del Sprint 1**
(proveedores, rubros, fábricas, encargados y `GET /health/db`), que hasta el
Sprint 2 solo figuraban en el OpenAPI (D-54).

#### 7.2 Endpoints de sprints anteriores que cambian en el Sprint 3

| Endpoint                                  | Antes                                                            | Desde el Sprint 3                                                                                                                                                                          |  ¿Rompe?  | Decisión   |
| ----------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :-------: | ---------- | ---- |
| `POST /factories`                         | Sin `code` ni `paymentTerms`                                     | `code` **obligatorio**; `paymentTerms` y `cuit` opcionales                                                                                                                                 |  **Sí**   | D-68       |
| `PATCH /factories/{factoryId}`            | CUIT inmutable (`400`)                                           | CUIT modificable; `paymentTerms`; `code` inmutable; `409 FACTORY_INACTIVE` si está de baja                                                                                                 |    No     | D-68       |
| `GET /factories`, `GET /factories/{id}`   | Solo `ERP`; sin filtros documentados                             | También `EC`; `search`, `categoryId`, `includeInactive`; campos `code`, `paymentTerms`, `active` y `activeManagerCount`; el detalle devuelve las dadas de baja                             | No (suma) | D-67, D-68 |
| `PATCH /factories/{factoryId}/deactivate` | Rechazada con encargados activos (`FACTORY_HAS_ACTIVE_MANAGERS`) | **Deja de existir**: es `DELETE /factories/{factoryId}`, que da de baja a sus encargados en la misma operación, acepta un `reason` opcional y se rechaza con cotizaciones sin estado final |  **Sí**   | D-69       |
| `POST /factories`                         | Un CUIT repetido es siempre `409`                                | Con el CUIT de una fábrica dada de baja la reactiva (`200`) y reactiva a los encargados que se dieron de baja con ella                                                                     | No (suma) | D-96       |
| `GET /managers`                           | Solo `ERP`; sin filtros documentados                             | También `EC`; `search`, `factoryId`, `includeInactive`; resumen `factory` en cada elemento                                                                                                 | No (suma) | D-67, D-68 | D-96 |
| Unicidad del CUIT de fábrica              | Entre las activas                                                | Entre todas, incluidas las dadas de baja                                                                                                                                                   |    No     | D-81       |
| `GET /materials`                          | `name` y `quality`                                               | Suma `search` (nombre y calidad juntos)                                                                                                                                                    | No (suma) | D-76       |
| Sesiones                                  | Motivos de cierre `MANUAL`, `INACTIVITY`, `EXPIRED`, `REVOKED`   | Suma `PASSWORD_CHANGED`                                                                                                                                                                    |    No     | D-55       |

Ningún cuerpo ni respuesta exitosa del Sprint 2 cambia.

#### 7.3 Enumerados incorporados en el Sprint 3

| Enumerado                | Motivo                                                                      |
| ------------------------ | --------------------------------------------------------------------------- |
| `SupplierType`           | Ya existía en el Sprint 1; se documenta y se usa en los selectores del ítem |
| `QuotationRequestStatus` | Estado de la solicitud (RN45)                                               |
| `QuotationStatus`        | Estado de la cotización (RN31)                                              |
| `Currency`               | Moneda de la cotización (RN28)                                              |
| `ItemType`               | Tipo de ítem (RN10)                                                         |
| `DocumentType`           | Grupo de un archivo de la solicitud                                         |
| `MeasureUnit`            | Unidad del material (RN14)                                                  |
| `FileCategory`           | Clase de vista previa de un archivo                                         |
| `PreviewStatus`          | Estado de la vista previa                                                   |
| `PreviewFormat`          | Formato de la vista web                                                     |
| `PartMode`               | Cómo se identifica la pieza de un ítem nuevo                                |

#### 7.4 Códigos de error y códigos HTTP en el Sprint 3

**Códigos de error incorporados:** los veintitrés de "Del Sprint 3" en
[§5.3](#53-catálogo-de-códigos-de-error). **Deja de usarse:**
`FACTORY_HAS_ACTIVE_MANAGERS`. **Cambian de alcance:** `FACTORY_CUIT_TAKEN`
(compara con todas las fábricas al modificar, y con las activas al registrar) y
`FACTORY_INACTIVE` (también en la modificación de la fábrica y de sus encargados).

**Códigos HTTP:** no se incorporan. `409` se usa también para las operaciones que
el estado del registro no admite (D-70).

#### 7.5 Convenciones incorporadas en el Sprint 3

- **Archivos por URL firmada de S3:** se suben y se bajan directo de S3; la API
  nunca recibe ni devuelve el contenido de un archivo.
- **Procesamiento en segundo plano:** estados `PROCESSING`, `READY` y
  `NO_PREVIEW`, que el cliente consulta periódicamente.
- **Fechas sin hora** (`AAAA-MM-DD`) para las fechas de calendario.
- **Campos según el rol:** el detalle de una cotización omite el desglose de
  costos para el `ERP`.
- **Estado frente a regla:** `409` cuando el estado no admite la operación
  (`QUOTATION_NOT_DRAFT`, `QUOTATION_REQUEST_CLOSED`); `422` cuando falta algo
  para hacerla (`QUOTATION_WITHOUT_ITEMS`, `PAYMENT_TERMS_REQUIRED`,
  `ITEM_WITHOUT_COST`).
- **`details` con rutas** para los campos anidados: `material.quantity`,
  `ownProcesses[0].hourlyRate`.
- **Las escrituras sobre partes de una cotización** (ítems y condiciones)
  devuelven la cotización completa.

### Historial: cambios del Sprint 2 respecto del Sprint 1

Lo que sigue es la sección 7 del contrato del Sprint 2, sin cambios.

El Sprint 1 está cerrado: sus cuerpos y respuestas exitosas no cambian. Esta
sección resume lo que el Sprint 2 le cambia. `docs/openapi/` describe el Sprint 1
tal como está implementado, con estos cambios ya aplicados.

**Un cambio rompe a un cliente del Sprint 1: todos los endpoints exigen sesión.**
El resto suma campos a la respuesta de error o endpoints nuevos.

#### 7.1 Endpoints incorporados en el Sprint 2

| Endpoint                                                   | CU     | Motivo                                                     |
| ---------------------------------------------------------- | ------ | ---------------------------------------------------------- |
| `POST /auth/login`                                         | 53     | Ingreso con usuario y contraseña                           |
| `POST /auth/refresh`                                       | 53     | Renovar el `accessToken` y recuperar la sesión al recargar |
| `POST /auth/logout`                                        | 52     | Cierre de sesión en el servidor                            |
| `POST /employees`                                          | 45     | Alta de empleado, también desde el alta de usuario         |
| `GET /employees`, `GET /employees/{employeeId}`            | 47     | Listado, detalle y buscador de empleados                   |
| `POST /users`                                              | 05     | Alta de usuario con roles                                  |
| `GET /users`, `GET /users/{userId}`                        | 07     | Listado y detalle de usuarios                              |
| `POST /process-types`                                      | 09     | Alta de tipo de proceso                                    |
| `GET /process-types`, `GET /process-types/{processTypeId}` | 11     | Listado y detalle                                          |
| `PATCH /process-types/{processTypeId}`                     | 10     | Modificación con historial                                 |
| `GET /process-types/{processTypeId}/history`               | 10, 11 | Tabla "Historial de precios"                               |
| `GET /exchange-rate`                                       | 09, 10 | Tipo de cambio precargado en el formulario                 |
| `POST /materials`                                          | 37     | Alta de material                                           |
| `GET /materials`                                           | 39     | Listado con filtro por material y búsqueda por calidad     |
| `GET /materials/names`                                     | 37, 39 | Filtro "Todos los materiales" y combo del alta             |

#### 7.2 Endpoints del Sprint 1 que cambian

| Endpoints                                                                                                        | Antes                                            | Desde el Sprint 2                                    |      ¿Rompe?       | Decisión |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------- | :----------------: | -------- |
| `/suppliers`, `/suppliers/{id}`                                                                                  | Público                                          | Sesión y rol `AT` o `EC`                             |       **Sí**       | D-40     |
| `/categories`, `/categories/{id}`, `/categories/{id}/restore`                                                    | Público                                          | Sesión y rol `ERP`                                   |       **Sí**       | D-40     |
| `/factories`, `/factories/{id}`, `/factories/{id}/deactivate` (hoy `DELETE /factories/{id}`)                     | Público                                          | Sesión y rol `ERP`                                   |       **Sí**       | D-40     |
| `/managers`, `/factories/{factoryId}/managers`, `/factories/{factoryId}/managers/{id}` (la baja es hoy `DELETE`) | Público                                          | Sesión y rol `ERP`                                   |       **Sí**       | D-40     |
| Todas las respuestas de error                                                                                    | Sin `code`; el campo de un `409` según el módulo | Con `code`; los `409` informan el campo en `details` | No (suma un campo) | D-41     |

Ningún cuerpo ni respuesta exitosa del Sprint 1 cambia. Lo que cambia es que sin
`Authorization` responden `401` y, con un rol que no corresponde, `403`.

#### 7.3 Enumerados incorporados en el Sprint 2

| Enumerado          | Motivo                                                 |
| ------------------ | ------------------------------------------------------ |
| `Role`             | Roles de los usuarios (RN44)                           |
| `EmployeePosition` | Puesto del empleado, un desplegable fijo del prototipo |
| `UserStatus`       | Estado del usuario: activo, bloqueado o inactivo       |

#### 7.4 Códigos de error y códigos HTTP del Sprint 2

**Códigos de error:** el campo `code` es nuevo, así que todo el catálogo de
[§5.3](#53-catálogo-de-códigos-de-error) se incorpora con este sprint, incluidos
los códigos de los errores propios del Sprint 1 (D-51).

**Códigos HTTP incorporados:** `422 Unprocessable Content`, `423 Locked` y
`502 Bad Gateway`.

#### 7.5 Convenciones incorporadas en el Sprint 2

- **Autenticación** con `accessToken` Bearer de 15 minutos, refresh token de 7
  días en cookie `HttpOnly` y sesión verificada en el servidor en cada petición.
- **Roles alternativos:** "`AT` o `EC`" en un endpoint.
- **Registros inactivos visibles:** empleados y usuarios dados de baja se
  consultan (`includeInactive`), a diferencia de los proveedores del Sprint 1.
- **Colecciones no paginadas** para listas cortas (`{ items }`).
- **Montos** como números con dos decimales.
- **Comparación de textos** sin mayúsculas, acentos ni espacios repetidos.
- **`code`** en todas las respuestas de error y **`details`** en todos los `409`
  de unicidad.

---

## 8. Observaciones

Decisiones de diseño de este contrato y puntos que quedan abiertos.

### 8.1 Decisiones tomadas

D-01 a D-53 son del Sprint 2, D-54 a D-97 del Sprint 3, D-98 a D-129 del Sprint 4 y
D-130 en adelante del Sprint 5; se conservan tal cual. Cuando una decisión reemplaza a una anterior, lo dice.

| ID   | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Fundamento                                                                                                                                                                                                                                                                                                                         |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-01 | El alcance son las once historias del sprint "DTC Sprint 2" de Jira: CU-53, 52, 45, 47, 05, 07, 09, 10, 11, 37 y 39                                                                                                                                                                                                                                                                                                                                                                                                                                      | Jira al 15/10/2026. El Sprint 1 está cerrado                                                                                                                                                                                                                                                                                       |
| D-02 | La solicitud de cotización (CU-13, DTC-2) no entra en este contrato aunque el prototipo la tenga completa y su `CONTEXTO.md` la ubique en el Sprint 2                                                                                                                                                                                                                                                                                                                                                                                                    | No figura en el sprint de Jira. Confirmado por el equipo el 15/10/2026                                                                                                                                                                                                                                                             |
| D-03 | Se mantienen las convenciones ya implementadas en el Sprint 1: recurso sin sobre, listas `{ items, total, page, limit }`, límite máximo de `100`, cuerpo de error con `statusCode`, `error`, `message`, `path`, `timestamp` y `details`, nombres de campos en inglés y fechas en UTC                                                                                                                                                                                                                                                                     | El backend, los tests de contrato (`test/shared/contract/envelopes.ts`) y el frontend (`shared/api/pagination.ts`) ya las usan. Cambiarlas obligaría a tocar todo el Sprint 1                                                                                                                                                      |
| D-04 | La sesión vive en el servidor y cada petición la verifica, además de validar el `accessToken`                                                                                                                                                                                                                                                                                                                                                                                                                                                            | CU-52 pide que cerrar sesión la invalide en el servidor ("borrar el token sólo en el navegador no alcanza") y que un token reutilizado se rechace. Con un `accessToken` de 15 minutos y sin esa verificación, un token seguiría sirviendo hasta 15 minutos después del cierre. CU-53 guarda inicio, última actividad, fin y motivo |
| D-05 | Hay tres `401` de sesión: `ACCESS_TOKEN_EXPIRED` (renovar y seguir), `SESSION_EXPIRED` (volver a ingresar, con mensaje) y `UNAUTHENTICATED` (volver a ingresar, sin mensaje)                                                                                                                                                                                                                                                                                                                                                                             | El cliente reacciona distinto a cada uno. El prototipo muestra "Tu sesión expiró por inactividad" solo cuando la sesión venció                                                                                                                                                                                                     |
| D-06 | Al quinto fallo consecutivo el ingreso queda **bloqueado temporalmente** y responde `423 USER_BLOCKED` con `Retry-After`, también con la contraseña correcta. Cuentan también los usuarios inexistentes o dados de baja. Detalle en D-53                                                                                                                                                                                                                                                                                                                 | RNF08, CU-53 escenario 3. Reemplaza el bloqueo permanente original; el bloqueo temporal y progresivo se decidió el 02/11/2026                                                                                                                                                                                                      |
| D-07 | Un usuario dado de baja que intenta ingresar recibe el mismo `401 INVALID_CREDENTIALS` que una contraseña incorrecta                                                                                                                                                                                                                                                                                                                                                                                                                                     | CU-53, escenario 4                                                                                                                                                                                                                                                                                                                 |
| D-08 | Usuario o contraseña vacíos responden `400` y no cuentan como intento                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | CU-53, escenario 9, y el prototipo                                                                                                                                                                                                                                                                                                 |
| D-09 | `POST /auth/logout` identifica la sesión por la cookie (o por el `accessToken`) y responde siempre `204`, también si la sesión ya había expirado                                                                                                                                                                                                                                                                                                                                                                                                         | CU-52, escenario 5: "sin mostrar ningún error". Con la cookie se puede cerrar sesión aunque el `accessToken` esté vencido                                                                                                                                                                                                          |
| D-10 | `POST /auth/refresh` devuelve lo mismo que el login, incluido `user` con sus datos vigentes                                                                                                                                                                                                                                                                                                                                                                                                                                                              | El prototipo conserva la sesión al recargar. Como el `accessToken` vive en memoria, al recargar el cliente llama a refresh y con esa única respuesta sabe quién es el usuario y qué roles tiene. Por eso no hace falta un `GET /auth/me`                                                                                           |
| D-11 | `Role` es un enumerado cerrado de seis códigos: `JT`, `ERP`, `EC`, `ER`, `AT` y `AS`                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | RN44 y el prototipo. Son los códigos que ya usan el prototipo y `frontend/src/domain/roles.ts`. El rol `A` ("Administrativo") de ese archivo no existe en el prototipo ni en los documentos                                                                                                                                        |
| D-12 | Los endpoints del Administrativo Técnico aceptan también al Encargado de Cotización                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Matriz de permisos ("EC hereda de AT") y prototipo (`PERM`)                                                                                                                                                                                                                                                                        |
| D-13 | El Encargado de Reportes no accede a los tipos de proceso                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Prototipo y matriz de permisos. La HU DTC-205 (escenario 5) le daba lectura; manda el prototipo                                                                                                                                                                                                                                    |
| D-14 | El empleado tiene puesto, DNI, dirección, email y teléfono, además de nombre y apellido                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | El prototipo los pide. La HU DTC-28 solo pedía nombre y apellido                                                                                                                                                                                                                                                                   |
| D-15 | El DNI es obligatorio, de 7 u 8 dígitos y único entre todos los empleados, incluidos los dados de baja                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Validación del prototipo, que compara contra todos los empleados                                                                                                                                                                                                                                                                   |
| D-16 | El puesto es un enumerado cerrado de cuatro valores                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | El prototipo lo ofrece como desplegable fijo (`PUESTOS`)                                                                                                                                                                                                                                                                           |
| D-17 | Empleados y usuarios dados de baja se pueden consultar (`includeInactive`, `GET` por id)                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | El prototipo los muestra en gris con su estado y CU-47 / CU-07 piden el filtro. Difiere de los proveedores del Sprint 1, que al darse de baja desaparecen                                                                                                                                                                          |
| D-18 | El alta de empleado no avisa de homónimos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | El prototipo no tiene ese aviso (la HU DTC-28 sí). Lo que distingue a dos personas es el DNI                                                                                                                                                                                                                                       |
| D-19 | El usuario no tiene nombre ni apellido propios: los toma de su empleado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | CU-05: el usuario se crea "a un empleado previamente registrado"; el prototipo muestra el nombre del empleado                                                                                                                                                                                                                      |
| D-20 | Un empleado tiene como máximo un usuario, contando los dados de baja                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | CU-05 y el prototipo, que compara contra todos los usuarios                                                                                                                                                                                                                                                                        |
| D-21 | `employeeId` inexistente responde `400` sobre ese campo; empleado dado de baja, `422 EMPLOYEE_INACTIVE`                                                                                                                                                                                                                                                                                                                                                                                                                                                  | El primero es un dato mal elegido en el formulario; el segundo, una regla de negocio (el usuario es para un empleado activo)                                                                                                                                                                                                       |
| D-22 | El nombre de usuario es único sin distinguir mayúsculas, incluidos los usuarios dados de baja, y no se reutiliza                                                                                                                                                                                                                                                                                                                                                                                                                                         | CU-05: los registros históricos lo referencian como responsable                                                                                                                                                                                                                                                                    |
| D-23 | El nombre de usuario propuesto lo arma el cliente                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Es una ayuda del formulario; la unicidad la garantiza la API igual                                                                                                                                                                                                                                                                 |
| D-24 | "Repetir contraseña" y "Generar" son del cliente; la API recibe una sola contraseña                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | La confirmación evita errores de tipeo en la pantalla; no agrega nada a la regla del servidor                                                                                                                                                                                                                                      |
| D-25 | No hay contraseña provisoria ni cambio obligatorio en el primer ingreso                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | El prototipo no lo tiene y "Cambiar contraseña" (CU-54) figura como "A futuro". La HU DTC-129 lo pedía                                                                                                                                                                                                                             |
| D-26 | `status` se calcula: `INACTIVE` si está dado de baja, si no `BLOCKED` si está bloqueado, si no `ACTIVE`                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Es el criterio del prototipo (`estUsu`)                                                                                                                                                                                                                                                                                            |
| D-27 | `lastAccessAt` es el inicio de la última sesión del usuario                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | "Último acceso = última sesión" del prototipo                                                                                                                                                                                                                                                                                      |
| D-28 | El listado de usuarios incluye los bloqueados por defecto y los inactivos solo con `includeInactive`                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Es como filtra el prototipo                                                                                                                                                                                                                                                                                                        |
| D-29 | El tipo de proceso guarda los dos precios tal como llegan y el tipo de cambio con que se vincularon; el cálculo lo hace el cliente                                                                                                                                                                                                                                                                                                                                                                                                                       | El prototipo calcula en el formulario y deja editar cualquiera de los tres valores. Si el servidor recalculara, el redondeo podría guardar un valor distinto del que el usuario confirmó                                                                                                                                           |
| D-30 | El tipo de cambio lo provee el backend en `GET /exchange-rate`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | El prototipo lo precarga "con la cotización del backend" y muestra la fecha de actualización                                                                                                                                                                                                                                       |
| D-31 | Un `PATCH` sin cambios responde `200` sin tocar nada                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | CU-10, escenario 6: no se registra nada en el historial. El aviso "No hay cambios para guardar" es del cliente, que compara antes de enviar                                                                                                                                                                                        |
| D-32 | El historial es de precios: un registro por modificación que cambia alguno de los dos precios hora, con el precio en dólares anterior y el nuevo en dólares (`previousValueUsd`, `newValueUsd`) y el tipo de cambio usado (`exchangeRate`, mismo nombre que en el tipo de proceso). Los cambios de nombre o descripción no se registran. Se consulta en su propio endpoint, sin paginar, del más reciente al más antiguo                                                                                                                                 | Definido por el equipo: la tabla "Historial de precios" del prototipo muestra los valores en US$ ("Valor anterior (US$)", "Valor nuevo (US$)", "Tipo de cambio")                                                                                                                                                                   |
| D-33 | `updatedAt` cambia con cualquier modificación (nombre, descripción o precios) y es la "Última actualización" del listado. No depende del historial, que solo registra cambios de precio                                                                                                                                                                                                                                                                                                                                                                  | La columna informa cuándo se tocó el tipo de proceso por última vez, no solo su precio. El historial sigue siendo exclusivamente de precios (D-32)                                                                                                                                                                                 |
| D-34 | El nombre del tipo de proceso es único sin distinguir mayúsculas, acentos ni espacios repetidos                                                                                                                                                                                                                                                                                                                                                                                                                                                          | CU-09, escenario 2, y el prototipo, que además ignora los acentos                                                                                                                                                                                                                                                                  |
| D-35 | Montos y tipo de cambio viajan como números con hasta dos decimales y mayores a 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Validación del prototipo (`parseMonto`) y RNF12 (dos decimales)                                                                                                                                                                                                                                                                    |
| D-36 | Un material es nombre más calidad; la combinación es única con la comparación de textos de §4. No tiene precio, proveedor ni presentación                                                                                                                                                                                                                                                                                                                                                                                                                | Modelo de Dominio V1.1 y el prototipo                                                                                                                                                                                                                                                                                              |
| D-37 | Si el nombre de un material nuevo coincide con uno existente, se guarda con la grafía existente                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Evita que el filtro "Todos los materiales" muestre "Acero" y "acero" como dos opciones                                                                                                                                                                                                                                             |
| D-38 | `GET /materials/names` devuelve los nombres distintos, sin paginar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Alimenta el filtro del listado y el combo del alta                                                                                                                                                                                                                                                                                 |
| D-39 | Los materiales no tienen detalle ni modificación en este sprint                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | CU-38 (modificar) no está en el sprint y el listado del prototipo no tiene acciones por fila. La edición que aparece en la cotización es parte de CU-14                                                                                                                                                                            |
| D-40 | Los endpoints del Sprint 1 pasan a exigir sesión y el rol de la matriz                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Hasta ahora no había usuarios. La matriz de permisos fija quién opera cada catálogo                                                                                                                                                                                                                                                |
| D-41 | Las respuestas de error suman `code`, y los `409` informan el campo en `details`                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | El cliente necesita distinguir errores con el mismo código HTTP. Sumar un campo no rompe a los clientes del Sprint 1                                                                                                                                                                                                               |
| D-42 | Las longitudes máximas (nombres 100, DNI 8, dirección 200, email 120, teléfono 50, usuario 30, contraseña 72, nombre de tipo de proceso 100, descripción 500, material y calidad 60) las fija este contrato                                                                                                                                                                                                                                                                                                                                              | El prototipo no las define. La contraseña tope en 72 por el límite del algoritmo de hash habitual (bcrypt)                                                                                                                                                                                                                         |
| D-43 | Los recursos devuelven solo lo que el prototipo muestra o necesita                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Por ejemplo, el usuario que dio de alta un registro se guarda por trazabilidad pero no se expone                                                                                                                                                                                                                                   |
| D-44 | El `accessToken` dura **15 minutos** y el refresh token **7 días**. Los 7 días son la duración máxima de la sesión: se cuentan desde el ingreso y la rotación no los extiende                                                                                                                                                                                                                                                                                                                                                                            | Definido por el equipo (15/10/2026). Cierra el punto abierto de la duración máxima de la sesión                                                                                                                                                                                                                                    |
| D-45 | El refresh token viaja solo en la cookie `refresh_token` (`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/auth`) y el `accessToken` se guarda en memoria                                                                                                                                                                                                                                                                                                                                                                                             | Ningún código del navegador puede leer el refresh token, que es el que vale 7 días. `Strict` alcanza porque frontend y API comparten origen detrás de nginx                                                                                                                                                                        |
| D-46 | `POST /auth/refresh` no cuenta como actividad: los 30 minutos de inactividad se miden sobre las peticiones con `accessToken`                                                                                                                                                                                                                                                                                                                                                                                                                             | Si renovar contara, una pestaña abierta que renueva sola cada 15 minutos mantendría la sesión viva hasta los 7 días, y no se cumpliría RNF08                                                                                                                                                                                       |
| D-47 | El refresh token rota en cada uso. Presentar uno ya reemplazado cierra la sesión, salvo en los 30 segundos siguientes a la rotación                                                                                                                                                                                                                                                                                                                                                                                                                      | La rotación limita el daño de un refresh robado. El margen evita que dos pestañas que renuevan a la vez se cierren la sesión entre ellas (CU-52: la sesión es una sola para todas las pestañas del navegador)                                                                                                                      |
| D-48 | El tipo de cambio sale de una API externa gratuita, que el backend consulta y cuyo último valor conserva                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Definido por el equipo (15/10/2026). Cuál API se usa es un detalle de implementación: el contrato fija solo `rate` y `updatedAt`, así que cambiar de proveedor no cambia el endpoint                                                                                                                                               |
| D-49 | Desbloquear un usuario a mano no hace falta: el bloqueo es temporal y se levanta solo (D-53). "Modificar usuario" (CU-06) llega en el próximo sprint por otros motivos                                                                                                                                                                                                                                                                                                                                                                                   | Reemplaza la decisión original (15/10/2026), que dejaba al usuario bloqueado hasta que interviniera el Administrador                                                                                                                                                                                                               |
| D-50 | Modificar y dar de baja empleados (CU-46 y CU-48) van al próximo sprint, aunque el prototipo ya muestre "Editar" y "Dar de baja"                                                                                                                                                                                                                                                                                                                                                                                                                         | Definido por el equipo (15/10/2026). El recurso empleado ya trae `active` para cuando lleguen                                                                                                                                                                                                                                      |
| D-51 | Los errores propios del Sprint 1 tienen su `code` en el catálogo (§5.3), derivado de cómo responde hoy el backend                                                                                                                                                                                                                                                                                                                                                                                                                                        | §7.2 pide `code` en todas las respuestas de error; sin códigos para el Sprint 1, el cliente seguiría distinguiendo esos errores por el texto. Definido por el equipo (16/10/2026)                                                                                                                                                  |
| D-52 | En `PATCH /process-types/{processTypeId}`, `exchangeRate` solo se guarda si cambia alguno de los dos precios; si no, se ignora                                                                                                                                                                                                                                                                                                                                                                                                                           | El tipo de cambio guardado es el que vincula los precios y el historial es solo de precios: guardarlo sin un cambio de precio dejaría al tipo de proceso con un tipo de cambio que no figura en ningún registro del historial                                                                                                      |
| D-53 | **Bloqueo temporal y progresivo del ingreso.** Se cuenta por usuario e IP: 5 fallos en 15 minutos bloquean 90 s; los bloqueos siguientes duran 5, 15 y 30 minutos y 1 hora, y el contador baja tras un período sin fallos. Hay un segundo bloqueo solo por usuario (25 fallos en una hora, 15 minutos). Los usuarios inexistentes cuentan igual que los reales. **El bloqueo no cierra sesiones abiertas.** El tiempo restante va en `Retry-After`                                                                                                       | Definido por el equipo (02/11/2026). Un bloqueo permanente permite a cualquiera dejar fuera a un usuario probando contraseñas y obligaba al Administrador a intervenir; contar los inexistentes evita revelar qué usuarios existen. Los tiempos son configuración del servidor                                                     |
| D-54 | Este contrato describe **la API completa**: el Sprint 3, todo el contrato del Sprint 2 y los endpoints del Sprint 1, estos últimos a partir de los tests de integración del backend. D-02 (la solicitud fuera del contrato) queda reemplazada                                                                                                                                                                                                                                                                                                            | Definido por el equipo (05/12/2026). Hasta el Sprint 2, el Sprint 1 solo estaba en el OpenAPI, que no es fuente de verdad                                                                                                                                                                                                          |
| D-55 | `POST /auth/change-password` cierra las demás sesiones del usuario (motivo `PASSWORD_CHANGED`) y mantiene la actual. Una contraseña actual incorrecta **no** cuenta como intento fallido del ingreso                                                                                                                                                                                                                                                                                                                                                     | Definido por el equipo (05/12/2026). Quien cambia la contraseña porque sospecha de un acceso ajeno corta las otras sesiones sin perder la propia                                                                                                                                                                                   |
| D-56 | La política "mínimo 8 caracteres y al menos un número" (RNF08, CA-3.4) se aplica al cambio de contraseña. `POST /users` mantiene su regla de 8 caracteres                                                                                                                                                                                                                                                                                                                                                                                                | Definido por el equipo (05/12/2026). Queda la diferencia con RNF08 registrada en `docs/seguimiento/inconsistencias-documentales.md`                                                                                                                                                                                                |
| D-57 | El alta de solicitud es un `POST` **JSON** sin archivos. La documentación se sube **después**, ya asociada a la solicitud, directo a S3 ([3.15](#315-archivos-files))                                                                                                                                                                                                                                                                                                                                                                                    | Definido por el equipo (05/12/2026). Así no quedan archivos sin solicitud. Reemplaza la versión anterior de esta decisión (archivos subidos antes del alta)                                                                                                                                                                        |
| D-58 | Los archivos se ven y se descargan con **URLs firmadas de S3** que entregan `GET /files/{fileId}/preview`, `…/printable` y `…/download`; la descarga entrega siempre el original                                                                                                                                                                                                                                                                                                                                                                         | Definido por el equipo (05/12/2026). Reemplaza `GET …/documents/{documentId}/download-url`                                                                                                                                                                                                                                         |
| D-59 | Formatos admitidos: 2D PDF, DWG y DXF; imágenes JPG y PNG; 3D STEP/STP, IGES/IGS, SLDPRT, STL y OBJ. **Un solo** PDF de la solicitud, **sin tope** de archivos y **50 MB** por archivo                                                                                                                                                                                                                                                                                                                                                                   | Definido por el equipo (05/12/2026). Los 50 MB son los de RNF07 y HU-13 (escenario 10)                                                                                                                                                                                                                                             |
| D-60 | El número de solicitud es un correlativo global que empieza en 1 (`COT-1`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Definido por el equipo (05/12/2026)                                                                                                                                                                                                                                                                                                |
| D-61 | El plazo de validez propuesto (7 días hábiles) es un valor fijo del frontend; la API no lo expone                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Definido por el equipo (05/12/2026). La administración de parámetros (RNF15) no es de este sprint                                                                                                                                                                                                                                  |
| D-62 | La presentación del material es texto libre y la unidad (kg o m) la elige el EC                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Definido por el equipo (05/12/2026): manda el prototipo V3.1 sobre HU-14.1 (escenario 17) y RN14, que la deducían de la presentación                                                                                                                                                                                               |
| D-63 | La pieza sin plano no tiene foto en este contrato                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Definido por el equipo (05/12/2026): queda como punto abierto (P-02)                                                                                                                                                                                                                                                               |
| D-64 | Desde el ítem: no se modifican materiales (sin `PATCH /materials`, CU-38 no es del sprint); el alta rápida de proveedor usa `POST /suppliers` con el tipo del paso; el alta rápida de tipo de proceso usa `POST /process-types` con el precio en dólares calculado por el cliente                                                                                                                                                                                                                                                                        | Definido por el equipo (05/12/2026)                                                                                                                                                                                                                                                                                                |
| D-65 | El `ERP` recibe la cotización **sin el desglose de costos** de los ítems (material, procesos, tercerizados, pintura, repuestos y costos): los campos no viajan                                                                                                                                                                                                                                                                                                                                                                                           | Definido por el equipo (05/12/2026): RN42 y CU-14.1 (observaciones) por sobre el prototipo, que se lo muestra                                                                                                                                                                                                                      |
| D-66 | El ERP obtiene los Encargados de Cotización activos de `GET /quotation-assignees` y los responsables de `GET /quotation-responsibles`, que devuelven solo `id` y nombre. No accede a `/users`                                                                                                                                                                                                                                                                                                                                                            | Definido por el equipo (05/12/2026): `/users` expone datos de acceso de todos los usuarios                                                                                                                                                                                                                                         |
| D-67 | El `EC` tiene lectura de `GET /factories`, `GET /factories/{id}` y `GET /managers`                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Definido por el equipo (05/12/2026): la necesita para los filtros de HU-15                                                                                                                                                                                                                                                         |
| D-68 | Fábricas y encargados siguen el fix del Sprint 3 (`fix-fabricas-codigo-condicion-de-pago-y-baja.md`), descripto a partir del prototipo: código, condición de pago, CUIT opcional y modificable, baja en cascada y listado con dadas de baja                                                                                                                                                                                                                                                                                                              | Definido por el equipo (05/12/2026). RN01 y RN02. La reactivación de encargados por separado queda reemplazada por D-69 y D-96 (07/12/2026)                                                                                                                                                                                        |
| D-69 | La baja de una fábrica es `DELETE /factories/{factoryId}`, con `reason` opcional, fecha y responsable; se rechaza si tiene cotizaciones sin estado final. La baja de un encargado es `DELETE /factories/{factoryId}/managers/{managerId}` (reemplaza a `PATCH …/deactivate`) y registra fecha, motivo opcional y responsable. No hay `POST …/restore`: los encargados no se reactivan por separado                                                                                                                                                       | Definido por el equipo (07/12/2026): reemplaza la decisión del 05/12/2026 (baja con `PATCH …/deactivate` y reactivación con `POST …/restore`). El bloqueo por órdenes de trabajo y la advertencia por órdenes entregadas sin facturar (HU-61, escenarios 2 y 3) quedan para cuando existan las órdenes                             |
| D-70 | `409` cuando el estado no admite la operación (cotización emitida, solicitud cerrada, fábrica dada de baja); `422` cuando falta algo para hacerla (ítems, condición de pago) o un dato elegido ya no está disponible (encargado dado de baja, EC inactivo)                                                                                                                                                                                                                                                                                               | `06-maquinas-de-estado.md` pide rechazar las transiciones ilegales con `409`. `422` mantiene su sentido del Sprint 2                                                                                                                                                                                                               |
| D-71 | Cada resultado intermedio del cálculo se redondea a dos decimales (mitad hacia arriba), en el orden de [3.13](#cálculo-de-costos-y-precios)                                                                                                                                                                                                                                                                                                                                                                                                              | Es el cálculo del prototipo (`costosItem`, `precioDe`). Da los resultados de HU-14.1 (escenarios 24 a 26) y HU-14.3 (escenario 1)                                                                                                                                                                                                  |
| D-72 | El alta de ítem declara cómo se identifica la pieza (`PartMode`) y la API verifica que coincida con lo que existe                                                                                                                                                                                                                                                                                                                                                                                                                                        | HU-14.1 pide confirmar explícitamente "revisión nueva" y "variante nueva" (escenarios 7 y 8); sin el modo, la API no podría distinguir una confirmación de un error                                                                                                                                                                |
| D-73 | Cualquier `EC` opera cualquier borrador, sea o no su responsable                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | El prototipo lo permite y ningún documento lo restringe. HU-15 (escenario 14) solo pide el rol                                                                                                                                                                                                                                     |
| D-74 | Las fechas de calendario viajan como `AAAA-MM-DD`, en la hora de Córdoba                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | La fecha de solicitud, la de cotización y el vencimiento son días, no instantes. Evita corrimientos de un día por la zona horaria                                                                                                                                                                                                  |
| D-75 | `POST` y `PATCH` de ítems y `PUT` de condiciones comerciales devuelven la cotización completa                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Cada cambio recalcula precios de otros ítems y totales: el cliente los necesita juntos                                                                                                                                                                                                                                             |
| D-76 | `GET /materials` suma `search`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | El selector de materiales del ítem busca en el nombre y la calidad a la vez                                                                                                                                                                                                                                                        |
| D-77 | Longitudes y máximos que ningún documento define: descripción de la solicitud 1000, N.º de pedido 60, observaciones de la cotización 1000, plano 60, revisión 20, variante 500, nombre de pieza 120, descripción de ítem 300, presentación 100, descripciones de procesos 300, nombre de tercerizado y tipo de pintura 100, descripción de repuesto 200, condición de pago (fábrica y cotización) 200, motivo de descuento 200, nombre de fábrica 100, dirección de fábrica 200; cantidad hasta 1.000.000; plazos de entrega y de validez hasta 365 días | Propuestos en este contrato (05/12/2026), a validar por el equipo (P-06)                                                                                                                                                                                                                                                           |
| D-78 | Los endpoints del Sprint 1 se describen con las convenciones de error del Sprint 2 (`code`, `details`), aunque los tests muestren que proveedores todavía responde con el formato anterior                                                                                                                                                                                                                                                                                                                                                               | D-41 y D-51 ya lo habían decidido. La diferencia es una deuda de implementación (§8.4)                                                                                                                                                                                                                                             |
| D-79 | Los identificadores de fábricas y encargados viajan como texto (`"3"`), como en lo implementado                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Cambiarlos rompería al frontend del Sprint 1. Queda como excepción a "identificadores enteros"                                                                                                                                                                                                                                     |
| D-80 | `GET /health/db` es público                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Lo verifican los tests de autorización; lo usa el monitoreo del despliegue                                                                                                                                                                                                                                                         |
| D-81 | El CUIT de una fábrica es único entre **todas** las fábricas, incluidas las dadas de baja                                                                                                                                                                                                                                                                                                                                                                                                                                                                | El prototipo V3.1 compara con todas. Lo implementado comparaba solo con las activas                                                                                                                                                                                                                                                |
| D-82 | El filtro "Cliente" de la consulta de cotizaciones usa `factoryId` + `managerId`, con las opciones de `GET /managers`                                                                                                                                                                                                                                                                                                                                                                                                                                    | El encargado se identifica por fábrica. El prototipo ofrece solo los encargados con solicitudes; acá se ofrecen todos, con buscador                                                                                                                                                                                                |
| D-83 | **El backend prepara las vistas previas al subir el archivo**: un worker genera una miniatura PNG y una vista web (PDF, GLB o la imagen) por archivo, con los estados `PROCESSING`, `READY` y `NO_PREVIEW`. El cliente nunca convierte formatos                                                                                                                                                                                                                                                                                                          | Definido por el equipo (05/12/2026), flujo de vistas previas                                                                                                                                                                                                                                                                       |
| D-84 | URLs firmadas: subida 30 minutos; miniatura, vista web e imprimible 1 hora; descarga 5 minutos. Se piden cada vez y no se guardan en el cliente. S3 permite CORS y `Range`                                                                                                                                                                                                                                                                                                                                                                               | Flujo de vistas previas (miniatura: 1 hora; el resto, "minutos u horas"). Los 30 minutos de subida, la hora de la vista y los 5 minutos de la descarga los fija este contrato (P-06)                                                                                                                                               |
| D-85 | El PDF imprimible con vistas estándar de un modelo 3D es **opcional**: `hasPrintable` dice si existe; si no, el cliente imprime la vista actual del visor                                                                                                                                                                                                                                                                                                                                                                                                | Flujo de vistas previas ("Opcional para 3D")                                                                                                                                                                                                                                                                                       |
| D-86 | Un archivo no se modifica y sus derivados no se regeneran: si el archivo cambia, se sube uno nuevo                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Flujo de vistas previas                                                                                                                                                                                                                                                                                                            |
| D-87 | **No hay archivos sueltos**: todo archivo pertenece a una solicitud desde que se crea. Un registro cuya subida no se confirmó no se muestra y el backend lo elimina a las **24 horas**                                                                                                                                                                                                                                                                                                                                                                   | Definido por el equipo (05/12/2026). Cumple HU-13 (escenario 16): si se cancela antes de confirmar, no se guarda nada. Las 24 horas las fija este contrato (P-06)                                                                                                                                                                  |
| D-88 | Ven y descargan los archivos los usuarios con acceso a solicitudes y cotizaciones (`ERP` o `EC`); sube `ERP`. Para el resto, `404 FILE_NOT_FOUND`                                                                                                                                                                                                                                                                                                                                                                                                        | Flujo de vistas previas ("solo usuarios con acceso a la cotización") y `07-matriz-rbac.md` (planos: ERP, EC y JT; el JT no tiene endpoints en este sprint)                                                                                                                                                                         |
| D-89 | Cada `GET /files/{fileId}/download` queda en una auditoría con usuario, archivo y fecha y hora, que no se expone ni se modifica                                                                                                                                                                                                                                                                                                                                                                                                                          | Flujo de vistas previas y RNF10                                                                                                                                                                                                                                                                                                    |
| D-90 | La vista web de un DWG o un DXF es un **PDF** (no SVG)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | El flujo admite los dos. Con PDF hay un solo visor 2D (pdf.js) y la impresión a escala es la misma que la de los PDF                                                                                                                                                                                                               |
| D-91 | El recurso archivo usa nombres en inglés y códigos en mayúsculas: `fileName`, `category` (`TWO_D`, `THREE_D`, `IMAGE`), `status` (`PROCESSING`, `READY`, `NO_PREVIEW`), `thumbnailUrl`, `sizeBytes`. Su `id` es un **UUID** (texto), como en la tabla `file`                                                                                                                                                                                                                                                                                             | Convención del contrato (D-03, §2). El `id` UUID lo definió el equipo (05/12/2026): no es enumerable, como el de la sesión                                                                                                                                                                                                         |
| D-92 | Los ítems devuelven sus archivos completos (`documents`) en lugar de solo sus identificadores; el alta y la modificación reciben `documentIds` (UUID)                                                                                                                                                                                                                                                                                                                                                                                                    | El flujo pide la miniatura de cada archivo vinculado al pedir un ítem                                                                                                                                                                                                                                                              |
| D-93 | Los totales y cada ítem informan por separado el descuento general y el del ítem (`generalDiscountAmount`, `itemDiscountAmount`, `itemDiscountsAmount`)                                                                                                                                                                                                                                                                                                                                                                                                  | El prototipo V3.2 los muestra separados en el resumen de las condiciones comerciales                                                                                                                                                                                                                                               |
| D-94 | Un archivo se asocia **como máximo a una pieza**, al vincularlo por primera vez a un ítem. Un archivo de otra pieza no se vincula (`409 FILE_BELONGS_TO_OTHER_PART`). Los planos de una pieza a lo largo del tiempo son los archivos con su `partId`; qué archivos usó cada ítem queda en su propia vinculación                                                                                                                                                                                                                                          | Definido por el equipo (05/12/2026): la pieza acumula su documentación (RN06, RN47) y el ítem conserva la suya (opción b)                                                                                                                                                                                                          |
| D-95 | La modificación de un ítem es un **`PATCH`**: solo cambia lo que llega; las listas de componentes que llegan son completas y se identifican por número. Los procesos propios, los tercerizados y los repuestos se numeran dentro de su ítem, cada tipo por separado, y **los números no se reutilizan**                                                                                                                                                                                                                                                  | Definido por el equipo (05/12/2026). Un solo `PATCH` al confirmar respeta HU-14.1 (escenario 31): cancelar no guarda nada                                                                                                                                                                                                          |
| D-96 | Registrar una fábrica con el CUIT de una dada de baja la reactiva (`200`) con los datos del cuerpo y su código, y reactiva a los encargados que se dieron de baja junto con ella (motivo "fábrica dada de baja" y la misma fecha). Una fábrica sin CUIT no se reactiva                                                                                                                                                                                                                                                                                   | Definido por el equipo (07/12/2026): reemplaza "no hay reactivación de fábricas" (HU-61, escenario 4, la reactivaba desde la ficha)                                                                                                                                                                                                |
| D-97 | La pieza de cada ítem trae `otherItemCount`: cuántos otros ítems, de cualquier cotización y en cualquier estado, tienen la misma pieza                                                                                                                                                                                                                                                                                                                                                                                                                   | La confirmación de la baja de un ítem (HU-14.1, escenarios 99 y 100) dice si la pieza también se elimina (RN47). El cliente no ve los ítems de otros borradores, y `issuedQuotationCount` no cuenta los borradores                                                                                                                 |
| D-98 | El alcance son las historias del sprint "DTC Sprint 4" de Jira (CU-14.2, 15, 16, 17, 19, 20, 22, 23, 29, 62 y 67) y la tarea de archivos (DTC-245). Los criterios son los de la descripción de cada tarea de Jira | Jira al 14/12/2026. Las HU del Sprint 4 todavía no están en `docs/dominio/historias-de-usuario/` |
| D-99 | "Sólo las asignadas a mí" es el parámetro `assigneeId` de `GET /quotation-requests`; el cliente envía el id del usuario de la sesión y lo activa por defecto solo si el EC tiene solicitudes asignadas | CU-67 escenario 18, "a confirmar" en Jira; incluido por decisión del equipo (14/12/2026), como en el prototipo V4.0 |
| D-100 | `expiredOffersWarning`: solicitud en `IN_QUOTATION` con al menos una cotización y todas vencidas: `EXPIRED`, o `QUOTED` con `expiresAt` anterior a la fecha del día (D-117). Sin días de gracia | CU-67 escenario 19 y RN45 (días parametrizables, RNF15), "a confirmar" en Jira; incluido por decisión del equipo (14/12/2026). Sin días de gracia por decisión del Product Owner (D-117), que reemplaza el umbral de `AVISO_VENCIDAS_DIAS` del prototipo (`vencidaHace` solo da el texto) |
| D-101 | El historial de estados (RN49) viaja en `history` del detalle de la solicitud, la cotización y la orden de trabajo; el de la solicitud reúne también los de sus cotizaciones. Un cambio automático tiene `actor` `SYSTEM` | El prototipo muestra "Historial" en los tres detalles, con "Sistema (control diario)". RN49 |
| D-102 | Desestimar es `POST /quotation-requests/{id}/dismissal` (`EC`), con motivo obligatorio de hasta 500 caracteres. Se rechaza con una cotización adjudicada o `QUOTED` vigente; una `QUOTED` vencida por fecha no lo impide. Elimina los borradores y sus piezas huérfanas en la misma transacción | CU-62, RN45, transiciones T6 y T7. No es una baja (`DELETE`): es una transición con datos propios. El criterio de "vigente" es el del prototipo (`modalDesestimar`) |
| D-103 | `dismissal` pasa de `date` (fecha) a `at` (fecha y hora) y suma `deletedQuotationCodes` | El prototipo muestra la hora y los borradores eliminados. No rompe: en el Sprint 3 era siempre `null` |
| D-104 | El historial de una pieza es `GET /factories/{factoryId}/parts/history?drawing=`: compara el plano completo (no parcial), trae todas las revisiones y variantes agrupadas por pieza y solo cotizaciones emitidas | CU-16 escenarios 2, 6 y 9 a 11; el prototipo compara el plano normalizado completo (`antecedentes`). Es por fábrica, porque el mismo plano en otra fábrica es otra pieza |
| D-105 | "Usar como base" (CU-17) es una precarga del cliente desde `GET /quotations/{id}`: no hay endpoint ni vínculo entre el ítem nuevo y la base. El material y los proveedores del ítem suman `active` para avisar bajas | CU-17: la base no cambia (escenario 6) y el ítem nuevo es independiente (escenario 2). `active` resuelve el escenario 12 sin otra consulta |
| D-106 | Un conjunto o una reparación se registra entero, con sus componentes recursivos, en un solo `POST`; los componentes son ítems hijos sin cantidad, plazo, precio ni descuento, con `quantityPerAssembly` | CU-14.2 escenarios 10 y 16 (cancelar no registra nada) y el prototipo, que guarda los componentes en el formulario hasta confirmar el conjunto. RN11, RN46 |
| D-107 | En el `PATCH` de un ítem, `components` es la lista completa: con `id` se reemplaza el componente (sin cambiar su tipo ni su pieza), sin `id` es nuevo y el que falta se elimina con sus subcomponentes. `{itemId}` es siempre de primer nivel | Extiende D-95 a los componentes: un solo `PATCH` al confirmar |
| D-108 | El informe es `POST /quotations/{id}/report` con `components` y `discounts`; devuelve una URL firmada (1 hora) de un PDF que el backend genera y guarda en S3. Se admite en todo estado salvo `DRAFT` | Definido por el equipo (14/12/2026): la API no devuelve el contenido de un archivo y el PDF queda guardado para el envío (CU-21). Los estados siguen al prototipo y a CU-20 escenario 14; RN31 lo limita a `Cotizado` (inconsistencia registrada) |
| D-109 | El documento de la orden de compra se sube antes de registrarla, asociado a la cotización (`…/purchase-order-documents`), y la orden lo referencia con `documentId`. Un documento sin usar a las 24 horas se elimina | Definido por el equipo (14/12/2026): la orden formal exige documento y se registra en un solo paso atómico (RNF11). Extiende D-87 |
| D-110 | El `JT` lee los archivos vinculados al ítem de una orden de trabajo (`/files/*`) | `07-matriz-rbac.md` ("Ver o descargar planos y diseños 3D": `JT`) y el detalle de la OT del prototipo ("Plano y archivos"). Amplía D-88 |
| D-111 | La orden de compra se registra en un solo `POST` atómico con los ítems adjudicados y su precio pactado. La formal lleva número, fecha y documento; la informal no lleva número (su referencia es `OCI-` + número de la cotización) y el documento es opcional | CU-23 y el prototipo. RN33 admite número en la informal: el contrato sigue al prototipo (inconsistencia registrada) |
| D-112 | El precio pactado se precarga con `unitPrice` (descuentos incluidos), es mayor a 0 con hasta dos decimales y exige `notes` si difiere del cotizado. No se modifica después ni va al historial de la cotización | CU-23 escenarios 8 a 12; RN32, RN34 |
| D-113 | El número de una OT es `OT-` + correlativo global de al menos 4 dígitos (`OT-0031`). La OT nace en `PENDING_MATERIAL_PURCHASE` si el ítem o algún componente tiene material; si no, en `PENDING_CONSTRUCTION`. Su entrega pactada es la fecha de la orden de compra más el plazo del ítem en días hábiles | El formato es el del prototipo; ningún documento lo define (P-15). RN37, RN38 y CU-23 escenarios 1, 3 y 4 |
| D-114 | Las órdenes de trabajo las consultan el `JT` y el `ERP`, con la misma respuesta | CU-19 escenario 12 y el prototipo (menú "Taller"). `07-matriz-rbac.md` da CU-19 solo al `JT` (inconsistencia registrada) |
| D-115 | El detalle de la OT trae el plan cotizado (`plannedSteps`) sin importes ni estado de ejecución, y la OT no tiene ningún campo económico para ningún rol | Definido por el equipo (14/12/2026). RN42: el JT ve solo información de producción; CU-19 escenario 11. La hoja de ruta real es de CU-27 y CU-30 |
| D-116 | "Demorada" es una marca (`delayed`, `delayedAt`) que pone el control diario y no es un cambio de estado; `delayDays` son días corridos desde la entrega pactada | RN38, CU-29 escenario 3; el prototipo cuenta días corridos (`diasEntre`) |
| D-117 | Los controles diarios de CU-22 y CU-29 corren a las 00:05 de Córdoba, son idempotentes, recuperan días omitidos y aíslan las fallas. Hasta que corren, una `QUOTED` con `expiresAt` pasado se trata como vencida | CU-22 escenarios 9 a 11, CU-29 escenarios 6, 8 y 9, CU-23 escenario 17 y el prototipo (`controlDiario`, `abrirOC`) |
| D-118 | `costDeviation` del historial de la pieza es `null` hasta que exista la finalización del trabajo (CU-30) | CU-16 escenario 5. RN40 lo define como importe y el prototipo lo muestra como porcentaje: queda abierto (P-11) |
| D-119 | No hay `PATCH /quotation-requests`: modificar o reasignar una solicitud (CU-68) no es de este sprint | El prototipo muestra "Modificar" como "A futuro", aunque CU-67 escenario 13 lo nombre |
| D-120 | `GET /quotations` sigue devolviendo `currency` y `finalPrice`, aunque el listado del prototipo V4.0 ya no los muestre | CU-15 escenario 1 los pide; las columnas son decisión del cliente |
| D-121 | El EC ve los datos del encargado cliente en el detalle de la solicitud (`manager`); no accede a la ficha del encargado | CU-67 escenario 16 y el prototipo ("Ver encargado" solo para el ERP) |
| D-122 | La baja de una fábrica se rechaza también con órdenes de trabajo en curso (`FACTORY_HAS_ACTIVE_WORK_ORDERS`, o `FACTORY_HAS_ACTIVE_QUOTATIONS` con las dos listas si también hay cotizaciones) | HU-61 escenario 2 y D-69, que dejaban el bloqueo para cuando existieran las órdenes de trabajo. La advertencia por órdenes entregadas sin facturar (escenario 3) espera a CU-31 |
| D-123 | El detalle de la OT trae en `documents` los archivos del ítem y de todos sus componentes, en todos los niveles, cada uno con `componentPath`; un archivo vinculado en varios niveles aparece una vez por vínculo. El `JT` lee todos esos archivos (`/files/*`). Amplía D-110 | Definido por el equipo (15/12/2026), en la revisión del contrato: el taller fabrica cada componente con su plano. El prototipo V4.0 muestra solo los archivos del ítem |
| D-124 | En el `PATCH` de un ítem, cada componente de `components` que llega con `id` se modifica con la regla del ítem (D-95): lo que no llega no cambia y las listas que llegan son completas. La lista `components` sigue diciendo qué componentes quedan: el que falta se elimina con sus subcomponentes. Reemplaza "con `id` se reemplaza el componente" de D-107 | Definido por el equipo (15/12/2026), en la revisión del contrato: una sola regla para el ítem y sus componentes. CU-14.2, escenarios 7 a 9 |
| D-125 | `GET /work-orders?delayed=false` devuelve las OT que no cuentan como demoradas: sin la marca, o con la marca en un estado que no es abierto. Es el complemento de `delayed=true` | Definido por el equipo (15/12/2026), en la revisión del contrato. Ninguna OT queda fuera de los dos filtros |
| D-126 | Un borrador eliminado (a mano o al desestimar) se lleva su historial, también del historial de la solicitud. La solicitud conserva sus propios cambios de estado y la desestimación, los números en `deletedQuotationCodes` | Definido por el equipo (15/12/2026), en la revisión del contrato. Sigue a C3 de `06-maquinas-de-estado.md` (el borrador "deja de existir"). RN49 dice que el historial no se modifica (inconsistencia registrada, DOC-51) |
| D-127 | `dismissal` no trae `deletedQuotationCodes`: no se guarda qué borradores se eliminaron al desestimar. Modifica D-103 y D-126 | Definido por el equipo (17/12/2026): obligaba a sumar tablas a la base para un dato que no hace falta. El prototipo V4.0 lo muestra en la entrada "Desestimada" del historial (ver 8.3) |
| D-128 | El informe de una cotización queda guardado como un archivo de tipo `QUOTE_DOCUMENT`, asociado a la cotización, con extensión `pdf` y uno por cada informe generado. No se sube ni se pide por `POST …/documents`: lo genera el backend. Lo ven `ERP` y `EC` por `/files`; el `JT` y los demás roles reciben `404 FILE_NOT_FOUND`. `POST /quotations/{quotationId}/report` sigue devolviendo la URL firmada del PDF. Suma un valor a `DocumentType` y concreta D-108 | Decidido por el desarrollador (18/12/2026): el esquema ya lo prevé (la tabla `quote_document` enlaza a `file`) y el contrato no lo nombraba. Para el Jefe de Taller no hay nada comercial |
| D-129 | Las vistas previas son decorativas. Un modelo 3D de más de 10 MB (10.485.760 bytes) lleva una miniatura genérica, y un archivo que no entra en los límites de la conversión queda en `NO_PREVIEW` | Definido por el equipo (23/12/2026): la conversión no puede llevarse la mitad de los recursos de la instancia (ADR-026) |
| D-130 | El envío del informe es `POST /quotations/{quotationId}/send-document`, con su consulta de opciones. Genera el PDF y lo envía en la misma operación; no recibe un informe generado antes | Nombre definido por el desarrollador (30/12/2026). DTC-9: se envía con los datos vigentes. El destinatario no se manda: sale del encargado |
| D-131 | Un envío que falla queda registrado (`FAILED`) y la respuesta es `502 DOCUMENT_SEND_FAILED` con el registro en `documentSend`. Si falla el PDF, no se registra nada | DTC-9 escenario 9 y el prototipo V5.0, que muestra los fallidos en "Envíos del informe". Un `201` con un envío fallido haría creer que se envió |
| D-132 | Un teléfono es válido para WhatsApp si tiene entre 8 y 15 dígitos. No hay un dato "tiene WhatsApp": si el número no lo tiene, el envío falla | DTC-9 escenario 7. El prototipo lo simula con una marca del encargado que sigue "A futuro" |
| D-133 | Cada material cotizado admite **una** compra; lo que haga falta después es una compra adicional. La cotizada puede cambiar de material, proveedor, presentación, unidad y cantidad | DTC-12 escenarios 1, 4, 5 y 12, y el prototipo. Permite saber sin ambigüedad cuándo está todo comprado |
| D-134 | La compra adicional y la corrección de una compra se admiten en los cuatro estados anteriores a `FINISHED` | CU-25 A7 y DTC-12 escenario 14. El prototipo no ofrece la adicional en `PENDING_MATERIAL_PURCHASE` ni muestra las compras en `PENDING_CONSTRUCTION` (DOC-72) |
| D-135 | La unidad de la compra es un enumerado propio, `PurchaseUnit` (kg, m, unidad, litro). Si difiere de la cotizada, el desvío de cantidad es `null`; el de importe se calcula igual | El prototipo V5.0 ofrece las cuatro. No hay conversión entre unidades hasta la calculadora de material (DTC-293) |
| D-136 | El `JT` ve importes en las compras y en la respuesta de la finalización; en el detalle de la OT, no. El importe del desvío de horas y el desvío total no los recibe nunca. El `ERP` ve los desvíos completos en el detalle. Amplía D-115 | DTC-16 escenarios 11 y 12, DTC-7 escenario 11, RN42 y el prototipo V5.0. Mostrarlos también en el detalle es de DTC-294 (DOC-69) |
| D-137 | El `JT` lee y registra proveedores y materiales y lee el tipo de cambio. Para empleados y tipos de proceso tiene `GET /employees/names` y `GET /process-types/names`, sin datos personales ni precios. Resuelve P-08 | DTC-12 escenarios 8 y 9, DTC-16 escenario 2 y DTC-21 escenario 2; `Matriz de permisos.md` (CU-33 y CU-37). RN42: el precio hora es del nivel (c) |
| D-138 | Lo que cambia en una OT sin ser un estado va en `events`, aparte de `history` | RN49 define el historial de estados y D-101 su forma; mezclarlos obligaría a campos nulos en los dos. El cliente arma una sola línea de tiempo |
| D-139 | La hoja de ruta se modifica con un `PUT` de la hoja completa; si dos usuarios la modifican a la vez, queda la última. La leen `JT`, `ERP` y `EC`. Completa D-104 | DTC-21 escenarios 8 y 17: todos los cambios juntos o ninguno. DTC-4 escenario 8: el `EC` la abre desde el historial de la pieza. Hay pocos Jefes de Taller, y los dos cambios quedan en `events` |
| D-140 | La finalización no recibe los litros de pintura ni los repuestos utilizados. Su costo y su cantidad reales salen de la contratación (CU-63); hasta entonces quedan pendientes | DTC-16 escenarios 10 y 19, CU-30 y RN40. El prototipo V5.0 los pide en la finalización (DOC-74) |
| D-141 | El avance de la finalización se guarda en el servidor, uno por OT, y solo se valida su forma | DTC-16 escenario 21: se retoma con lo cargado. Validar las reglas impediría guardar algo incompleto |
| D-142 | Un proceso no cotizado se valoriza con el precio hora en pesos vigente al finalizar; si la cotización es en dólares, se divide por el dólar **de la cotización** | DTC-16 escenarios 14 y 15, RNF11 ("respetando el dólar registrado al cotizar") y el prototipo V5.0. CU-30 (A9) pide el dólar actual (DOC-77) |
| D-143 | `costDeviation` del historial de la pieza trae el importe **y** el porcentaje. Resuelve P-11 y reemplaza a D-118 | RN40 lo define como importe y el prototipo muestra el porcentaje: con los dos, el cliente elige |
| D-144 | La entrega es un recurso propio, `POST /deliveries`, y no una subruta de la OT. Las OT de la misma fábrica se buscan con el filtro `factoryId` de `GET /work-orders` | DTC-23 escenarios 6 y 14: un remito incluye varias OT y se registra entero o no se registra. Con una subruta por OT serían varias peticiones, sin atomicidad |
| D-145 | La baja de una fábrica con OT entregadas sin facturar sigue sin advertencia en este sprint. Modifica D-122 | HU-61 escenario 3. Sin la facturación (CU-32), toda OT entregada estaría sin facturar: la advertencia saldría siempre |
| D-146 | `delayDays` se congela al pasar a `FINISHED`. Completa D-116 | DTC-16 escenario 22: la OT conserva la marca de demorada. Si siguiera contando, una OT terminada acumularía atraso |
| D-147 | La baja de un empleado es `DELETE` con el motivo en el cuerpo, como la de la fábrica (D-69). Desactiva su usuario y cierra sus sesiones en la misma operación. Las solicitudes asignadas no la impiden. "Único administrador" se verifica antes que "baja propia" | DTC-202 escenarios 1 a 5, 9 a 12 |
| D-148 | La cantidad realizada es de 1 como mínimo. Si no se hizo ninguna unidad, el trabajo no se finaliza: se cancela (CU-24) | DTC-16 escenario 6 y el prototipo, que la piden mayor a 0 |
| D-149 | Las operaciones sobre una OT usan un solo código, `WORK_ORDER_INVALID_STATUS`, con `currentStatus` | Son nueve operaciones con la misma respuesta del cliente: avisar y volver a pedir la OT. Un código por operación no agrega nada |
| D-150 | En el historial de la pieza: el `itemId` de una fila de componente es el del componente; un `drawing` con solo espacios o guiones es `400`; y se fija el orden de las piezas y de las cotizaciones | Asienta lo ya implementado (DOC-66), que el contrato del Sprint 4 no definía |
| D-151 | Un responsable dado de baja se acepta solo en el proceso donde ya estaba guardado, tanto al guardar el avance como al finalizar | DTC-202 escenarios 6 y 7: no se ofrece más, pero lo que hizo se conserva. Sin la regla en el avance, alcanzaba con guardarlo para saltearla |

### 8.2 Puntos abiertos

| ID   | Punto                                                                                                                                                                                                                                                                                        | Dónde impacta                                           |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| P-01 | Qué pasa al llegar al código interno `XXX-9999` de una fábrica (RN06, HU-14.1)                                                                                                                                                                                                               | Alta de ítem con `NEW_WITHOUT_DRAWING`                  |
| P-02 | De dónde sale la foto de una pieza sin plano (HU-14.1, escenario 11). Definido por el equipo: "después lo vemos"                                                                                                                                                                             | Recurso pieza, `GET …/parts/without-drawing`            |
| P-03 | El orden de `GET /suppliers` y `GET /categories` no lo fijan los tests                                                                                                                                                                                                                       | Listados del Sprint 1                                   |
| P-04 | Email del encargado: el prototipo lo pide obligatorio; HU-01 y lo implementado piden email o teléfono. Este contrato sigue lo implementado                                                                                                                                                   | `POST` y `PATCH` de encargados                          |
| P-05 | Proveedor con varios tipos: el prototipo y el modelo de dominio los admiten; lo implementado, uno (DOC-07)                                                                                                                                                                                   | `/suppliers`, selectores del ítem                       |
| P-06 | Validar las longitudes y los máximos propuestos en D-77 y los plazos de D-84 y D-87                                                                                                                                                                                                          | Validaciones de todo el Sprint 3                        |
| P-07 | Las fábricas que ya existen no tienen código: hay que asignárselo al migrar, porque es obligatorio y no se modifica                                                                                                                                                                          | Migración del esquema                                   |
| P-08 | **Resuelto** en el Sprint 5: el `JT` lee y registra proveedores y materiales (D-137) | `/suppliers`, `/materials` |
| P-09 | **Resuelto:** la cola y el conversor están en ADR-017, y las herramientas de cada formato en ADR-026 (Propuesta)                                                                                                                                                                             | Procesamiento de archivos ([3.15](#315-archivos-files)) |
| P-10 | **Resuelto:** SLDPRT no tiene conversor (ADR-017). Esos archivos quedan en `NO_PREVIEW` y solo se descargan                                                                                                                                                                                  | Vistas previas 3D                                       |
| P-11 | **Resuelto** en el Sprint 5: `costDeviation` trae el importe y el porcentaje (D-143) | `GET …/parts/history` |
| P-12 | Cómo se programan los controles diarios (un planificador dentro del backend o uno externo): es infraestructura nueva y requiere un ADR antes de implementarse | [Procesos programados](#procesos-programados) |
| P-13 | Historial de las solicitudes y cotizaciones anteriores al Sprint 4: qué se reconstruye al migrar (por ejemplo, el alta con `createdAt` y la emisión con `quotedAt`) | `history`, migración del esquema |
| P-14 | Los 7 días hábiles de validez propuesta son un valor fijo hasta la administración de parámetros (RNF15, CU-66). El aviso de ofertas vencidas ya no tiene días (D-100) | D-61 |
| P-15 | Formato del número de orden de trabajo (`OT-0031`, del prototipo): confirmarlo con el cliente | `code` de la OT |
| P-16 | Resuelto en la documentación: los escenarios 18 y 19 de CU-67 pasan a la historia sin "a confirmar", y el 19 sin días de gracia (D-117). El cotejo de la tarea DTC-252 de Jira sigue pendiente | `assigneeId`, `expiredOffersWarning` |
| P-17 | Proveedor de correo y de WhatsApp (ADR-007 y ADR-008) y su presupuesto. Hasta que estén, el canal sale con `available` en `false`. Falta definir también cómo se completa un teléfono cargado sin código de país antes de enviarlo | `…/send-document` |
| P-18 | La contratación de tercerizados, pintura y repuestos (CU-63) no tiene sprint: hasta que exista, sus desvíos quedan pendientes y el total, parcial. Con ella llega el recálculo de una OT ya finalizada (DTC-16, escenario 20) (DOC-75) | `deviations`, `pendingContracts` |
| P-19 | Si la entrega se limita a la cantidad realizada cuando es menor que la pedida, y cómo se cierra esa OT (DOC-71). Hoy el tope es la pedida | `POST /deliveries` |
| P-20 | Si la hoja de ruta impresa lleva un espacio para el material utilizado (DOC-70). Hoy no lo lleva | `POST …/route-sheet/document` |
| P-21 | Un material cotizado que no se compra, porque sale de stock o lo provee el cliente (CU-25): hoy la OT no avanza hasta que se registre su compra, con un precio mayor a 0 | `POST …/material-purchases` |
| P-22 | Qué material lleva la hoja de ruta impresa si se compró uno distinto del cotizado. Hoy, el cotizado, como en el prototipo V5.0; DTC-14 (escenario 6) dice solo "material" | `POST …/route-sheet/document` |

Los puntos abiertos del Sprint 2 se cerraron el 15/10/2026 con las decisiones
D-44, D-48, D-49 y D-50.

### 8.3 Visto en el prototipo y fuera de este contrato

Estos elementos del prototipo V5.0 **no tienen endpoint ni campo** en esta
versión:

- **Solicitudes:** "Modificar" para el ERP (CU-68, "A futuro").
- **Cotización:** "Modificar" una cotización emitida (CU-18) y recotizar una vencida
  (CU-64).
- **Órdenes de trabajo:** registrar la contratación de tercerizados, pintura y
  repuestos (CU-63), cancelar (CU-24), registrar la facturación (CU-32) y ver los
  movimientos de compras y contrataciones (DTC-294).
- **Finalización:** los litros de pintura y los repuestos utilizados (D-140).
- **Compra de material:** la calculadora de material (CU-69, DTC-293), "a futuro".
- **Selector de materiales del ítem:** "Editar" un material del catálogo
  (CU-38, D-64).
- **Fábricas:** "+ Nuevo rubro" dentro del formulario de la fábrica, "A futuro".
- **Encargados:** "Este número tiene WhatsApp" y "Observaciones", "A futuro"
  (D-132).
- **Usuarios:** "Modificar" y "Dar de baja", "A futuro" (CU-06 y CU-08). Un usuario
  solo se desactiva con la baja de su empleado.
- **Detalle de la solicitud:** en la entrada "Desestimada" del historial, "Se
  eliminaron los borradores …" después del motivo (D-127).
- **Visor 3D del prototipo:** dibuja un modelo de ejemplo y genera los planos en el
  navegador. En el sistema real, las vistas las prepara el backend
  ([3.15](#315-archivos-files)).
- **Barra "Prototipo":** la fecha fija, "Avanzar un día" y las simulaciones de fallas
  son de la demostración, no funciones del sistema.

Al revés, el contrato suma o admite algo que el prototipo V5.0 no muestra:

- "Plano y archivos" de la OT trae también los archivos de los componentes (D-123).
- La compra adicional en `PENDING_MATERIAL_PURCHASE` y las compras en
  `PENDING_CONSTRUCTION` (D-134).
- `convertedTotal` y los importes cotizados de los materiales, que el `ERP` puede
  consultar en las compras.

Lo que el contrato del Sprint 4 dejaba afuera y este incorpora: el envío del informe
(CU-21), la compra y la recepción de material (CU-25 y CU-26), la hoja de ruta
(CU-27 y CU-28), la finalización con sus desvíos (CU-30), la entrega (CU-31) y la
modificación y la baja de empleados (CU-46 y CU-48).

### 8.4 Impacto sobre lo ya implementado

**Nada rompe** a un cliente del Sprint 4 (§7). Lo que hay que construir:

**Backend**

- **Esquema** (la migración la genera y la aplica el desarrollador): compras de
  material; recepción; hoja de ruta con sus procesos, su ejecución, su cierre y su
  avance; material utilizado; desvíos o los datos para calcularlos (costo hora
  cotizado, precio hora al finalizar); entregas y sus OT, con el número de remito
  único; historial de modificaciones de la OT; envíos del informe; motivo, fecha y
  responsable de la baja del empleado.
- **Subsistemas:** el dueño de cada tabla nueva se asigna con ADR-014 antes de
  implementar. La baja del empleado toca además el usuario y sus sesiones, y la
  consulta de sus solicitudes abiertas cruza a cotizaciones.
- **Transiciones de la OT:** con control de concurrencia, para que dos usuarios no
  registren dos veces la misma operación ni entreguen de más.
- **Servicios externos:** correo y WhatsApp (ADR-007, ADR-008; P-17), con un corte
  interno que permita responder en 30 segundos y sin una transacción abierta.
- **PDF:** plantilla de la hoja de ruta, en blanco y completada.
- **Cálculos:** los desvíos en componentes con pruebas unitarias (RNF16), con los
  ejemplos de DTC-16 como casos.
- **Autorización por campo:** los tests verifican que para el `JT` no existan las
  claves reservadas en `deviations` ni en `events`.
- **Roles:** `JT` en proveedores, materiales y tipo de cambio.

**Frontend**

- Pantallas nuevas: compras, recepción, inicio de la construcción, hoja de ruta,
  finalización, entrega, envío del informe y modificación y baja de empleados.
- Cambios: el detalle de la OT con hoja de ruta, compras, entregas, desvíos y una
  sola línea de tiempo; el detalle de la cotización con "Envíos del informe"; el
  historial de la pieza con el desvío y la hoja de ruta.

**Documentación**

- **Inconsistencias:** registradas en
  `docs/seguimiento/inconsistencias-documentales.md` (DOC-69 a DOC-77).
- **Glosario:** `MaterialPurchase`, `RouteSheet`, `RouteProcess`, `Delivery`,
  `deliveryNoteNumber`, `deviation`, `documentSend`.

#### Impacto del Sprint 4 (historial)

Lo que sigue es la sección 8.4 del contrato del Sprint 4, sin cambios.

**Nada rompe** a un cliente del Sprint 3 (§7). Lo que hay que construir:

**Backend**

- **Esquema** (la migración la genera y la aplica el desarrollador; DTC-260):
    - ítem con **padre** (el ítem que lo contiene), `quantity_per_assembly` y los
      costos propio y de componentes; cantidad y plazo solo en el primer nivel;
      precio pactado y adjudicación en el primer nivel;
    - **orden de compra** (tipo, número, fecha, documento, observaciones, total,
      usuario, fecha y hora), una por cotización;
    - **orden de trabajo** (número correlativo, estado, ítem, cantidad, entrega
      pactada, marca de demora con su fecha, motivo de cancelación), con su
      contador;
    - **historial de estados** de solicitud, cotización y orden de trabajo (RN49),
      con actor usuario o sistema y motivo; `status_scope_enum` suma el área de
      las órdenes de trabajo (ADR-016);
    - la fecha de desestimación de la solicitud pasa de fecha a fecha y hora, y
      la solicitud guarda los números de los borradores eliminados;
    - `document_type_enum` suma `PURCHASE_ORDER` y `QUOTE_DOCUMENT`; el documento de
      la orden de compra es un `file` de la cotización (`entity_type` `QUOTE`, que
      ya existe) y el informe de la cotización también es un `file` (D-128).
- **Subsistemas:** las tablas de orden de compra, orden de trabajo e historial se
  asignan con ADR-014 antes de implementar; la frontera entre `quoting` y
  `work-orders` y la creación de la OT al adjudicar están pendientes (DA-01 y
  DA-02 de `docs/arquitectura/backend.md`).
- **Controles diarios:** un planificador (ADR previo, P-12) y dos casos de uso
  idempotentes, con recuperación de días omitidos y fallas aisladas.
- **Informe:** integración con el servicio de PDF, plantilla con el formato de
  Tornería Castro y guardado en S3 con URL firmada, nunca con una transacción
  abierta. El servicio de PDF está planificado en ADR-004 pero todavía no existe
  en el repositorio (DOC-35), y ADR-004 prevé plantillas por cliente mientras
  RN30 pide un formato único (DOC-03): hay que resolver las dos cosas antes de
  implementar CU-20.
- **Cálculos:** el costo recursivo de los conjuntos (RN24, RN46) y la entrega
  pactada en días hábiles, en componentes con pruebas unitarias (RNF16), con los
  ejemplos de DTC-230 y DTC-10 como casos.
- **Autorización por campo:** la orden de trabajo no tiene campos económicos; los
  tests verifican que no existan claves de precio en `/work-orders`, ni para el
  `JT` ni para el `ERP` (`07-matriz-rbac.md` §2.2).
- **Lectura de archivos del `JT`:** el acceso a `/files` depende de que el
  archivo esté vinculado a un ítem con orden de trabajo o a uno de sus
  componentes, en cualquier nivel (D-123).
- **Fábricas:** la baja se bloquea también por órdenes de trabajo en curso
  (D-122).

**Frontend**

- Pantallas nuevas: menú "Taller" con el listado y el detalle de las órdenes de
  trabajo; registrar orden de compra; historial de la pieza; informe con su
  vista previa; desestimar.
- Cambios: listado de solicitudes con "Sólo las asignadas a mí" y "Ofertas
  vencidas"; detalles de solicitud y cotización con historial, orden de compra y
  órdenes de trabajo; carga del ítem con el paso "Componentes" y la precarga
  desde una cotización base.

**Documentación**

- **Historias:** las del Sprint 4 están en
  `docs/dominio/historias-de-usuario/sprint4/` (cargadas el 15/12/2026, copia de
  la descripción de cada tarea de Jira). DTC-3 sigue en
  `sprint3/hu-15-consultar-cotizaciones.md`, sin cambios.
- **Inconsistencias:** registradas en
  `docs/seguimiento/inconsistencias-documentales.md`.
- **Glosario:** `WorkOrder`, `PurchaseOrder`, `quantityPerAssembly`,
  `effectiveQuantity`, `agreedUnitPrice`, `plannedSteps`, `HistoryActor`.

#### Impacto del Sprint 3 (historial)

Lo que sigue es la sección 8.4 del contrato del Sprint 3, sin cambios.

**Lo que rompe.** `POST /factories` exige `code` (D-68): backend, tests y
frontend de fábricas tienen que salir juntos, y las fábricas existentes
necesitan un código al migrar (P-07).

**Backend**

- **Esquema** (la migración la genera y la aplica el desarrollador): código y
  condición de pago de la fábrica; solicitudes con su contador correlativo;
  documentos (la tabla `file`, con sus FK polimórficas validadas en la
  aplicación); cotizaciones con su contador por solicitud; ítems y sus
  componentes (material, procesos propios, tercerizados, pintura, repuestos y
  descuento); piezas con su contador de código interno por fábrica; vínculo
  ítem–documento; condiciones comerciales; motivo de cierre de sesión
  `PASSWORD_CHANGED`.
- **Subsistemas:** el dueño de cada tabla nueva se decide con ADR-014 antes de
  implementar; si hace falta un subsistema nuevo, se propone primero.
- **Fábricas y encargados:** código, condición de pago, CUIT opcional y
  modificable, unicidad del CUIT entre todas, baja con `DELETE`, motivo opcional
  y bloqueo por cotizaciones, baja en cascada, reactivación automática al
  registrar el CUIT de una fábrica dada de baja, filtros de los listados,
  `activeManagerCount`, resumen `factory` en `GET /managers` y lectura para `EC`.
- **Archivos:** URLs firmadas de subida y de lectura de S3; verificación de la
  subida al confirmar; worker que genera miniaturas y vistas web (con su cola y
  sus conversores, que requieren un ADR, P-09); limpieza de las subidas sin
  confirmar a las 24 horas; tabla de auditoría de descargas. En el bucket: CORS para el
  origen del frontend y `Range` habilitado. La API no recibe archivos, así que
  nginx no necesita un límite de cuerpo grande.
- **Cálculos:** costos, precios, descuentos, seña y días hábiles en componentes
  independientes con pruebas unitarias (RNF16), con los ejemplos de las HU como
  casos.
- **Autorización por campo:** el detalle de la cotización arma la respuesta según
  el rol (D-65); los tests verifican que las claves del desglose no existan para
  el `ERP` (`07-matriz-rbac.md` §4).
- **Errores pendientes del Sprint 2:** proveedores todavía responde con el formato
  anterior (`message` como lista, `field` y `value` en los `409`, sin `code`,
  `path` ni `timestamp`); los tests de `backend/test/modules/supplier/` lo
  verifican así (D-78).

**Frontend**

- Visores con import dinámico: pdf.js para 2D y three.js (`GLTFLoader`,
  `DRACOLoader`, `OrbitControls`) para 3D, liberando sus recursos al cerrar la
  ventana. Subida directa a S3 y consulta periódica de los archivos en
  `PROCESSING`.
- Pantallas nuevas: solicitudes (listado, alta con archivos, detalle),
  cotizaciones (consulta con filtros, datos generales, borrador, detalle), carga
  guiada del ítem, condiciones comerciales y cambio de contraseña.
- Fábricas y encargados: código, condición de pago, "Incluir dadas de baja",
  baja en cascada con motivo opcional y reactivación al registrar de nuevo la fábrica.
- Vista previa de precios con las fórmulas de [3.13](#cálculo-de-costos-y-precios).

**Documentación**

- **OpenAPI:** sumar lo del Sprint 3 y corregir lo que este contrato fija del
  Sprint 1.
- **Glosario:** `QuotationRequest`, `Quotation`, `QuotationItem`, `Part`,
  `Document`, `FileCategory`, `PreviewStatus`, `PartMode`, `paymentTerms`, `code` de fábrica, `internalCode`.
- **Inconsistencias:** registradas en
  `docs/seguimiento/inconsistencias-documentales.md`.

#### Impacto del Sprint 2 (historial)

Lo que sigue es la sección 8.4 del contrato del Sprint 2, sin cambios.

**Lo que rompe.** Todo el Sprint 1 pasa a exigir sesión (D-40): sin
`Authorization`, sus endpoints responden `401`. Backend y frontend tienen que
incorporar la autenticación a la vez.

**Backend**

- **Módulos nuevos:** autenticación y sesiones, empleados, usuarios, tipos de
  proceso (con su historial), tipo de cambio y materiales.
- **Esquema:** tablas de empleados, usuarios con sus roles, sesiones, tipos de
  proceso, historial de tipos de proceso y materiales. El usuario guarda el hash
  de la contraseña; los intentos fallidos y su bloqueo temporal van en una tabla
  aparte (`login_attempt`). La sesión guarda
  su vencimiento a 7 días, la última actividad y el hash del refresh token
  vigente (y del anterior, para el margen de 30 segundos de D-47).
- **Autenticación global:** un guard que valide el `accessToken` (firma y
  15 minutos) y la sesión en cada petición, renueve la actividad y deje pasar
  solo los endpoints de `/auth`.
- **Cookies:** leer la cookie `refresh_token` en `/auth/refresh` y
  `/auth/logout` (por ejemplo, con `cookie-parser`), emitirla al ingresar y al
  renovar, y borrarla al cerrar. Los tres tiempos (15 minutos, 30 minutos y
  7 días) y el secreto de firma van como configuración en `jwt.config.ts`.
- **Autorización:** un guard de roles con "al menos uno de", aplicado también a
  los controladores del Sprint 1 (`suppliers`, `categories`, `factories`,
  `managers`).
- **Errores:** `AllExceptionsFilter` y los filtros de cada módulo agregan `code`;
  el de proveedores pasa su `field` de los `409` a `details`. Sumar `422`, `423` y
  `502` a `STATUS_NAMES`.
- **Tipo de cambio:** el adaptador a la API externa gratuita (D-48), con el último
  valor conservado.
- **Datos iniciales:** al menos un usuario `AS` en `prisma/seed.ts`, porque sin él
  nadie puede crear el resto.

**Frontend**

- **Cliente HTTP:** `shared/api/http.ts` ya envía `Authorization`, pero
  `getToken()` devuelve `null`; tiene que devolver el `accessToken`, guardado en
  memoria. El interceptor de respuestas, ante `401 ACCESS_TOKEN_EXPIRED`, llama
  una sola vez a `POST /auth/refresh` y repite las peticiones pendientes; ante
  `SESSION_EXPIRED` o `UNAUTHENTICATED`, manda al ingreso. `ApiError` tiene que
  leer `code` y `details` (hoy lee `message` y `field`).
- **Arranque:** al cargar la aplicación, llamar a `POST /auth/refresh` para
  recuperar la sesión antes de decidir si se muestra el ingreso.
- **Roles:** `domain/roles.ts` tiene exactamente los seis roles del contrato
  (D-11) y la matriz por recurso (`MODULE_ROLES`, `canAccess()`). Ya corregido:
  tenía un rol `A` ("Administrativo") que no existe.
- **Rutas:** guards por rol con los permisos de la matriz, pantalla de acceso
  denegado e inicio vacío para JT y ER.
- **Pantallas nuevas:** ingreso, Administración (empleados y usuarios), y en
  Gestión, materiales y tipos de proceso.

**Documentación**

- **OpenAPI:** hecho. `docs/openapi` suma el esquema `bearerAuth`, la cookie
  `refresh_token`, el campo `code` en `Error.yaml` y los recursos de este
  contrato, y describe el Sprint 1 tal como está implementado (encargados,
  restaurar rubros, baja de fábricas, listados paginados).
- **Glosario:** sumar `Employee`, `EmployeePosition`, `User`, `UserStatus`,
  `Role`, `Session`, `ProcessType`, `ProcessTypeHistory`, `ExchangeRate`,
  `Material`, `hourlyRateArs`, `hourlyRateUsd`, `exchangeRate`, `quality` y
  `lastAccessAt`.

---

## 9. Resumen por historia

| Jira | CU | Qué entra al contrato |
| ---- | -- | --------------------- |
| DTC-9 | 21 | `POST /quotations/{quotationId}/send-document` y sus opciones; `documentSends` en la cotización |
| DTC-12 | 25 | `GET`, `POST` y `PATCH …/material-purchases`; paso a `MATERIAL_ORDERED`; `JT` en proveedores, materiales y tipo de cambio |
| DTC-13 | 26 | `POST …/material-reception`; paso a `PENDING_CONSTRUCTION` |
| DTC-14 | 27 | `POST …/construction`, `GET …/route-sheet` y su PDF; paso a `IN_CONSTRUCTION` |
| DTC-21 | 28 | `PUT …/route-sheet`; `GET /process-types/names`; `events` |
| DTC-16 | 30 | `GET` y `POST …/completion`, avance guardado y desvíos según el rol; paso a `FINISHED`; `GET /employees/names`; `costDeviation` en el historial de la pieza |
| DTC-23 | 31 | `POST /deliveries`; cantidades entregada y pendiente; filtro `factoryId`; paso a `DELIVERED` |
| DTC-200 | 46 | `PATCH /employees/{employeeId}` |
| DTC-202 | 48 | `DELETE /employees/{employeeId}`; `deactivation` y `openAssignedRequests` en el detalle |

En números: **90 endpoints** (18 nuevos del Sprint 5 y 11 modificados), 27 enumerados
(8 nuevos), 80 filas en el catálogo de códigos de error (12 nuevas), ningún código
HTTP nuevo, 151 decisiones (D-130 a D-151 nuevas) y 22 puntos abiertos, de los que
P-08, P-09, P-10, P-11 y P-16 están resueltos (P-17 a P-22 nuevos).

### Resumen del Sprint 4 (historial)

Lo que sigue es la sección 9 del contrato del Sprint 4, sin cambios.

| Jira    | CU       | Qué entra al contrato                                                                                                                          |
| ------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| DTC-252 | 67       | `GET /quotation-requests` con `assigneeId` y `expiredOffersWarning`; detalle con historial, desestimación y acciones por rol                    |
| DTC-231 | 62       | `POST /quotation-requests/{requestId}/dismissal`: motivo, borradores y piezas eliminados, bloqueo por cotizaciones vigentes o adjudicadas       |
| DTC-230 | 14.2     | `ASSEMBLY` y `REPAIR` con `components` recursivos en el `POST` y el `PATCH` de ítems; cantidad efectiva y costo recursivo                      |
| DTC-4   | 16       | `GET /factories/{factoryId}/parts/history`                                                                                                     |
| DTC-5   | 17       | Precarga del cliente desde `GET /quotations/{quotationId}`; `active` en el material y los proveedores del ítem                                 |
| DTC-8   | 20       | `POST /quotations/{quotationId}/report` con el nivel de detalle y URL firmada                                                                  |
| DTC-10  | 23       | Documento de la orden de compra y `POST …/purchase-order`: adjudicación total o parcial, precio pactado y órdenes de trabajo                    |
| DTC-7   | 19       | `GET /work-orders` con filtros e indicadores; `GET /work-orders/{workOrderId}` sin datos económicos, con los archivos del ítem y de sus componentes |
| DTC-20  | 22       | Control diario de vencimiento, con historial y cierre de la solicitud                                                                          |
| DTC-15  | 29       | Control diario de trabajos demorados (`delayed`)                                                                                               |
| DTC-3   | 15       | Sin cambios de forma en la consulta; el detalle suma historial y adjudicación                                                                  |
| DTC-245 | 13, 14.1 | `JT` en `/files` (archivos del ítem de una OT y de sus componentes); documento de orden de compra (`PURCHASE_ORDER`; XLSX como `OTHER`)                                                           |

En números: **72 endpoints** (8 nuevos del Sprint 4), 19 enumerados (5 nuevos),
68 filas en el catálogo de códigos de error (8 nuevas; `FACTORY_HAS_ACTIVE_MANAGERS`
ya no se usa), ningún código HTTP nuevo, 127 decisiones (D-98 a D-127 nuevas) y
16 puntos abiertos (P-11 a P-16 nuevos).

### Resumen del Sprint 3 (historial)

Lo que sigue es la sección 9 del contrato del Sprint 3, sin cambios.

| Jira    | CU    | Qué entra al contrato                                                                                                                                                                                                                       |
| ------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DTC-2   | 13    | `POST /quotation-requests` sin cotización, con la documentación subida después a S3, con número correlativo; `GET /quotation-assignees`; listado y detalle; `/files` con subida directa a S3, vistas previas, impresión y descarga auditada |
| DTC-1   | 14    | `POST /quotations` en `DRAFT` con número `COT-n-m`, `PATCH` de datos generales, `DELETE` del borrador y `POST …/issue` con vencimiento en días hábiles                                                                                      |
| DTC-228 | 14.1  | Búsqueda de piezas por plano y sin plano; `POST`, `PATCH` y `DELETE` de ítems con la pieza, los componentes y el cálculo de costos y precios                                                                                                |
| DTC-229 | 14.3  | `PUT …/commercial-conditions`: condición de pago, descuento general y por ítem, seña y recálculo                                                                                                                                            |
| DTC-3   | 15    | `GET /quotations` con siete filtros y `GET /quotations/{quotationId}` según el rol; `GET /quotation-responsibles`                                                                                                                           |
| DTC-214 | 54    | `POST /auth/change-password`, que cierra las demás sesiones                                                                                                                                                                                 |
| —       | 58–61 | Fix de fábricas: código, condición de pago, CUIT opcional, baja en cascada, listado con dadas de baja, baja con `DELETE` y reactivación automática, lectura para `EC`                                                                       |

Además: el contrato describe los endpoints del Sprint 1 (D-54) y `GET /materials`
suma `search`.

En números: **65 endpoints** (25 nuevos del Sprint 3), 14 enumerados (11 nuevos o
documentados en el Sprint 3), 57 códigos de error (21 nuevos, 1 que deja de
usarse), ningún código HTTP nuevo, 97 decisiones (D-54 a D-97 nuevas) y 10 puntos
abiertos.

### Resumen del Sprint 2 (historial)

| Jira    | CU  | Qué entró al contrato                                                                                                                                                                               |
| ------- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DTC-33  | 53  | `POST /auth/login` con bloqueo temporal al quinto fallo y `POST /auth/refresh`: `accessToken` de 15 minutos, refresh token de 7 días, 30 minutos de inactividad y control de roles en cada petición |
| DTC-32  | 52  | `POST /auth/logout`, que invalida la sesión en el servidor                                                                                                                                          |
| DTC-28  | 45  | `POST /employees`, con puesto y DNI único                                                                                                                                                           |
| DTC-201 | 47  | `GET /employees` con búsqueda, inactivos y "tiene usuario"; `GET /employees/{employeeId}`                                                                                                           |
| DTC-129 | 05  | `POST /users`, un usuario por empleado activo, nombre único y al menos un rol                                                                                                                       |
| DTC-131 | 07  | `GET /users` con búsqueda, filtro por rol e inactivos; `GET /users/{userId}`                                                                                                                        |
| DTC-203 | 09  | `POST /process-types` con los dos precios vinculados y `GET /exchange-rate`                                                                                                                         |
| DTC-204 | 10  | `PATCH /process-types/{processTypeId}` con historial de precios en dólares y `GET /process-types/{processTypeId}/history`                                                                           |
| DTC-205 | 11  | `GET /process-types` y `GET /process-types/{processTypeId}`                                                                                                                                         |
| DTC-116 | 37  | `POST /materials`, nombre y calidad únicos, y `GET /materials/names`                                                                                                                                |
| DTC-118 | 39  | `GET /materials` con filtro por material y búsqueda por calidad                                                                                                                                     |
