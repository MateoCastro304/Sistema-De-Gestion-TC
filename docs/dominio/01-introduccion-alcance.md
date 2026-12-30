# 01 · Introducción, propuesta y alcance

> Fuente: ERS V1.5 §1, §2, §2.1–2.4. Convenciones en `00-indice-y-convenciones.md`.

---

## 1. Contexto del negocio

Trasladado a la [visión general, «Propósito»](../vision-general.md#propósito): el negocio, «el camino de la pieza» y el problema de la situación actual.

## 2. Propósito del sistema

Trasladado a la [visión general, «Propósito»](../vision-general.md#propósito), junto con las cuatro capacidades que el sistema deberá brindar.

## 3. Propuesta (visión del flujo)

1. El **Encargado de Recepción** recibe una solicitud por mail o WhatsApp y la registra: fecha, descripción breve, cliente y fábrica, PDF de la solicitud y planos o fotos de la pieza patrón. El sistema le asigna un **número correlativo** (p. ej. `COT-123`), la deja en estado **Pendiente** y la asigna al **Encargado de Cotización** que el Encargado de Recepción selecciona al registrarla (puede modificar la solicitud y reasignarla mientras está abierta).
2. El **Encargado de Cotización** completa los datos generales (plazo de validez, moneda —que queda fija para toda la cotización— y valor del dólar, propuesto desde DolarAPI y modificable). Al confirmarlos, el sistema crea la cotización en **Borrador** con un número derivado del de la solicitud (`COT-123-1`, `COT-123-2`, …) y la solicitud pasa a **En cotización**.
3. Luego cotiza **cada ítem de forma secuencial**. Un ítem puede ser **pieza individual**, **conjunto/ensamblaje** o **reparación**. Para cada ítem registra:
   1. Tipo de trabajo y pieza: número de plano, revisión y variante (o código interno si no tiene plano), y los archivos de la solicitud que le corresponden.
   2. Material: calidad, presentación (elegida de una lista cerrada) con sus medidas, unidad de medida, proveedor y cantidad total estimada para todas las unidades del ítem (kg o metros según la presentación), ingresada a mano o calculada con la calculadora de material (RN50).
   3. Procesos propios: tipo, descripción, costo por hora y horas estimadas **por unidad**.
   4. Procesos tercerizados: nombre (galvanizado, zincado, tratamiento térmico, corte por hilo…), descripción, proveedor y costo total del servicio por todas las unidades.
   5. Pintura: tipo, proveedor, litros y costo por litro para todo el ítem, y horas de aplicación por unidad con su costo por hora.
   6. Repuestos: descripción, cantidad por unidad del ítem, proveedor y costo estimado por unidad.
   7. Plazo de entrega del ítem, en días hábiles desde la fecha de la orden de compra.

   La condición de pago se define una vez para toda la cotización, junto con los descuentos y la seña.
4. Si la pieza ya fue cotizada (mismo **número de plano**), puede consultar su historial y **partir de una cotización anterior** con procesos y costos precargados y modificables. Una cotización **vencida** puede **recotizarse**: el sistema crea una nueva cotización de la misma solicitud a partir de ella, vinculada como antecedente.
5. Calculados los costos y aplicados los descuentos (porcentuales, generales y/o por ítem) y la seña, el sistema genera el **informe de cotización en PDF** y lo envía por mail o WhatsApp. Al emitirse, la cotización pasa a **Cotizado** y comienza a correr su plazo de validez; mientras está vigente puede modificarse y re-emitirse con nueva fecha de emisión y vencimiento.
6. El cliente adjudica la cotización **total o parcialmente** mediante una orden de compra (formal o informal). **Cada ítem adjudicado genera una Orden de Trabajo (OT) independiente**, que avanza por su propio ciclo de producción: nace en *Pendiente de compra de material* si el ítem o algún componente tiene material cotizado, o directamente en *Pendiente de construcción* en caso contrario.
7. El **Jefe de Taller** conduce cada OT y gestiona los proveedores durante la construcción: compra de material (una o varias compras; la OT pasa a *Material pedido* cuando todos los materiales cotizados fueron comprados) y contratación de tercerizados, pintura y repuestos (puede cambiar proveedores y registrar costos reales) → recepción → construcción (con hoja de ruta, copia modificable de los procesos cotizados) → finalización (con registro de lo real y cálculo de desvíos). Ve los precios de materiales, tercerizados, pintura y repuestos, pero **no accede a la información comercial** ni al costo de la mano de obra (RN42).
8. El **Encargado de Recepción** registra las entregas (nº de remito, fecha y cantidad), las facturaciones (nº de factura, fecha, importe neto, moneda, valor del dólar y cantidad) —ambas totales o parciales— y, excepcionalmente, la cancelación de un trabajo antes de su finalización. Los trabajos que superan su fecha de entrega pactada se **marcan como demorados** sin cambiar de estado.
9. El **Encargado de Reportes** obtiene reportes de facturación (en pesos o en dólares, a elección), desvíos y efectividad de adjudicación. El **Administrador del Sistema** mantiene los parámetros del negocio (plazo de validez por defecto, días de aviso de solicitudes vencidas y tipo de dólar de referencia).

## 4. Objetivos del sistema

| ID | Objetivo |
|---|---|
| OBJ-01 | Centralizar la información del proceso de cotización y producción. |
| OBJ-02 | Dar autonomía administrativa: que el EC cotice rápido consultando el historial, sin búsquedas manuales en archivos o correos. |
| OBJ-03 | Disponer de un historial de piezas cotizadas y entregadas, filtrable por empresa, número de plano y otros criterios. |
| OBJ-04 | Centralizar la documentación técnica de cada pieza (planos PDF/AutoCAD, fotos de pieza patrón, diseños 3D). |
| OBJ-05 | Calcular el costo de una cotización (materiales, procesos propios, tercerizados, mano de obra, repuestos) con descuentos y señas. |
| OBJ-06 | Registrar el historial de modificaciones de precios, cantidades y procesos de cotizaciones y hojas de ruta. |
| OBJ-07 | Generar el informe de cotización en PDF con formato propio y enviarlo por mail o WhatsApp. |
| OBJ-08 | Controlar la producción: registrar tiempos reales en la hoja de ruta y compararlos con lo presupuestado (desvíos). |
| OBJ-09 | Seguir el estado de cada trabajo adjudicado, marcando automáticamente como demorados los que superen su fecha de entrega. |
| OBJ-10 | Obtener estadísticas de decisión: trabajos por empresa, efectividad de adjudicación y desvíos de costos. |
| OBJ-11 | Diferenciar la información destinada al cliente de la de uso interno. |
| OBJ-12 | Restringir el acceso a la información según el rol del usuario. |

## 5. Alcance

**Límite del sistema:** desde la **recepción de la solicitud de cotización** hasta el **registro de la entrega y facturación** del trabajo.

### 5.1 Incluido

| # | Capacidad | RF |
|---|---|---|
| A-01 | Registro de solicitudes de cotización recibidas por mail o WhatsApp, con su documentación, su seguimiento por estados, su modificación y reasignación y su eventual desestimación | RF08 |
| A-02 | Registro de clientes (fábricas y encargados), rubros y condición de pago | RF01, RF07 |
| A-03 | Registro de piezas —identificadas por fábrica, número de plano, revisión y variante— y su documentación (planos PDF/AutoCAD, fotos de pieza patrón, diseños 3D SolidWorks/STEP) | RF08 |
| A-04 | Registro de procesos propios y tercerizados necesarios para fabricar cada pieza | RF08 |
| A-05 | Tipos de proceso con costo por hora preestablecido en pesos, su equivalente en dólares (según el valor del dólar de referencia) y su historial de precios | RF03 |
| A-06 | Registro de materiales, sus calidades y su densidad; la presentación con sus medidas, la unidad de medida y el proveedor se registran en cada material cotizado o comprado. Cálculo del peso del material según su presentación, sus medidas y el largo total (calculadora de material) | RF06, RF05 |
| A-07 | Administración de proveedores, clasificados por tipo (material, servicio tercerizado, pintura o repuesto; lista cerrada) | RF05 |
| A-08 | Gestión de cotizaciones: ítems, descuentos porcentuales generales y por ítem, señas, cálculo de costos y presupuesto | RF08 |
| A-09 | Consulta del historial de cotizaciones de una pieza por número de plano, reutilización de un ítem cotizado anteriormente y recotización de cotizaciones vencidas | RF08, RF09 |
| A-10 | Generación del informe de cotización con formato propio y envío por mail o WhatsApp | RF08 |
| A-11 | Registro de la Orden de Compra (adjudicación) y de la cancelación excepcional de trabajos | RF10 |
| A-12 | Ciclo de vida de cada trabajo adjudicado por estados (pendiente de compra de material, material pedido, pendiente de construcción, en construcción, finalizado, entregado, facturado), con marcado automático de demoras | RF10 |
| A-13 | Generación, modificación (con historial) y registro de la hoja de ruta: responsables, tiempos reales, observaciones y cantidad real de material utilizado | RF10 |
| A-14 | Cálculo del desvío planificado vs. real (horas y material) | RF10 |
| A-15 | Registro de las entregas (nº de remito, fecha y cantidad) y de las facturaciones (nº de factura, fecha, importe, moneda y cantidad), totales o parciales | RF10 |
| A-16 | Reportes y estadísticas de decisión | RF11 |
| A-17 | Usuarios, roles, empleados y control de acceso | RF02, RF04 |
| A-18 | Obtención del valor del dólar desde un servicio externo (DolarAPI) y administración de los parámetros del negocio (plazo de validez por defecto, días de aviso y tipo de dólar de referencia) | RF08, RF12 |

### 5.2 Fuera de alcance (NO alcance)

| # | Excluido | Aclaración |
|---|---|---|
| X-01 | **Emisión de remitos** | El sistema solo **registra el número** de remito. |
| X-02 | **Emisión de facturas** | El sistema solo **registra el número**, fecha, importe y moneda de la factura. |
| X-03 | **Logística de entrega** | — |
| X-04 | **Cobranza** | Incluye el cobro de la seña: el sistema la calcula e informa, no gestiona su cobro. |

### 5.3 Requerimientos futuros

Listados en [`03-requerimientos.md`](03-requerimientos.md#requerimientos-futuros): margen de ganancia configurable, conservar el nivel de detalle del informe, actualización automática de los importes de una recotización por variación del dólar, precio cotizado y pactado por ítem, y adjudicación posterior de ítems no adjudicados.

> Prioridad de esta primera versión: el **seguimiento técnico y económico de la pieza** desde la cotización hasta su realización.

## 6. Perspectiva del producto

- Aplicación que **reemplaza el manejo manual** de la información de cotización y seguimiento de trabajos.
- **Repositorio centralizado** de información técnica y económica de piezas cotizadas y fabricadas: antecedentes, documentos, precios históricos y desvíos. Convierte conocimiento tácito en información estructurada.
- Información que administra: solicitudes de cotización · clientes, fábricas y rubros · cotizaciones e ítems · piezas y documentación · procesos planificados (propios y tercerizados) y registros de procesos reales · tipos de proceso con precio hora en pesos, equivalente en dólares e historial de precios · materiales, sus calidades y su densidad; presentaciones, medidas y unidades de medida de cada material cotizado o comprado · proveedores, clasificados por tipo · estados de solicitudes, cotizaciones y trabajos, con su historial · historial de modificaciones de solicitudes, cotizaciones emitidas y trabajos adjudicados · entregas y facturaciones (remitos y facturas, cantidades e importes) · usuarios, empleados, roles y sesiones · parámetros del negocio y registro de envíos de informes.
- Interacción con sistemas externos: **Servidor de correo (SMTP)** y **API oficial de WhatsApp Business** para el envío de informes (RNF19, RNF20), y **DolarAPI** para obtener el valor del dólar (CU-65, RNF15).

## 7. Usuarios

Trasladado a la [visión general, «Actores»](../vision-general.md#actores). El detalle de actores está en `04-actores-y-casos-de-uso.md` §1, y los permisos en `07-matriz-rbac.md`.

## 8. Restricciones generales

| ID | Restricción |
|---|---|
| R-01 | No se desarrollan funciones de emisión de remitos o facturas, logística de entrega ni cobranza (ver §5.2). |
| R-02 | Debe ejecutarse sobre el equipamiento actual de la empresa, sin hardware adicional (RNF07). |
| R-03 | Puestos Windows 10+, con Google Chrome o Microsoft Edge vigentes, sin complementos (RNF18). |
| R-04 | WhatsApp solo mediante la **API oficial de WhatsApp Business (Meta)**; prohibida la automatización de WhatsApp Web (RNF20). |

## 9. Glosario del dominio

Trasladado al [glosario](../glosario.md). El glosario completo del cliente está en el Anexo B [GLO].
