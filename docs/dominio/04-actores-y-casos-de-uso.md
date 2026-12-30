# 04 · Actores y casos de uso

> Fuente: Casos de Uso V1.5 (§1.1–1.5). Los diagramas de casos de uso son los del documento V1.5 (código Mermaid en `Workspace/Diagramas` y, los modificados en esa versión, en `Workspace/Diagramas V1.5`).

---

## 1. Actores

### 1.1 Catálogo

| Sigla | Actor | Tipo | Rol frente al sistema | Hereda de |
|---|---|---|---|---|
| US | **Usuario** | Persona (abstracto) | Cualquier persona autorizada. Se autentica, cambia su contraseña y cierra sesión. | — |
| JT | **Jefe de Taller** | Persona | Encargado de producción: coordina y supervisa la ejecución de las OT en el taller, el avance de la producción y el abastecimiento de materiales, servicios tercerizados, pintura y repuestos. Puede cambiar y dar de alta proveedores y registrar los costos reales de esas compras y contrataciones. Ve los precios de materiales, servicios tercerizados, pintura y repuestos, pero **no accede a la información comercial** (costo de la mano de obra propia, precios al cliente, descuentos, seña ni negociación con el cliente, RN42). | US |
| ERP | **Encargado de Recepción** | Persona | Contacto inicial con el cliente y gestión administrativa de la recepción y entrega de trabajos (solicitudes, OC, remitos, facturas) y de la **cancelación de trabajos** acordada con el cliente. Consulta las órdenes de trabajo para registrar su cancelación, entrega y facturación. Mantiene clientes, fábricas y rubros. El cliente es el encargado de una fábrica y, por extensión, también la fábrica (RN01). | US |
| ER | **Encargado de Reportes** | Persona | Obtiene información estadística y gerencial para el seguimiento de la empresa y la toma de decisiones. | US |
| AT | **Administrativo Técnico** | Persona | Mantiene la información técnica usada para planificar y ejecutar trabajos: catálogos de materiales, tipos de proceso y proveedores. | US |
| EC | **Encargado de Cotización** | Persona | Elabora y administra las cotizaciones: evalúa trabajos anteriores, calcula presupuestos y genera la documentación. **Hereda del AT**, por lo que durante una cotización puede dar de alta materiales, proveedores y tipos de proceso. | AT (→ US) |
| AS | **Administrador del Sistema** | Persona | Administra el sistema y la seguridad de acceso: empleados, cuentas de usuario y asignación de roles. | US |
| SC | **Servidor de Correo** | Sistema externo | Envía correos electrónicos (SMTP, RNF19). Actor secundario. | — |
| SM | **Servidor de Mensajería** | Sistema externo | Mensajería instantánea: API oficial de WhatsApp Business (RNF20). Actor secundario. | — |
| SCD | **Servicio de Cotización del Dólar** | Sistema externo | DolarAPI: provee el valor de los distintos tipos de dólar en Argentina. El sistema lo consulta para proponer el valor del dólar en las cotizaciones, mostrar el equivalente en dólares del precio hora de los tipos de proceso y convertir importes registrados en otra moneda (CU-65, RNF15). Actor secundario. | — |
| T | **Temporizador** | Tiempo | Dispara los casos de uso automáticos (procesos programados). | — |

### 1.2 Jerarquía de actores

```mermaid
flowchart BT
    JT[Jefe de Taller] --> US[Usuario]
    ERP[Encargado de Recepción] --> US
    ER[Encargado de Reportes] --> US
    AT[Administrativo Técnico] --> US
    AS[Administrador del Sistema] --> US
    EC[Encargado de Cotización] --> AT
```

> Los roles del sistema (RN44) son exactamente JT, ERP, ER, EC, AT y AS. Un usuario puede tener varios.

**Actores, generalización y casos de uso de sesión (V1.5):**

```mermaid
usecase-beta
direction TB
actor ERP("Encargado de Recepción")
actor EC("Encargado de Cotización")
actor AT("Administrativo Técnico")
actor JT("Jefe de Taller")
actor ER("Encargado de Reportes")
actor AS("Administrador del Sistema")
actor US("Usuario")
systemBoundary S["Actores y sesión"]
  U53("53. Iniciar Sesión")
  U52("52. Cerrar Sesión")
  U54("54. Cambiar Contraseña")
end
ERP --|> US
EC --|> AT
AT --|> US
JT --|> US
ER --|> US
AS --|> US
US --> U53
US --> U52
US --> U54
```

---

## 2. Catálogo de casos de uso

**Categoría:** E = esencial · S = soporte. **Tipo:** todos concretos, salvo CU-14.1, CU-14.2, CU-14.3 y CU-65, que son **abstractos**.

### 2.1 Clientes, fábricas y rubros — RF01, RF07

| CU | Nombre | Objetivo | AP | AS | Cat. |
|---|---|---|---|---|---|
| CU-01 | Registrar Cliente | Dar de alta un encargado cliente (nombre, apellido, teléfono, mail) asociado a su fábrica. | ERP | — | S (extiende CU-13) |
| CU-02 | Modificar Cliente | Actualizar los datos de un encargado cliente. | ERP | — | S |
| CU-03 | Consultar Cliente | Visualizar los encargados clientes registrados. | ERP | — | S |
| CU-04 | Registrar Baja de Cliente | Baja lógica de un encargado cliente. | ERP | — | S |
| CU-41 | Registrar Rubro | Registrar un nuevo rubro. | ERP | — | S |
| CU-42 | Modificar Rubro | Actualizar un rubro. | ERP | — | S |
| CU-43 | Consultar Rubro | Consultar los rubros registrados. | ERP | — | S |
| CU-44 | Registrar Baja de Rubro | Baja lógica de un rubro. | ERP | — | S |
| CU-58 | Registrar Fábrica | Registrar una fábrica cliente: nombre, código (3 caracteres alfanuméricos, único y no modificable), dirección, CUIT, condición de pago (texto, opcional) y rubro. Si el CUIT es el de una fábrica dada de baja, la reactiva. | ERP | — | S |
| CU-59 | Modificar Fábrica | Actualizar los datos de una fábrica, salvo su código, que no es modificable. | ERP | — | S |
| CU-60 | Consultar Fábricas | Visualizar las fábricas registradas. | ERP, EC | — | S |
| CU-61 | Registrar Baja de Fábrica | Baja lógica de una fábrica, con motivo opcional; da de baja también a sus encargados y se rechaza si tiene cotizaciones sin estado final. | ERP | — | S |

### 2.2 Usuarios, empleados, sesión y parámetros — RF02, RF04, RF12

| CU | Nombre | Objetivo | AP | AS | Cat. |
|---|---|---|---|---|---|
| CU-05 | Registrar Usuario | Crear el usuario de un empleado ya registrado, con nombre e id únicos y contraseña, asignándole uno o varios roles. | AS | — | S |
| CU-06 | Modificar Usuario | Actualizar los datos o roles de un usuario, incluido el restablecimiento de su contraseña. | AS | — | S |
| CU-07 | Consultar Usuario | Visualizar los usuarios y sus roles. | AS | — | S |
| CU-08 | Registrar Baja de Usuario | Baja lógica de un usuario. | AS | — | S |
| CU-45 | Registrar Empleado | Registrar nombre y apellido de un empleado, tenga o no usuario. | AS | — | S |
| CU-46 | Modificar Empleado | Actualizar los datos de un empleado. | AS | — | S |
| CU-47 | Consultar Empleados | Consultar los empleados registrados. | AS | — | S |
| CU-48 | Registrar Baja de Empleado | Baja lógica de un empleado; **si tiene usuario, se desactiva automáticamente** (RN44). | AS | — | S |
| CU-52 | Cerrar Sesión | Cerrar la sesión actual. | US | — | E |
| CU-53 | Iniciar Sesión | Iniciar sesión con nombre de usuario y contraseña. | US | — | E |
| CU-54 | Cambiar Contraseña | Cambiar la contraseña propia ingresando la actual y la nueva. | US | — | E |
| CU-66 | Modificar Parámetros del Sistema | Modificar el plazo de validez por defecto de las cotizaciones, los días para advertir sobre solicitudes con todas sus cotizaciones vencidas y el tipo de dólar de referencia. | AS | — | S |

### 2.3 Catálogos técnicos — RF03, RF05, RF06

| CU | Nombre | Objetivo | AP | AS | Cat. |
|---|---|---|---|---|---|
| CU-09 | Registrar Tipo de Proceso | Alta de una categoría de proceso con su costo por hora base en pesos y dólares. | AT | — | S (extiende CU-14.1) |
| CU-10 | Modificar Tipo de Proceso | Actualizar un tipo de proceso, incluida la variación de su precio hora en el tiempo. | AT | — | S |
| CU-11 | Consultar Tipo de Proceso | Visualizar los tipos de proceso. | AT | — | S |
| CU-12 | Registrar Baja de Tipo de Proceso | Baja lógica de un tipo de proceso. | AT | — | S |
| CU-33 | Registrar Proveedor | Alta de un proveedor de materiales o de servicios tercerizados. | AT, JT | — | S (extiende CU-14.1 y CU-25) |
| CU-34 | Modificar Proveedor | Actualizar un proveedor. | AT | — | S |
| CU-35 | Consultar Proveedor | Visualizar los proveedores. | AT | — | S |
| CU-36 | Registrar Baja de Proveedor | Baja lógica de un proveedor. | AT | — | S |
| CU-37 | Registrar Material | Registrar el nombre, la calidad y la densidad (kg/dm³, obligatoria) de un nuevo material para usar en cotizaciones y compras. | AT, JT | — | S (extiende CU-14.1) |
| CU-38 | Modificar Material | Actualizar los datos de un material, incluida su densidad, sin alterar las cotizaciones ni las compras ya registradas. | AT | — | S |
| CU-39 | Consultar Materiales | Consultar los materiales, con su calidad y su densidad. | AT | — | S |
| CU-40 | Registrar Baja de Material | Baja lógica de un material. | AT | — | S |
| CU-55 | Consultar Historial de Compras a Proveedores | Consultar las compras de material a proveedores (material, calidad, presentación con sus medidas, cantidad, precio unitario, fecha), filtrando por proveedor, material y fechas. | EC, JT | — | S (extiende CU-35) |
| CU-69 | Calcular Cantidad de Material | Calcular el peso del material necesario a partir de su presentación, sus medidas, el largo total y la densidad, desde el menú o durante la carga de un ítem de cotización o de una compra de material. | EC, JT | — | E (extiende CU-14.1 y CU-25) |

### 2.4 Solicitudes y cotización — RF08, RF09

| CU | Nombre | Objetivo | AP | AS | Cat. |
|---|---|---|---|---|---|
| CU-13 | Registrar Solicitud de Cotización | Registrar una solicitud recibida por mail o WhatsApp con fecha, descripción, cliente y su documentación, si la hay (PDF de la solicitud, planos, fotos de pieza patrón o diseños 3D), asignarle un número correlativo y asignarla al encargado de cotización seleccionado, dejándola en `Pendiente`. | ERP | — | E |
| CU-14 | Registrar Cotización | Crear una cotización de una solicitud cargando datos generales (validez y moneda, que queda fija); al confirmarlos se crea en `Borrador` con un número derivado del de la solicitud (`COT-123-1`). Cotizar cada ítem en secuencia, calcular su costo total (costos de lote y por unidad) y su precio unitario y total, y emitir la cotización. Incluye CU-14.1 y CU-14.3. | EC | SCD | E |
| CU-14.1 | Registrar Ítem de Cotización | Registrar un ítem —identificación, cantidad, plazo de entrega en días hábiles, material, procesos propios, procesos tercerizados, pintura y repuestos— calculando su costo total (costos de lote y por unidad) y su precio unitario y total. **Abstracto**, incluido por CU-14, CU-18 y CU-14.2. | EC | — | E |
| CU-14.2 | Registrar Componentes de Conjunto | Registrar los componentes de un ítem de tipo conjunto o reparación con su cantidad por conjunto, calculando su cantidad efectiva, en cualquier nivel de profundidad. **Abstracto**, extiende CU-14.1. | EC | — | E |
| CU-14.3 | Aplicar Condiciones Comerciales | Registrar la condición de pago de la cotización (sugerida a partir de la condición de pago de la fábrica y modificable), el descuento general y los descuentos por ítem (porcentuales y acumulables) y la seña, recalculando los precios. **Abstracto**, incluido por CU-14 y CU-18. | EC | — | E |
| CU-15 | Consultar Cotizaciones | Visualizar las cotizaciones, ordenadas por fecha de solicitud de la más reciente a la más antigua, filtrando por cliente, fábrica, nº de plano (incluido el código interno de las piezas sin plano), estado, responsable de la cotización (el usuario que la creó), descripción del trabajo de la solicitud e intervalo de fechas de solicitud, y abrir el detalle de una cotización, desde el que el EC puede retomar un borrador. | EC, ERP | — | E |
| CU-16 | Consultar Historial de Cotizaciones de una Pieza | Consultar por nº de plano las cotizaciones anteriores de todas sus revisiones y variantes, agrupadas por pieza, con fecha, adjudicación, dólar del momento, desvío y observaciones, con acceso a la hoja de ruta y al detalle. | EC | — | E (extiende CU-14.1) |
| CU-17 | Registrar Ítem a partir de Cotización Anterior | Durante la carga de un ítem, reutilizar la cotización anterior de una pieza (de la misma pieza o de otra revisión o variante del mismo número de plano), precargando material, procesos, tercerizados, pintura y repuestos modificables. El material se copia con su presentación, sus medidas y su largo total. Extiende al CU-14.1; la copia de una cotización completa vencida corresponde al CU-64, que lo incluye. | EC | — | E (extiende CU-16) |
| CU-18 | Modificar Cotización | Modificar una cotización en estado `Cotizado` y vigente —datos generales, ítems y condiciones comerciales—, registrando cada variación en el historial y, si el EC lo decide, re-emitiéndola con nueva fecha de emisión y de vencimiento. Se inicia desde el detalle de la cotización; las vencidas se recotizan con el CU-64 y los borradores se retoman con el CU-14. | EC | — | E |
| CU-20 | Generar Informe de Cotización | Generar el PDF con el formato de Tornería Castro: plazo de validez, condición de pago y, por ítem, descripción, cantidad, precio unitario, precio total y plazo de entrega. El EC elige el nivel de detalle entre opciones cerradas (componentes: no mostrar, descripción sin precio o con precio; descuentos: discriminados o incluidos), **sin informar nunca costos internos**. | EC | — | E (extiende CU-14) |
| CU-21 | Enviar Informe de Cotización | Enviar el informe al cliente por mail o WhatsApp. Por mail, el asunto —que propone el número de pedido de la solicitud o, si no lo tiene, el número de la cotización— y el mensaje pueden editarse; por WhatsApp se envía un mensaje predeterminado. Cada envío queda registrado en la cotización. | EC | SC, SM | E (extiende CU-20) |
| CU-22 | Verificar Validez de Oferta de Cotización | Diariamente, pasar a `Vencido` las cotizaciones `Cotizado` cuyo plazo de validez venció (habitualmente 7 días). Al vencer, la cotización pide a su solicitud que evalúe su cierre. | T | — | E |
| CU-62 | Registrar Desestimación de Solicitud de Cotización | Desde el detalle de una solicitud `Pendiente` o `EnCotizacion`, registrar que su demanda terminó sin trabajo, indicando el motivo, siempre que ninguna de sus cotizaciones esté adjudicada ni cotizada vigente; elimina sus borradores y deja la solicitud en `Desestimada`. | EC | — | E |
| CU-64 | Recotizar Cotización Vencida | Crear una nueva cotización de la misma solicitud a partir de una cotización vencida, copiando sus ítems (CU-17) y condiciones comerciales, vinculada a ella como antecedente, para que el EC actualice sus importes y la emita. | EC | SCD | E |
| CU-65 | Obtener Valor del Dólar | Obtener de DolarAPI el valor de venta del tipo de dólar de referencia parametrizado y entregarlo al caso de uso que lo requiere. Caso de uso abstracto. | — | SCD | E (abstracto) |
| CU-67 | Consultar Solicitudes de Cotización | Consultar las solicitudes de cotización, buscándolas por número, cliente, fábrica, número de pedido o descripción, y ver su detalle con su cliente, documentación y cotizaciones, desde el que se accede a las acciones que admite. | EC, ERP | — | E |
| CU-68 | Modificar Solicitud de Cotización | Modificar los datos y la documentación de una solicitud abierta y reasignarla a otro encargado de cotización. | ERP | — | E |

### 2.5 Trabajos adjudicados — RF10

| CU | Nombre | Objetivo | AP | AS | Cat. |
|---|---|---|---|---|---|
| CU-19 | Consultar Órdenes de Trabajo | Consultar las OT **en cualquier estado**, mostrando por defecto las que aún no fueron facturadas ni canceladas, filtrando por estado y descripción, y ver su detalle, que incluye los movimientos de compras y contrataciones y da acceso a las acciones que admite. El ERP las consulta para registrar su cancelación, entrega o facturación. El JT no ve el costo de la mano de obra ni el desvío económico total (RN42). | JT, ERP | — | E |
| CU-23 | Registrar Orden de Compra | Desde el detalle de una cotización `Cotizado` y vigente, registrar la aprobación total o parcial del presupuesto mediante la orden de compra (formal o informal), fijando el precio pactado de los ítems adjudicados (ajustable, con observaciones) y generando una OT por ítem en `PteCompraMaterial` o `PteConstruccion` según tenga material cotizado. La orden de compra es única y los ítems no adjudicados no pueden adjudicarse después. | ERP | — | E |
| CU-24 | Registrar Cancelación de Trabajo | Cancelar un trabajo adjudicado aún no finalizado, registrando el motivo. | ERP | — | E |
| CU-25 | Registrar Compra de Material | Registrar la compra de cada material cotizado de una OT, confirmando o cambiando proveedor, material, presentación, medidas y cantidad respecto de lo cotizado y registrando el precio real total; admite varias compras por OT y compras adicionales no cotizadas. La OT pasa a `MaterialPedido` cuando todos los materiales cotizados tienen su compra. Puede registrar un proveedor nuevo (CU-33) y calcular la cantidad (CU-69). | JT | SCD | E |
| CU-26 | Registrar Recepción de Material | Registrar la llegada del material, con su fecha de recepción. OT → `PteConstruccion`. | JT | — | E |
| CU-27 | Registrar Inicio de Construcción de Trabajo | Registrar el inicio de la construcción y generar la hoja de ruta con los procesos planificados, que pueden modificarse (cambios al historial). OT → `EnConstruccion`. | JT | — | E |
| CU-28 | Modificar Hoja de Ruta | Cambiar los procesos propios planificados (agregar, quitar, reordenar o cambiar su descripción y sus horas) y la observación inicial de un trabajo adjudicado sin modificar el precio, registrando los cambios en el historial. | JT | — | E |
| CU-29 | Validar Plazo de Entrega de Trabajo | Diariamente, marcar como demorados los trabajos no finalizados cuya fecha de entrega pactada pasó, sin cambiar su estado. | T | — | E |
| CU-30 | Registrar Finalización de Trabajo | Registrar la hoja de ruta completada (fecha, responsable, tiempos reales y observaciones de cada proceso; cantidad realizada, retrabajos y motivo del retraso) y la cantidad real de material, calculando los desvíos técnico y económico contra lo planificado. OT → `Finalizado`. | JT | SCD | E |
| CU-31 | Registrar Entrega de Trabajo | Registrar una entrega total o parcial de una o más OT de la misma fábrica, con su número de remito, fecha y cantidad entregada de cada OT; la OT pasa a `Entregado` cuando se entregó toda su cantidad. ⚠️ Pendiente de relevamiento con el cliente: si puede entregarse parte de la cantidad antes de terminar toda la orden. | ERP | — | E |
| CU-32 | Registrar Facturación de Trabajo | Registrar una facturación total o parcial de una o más OT de la misma fábrica, con su número de factura, fecha, importe neto, moneda y valor del dólar, y la cantidad facturada de cada OT (no mayor a la entregada); la OT pasa a `Facturado` cuando se facturó toda su cantidad. | ERP | SCD | E |
| CU-63 | Registrar Contratación de Servicios y Compra de Insumos | Registrar, para una OT, la contratación de servicios tercerizados y la compra de insumo de pintura y repuestos, confirmando o cambiando el proveedor cotizado y registrando el costo real, que queda en el historial y se usa en el cálculo del desvío (RN35, RN40). | JT | SCD | E |

### 2.6 Reportes y consultas gerenciales — RF09, RF11

| CU | Nombre | Objetivo | AP | AS | Cat. |
|---|---|---|---|---|---|
| CU-49 | Generar Reporte Mensual de Facturación por Fábrica | Total facturado a una fábrica cliente, reuniendo a todos sus encargados, en un mes, en la moneda que elige el usuario (pesos o dólares), convirtiendo el importe de cada factura con su valor del dólar. | ER | — | E |
| CU-50 | Generar Reporte Anual de Facturación por Rubro | Total facturado a las fábricas de un rubro en un año, en la moneda que elige el usuario (pesos o dólares), convirtiendo el importe de cada factura con su valor del dólar. | ER | — | E |
| CU-51 | Generar Estadísticas de Desvíos de Cotizaciones | Desvío promedio de las cotizaciones adjudicadas y entregadas, filtrando por mes, fábrica y encargado de cotización (responsable de la cotización). Compara lo real con lo cotizado: las horas de cada proceso valorizadas al costo hora cotizado, el material, los procesos tercerizados, la pintura y los repuestos (RN40). | ER | — | E |
| CU-56 | Consultar Trabajos Realizados | Consultar los trabajos ejecutados filtrando por fábrica, material y descripción, con acceso a cotización de origen, hoja de ruta y desvíos. | ER | — | E |
| CU-57 | Generar Estadística de Efectividad de Adjudicación de Presupuestos | Proporción de solicitudes concretadas sobre el total de solicitudes concretadas y desestimadas en el período, filtrando por período, fábrica y encargado de cotización asignado a la solicitud. | ER | — | E |

**Control:** 12 + 12 + 14 + 17 + 12 + 5 = **72 CU** (CU-01 a CU-69, más CU-14.1, CU-14.2 y CU-14.3).

---

## 3. Relaciones entre casos de uso

> Según las asociaciones de las descripciones de CU V1.5 y los diagramas por paquete (§4).

| Relación | CU origen | CU destino | Condición / punto de extensión |
|---|---|---|---|
| `«include»` | CU-14 Registrar Cotización | CU-14.1 Registrar Ítem de Cotización | Paso 9: por cada ítem |
| `«include»` | CU-14 Registrar Cotización | CU-14.3 Aplicar Condiciones Comerciales | Paso 12 |
| `«include»` | CU-14 Registrar Cotización | CU-65 Obtener Valor del Dólar | Paso 2 (A12: valor no disponible) |
| `«include»` | CU-18 Modificar Cotización | CU-14.1 Registrar Ítem de Cotización | Modificación de un ítem |
| `«include»` | CU-18 Modificar Cotización | CU-14.3 Aplicar Condiciones Comerciales | Modificación de las condiciones comerciales |
| `«include»` | CU-18 Modificar Cotización | CU-20 Generar Informe de Cotización | Re-emisión de la cotización |
| `«include»` | CU-14.2 Registrar Componentes de Conjunto | CU-14.1 Registrar Ítem de Cotización | Paso 6: por cada componente |
| `«extend»` | CU-14.2 Registrar Componentes de Conjunto | CU-14.1 Registrar Ítem de Cotización | Paso 7: ítem de tipo conjunto o reparación (A1) |
| `«include»` | CU-64 Recotizar Cotización Vencida | CU-17 Registrar Ítem a partir de Cotización Anterior | Paso 6: copia de cada ítem |
| `«include»` | CU-64 Recotizar Cotización Vencida | CU-65 Obtener Valor del Dólar | Paso 2 (A1: valor no disponible) |
| `«include»` | CU-64 Recotizar Cotización Vencida | CU-14 Registrar Cotización | Paso 8: continúa desde el paso 7 de CU-14 |
| `«extend»` | CU-64 Recotizar Cotización Vencida | CU-18 Modificar Cotización | Cotización vencida (A1 del CU-18) |
| `«extend»` | CU-64 Recotizar Cotización Vencida | CU-15 Consultar Cotizaciones | Detalle de una cotización vencida |
| `«extend»` | CU-23 Registrar Orden de Compra | CU-15 Consultar Cotizaciones | Desde el detalle de una cotización `Cotizado` y vigente |
| `«extend»` | CU-13, CU-14 y CU-15 | CU-67 Consultar Solicitudes de Cotización | Acciones desde la consulta o el detalle de una solicitud |
| `«extend»` | CU-58 Registrar Fábrica | CU-13 Registrar Solicitud | La fábrica del cliente solicitante no está registrada (A4) |
| `«extend»` | CU-01 Registrar Cliente | CU-13 Registrar Solicitud | El encargado cliente solicitante no está registrado (A4) |
| `«extend»` | CU-68 Modificar Solicitud de Cotización | CU-67 Consultar Solicitudes de Cotización | Desde el detalle de una solicitud abierta |
| `«extend»` | CU-62 Registrar Desestimación de Solicitud | CU-67 Consultar Solicitudes de Cotización | Desde el detalle de una solicitud `Pendiente` o `EnCotizacion` |
| `«extend»` | CU-16 Consultar Historial de una Pieza | CU-14.1 Registrar Ítem de Cotización | El EC elige la opción «Consultar historial» (A5) |
| `«extend»` | CU-17 Registrar Ítem a partir de Cotización Anterior | CU-14.1 Registrar Ítem de Cotización | El EC elige usar una cotización anterior como base (A5) |
| `«extend»` | CU-37 Registrar Material | CU-14.1 Registrar Ítem de Cotización | Paso 7: material inexistente (A6) |
| `«extend»` | CU-09 Registrar Tipo de Proceso | CU-14.1 Registrar Ítem de Cotización | Paso 10: tipo de proceso inexistente (A8) |
| `«extend»` | CU-33 Registrar Proveedor | CU-14.1 Registrar Ítem de Cotización | Pasos 7, 13, 15 y 17: proveedor inexistente (A7) |
| `«extend»` | CU-69 Calcular Cantidad de Material | CU-14.1 Registrar Ítem de Cotización | Paso 7: calcular la cantidad de material (A21) |
| `«extend»` | CU-69 Calcular Cantidad de Material | CU-25 Registrar Compra de Material | Paso 5: calcular la cantidad (A10) |
| `«extend»` | CU-33 Registrar Proveedor | CU-25 Registrar Compra de Material | Proveedor nuevo al comprar el material |
| `«extend»` | CU-37 Registrar Material | CU-25 Registrar Compra de Material | Material inexistente al comprar |
| `«extend»` | CU-33 Registrar Proveedor | CU-63 Registrar Contratación de Servicios y Compra de Insumos | Proveedor nuevo al contratar |
| `«extend»` | CU-25 Registrar Compra de Material | CU-30 Registrar Finalización de Trabajo | Compras no cotizadas registradas al finalizar |
| `«extend»` | CU-63 Registrar Contratación de Servicios y Compra de Insumos | CU-30 Registrar Finalización de Trabajo | Costos reales registrados al finalizar |
| `«extend»` | CU-24, 25, 26, 27, 28, 30, 31, 32 y 63 | CU-19 Consultar Órdenes de Trabajo | Acciones desde el detalle de la OT, según su estado y el rol |
| `«extend»` | CU-25 Registrar Compra de Material | CU-26 Registrar Recepción de Material | El material recibido difiere del comprado (A2) |
| `«extend»` | CU-28 Modificar Hoja de Ruta | CU-27 Registrar Inicio de Construcción | Modificar antes de imprimir (A3) |
| `«include»` | CU-32 Registrar Facturación de Trabajo | CU-65 Obtener Valor del Dólar | Paso 2 (A1: valor no disponible) |
| `«extend»` | CU-65 Obtener Valor del Dólar | CU-18, CU-25, CU-30, CU-63 | Conversión de importes en otra moneda; valor propuesto modificable |
| `«include»` | CU-09, CU-10 y CU-11 (Tipo de Proceso) | CU-65 Obtener Valor del Dólar | Equivalente en dólares del precio hora (RN18) |
| `«extend»` | CU-20 Generar Informe | CU-14 Registrar Cotización | Paso 15: el EC elige generar el informe (A11) |
| `«extend»` | CU-21 Enviar Informe | CU-20 Generar Informe | El EC elige enviar el informe generado |
| `«extend»` | CU-55 Historial de Compras a Proveedores | CU-35 Consultar Proveedor | Consulta del historial desde el proveedor |

> CU-18, ante una cotización vencida, no la modifica: se recotiza con el CU-64, que genera una nueva cotización de la misma solicitud con el mismo mecanismo de precarga del CU-17. Las transiciones se inician desde el detalle de la entidad, con opciones que solo se ofrecen en los estados admitidos (CU-18, 23 a 28, 30 a 32, 62, 63, 64 y 68).

---

## 4. Diagramas de casos de uso (Mermaid)

> Diagramas de la V1.5, generados en Mermaid (`usecase-beta`) y divididos por paquete; código fuente en `Workspace/Diagramas/*.mmd` y `Workspace/Diagramas V1.5/*.mmd`. Actores a los lados del límite del sistema; `..>:include` = inclusión (de la base hacia el incluido); `..>:extend` = extensión (de la extensión hacia la base); `--|>` = generalización.

### Vista de casos de uso esenciales

### 4.1 Solicitudes de cotización

```mermaid
usecase-beta
direction LR
actor ERP("Encargado de Recepción")
actor EC("Encargado de Cotización")
systemBoundary S["Casos de uso esenciales · Solicitudes de cotización"]
  U1("1. Registrar Cliente")
  U58("58. Registrar Fábrica")
  U13("13. Registrar Solicitud de Cotización")
  U67("67. Consultar Solicitudes de Cotización")
  U68("68. Modificar Solicitud de Cotización")
  U62("62. Registrar Desestimación de Solicitud")
  U15("15. Consultar Cotizaciones")
  U14("14. Registrar Cotización")
end
ERP --> U13
ERP --> U67
ERP --> U68
ERP --> U15
EC --> U67
EC --> U62
EC --> U15
EC --> U14
U1 ..>:extend U13
U58 ..>:extend U13
U68 ..>:extend U67
U62 ..>:extend U67
U13 ..>:extend U67
U14 ..>:extend U67
U15 ..>:extend U67
```

### 4.2 Cotizaciones

```mermaid
usecase-beta
direction LR
actor EC("Encargado de Cotización")
actor AT("Administrativo Técnico")
actor T("Temporizador")
systemBoundary S["Casos de uso esenciales · Cotizaciones"]
  U14("14. Registrar Cotización")
  U141("14.1 Registrar Ítem de Cotización")
  U142("14.2 Registrar Componentes de Conjunto")
  U143("14.3 Aplicar Condiciones Comerciales")
  U16("16. Consultar Historial de Cotizaciones de una Pieza")
  U17("17. Registrar Ítem a partir de Cotización Anterior")
  U15("15. Consultar Cotizaciones")
  U18("18. Modificar Cotización")
  U64("64. Recotizar Cotización Vencida")
  U20("20. Generar Informe de Cotización")
  U21("21. Enviar Informe de Cotización")
  U22("22. Verificar Validez de Oferta de Cotización")
  U65("65. Obtener Valor del Dólar")
  U9("9. Registrar Tipo de Proceso")
  U33("33. Registrar Proveedor")
  U37("37. Registrar Material")
  U69("69. Calcular Cantidad de Material")
end
actor SC("Servidor de Correo")
actor SM("Servidor de Mensajería")
actor SCD("Servicio de Cotización del Dólar")
EC --> U14
EC --> U16
EC --> U18
EC --> U64
EC --> U20
EC --> U21
EC --> U69
EC --|> AT
T --> U22
U14 ..>:include U141
U14 ..>:include U143
U14 ..>:include U65
U142 ..>:extend U141
U142 ..>:include U141
U16 ..>:extend U141
U17 ..>:extend U141
U9 ..>:extend U141
U33 ..>:extend U141
U37 ..>:extend U141
U69 ..>:extend U141
U18 ..>:include U141
U18 ..>:include U143
U18 ..>:include U20
U64 ..>:extend U18
U64 ..>:include U17
U64 ..>:include U65
U64 ..>:include U14
U64 ..>:extend U15
U65 ..>:extend U18
U20 ..>:extend U14
U21 ..>:extend U20
U21 --> SC
U21 --> SM
U65 --> SCD
```

### 4.3 Adjudicación, producción, entrega y facturación

```mermaid
usecase-beta
direction LR
actor ERP("Encargado de Recepción")
actor JT("Jefe de Taller")
actor T("Temporizador")
systemBoundary S["Casos de uso esenciales · Adjudicación, producción, entrega y facturación"]
  U15("15. Consultar Cotizaciones")
  U23("23. Registrar Orden de Compra")
  U24("24. Registrar Cancelación de Trabajo")
  U31("31. Registrar Entrega de Trabajo")
  U32("32. Registrar Facturación de Trabajo")
  U19("19. Consultar Órdenes de Trabajo")
  U25("25. Registrar Compra de Material")
  U63("63. Registrar Contratación de Servicios y Compra de Insumos")
  U26("26. Registrar Recepción de Material")
  U27("27. Registrar Inicio de Construcción de Trabajo")
  U28("28. Modificar Hoja de Ruta")
  U30("30. Registrar Finalización de Trabajo")
  U55("55. Consultar Historial de Compras a Proveedores")
  U29("29. Validar Plazo de Entrega de Trabajo")
  U33("33. Registrar Proveedor")
  U37("37. Registrar Material")
  U69("69. Calcular Cantidad de Material")
  U65("65. Obtener Valor del Dólar")
end
actor SCD("Servicio de Cotización del Dólar")
ERP --> U23
ERP --> U24
ERP --> U31
ERP --> U32
ERP --> U19
JT --> U19
JT --> U25
JT --> U63
JT --> U26
JT --> U27
JT --> U28
JT --> U30
JT --> U55
JT --> U69
T --> U29
U23 ..>:extend U15
U25 ..>:extend U30
U25 ..>:extend U26
U28 ..>:extend U27
U69 ..>:extend U25
U32 ..>:include U65
U24 ..>:extend U19
U25 ..>:extend U19
U26 ..>:extend U19
U27 ..>:extend U19
U28 ..>:extend U19
U30 ..>:extend U19
U31 ..>:extend U19
U32 ..>:extend U19
U63 ..>:extend U19
U63 ..>:extend U30
U33 ..>:extend U25
U37 ..>:extend U25
U33 ..>:extend U63
U65 ..>:extend U25
U65 ..>:extend U63
U65 ..>:extend U30
U65 --> SCD
```

### 4.4 Reportes y estadísticas

```mermaid
usecase-beta
direction LR
actor ER("Encargado de Reportes")
systemBoundary S["Casos de uso esenciales · Reportes y estadísticas"]
  U49("49. Generar Reporte Mensual de Facturación por Fábrica")
  U50("50. Generar Reporte Anual de Facturación por Rubro")
  U51("51. Generar Estadísticas de Desvíos de Cotizaciones")
  U56("56. Consultar Trabajos Realizados")
  U57("57. Generar Estadística de Efectividad de Adjudicación")
end
ER --> U49
ER --> U50
ER --> U51
ER --> U56
ER --> U57
```

### Vista de casos de uso de soporte

### 4.5 Clientes y rubros

```mermaid
usecase-beta
direction LR
actor ERP("Encargado de Recepción")
systemBoundary S["Casos de uso de soporte · Clientes y rubros"]
  U58("58. Registrar Fábrica")
  U59("59. Modificar Fábrica")
  U60("60. Consultar Fábricas")
  U61("61. Registrar Baja de Fábrica")
  U1("1. Registrar Cliente")
  U2("2. Modificar Cliente")
  U3("3. Consultar Cliente")
  U4("4. Registrar Baja de Cliente")
  U41("41. Registrar Rubro")
  U42("42. Modificar Rubro")
  U43("43. Consultar Rubro")
  U44("44. Registrar Baja de Rubro")
end
ERP --> U58
ERP --> U59
ERP --> U60
ERP --> U61
ERP --> U1
ERP --> U2
ERP --> U3
ERP --> U4
ERP --> U41
ERP --> U42
ERP --> U43
ERP --> U44
```

### 4.6 Catálogos técnicos

```mermaid
usecase-beta
direction LR
actor EC("Encargado de Cotización")
actor AT("Administrativo Técnico")
actor JT("Jefe de Taller")
systemBoundary S["Casos de uso de soporte · Catálogos técnicos"]
  U9("9. Registrar Tipo de Proceso")
  U10("10. Modificar Tipo de Proceso")
  U11("11. Consultar Tipo de Proceso")
  U12("12. Registrar Baja de Tipo de Proceso")
  U33("33. Registrar Proveedor")
  U34("34. Modificar Proveedor")
  U35("35. Consultar Proveedor")
  U36("36. Registrar Baja de Proveedor")
  U55("55. Consultar Historial de Compras a Proveedores")
  U37("37. Registrar Material")
  U38("38. Modificar Material")
  U39("39. Consultar Materiales")
  U40("40. Registrar Baja de Material")
  U65("65. Obtener Valor del Dólar")
end
actor SCD("Servicio de Cotización del Dólar")
EC --|> AT
EC --> U55
AT --> U9
AT --> U10
AT --> U11
AT --> U12
AT --> U33
AT --> U34
AT --> U35
AT --> U36
AT --> U37
AT --> U38
AT --> U39
AT --> U40
JT --> U33
JT --> U37
U55 ..>:extend U35
U9 ..>:include U65
U10 ..>:include U65
U11 ..>:include U65
U65 --> SCD
```

### 4.7 Administración del sistema

```mermaid
usecase-beta
direction LR
actor AS("Administrador del Sistema")
systemBoundary S["Casos de uso de soporte · Administración del sistema"]
  U45("45. Registrar Empleado")
  U46("46. Modificar Empleado")
  U47("47. Consultar Empleados")
  U48("48. Registrar Baja de Empleado")
  U5("5. Registrar Usuario")
  U6("6. Modificar Usuario")
  U7("7. Consultar Usuario")
  U8("8. Registrar Baja de Usuario")
  U66("66. Modificar Parámetros del Sistema")
end
AS --> U45
AS --> U46
AS --> U47
AS --> U48
AS --> U5
AS --> U6
AS --> U7
AS --> U8
AS --> U66
```

> Los actores, la generalización y los CU de sesión (CU-52, 53 y 54) están en el diagrama de §1.2.

---

## 5. Descripciones de casos de uso

> Están descriptos en detalle los CU-13, CU-14, CU-14.1, CU-14.2, CU-14.3, CU-18, CU-19, CU-23 a CU-32 y CU-62 a CU-69 (Casos de Uso V1.5 §1.5). Para el resto, el objetivo del catálogo (§2) más las reglas de negocio vinculadas son la especificación vigente.

### CU-13 · Registrar Solicitud de Cotización

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Recepción (ERP) |
| **Actor secundario** | — |
| **Objetivo** | Registrar una solicitud de cotización recibida por mail o WhatsApp, asociándola a un cliente, adjuntando la documentación correspondiente si la hay, asignándole un número correlativo y asignándola al Encargado de Cotización que se selecciona. |
| **Precondición** | El usuario inició sesión. |
| **Inclusiones / extensiones** | Lo extienden CU-58 y CU-01 (cliente no registrado, A4). |
| **Reglas** | RN01, RN03, RN06, RN45, RN48 |
| **Cambios de estado** | `SolicitudCotizacion`: (inicial) → `Pendiente` en el paso 17 |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **ERP:** selecciona "Registrar Solicitud de Cotización" desde el módulo Cotizaciones. |
| 2 | **Sistema:** muestra los encargados cliente activos (de fábricas activas) y solicita seleccionar el cliente solicitante. |
| 3 | **ERP:** selecciona el cliente solicitante. |
| 4 | **Sistema:** solicita la fecha de solicitud. |
| 5 | **ERP:** ingresa la fecha de solicitud. |
| 6 | **Sistema:** solicita el número de pedido o referencia del cliente, y existe. |
| 7 | **ERP:** ingresa el número de pedido o referencia del cliente. |
| 8 | **Sistema:** solicita una descripción del trabajo solicitado. |
| 9 | **ERP:** ingresa la descripción. |
| 10 | **Sistema:** muestra los usuarios activos con rol Encargado de Cotización y solicita seleccionar aquel al que se asigna la solicitud. |
| 11 | **ERP:** selecciona el encargado de cotización. |
| 12 | **Sistema:** solicita cargar la documentación correspondiente, si la hay. |
| 13 | **ERP:** adjunta la documentación. |
| 14 | **Sistema:** valida que los archivos tengan un formato válido y no superen los 50 MB, y es así. Solicita confirmar los datos. |
| 15 | **ERP:** confirma. |
| 16 | **Sistema:** valida que los datos obligatorios estén completos y que la fecha de solicitud no sea posterior a la del día, y son válidos. |
| 17 | **Sistema:** registra la solicitud con cliente, fecha de solicitud, número de pedido o nota del cliente, descripción, documentación asociada y encargado de cotización asignado. **Le asigna un número correlativo (p. ej. `COT-123`) y la deja en estado `Pendiente`.** |
| 18 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 12 | El cliente no tiene plano | El ERP adjunta foto de pieza patrón y/o diseño 3D; el sistema valida los formatos y continúa. |
| A2 | 14 | Algún archivo tiene un formato no permitido | El sistema informa el error y pide cargar un archivo válido; continúa desde el mismo paso. |
| A3 | 10 | No hay usuarios activos con rol Encargado de Cotización | El sistema informa que no es posible asignar la solicitud y el CU se cancela. |
| A4 | 3 | El cliente solicitante no está registrado | El ERP selecciona «+ Nuevo cliente». Si la fábrica no existe, se ejecuta CU-58 Registrar Fábrica y luego CU-01 Registrar Cliente para el encargado; si la fábrica existe, solo CU-01. Al finalizar, vuelve al paso 3 con el encargado registrado seleccionado y conserva los datos cargados. |
| A5 | 13 | Sin documentación | El ERP no adjunta archivos. El sistema no valida formatos y continúa en el paso 14 solicitando confirmar los datos. |
| A6 | 14 | Algún archivo supera los 50 MB | El sistema rechaza ese archivo indicando el tamaño máximo, conserva los demás datos y archivos válidos y continúa desde el mismo paso. |
| A7 | 16 | Datos obligatorios incompletos o fecha futura | El sistema señala los campos con error (encargado cliente, fecha, descripción o encargado de cotización), o informa que la fecha de solicitud no puede ser futura, y no registra la solicitud hasta que se corrijan. |
| A8 | Antes de 15 | Cancelación | El sistema solicita confirmación e informa que se perderán los datos no guardados. Si el ERP confirma, no se registra la solicitud ni se guarda la documentación. Fin del CU. |

#### Resultado
- **Éxito:** se registra una nueva solicitud con su documentación asociada, asignada al encargado de cotización seleccionado (RN48), en estado `Pendiente`, identificada con su número correlativo y disponible para crear su primera cotización (CU-14).
- **Fracaso:** no se registra la solicitud ni se guarda documentación.

#### Observaciones
- En el paso 5 aparece por defecto la fecha del día, modificable, pero no puede ser posterior a la fecha actual.
- La documentación es opcional: un pedido puede llegar sin archivos ni PDF de solicitud.
- En el paso 13 pueden adjuntarse: fotografías de la pieza patrón (JPG o PNG), plano (PDF o AutoCAD) y diseño 3D (STEP, STP o SLDPRT); hasta 50 MB por archivo (RNF07, RNF17).

---

### CU-14 · Registrar Cotización

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Cotización (EC) |
| **Actor secundario** | Servicio de Cotización del Dólar (SCD) |
| **Objetivo** | Elaborar y emitir una cotización para una solicitud de cotización, registrando sus datos generales, sus ítems y sus condiciones comerciales. |
| **Precondición** | El EC inició sesión. Existe una solicitud de cotización en estado `Pendiente` o `EnCotizacion`. |
| **Reglas** | RN04, RN05, RN09, RN25, RN28, RN29, RN31, RN32, RN45, RN48 |
| **RNF** | RNF01, RNF03, RNF13 |
| **Inclusiones / extensiones** | Incluye CU-14.1, CU-14.3 y CU-65 (paso 2, A12). Lo extiende CU-20. Lo incluye CU-64 desde su paso 7. Extiende a CU-67. |
| **Cambios de estado** | `Cotizacion`: creación en `Borrador` (paso 6), `Borrador` → `Cotizado` (paso 15), eliminación del borrador (A10) · `SolicitudCotizacion`: `Pendiente` → `EnCotizacion` (paso 6), `EnCotizacion` → `Pendiente` (A10), `EnCotizacion` → `Concretada` si se cumple la guarda de RN45 (A10) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **EC:** selecciona la opción de cotizar una solicitud de cotización. |
| 2 | **Sistema:** muestra los datos de la solicitud (número, fábrica y encargado cliente, fecha, referencia del cliente, descripción y documentación adjunta) y solicita los datos generales de la cotización: moneda, valor del dólar, plazo de validez en días hábiles y observaciones (opcionales), proponiendo el valor del dólar obtenido de una API externa y el plazo de validez parametrizado. |
| 3 | **EC:** ingresa o verifica los datos generales. |
| 4 | **Sistema:** solicita confirmar los datos generales. |
| 5 | **EC:** confirma. |
| 6 | **Sistema:** valida que los datos obligatorios estén completos y sean válidos, y lo son. **Crea la cotización en `Borrador`**, asociada a la solicitud y al EC como responsable, con un número compuesto por el de la solicitud y un número de orden (p. ej. `COT-123-1`). Si la solicitud estaba en `Pendiente`, la pasa a `EnCotizacion`. |
| 7 | **Sistema:** muestra la cotización con su lista de ítems y la documentación de la solicitud, y solicita agregar un ítem. |
| 8 | **EC:** selecciona agregar un ítem. |
| 9 | Se ejecuta **CU-14.1** Registrar Ítem de Cotización. |
| 10 | **Sistema:** muestra la lista de ítems con su cantidad, precio unitario y precio total y el subtotal acumulado, y consulta si se desea agregar otro ítem. |
| 11 | **EC:** indica que no desea agregar más ítems. |
| 12 | Se ejecuta **CU-14.3** Aplicar Condiciones Comerciales. |
| 13 | **Sistema:** muestra el resumen de la cotización (ítems, descuentos, condición de pago, seña y precio final) y solicita confirmar su emisión. |
| 14 | **EC:** confirma la emisión. |
| 15 | **Sistema:** registra la fecha actual como **fecha de cotización** (fecha de emisión), conserva el valor del dólar cargado en el borrador, calcula el precio final y la fecha de vencimiento (fecha de cotización + plazo de validez en días hábiles, sin considerar feriados) y **cambia el estado a `Cotizado`**. |
| 16 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 1 | Retomar un borrador | El EC selecciona una cotización `Borrador` de la solicitud. El sistema recupera todo lo registrado y continúa en el paso 7. |
| A2 | 6 | Datos generales incompletos o inválidos | Si faltan datos obligatorios o son inválidos (p. ej. valor del dólar ≤ 0, o plazo de validez que no es un número entero mayor a 0), el sistema indica los campos con error y vuelve al paso 3. |
| A3 | 5 | Cancelación antes de crear la cotización | El EC cancela. No se crea ninguna cotización y la solicitud no cambia. Fin del CU. |
| A4 | 7 | Modificar datos generales | El sistema los muestra con la moneda no editable; continúa en los pasos 3 a 5 y vuelve al paso 7 sin crear una nueva cotización. |
| A5 | 7 o 10 | Editar un ítem | El EC selecciona un ítem. Se ejecuta CU-14.1 con los datos precargados y continúa en el paso 10. |
| A6 | 7 o 10 | Eliminar un ítem | El sistema solicita confirmación, elimina el ítem junto con sus componentes y recalcula el subtotal. Si la cotización queda sin ítems, continúa en el paso 7; si no, en el paso 10. |
| A7 | 10 | Agregar otro ítem | Vuelve al paso 8. |
| A8 | 14 | El EC no confirma la emisión | Puede volver al paso 7 o al 12 para corregir. Si sale, la cotización queda en `Borrador`. Fin del CU. |
| A9 | > 6 | Salir | El EC abandona la carga. La cotización queda en `Borrador` con todo lo registrado. Fin del CU. |
| A10 | > 6 | Eliminar el borrador | El sistema solicita confirmación. Si confirma, elimina la cotización con todos sus ítems y, si era la única cotización de la solicitud, la vuelve a `Pendiente`; si no lo era, pide a la solicitud que evalúe su cierre (RN45). Fin del CU. Si no confirma, continúa donde estaba. |
| A11 | 15 | Generar el informe | Emitida la cotización, si el EC elige generar el informe, se ejecuta CU-20. |
| A12 | 2 | Valor del dólar no disponible | Si el sistema no puede obtener el valor del dólar de la API externa, deja el campo vacío para que el EC lo ingrese. |
| A13 | 14 | Sin ítems o sin condición de pago | El sistema no permite emitir e indica que la cotización debe tener al menos un ítem y condición de pago; vuelve al paso 7 o al 12. |

#### Resultado
- **Éxito:** la cotización queda en `Cotizado` con su número, datos generales, ítems, condiciones comerciales, precio final y fecha de vencimiento. Comienza a correr su plazo de validez y, desde ese momento, toda modificación (CU-18) queda en el historial.
- **Fracaso:** el EC cancela antes de confirmar los datos generales: no se crea la cotización (A3) · el EC sale o no confirma la emisión: la cotización queda en `Borrador` (A8, A9) · el EC elimina el borrador: la cotización deja de existir (A10).

#### Observaciones
- El número se asigna al crear la cotización; los saltos en la numeración son admisibles. La moneda no puede modificarse una vez creada la cotización.
- Los cambios realizados mientras la cotización está en `Borrador` no se registran en el historial.

---

### CU-14.1 · Registrar Ítem de Cotización

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · **Abstracto** |
| **Actor principal** | Encargado de Cotización (EC) |
| **Actor secundario** | — |
| **Objetivo** | Registrar un ítem de una cotización —su identificación, cantidad, plazo de entrega y los costos de material, procesos propios, procesos tercerizados, pintura y repuestos— y calcular su costo total y su precio. |
| **Precondición** | Existe una cotización en `Borrador` (CU-14), una cotización en `Cotizado` no adjudicada (CU-18) o un conjunto en registro (CU-14.2). |
| **Reglas** | RN06, RN07, RN10, RN12, RN13, RN14, RN16, RN17, RN19–RN25, RN32, RN47, RN50 |
| **RNF** | RNF01, RNF03, RNF11, RNF16 |
| **Inclusiones / extensiones** | Lo incluyen CU-14, CU-18 y CU-14.2. Lo extienden CU-14.2 (paso 7), CU-16 y CU-17 (A5), CU-09, CU-33 y CU-37 (altas durante la carga) y CU-69 (A21). |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **Sistema:** muestra la documentación de la solicitud de origen y solicita el tipo de ítem: pieza individual, conjunto o reparación. |
| 2 | **EC:** selecciona pieza individual. |
| 3 | **Sistema:** muestra la documentación de la solicitud y solicita seleccionar cero o más archivos que corresponden al ítem (planos, fotografías de pieza patrón o diseños 3D) e ingresar el número de plano y, si el plano la indica, su revisión. |
| 4 | **EC:** selecciona los archivos e ingresa el número de plano y la revisión. |
| 5 | **Sistema:** busca, en la fábrica de la solicitud, piezas con ese número de plano y revisión, y no encuentra ninguna. Solicita el nombre de la pieza, la descripción del ítem, la cantidad y el plazo de entrega en días hábiles. |
| 6 | **EC:** ingresa nombre de la pieza, descripción del ítem, cantidad y plazo de entrega. |
| 7 | **Sistema:** valida los datos, y son válidos. Solicita los datos del material: material del catálogo (tipo y calidad), presentación —elegida de la lista (RN13)— con sus medidas y largo total, proveedor, cantidad estimada para todas las unidades del ítem y precio por kilogramo —o por metro si la presentación es tubo redondo o caño cuadrado— en la moneda de la cotización. Ofrece calcular la cantidad. |
| 8 | **EC:** ingresa los datos del material. |
| 9 | **Sistema:** calcula el costo del material y solicita los procesos propios: tipo de proceso del catálogo, descripción y horas por unidad. |
| 10 | **EC:** registra uno o más procesos propios. |
| 11 | **Sistema:** propone para cada proceso el costo por hora del catálogo en la moneda de la cotización y consulta si se desea modificarlo. |
| 12 | **EC:** no modifica los costos por hora. |
| 13 | **Sistema:** calcula la mano de obra por unidad y solicita los procesos tercerizados: nombre, descripción, proveedor y costo total del servicio para todas las unidades del ítem. |
| 14 | **EC:** registra uno o más procesos tercerizados. |
| 15 | **Sistema:** solicita los datos de pintura: tipo de pintura, proveedor, litros y precio por litro para todo el ítem, y horas de pintado por unidad con su precio por hora. |
| 16 | **EC:** registra los datos de pintura. |
| 17 | **Sistema:** solicita los repuestos: descripción, proveedor, cantidad por unidad del ítem y precio unitario. |
| 18 | **EC:** registra uno o más repuestos. |
| 19 | **Sistema:** consulta si el ítem requiere algún tratamiento térmico, tratamiento superficial u otra tercerización no registrada (RN21). |
| 20 | **EC:** indica que no. |
| 21 | **Sistema:** calcula el costo de lote, el costo por unidad, el costo total del ítem y su precio unitario y total (RN23 a RN25), muestra el desglose y solicita confirmar el ítem. |
| 22 | **EC:** confirma el ítem. |
| 23 | **Sistema:** registra el ítem en la cotización con su identificación, cantidad, plazo de entrega, material, procesos, pintura, repuestos y costos calculados. |
| 24 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 7 | Ítem de tipo conjunto o reparación | Si en el paso 2 se eligió conjunto o reparación, se ejecuta CU-14.2. Al finalizar, continúa en el paso 7 para registrar los componentes propios del conjunto (ensamblaje, armado y desarmado, pintura general, repuestos del conjunto); en este caso el material es opcional. |
| A2 | 5 | Ítem componente de un conjunto | Si el ítem es un componente registrado desde CU-14.2, el sistema no solicita la cantidad ni el plazo de entrega: la cantidad efectiva la provee CU-14.2 y el plazo es el del conjunto. En el paso 4 el componente puede vincular los mismos archivos que el conjunto. |
| A3 | 4 | Pieza sin número de plano | El sistema muestra las piezas sin plano de la fábrica (código interno, nombre y fotografía) y solicita seleccionar una o registrar una nueva. Si selecciona una, continúa como en A19. Si es nueva, le asigna un código interno formado por el código de la fábrica y un correlativo de 4 dígitos (p. ej. `OXY-0001`), que se informa al cliente (RN06), y continúa en el paso 5. |
| A4 | 7 | Datos inválidos | Si la cantidad o el plazo de entrega no son enteros mayores a cero, o falta algún dato obligatorio, el sistema indica los errores y vuelve al paso 6. |
| A5 | 5 a 22 | Consultar el historial | Ingresado el número de plano, el EC selecciona la opción «Consultar historial» y se ejecuta CU-16. Si el EC usa una cotización anterior como base, se ejecuta CU-17, que precarga material, procesos, tercerizados, pintura y repuestos —y los componentes, si es un conjunto—, todos modificables. Los importes se precargan tal como fueron cotizados y el EC debe revisarlos. La cotización base puede ser de otra revisión o variante del mismo número de plano; el ítem queda vinculado a la pieza identificada en los pasos 4 y 5. Continúa en el paso 7 con los datos precargados; si no usa ninguna cotización como base, vuelve al paso en que se encontraba. |
| A6 | 7 | Material inexistente | Se ejecuta CU-37 Registrar Material. Continúa en el paso 7. |
| A7 | 7, 13, 15, 17 | Proveedor inexistente | Se ejecuta CU-33 Registrar Proveedor. Continúa en el paso en que se encontraba. |
| A8 | 10 | Tipo de proceso inexistente | Se ejecuta CU-09 Registrar Tipo de Proceso. Continúa en el paso 10. |
| A9 | 12 | Modificar el costo por hora | El EC ingresa otro costo por hora para uno o más procesos, válido solo para esta cotización. El sistema recalcula la mano de obra y continúa en el paso 13. |
| A10 | 10 | Sin procesos propios | Continúa en el paso 13. |
| A11 | 14 | Sin procesos tercerizados | Continúa en el paso 15. |
| A12 | 16 | Sin pintura | Continúa en el paso 17. |
| A13 | 18 | Sin repuestos | Continúa en el paso 19. |
| A14 | 20 | Falta registrar una tercerización | Vuelve al paso 13. |
| A15 | 21 | Ítem sin costos | Si el costo total resulta cero, el sistema informa que el ítem debe tener al menos un costo y vuelve al paso 7. |
| A16 | 22 | El EC no confirma el ítem | Puede volver a cualquiera de los pasos 7 a 20 para corregir. Si cancela, el ítem no se registra —o conserva sus datos anteriores, si se estaba editando— y el control vuelve al CU que lo invocó. |
| A17 | 1 | Edición de un ítem existente | El sistema muestra los datos registrados, con el tipo de ítem y la pieza vinculada no modificables. El EC modifica lo que desee y continúa en el paso 21. |
| A18 | 6 (en edición) | Cambio de cantidad | El sistema recalcula los costos por unidad y las cantidades efectivas de los componentes, pero no los costos de lote, y advierte que deben revisarse el material —incluido su largo total—, los procesos tercerizados y el insumo de pintura (RN32). |
| A19 | 5 | Pieza existente | El sistema encuentra una pieza de la fábrica con ese número de plano y revisión y la muestra con su nombre e indica cuántas cotizaciones emitidas anteriores tiene, sin contar los borradores, y no las muestra. El EC confirma que el ítem corresponde a esa pieza. El sistema no solicita el nombre de la pieza, precarga la descripción del ítem con él y continúa en el paso 6. |
| A20 | 5 | Otras revisiones o variantes | Si existen piezas de la fábrica con ese número de plano en otra revisión, o variantes de la misma revisión, el sistema las muestra. El EC elige una (continúa como en A19), confirma que es una revisión nueva, o registra una variante nueva indicando en qué se diferencia; en estos dos casos el sistema registrará una nueva pieza y continúa en el paso 5 (RN07). |
| A21 | 7 | Calcular la cantidad de material | El EC selecciona calcular la cantidad y se ejecuta CU-69 Calcular Cantidad de Material. Continúa en el paso 7 con la presentación, las medidas, el largo total y la cantidad completados, que el EC puede ajustar. Si ingresa la cantidad a mano, las medidas y el largo total son opcionales. |

#### Resultado
- **Éxito:** el ítem queda registrado —o actualizado— vinculado a su pieza y a los archivos seleccionados, con cantidad, plazo de entrega, costos y precios calculados. El subtotal de la cotización se recalcula.
- **Fracaso:** el EC cancela el ítem: no se registra, o conserva sus datos anteriores si se estaba editando (A16).

#### Observaciones
- En las piezas individuales el material es obligatorio; procesos propios, tercerizados, pintura y repuestos son opcionales, siempre que el ítem tenga al menos un costo (RN12).
- El tiempo de preparación de un lote se prorratea dentro de las horas por unidad (RN16).
- Si lo invoca CU-18 (cotización emitida), los cambios se registran en el historial (RN32).
- El desglose de costos solo es visible para los roles con acceso a la información comercial reservada (nivel c, RN42).
- La pieza se registra al confirmar el primer ítem que la utiliza; si ese ítem o su borrador se eliminan y la pieza no tiene otros ítems, se elimina con ellos (RN47).

---

### CU-14.2 · Registrar Componentes de Conjunto

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · **Abstracto** |
| **Actor principal** | Encargado de Cotización (EC) |
| **Actor secundario** | — |
| **Objetivo** | Registrar los componentes (piezas hijas) de un ítem de tipo conjunto o reparación, con su cantidad por conjunto, en cualquier nivel de profundidad. |
| **Precondición** | Mediante CU-14.1 se está registrando o editando un ítem de tipo conjunto o reparación ya identificado. |
| **Reglas** | RN10, RN11, RN24, RN32, RN46, RN47 |
| **Inclusiones / extensiones** | Extiende CU-14.1 (paso 7) e incluye CU-14.1 (paso 6). |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **Sistema:** muestra la identificación del conjunto (número de plano, descripción y cantidad efectiva) y la lista de sus componentes, y solicita agregar un componente. |
| 2 | **EC:** selecciona agregar un componente. |
| 3 | **Sistema:** solicita la cantidad por conjunto: cuántas unidades del componente lleva una unidad del conjunto. |
| 4 | **EC:** ingresa la cantidad por conjunto. |
| 5 | **Sistema:** valida que sea un entero mayor a cero, y lo es. Calcula y muestra la cantidad efectiva del componente: cantidad por conjunto × cantidad efectiva del conjunto (RN46). |
| 6 | Se ejecuta **CU-14.1** para registrar el componente como ítem hijo. |
| 7 | **Sistema:** muestra los componentes con su cantidad por conjunto, su cantidad efectiva y su costo total, y la suma de sus costos, y consulta si se desea agregar otro componente. |
| 8 | **EC:** indica que no. |
| 9 | **Sistema:** valida que el conjunto tenga al menos un componente, y lo tiene. El control vuelve a CU-14.1 para registrar los componentes propios del conjunto. |
| 10 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 6 | El componente es a su vez un conjunto | Dentro de CU-14.1 el EC elige el tipo conjunto y este CU se ejecuta para ese componente, sin límite de profundidad. |
| A2 | 5 | Cantidad por conjunto inválida | El sistema informa el error y vuelve al paso 4. |
| A3 | 7 | Editar un componente | Se ejecuta CU-14.1 con sus datos, incluida su cantidad por conjunto. Si la cantidad cambia, el sistema recalcula las cantidades efectivas de todos sus subcomponentes y advierte que deben revisarse sus costos de lote (RN32). |
| A4 | 7 | Eliminar un componente | El sistema solicita confirmación, lo elimina junto con sus propios componentes, recalcula los totales y continúa en el paso 7. |
| A5 | 7 | Agregar otro componente | Vuelve al paso 2. |
| A6 | 6 | Cancelar el componente | El componente no se registra. Continúa en el paso 7. |
| A7 | 9 | Conjunto sin componentes | El sistema informa que un conjunto o una reparación debe tener al menos un componente y vuelve al paso 1. |

#### Resultado
- **Éxito:** el conjunto tiene uno o más componentes, cada uno con su cantidad por conjunto y su cantidad efectiva. El costo total del conjunto incluye el de sus componentes (RN24).
- **Fracaso:** si el EC cancela el registro del conjunto en CU-14.1, no se registran el conjunto ni sus componentes.

#### Observaciones
- Los componentes no tienen precio propio frente al cliente ni descuento.
- Al cambiar la cantidad del conjunto se recalculan las cantidades efectivas de todo su árbol (RN46).
- Las reparaciones usan el mismo mecanismo que los conjuntos (RN10, RN11).
- Cada componente es una pieza, con su número de plano, revisión y variante o su código interno, y puede vincular los mismos archivos que el conjunto (RN47).

---

### CU-14.3 · Aplicar Condiciones Comerciales

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · **Abstracto** |
| **Actor principal** | Encargado de Cotización (EC) |
| **Actor secundario** | — |
| **Objetivo** | Registrar las condiciones comerciales de una cotización —condición de pago, descuento general, descuentos por ítem y seña— y recalcular sus precios. |
| **Precondición** | La cotización está en `Borrador`, o en `Cotizado` sin adjudicar, y tiene al menos un ítem. |
| **Reglas** | RN02, RN25, RN26, RN27, RN30, RN32 |
| **Inclusiones / extensiones** | Lo incluyen CU-14 y CU-18. |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **Sistema:** muestra los ítems de primer nivel con su cantidad, costo total y precio unitario y total, el subtotal, y solicita la condición de pago de la cotización. Si la cotización ya tiene una, la propone; si no, sugiere la condición de pago de la fábrica. |
| 2 | **EC:** acepta la condición de pago propuesta o la modifica. |
| 3 | **Sistema:** consulta si se desea aplicar un descuento general. |
| 4 | **EC:** indica que no. |
| 5 | **Sistema:** consulta si se desea aplicar descuentos por ítem. |
| 6 | **EC:** indica que no. |
| 7 | **Sistema:** consulta si se desea solicitar una seña. |
| 8 | **EC:** indica que no. |
| 9 | **Sistema:** calcula el precio unitario y total de cada ítem y el precio final (RN25), muestra el resumen con condición de pago, descuentos, seña y precio final, y solicita confirmación. |
| 10 | **EC:** confirma. |
| 11 | **Sistema:** registra la condición de pago, los descuentos, la seña y los precios recalculados. |
| 12 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 1 | Fábrica sin condición de pago | Si ni la cotización ni la fábrica tienen condición de pago, el sistema presenta el campo vacío y el EC ingresa la condición de pago manualmente. Continúa en el paso 3. |
| A2 | 4 | Aplicar descuento general | El EC ingresa porcentaje y motivo. Si ya existía, puede modificarlo o quitarlo. Continúa en el paso 5. |
| A3 | 6 | Aplicar descuento por ítem | El EC elige un ítem de primer nivel e ingresa porcentaje y motivo, pudiendo repetirlo con otros ítems. Si el ítem ya tenía descuento, puede modificarlo o quitarlo. Se aplica después del general (RN26). Continúa en el paso 7. |
| A4 | 8 | Solicitar seña | El EC ingresa el porcentaje. El sistema calcula su monto sobre el precio final y continúa en el paso 9. |
| A5 | A2, A3, A4 | Porcentaje inválido | Si no es mayor a 0 y menor a 100, con hasta dos decimales, el sistema informa el error y pide reingresarlo. |
| A6 | 10 | El EC no confirma | Puede volver al paso 1 para corregir. Si cancela, se conservan las condiciones anteriores. Fin del CU. |
| A7 | 10 | Condición de pago vacía | El sistema informa que la condición de pago es obligatoria y vuelve al paso 1. |

#### Resultado
- **Éxito:** la cotización tiene su condición de pago y, si corresponde, sus descuentos y su seña, con los precios recalculados. Si lo invocó CU-18, los cambios quedan en el historial (RN32).
- **Fracaso:** el EC cancela: se conservan las condiciones comerciales anteriores (A6).

#### Observaciones
- Los descuentos son siempre porcentuales y se acumulan: primero el general y luego el del ítem (RN26). La seña se calcula sobre el precio final y su monto se redondea a dos decimales (RN27).
- ⚠️ Pendiente de relevamiento con el cliente (seña): registro de su cobro, factura de anticipo e importe en una adjudicación parcial.
- La condición de pago es una sola para toda la cotización y se informa al cliente (RN02, RN30).

---

### CU-18 · Modificar Cotización

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Cotización (EC) |
| **Actor secundario** | — |
| **Objetivo** | Modificar una cotización emitida y vigente —datos generales, ítems y condiciones comerciales—, registrando cada variación en el historial y, si el EC lo decide, re-emitiéndola con una nueva fecha de emisión y de vencimiento. |
| **Precondición** | El EC inició sesión y está en el detalle de una cotización en estado Cotizado (CU-15). La opción de modificar sólo se ofrece en ese estado; los borradores se retoman con el CU-14 y las cotizaciones vencidas se recotizan con el CU-64. |
| **Reglas** | RN31, RN32 |
| **RNF** | RNF03, RNF10 y RNF11 |
| **Inclusiones / extensiones** | Incluye los CU-14.1 Registrar Ítem de Cotización, 14.3 Aplicar Condiciones Comerciales y 20 Generar Informe de Cotización (re-emisión); lo extienden los CU-65 Obtener Valor del Dólar (A2) y 64 Recotizar Cotización Vencida (A1) |
| **Cambios de estado** | Cotización: Cotizado → Cotizado (autotransición reEmitir(), paso 11) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **EC:** selecciona la opción de modificar una cotización desde su detalle (CU-15). |
| 2 | **Sistema:** verifica que la cotización esté en estado Cotizado y que su fecha de vencimiento no haya sido superada, y es así. Muestra sus datos generales, sus ítems con cantidad y precios, sus condiciones comerciales, el precio final y sus fechas de emisión y de vencimiento, y ofrece modificar los datos generales, agregar, editar o eliminar ítems y modificar las condiciones comerciales. |
| 3 | **EC:** selecciona editar un ítem. |
| 4 | Se ejecuta el CU-14.1 Registrar Ítem de Cotización con los datos del ítem precargados. |
| 5 | **Sistema:** recalcula los precios y el precio final, los muestra y consulta si se desea realizar otra modificación. |
| 6 | **EC:** indica que no. |
| 7 | **Sistema:** muestra el detalle de las modificaciones —para cada dato, el valor anterior y el nuevo— y el nuevo precio final, y solicita un motivo (opcional) y la confirmación. |
| 8 | **EC:** confirma. |
| 9 | **Sistema:** consulta si se desea re-emitir la cotización. |
| 10 | **EC:** indica que sí. |
| 11 | **Sistema:** en una única operación: aplica las modificaciones; las registra en el historial de la cotización con usuario, fecha y hora, motivo y el detalle de cada dato modificado (RN32); registra como fecha de emisión la fecha actual, recalcula la fecha de vencimiento sumando el plazo de validez en días hábiles y conserva en el historial las fechas anteriores. La cotización permanece en estado Cotizado. |
| 12 | Se ejecuta el CU-20 Generar Informe de Cotización. |
| 13 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 2 | Cotización vencida | Si la fecha de vencimiento fue superada aunque el control diario (CU-22) todavía no la haya pasado a Vencido, el sistema informa que una cotización vencida no se modifica (RN31) y ofrece recotizarla: se ejecuta el CU-64 Recotizar Cotización Vencida. Fin del caso de uso. |
| A2 | 3 | Modificar datos generales | El EC modifica el plazo de validez, el valor del dólar o las observaciones; la moneda no es modificable. Si solicita actualizar el valor del dólar, se ejecuta el CU-65 Obtener Valor del Dólar. Continúa en el paso 5. |
| A3 | 3 | Agregar un ítem | Se ejecuta el CU-14.1 Registrar Ítem de Cotización. Continúa en el paso 5. |
| A4 | 3 | Eliminar un ítem | El EC selecciona eliminar un ítem. El sistema valida que la cotización conserve al menos un ítem, solicita confirmación y lo elimina junto con sus componentes. Continúa en el paso 5. |
| A5 | 3 | Modificar condiciones comerciales | Se ejecuta el CU-14.3 Aplicar Condiciones Comerciales. Continúa en el paso 5. |
| A6 | 3 | Otra modificación | Desde el paso 5, el EC indica que desea realizar otra modificación. Vuelve al paso 3. |
| A7 | 7 | Sin modificaciones | Si no se modificó ningún dato, el sistema lo informa y no registra nada. Fin del caso de uso. |
| A8 | 8 | El EC no confirma | El EC puede volver al paso 3 para seguir modificando o descartar. Si descarta, el sistema no aplica ninguna de las modificaciones de esta sesión y la cotización conserva sus valores anteriores. Fin del caso de uso. |
| A9 | 10 | No re-emitir | El EC indica que no desea re-emitir. El sistema aplica y registra las modificaciones sin cambiar las fechas de emisión y de vencimiento, y advierte que el informe enviado al cliente ya no refleja la cotización vigente. Fin del caso de uso. |
| A10 | 11 | Falla al registrar | El sistema deshace todos los cambios, informa la situación y permite reintentar (RNF11, RNF13). |

#### Resultado
- **Éxito:** La cotización queda modificada, en estado Cotizado, con sus precios recalculados. Cada modificación queda registrada en el historial con usuario, fecha y hora, motivo, valor anterior y valor nuevo. Si se re-emitió, la cotización tiene una nueva fecha de emisión y de vencimiento y un nuevo informe.
- **Fracaso:** La cotización está vencida: se deriva al CU-64 (A1). No hubo modificaciones o el EC las descartó: la cotización no cambia (A7, A8). Falla de la operación: no se registra nada (A10).

#### Observaciones
- No hay cambio de estado si no se re-emite.
- Las modificaciones se aplican al confirmar (paso 8): hasta entonces no alteran la cotización, lo que permite descartarlas en conjunto (A8).

---

### CU-19 · Consultar Órdenes de Trabajo

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Jefe de Taller (JT), Encargado de Recepción (ERP) |
| **Actor secundario** | — |
| **Objetivo** | Consultar las órdenes de trabajo (OT) en cualquier estado y ver el detalle de una de ellas, incluidos sus movimientos de compras y contrataciones, desde el que se accede a las acciones que admite. |
| **Precondición** | El actor inició sesión con rol JT o ERP. |
| **Reglas** | RN42 |
| **RNF** | RNF04, RNF05 y RNF09 |
| **Inclusiones / extensiones** | Lo extienden los CU-24, 25, 26, 27, 28, 30, 31, 32 y 63 (acciones desde el detalle) |
| **Cambios de estado** | — |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **Actor:** selecciona la opción Órdenes de trabajo. |
| 2 | **Sistema:** muestra las OT que aún no fueron facturadas ni canceladas, ordenadas por fecha de entrega pactada, de la más próxima a la más lejana, con su número, descripción, fábrica, cotización a la que pertenece, estado, fecha de entrega pactada, cantidad y marca de demora. Ofrece filtrar por estado y descripción. |
| 3 | **Actor:** ingresa los filtros. |
| 4 | **Sistema:** muestra las OT que coinciden con los filtros. |
| 5 | **Actor:** selecciona una OT. |
| 6 | **Sistema:** muestra su detalle: datos de la pieza y documentos vinculados; cantidades pedida, entregada y facturada; historial de estados; hoja de ruta; movimientos de compras y contrataciones, del más reciente al más antiguo, y componentes cotizados que todavía no tienen ninguno; y desvíos, según la información que puede ver su rol (RN42). Ofrece las acciones que admiten el estado de la OT y el rol del actor. |
| 7 | **Actor:** finaliza la consulta. |
| 8 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 2 | Sin órdenes de trabajo | El sistema informa que no hay OT para mostrar. Fin del caso de uso. |
| A2 | 4 | Sin resultados | El sistema informa que ninguna OT coincide con los filtros y ofrece limpiarlos. Vuelve al paso 3. |
| A3 | 6 | Acciones del JT | Según el estado de la OT, el JT puede registrar una compra de material (CU-25), la recepción del material (CU-26), el inicio de la construcción (CU-27), modificar la hoja de ruta (CU-28), registrar la finalización (CU-30) o una contratación de servicios o compra de insumos (CU-63). Se ejecuta el caso de uso seleccionado. |
| A4 | 6 | Acciones del ERP | Según el estado de la OT, el ERP puede registrar su cancelación (CU-24), una entrega (CU-31) o una facturación (CU-32). Se ejecuta el caso de uso seleccionado. |
| A5 | 6 | Imprimir la hoja de ruta | En el estado En Construcción, el JT puede imprimir la hoja de ruta (RNF04). Desde Finalizado, el JT y el ERP pueden ver, imprimir o descargar la hoja de ruta completada, con lo registrado en el CU-30. Continúa en el paso 6. |
| A6 | 6 | Ver un movimiento | El actor selecciona un movimiento y el sistema muestra sus datos y sus correcciones, con el valor anterior y el nuevo, el usuario y la fecha y hora. Si el actor es el JT, puede corregirlo: se ejecuta el CU-25 (A8) si es una compra de material, o el CU-63 (A8) en los demás casos. Continúa en el paso 6. |

#### Resultado
- **Éxito:** El actor visualiza las OT y, si lo desea, el detalle de una de ellas con sus movimientos.
- **Fracaso:** No existen OT para mostrar o ninguna coincide con los filtros (A1, A2).

#### Observaciones
- Cada movimiento muestra: fecha y tipo (material, proceso tercerizado, insumo de pintura o repuesto); pieza a la que corresponde; descripción (material con su presentación y sus medidas, servicio o repuesto); cantidad y proveedor cotizados y reales, señalando si cambiaron; importe cotizado, real y diferencia; si estaba cotizado o es adicional; y usuario y fecha de registro.
- El JT ve los importes de los movimientos y los de los desvíos de material, tercerizados, insumo de pintura y repuestos (nivel b, RN42), pero no el importe del desvío de horas ni el desvío económico total. El ERP ve los importes de los movimientos, que no puede corregir, y todos los desvíos, incluido el económico total.

---

### CU-23 · Registrar Orden de Compra

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Recepción (ERP) |
| **Actor secundario** | — |
| **Objetivo** | Registrar la aprobación total o parcial de una cotización vigente mediante la orden de compra del cliente, fijando el precio pactado de los ítems adjudicados y generando una Orden de Trabajo (OT) independiente por cada uno. |
| **Precondición** | El ERP inició sesión y está en el detalle de una cotización en estado Cotizado (CU-15). La opción de registrar la orden de compra sólo se ofrece en ese estado. |
| **Reglas** | RN11, RN31, RN33, RN34, RN42, RN45 |
| **RNF** | RNF03, RNF10 |
| **Inclusiones / extensiones** | Extiende al CU-15 Consultar Cotizaciones (acción desde el detalle de la cotización) |
| **Cambios de estado** | Cotización: Cotizado → Adjudicado o AdjudicadoParcial (paso 10). OT: creación → PendienteCompraMaterial [existe material cotizado en el ítem o en algún componente] o creación → PendienteConstrucción [no existe material cotizado] (paso 10). Solicitud: EnCotizacion → Concretada si se cumple la guarda de RN45 (paso 11) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **ERP:** selecciona la opción de registrar la orden de compra de la cotización. |
| 2 | **Sistema:** verifica que la fecha de vencimiento de la cotización no haya sido superada, y no lo fue. Muestra los ítems de primer nivel con su descripción, pieza (número de plano y revisión, o código interno), cantidad, precio unitario, precio total y plazo de entrega en días hábiles, y solicita los datos de la orden de compra: tipo (formal o informal), número, fecha, documento y observaciones (opcionales). |
| 3 | **ERP:** selecciona el tipo formal, ingresa el número y la fecha de la orden de compra y adjunta su documento. |
| 4 | **Sistema:** valida que la fecha no sea anterior a la fecha de cotización ni posterior a la fecha actual, y que el documento tenga un formato permitido (PDF, XLSX, JPG o PNG) y no supere los 50 MB, y son válidos. Solicita seleccionar los ítems adjudicados, mostrándolos todos seleccionados. |
| 5 | **ERP:** confirma la selección de todos los ítems. |
| 6 | **Sistema:** precarga el precio unitario pactado de cada ítem adjudicado con su precio unitario cotizado (con los descuentos aplicados) y consulta si se desea ajustar alguno. |
| 7 | **ERP:** indica que no ajusta precios. |
| 8 | **Sistema:** calcula, para cada ítem adjudicado, su precio total pactado (precio unitario pactado × cantidad) y su fecha de entrega pactada (fecha de la orden de compra más el plazo de entrega del ítem en días hábiles, sin considerar feriados), y el total de la orden de compra. Muestra el resumen, advierte que la orden de compra es única para la cotización, que los ítems no seleccionados no podrán adjudicarse después y que los precios pactados no podrán modificarse, y solicita confirmación. |
| 9 | **ERP:** confirma. |
| 10 | **Sistema:** en una única operación (RNF11): registra la orden de compra (tipo, número, fecha, documento, observaciones, usuario y fecha de registro); registra en cada ítem adjudicado su precio pactado y lo marca como adjudicado; cambia el estado de la cotización a Adjudicado; y, por cada ítem adjudicado, crea una OT con su fecha de entrega pactada en estado Pendiente de Compra de Material si el ítem o alguno de sus componentes tiene material cotizado, o en estado Pendiente de Construcción en caso contrario. |
| 11 | **Sistema:** solicita a la solicitud de cotización que evalúe su cierre (RN45) y muestra el detalle de la cotización adjudicada con los números de las OT generadas, su estado inicial y su fecha de entrega pactada. |
| 12 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 2 | Cotización vencida | Si la fecha de vencimiento fue superada aunque el control diario (CU-22) todavía no la haya pasado a Vencido, el sistema informa que la cotización está vencida y no puede adjudicarse (RN31), y que el EC puede recotizarla (CU-64). Fin del caso de uso. |
| A2 | 3 | Orden de compra informal | El ERP selecciona el tipo informal (por ejemplo, un mensaje de WhatsApp). El número y el documento son opcionales: si no ingresa número, el sistema asigna una referencia interna formada por el número de la cotización (por ejemplo, OCI-COT-123-1). Continúa en el paso 4. |
| A3 | 4 | Fecha inválida | El sistema informa que la fecha de la orden de compra no puede ser anterior a la fecha de cotización ni posterior a la actual. Vuelve al paso 3. |
| A4 | 4 | Documento inválido | Si el documento tiene un formato no permitido o supera los 50 MB, el sistema lo rechaza indicando la causa y conserva los demás datos. Vuelve al paso 3. |
| A5 | 5 | Adjudicación parcial | El ERP quita de la selección uno o más ítems. El sistema valida que quede al menos un ítem seleccionado y continúa en el paso 6; en el paso 10 la cotización pasa a AdjudicadoParcial y los ítems no seleccionados quedan sin adjudicar en forma definitiva (RN33). |
| A6 | 5 | Ningún ítem seleccionado | El sistema informa que debe adjudicarse al menos un ítem. Vuelve al paso 5. |
| A7 | 7 | Ajuste del precio pactado | El ERP ingresa un nuevo precio unitario para uno o más ítems (mayor a cero, con hasta dos decimales). El sistema exige completar las observaciones de la orden de compra justificando el ajuste (RN33), recalcula los totales y continúa en el paso 8. El ajuste no se registra en el historial de la cotización. |
| A8 | 9 | El ERP no confirma | El ERP puede volver a los pasos 3, 5 o 7 para corregir. Si cancela, no se registra la orden de compra y la cotización no cambia. Fin del caso de uso. |
| A9 | 10 | Falla al registrar | Si ocurre un error en cualquier parte de la operación, el sistema deshace todos los cambios, informa la situación en lenguaje comprensible, conserva los datos ingresados y permite reintentar (RNF11, RNF13). La cotización permanece en estado Cotizado. |
| A10 | Cualquier paso anterior al 9 | Cancelación | El ERP cancela. El sistema solicita confirmación y, si confirma, no registra nada y vuelve al detalle de la cotización. Fin del caso de uso. |

#### Resultado
- **Éxito:** La orden de compra queda registrada y la cotización en estado Adjudicado o AdjudicadoParcial. Cada ítem adjudicado tiene su precio pactado, que queda fijo (RN34). Existe una OT por cada ítem adjudicado, en estado Pendiente de Compra de Material o Pendiente de Construcción, con su fecha de entrega pactada. La solicitud evaluó su cierre y, si corresponde, pasó a Concretada.
- **Fracaso:** La cotización está vencida (A1). El ERP cancela o no confirma: no se registra la orden de compra (A8, A10). Falla de la operación: no se registra nada y la cotización sigue en Cotizado (A9).

#### Observaciones
- Cada cambio de estado registra usuario y fecha y hora (CambioEstado).
- (excepción del ajuste de precio), RNF11 y RNF13.
- La condición de material se evalúa sobre todo el árbol del ítem (RN11): un conjunto sin material propio pero con componentes que lo tienen nace en Pendiente de Compra de Material.
- Pendiente de relevamiento (visibilidad de la información por rol, RN42): qué ve el ERP del precio cotizado y de los descuentos.
- ⚠️ Pendiente de relevamiento con el cliente (orden de compra recibida en término y cargada después del vencimiento, RN33): hoy el paso 2 controla el vencimiento contra la fecha actual; falta definir si debe controlarse contra la fecha en que se recibió la orden de compra.

---

### CU-24 · Registrar Cancelación de Trabajo

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Recepción (ERP) |
| **Actor secundario** | — |
| **Objetivo** | Registrar la cancelación de un trabajo adjudicado que todavía no fue finalizado, con su motivo. |
| **Precondición** | El ERP inició sesión y está en el detalle de una OT en estado Pendiente de Compra de Material, Material Pedido, Pendiente de Construcción o En Construcción (CU-19). La opción sólo se ofrece en esos estados. |
| **Reglas** | RN27, RN36, RN49 |
| **RNF** | RNF03, RNF10 y RNF11 |
| **Inclusiones / extensiones** | Extiende al CU-19 Consultar Órdenes de Trabajo |
| **Cambios de estado** | OT: PendienteCompraMaterial, MaterialPedido, PendienteConstrucción o EnConstrucción → Cancelado (paso 6) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **ERP:** selecciona la opción de cancelar el trabajo. |
| 2 | **Sistema:** muestra los datos de la OT, indica si ya tiene compras o contrataciones registradas y solicita el motivo de la cancelación. |
| 3 | **ERP:** ingresa el motivo. |
| 4 | **Sistema:** valida que el motivo no esté vacío, y no lo está. Advierte que la cancelación es definitiva y solicita confirmación. |
| 5 | **ERP:** confirma. |
| 6 | **Sistema:** verifica que la OT siga en un estado anterior a Finalizado, y es así. Cambia su estado a Cancelado y registra el motivo, el usuario y la fecha y hora. |
| 7 | **Sistema:** muestra el detalle de la OT cancelada. |
| 8 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 4 | Motivo vacío | El sistema informa que el motivo es obligatorio y vuelve al paso 3. |
| A2 | 5 | El ERP no confirma | La OT no cambia. Fin del caso de uso. |
| A3 | 6 | La OT ya fue finalizada | Si mientras tanto la OT pasó a Finalizado, el sistema informa que ya no puede cancelarse (RN36). Fin del caso de uso. |
| A4 | 6 | Falla al registrar | El sistema deshace todos los cambios, informa la situación, conserva los datos ingresados y permite reintentar (RNF11, RNF13). |

#### Resultado
- **Éxito:** La OT queda en estado Cancelado, con su motivo, usuario y fecha y hora.
- **Fracaso:** El ERP no confirma, la OT ya fue finalizada o la operación falla: la OT no cambia (A2, A3, A4).

#### Observaciones
- La cotización y la solicitud no cambian de estado. Las compras, las contrataciones y la hoja de ruta registradas se conservan.
- ⚠️ Pendiente de relevamiento con el cliente (seña, RN27): qué ocurre con la seña si ya fue cobrada.

---

### CU-25 · Registrar Compra de Material

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Jefe de Taller (JT) |
| **Actor secundario** | Servicio de Cotización del Dólar (SCD) |
| **Objetivo** | Registrar la compra real de los materiales de una OT —confirmando o cambiando proveedor, material, presentación y cantidad respecto de lo cotizado y registrando el precio real— y pasar la OT a Material Pedido cuando todos los materiales cotizados fueron comprados. |
| **Precondición** | El JT inició sesión y está en el detalle de una OT (CU-19). La opción de registrar compras de material se ofrece en los estados anteriores a Finalizado; las compras cotizadas, sólo en Pendiente de Compra de Material. |
| **Reglas** | RN13, RN15, RN35, RN37, RN40, RN42, RN50 |
| **RNF** | RNF03, RNF10 y RNF11 |
| **Inclusiones / extensiones** | Lo extienden los CU-33 Registrar Proveedor (A2), 37 Registrar Material (A3), 65 Obtener Valor del Dólar (A4) y 69 Calcular Cantidad de Material (A10); extiende a los CU-19 Consultar Órdenes de Trabajo, 26 Registrar Recepción de Material (A2 de ese caso de uso) y 30 Registrar Finalización de Trabajo (compra adicional) |
| **Cambios de estado** | OT: PendienteCompraMaterial → MaterialPedido [todos los materiales cotizados tienen compra registrada] (paso 7) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **JT:** selecciona la opción de registrar una compra de material de la OT. |
| 2 | **Sistema:** muestra los materiales cotizados del ítem y de todos sus componentes —pieza a la que corresponde, material y calidad, presentación con sus medidas y largo total, unidad de medida, cantidad estimada, proveedor preseleccionado y precio cotizado (nivel b, RN42)—, indicando para cada uno si ya tiene una compra registrada. Solicita seleccionar un material pendiente. |
| 3 | **JT:** selecciona un material. |
| 4 | **Sistema:** precarga el proveedor, el material, la calidad, la presentación con sus medidas y largo total, la unidad de medida y la cantidad cotizados, y solicita confirmarlos o modificarlos e ingresar el precio total real, la moneda y la fecha de compra. |
| 5 | **JT:** confirma los datos cotizados e ingresa el precio total, la moneda y la fecha de compra. |
| 6 | **Sistema:** valida que la cantidad y el precio sean mayores a cero (con hasta dos decimales) y que la fecha no sea anterior a la de la orden de compra ni posterior a la actual, y son válidos. Registra la compra real vinculada a su material cotizado, con usuario y fecha de registro. |
| 7 | **Sistema:** verifica si todos los materiales cotizados de la OT tienen su compra registrada, y es así. Cambia el estado de la OT a Material Pedido. |
| 8 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 5 | Cambio respecto de lo cotizado | El JT modifica el proveedor, el material, la calidad, la presentación, sus medidas o la cantidad. El sistema registra el cambio en el historial de la OT con valor cotizado, valor real, usuario y fecha (RN15, RN35). Continúa en el paso 6. |
| A2 | 5 | Proveedor inexistente | El JT selecciona registrar un nuevo proveedor y se ejecuta el CU-33 Registrar Proveedor. Vuelve al paso 5 con el proveedor registrado seleccionado. |
| A3 | 5 | Material inexistente | El JT selecciona registrar un nuevo material y se ejecuta el CU-37 Registrar Material. Vuelve al paso 5 con el material registrado seleccionado. |
| A4 | 6 | Compra en otra moneda | Si la moneda de la compra difiere de la de la cotización, el sistema propone el valor del dólar obtenido mediante el CU-65 Obtener Valor del Dólar, que el JT puede modificar si la compra es de otra fecha. Registra el importe original, su moneda y el valor del dólar utilizado para convertirlo a la moneda de la cotización. Continúa en el paso 7. |
| A5 | 6 | Datos inválidos | El sistema indica los campos con error y vuelve al paso 5. |
| A6 | 7 | Quedan materiales sin comprar | La OT permanece en Pendiente de Compra de Material. El sistema muestra los materiales pendientes y consulta si se desea registrar otra compra: si el JT acepta, vuelve al paso 2; si no, fin del caso de uso. |
| A7 | 2 | Compra adicional no cotizada | El JT selecciona registrar una compra de un material no cotizado (por ejemplo, material que faltó). Indica la pieza a la que corresponde, el material, la calidad, la presentación con sus medidas, la unidad de medida, la cantidad, el proveedor, el precio total y la fecha. El sistema la registra sin vínculo con un material cotizado y la anota en el historial de la OT. Esta compra puede registrarse en cualquier estado anterior a Finalizado, no interviene en la condición del paso 7 y no cambia el estado de la OT. Fin del caso de uso. |
| A8 | 3 | Corrección de una compra registrada | El JT selecciona un material que ya tiene compra registrada y modifica sus datos. El sistema registra la corrección en el historial de la OT con usuario y fecha. Si la OT está en Pendiente de Compra de Material, continúa en el paso 7; si ya avanzó, su estado no cambia. Fin del caso de uso. |
| A9 | Cualquier paso anterior al 6 | Cancelación | El JT cancela. No se registra la compra. Fin del caso de uso. |
| A10 | 5 | Calcular la cantidad | El JT selecciona calcular la cantidad y se ejecuta el CU-69 Calcular Cantidad de Material. Vuelve al paso 5 con la presentación, las medidas, el largo total y la cantidad completados, que el JT puede ajustar. |
| A11 | 6 y 7 | Falla al registrar | El sistema deshace todos los cambios, informa la situación, conserva los datos ingresados y permite reintentar (RNF11, RNF13). |

#### Resultado
- **Éxito:** La compra real queda registrada, vinculada a su material cotizado (o como compra adicional) y visible en los movimientos de la OT (CU-19). Si todos los materiales cotizados tienen compra, la OT pasa a Material Pedido. Los cambios respecto de lo cotizado quedan en el historial de la OT.
- **Fracaso:** El JT cancela o la operación falla: no se registra la compra (A9, A11).

#### Observaciones
- El CU-69 (calculadora de material) está definido, pero sin sprint asignado (DTC-293). Hasta entonces la presentación se carga como texto, con sus medidas; la cantidad se ingresa a mano y no se solicita el largo total.
- La compra real alimenta el desvío económico de material (cantidad y precio comprados contra cotizados, RN40); la cantidad utilizada se registra al finalizar (CU-30).
- La presentación se elige de la lista (RN13) y la unidad de medida (kilogramo o metro) es la elegida al cotizar el material, modificable en la compra.
- Pendiente de relevamiento (compras de material en conjuntos): esta descripción asume que una OT admite varias compras, una por cada material cotizado del árbol.
- Si el relevamiento define una sola compra por OT, se eliminan A6 y la condición del paso 7.
- Se agrega el JT como actor del CU-37 Registrar Material.
- Puede compartir pantalla con el CU-63: una única opción «Registrar compra o contratación» en la que el JT elige qué registra.
- ⚠️ Pendiente de relevamiento con el cliente (material sin compra, RN37): cómo avanza la OT cuando el material cotizado sale de stock o lo provee el cliente; hoy el paso 6 exige una compra con precio mayor a cero.

---

### CU-26 · Registrar Recepción de Material

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Jefe de Taller (JT) |
| **Actor secundario** | — |
| **Objetivo** | Registrar que llegó el material comprado para una OT y dejarla en condiciones de iniciar su construcción. |
| **Precondición** | El JT inició sesión y está en el detalle de una OT en estado Material Pedido (CU-19). La opción sólo se ofrece en ese estado. |
| **Reglas** | RN37 |
| **RNF** | RNF03, RNF10 y RNF11 |
| **Inclusiones / extensiones** | Extiende al CU-19 Consultar Órdenes de Trabajo; lo extiende el CU-25 Registrar Compra de Material (A2) |
| **Cambios de estado** | OT: MaterialPedido → PendienteConstrucción (paso 4) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **JT:** selecciona la opción de registrar la recepción del material. |
| 2 | **Sistema:** muestra las compras de material de la OT —material, presentación y medidas, cantidad, proveedor y fecha de compra— y solicita confirmar que llegó todo el material e indicar la fecha de recepción, proponiendo la actual. |
| 3 | **JT:** indica la fecha de recepción y confirma. |
| 4 | **Sistema:** valida que la fecha no sea anterior a la de la última compra ni posterior a la actual, y es válida. Cambia el estado de la OT a Pendiente de Construcción y registra la fecha de recepción, el usuario y la fecha y hora. |
| 5 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 3 | Falta material | El JT no confirma. La OT permanece en Material Pedido hasta que llegue todo el material. Fin del caso de uso. |
| A2 | 3 | El material recibido difiere del comprado | Se ejecuta el CU-25 Registrar Compra de Material para corregir la compra (A8) o registrar una adicional (A7). Vuelve al paso 2. |
| A3 | 4 | Falla al registrar | El sistema deshace todos los cambios, informa la situación, conserva los datos ingresados y permite reintentar (RNF11, RNF13). |
| A4 | 4 | Fecha inválida | El sistema indica el error y vuelve al paso 3. |
| A5 | 4 | Recepción ya registrada | Si mientras tanto otro usuario registró la recepción, el sistema informa que la OT ya cambió de estado y no duplica el registro. Fin del caso de uso. |

#### Resultado
- **Éxito:** La OT queda en estado Pendiente de Construcción.
- **Fracaso:** Falta material o la operación falla: la OT permanece en Material Pedido (A1, A3).

#### Observaciones
- La recepción se registra una sola vez, cuando llegó todo el material. La fecha de recepción puede ser anterior a la del cambio de estado si se registra más tarde; en ese caso queda anotado en el historial de la OT.

---

### CU-27 · Registrar Inicio de Construcción de Trabajo

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Jefe de Taller (JT) |
| **Actor secundario** | — |
| **Objetivo** | Registrar el inicio de la construcción de una OT y generar su hoja de ruta (plan de producción) con los procesos cotizados. |
| **Precondición** | El JT inició sesión y está en el detalle de una OT en estado Pendiente de Construcción (CU-19). La opción sólo se ofrece en ese estado. |
| **Reglas** | RN35, RN37, RN39 |
| **RNF** | RNF03, RNF04, RNF10 y RNF11 |
| **Inclusiones / extensiones** | Extiende al CU-19 Consultar Órdenes de Trabajo; lo extiende el CU-28 Modificar Hoja de Ruta (A3) |
| **Cambios de estado** | OT: PendienteConstrucción → EnConstrucción (paso 4) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **JT:** selecciona la opción de iniciar la construcción. |
| 2 | **Sistema:** muestra los procesos cotizados del ítem y de cada uno de sus componentes, incluido el pintado, con su tipo, descripción y horas totales (horas por unidad × cantidad efectiva), sin importes. Solicita confirmar el inicio y permite ingresar una observación inicial para el taller. |
| 3 | **JT:** confirma. |
| 4 | **Sistema:** en una única operación (RNF11): copia los procesos cotizados al plan de producción de la OT, registra la observación inicial, si la hay, cambia su estado a En Construcción y registra el usuario y la fecha y hora. |
| 5 | **Sistema:** muestra la hoja de ruta y ofrece modificarla o imprimirla. |
| 6 | **JT:** selecciona imprimirla. |
| 7 | **Sistema:** genera la hoja de ruta en formato A4 apaisado, con el número de OT, la denominación, el cliente, el número de plano y su revisión, el material, la observación inicial, la cantidad inicial y los procesos de cada componente, y con espacios para anotar la fecha, el responsable, las observaciones y las horas de cada proceso, la cantidad realizada, si hubo retrabajos y el motivo del retraso (RNF04). También permite descargarla en PDF. |
| 8 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 3 | El JT no confirma | La OT no cambia. Fin del caso de uso. |
| A2 | 4 | Sin procesos cotizados | El plan de producción se genera vacío y el JT puede agregarle procesos (A3). Continúa en el paso 5. |
| A3 | 6 | Modificar la hoja de ruta | Se ejecuta el CU-28 Modificar Hoja de Ruta. Vuelve al paso 5. |
| A4 | 6 | No imprimir | El JT puede imprimirla más tarde desde el detalle de la OT (CU-19, A5). Fin del caso de uso. |
| A5 | 4 | Falla al registrar | El sistema deshace todos los cambios, informa la situación, conserva los datos ingresados y permite reintentar (RNF11, RNF13). |

#### Resultado
- **Éxito:** La OT queda en estado En Construcción, con su plan de producción generado.
- **Fracaso:** El JT no confirma o la operación falla: la OT permanece en Pendiente de Construcción (A1, A5).

#### Observaciones
- El plan de producción es una copia de los procesos cotizados: sus modificaciones no alteran la cotización (RN35).

---

### CU-28 · Modificar Hoja de Ruta

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Jefe de Taller (JT) |
| **Actor secundario** | — |
| **Objetivo** | Cambiar los procesos del plan de producción de una OT sin modificar el precio ni la cotización, dejando registro en el historial. |
| **Precondición** | El JT inició sesión y la OT está en estado En Construcción. Se inicia desde el detalle de la OT (CU-19) o desde el CU-27. |
| **Reglas** | RN35, RN40 |
| **RNF** | RNF03, RNF10 y RNF11 |
| **Inclusiones / extensiones** | Extiende a los CU-19 Consultar Órdenes de Trabajo y 27 Registrar Inicio de Construcción de Trabajo |
| **Cambios de estado** | OT: EnConstrucción → EnConstrucción (autotransición modificarHojaRuta(), paso 8) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **JT:** selecciona la opción de modificar la hoja de ruta. |
| 2 | **Sistema:** muestra los procesos de cada componente en su orden, con su tipo, descripción y horas totales, y la observación inicial. Ofrece agregar, editar, quitar o reordenar procesos y cambiar la observación. |
| 3 | **JT:** edita la descripción o las horas totales de un proceso. |
| 4 | **Sistema:** valida que las horas sean mayores a cero, con hasta dos decimales, y lo son. Consulta si se desea realizar otra modificación. |
| 5 | **JT:** indica que no. |
| 6 | **Sistema:** muestra los valores anteriores y los nuevos, y solicita un motivo (opcional) y la confirmación. |
| 7 | **JT:** confirma. |
| 8 | **Sistema:** aplica las modificaciones y las registra en el historial de la OT con usuario, fecha y hora, motivo y valores anterior y nuevo. Ofrece imprimir la hoja de ruta actualizada. |
| 9 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 3 | Agregar un proceso | El JT indica el componente al que corresponde, el tipo de proceso, la descripción y las horas totales. Continúa en el paso 4. |
| A2 | 3 | Quitar un proceso | El sistema lo pasa a la lista de procesos quitados, desde la que el JT puede volver a agregarlo con sus datos mientras no confirme los cambios. Si el proceso ya tiene horas reales guardadas (CU-30, A7), antes advierte que se perderán y solicita confirmación. Continúa en el paso 4. |
| A3 | 3 | Reordenar | El JT cambia el orden de los procesos. Continúa en el paso 4. |
| A4 | 3 | Tipo de proceso inexistente | El sistema informa que el tipo de proceso debe darlo de alta el Administrativo Técnico (CU-9). Vuelve al paso 3. |
| A5 | 4 | Datos inválidos | El sistema indica los campos con error y vuelve al paso 3. |
| A6 | 5 | Otra modificación | El JT indica que desea realizar otra. Vuelve al paso 3. |
| A7 | 7 | El JT no confirma | No se aplica ninguna modificación. Fin del caso de uso. |
| A8 | 8 | Falla al registrar | El sistema deshace todos los cambios, informa la situación, conserva los datos ingresados y permite reintentar (RNF11, RNF13). |
| A9 | 3 | Cambiar la observación inicial | El JT modifica la observación inicial, que sale impresa en la hoja de ruta. Continúa en el paso 4. |
| A10 | 6 | Sin cambios | Si no hay diferencias con la hoja de ruta vigente, el sistema lo informa y no registra nada. Fin del caso de uso. |

#### Resultado
- **Éxito:** El plan de producción queda modificado y cada cambio, registrado en el historial de la OT.
- **Fracaso:** El JT no confirma o la operación falla: el plan de producción no cambia (A7, A8).

#### Observaciones
- El desvío se calcula contra lo cotizado y no contra el plan modificado: un proceso agregado tiene cero horas cotizadas (RN40).
- El tipo de un proceso cotizado no se edita: si cambia, se quita ese proceso y se agrega otro.

---

### CU-29 · Validar Plazo de Entrega de Trabajo

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Temporizador (T) |
| **Actor secundario** | — |
| **Objetivo** | Marcar como demoradas las OT no finalizadas cuya fecha de entrega pactada fue superada. |
| **Precondición** | No aplica: se ejecuta automáticamente una vez por día. |
| **Reglas** | RN38 |
| **RNF** | RNF13 |
| **Inclusiones / extensiones** | No aplica |
| **Cambios de estado** | Ninguno: la demora es una marca (`estaDemorado`), no un estado (RN38) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **T:** inicia el control diario. |
| 2 | **Sistema:** busca las OT en estados anteriores a Finalizado, sin marca de demora y con fecha de entrega pactada anterior a la fecha actual, y encuentra al menos una. |
| 3 | **Sistema:** marca cada una de esas OT como demorada, con la fecha de la marca, sin cambiar su estado. |
| 4 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 2 | Ninguna OT demorada | El sistema no encuentra OT que cumplan la condición. Fin del caso de uso. |
| A2 | 3 | Falla en una OT | El sistema registra el error (RNF13) y continúa con las demás. La OT con error se controla en la próxima ejecución. |
| A3 | 1 | El control no se ejecutó un día | La ejecución siguiente marca todas las OT que cumplan la condición, ya que ésta depende de la fecha y no del día de ejecución. Continúa en el paso 2. |

#### Resultado
- **Éxito:** Las OT con su fecha de entrega superada quedan marcadas como demoradas.
- **Fracaso:** Una OT no pudo marcarse: queda para la próxima ejecución (A2).

#### Observaciones
- Las OT canceladas no se controlan. Al finalizar una OT demorada, la marca se conserva como antecedente.

---

### CU-30 · Registrar Finalización de Trabajo

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Jefe de Taller (JT) |
| **Actor secundario** | Servicio de Cotización del Dólar (SCD) |
| **Objetivo** | Registrar la hoja de ruta completada de una OT —fecha, responsable, horas reales y observaciones de cada proceso, y su cierre— y la cantidad de material realmente utilizada, calcular los desvíos contra lo cotizado y pasar la OT a Finalizado. |
| **Precondición** | El JT inició sesión y está en el detalle de una OT en estado En Construcción, con su plan de producción (hoja de ruta) generado por el CU-27 (CU-19). La opción sólo se ofrece en ese estado. |
| **Reglas** | RN38, RN39, RN40, RN42 |
| **RNF** | RNF04, RNF11, RNF13 y RNF16 |
| **Inclusiones / extensiones** | Lo extienden los CU-65 Obtener Valor del Dólar (A9, proceso no cotizado en una cotización en dólares), 25 Registrar Compra de Material (A5) y 63 Registrar Contratación de Servicios y Compra de Insumos (A6); extiende al CU-19 Consultar Órdenes de Trabajo |
| **Cambios de estado** | OT: EnConstrucción → Finalizado (paso 8) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **JT:** selecciona la opción de registrar la finalización del trabajo. |
| 2 | **Sistema:** muestra la hoja de ruta: para el ítem y cada uno de sus componentes, los procesos del plan de producción en su orden —tipo de proceso, descripción y horas planificadas totales (horas por unidad × cantidad efectiva)—, incluido el pintado. Solicita para cada proceso la fecha, el responsable, las horas de inicio y de final (opcionales), las horas totales empleadas para todas las unidades y las observaciones. Solicita también el cierre de la hoja de ruta: la cantidad realizada, proponiendo la de la OT; si hubo retrabajos; y el motivo del retraso. |
| 3 | **JT:** ingresa los datos de cada proceso y del cierre. Si carga las horas de inicio y de final, el sistema calcula las totales, que puede modificar. |
| 4 | **Sistema:** valida que las fechas no sean posteriores a la actual; que cada responsable sea un empleado activo; que las horas totales sean mayores a cero (con hasta dos decimales) y la hora de final, posterior a la de inicio; que la cantidad realizada no supere la de la OT; y que el motivo del retraso esté indicado si la OT superó su fecha de entrega pactada o está marcada como demorada, y son válidos. Solicita, para cada compra de material registrada, la cantidad realmente utilizada, en la unidad de la compra. |
| 5 | **JT:** ingresa las cantidades utilizadas. |
| 6 | **Sistema:** valida que sean mayores o iguales a cero y no superen la cantidad comprada, y son válidas. Verifica que todos los procesos tercerizados, el insumo de pintura y los repuestos cotizados tengan su contratación registrada (CU-63), y es así. Muestra el resumen y solicita confirmar la finalización. |
| 7 | **JT:** confirma. |
| 8 | **Sistema:** en una única operación (RNF11): registra la ejecución de cada proceso vinculada a su proceso del plan de producción, con usuario y fecha de registro, y el cierre, que anota en el historial de la OT; calcula los desvíos (RN40): de horas por proceso, incluido el pintado, técnico de material (utilizado contra cotizado), económico de material (comprado contra cotizado), de tercerizados, insumo de pintura y repuestos (real contra cotizado), económico de las horas (desvío de horas por el costo hora cotizado) y económico total; y cambia el estado de la OT a Finalizado. Los procesos que no estaban cotizados se valorizan con el precio hora de su tipo de proceso vigente a la fecha actual. |
| 9 | **Sistema:** muestra al JT los desvíos en horas y los de material, procesos tercerizados, insumo de pintura y repuestos, en cantidad y en importe. El desvío económico de las horas y el total no se muestran al JT; el ERP los ve en el detalle de la OT (CU-19, RN42). |
| 10 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 3 | Proceso no realizado | El JT indica que un proceso planificado no se realizó e ingresa una observación obligatoria. El sistema no solicita su fecha, responsable ni horas y registra cero horas reales; su desvío es igual a las horas cotizadas con signo negativo. Continúa en el paso 3 con los demás procesos. |
| A2 | 3 | Proceso no planificado | El JT agrega un proceso ejecutado que no figuraba en el plan de producción (tipo de proceso, pieza a la que corresponde, fecha, responsable y horas totales). El sistema lo registra con cero horas planificadas y lo anota en el historial de la OT. Continúa en el paso 3. |
| A3 | 4 | Responsable no registrado | El sistema informa que el responsable debe estar registrado como empleado (CU-45, a cargo del AS). El JT puede guardar el avance (A7) y completar la carga más tarde. |
| A4 | 4 u 6 | Datos inválidos | El sistema indica los campos con error y vuelve al paso 3 o al 5. |
| A5 | 6 | Material utilizado mayor al comprado | El sistema informa que la diferencia indica una compra no registrada y ofrece registrarla: se ejecuta el CU-25 Registrar Compra de Material (compra adicional, A7) y vuelve al paso 5. |
| A6 | 6 | Contrataciones pendientes | El sistema lista los tercerizados, insumos de pintura o repuestos sin contratación registrada y advierte que el desvío quedará parcial. El JT puede registrarlas (se ejecuta el CU-63) o continuar: la OT se finaliza igual y su desvío se recalcula cuando se registren (CU-63). Continúa en el paso 6. |
| A7 | Cualquier paso anterior al 7 | Guardar avance | El JT guarda lo cargado sin finalizar. La OT permanece En Construcción y, al volver a seleccionarla, el sistema recupera los datos guardados (RNF13). Fin del caso de uso. |
| A8 | 7 | El JT no confirma | El JT puede volver a los pasos 3 o 5 para corregir, o cancelar sin registrar (lo guardado con A7 se conserva). Fin del caso de uso. |
| A9 | 8 | Proceso no cotizado en una cotización en dólares | Si hay procesos que no estaban cotizados y la moneda de la cotización es el dólar, el sistema obtiene el valor del dólar mediante el CU-65 para expresar en dólares el precio hora vigente del catálogo (en pesos). |
| A10 | 8 | Falla al registrar | El sistema deshace todos los cambios, informa la situación, conserva los datos cargados y permite reintentar (RNF11, RNF13). La OT permanece En Construcción. |

#### Resultado
- **Éxito:** Las ejecuciones de los procesos, las cantidades utilizadas y el cierre de la hoja de ruta quedan registrados. La hoja completada puede volver a verse e imprimirse desde el detalle de la OT (CU-19, A5). Los desvíos del trabajo quedan calculados y registrados. La OT queda en estado Finalizado; si estaba marcada como demorada, la marca se conserva como antecedente.
- **Fracaso:** El JT guarda el avance o cancela: la OT sigue En Construcción (A7, A8). Falla de la operación: no se registra nada (A10).

#### Observaciones
- ⚠️ Pendiente de relevamiento con el cliente (cantidad realizada menor a la pedida, RN39): cómo se entrega y se factura la OT; hoy pasa a Entregado sólo cuando se entrega toda su cantidad (RN41).
- ⚠️ Pendiente de relevamiento con el cliente (material utilizado): la hoja de ruta impresa no tiene un espacio para anotarlo, pero el paso 4 lo solicita; definir de dónde lo toma el JT.
- Los desvíos se calculan contra lo cotizado, no contra el plan de producción modificado (RN40): un proceso agregado tiene cero horas cotizadas y uno quitado, cero horas reales. El costo hora también es el cotizado, de modo que un aumento del catálogo no se informa como desvío.
- El desvío de material es doble (RN40): el técnico (utilizado contra cotizado) sirve para estimar el sobrante en futuras cotizaciones y el económico (comprado contra cotizado) mide el costo real.
- Pendiente de relevamiento (compras de material en conjuntos): si una OT admite una sola compra de material, el paso 4 pide una única cantidad utilizada.

---

### CU-31 · Registrar Entrega de Trabajo

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Recepción (ERP) |
| **Actor secundario** | — |
| **Objetivo** | Registrar una entrega total o parcial de una o más OT de la misma fábrica, con su número de remito. |
| **Precondición** | El ERP inició sesión y está en el detalle de una OT en estado Finalizado con cantidad pendiente de entregar (CU-19). La opción sólo se ofrece en ese caso. |
| **Reglas** | RN41 |
| **RNF** | RNF03, RNF10 y RNF11 |
| **Inclusiones / extensiones** | Extiende al CU-19 Consultar Órdenes de Trabajo |
| **Cambios de estado** | OT: Finalizado → Entregado [entregado = cantidad] (paso 6). En una entrega parcial no cambia |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **ERP:** selecciona la opción de registrar una entrega. |
| 2 | **Sistema:** muestra las cantidades pedida, entregada y pendiente de la OT, y las demás OT finalizadas de la misma fábrica con cantidad pendiente. Solicita el número de remito, la fecha y la cantidad a entregar de cada OT, proponiendo la pendiente. |
| 3 | **ERP:** ingresa el número de remito, la fecha y la cantidad. |
| 4 | **Sistema:** valida que el número de remito tenga el formato 0001-00000123 y no esté registrado, que la fecha no sea anterior a la finalización de las OT ni posterior a la actual, y que cada cantidad sea un entero mayor a cero que no supere la pendiente, y son válidos. Muestra el resumen y solicita confirmación. |
| 5 | **ERP:** confirma. |
| 6 | **Sistema:** en una única operación (RNF11): registra la entrega con la cantidad de cada OT y el usuario, y cambia a Entregado el estado de cada OT que completó su cantidad. |
| 7 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 3 | Varias OT en un mismo remito | El ERP agrega otras OT de la lista e indica la cantidad de cada una. Continúa en el paso 4. |
| A2 | 4 | Datos inválidos o remito repetido | El sistema indica los campos con error, o que el número de remito ya está registrado, y vuelve al paso 3. |
| A3 | 5 | El ERP no confirma | No se registra la entrega. Fin del caso de uso. |
| A4 | 6 | Entrega parcial | Si queda cantidad pendiente, la OT permanece en Finalizado con sus cantidades actualizadas. Fin del caso de uso. |
| A5 | 6 | Falla al registrar | El sistema deshace todos los cambios, informa la situación, conserva los datos ingresados y permite reintentar (RNF11, RNF13). |

#### Resultado
- **Éxito:** La entrega queda registrada con su remito, y las OT que completaron su cantidad, en estado Entregado.
- **Fracaso:** El ERP no confirma o la operación falla: no se registra la entrega (A3, A5).

#### Observaciones
- El sistema registra el número de remito, pero no emite el remito (RN41).
- ⚠️ Pendiente de relevamiento con el cliente (entregas durante la producción, RN41): si puede entregarse parte de la cantidad antes de terminar toda la orden.

---

### CU-32 · Registrar Facturación de Trabajo

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Recepción (ERP) |
| **Actor secundario** | Servicio de Cotización del Dólar (SCD) |
| **Objetivo** | Registrar una facturación total o parcial de una o más OT de la misma fábrica, con los datos de su factura. |
| **Precondición** | El ERP inició sesión y está en el detalle de una OT en estado Finalizado o Entregado con cantidad entregada sin facturar (CU-19). La opción sólo se ofrece en ese caso. |
| **Reglas** | RN27, RN41 |
| **RNF** | RNF03, RNF10 y RNF11 |
| **Inclusiones / extensiones** | Extiende al CU-19 Consultar Órdenes de Trabajo; incluye al CU-65 Obtener Valor del Dólar (paso 2) |
| **Cambios de estado** | OT: Entregado → Facturado [facturado = cantidad] (paso 6). En una facturación parcial no cambia |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **ERP:** selecciona la opción de registrar una facturación. |
| 2 | **Sistema:** muestra las cantidades entregada, facturada y disponible para facturar y el precio unitario pactado de la OT, y las demás OT de la misma fábrica con cantidad disponible. Solicita el número de factura, la fecha, la moneda, el importe neto, el valor del dólar —propuesto mediante el CU-65 Obtener Valor del Dólar y modificable— y la cantidad a facturar de cada OT. |
| 3 | **ERP:** ingresa los datos. |
| 4 | **Sistema:** valida que el número de factura no esté registrado, que la fecha no sea posterior a la actual, que el importe y el valor del dólar sean mayores a cero y que cada cantidad sea un entero mayor a cero que no supere la disponible, y son válidos. Compara el importe con el que resulta de los precios pactados por las cantidades, y coinciden. Muestra el resumen y solicita confirmación. |
| 5 | **ERP:** confirma. |
| 6 | **Sistema:** en una única operación (RNF11): registra la facturación con la cantidad de cada OT y el usuario, y cambia a Facturado el estado de cada OT que completó su cantidad. |
| 7 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 2 | Valor del dólar no disponible | El sistema deja el campo vacío para que el ERP lo ingrese. Continúa en el paso 3. |
| A2 | 3 | Varias OT en una misma factura | El ERP agrega otras OT de la lista e indica la cantidad de cada una. Continúa en el paso 4. |
| A3 | 4 | Datos inválidos o factura repetida | El sistema indica los campos con error, o que el número de factura ya está registrado, y vuelve al paso 3. |
| A4 | 4 | El importe no coincide con lo pactado | El sistema muestra la diferencia y permite corregir el importe (vuelve al paso 3) o continuar con la confirmación. |
| A5 | 5 | El ERP no confirma | No se registra la facturación. Fin del caso de uso. |
| A6 | 6 | Facturación parcial | Si queda cantidad sin facturar, la OT conserva su estado con sus cantidades actualizadas. Fin del caso de uso. |
| A7 | 6 | Falla al registrar | El sistema deshace todos los cambios, informa la situación, conserva los datos ingresados y permite reintentar (RNF11, RNF13). |

#### Resultado
- **Éxito:** La facturación queda registrada, y las OT que completaron su cantidad, en estado Facturado, con lo que finaliza su ciclo operativo.
- **Fracaso:** El ERP no confirma o la operación falla: no se registra la facturación (A5, A7).

#### Observaciones
- El sistema registra los datos de la factura, pero no la emite (RN41).
- ⚠️ Pendiente de relevamiento con el cliente (seña, RN27): si la seña se factura como anticipo. A validar: si el importe se registra neto sin IVA (RN41).

---

### CU-62 · Registrar Desestimación de Solicitud de Cotización

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Cotización (EC) |
| **Actor secundario** | — |
| **Objetivo** | Registrar que la demanda de una solicitud de cotización terminó sin trabajo, indicando el motivo, eliminando sus borradores y dejándola en estado Desestimada. |
| **Precondición** | El EC inició sesión y está en el detalle de una solicitud en estado Pendiente o En Cotización (CU-67). La opción de desestimar sólo se ofrece en esos estados. |
| **Reglas** | RN45, RN47 |
| **RNF** | RNF03, RNF10 y RNF11 |
| **Inclusiones / extensiones** | Extiende al CU-67 Consultar Solicitudes de Cotización (acción desde el detalle de la solicitud) |
| **Cambios de estado** | Solicitud: Pendiente → Desestimada (T6) o EnCotización → Desestimada [ninguna cotización adjudicada ni en Cotizado vigente] (T7) (paso 6) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **EC:** selecciona la opción de desestimar la solicitud. |
| 2 | **Sistema:** verifica que ninguna de sus cotizaciones esté adjudicada ni en estado Cotizado vigente, y es así. Muestra las cotizaciones en Borrador que se eliminarán y solicita el motivo de la desestimación. |
| 3 | **EC:** ingresa el motivo. |
| 4 | **Sistema:** valida que el motivo no esté vacío, y no lo está. Advierte que la desestimación es definitiva, que la solicitud no admitirá nuevas cotizaciones y que se eliminarán sus borradores, y solicita confirmación. |
| 5 | **EC:** confirma. |
| 6 | **Sistema:** en una única operación: elimina las cotizaciones en Borrador de la solicitud y las piezas registradas sólo por sus ítems (RN47), registra la desestimación con fecha y hora, motivo y usuario, y cambia el estado de la solicitud a Desestimada. |
| 7 | **Sistema:** muestra el detalle de la solicitud desestimada. |
| 8 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 2 | Cotizaciones que impiden desestimar | Si alguna cotización está adjudicada o en estado Cotizado vigente, el sistema informa cuáles impiden la desestimación (RN45): la solicitud se cierra cuando esas cotizaciones venzan o se adjudiquen. Fin del caso de uso. |
| A2 | 4 | Motivo vacío | El sistema informa que el motivo es obligatorio y vuelve al paso 3. |
| A3 | 5 | El EC no confirma | No se registra la desestimación y la solicitud no cambia. Fin del caso de uso. |
| A4 | 6 | Falla al registrar | El sistema deshace todos los cambios, informa la situación y permite reintentar (RNF11, RNF13). |

#### Resultado
- **Éxito:** La solicitud queda en estado Desestimada con su fecha, motivo y responsable, y no admite nuevas cotizaciones. Sus borradores fueron eliminados.
- **Fracaso:** Alguna cotización impide la desestimación (A1). El EC no confirma o la operación falla: la solicitud no cambia (A3, A4).

#### Observaciones
- Se registra el cambio de estado con usuario, fecha y hora y motivo (CambioEstado).
- A validar: si el motivo es texto libre (como en el prototipo) o se elige de un catálogo.

---

### CU-63 · Registrar Contratación de Servicios y Compra de Insumos

| Campo | Valor |
|---|---|
| **Paquete** | RF10 · Gestionar Trabajos Adjudicados |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Jefe de Taller (JT) |
| **Actor secundario** | Servicio de Cotización del Dólar (SCD) |
| **Objetivo** | Registrar, para una OT, la contratación real de los procesos tercerizados y la compra del insumo de pintura y de los repuestos, confirmando o cambiando el proveedor cotizado y registrando el costo real, que se usa en el cálculo del desvío. |
| **Precondición** | El JT inició sesión y está en el detalle de una OT que no está Cancelada (CU-19). |
| **Reglas** | RN15, RN35, RN40, RN42 |
| **RNF** | RNF03, RNF10 y RNF11 |
| **Inclusiones / extensiones** | Lo extienden los CU-33 Registrar Proveedor (A3) y 65 Obtener Valor del Dólar (A4); extiende a los CU-19 Consultar Órdenes de Trabajo y 30 Registrar Finalización de Trabajo (A6) |
| **Cambios de estado** |  |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **JT:** selecciona la opción de registrar una contratación de servicios o compra de insumos de la OT. |
| 2 | **Sistema:** muestra, para el ítem y cada uno de sus componentes, los procesos tercerizados (nombre, descripción, proveedor y costo), el insumo de pintura (tipo de pintura, litros, proveedor y precio por litro) y los repuestos (descripción, cantidad total, proveedor y precio unitario) cotizados, indicando cuáles ya tienen contratación registrada. Solicita seleccionar uno pendiente. |
| 3 | **JT:** selecciona un proceso tercerizado. |
| 4 | **Sistema:** precarga el proveedor cotizado y solicita confirmarlo o cambiarlo e ingresar el costo real total, la moneda y la fecha. |
| 5 | **JT:** confirma el proveedor e ingresa el costo real, la moneda y la fecha. |
| 6 | **Sistema:** valida que el costo sea mayor a cero (con hasta dos decimales) y que la fecha no sea anterior a la de la orden de compra ni posterior a la actual, y son válidos. Registra la contratación real vinculada a su componente cotizado, con usuario y fecha de registro. |
| 7 | **Sistema:** consulta si se desea registrar otra contratación de la misma OT. |
| 8 | **JT:** indica que no. |
| 9 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 3 | Insumo de pintura o repuesto | Si el JT selecciona el insumo de pintura, el sistema solicita además los litros reales; si selecciona un repuesto, la cantidad real comprada. Continúa en el paso 4. |
| A2 | 5 | Cambio de proveedor | El JT selecciona otro proveedor. El sistema registra el cambio en el historial de la OT con el proveedor cotizado, el real, usuario y fecha (RN15, RN35). Continúa en el paso 6. |
| A3 | 5 | Proveedor inexistente | Se ejecuta el CU-33 Registrar Proveedor y vuelve al paso 5 con el proveedor registrado seleccionado. |
| A4 | 6 | Costo en otra moneda | El sistema propone el valor del dólar mediante el CU-65 Obtener Valor del Dólar, modificable por el JT, y registra el importe original, su moneda y el valor utilizado para convertirlo a la moneda de la cotización. |
| A5 | 6 | Datos inválidos | El sistema indica los campos con error y vuelve al paso 5. |
| A6 | 6 | OT ya finalizada | Si la OT está en estado Finalizado, Entregado o Facturado, el sistema recalcula sus desvíos (RN40) con el nuevo costo real. Continúa en el paso 7. |
| A7 | 2 | Contratación no cotizada | El JT registra un servicio, insumo o repuesto que no estaba cotizado (por ejemplo, un tratamiento térmico no previsto), indicando la pieza, el nombre o descripción, el proveedor, el costo real, la moneda y la fecha. El sistema lo registra con costo cotizado cero y lo anota en el historial de la OT. Continúa en el paso 7. |
| A8 | 3 | Corrección de una contratación registrada | El JT selecciona una contratación ya registrada y modifica sus datos. El sistema registra la corrección en el historial de la OT y continúa en el paso 6. |
| A9 | 8 | Registrar otra contratación | El JT indica que desea registrar otra. Vuelve al paso 2. |
| A10 | Cualquier paso anterior al 6 | Cancelación | El JT cancela. No se registra la contratación. Fin del caso de uso. |
| A11 | 6 | Falla al registrar | El sistema deshace todos los cambios, informa la situación, conserva los datos ingresados y permite reintentar (RNF11, RNF13). |

#### Resultado
- **Éxito:** La contratación real queda registrada, vinculada a su componente cotizado (o como contratación no cotizada) y visible en los movimientos de la OT (CU-19). Los cambios de proveedor y las correcciones quedan en el historial de la OT. Si la OT estaba finalizada, sus desvíos quedan recalculados.
- **Fracaso:** El JT cancela o la operación falla: no se registra la contratación (A10, A11).

#### Observaciones
- no modifica el estado de la OT.
- Se admite en cualquier estado salvo Cancelado porque las facturas de los servicios tercerizados suelen llegar después de terminar el trabajo.
- Puede compartir pantalla con el CU-25: una única opción «Registrar compra o contratación» en la que el JT elige qué registra.
- El JT ve los importes cotizados y reales de los procesos tercerizados, del insumo de pintura y de los repuestos, pero no el precio hora de pintado (nivel b, RN42).

---

### CU-64 · Recotizar Cotización Vencida

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Cotización (EC) |
| **Actor secundario** | Servicio de Cotización del Dólar (SCD) |
| **Objetivo** | Recotizar una cotización vencida: crear una nueva cotización de la misma solicitud copiando sus ítems, componentes y condiciones comerciales, vinculada a la vencida como antecedente, para que el EC actualice sus importes y la emita. |
| **Precondición** | El EC inició sesión y está en el detalle de una cotización en estado Vencido cuya solicitud está En Cotización (CU-15 o CU-67). La opción de recotizar sólo se ofrece en ese caso. |
| **Reglas** | RN05, RN28 |
| **RNF** | — |
| **Inclusiones / extensiones** | Incluye los CU-65 Obtener Valor del Dólar (paso 2), 17 Registrar Ítem a partir de Cotización Anterior (copia de cada ítem, paso 6) y 14 Registrar Cotización (paso 8); extiende a los CU-15 Consultar Cotizaciones y 18 Modificar Cotización (A1 de ese caso de uso) |
| **Cambios de estado** | Cotización nueva: creación en Borrador (paso 6). Solicitud: EnCotización → EnCotización (autotransición agregarCotizacion(), T3) |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **EC:** selecciona la opción de recotizar la cotización. |
| 2 | **Sistema:** muestra los datos generales de la cotización vencida y propone para la nueva la misma moneda, el valor del dólar actual obtenido mediante el CU-65 Obtener Valor del Dólar (mostrando también el de la cotización vencida como referencia) y el plazo de validez parametrizado. |
| 3 | **EC:** verifica o modifica el valor del dólar, el plazo de validez y las observaciones. |
| 4 | **Sistema:** muestra los ítems de primer nivel de la cotización vencida y solicita seleccionar los que se copiarán, mostrándolos todos seleccionados. |
| 5 | **EC:** confirma la selección. |
| 6 | **Sistema:** crea la nueva cotización en estado Borrador con el número siguiente de la solicitud (por ejemplo, COT-123-3), con el EC como responsable y vinculada a la cotización vencida como su antecedente, y copia los ítems seleccionados aplicando para cada uno el CU-17 Registrar Ítem a partir de Cotización Anterior —pieza, documentos vinculados, componentes, material (con su presentación, medidas, largo total y densidad utilizada), procesos propios, tercerizados, pintura, repuestos y descuentos, con los importes tal como fueron cotizados—, junto con la condición de pago y la seña. |
| 7 | **Sistema:** señala los procesos propios cuyo costo hora difiere del precio vigente del catálogo e informa que los importes copiados deben revisarse. |
| 8 | Se ejecuta el CU-14 Registrar Cotización desde su paso 7, con la cotización creada. |
| 9 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 2 | Valor del dólar no disponible | Si el CU-65 no obtiene el valor, el sistema deja el campo vacío para que el EC lo ingrese. |
| A2 | 3 | Datos inválidos | Si el valor del dólar no es mayor a cero o el plazo de validez no es un entero mayor a cero, el sistema indica el error y vuelve al paso 3. |
| A3 | 5 | Ningún ítem seleccionado | El sistema informa que debe copiarse al menos un ítem y vuelve al paso 5. |
| A4 | 7 | Actualizar costos hora | El EC selecciona actualizar los costos hora señalados al precio vigente del catálogo. El sistema los reemplaza y recalcula los costos. Continúa en el paso 8. |
| A5 | Cualquier paso anterior al 6 | Cancelación | El EC cancela. No se crea ninguna cotización. Fin del caso de uso. |

#### Resultado
- **Éxito:** Existe una nueva cotización en estado Borrador, vinculada a la cotización vencida, con los ítems seleccionados copiados. La cotización vencida no se modifica y permanece en estado Vencido.
- **Fracaso:** El EC cancela: no se crea la cotización (A5).

#### Observaciones
- La moneda no puede cambiarse porque los importes copiados están expresados en ella (RN28).
- La actualización automática de los importes por variación del dólar sigue siendo un requerimiento futuro; el vínculo con la cotización reemplazada se incorpora en esta versión.
- Si la solicitud ya está Concretada o Desestimada, la opción no se ofrece: un nuevo pedido del cliente se registra como una nueva solicitud (RN05).
- Diferencia con el prototipo: hoy la cotización vencida no tiene la opción «Recotizar»; se crea una «Nueva cotización» vacía desde la solicitud (supuesto C7).

---

### CU-65 · Obtener Valor del Dólar

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · Abstracto |
| **Actor principal** | — |
| **Actor secundario** | Servicio de Cotización del Dólar (SCD) |
| **Objetivo** | Obtener del servicio externo de cotizaciones (DolarAPI) el valor de venta del tipo de dólar de referencia parametrizado y entregarlo al caso de uso que lo requiere para proponerlo o para convertir importes. |
| **Precondición** | Un caso de uso que requiere el valor del dólar lo invoca. |
| **Reglas** | RN18 |
| **RNF** | — |
| **Inclusiones / extensiones** | Lo incluyen los CU-9 Registrar Tipo de Proceso, 10 Modificar Tipo de Proceso, 11 Consultar Tipo de Proceso (incluido su historial de precios), 14 Registrar Cotización, 32 Registrar Facturación de Trabajo y 64 Recotizar Cotización Vencida; extiende a los CU-18 Modificar Cotización, 25 Registrar Compra de Material, 30 Registrar Finalización de Trabajo y 63 Registrar Contratación de Servicios y Compra de Insumos |
| **Cambios de estado** | — |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **Sistema:** obtiene el tipo de dólar de referencia parametrizado (CU-66). |
| 2 | **Sistema:** solicita al Servicio de Cotización del Dólar el valor del tipo de dólar de referencia. |
| 3 | **SCD:** responde con el valor de compra, el valor de venta y la fecha y hora de actualización. |
| 4 | **Sistema:** valida que la respuesta sea completa y que el valor de venta sea mayor a cero, y es así. |
| 5 | **Sistema:** devuelve al caso de uso invocante el valor de venta y su fecha y hora de actualización, que se muestran junto al valor propuesto. |
| 6 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 3 | El servicio no responde | Si el servicio no responde dentro del tiempo de espera o devuelve un error, el sistema informa que no pudo obtenerse el valor del dólar y devuelve al caso de uso invocante un valor vacío para que el actor lo ingrese manualmente. Fin del caso de uso. |
| A2 | 4 | Respuesta inválida | Si la respuesta está incompleta o el valor no es mayor a cero, el sistema procede como en A1. |

#### Resultado
- **Éxito:** El caso de uso invocante recibe el valor de venta del dólar de referencia y su fecha de actualización.
- **Fracaso:** El servicio no está disponible o responde con datos inválidos: el valor se ingresa manualmente (A1, A2).

#### Observaciones
- RN18: el precio hora de cada tipo de proceso se mantiene en pesos y su valor en dólares se obtiene dividiéndolo por el valor del dólar que devuelve este caso de uso; por eso ante una variación del tipo de cambio sólo cambia el valor en dólares.
- El valor obtenido es una propuesta: el actor del caso de uso invocante puede modificarlo, salvo cuando se usa sólo para mostrar el equivalente en dólares del catálogo.
- Se incorpora el actor Servicio de Cotización del Dólar (SCD): sistema externo (DolarAPI) que provee las cotizaciones de los distintos tipos de dólar en Argentina.
- A validar con el cliente: tipo de dólar de referencia (oficial, bolsa/MEP, blue, etc.) y si se usa el valor de venta.

---

### CU-66 · Modificar Parámetros del Sistema

| Campo | Valor |
|---|---|
| **Paquete** | RF12 · Administrar Parámetros del Sistema |
| **Categoría / Tipo** | Soporte · Concreto |
| **Actor principal** | Administrador del Sistema (AS) |
| **Actor secundario** | — |
| **Objetivo** | Modificar los parámetros del negocio administrables desde el sistema —plazo de validez por defecto de las cotizaciones, días para advertir sobre solicitudes con todas sus cotizaciones vencidas y tipo de dólar de referencia— sin intervención del desarrollador (RNF15). |
| **Precondición** | El AS inició sesión. |
| **Reglas** | — |
| **RNF** | RNF10 y RNF15 |
| **Inclusiones / extensiones** | No aplica |
| **Cambios de estado** | — |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **AS:** selecciona la opción de modificar los parámetros del sistema. |
| 2 | **Sistema:** muestra los valores vigentes de los parámetros: plazo de validez por defecto de las cotizaciones (en días hábiles), cantidad de días para advertir sobre solicitudes con todas sus cotizaciones vencidas y tipo de dólar de referencia (oficial, bolsa, contado con liquidación, blue, mayorista, tarjeta o cripto), y solicita modificarlos. |
| 3 | **AS:** modifica uno o más parámetros. |
| 4 | **Sistema:** valida que el plazo de validez y la cantidad de días sean enteros mayores a cero y que el tipo de dólar pertenezca a la lista, y son válidos. Muestra los valores anteriores y los nuevos y solicita confirmación. |
| 5 | **AS:** confirma. |
| 6 | **Sistema:** registra los nuevos valores con usuario y fecha y hora, conservando los anteriores. Los nuevos valores se aplican a las operaciones posteriores. |
| 7 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 4 | Valores inválidos | El sistema indica los parámetros con error y vuelve al paso 3. |
| A2 | 4 | Sin cambios | Si no se modificó ningún parámetro, el sistema lo informa. Fin del caso de uso. |
| A3 | 5 | El AS no confirma | No se registran cambios. Fin del caso de uso. |

#### Resultado
- **Éxito:** Los parámetros quedan actualizados y el cambio registrado con usuario, fecha y hora y valores anterior y nuevo.
- **Fracaso:** Sin cambios o el AS no confirma: los parámetros no cambian (A2, A3).

#### Observaciones
- Las cotizaciones ya creadas conservan el plazo de validez con el que se crearon.
- Los tipos de proveedor son una lista cerrada (material, servicio tercerizado, pintura, repuesto) y las presentaciones del material también, por lo que no son parámetros (RNF15).
- A validar: si el plazo de validez debe administrarlo un rol de negocio (EC) en lugar del AS, y si las credenciales de correo y WhatsApp (RNF21) se administran aquí.

---

### CU-67 · Consultar Solicitudes de Cotización

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Cotización (EC), Encargado de Recepción (ERP) |
| **Actor secundario** | — |
| **Objetivo** | Consultar las solicitudes de cotización registradas, buscándolas por número, cliente, fábrica, número de pedido o descripción, y ver el detalle de una solicitud con sus datos, su cliente, su documentación y sus cotizaciones, desde el que se accede a las acciones que admite. |
| **Precondición** | El usuario inició sesión con rol ERP o EC. |
| **Reglas** | RN42, RN45, RN48 |
| **RNF** | RNF05 y RNF17 |
| **Inclusiones / extensiones** | Lo extienden los CU-13, 14, 15, 62 y 68 (acciones desde la lista o el detalle) |
| **Cambios de estado** | — |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **Actor:** selecciona la opción Solicitudes. |
| 2 | **Sistema:** busca todas las solicitudes de cotización y las muestra paginadas, de la más reciente a la más antigua, con su número, cliente (encargado y fábrica), descripción, fecha de solicitud, estado y encargado de cotización asignado. Ofrece buscar por número, encargado, fábrica, número de pedido o descripción. |
| 3 | **Actor:** ingresa un texto de búsqueda. |
| 4 | **Sistema:** muestra, a medida que se escribe, las solicitudes que contienen el texto, sin distinguir mayúsculas ni acentos. |
| 5 | **Actor:** selecciona una solicitud. |
| 6 | **Sistema:** muestra su detalle: número, estado, fecha de solicitud, número de pedido del cliente, encargado de cotización asignado y descripción del trabajo; los datos del cliente (encargado, contacto, fábrica y código, rubro, CUIT y condición de pago); la documentación agrupada (PDF de la solicitud, planos, fotografías de pieza patrón y diseños 3D); y sus cotizaciones con número, estado, responsable, cantidad de ítems, precio final y fecha de vencimiento. Ofrece las acciones que admiten el estado de la solicitud y el rol del actor. |
| 7 | **Actor:** finaliza la consulta. |
| 8 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 2 | Sin solicitudes registradas | El sistema informa que todavía no hay solicitudes registradas y, si el actor es ERP, ofrece registrar la primera (CU-13). Fin del caso de uso. |
| A2 | 4 | Sin resultados | El sistema informa que no hay solicitudes que coincidan con la búsqueda y ofrece limpiarla. Vuelve al paso 3. |
| A3 | 2 | Registrar solicitud | Si el actor es ERP, selecciona registrar una solicitud y se ejecuta el CU-13 Registrar Solicitud de Cotización. |
| A4 | 6 | Solicitud cerrada | Si la solicitud está Concretada, el sistema lo indica y que no admite nuevas cotizaciones; si está Desestimada, indica además la fecha, el usuario y el motivo de la desestimación. No ofrece acciones sobre la solicitud. Continúa en el paso 7. |
| A5 | 6 | Ver documentación | El actor selecciona un archivo: el sistema muestra los PDF y las fotografías en un visor y descarga sin alteración los demás formatos (RNF17). Continúa en el paso 6. |
| A6 | 6 | Ver una cotización | El actor selecciona una cotización y se ejecuta el CU-15 Consultar Cotizaciones con su detalle. |
| A7 | 6 | Acciones del EC. Si la solicitud está Pendiente o En Cotización y el actor es EC, puede cotizarla —«Cotizar» si no tiene cotizaciones, «Nueva cotización» si ya tiene— (CU-14) o desestimarla (CU-62) | Se ejecuta el caso de uso seleccionado. |
| A8 | 6 | Acción del ERP. Si la solicitud está Pendiente o En Cotización y el actor es ERP, puede modificarla (CU-68) | Diferencia con el prototipo: el detalle no tiene la opción «Modificar». |
| A9 | 6 | Ver el encargado | El actor selecciona ver el encargado cliente y se ejecuta el CU-3 Consultar Cliente. |

#### Resultado
- **Éxito:** El actor visualiza las solicitudes y, si lo desea, el detalle de una de ellas.
- **Fracaso:** No existen solicitudes registradas o que coincidan con la búsqueda (A1, A2).

#### Observaciones
- El EC consulta las solicitudes en modo lectura para poder cotizarlas; sólo el ERP las registra y modifica.
- Diferencia con los requerimientos: el prototipo no tiene la cola de trabajo del EC (RN48: filtro o vista por defecto «asignadas a mí») ni el aviso de solicitudes con todas sus cotizaciones vencidas (RN45).
- Hay que decidir si se agregan al prototipo o se ajustan las reglas.
- Pendiente de relevamiento (visibilidad de la información por rol, RN42): hoy el ERP ve el precio final de las cotizaciones en el detalle.

---

### CU-68 · Modificar Solicitud de Cotización

| Campo | Valor |
|---|---|
| **Paquete** | RF08 · Gestionar Solicitudes de Cotización y Cotizaciones |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Recepción (ERP) |
| **Actor secundario** | — |
| **Objetivo** | Modificar los datos de una solicitud de cotización abierta —encargado cliente, fecha, referencia, descripción y documentación— y reasignarla a otro encargado de cotización. |
| **Precondición** | El ERP inició sesión y está en el detalle de una solicitud en estado Pendiente o En Cotización (CU-67). La opción de modificar sólo se ofrece en esos estados. |
| **Reglas** | RN47 |
| **RNF** | RNF03, RNF10 y RNF17 |
| **Inclusiones / extensiones** | Extiende al CU-67 Consultar Solicitudes de Cotización |
| **Cambios de estado** | — |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **ERP:** selecciona la opción de modificar la solicitud. |
| 2 | **Sistema:** muestra los datos modificables de la solicitud, con el mismo formulario de su registro (CU-13): encargado cliente, fecha de solicitud, número de pedido o referencia del cliente, descripción, documentación y encargado de cotización asignado. |
| 3 | **ERP:** agrega documentación y selecciona otro encargado de cotización. |
| 4 | **Sistema:** valida que los archivos tengan un formato permitido y no superen los 50 MB, y que el encargado de cotización seleccionado sea un usuario activo con ese rol, y son válidos. Muestra los valores anteriores y los nuevos y solicita confirmación. |
| 5 | **ERP:** confirma. |
| 6 | **Sistema:** registra las modificaciones con usuario, fecha y hora y valores anterior y nuevo, y asocia la documentación a la solicitud. La solicitud pasa a la cola de trabajo del nuevo encargado de cotización. |
| 7 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 3 | Cambio del encargado cliente | Si la solicitud está Pendiente, el ERP puede seleccionar cualquier encargado cliente activo; si está En Cotización, sólo uno de la misma fábrica, porque sus cotizaciones y piezas pertenecen a ella. Continúa en el paso 4. |
| A2 | 3 | Quitar documentación | El ERP quita un archivo. Si está vinculado a algún ítem de cotización, el sistema informa que no puede quitarse (RN47) y lo conserva. Continúa en el paso 4. |
| A3 | 3 | Modificar fecha, referencia o descripción | El ERP modifica esos datos. El sistema valida que la fecha no sea posterior a la actual y que la descripción no quede vacía. Continúa en el paso 4. |
| A4 | 4 | Datos inválidos | El sistema indica los campos con error y vuelve al paso 3. |
| A5 | 3 | Sin encargados de cotización activos | Si no existe otro usuario activo con rol EC, el sistema informa que no es posible reasignar la solicitud y conserva el encargado actual. |
| A6 | 5 | El ERP no confirma | No se registran cambios. Fin del caso de uso. |

#### Resultado
- **Éxito:** La solicitud queda modificada y, si se reasignó, en la cola de trabajo del nuevo encargado de cotización. Las modificaciones quedan registradas con usuario, fecha y hora y valores anterior y nuevo.
- **Fracaso:** El ERP no confirma: la solicitud no cambia (A6).

#### Observaciones
- Diferencia con el prototipo: no hay pantalla de modificación de la solicitud.
- Esta descripción usa el formulario del CU-13.
- La reasignación resuelve el caso de un EC dado de baja: los CU-8 Registrar Baja de Usuario y 48 Registrar Baja de Empleado advierten si el usuario tiene solicitudes abiertas asignadas.
- Las modificaciones quedan en el historial de modificaciones de la solicitud (RNF10).

---

### CU-69 · Calcular Cantidad de Material

| Campo | Valor |
|---|---|
| **Paquete** | RF06 · Administrar Materiales |
| **Categoría / Tipo** | Esencial · Concreto |
| **Actor principal** | Encargado de Cotización (EC), Jefe de Taller (JT) |
| **Actor secundario** | — |
| **Objetivo** | Calcular el peso del material necesario a partir de su presentación, sus medidas, el largo total y la densidad del material. |
| **Precondición** | El actor inició sesión. Se inicia desde el menú o durante la carga de un material en el CU-14.1 (paso 7) o en el CU-25 (paso 5). |
| **Reglas** | RN50 |
| **RNF** | RNF01, RNF03 y RNF16 |
| **Inclusiones / extensiones** | Extiende a los CU-14.1 Registrar Ítem de Cotización (A21) y 25 Registrar Compra de Material (A10) |
| **Cambios de estado** | — |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **Actor:** selecciona la opción de calcular la cantidad de material. |
| 2 | **Sistema:** muestra los materiales activos y las ocho presentaciones disponibles con su imagen (RN50), y solicita seleccionar un material y una presentación. |
| 3 | **Actor:** selecciona el material y la presentación. |
| 4 | **Sistema:** muestra la imagen de la presentación con sus medidas señaladas y la densidad del material, y solicita las medidas y el largo total, en milímetros, incluido el sobrante previsto. |
| 5 | **Actor:** ingresa las medidas y el largo total. |
| 6 | **Sistema:** valida los datos ingresados, y son válidos. Calcula la sección y el peso total (RN50) y muestra el peso en kilogramos y el largo total en metros, aclarando que son valores teóricos. |
| 7 | **Actor:** acepta el resultado. |
| 8 | **Sistema:** completa en el caso de uso invocante el material, la presentación, las medidas, el largo total y la cantidad, en kilogramos o en metros según la unidad de medida elegida. |
| 9 | Fin del CU. |

#### Alternativas y excepciones

| ID | Paso | Condición | Comportamiento |
|---|---|---|---|
| A1 | 1 | Desde el menú | El resultado sólo se muestra y no se guarda. En el paso 7 el actor puede realizar otro cálculo (vuelve al paso 2) o salir. Fin del caso de uso. |
| A2 | 2 | Material ya cargado | Si el caso de uso invocante ya tiene un material seleccionado, el sistema lo muestra preseleccionado. Continúa en el paso 3. |
| A3 | 4 | Material sin densidad | El sistema solicita una densidad válida sólo para este cálculo e informa que falta cargarla en el catálogo (CU-38). Continúa en el paso 5. |
| A4 | 6 | Datos inválidos | Si algún valor no es mayor a cero o las medidas son imposibles (por ejemplo, un espesor mayor al radio de un tubo), el sistema indica el campo con error y vuelve al paso 5. |
| A5 | 7 | Corregir | El actor cambia el material o la presentación (vuelve al paso 2) o las medidas (vuelve al paso 4). |
| A6 | Cualquier paso anterior al 8 | Cancelación | El actor cancela. No se completa ningún dato en el caso de uso invocante. Fin del caso de uso. |

#### Resultado
- **Éxito:** La cantidad queda completada en el caso de uso invocante, con la presentación, las medidas, el largo total y la densidad utilizada, o se muestra en pantalla si se inició desde el menú.
- **Fracaso:** El actor cancela: no se completa ningún dato (A6).

#### Observaciones
- El uso de la calculadora es opcional: la cantidad puede ingresarse a mano, y el resultado, ajustarse antes de confirmar el material.
- Las presentaciones forman una lista cerrada. Agregar una requiere desarrollo, porque cada una tiene sus medidas y su forma de cálculo (RNF15).
- La densidad utilizada se conserva en la cotización o en la compra: un cambio posterior en el catálogo no las altera.
- El CU-69 (calculadora de material) está definido, pero sin sprint asignado (DTC-293). Hasta entonces la presentación se carga como texto, con sus medidas; la cantidad se ingresa a mano y no se solicita el largo total.

---
