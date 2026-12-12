# 04 · Actores y casos de uso

> Fuente: Casos de Uso V1.3 (§1.1–1.5).

---

## 1. Actores

### 1.1 Catálogo

| Sigla | Actor | Tipo | Rol frente al sistema | Hereda de |
|---|---|---|---|---|
| US | **Usuario** | Persona (abstracto) | Cualquier persona autorizada. Se autentica, cambia su contraseña y cierra sesión. | — |
| JT | **Jefe de Taller** | Persona | Encargado de producción: coordina y supervisa la ejecución de las OT en el taller, el avance de la producción y el abastecimiento de materiales, servicios tercerizados, pintura y repuestos. Puede cambiar y dar de alta proveedores y registrar los costos reales de esas compras y contrataciones. **No accede a la información comercial** (costo de la mano de obra propia, precios, descuentos, seña ni negociación con el cliente, RN42). | US |
| ERP | **Encargado de Recepción** | Persona | Contacto inicial con el cliente y gestión administrativa de la recepción y entrega de trabajos (solicitudes, OC, remitos, facturas) y de la **cancelación de trabajos** acordada con el cliente. Mantiene clientes, fábricas y rubros. | US |
| ER | **Encargado de Reportes** | Persona | Obtiene información estadística y gerencial para el seguimiento de la empresa y la toma de decisiones. | US |
| AT | **Administrativo Técnico** | Persona | Mantiene la información técnica usada para planificar y ejecutar trabajos: catálogos de materiales, tipos de proceso y proveedores. | US |
| EC | **Encargado de Cotización** | Persona | Elabora y administra las cotizaciones: evalúa trabajos anteriores, calcula presupuestos y genera la documentación. **Hereda del AT**, por lo que durante una cotización puede dar de alta materiales, proveedores y tipos de proceso. | AT (→ US) |
| AS | **Administrador del Sistema** | Persona | Administra el sistema y la seguridad de acceso: empleados, cuentas de usuario y asignación de roles. | US |
| SC | **Servidor de Correo** | Sistema externo | Envía correos electrónicos (SMTP, RNF19). Actor secundario. | — |
| SM | **Servidor de Mensajería** | Sistema externo | Mensajería instantánea: API oficial de WhatsApp Business (RNF20). Actor secundario. | — |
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

---

## 2. Catálogo de casos de uso

**Categoría:** E = esencial · S = soporte. **Tipo:** todos concretos, salvo CU-14.1, CU-14.2 y CU-14.3, que son **abstractos**.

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

### 2.2 Usuarios, empleados y sesión — RF02, RF04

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
| CU-37 | Registrar Material | Registrar un nuevo material para usar en cotizaciones. | AT | — | S (extiende CU-14.1) |
| CU-38 | Modificar Material | Actualizar un material. | AT | — | S |
| CU-39 | Consultar Materiales | Consultar los materiales. | AT | — | S |
| CU-40 | Registrar Baja de Material | Baja lógica de un material. | AT | — | S |
| CU-55 | Consultar Historial de Compras a Proveedores | Consultar las compras de material a proveedores (material, calidad, presentación, cantidad, precio unitario, fecha), filtrando por proveedor, material y fechas. | EC, JT | — | S (extiende CU-35) |

### 2.4 Solicitudes y cotización — RF08, RF09

| CU | Nombre | Objetivo | AP | AS | Cat. |
|---|---|---|---|---|---|
| CU-13 | Registrar Solicitud de Cotización | Registrar una solicitud recibida por mail o WhatsApp con fecha, descripción, cliente y su documentación, si la hay (PDF de la solicitud, planos, fotos de pieza patrón o diseños 3D), asignarle un número correlativo y asignarla al encargado de cotización seleccionado, dejándola en `Pendiente`. | ERP | — | E |
| CU-14 | Registrar Cotización | Crear una cotización de una solicitud cargando datos generales (validez y moneda, que queda fija); al confirmarlos se crea en `Borrador` con un número derivado del de la solicitud (`COT-123-1`). Cotizar cada ítem en secuencia, calcular su costo total (costos de lote y por unidad) y su precio unitario y total, y emitir la cotización. Incluye CU-14.1 y CU-14.3. | EC | — | E |
| CU-14.1 | Registrar Ítem de Cotización | Registrar un ítem —identificación, cantidad, plazo de entrega en días hábiles, material, procesos propios, procesos tercerizados, pintura y repuestos— calculando su costo total (costos de lote y por unidad) y su precio unitario y total. **Abstracto**, incluido por CU-14, CU-18 y CU-14.2. | EC | — | E |
| CU-14.2 | Registrar Componentes de Conjunto | Registrar los componentes de un ítem de tipo conjunto o reparación con su cantidad por conjunto, calculando su cantidad efectiva, en cualquier nivel de profundidad. **Abstracto**, extiende CU-14.1. | EC | — | E |
| CU-14.3 | Aplicar Condiciones Comerciales | Registrar la condición de pago de la cotización (sugerida a partir de la condición de pago de la fábrica y modificable), el descuento general y los descuentos por ítem (porcentuales y acumulables) y la seña, recalculando los precios. **Abstracto**, incluido por CU-14 y CU-18. | EC | — | E |
| CU-15 | Consultar Cotizaciones | Visualizar las cotizaciones, ordenadas por fecha de solicitud de la más reciente a la más antigua, filtrando por cliente, fábrica, nº de plano (incluido el código interno de las piezas sin plano), estado, responsable de la cotización (el usuario que la creó), descripción del trabajo de la solicitud e intervalo de fechas de solicitud, y abrir el detalle de una cotización, desde el que el EC puede retomar un borrador. | EC, ERP | — | E |
| CU-16 | Consultar Historial de Cotizaciones de una Pieza | Consultar por nº de plano las cotizaciones anteriores de todas sus revisiones y variantes, agrupadas por pieza, con fecha, adjudicación, dólar del momento, desvío y observaciones, con acceso a la hoja de ruta y al detalle. | EC | — | E (extiende CU-14.1) |
| CU-17 | Generar Cotización a partir de Cotización Anterior | Iniciar la cotización de una pieza ya cotizada partiendo de una cotización anterior (de la misma pieza o de otra revisión o variante del mismo nº de plano), con procesos y costos precargados y modificables. | EC | — | E (extiende CU-16) |
| CU-18 | Modificar Cotización | Modificar una cotización en `Borrador` o `Cotizado`: descuentos porcentuales generales o por ítem, señas, condición de pago, datos generales, piezas, materiales, procesos, proveedores y cantidades. Toda modificación queda en el historial. Incluye CU-14.1 y CU-14.3. **Si la cotización está vencida**, el sistema genera directamente una nueva cotización de la misma solicitud (`COT-123-n`) en `Borrador`, a partir de la vencida (CU-17), cuyos importes el EC actualiza manualmente. | EC | — | E |
| CU-20 | Generar Informe de Cotización | Generar el PDF con el formato de Tornería Castro: plazo de validez, condición de pago y, por ítem, descripción, cantidad, precio unitario, precio total y plazo de entrega. El EC elige el nivel de detalle entre opciones cerradas (componentes: no mostrar, descripción sin precio o con precio; descuentos: discriminados o incluidos), **sin informar nunca costos internos**. | EC | — | E (extiende CU-14) |
| CU-21 | Enviar Informe de Cotización | Enviar el informe al cliente por mail o WhatsApp. | EC | SC, SM | E (extiende CU-20) |
| CU-22 | Verificar Validez de Oferta de Cotización | Diariamente, pasar a `Vencido` las cotizaciones `Cotizado` cuyo plazo de validez venció (habitualmente 7 días). Al vencer, la cotización pide a su solicitud que evalúe su cierre. | T | — | E |
| CU-62 | Registrar Desestimación de Solicitud de Cotización | Registrar que la demanda de una solicitud terminó sin trabajo, con su motivo, siempre que ninguna de sus cotizaciones esté adjudicada ni cotizada vigente; elimina sus borradores y deja la solicitud en `Desestimada`. | EC | — | E |

### 2.5 Trabajos adjudicados — RF10

| CU | Nombre | Objetivo | AP | AS | Cat. |
|---|---|---|---|---|---|
| CU-19 | Consultar Órdenes de Trabajo | Consultar las OT **en cualquier estado**, mostrando por defecto las que aún no fueron facturadas ni canceladas, filtrando por estado y descripción; muestra descripción, cotización de origen, estado, fecha de entrega y cantidad de piezas. | JT | — | E |
| CU-23 | Registrar Orden de Compra | Registrar la aprobación total o parcial: los ítems pasan a adjudicados y la cotización a `Adjudicado`/`AdjudicadoParcial`, **fijando el precio** (el precio unitario de cada ítem adjudicado puede ajustarse, con observaciones; la OC es única y los ítems no adjudicados no pueden adjudicarse después) y generando las OT en `PteCompraMaterial`. Al adjudicarse, la cotización pide a su solicitud que evalúe su cierre. | ERP | — | E |
| CU-24 | Registrar Cancelación de Trabajo | Cancelar un trabajo adjudicado aún no finalizado, registrando el motivo. | ERP | — | E |
| CU-25 | Registrar Compra de Material | Registrar la compra de material de una pieza adjudicada, con cambios de proveedor o material (calidad, presentación, cantidad) respecto de lo cotizado y el precio real total. Puede registrar un proveedor nuevo (CU-33). OT → `MaterialPedido`. | JT | — | E |
| CU-26 | Registrar Recepción de Material | Registrar la llegada del material. OT → `PteConstruccion`. | JT | — | E |
| CU-27 | Registrar Inicio de Construcción de Trabajo | Registrar el inicio de la construcción y generar la hoja de ruta con los procesos planificados, que pueden modificarse (cambios al historial). OT → `EnConstruccion`. | JT | — | E |
| CU-28 | Modificar Hoja de Ruta | Cambiar los procesos propios planificados (tipo, descripción y horas) de un trabajo adjudicado sin modificar el precio, registrando los cambios en el historial. | JT | — | E |
| CU-29 | Validar Plazo de Entrega de Trabajo | Diariamente, marcar como demorados los trabajos no finalizados cuya fecha de entrega pactada pasó, sin cambiar su estado. | T | — | E |
| CU-30 | Registrar Finalización de Trabajo | Registrar la hoja de ruta completa (responsables, tiempos reales, observaciones) y el material real, calculando el desvío. OT → `Finalizado`. | JT | — | E |
| CU-31 | Registrar Entrega de Trabajo | Registrar la entrega con su nº de remito. OT → `Entregado`. | ERP | — | E |
| CU-32 | Registrar Facturación de Trabajo | Registrar la facturación con su nº de factura. OT → `Facturado`. | ERP | — | E |
| CU-63 | Registrar Contratación a Proveedores | Registrar, para una OT, la contratación de servicios tercerizados y la compra de insumo de pintura y repuestos, confirmando o cambiando el proveedor cotizado y registrando el costo real, que queda en el historial y se usa en el cálculo del desvío (RN35, RN40). | JT | — | E |

### 2.6 Reportes y consultas gerenciales — RF09, RF11

| CU | Nombre | Objetivo | AP | AS | Cat. |
|---|---|---|---|---|---|
| CU-49 | Generar Reporte Mensual de Facturación | Total facturado a un cliente en un mes. | ER | — | E |
| CU-50 | Generar Reporte Anual de Facturación por Rubro | Total facturado de un rubro en un año. | ER | — | E |
| CU-51 | Generar Estadísticas de Desvíos de Cotizaciones | Desvío promedio de las cotizaciones adjudicadas y entregadas, filtrando por mes, cliente y encargado de cotización (responsable de la cotización): tiempo real vs. planificado por proceso, material comprado vs. planificado y precio hora real. | ER | — | E |
| CU-56 | Consultar Trabajos Realizados | Consultar los trabajos ejecutados filtrando por fábrica, material y descripción, con acceso a cotización de origen, hoja de ruta y desvíos. | ER | — | E |
| CU-57 | Generar Estadística de Efectividad de Adjudicación de Presupuestos | Proporción de solicitudes concretadas sobre el total de solicitudes concretadas y desestimadas en el período, filtrando por período, cliente y encargado de cotización asignado a la solicitud. | ER | — | E |

**Control:** 12 + 11 + 13 + 13 + 12 + 5 = **66 CU** (CU-01 a CU-63, más CU-14.1, CU-14.2 y CU-14.3).

---

## 3. Relaciones entre casos de uso

| Relación | CU origen | CU destino | Condición / punto de extensión |
|---|---|---|---|
| `«include»` | CU-14 Registrar Cotización | CU-14.1 Registrar Ítem de Cotización | Paso 9: por cada ítem |
| `«include»` | CU-14 Registrar Cotización | CU-14.3 Aplicar Condiciones Comerciales | Paso 12 |
| `«include»` | CU-18 Modificar Cotización | CU-14.1 Registrar Ítem de Cotización | Modificación de un ítem |
| `«include»` | CU-18 Modificar Cotización | CU-14.3 Aplicar Condiciones Comerciales | Modificación de las condiciones comerciales |
| `«include»` | CU-14.2 Registrar Componentes de Conjunto | CU-14.1 Registrar Ítem de Cotización | Paso 6: por cada componente |
| `«extend»` | CU-14.2 Registrar Componentes de Conjunto | CU-14.1 Registrar Ítem de Cotización | Paso 7: ítem de tipo conjunto o reparación (A1) |
| `«extend»` | CU-58 Registrar Fábrica | CU-13 Registrar Solicitud | La fábrica del cliente solicitante no está registrada (A4) |
| `«extend»` | CU-01 Registrar Cliente | CU-13 Registrar Solicitud | El encargado cliente solicitante no está registrado (A4) |
| `«extend»` | CU-16 Consultar Historial de una Pieza | CU-14.1 Registrar Ítem de Cotización | Pasos 5 a 22: el EC elige la opción «Consultar historial» (A5) |
| `«extend»` | CU-17 Cotización a partir de Anterior | CU-16 Consultar Historial | El EC elige usar una cotización anterior como base (A5 del CU-14.1) |
| `«extend»` | CU-37 Registrar Material | CU-14.1 Registrar Ítem de Cotización | Paso 7: material inexistente (A6) |
| `«extend»` | CU-09 Registrar Tipo de Proceso | CU-14.1 Registrar Ítem de Cotización | Paso 10: tipo de proceso inexistente (A8) |
| `«extend»` | CU-33 Registrar Proveedor | CU-14.1 Registrar Ítem de Cotización | Pasos 7, 13, 15 y 17: proveedor inexistente (A7) |
| `«extend»` | CU-33 Registrar Proveedor | CU-25 Registrar Compra de Material | Proveedor nuevo al comprar el material |
| `«extend»` | CU-20 Generar Informe | CU-14 Registrar Cotización | Paso 15: el EC elige generar el informe (A11) |
| `«extend»` | CU-21 Enviar Informe | CU-20 Generar Informe | El EC elige enviar el informe generado |
| `«extend»` | CU-55 Historial de Compras a Proveedores | CU-35 Consultar Proveedor | Consulta del historial desde el proveedor |

> CU-18, ante una cotización vencida, genera una nueva cotización de la misma solicitud a partir de la vencida, con el mismo mecanismo de precarga que CU-17.

---

## 4. Diagramas de casos de uso (Mermaid)

> Mermaid no tiene diagrama de casos de uso nativo: se representa con `flowchart`. Actores = rectángulos; CU = óvalos; `-.->|extend|` = extensión (flecha de la extensión hacia la base); `-.->|include|` = inclusión (flecha de la base hacia el incluido).

### 4.1 Vista de casos de uso esenciales

```mermaid
flowchart LR
    EC[/Encargado de Cotización/]
    ERP[/Encargado de Recepción/]
    JT[/Jefe de Taller/]
    ER[/Encargado de Reportes/]
    US[/Usuario/]
    T[/Temporizador/]
    SC[/Servidor de Correo/]
    SM[/Servidor de Mensajería/]

    subgraph SIS[Sistema de Gestión Tornería Castro]
        direction TB
        CU13([13 Registrar Solicitud de Cotización])
        CU01([01 Registrar Cliente])
        CU62([62 Registrar Desestimación de Solicitud])
        CU14([14 Registrar Cotización])
        CU141([14.1 Registrar Ítem de Cotización])
        CU142([14.2 Registrar Componentes de Conjunto])
        CU143([14.3 Aplicar Condiciones Comerciales])
        CU15([15 Consultar Cotizaciones])
        CU16([16 Consultar Historial de Cotizaciones de una Pieza])
        CU17([17 Generar Cotización a partir de Anterior])
        CU18([18 Modificar Cotización])
        CU20([20 Generar Informe de Cotización])
        CU21([21 Enviar Informe de Cotización])
        CU09([09 Registrar Tipo de Proceso])
        CU33([33 Registrar Proveedor])
        CU37([37 Registrar Material])
        CU22([22 Verificar Validez de Oferta])
        CU23([23 Registrar Orden de Compra])
        CU24([24 Registrar Cancelación de Trabajo])
        CU31([31 Registrar Entrega de Trabajo])
        CU32([32 Registrar Facturación de Trabajo])
        CU19([19 Consultar Órdenes de Trabajo])
        CU25([25 Registrar Compra de Material])
        CU63([63 Registrar Contratación a Proveedores])
        CU26([26 Registrar Recepción de Material])
        CU27([27 Registrar Inicio de Construcción])
        CU28([28 Modificar Hoja de Ruta])
        CU30([30 Registrar Finalización de Trabajo])
        CU29([29 Validar Plazo de Entrega])
        CU49([49 Reporte Mensual de Facturación])
        CU50([50 Reporte Anual de Facturación por Rubro])
        CU51([51 Estadísticas de Desvíos])
        CU56([56 Consultar Trabajos Realizados])
        CU57([57 Efectividad de Adjudicación])
        CU52([52 Cerrar Sesión])
        CU53([53 Iniciar Sesión])
        CU54([54 Cambiar Contraseña])
    end

    EC --- CU14 & CU15 & CU16 & CU18 & CU20 & CU21 & CU62
    CU21 --- SC
    CU21 --- SM
    ERP --- CU13 & CU23 & CU24 & CU31 & CU32
    JT --- CU19 & CU25 & CU63 & CU26 & CU27 & CU28 & CU30
    ER --- CU49 & CU50 & CU51 & CU56 & CU57
    US --- CU52 & CU53 & CU54
    T --- CU22 & CU29

    CU14 -.->|include| CU141
    CU14 -.->|include| CU143
    CU18 -.->|include| CU141
    CU18 -.->|include| CU143
    CU142 -.->|include| CU141
    CU142 -.->|extend| CU141
    CU01 -.->|extend| CU13
    CU16 -.->|extend| CU141
    CU17 -.->|extend| CU16
    CU37 -.->|extend| CU141
    CU09 -.->|extend| CU141
    CU33 -.->|extend| CU141
    CU33 -.->|extend| CU25
    CU20 -.->|extend| CU14
    CU21 -.->|extend| CU20
```

### 4.2 Vista de casos de uso de soporte

```mermaid
flowchart LR
    ERP[/Encargado de Recepción/]
    AT[/Administrativo Técnico/]
    JT[/Jefe de Taller/]
    EC[/Encargado de Cotización/]
    AS[/Administrador del Sistema/]

    subgraph CLI[Clientes, fábricas y rubros]
        CU01([01 Registrar Cliente])
        CU02([02 Modificar Cliente])
        CU03([03 Consultar Clientes])
        CU04([04 Registrar Baja de Cliente])
        CU58([58 Registrar Fábrica])
        CU59([59 Modificar Fábrica])
        CU60([60 Consultar Fábricas])
        CU61([61 Registrar Baja de Fábrica])
        CU41([41 Registrar Rubro])
        CU42([42 Modificar Rubro])
        CU43([43 Consultar Rubros])
        CU44([44 Registrar Baja de Rubro])
    end

    subgraph CAT[Catálogos técnicos]
        CU09([09 Registrar Tipo de Proceso])
        CU10([10 Modificar Tipo de Proceso])
        CU11([11 Consultar Tipo de Proceso])
        CU12([12 Registrar Baja de Tipo de Proceso])
        CU33([33 Registrar Proveedor])
        CU34([34 Modificar Proveedor])
        CU35([35 Consultar Proveedores])
        CU36([36 Registrar Baja de Proveedor])
        CU55([55 Historial de Compras a Proveedores])
        CU37([37 Registrar Material])
        CU38([38 Modificar Material])
        CU39([39 Consultar Materiales])
        CU40([40 Registrar Baja de Material])
    end

    subgraph SEG[Empleados y usuarios]
        CU45([45 Registrar Empleado])
        CU46([46 Modificar Empleado])
        CU47([47 Consultar Empleados])
        CU48([48 Registrar Baja de Empleado])
        CU05([05 Registrar Usuario])
        CU06([06 Modificar Usuario])
        CU07([07 Consultar Usuario])
        CU08([08 Registrar Baja de Usuario])
    end

    ERP --- CU01 & CU02 & CU03 & CU04 & CU58 & CU59 & CU60 & CU61 & CU41 & CU42 & CU43 & CU44
    AT --- CU09 & CU10 & CU11 & CU12 & CU33 & CU34 & CU35 & CU36 & CU37 & CU38 & CU39 & CU40
    JT --- CU33 & CU55
    EC --- CU55
    AS --- CU45 & CU46 & CU47 & CU48 & CU05 & CU06 & CU07 & CU08
    CU55 -.->|extend| CU35
```

---

## 5. Descripciones de casos de uso

> Están descriptos en detalle los CU-13, CU-14, CU-14.1, CU-14.2 y CU-14.3 (Casos de Uso V1.3 §1.5). Para el resto, el objetivo del catálogo (§2) más las reglas de negocio vinculadas son la especificación vigente.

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
| **Actor secundario** | — |
| **Objetivo** | Elaborar y emitir una cotización para una solicitud de cotización, registrando sus datos generales, sus ítems y sus condiciones comerciales. |
| **Precondición** | El EC inició sesión. Existe una solicitud de cotización en estado `Pendiente` o `EnCotizacion`. |
| **Reglas** | RN04, RN05, RN09, RN25, RN28, RN29, RN31, RN32, RN45, RN48 |
| **RNF** | RNF01, RNF03, RNF13 |
| **Inclusiones / extensiones** | Incluye CU-14.1 y CU-14.3. Lo extiende CU-20. |
| **Cambios de estado** | `Cotizacion`: creación en `Borrador` (paso 6), `Borrador` → `Cotizado` (paso 15), eliminación del borrador (A10) · `SolicitudCotizacion`: `Pendiente` → `EnCotizacion` (paso 6), `EnCotizacion` → `Pendiente` (A10) |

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
| A10 | > 6 | Eliminar el borrador | El sistema solicita confirmación. Si confirma, elimina la cotización con todos sus ítems y, si era la única cotización de la solicitud, la vuelve a `Pendiente`; fin del CU. Si no confirma, continúa donde estaba. |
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
| **Reglas** | RN06, RN07, RN10, RN12, RN14, RN16, RN17, RN19–RN25, RN32, RN47 |
| **RNF** | RNF01, RNF03, RNF11, RNF16 |
| **Inclusiones / extensiones** | Lo incluyen CU-14, CU-18 y CU-14.2. Lo extienden CU-14.2 (paso 7), CU-16 y CU-17 (A5) y CU-09, CU-33 y CU-37 (altas durante la carga). |

#### Secuencia principal

| # | Acción |
|---|---|
| 1 | **Sistema:** muestra la documentación de la solicitud de origen y solicita el tipo de ítem: pieza individual, conjunto o reparación. |
| 2 | **EC:** selecciona pieza individual. |
| 3 | **Sistema:** muestra la documentación de la solicitud y solicita seleccionar cero o más archivos que corresponden al ítem (planos, fotografías de pieza patrón o diseños 3D) e ingresar el número de plano y, si el plano la indica, su revisión. |
| 4 | **EC:** selecciona los archivos e ingresa el número de plano y la revisión. |
| 5 | **Sistema:** busca, en la fábrica de la solicitud, piezas con ese número de plano y revisión, y no encuentra ninguna. Solicita el nombre de la pieza, la descripción del ítem, la cantidad y el plazo de entrega en días hábiles. |
| 6 | **EC:** ingresa nombre de la pieza, descripción del ítem, cantidad y plazo de entrega. |
| 7 | **Sistema:** valida los datos, y son válidos. Solicita los datos del material: material del catálogo (tipo y calidad), presentación, proveedor, cantidad estimada para todas las unidades del ítem y precio por kilogramo —o por metro si la presentación es caño o cilindro hueco— en la moneda de la cotización. |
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
| A18 | 6 (en edición) | Cambio de cantidad | El sistema recalcula los costos por unidad y las cantidades efectivas de los componentes, pero no los costos de lote, y advierte que deben revisarse el material, los procesos tercerizados y el insumo de pintura (RN32). |
| A19 | 5 | Pieza existente | El sistema encuentra una pieza de la fábrica con ese número de plano y revisión y la muestra con su nombre e indica cuántas cotizaciones emitidas anteriores tiene, sin contar los borradores, y no las muestra. El EC confirma que el ítem corresponde a esa pieza. El sistema no solicita el nombre de la pieza, precarga la descripción del ítem con él y continúa en el paso 6. |
| A20 | 5 | Otras revisiones o variantes | Si existen piezas de la fábrica con ese número de plano en otra revisión, o variantes de la misma revisión, el sistema las muestra. El EC elige una (continúa como en A19), confirma que es una revisión nueva, o registra una variante nueva indicando en qué se diferencia; en estos dos casos el sistema registrará una nueva pieza y continúa en el paso 5 (RN07). |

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
- La condición de pago es una sola para toda la cotización y se informa al cliente (RN02, RN30).
