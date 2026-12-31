# Prototipo · Castro Tornería (versión 5.0, Sprint 5)

Esta es la única versión del prototipo en el repo. Las anteriores (V3, V3.1, 3.2 y 3.3) se borraron para que no se mezclen.

La versión 3.3 deja el prototipo igual a la app (`frontend/`) al cierre del Sprint 3, en lo visual y en el comportamiento, para arrancar el próximo sprint desde ahí. Las pantallas que todavía no están en la app (Consultar cotizaciones, detalle de la solicitud, detalle de la cotización y emitir) siguen como estaban.

## Qué suma la 5.0 (Sprint 5)

Parte de la 4.0 sin cambiar lo que ya estaba, e incorpora el listado de Solicitudes con filas desplegables que se había hecho en el canvas. Agrega las HU del DTC Sprint 5:

- **CU-21 Enviar informe de cotización** (Encargado de Cotización): por correo (destinatario, asunto con el número y cuerpo editable) o WhatsApp (mensaje fijo), con el nivel de detalle del informe, validación del destinatario y registro de envíos (canal, destinatario, fecha y hora, usuario y resultado). Sólo para cotizaciones Cotizado y vigentes.
- **CU-25 Registrar compra de material** (Jefe de Taller): materiales del ítem y de cada componente, datos precargados de lo cotizado, compra en otra moneda con el dólar del día, compras adicionales, correcciones y cambios respecto de lo cotizado en el historial. Con la última compra la OT pasa a Material pedido.
- **CU-26 Registrar recepción de material**: lista de compras, corregir o sumar una compra sin salir de la recepción, y paso a Pendiente de construcción.
- **CU-27 Iniciar construcción**: vista previa de los procesos con horas totales (sin importes), hoja de ruta generada y hoja de ruta para imprimir (A4, blanco y negro, con espacios para responsable, tiempo, material y observaciones).
- **CU-28 Modificar hoja de ruta**: editar horas y descripción, agregar, quitar (con aviso si hay horas reales guardadas) y reordenar; confirmación con valores anteriores y nuevos y motivo opcional.
- **CU-30 Registrar finalización**: responsable, horas reales, procesos no realizados y no planificados, material, pintura y repuestos utilizados, contrataciones pendientes, guardar avance y desvíos contra lo cotizado. El Jefe de Taller no ve el importe del desvío de horas ni el total; el Encargado de Recepción sí.
- **CU-31 Registrar entrega** (Encargado de Recepción): remito con varias OT de la misma fábrica, entregas parciales y totales, remito repetido y fechas inválidas.
- **CU-46 Modificar empleado y CU-48 Dar de baja empleado** (Administrador del Sistema): en el detalle del empleado. Las HU en Jira no tienen escenarios cargados: se siguieron las reglas del alta (DNI único, obligatorios) y la baja desactiva también su usuario y no permite darse de baja a uno mismo.

Para probarlo: la nueva **OT-0051** (reductor de cinta, conjunto con ejes y carcasa, de COT-105-1) recorre todo el circuito desde Pendiente de compra. En **Simular** hay tres opciones nuevas: «Recepción ya registrada», «WhatsApp sin configurar» y «Falla del envío».

## Qué sumó la 4.0 (Sprint 4)

Parte de la 3.3 (igual a la app al cierre del Sprint 3) y agrega las HU del DTC Sprint 4, con el mismo diseño de la app:

- **CU-15 Consultar cotizaciones**: listado con la estructura de la app y filtros por cliente, fábrica, plano o código, estado, responsable, descripción y fechas (rango inválido).
- **CU-67 Consultar solicitudes**: «Sólo las asignadas a mí» y aviso de ofertas vencidas (los dos *a confirmar*); detalle con documentación agrupada, cotizaciones, historial y acciones por rol.
- **CU-62 Desestimar solicitud**: motivo obligatorio, advertencia de borradores, bloqueo por cotizaciones vigentes o adjudicadas.
- **CU-14.2 Componentes de conjunto**: tipos Conjunto y Reparación, paso «Componentes», cantidad por conjunto y efectiva, costos en todos los niveles.
- **CU-16 / CU-17 Historial de la pieza y usar como base**: desde la carga del ítem.
- **CU-20 Informe de cotización**: opciones de detalle y vista del PDF con el formato de Tornería Castro.
- **CU-23 Orden de compra**: formal o informal, adjudicación total o parcial, precio pactado y órdenes de trabajo.
- **CU-19 / CU-29 Órdenes de trabajo**: menú «Taller» (Jefe de Taller y Encargado de Recepción), indicadores, filtros, demoradas y detalle sin datos económicos.
- **CU-22 Vencimiento de ofertas**: en la barra "Prototipo", **Fecha › Avanzar un día** corre los controles diarios (vencimiento y demoradas). **Simular › Falla al guardar** prueba los escenarios de error.

## Cómo verlo

Abrí **`Castro Torneria - Prototipo (un solo archivo) V5.0.html`** con doble clic. Trae todo adentro (código, fotos, fuente y librerías).

- Para ingresar: en la pantalla de ingreso, «Solo prototipo · Ingresar con roles» (elegí uno o varios roles), o en la barra oscura "Prototipo" **Sesión › Ingresar como…**. Contraseña de todos: **Castro1977**.
- La barra "Prototipo" también simula estados de listados, 404/Error, sesión expirada, "Sin EC activos" y "API del dólar caída".
- Los datos viven en memoria: al recargar vuelven a los de ejemplo ("Reiniciar datos" hace lo mismo).
- La fecha del sistema está fija en el viernes 20/11/2026 para que los ejemplos de las historias den exacto.

## Qué hay en `fuente/`

- `Castro Tornería - Prototipo.dc.html`: el prototipo editable (pantallas + lógica en la clase `Component` al final). Es el mismo archivo que `project/Prototipo.dc.html` del lienzo de diseño.
- `support.js`: motor que hace funcionar el `.dc.html`. Para verlo desde la fuente hay que servir la carpeta (por ejemplo `npx serve fuente`) y abrir el `.dc.html`; con doble clic el navegador bloquea los scripts.
- `assets/`: logos y fotos del taller, imágenes del visor de archivos, `visor-3d.js` (three.js) y `modelo-camisa.js` (modelo 3D de ejemplo).
- `CONTEXTO.md`: cómo está armado, qué cambió en la 3.3 para seguir a la app, reglas de negocio, datos de ejemplo y decisiones.
