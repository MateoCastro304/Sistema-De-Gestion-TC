# 02 · Reglas de negocio

> Fuente: ERS V1.5 §3.1 (RN01–RN50; RN43 eliminada).
>
> **Formato de cada regla**
> - **Tipo:** `Estructural` (define datos o relaciones) · `Restricción` (prohíbe o condiciona una operación) · `Cálculo` (fórmula) · `Disparador` (acción automática ante un evento o el tiempo) · `Acceso` (quién ve o hace qué).
> - **Trazabilidad:** dónde se implementa (CU, clases o estados). Toda RN tiene que estar implementada en al menos un lugar.

## Índice por tema

| Tema | Reglas |
|---|---|
| A. Clientes y solicitudes | RN01–RN03, RN45, RN48 |
| B. Cotización: identidad y composición | RN04–RN12, RN47 |
| C. Materiales, proveedores y mano de obra | RN13–RN22, RN50 |
| D. Cálculo del precio | RN23–RN29, RN46 |
| E. Informe y ciclo de la cotización | RN30–RN33, RN49 |
| F. Trabajo adjudicado (Orden de Trabajo) | RN34–RN41 |
| G. Confidencialidad y acceso | RN42–RN44 |

---

## A. Clientes y solicitudes

### RN01 — Identificación del cliente: fábrica y encargado
- **Tipo:** Estructural
- **Enunciado:** Todo pedido de cotización proviene de un **encargado** que pertenece a una **fábrica cliente**.
  - De la fábrica se registran: nombre, **código**, condición de persona física o jurídica, CUIT, dirección, rubro y condición de pago (texto, opcional).
  - El **código de fábrica** tiene exactamente 3 caracteres (letras, números o ambos), lo elige el encargado de recepción al registrar la fábrica, es **único sin distinguir mayúsculas**, **no se modifica** y **no se reutiliza** aunque la fábrica se dé de baja.
  - Al dar de baja una fábrica, **se dan de baja también sus encargados**; los encargados dados de baja, o de una fábrica dada de baja, no se ofrecen al registrar una solicitud. La baja no se admite si la fábrica tiene cotizaciones que no están en un estado final. Se registran la fecha, el motivo (opcional) y el usuario de la baja.
  - Una fábrica dada de baja **se reactiva al registrarla de nuevo con su CUIT**, y con ella vuelven los encargados que se dieron de baja junto con ella; los dados de baja por separado no se reactivan.
  - De cada encargado se registran: nombre, apellido, correo electrónico, teléfono y fábrica a la que pertenece.
  - Una fábrica puede tener varios encargados de distintas áreas solicitando cotizaciones.
  - **«Cliente»** es el encargado de una fábrica y, por extensión, también la **fábrica** a la que pertenece: lo que se cotiza, entrega o factura a un encargado corresponde a su fábrica. Los reportes y las estadísticas **agrupan por fábrica**, reuniendo a todos sus encargados.
  - Si el solicitante es un **particular**, se registra igualmente como encargado asociado a una fábrica cliente de rubro **«Particular»**.
- **Trazabilidad:** CU-01..04, CU-58..61 · `FabricaCliente`, `EncargadoCliente`, `Rubro`.

### RN02 — Condición de pago de la fábrica cliente
- **Tipo:** Estructural
- **Enunciado:** Cada fábrica cliente puede tener **una única condición de pago** acordada, registrada como **texto**. Puede variar en el tiempo, aunque habitualmente se mantiene. Debe estar disponible al cotizar porque condiciona las condiciones comerciales del presupuesto.
  - Cada cotización tiene **una única condición de pago, de texto y obligatoria**: el sistema **sugiere** la condición de pago de la fábrica, si la tiene, y el encargado de cotización **puede modificarla**; si la fábrica no tiene condición de pago, el encargado de cotización la **ingresa manualmente**.
  - No se puede confirmar las condiciones comerciales ni emitir la cotización sin condición de pago.
  - La condición de pago se informa al cliente (RN30).
- **Trazabilidad:** CU-58, CU-59, CU-14.3, CU-14 · `FabricaCliente.condicionPago`, `Cotizacion.condicionPago`.

### RN03 — Registro obligatorio de la solicitud de cotización
- **Tipo:** Restricción
- **Enunciado:** Toda solicitud de cotización recibida por correo o WhatsApp **debe registrarse** con:
  - fecha de solicitud y encargado cliente solicitante;
  - número de pedido o referencia del cliente, cuando lo informe;
  - descripción breve;
  - documentación asociada, **opcional**: PDF de la solicitud, planos, fotografías de la pieza patrón o diseños 3D (un pedido puede llegar sin archivos ni PDF de solicitud).

  La fecha de solicitud se propone como la del día y puede modificarse para registrar pedidos que llegaron días antes, pero **nunca puede ser posterior a la fecha actual**.

  Al registrarse se le asigna un **número correlativo** y se asigna al **encargado de cotización** que la elaborará, seleccionado entre los usuarios activos con ese rol (RN48). **Ningún trabajo puede ingresar a producción sin su registro administrativo previo.**
- **Trazabilidad:** CU-13 · `SolicitudCotizacion`, `Documento`, `SolicitudCotizacion.encargadoAsignado`.

### RN45 — Estados de la solicitud de cotización
- **Tipo:** Restricción / Disparador
- **Enunciado:** Toda solicitud tiene un estado que indica si su demanda sigue abierta:

  | Estado | Significado |
  |---|---|
  | `Pendiente` | Registrada, sin cotizaciones |
  | `EnCotizacion` | Tiene al menos una cotización y la demanda sigue abierta |
  | `Concretada` | Todas sus cotizaciones están en estado final (adjudicada total o parcialmente, o vencida) y al menos una fue adjudicada |
  | `Desestimada` | La demanda terminó sin trabajo; se registran fecha, motivo y responsable |

  - `Concretada` y `Desestimada` son **finales**: sobre ellos no se crean nuevas cotizaciones.
  - Pasa de `Pendiente` a `EnCotizacion` al crearse su primera cotización, y **vuelve a `Pendiente`** si se elimina su único borrador.
  - Se **concreta automáticamente** cuando una de sus cotizaciones alcanza un estado final, **o se elimina uno de sus borradores**, y se cumple la condición anterior (p. ej., si ya tiene una cotización adjudicada y se elimina el único borrador que quedaba).
  - Puede **desestimarse** desde `Pendiente` o `EnCotizacion` siempre que ninguna de sus cotizaciones esté adjudicada ni en estado cotizada vigente; al desestimarse **se eliminan sus borradores**.
  - El sistema **advierte** sobre las solicitudes en cotización cuyas cotizaciones están todas vencidas desde hace más de una cantidad de días parametrizable, para que el encargado de cotización decida crear una nueva cotización o desestimar la solicitud. ⚠️ Pendiente de relevamiento con el cliente: los días se configuran en el CU-66, pero ningún caso de uso muestra todavía el aviso.
- **Trazabilidad:** CU-13, CU-14, CU-22, CU-23, CU-62 · `SolicitudCotizacion → CambioEstado → Estado` · `06-maquinas-de-estado.md` §2 · RNF15.

### RN48 — Encargado asignado y responsable de la cotización
- **Tipo:** Estructural / Acceso
- **Enunciado:**
  - Al registrar una solicitud, el encargado de recepción la **asigna a un encargado de cotización**, seleccionado entre los usuarios activos con ese rol; la solicitud ingresa a la cola de trabajo de ese encargado.
  - Cada cotización registra como **responsable** al usuario que la crea, que puede no ser el encargado asignado a la solicitud (por ejemplo, cuando dos encargados se reparten una solicitud con muchas piezas, RN05).
  - La consulta de cotizaciones y la estadística de desvíos filtran por el **responsable de la cotización**; la estadística de efectividad de adjudicación, que mide por solicitud, filtra por el **encargado asignado a la solicitud**.
  - **Reasignación:** mientras la solicitud está abierta, el encargado de recepción puede **reasignarla** a otro encargado de cotización activo (CU-68). Al dar de baja a un encargado de cotización con solicitudes abiertas, el sistema **lo advierte** para que se reasignen.
- **Trazabilidad:** CU-13, CU-14, CU-15, CU-51, CU-57, CU-68 · `SolicitudCotizacion.encargadoAsignado : Usuario`, `SolicitudCotizacion.reasignar(encargado)`, `Cotizacion.responsable : Usuario`.

---

## B. Cotización: identidad y composición

### RN04 — Datos mínimos de identificación de una cotización
- **Tipo:** Estructural / Restricción
- **Enunciado:** Toda cotización se identifica con:
  - fábrica y encargado cliente;
  - número de plano de las piezas a cotizar;
  - fecha de cotización (la fecha de emisión) y valor del dólar cargado en los datos generales —propuesto desde una API externa y modificable por el encargado de cotización—, que **se conserva al emitir**;
  - número de pedido o nota de pedido del cliente;
  - **número de cotización** compuesto por el número correlativo de su solicitud y un número de orden dentro de ella (por ejemplo, `COT-123-1` es la primera cotización de la solicitud `COT-123`).

  El número se asigna **al crearse** la cotización; los saltos en la numeración (por ejemplo, por la eliminación de un borrador) son admisibles.
- **Trazabilidad:** CU-14 (paso 6: crea la cotización y asigna el número) · `Cotizacion.nroCotizacion`, `Cotizacion.precioDolar`, `SolicitudCotizacion.numeroPedidoCliente`.
- **Nota de implementación:** el número de orden debe ser **único bajo concurrencia** dentro de la solicitud (contador atómico, no `MAX(n)+1`).

### RN05 — Relación entre solicitud y cotizaciones
- **Tipo:** Estructural
- **Enunciado:** Una solicitud puede originar **más de una cotización**:
  - cuando tiene muchas piezas, que se reparten en varias cotizaciones elaboradas en paralelo;
  - cuando la oferta vence o el cliente pide revisar cantidades, materiales o procesos: se crea una **nueva cotización**, desde cero o a partir de una anterior (CU-17).

  Cada cotización conserva su propia identidad, fecha y valor del dólar. **Solo pueden crearse cotizaciones sobre una solicitud `Pendiente` o `EnCotizacion`** (RN45); una vez concretada o desestimada, un nuevo pedido del cliente se registra como una nueva solicitud.
- **Trazabilidad:** `SolicitudCotizacion 1 → 0..* Cotizacion` · CU-14, CU-17, CU-18.

### RN06 — Identificación y documentación de la pieza
- **Tipo:** Estructural / Restricción
- **Enunciado:**
  - Una pieza pertenece a una fábrica cliente y se identifica por su **número de plano, su revisión y su variante**: no pueden existir dos piezas de la misma fábrica con igual número de plano, revisión y variante.
  - La **revisión** se registra con el formato que indique el plano (por ejemplo, A, B, 1.2 o 4) y puede no existir.
  - La comparación de estos datos **no distingue mayúsculas, espacios ni guiones**.
  - Si la pieza no tiene número de plano, el sistema genera un **código interno** formado por el código de la fábrica (RN01) y un **correlativo de 4 dígitos por fábrica** (por ejemplo, `OXY-0001` para OxyCAM; queda pendiente definir qué ocurre al llegar a `9999`), que la identifica en lugar del número de plano y **se informa al cliente**.
  - La documentación técnica (planos PDF o AutoCAD, fotografías de pieza patrón y diseños 3D en SolidWorks o STEP) se recibe con cada solicitud y se vincula a los ítems que la utilizan (RN47).
- **Trazabilidad:** CU-13, CU-14.1 · `Pieza` (unicidad `{fabrica, numeroPlano, revision, variante}` o `{fabrica, codigoInterno}`), `Documento`.

### RN07 — Revisiones y variantes de un mismo plano
- **Tipo:** Restricción
- **Enunciado:** Un mismo número de plano puede corresponder a varias piezas.
  - Una **revisión distinta** (por ejemplo, la revisión B de un plano cotizado antes en revisión A) es la evolución del plano en el tiempo y se registra como **una pieza distinta**.
  - Una **variante** convive con otra pieza del mismo número de plano y revisión pero presenta diferencias mínimas (distintas posiciones, equipos diferentes); se registra como **una pieza distinta** con una descripción de su diferencia.
  - Al cotizar, el sistema muestra las revisiones y variantes existentes del número de plano para que el encargado de cotización elija la pieza que corresponde o registre una nueva.
- **Trazabilidad:** CU-14.1 (A19, A20) · `Pieza.revision`, `Pieza.variante`.

### RN08 — Reutilización de antecedentes de cotización
- **Tipo:** Derivación
- **Enunciado:** Al cotizar, se puede consultar el historial de cotizaciones de un número de plano —que reúne **todas sus revisiones y variantes, agrupadas por pieza**— e **iniciar la nueva cotización a partir de una anterior**, con procesos y costos precargados y modificables. La consulta muestra:
  - número de plano, revisión y variante;
  - fecha de cotización y cotización a la que perteneció;
  - si fue adjudicada o no;
  - valor del dólar de ese momento;
  - desvío de costo si el trabajo se realizó;
  - observaciones;
  - acceso a la hoja de ruta.

  La cotización usada como base puede corresponder a otra revisión o variante del mismo número de plano; el nuevo ítem queda vinculado a la pieza que se está cotizando.
- **Trazabilidad:** CU-16, CU-17 · `Pieza 1 → 0..* ItemCotizacion`.

### RN09 — Composición de la cotización en ítems
- **Tipo:** Estructural
- **Enunciado:** Una cotización tiene **uno o más ítems**, que se cotizan de forma individual y secuencial y conforman un único informe. El ítem es la unidad que se presupuesta y que, si se adjudica, se fabrica. **Un ítem no existe fuera de su cotización.**
- **Trazabilidad:** CU-14, CU-14.1 · `Cotizacion ◇ 1..* ItemCotizacion`.

### RN10 — Tipos de ítem
- **Tipo:** Estructural
- **Enunciado:** Cada ítem es de uno de tres tipos: **pieza individual**, **conjunto o ensamblaje**, o **reparación**. El tipo determina qué procesos son aplicables (armado y desarmado en reparaciones; ensamblaje y pintura general en conjuntos).
- **Trazabilidad:** CU-14.1, CU-14.2 · `TipoItem`.

### RN11 — Estructura jerárquica de conjuntos y reparaciones
- **Tipo:** Estructural
- **Enunciado:** Un ítem de tipo conjunto o reparación se compone de otros ítems (**piezas hijas**), cada uno con sus propios costos (RN12). Además puede tener componentes propios del conjunto, que se ejecutan con las piezas ya ensambladas (ensamblaje, pintura general, tratamiento final, repuestos del conjunto).
  - Cada pieza hija se registra con su **cantidad por conjunto**: cuántas unidades de esa pieza lleva una unidad del ítem que la contiene (RN46).
  - Una pieza hija **no existe fuera del conjunto** que la contiene en esa cotización.
  - **La estructura admite cualquier profundidad.**
- **Trazabilidad:** CU-14.2 · `ItemCotizacion ◆ 0..* piezasHijas` (patrón Composite), `ItemCotizacion.cantidadPorConjunto`.

### RN12 — Composición económica del ítem
- **Tipo:** Estructural / Restricción
- **Enunciado:** Todo ítem, cualquiera sea su tipo, puede incluir:
  - un **material**: **obligatorio en las piezas individuales** y opcional en conjuntos y reparaciones;
  - procesos propios, procesos tercerizados, pintura y repuestos, todos **opcionales**;
  - si es de primer nivel, un **descuento particular** (RN26).

  **Todo ítem debe tener al menos un costo.** En los conjuntos y reparaciones estos componentes propios se suman a los de sus piezas hijas. Los datos técnicos principales son el material, la cantidad de piezas y, sobre todo, la mano de obra.
- **Trazabilidad:** CU-14.1, CU-14.2 · `ItemCotizacion → 0..1 CompraDeMaterial`, `→ 0..* ProcesoPlanificado`, `→ 0..* Repuesto`, `→ 0..1 Descuento`.

### RN47 — Pieza, ítem y documentación
- **Tipo:** Estructural
- **Enunciado:**
  - Cada ítem corresponde a **una única pieza**, y una misma pieza puede cotizarse en **muchos ítems**: en distintas solicitudes y cotizaciones, más de una vez en una misma cotización o como componente de distintos conjuntos.
  - Cada ítem conserva su propia cantidad, costos, precio, plazo de entrega y adjudicación.
  - Un ítem se vincula con **cero o más archivos** de la documentación de su solicitud (planos, fotografías de pieza patrón o diseños 3D), **sin un archivo principal**; los componentes de un conjunto pueden vincular los mismos archivos que el conjunto.
  - La pieza se registra al confirmarse el **primer ítem** que la utiliza; si ese ítem se elimina y la pieza no tiene otros ítems, **la pieza se elimina con él**.
- **Trazabilidad:** CU-14.1, CU-14.2 · `Pieza 1 → 0..* ItemCotizacion`, `ItemCotizacion 0..* — 0..* Documento`.

---

## C. Materiales, proveedores y mano de obra

### RN13 — Clasificación del material
- **Tipo:** Estructural
- **Enunciado:** Los materiales se clasifican por **calidad** (p. ej. Acero 1010 o 1045) y por **presentación**, entendida como la forma en que se pide el material al proveedor.
  - De cada material se registra además su **densidad**, en kg/dm³.
  - La presentación se elige de una **lista cerrada** —barra redonda, placa o chapa, tubo redondo, barra hexagonal, barra cuadrada, caño cuadrado, perfil L y hierro T— y se registra con **sus medidas** y el **largo total** en cada material cotizado o comprado (no es un catálogo parametrizable, RN50).
  - El material que se pide **ya cortado por hilo o láser** se registra como placa o chapa, y el corte, como proceso tercerizado (RN19).
  - **Implementación:** la calculadora de material y la lista de presentaciones están definidas, pero **sin sprint asignado** (DTC-293). Hasta entonces la presentación se carga como texto, con sus medidas; la cantidad se ingresa a mano y no se solicita el largo total.
- **Trazabilidad:** CU-14.1, CU-25, CU-37, CU-38 · `Material.calidad`, `Material.densidad`, `CompraDeMaterial → 1 Presentacion`.

### RN14 — Valorización y estimación del material
- **Tipo:** Cálculo
- **Enunciado:** El precio del material se establece **por la unidad de medida que el encargado de cotización elige al registrarlo** en la cotización: **por kilogramo**, habitualmente, o **por metro** cuando la presentación es tubo redondo o caño cuadrado. La cantidad a cotizar se estima para **toda la cantidad efectiva del ítem** (RN46; por ejemplo, el material de los cinco ejes), según supuestos de trabajo: cantidad de piezas, sobrante previsto y forma de la presentación. Puede **ingresarse a mano o calcularse** con la calculadora de material (RN50), cuyo resultado puede ajustarse.
- **Fórmula:** `costoMaterial = cantidadMaterial × precioXUnidad`, con `unidadMedida ∈ {kg, metro}` elegida por el EC.
- **Trazabilidad:** CU-14.1, CU-25, CU-69 · `CompraDeMaterial.unidadMedida`, `CompraDeMaterial.cantidad`, `CompraDeMaterial.precioUnitario`.

### RN15 — Preselección y cambio de proveedor
- **Tipo:** Restricción
- **Enunciado:** Puede haber varios proveedores para un mismo material, servicio tercerizado o repuesto, con precios distintos. Al cotizar se **preselecciona** uno para cada caso. Una vez adjudicado el trabajo, el proveedor **puede cambiarse** (por disponibilidad, precio o plazo), dejando constancia en el historial.
- **Trazabilidad:** CU-14.1, CU-25, CU-63 · `RegistroModificacion` / `DetalleModificacion` de la OT.

### RN16 — Desglose de la mano de obra por proceso
- **Tipo:** Estructural
- **Enunciado:** Cada trabajo se descompone en procesos. Cada proceso tiene su propio costo de mano de obra, normalmente por hora, que **varía según el tipo de trabajo**: la hora de herrería (soldadura, pintura) no cuesta lo mismo que la de mecanizado manual (fresado, torneado) o la de mecanizado CNC.
  - Las horas de cada proceso propio se estiman **por unidad del ítem**.
  - Cuando un proceso tiene un tiempo de preparación que se realiza una sola vez por lote (preparar o programar la máquina), el encargado de cotización **lo prorratea** entre las unidades al estimar las horas por unidad.
- **Trazabilidad:** CU-14.1 · `ProcesoPropio.horasPorUnidad`, `ProcesoPropio → TipoProceso`.

### RN17 — Precio hora por tipo de proceso
- **Tipo:** Estructural / Restricción
- **Enunciado:** Cada tipo de proceso tiene un **costo por hora preestablecido** en un catálogo (p. ej. Mecanizado Torno Manual $1557/h, Mecanizado Torno CNC $2547/h). El sistema lo propone al cotizar, **en la moneda de la cotización** (RN28), y el encargado de cotización puede:
  - **modificarlo en una cotización puntual**, sin afectar el catálogo; o
  - **actualizarlo en el catálogo** para todas las cotizaciones futuras.
- **Trazabilidad:** CU-09..12, CU-14.1 · `TipoProceso`, `ProcesoPropio.precioHora` (copia editable).

### RN18 — Actualización del precio hora por variación del dólar
- **Tipo:** Cálculo
- **Enunciado:** El precio hora de cada tipo de proceso **se registra en pesos** y su **equivalente en dólares se calcula** dividiéndolo por el valor del dólar de referencia que provee un servicio externo (**DolarAPI**, CU-65). Ante variaciones del tipo de cambio **se actualiza únicamente el valor expresado en dólares**, manteniéndose sin cambios el precio en pesos. **Cada cambio de precio queda en el historial de precios del tipo de proceso**, con su usuario, fecha y hora y el tipo de cambio utilizado.
- **Fórmula:** `precioHoraUSD = precioHoraPesos / valorDolarDeReferencia`.
- **Trazabilidad:** CU-09, CU-10, CU-65 · `TipoProceso → 1..* PrecioTipoProceso` (historialPrecios: `fechaDesde`, `fechaHasta`, `precioHoraPesos`, `valorDolar`, `usuario`) · `TipoProceso.conocerPrecioVigente(fecha)`.

### RN19 — Procesos tercerizados
- **Tipo:** Estructural
- **Enunciado:** Algunos procesos se contratan a terceros: tratamientos superficiales (zincado, galvanizado), tratamientos térmicos y corte por hilo, entre otros; la pintura se costea aparte (RN20). Para cada proceso tercerizado se registran:
  - un **nombre** (por ejemplo, Galvanizado) y una **descripción**;
  - el **proveedor** seleccionado;
  - el **costo total del servicio** por toda la cantidad efectiva del ítem (por ejemplo, lo que cobra el proveedor por galvanizar los cinco ejes).

  Los procesos tercerizados **no se tipifican en un catálogo**, y los tratamientos superficiales y térmicos se registran como procesos tercerizados.
- **Trazabilidad:** CU-14.1 · `ProcesoTercerizado.nombre`, `ProcesoTercerizado.costoTotal`.

### RN20 — Pintura como proceso mixto
- **Tipo:** Cálculo
- **Enunciado:** La pintura combina insumo y mano de obra:
  - el **insumo** se estima para todo el ítem: tipo de pintura, proveedor, cantidad de litros y precio por litro (**costo de lote**);
  - la **mano de obra** de aplicación se estima por unidad: horas de pintado por unidad y precio por hora (**costo por unidad**).
- **Fórmula:** `insumoPintura = litrosPintura × precioLitro` · `manoObraPintura = horasPintadoPorUnidad × precioHoraPintado` (ver RN23).
- **Trazabilidad:** CU-14.1 · `Pintado`.

### RN21 — Consulta obligatoria de tercerizaciones al cerrar cada ítem
- **Tipo:** Restricción (de interfaz)
- **Enunciado:** Al terminar de cargar cada ítem, el sistema **debe preguntar** si requiere tratamiento térmico, tratamiento superficial u otra tercerización, para no omitir costos de servicios externos.
- **Trazabilidad:** CU-14.1 · RNF01.

### RN22 — Repuestos adquiridos a terceros
- **Tipo:** Estructural / Cálculo
- **Enunciado:** Una pieza o conjunto puede requerir componentes que la empresa no fabrica (rodamientos, tornillos, retenes). Para cada repuesto se registran descripción, **cantidad por unidad del ítem** (por ejemplo, 2 rodamientos por eje), proveedor y costo estimado por unidad del repuesto. Su costo se suma al análisis económico y al precio final.
- **Fórmula:** `costoRepuestosPorUnidad = Σ(cantidadPorUnidad × precioUnitario)` (costo por unidad, RN23).
- **Trazabilidad:** CU-14.1 · `Repuesto`.

### RN50 — Cálculo de la cantidad de material
- **Tipo:** Cálculo
- **Enunciado:** El **peso teórico** del material se calcula a partir de su **presentación**, sus **medidas**, el **largo total** que se necesita —incluido el sobrante previsto, no por pieza— y la **densidad** del material. Las medidas y el largo total se expresan en milímetros, la densidad en kg/dm³ y el resultado se redondea a dos decimales.
- **Fórmula:** `peso (kg) = redondear(sección (mm²) × largoTotal (mm) × densidad (kg/dm³) / 1.000.000, 2)`, con la sección según la presentación:

  | Presentación | Medidas (mm) | Sección | Validación | Prueba con densidad 7,85 |
  |---|---|---|---|---|
  | Barra redonda | Diámetro D | `π × D² / 4` | — | D 50, largo 2.800: 43,16 kg |
  | Placa o chapa | Ancho A, espesor e | `A × e` | — | 1.000 × 3, largo 2.000: 47,10 kg |
  | Tubo redondo | Diámetro exterior D, espesor e | `π × e × (D − e)` | e < D / 2 | 60 × 3, largo 2.800: 11,81 kg |
  | Barra hexagonal | Distancia entre caras E | `(√3 / 2) × E²` | — | E 30, largo 2.800: 17,13 kg |
  | Barra cuadrada | Lado L | `L²` | — | L 40, largo 2.800: 35,17 kg |
  | Caño cuadrado | Lado L, espesor e | `4 × e × (L − e)` | e < L / 2 | 40 × 2, largo 2.800: 6,68 kg |
  | Perfil L | Lados A y B, espesor e | `e × (A + B − e)` | e < A y e < B | 50 × 50 × 5, largo 2.800: 10,44 kg |
  | Hierro T | Ala B, alto H, espesor e (igual en ambos) | `e × (B + H − e)` | e < B y e < H | 50 × 50 × 6, largo 2.800: 12,40 kg |

  - Todas las medidas deben ser **mayores a cero** y posibles. El cálculo no considera radios ni tolerancias.
  - La **densidad utilizada se conserva** en la cotización o en la compra: un cambio posterior en el catálogo no las altera.
  - Las presentaciones **no se administran desde el sistema**, porque cada una tiene sus propias medidas y su forma de cálculo (RNF15).
  - **Implementación:** Definido, **sin sprint asignado** (DTC-293). Hasta entonces la presentación se carga como texto, con sus medidas; la cantidad se ingresa a mano y no se solicita el largo total.
- **Trazabilidad:** CU-69, CU-14.1 (A21), CU-25 (A10) · `Presentacion.calcularSeccion()`, `Presentacion.calcularPeso(densidad)`, `CompraDeMaterial.densidadUsada`.

---

## D. Cálculo del precio

### RN23 — Costos de lote y costos por unidad
- **Tipo:** Cálculo
- **Enunciado:** Los costos de un ítem se clasifican en dos tipos:
  - **Costos de lote:** se estiman una sola vez para toda la cantidad efectiva del ítem: material, procesos tercerizados e insumo de pintura.
  - **Costos por unidad:** se estiman para una unidad del ítem y se multiplican por su cantidad efectiva: procesos propios, mano de obra de pintura y repuestos.
- **Fórmula:**
  ```
  costoLote      = costoMaterial
                 + Σ(costoServicioTercerizado)
                 + litrosPintura × precioLitro
  costoPorUnidad = Σ(horasPorUnidad × costoHora)            [procesos propios]
                 + horasPintadoPorUnidad × precioHoraPintado
                 + Σ(cantidadPorUnidad × precioUnitario)     [repuestos]
  ```
- **Trazabilidad:** CU-14.1 · `ItemCotizacion.calcularCostoLote()`, `ItemCotizacion.calcularCostoPorUnidad()`.

### RN24 — Costo total del ítem (cálculo recursivo)
- **Tipo:** Cálculo
- **Enunciado:** El costo total de cualquier ítem —pieza individual, conjunto o reparación— es la suma de sus costos de lote, sus costos por unidad multiplicados por su cantidad efectiva (RN46) y el costo total de cada una de sus piezas hijas. Se aplica **recursivamente, igual en cualquier profundidad**: una pieza individual no tiene hijas, y un conjunto o reparación suma el costo de sus hijas y el de sus propios componentes.
  - Como la empresa obtiene su ganancia ajustando el precio hora de los tipos de proceso, **el costo total del ítem es su precio**: no se aplica un margen adicional.
  - Un ejemplo completo está en el Anexo E de la ERS.
- **Fórmula:**
  ```
  costoTotalÍtem = costoLote + cantidadEfectiva × costoPorUnidad + Σ(costoTotalÍtemHija)
  ```
- **Trazabilidad:** CU-14.1, CU-14.2 · `ItemCotizacion.calcularCostoTotal()` (Composite).

### RN25 — Precio de los ítems y precio final de la cotización
- **Tipo:** Cálculo
- **Enunciado:** Los precios se calculan **solo para los ítems de primer nivel**.
  - Sobre el costo total de cada ítem se aplica primero el **descuento general** y luego, sobre ese resultado, el **descuento del ítem**, si lo hay (RN26).
  - El **precio unitario se redondea a dos decimales** y el precio total del ítem es el precio unitario por la cantidad; la diferencia de centavos que produzca el redondeo se absorbe en el total del ítem.
  - El precio final de la cotización es la suma de los precios totales de sus ítems de primer nivel.
- **Fórmula:**
  ```
  precioNetoÍtem     = costoTotalÍtem × (1 − %descuentoGeneral) × (1 − %descuentoÍtem)
  precioUnitarioÍtem = redondear(precioNetoÍtem / cantidad, 2)
  precioTotalÍtem    = precioUnitarioÍtem × cantidad
  precioFinal        = Σ(precioTotalÍtem)
  ```
- **Trazabilidad:** CU-14, CU-14.3, CU-18 · `ItemCotizacion.calcularPrecio()`, `Cotizacion.calcularPrecioFinal()`.

### RN26 — Descuentos generales o por ítem
- **Tipo:** Restricción / Cálculo
- **Enunciado:** El descuento puede ser **general** (sobre el total de la cotización) o **particular** (sobre un ítem de primer nivel). Se expresa **siempre como porcentaje** y lleva su motivo. **Un mismo descuento es general o por ítem, nunca ambas cosas.**
  - Ambos tipos pueden coexistir en una misma cotización y **se acumulan**: primero el general y luego, sobre el precio ya descontado, el del ítem.
  - Ejemplo: un 3 % general y un 10 % sobre un ítem de $100.000 dan $87.300.
  - El porcentaje debe ser mayor a 0 y menor a 100, con **hasta dos decimales**.
- **Trazabilidad:** CU-14.3, CU-18 · `Descuento.porcentaje`, `Cotizacion → 0..1 descuentoGeneral`, `ItemCotizacion → 0..1 descuentoItem`.

### RN27 — Seña o adelanto
- **Tipo:** Cálculo
- **Enunciado:** Cuando la compra de material es costosa, la cotización incluye una **seña**, expresada como porcentaje del precio final.
- **Fórmula:** `montoSeña = redondear(precioFinal × porcSeña / 100, 2)`, con `0 < porcSeña < 100` y hasta dos decimales. Como se calcula sobre el precio final, si cambia un descuento se recalcula.
- ⚠️ Pendiente de relevamiento con el cliente: si el sistema registra el cobro de la seña, si se factura como anticipo —RN41 no admite facturar más de lo entregado— y sobre qué importe se calcula en una adjudicación parcial.
- **Trazabilidad:** CU-14.3 · `Cotizacion.calcularSeña()`.

### RN28 — Moneda de referencia y actualización por dólar
- **Tipo:** Restricción
- **Enunciado:** Los precios se referencian al valor del dólar vigente al cotizar, y las cotizaciones pueden emitirse **en pesos o en dólares**.
  - La moneda se fija en los datos generales y es **única para toda la cotización**: todos los costos se registran en esa moneda y el catálogo propone el precio hora en la moneda correspondiente.
  - Si un proveedor cotiza en otra moneda, el encargado de cotización **convierte el importe** con el valor del dólar registrado en la cotización.
  - Los **costos reales** de compras y contrataciones registrados en otra moneda se convierten a la moneda de la cotización con el **valor del dólar de su fecha**, propuesto por el servicio externo (CU-65) y modificable, **conservando el importe original, su moneda y el valor utilizado**.
  - La **actualización automática** de los importes de una cotización anterior por variación del dólar queda como **requerimiento futuro**.
- **Trazabilidad:** CU-14, CU-25, CU-63, CU-65 · `Cotizacion.moneda`, `Cotizacion.valorDolar`, `CompraDeMaterial.moneda/valorDolar`, `ContratacionReal.moneda/valorDolar`.

### RN29 — Validez de la oferta
- **Tipo:** Disparador
- **Enunciado:** Toda cotización tiene un plazo de validez referencial, **habitualmente 7 días hábiles** (parametrizable, RNF15). Los días hábiles son de lunes a viernes y el sistema **no considera feriados**. Superado sin adjudicación, la cotización queda **vencida**; si el cliente sigue interesado, debe crearse una **nueva cotización**.
- **Fórmula:** `fechaVencimiento = fechaEmision + plazoValidez días hábiles` (se calcula al emitir, al pasar a `Cotizado`). Ejemplo: emitida el viernes 20/11/2026 con 7 días hábiles, vence el martes 01/12/2026.
- **Trazabilidad:** CU-14 (paso 15), CU-22 · `Cotizacion.calcularFechaVto()`, `marcarVencido()` · `06-maquinas-de-estado.md` §1.

### RN46 — Cantidad efectiva de un ítem
- **Tipo:** Cálculo
- **Enunciado:** La cantidad efectiva de un ítem es la cantidad de unidades que se fabrican de él en la cotización:
  - en un ítem de primer nivel, es la cantidad solicitada por el cliente;
  - en una pieza hija, es su cantidad por conjunto multiplicada por la cantidad efectiva del ítem que la contiene.
- **Fórmula:** `cantidadEfectiva(hija) = cantidadPorConjunto × cantidadEfectiva(padre)`. Ejemplo: si se cotizan 3 reductores y cada uno lleva 2 ejes, la cantidad efectiva del eje es 2 × 3 = 6.
- **Trazabilidad:** CU-14.2 · `ItemCotizacion.calcularCantidadEfectiva()`.

---

## E. Informe y ciclo de la cotización

### RN30 — Formato y contenido del informe de cotización
- **Tipo:** Restricción
- **Enunciado:** Toda cotización se comunica al cliente con un informe en el **formato propio de Tornería Castro**, cualquiera sea el formato que pida el cliente, de modo de conservar un criterio uniforme. El informe contiene:
  - precio unitario y total de cada ítem y precio final;
  - número de plano con su revisión —o el código interno si la pieza no tiene plano— y nombre de la pieza;
  - plazo de entrega de cada ítem en días hábiles;
  - observaciones, condición de pago de la cotización (RN02) y validez de la oferta.

  Puede enviarse por correo electrónico o WhatsApp. Al generarlo, el encargado de cotización elige su **nivel de detalle** entre opciones cerradas:

  | Aspecto | Opciones |
  |---|---|
  | Componentes de conjuntos y reparaciones | No mostrarlos · mostrar descripción y cantidad sin precio · mostrarlos con precio |
  | Descuentos | Discriminados · incluidos en el precio |

  Cuando los componentes se muestran con precio, se informa el costo total de cada componente de primer nivel del ítem, una línea con los trabajos propios del conjunto sin desglose y, al final del ítem, los descuentos discriminados y el total del ítem; esta opción **no admite** descuentos incluidos en el precio. **En ningún nivel se informan costos internos** (material, horas, costo hora, procesos tercerizados ni proveedores).
- **Trazabilidad:** CU-20, CU-21 · RN42, RNF06, RNF19, RNF20.

### RN31 — Estados de la cotización
- **Tipo:** Restricción
- **Enunciado:** Una cotización **nace en `Borrador`** al confirmarse sus datos generales y atraviesa luego los estados `Cotizado` (emitida), `Vencido`, `Adjudicado` y `AdjudicadoParcial`. `Vencido`, `Adjudicado` y `AdjudicadoParcial` son **finales**. Mientras está en borrador puede **eliminarse**; al emitirse se calcula su fecha de vencimiento. El estado determina qué operaciones se admiten:

  | Operación | Estados admitidos |
  |---|---|
  | Cargar ítems y condiciones, guardar | `Borrador` |
  | Eliminar | `Borrador` |
  | Emitir | `Borrador` |
  | Modificar (CU-18) | `Borrador`, `Cotizado` (vigente) |
  | Generar o enviar informe | `Cotizado` |
  | Adjudicar (CU-23) | **solo** `Cotizado` (vigente) |
  | Recotizar (CU-64) | **solo** `Vencido` |
  | Ninguna sobre la propia cotización (estado final) | `Vencido`, `Adjudicado`, `AdjudicadoParcial` |

  **Una cotización vencida no se modifica:** puede **recotizarse**, generando una **nueva cotización de la misma solicitud a partir de ella** (CU-64), siempre que la solicitud admita nuevas cotizaciones (RN05). Las transiciones se inician desde el detalle de la cotización, con opciones que **solo se ofrecen en los estados admitidos**.
- **Trazabilidad:** `06-maquinas-de-estado.md` §1 · `Cotizacion → CambioEstado → Estado` · CU-14, CU-18, CU-22, CU-23, CU-64 · `Cotizacion.antecedente`.

### RN32 — Variabilidad de la cotización antes de la adjudicación
- **Tipo:** Restricción
- **Enunciado:** Una vez emitida y mientras esté en `Cotizado`, en la cotización pueden variar precios (p. ej. descuentos posteriores), cantidad de piezas, tipo de material y procesos. **Toda variación queda registrada en el historial con su responsable, fecha y hora, motivo (opcional) y los valores anterior y nuevo de cada dato modificado.**
  - Al confirmar las modificaciones, el encargado de cotización **decide si re-emite** la cotización: si lo hace, se registra como fecha de emisión la fecha actual, **se recalcula la fecha de vencimiento** y se genera un nuevo informe, y **las fechas anteriores quedan en el historial**; si no, las fechas no cambian.
  - Los cambios realizados mientras la cotización está en `Borrador` **no se registran** en el historial, porque todavía no es una oferta.
  - Cuando varía la cantidad de un ítem, el sistema recalcula los costos por unidad y la cantidad efectiva de sus piezas hijas, pero **no los costos de lote**, que se estimaron para la cantidad anterior, y **advierte** que deben revisarse el material, los procesos tercerizados y el insumo de pintura.
  - El ajuste del precio unitario al registrar la orden de compra (RN33) no se registra en el historial: queda justificado en las observaciones de la orden de compra.
- **Trazabilidad:** CU-18 · `Cotizacion → 0..* RegistroModificacion` (historialCambios) `→ 1..* DetalleModificacion` · `Cotizacion.reEmitir()` · RNF10.

### RN33 — Adjudicación total o parcial
- **Tipo:** Restricción / Disparador
- **Enunciado:** El cliente puede adjudicar la cotización **total o parcialmente**, aprobando solo los ítems que le interesan. La adjudicación se concreta al recibir la **orden de compra**, que puede ser **formal** (documento PDF o Excel enviado por correo) o **informal** (un mensaje de WhatsApp con la aprobación del presupuesto, habitual en empresas pequeñas). **Cada ítem adjudicado genera una Orden de Trabajo independiente**, por lo que OTs de una misma cotización pueden estar en estados distintos.
  - La orden de compra es **única** para cada cotización: los ítems no adjudicados en ella quedan sin adjudicar en forma definitiva.
  - Al registrarla, el **precio unitario** de cada ítem adjudicado se precarga con su precio cotizado y **puede ajustarse** para reflejar negociaciones no registradas en la cotización; el precio total del ítem es su precio unitario por la cantidad, y el de la orden de compra, la suma de los ítems adjudicados.
  - Se registran además el número y la fecha de la orden de compra, su documento y las **observaciones** que justifiquen los ajustes.
  - En una orden de compra **informal** el número y el documento son **opcionales**; si no tiene número, el sistema asigna una **referencia interna** derivada del número de la cotización (p. ej. `OCI-COT-123-1`).
  - ⚠️ Pendiente de relevamiento con el cliente (orden de compra recibida en término y cargada después del vencimiento): si la vigencia de la cotización se controla contra la fecha en que se recibió la orden de compra o contra la fecha en que se carga.
- **Trazabilidad:** CU-23 · `Cotizacion → 0..1 OrdenDeCompra` (`tipo`, `numero`, `fecha`, `documento`, `observaciones`) · `Cotizacion.adjudicar()` · `ItemCotizacion.precioPactado`, `ItemCotizacion.estaAdjudicado` · RNF11 (atomicidad).

### RN49 — Historial de estados
- **Tipo:** Restricción / Disparador
- **Enunciado:** Cada **cambio de estado** de una solicitud de cotización, una cotización o una Orden de Trabajo se registra con su **fecha y hora**, el **usuario** que lo produjo —o el **sistema**, si fue automático— y, cuando corresponde, su **motivo**. El historial **no puede modificarse** y permite conocer el tiempo que cada entidad permaneció en cada estado.
- **Trazabilidad:** CU-13, CU-14, CU-22, CU-23, CU-24, CU-29, CU-31, CU-32, CU-62 · `SolicitudCotizacion/Cotizacion/OrdenDeTrabajo → 1..* CambioEstado → 1 Estado`, `CambioEstado.calcularDuracion()` · CU-57 (efectividad) y reportes de tiempos por estado.

---

## F. Trabajo adjudicado (Orden de Trabajo)

### RN34 — Precio adjudicado invariable
- **Tipo:** Restricción (invariante)
- **Enunciado:** Al recibirse la orden de compra, el precio acordado con el cliente **queda fijo y no puede modificarse**, aunque cambien costos internos, proveedores o procesos. El precio que queda fijo es el **precio pactado de cada ítem adjudicado** (RN33), que su Orden de Trabajo toma como valor congelado al momento de la adjudicación.
- **Trazabilidad:** CU-23 · `ItemCotizacion.precioPactado` · RNF11.
- **Nota de implementación:** ningún endpoint ni rol puede actualizar `precioPactado` después de registrada la orden de compra.

### RN35 — Cambios de procesos y proveedores después de la adjudicación
- **Tipo:** Restricción
- **Enunciado:** Una vez adjudicado el trabajo pueden modificarse los procesos planificados y cambiarse los proveedores de **materiales, servicios tercerizados, insumo de pintura y repuestos**, registrando el **costo real** de cada compra o contratación.
  - Los cambios de procesos se registran sobre el **plan de producción de la Orden de Trabajo** —la copia de los procesos cotizados que se genera al iniciar la construcción—, por lo que **la cotización no se modifica**.
  - Ninguno de estos cambios altera el precio acordado con el cliente (RN34).
  - Todos quedan registrados en el historial de la Orden de Trabajo con su responsable, fecha y hora y los valores anterior y nuevo.
- **Trazabilidad:** CU-25, CU-28, CU-63 · `OrdenDeTrabajo → 0..* ProcesoHojaRuta` (planProduccion) · `OrdenDeTrabajo → 0..* RegistroModificacion` (historialCambios).

### RN36 — Cancelación excepcional de un trabajo
- **Tipo:** Restricción
- **Enunciado:** Un trabajo adjudicado puede **cancelarse solo mientras no esté finalizado** (desde `PteCompraMaterial`, `MaterialPedido`, `PteConstruccion` o `EnConstruccion`), registrando el motivo. Una vez construida la pieza ya no se cancela: solo resta entregarla y facturarla.
- **Trazabilidad:** CU-24 · `OrdenDeTrabajo.cancelar()`, `motivoCancelacion` · `06-maquinas-de-estado.md` §3.

### RN37 — Ciclo de estados de la Orden de Trabajo
- **Tipo:** Restricción / Disparador
- **Enunciado:** Cada OT recorre: `PteCompraMaterial` → `MaterialPedido` → `PteConstruccion` → `EnConstruccion` → `Finalizado` → `Entregado` → `Facturado`; excepcionalmente puede pasar a `Cancelado` antes de finalizar (CU-24).
  - **Estado inicial:** nace en `PteCompraMaterial` si el ítem o alguno de sus componentes tiene **material cotizado**; en caso contrario nace directamente en `PteConstruccion`.
  - En `PteCompraMaterial` se registra **la compra de cada material cotizado** —proveedor, precio y cantidad efectivamente comprada— (**puede haber varias compras por OT**, y compras adicionales); la OT pasa a `MaterialPedido` cuando todos los materiales tienen su compra registrada. ⚠️ SUPUESTO (pendiente de relevamiento con el cliente): compras de material en conjuntos.
  - ⚠️ Pendiente de relevamiento con el cliente (material sin compra): cómo avanza la OT cuando el material cotizado sale de stock o lo provee el cliente, ya que hoy debe registrarse una compra con precio mayor a cero.
  - Al pasar a `EnConstruccion` **se genera el plan de producción (hoja de ruta)**.
  - Al pasar a `Finalizado` **se registra la hoja de ruta completada**.
  - De la recepción del material se registra además la **fecha en que llegó**, que puede ser anterior a la del cambio de estado.
  - Cada cambio de estado se registra con su fecha y hora y su responsable (RN49).
- **Trazabilidad:** CU-23..27, CU-30..32 · `06-maquinas-de-estado.md` §3 · `OrdenDeTrabajo → 1..* CambioEstado`.

### RN38 — Marcado automático de trabajos demorados
- **Tipo:** Disparador
- **Enunciado:** Antes de la finalización, si la fecha actual supera la fecha de entrega pactada, el trabajo **se marca como demorado**. La marca **no altera su avance** por los estados (demorado es una condición, no un estado). La **fecha de entrega pactada** de cada OT resulta de sumar a la fecha de la orden de compra el plazo de entrega del ítem, expresado en **días hábiles**.
- **Condición:** `estado ∈ {PteCompraMaterial, MaterialPedido, PteConstruccion, EnConstruccion} ∧ hoy > fechaEntregaPactada ⇒ estaDemorado = true`.
- **Fórmula:** `fechaEntregaPactada = fechaOrdenCompra + plazoEntrega (días hábiles)`.
- **Trazabilidad:** CU-23 (calcula la fecha), CU-29 (Temporizador, diario) · `OrdenDeTrabajo.verificarDemora()`, `marcarDemorado()`, `ItemCotizacion.plazoEntrega`.

### RN39 — Hoja de ruta: emisión, ejecución y registro
- **Tipo:** Estructural
- **Enunciado:** La hoja de ruta es la tabla de procesos a realizar, con las columnas **fecha, responsable, observaciones, horas de inicio, horas de final y horas totales**, inicialmente vacías, y puede llevar una **observación inicial** del jefe de taller. Se imprime y acompaña a la pieza por el taller, donde cada responsable anota nombre y apellido, la fecha, las horas y las observaciones de su proceso. Al terminar la pieza, la hoja se registra en el sistema **vinculando cada proceso del plan de producción con su ejecución real**; **un proceso que no figuraba en el plan puede agregarse al registrarla**.
  - Se registra además su **cierre**: la cantidad realizada, que no puede superar la de la orden; si hubo retrabajos; y el motivo del retraso, obligatorio si la OT superó su fecha de entrega pactada o está marcada como demorada.
  - La hoja de ruta completada puede volver a verse e imprimirse desde `Finalizado`.
  - ⚠️ Pendiente de relevamiento con el cliente (cantidad realizada menor a la pedida): cómo se entrega y se factura la OT, ya que hoy pasa a `Entregado` solo cuando se entrega toda su cantidad (RN41).
- **Trazabilidad:** CU-27, CU-30 · `OrdenDeTrabajo.iniciarConstruccion()`, `finalizar()` · `OrdenDeTrabajo → 0..* ProcesoHojaRuta → 0..1 EjecucionProceso` · RNF04.

### RN40 — Cálculo del desvío
- **Tipo:** Cálculo
- **Enunciado:** El desvío de un trabajo se obtiene comparando, **de a pares**, cada componente real contra su planificación en la cotización:
  - **Horas de procesos propios y de pintado:** el tiempo real de cada proceso es el total empleado para todas las unidades del ítem, por lo que se compara contra las horas por unidad planificadas multiplicadas por la cantidad efectiva. Un proceso **agregado al plan de producción después de la adjudicación** se compara contra **cero horas cotizadas**, y uno **planificado que no se realizó**, contra **cero horas reales**.
  - **Material:** **desvío económico**, que compara la cantidad y el precio comprados contra los cotizados, y **desvío técnico**, que compara la cantidad realmente utilizada contra la cotizada y sirve para estimar el sobrante en futuras cotizaciones.
  - **Procesos tercerizados, insumo de pintura y repuestos:** costo real contra costo cotizado. Un costo real registrado **después de la finalización** (por ejemplo, la factura de un servicio tercerizado) **recalcula el desvío**.
  - **Valor económico de las horas:** desvío de horas por el **costo hora cotizado** (en el pintado, el precio hora de pintado cotizado). Se usa el precio de la cotización y no el vigente al finalizar, para que un aumento del catálogo no se informe como desvío. Por ejemplo, un torneado cotizado en 10 horas a $1.500 que llevó 15 horas tiene un desvío de (15 − 10) × 1.500 = $7.500. Un proceso que **no estaba cotizado** se valoriza con el precio hora de su tipo de proceso **vigente a la fecha de finalización**, en la moneda de la cotización.

  El desvío económico del trabajo compara **todo lo cotizado contra lo real**: es la suma de los desvíos económicos de las horas, el material, los procesos tercerizados, el insumo de pintura y los repuestos. Un valor **positivo** indica que el trabajo costó más que lo cotizado, y es la medida de su **rentabilidad** respecto de la cotización. Por agregación, se obtiene el de los conjuntos que lo contienen.
- **Fórmula:**
  ```
  desvíoHoras          = horasReales − horasPorUnidad × cantidadEfectiva
  desvíoEconómicoHoras = desvíoHoras × costoHoraCotizado
                         (proceso no cotizado: horasReales × precioHoraVigenteAlFinalizar)
  desvíoTrabajo        = Σ desvíos económicos de horas, material, tercerizados, insumo de pintura y repuestos
                         (recursivo en conjuntos)
  ```
- **Trazabilidad:** CU-30, CU-51, CU-63 · `EjecucionProceso.calcularDesvio()`, `OrdenDeTrabajo.calcularDesvio()` · `CompraDeMaterial.cantidadUtilizada`, `ContratacionReal`.

### RN41 — Entrega y facturación parcial
- **Tipo:** Restricción
- **Enunciado:** Las piezas de una misma cotización adjudicada pueden entregarse y facturarse por separado, y **la cantidad de una misma Orden de Trabajo puede entregarse y facturarse en partes** (p. ej., de 10 piezas adjudicadas se entregan y facturan 2 y luego las 8 restantes).
  - Cada **entrega** registra su **nº de remito**, su fecha y la **cantidad entregada** de cada OT; cada **facturación**, su **nº de factura**, su fecha, el **importe neto** (a validar: neto sin IVA), la **moneda**, el **valor del dólar** y la **cantidad facturada** de cada OT.
  - Un mismo remito o factura puede comprender **varias OT de la misma fábrica**.
  - **Restricción de cantidades:** la cantidad facturada no puede superar la entregada, ni ésta la cantidad de la orden.
  - La OT pasa a `Entregado` cuando se entregó **toda** su cantidad y a `Facturado` cuando se facturó **toda**.
  - ⚠️ Pendiente de relevamiento con el cliente (entregas durante la producción): si puede entregarse parte de la cantidad de una OT antes de terminarla por completo; hoy solo se entrega desde `Finalizado`.
  - La **emisión** de remitos y facturas queda fuera del alcance del sistema.
- **Trazabilidad:** CU-31, CU-32 · `Entrega → 1..* ItemEntregado → 1 OrdenDeTrabajo` · `Factura → 1..* ItemFacturado → 1 OrdenDeTrabajo` · `OrdenDeTrabajo.calcularCantidadEntregada()`, `calcularCantidadFacturada()`.

---

## G. Confidencialidad y acceso

### RN42 — Separación entre información al cliente e información interna
- **Tipo:** Acceso
- **Enunciado:** La información se clasifica en **tres niveles**. El cliente **no es usuario del sistema**: solo recibe el informe de cotización. Un mismo dato puede informarse al cliente y ser reservado dentro de la empresa (p. ej., la seña o la condición de pago):

  | Nivel | Contenido |
  |---|---|
  | **(a) Información al cliente** | Precios unitarios y totales por ítem, precio final, plazos de entrega, condición de pago, seña y validez de la oferta |
  | **(b) Información de producción** | Material (calidad, presentación, cantidad, proveedor y precio, cotizados y comprados); procesos tercerizados, insumo de pintura y repuestos (proveedor y costo, cotizados y reales); procesos propios **sin importes** (tipo, descripción y horas por unidad); horas reales; desvíos en horas y desvíos de material, procesos tercerizados, insumo de pintura y repuestos, **en cantidad y en importe** |
  | **(c) Información comercial reservada** | Costo hora y mano de obra de procesos propios y de pintura; costo total del ítem; precios cotizados y pactados; descuentos; seña; condición de pago; ajustes y observaciones de la orden de compra; desvío económico de los procesos propios y de las horas de pintado; desvío económico total (rentabilidad); montos facturados; reportes de facturación y efectividad |

  El informe al cliente **solo contiene el nivel (a)**. El jefe de taller **solo tiene acceso al nivel (b)**: ve los precios de materiales, procesos tercerizados, insumo de pintura y repuestos, pero **no los de la mano de obra ni el desvío económico total**, del que podrían deducirse. El encargado de recepción ve, en el detalle de la OT, los importes de las compras y contrataciones y **todos los desvíos, incluido el económico total**.
- **Trazabilidad:** CU-19, CU-20, CU-25, CU-30, CU-63, CU-69 · RNF09 · `07-matriz-rbac.md`.

### RN43 — ~~ELIMINADA~~
- Su contenido (acceso restringido del personal de taller) se incorporó a RN42 en la ERS V1.3; en la ERS V1.4 figura como **eliminada**. El número no se reutiliza.

### RN44 — Rol del usuario y baja de empleados
- **Tipo:** Acceso / Disparador
- **Enunciado:**
  - El **rol es un permiso del sistema asignado al usuario**, no un atributo del empleado. Se define al crear la cuenta y puede modificarse después.
  - Los roles forman un **catálogo cerrado**, igual a los actores internos (JT, ERP, ER, EC, AT, AS), y no se administran desde el sistema.
  - Un usuario puede tener **uno o varios** roles.
  - **Al dar de baja lógica a un empleado, el sistema desactiva automáticamente su usuario**, si tiene uno.
- **Trazabilidad:** CU-05, CU-06, CU-48 · `Usuario → 1..* Rol`, `Usuario → 1 Empleado`, `Empleado.activo`, `Usuario.activo`.
