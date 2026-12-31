# Glosario

Términos del negocio compartidos por la documentación. Las definiciones provienen de la ERS, los casos de uso y el modelo de dominio V1.5 (antes en [01-introduccion-alcance.md, §9](dominio/01-introduccion-alcance.md#9-glosario-del-dominio)). El glosario completo del cliente está en el Anexo B [GLO].

Las abreviaturas de los actores (JT, ERP, ER, EC, AT, AS…) están en las [convenciones del dominio, §2.4](dominio/00-indice-y-convenciones.md#24-abreviaturas-de-actores), y los estados de solicitudes, cotizaciones y órdenes de trabajo, en las [máquinas de estado](dominio/06-maquinas-de-estado.md).

| Término | Definición |
|---|---|
| **Adjudicación** | Aprobación de la cotización por el cliente, total o parcial, que se concreta con la Orden de Compra. |
| **Borrador** | Estado en que nace una cotización al confirmar sus datos generales; se carga y guarda sin emitir, puede eliminarse y no corre el plazo de validez. |
| **Camino de la pieza** | Ciclo completo: pedido de cotización → cotización → OC → construcción → entrega → facturación. |
| **Cantidad efectiva** | Unidades que se fabrican de un ítem en la cotización: la cantidad pedida en un ítem de primer nivel; en una pieza hija, su cantidad por conjunto por la cantidad efectiva del padre ([RN46](dominio/02-reglas-de-negocio.md)). |
| **Cantidad por conjunto** | Unidades de una pieza hija que lleva una unidad del ítem que la contiene. |
| **Código de fábrica** | Código de 3 caracteres alfanuméricos que el Encargado de Recepción elige al registrar la fábrica; es único sin distinguir mayúsculas, no se modifica ni se reutiliza, y forma el código interno de sus piezas sin plano ([RN01](dominio/02-reglas-de-negocio.md)). |
| **Cliente** | Encargado de una fábrica cliente y, por extensión, también la fábrica a la que pertenece. Los reportes agrupan por fábrica ([RN01](dominio/02-reglas-de-negocio.md)). |
| **Código interno** | Identificador que el sistema genera para una pieza sin número de plano: el código de la fábrica y un correlativo de 4 dígitos por fábrica (p. ej. `OXY-0001`); se informa al cliente ([RN06](dominio/02-reglas-de-negocio.md)). |
| **Condición de pago** | Texto que describe cómo paga el cliente. La fábrica puede tener una; la cotización tiene una única y obligatoria, que el sistema sugiere a partir de la de la fábrica y el Encargado de Cotización puede modificar ([RN02](dominio/02-reglas-de-negocio.md)). |
| **Conjunto / Ensamblaje** | Ítem compuesto por piezas hijas más procesos propios del conjunto (ensamblaje, pintura general, tratamiento final). |
| **Costo de lote / costo por unidad** | Costos de lote: se estiman una vez para todo el ítem (material, tercerizados, insumo de pintura). Costos por unidad: se multiplican por la cantidad efectiva (procesos propios, mano de obra de pintura, repuestos) ([RN23](dominio/02-reglas-de-negocio.md)). |
| **Cotización (presupuesto)** | Oferta económica formal para una solicitud, numerada con el número de la solicitud y un número de orden (p. ej. `COT-123-1`). |
| **Demora** | Condición, no estado, de un trabajo adjudicado que todavía no se finalizó y cuya fecha de entrega pactada ya pasó; no altera su avance por los estados ([RN38](dominio/02-reglas-de-negocio.md#rn38--marcado-automático-de-trabajos-demorados)). |
| **Desestimación** | Cierre de una solicitud cuya demanda terminó sin trabajo, con su motivo ([RN45](dominio/02-reglas-de-negocio.md), CU-62). |
| **Desvío** | Diferencia entre lo cotizado y lo real: horas, material, tercerizados, insumo de pintura y repuestos. Las horas se valorizan con el costo hora cotizado ([RN40](dominio/02-reglas-de-negocio.md)). |
| **DolarAPI (SCD)** | Servicio externo del que el sistema obtiene el valor del dólar (tipo de referencia parametrizado) para proponerlo en las cotizaciones y convertir importes (CU-65, RN04, RNF15). Es el actor secundario «Servicio de Cotización del Dólar». |
| **Días hábiles** | Días de lunes a viernes. Unidad del plazo de entrega de cada ítem, contada desde la fecha de la orden de compra ([RN38](dominio/02-reglas-de-negocio.md)), y del plazo de validez de la cotización, contado desde su emisión y sin considerar feriados ([RN29](dominio/02-reglas-de-negocio.md)). |
| **Empleado** | Persona del personal de la empresa. Puede tener o no un usuario; su baja lógica desactiva el usuario asociado ([RN44](dominio/02-reglas-de-negocio.md)). |
| **Entrega / Factura parcial** | Una orden de trabajo puede entregarse y facturarse en varias operaciones, por cantidad; pasa a `Entregado` / `Facturado` cuando se entregó / facturó toda su cantidad (RN41). |
| **Encargado cliente** | Persona de una fábrica cliente que pide cotizaciones. |
| **Fábrica cliente** | Empresa cliente; un particular se registra como fábrica de rubro «Particular». |
| **Hoja de ruta** | Tabla impresa de procesos que acompaña la pieza por el taller, donde cada responsable anota fecha, horas y observaciones, y que se cierra con la cantidad realizada, los retrabajos y el motivo del retraso ([RN39](dominio/02-reglas-de-negocio.md)). Es una copia de los procesos cotizados (plan de producción): sus modificaciones no alteran la cotización ([RN35](dominio/02-reglas-de-negocio.md)). |
| **Historial de estados** | Registro de cada cambio de estado de solicitudes, cotizaciones y órdenes de trabajo, con fecha, hora y usuario (RN49). El estado actual es el cambio vigente. |
| **Ítem** | Unidad que se presupuesta y que, si se adjudica, se fabrica. |
| **Recotización** | Cotización nueva de la misma solicitud, creada a partir de una cotización vencida (CU-64): copia sus ítems y condiciones comerciales, queda vinculada a ella como antecedente y actualiza sus importes; la vencida no cambia. La actualización automática de importes por variación del dólar sigue siendo un requerimiento futuro. |
| **Número de plano** | Identificador del plano provisto por el cliente. Junto con la fábrica, la revisión y la variante identifica a la pieza; sin plano, se usa el código interno. |
| **Orden de Compra (OC)** | Documento o mensaje del cliente que adjudica la cotización; puede ser formal (PDF/Excel) o informal (WhatsApp). |
| **Orden de Trabajo (OT)** | Registro operativo que autoriza y organiza la fabricación de un ítem adjudicado. |
| **Material pedido** | Estado de la orden de trabajo cuando todos sus materiales cotizados ya tienen su compra registrada ([RN37](dominio/02-reglas-de-negocio.md)). |
| **Parámetros del sistema** | Valores del negocio que el Administrador del Sistema puede modificar: plazo de validez por defecto, días de aviso de solicitudes con cotizaciones vencidas y tipo de dólar de referencia (CU-66, RNF15). |
| **Pieza patrón** | Pieza física de muestra provista por el cliente cuando no hay plano; se registra con fotos. |
| **Precio pactado** | Precio unitario de un ítem adjudicado, precargado con el cotizado y ajustable al registrar la OC; queda congelado y su OT lo conserva ([RN33](dominio/02-reglas-de-negocio.md), [RN34](dominio/02-reglas-de-negocio.md)). |
| **Presentación** | Forma en que se compra el material. Se elige de una lista cerrada (barra redonda, placa o chapa, tubo redondo, barra hexagonal, barra cuadrada, caño cuadrado, perfil L y hierro T) y se registra con sus medidas en cada material cotizado o comprado ([RN13](dominio/02-reglas-de-negocio.md), [RN50](dominio/02-reglas-de-negocio.md)). |
| **Proceso propio** | Trabajo hecho en el taller, cobrado por hora según su tipo (torno manual, CNC, herrería…). |
| **Proceso tercerizado** | Servicio contratado afuera (zincado, galvanizado, tratamiento térmico, corte por hilo), identificado por nombre y descripción y costeado por su precio total para todo el ítem. |
| **Reparación** | Ítem compuesto por piezas más procesos de reparación (armado, desarmado…). |
| **Revisión** | Evolución de un plano en el tiempo (A, B, 1.2, 4…). Una revisión nueva es una pieza distinta ([RN07](dominio/02-reglas-de-negocio.md)). |
| **Rol** | Perfil de acceso asignado al usuario, no al empleado. Los roles son exactamente JT, ERP, ER, EC, AT y AS; un usuario puede tener varios y sus permisos se suman ([RN44](dominio/02-reglas-de-negocio.md), [roles y permisos](conceptos-transversales/roles-y-permisos.md)). |
| **Seña** | Adelanto solicitado, expresado como porcentaje del precio final. |
| **Solicitud de cotización** | Pedido de un cliente, recibido por correo o WhatsApp, que el ERP registra con su documentación; recibe un número correlativo (`COT-123`), queda `Pendiente` y se asigna a un encargado de cotización. Sus estados son Pendiente, En cotización, Concretada y Desestimada ([RN03](dominio/02-reglas-de-negocio.md#rn03--registro-obligatorio-de-la-solicitud-de-cotización), [RN45](dominio/02-reglas-de-negocio.md), [CU-13](dominio/04-actores-y-casos-de-uso.md#cu-13--registrar-solicitud-de-cotización)). |
| **Usuario** | Cuenta de acceso al sistema. Cada usuario pertenece a un empleado y tiene uno o más roles ([modelo de dominio, §6](dominio/05-modelo-de-dominio.md#6-seguridad-personal-y-parámetros)). |
| **Variante** | Pieza que convive con otra del mismo número de plano y revisión, con diferencias mínimas; se registra como pieza distinta ([RN07](dominio/02-reglas-de-negocio.md)). |
