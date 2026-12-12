# 05 · Modelo de dominio (diagrama de clases)

> Fuente: Modelo de Dominio V1.3.
> **No se especifican tipos de datos.** Los tipos los define `schema.prisma` y se documentan en `08-erd.md`.

---

## 1. Diagrama completo

```mermaid
classDiagram
    direction LR

    namespace EntradaComercial {
        class FabricaCliente {
            -nombre
            -cuit
            -direccion
            -condicionPago
            -codigoFabrica
        }
        class Rubro {
            -nombre
            -descripcion
        }
        class EncargadoCliente {
            -nombre
            -apellido
            -mail
            -telefono
        }
        class SolicitudCotizacion {
            -nroSolicitud
            -fechaSolicitud
            -descripcion
            -numeroPedidoCliente
            -fechaDesestimacion
            -motivoDesestimacion
            +new()
            +agregarCotizacion()
            +quitarCotizacion()
            +evaluarCierre()
            +desestimar()
        }
        class EstadoSolicitud {
            -nombre
        }
        class Documento {
            -tipoDocumento
            -nombreArchivo
            -ubicacion
        }
    }

    namespace Cotizaciones {
        class Cotizacion {
            -nroCotizacion
            -fechaCotizacion
            -fechaVtoOferta
            -plazoValidez
            -moneda
            -precioDolar
            -condicionPago
            -porcSeña
            -precioFinal
            -observaciones
            -nroOrdenCompra
            -fechaOrdenCompra
            -ordenCompraPdf
            -observacionesOC
            +new()
            +guardarBorrador()
            +eliminarBorrador()
            +emitir()
            +calcularFechaVto()
            +calcularPrecioFinal()
            +calcularSeña()
            +controlarFechaValidez()
            +estaVigente()
            +marcarVencido()
            +adjudicar()
            +estaAdjudicado()
        }
        class EstadoCotizacion {
            -nombre
        }
        class ItemCotizacion {
            -orden
            -descripcion
            -cantidad
            -cantidadPorConjunto
            -plazoEntrega
            -precioUnitario
            -precioPactado
            -estaAdjudicado
            +calcularCantidadEfectiva()
            +calcularCostoLote()
            +calcularCostoPorUnidad()
            +calcularCostoTotal()
            +calcularPrecio()
            +marcarAdjudicado()
            +crearOrdenDeTrabajo()
        }
        class TipoItem {
            -nombre
            +new()
        }
        class Descuento {
            -porcentaje
            -motivo
        }
        class HistorialCambio {
            -fechaHoraCambio
            -valorAnterior
            -valorActual
        }
    }

    namespace PiezaYMaterial {
        class Pieza {
            -idPieza
            -numeroPlano
            -revision
            -variante
            -codigoInterno
            -nombre
        }
        class Material {
            -nombre
            -calidad
        }
        class CompraDeMaterial {
            -ambito
            -presentacion
            -unidadMedida
            -cantidadMaterial
            -precioXUnidad
        }
        class Repuesto {
            -ambito
            -nombre
            -descripcion
            -cantidadPorUnidad
            -precio
            +new()
            +calcularCostoPorUnidad()
        }
    }

    namespace ProcesosPlanificados {
        class ProcesoPlanificado {
            <<abstract>>
            -orden
            -descripcion
            +new()
            +calcularCostoEstimado()
        }
        class ProcesoPropio {
            -horasPorUnidad
            -precioHora
            +new()
            +calcularCostoEstimado()
        }
        class ProcesoTercerizado {
            -nombre
            -costoTotalServicio
            +calcularCostoEstimado()
        }
        class Pintado {
            -cantidadLitros
            -costoXLitro
            -horasPintadoPorUnidad
            -precioHora
            +calcularCostoEstimado()
        }
        class TipoProceso {
            -nombre
            -descripcion
            -precioHoraBasePesos
            -precioHoraBaseUSD
            +new()
            +calcularPrecioUSD()
        }
    }

    namespace Produccion {
        class OrdenDeTrabajo {
            -fechaEntregaPactada
            -estaDemorado
            -motivoCancelacion
            -observaciones
            +new()
            +calcularFechaEntregaPactada()
            +comprarMaterial()
            +registrarContratacion()
            +recibirMaterial()
            +construir()
            +generarHojaDeRuta()
            +registrarHojaDeRuta()
            +finalizar()
            +entregar()
            +facturar()
            +cancelar()
            +verificarDemora()
            +marcarDemorado()
        }
        class EstadoOT {
            -nombre
        }
        class EjecucionProceso {
            <<abstract>>
            -observaciones
            +calcularCostoReal()
            +calcularDesvio()
        }
        class EjecucionPropio {
            -cantHorasReales
            -precioHoraReal
            +calcularCostoReal()
            +calcularDesvio()
        }
        class EjecucionTercerizado {
            -costoRealServicio
            +calcularCostoReal()
            +calcularDesvio()
        }
        class EjecucionPintado {
            -cantHorasReales
            -cantidadLitrosReal
            -costoPorLitroReal
            -precioHoraReal
            +calcularCostoReal()
            +calcularDesvio()
        }
        class Remito {
            -numero
            -fechaEntrega
        }
        class Factura {
            -numero
            -fechaFactura
            -montoFinal
        }
    }

    namespace ProveedoresPersonalAcceso {
        class Proveedor {
            -nombre
            -descripcion
            -direccion
            -mail
            -telefono
            -observaciones
        }
        class TipoProveedor {
            -tipo
            -descripcion
        }
        class Empleado {
            -nombre
            -apellido
            -activo
        }
        class Usuario {
            -nombre
            -contraseña
            -activo
            +validarContrasenia()
        }
        class Rol {
            -rol
            -descripcion
        }
        class Sesion {
            -fechaHoraInicio
            -fechaHoraFin
            +estaActiva()
        }
    }

    %% Entrada comercial
    FabricaCliente --> "1..*" EncargadoCliente : encargados
    FabricaCliente --> "1" Rubro : rubro
    EncargadoCliente --> "1..*" SolicitudCotizacion : solicitudes
    SolicitudCotizacion --> "1" EstadoSolicitud : estado
    SolicitudCotizacion --> "0..*" Cotizacion : cotizaciones
    SolicitudCotizacion --> "0..*" Documento : documentacion
    SolicitudCotizacion --> "1" Usuario : encargadoAsignado
    SolicitudCotizacion --> "0..1" Usuario : responsableDesestimacion

    %% Cotización
    Cotizacion --> "1" EstadoCotizacion : estado
    Cotizacion --> "1" Usuario : responsable
    Cotizacion --> "0..1" Descuento : descuentoGeneral
    Cotizacion o-- "1..*" ItemCotizacion : itemsCotizacion
    ItemCotizacion *-- "0..*" ItemCotizacion : piezasHijas
    ItemCotizacion --> "1" TipoItem : tipoItem
    ItemCotizacion --> "0..1" Descuento : descuentoItem
    ItemCotizacion --> "0..*" HistorialCambio : historialNegociacion
    ItemCotizacion --> "0..*" Documento : documentos
    Pieza --> "0..*" ItemCotizacion : cotizaciones
    Pieza --> "1" FabricaCliente : fabrica
    HistorialCambio --> "1" Usuario : responsable

    %% Material y repuestos
    ItemCotizacion --> "0..1" CompraDeMaterial : materialCotizado
    ItemCotizacion --> "0..*" Repuesto : repuestos
    Material --> "0..*" CompraDeMaterial : compras
    CompraDeMaterial --> "1" Proveedor : proveedorMaterial
    Repuesto --> "1" Proveedor : proveedorRepuesto

    %% Procesos planificados
    ItemCotizacion --> "0..*" ProcesoPlanificado : procesos
    ProcesoPlanificado <|-- ProcesoPropio
    ProcesoPlanificado <|-- ProcesoTercerizado
    ProcesoPlanificado <|-- Pintado
    ProcesoPropio --> "1" TipoProceso : tipo
    ProcesoTercerizado --> "1" Proveedor : proveedorProceso
    Pintado --> "1" Proveedor : proveedorPintura

    %% Producción
    OrdenDeTrabajo --> "1" ItemCotizacion : itemAdjudicado
    OrdenDeTrabajo --> "1" EstadoOT : estado
    OrdenDeTrabajo --> "0..1" CompraDeMaterial : materialComprado
    OrdenDeTrabajo --> "0..*" Repuesto : repuestosReales
    OrdenDeTrabajo --> "0..*" ProcesoPlanificado : procAgregados
    OrdenDeTrabajo --> "0..*" EjecucionProceso : registroProcesos
    OrdenDeTrabajo --> "0..*" HistorialCambio : historialPieza
    Remito --> "1" OrdenDeTrabajo : ordenTrabajo
    Factura --> "1" OrdenDeTrabajo : ordenTrabajo
    ProcesoPlanificado --> "0..1" EjecucionProceso : ejecucion
    EjecucionProceso <|-- EjecucionPropio
    EjecucionProceso <|-- EjecucionTercerizado
    EjecucionProceso <|-- EjecucionPintado
    EjecucionPropio --> "1" TipoProceso : tipo
    EjecucionPropio --> "1" Empleado : responsable
    EjecucionTercerizado --> "1" Proveedor : proveedorProcesoReal
    EjecucionPintado --> "1" Proveedor : proveedorPinturaReal

    %% Proveedores, personal y acceso
    Proveedor --> "1" TipoProveedor : tipo
    Usuario --> "1" Empleado : empleado
    Usuario --> "1..*" Rol : roles
    Sesion --> "1" Usuario : usuario
```

### 1.1 Valores de dominio (catálogos cerrados)

| Clase / atributo | Valores |
|---|---|
| `EstadoSolicitud.nombre` | `Pendiente`, `EnCotizacion`, `Concretada`, `Desestimada` |
| `EstadoCotizacion.nombre` | `Borrador`, `Cotizado`, `Vencido`, `Adjudicado`, `AdjudicadoParcial` |
| `EstadoOT.nombre` | `PteCompraMaterial`, `MaterialPedido`, `PteConstruccion`, `EnConstruccion`, `Finalizado`, `Entregado`, `Facturado`, `Cancelado` |
| `TipoItem.nombre` | `PiezaIndividual`, `Conjunto`, `Reparacion` |
| `Documento.tipoDocumento` | PDF de la solicitud, plano (PDF o AutoCAD), fotografía de pieza patrón, diseño 3D |
| `TipoProveedor.tipo` | `ProveedorMaterial`, `ProveedorProceso`, `ProveedorRepuesto`, `ProveedorPintura` |
| `CompraDeMaterial.ambito` / `Repuesto.ambito` | `Cotizado`, `Real` (en `CompraDeMaterial`: `MaterialCotizado`, `MaterialComprado`) |
| `CompraDeMaterial.unidadMedida` | `kg`, `metro` (metro solo para caño / cilindro hueco, RN14) |
| `CompraDeMaterial.presentacion` | cilindro sólido, hexágono sólido, planchuela, caño, cilindro hueco, cortado por hilo, cortado por láser… (parametrizable, RNF15) |
| `Rol.rol` | `JT`, `ERP`, `ER`, `EC`, `AT`, `AS` (RN44) |
| `SolicitudCotizacion.nroSolicitud` | Correlativo, p. ej. `COT-123` (RN03) |
| `Cotizacion.nroCotizacion` | Número de la solicitud + número de orden, p. ej. `COT-123-1` (RN04) |
| `Pieza.codigoInterno` | Solo sin número de plano: `<código fábrica>-<correlativo de 4 dígitos>` (p. ej. `OXY-0001`, RN06) |

---

## 2. Argumentación por bloque

### 2.1 Entrada comercial
- **FabricaCliente:** fábrica industrial con un rubro y varios encargados. Concentra los datos comerciales necesarios para cotizar: nombre, `codigoFabrica` (3 caracteres alfanuméricos, único sin distinguir mayúsculas, no modificable ni reutilizable), CUIT, dirección y `condicionPago` (texto, opcional) (RN01, RN02). Su baja lógica da de baja también a sus encargados.
- **EncargadoCliente:** trabajador de la fábrica que pide cotizaciones; puede haber varios por fábrica. Un particular = encargado + fábrica de rubro «Particular».
- **SolicitudCotizacion:** el pedido que llega por mail o WhatsApp antes de que exista un presupuesto.
  - Registra la entrada administrativa (fecha, descripción, cliente) y su documentación, como instancias de `Documento`.
  - Se asigna a un encargado de cotización (`encargadoAsignado : Usuario`, multiplicidad 1), seleccionado al registrarla entre los usuarios activos con ese rol (RN48).
  - Lleva el número correlativo del pedido (`COT-123`), del que derivan los números de sus cotizaciones (`COT-123-1`, `COT-123-2`, …).
  - Tiene un estado (`EstadoSolicitud`) que indica si la demanda sigue abierta; cuando se desestima registra fecha, motivo y responsable.
  - Evalúa su cierre cada vez que una de sus cotizaciones alcanza un estado final, y no admite nuevas cotizaciones una vez concretada o desestimada (RN45).
  - Asegura que ningún trabajo entre a producción sin registro (RN03).
- **EstadoSolicitud:** codifica los estados de la máquina de estados de la solicitud (ver `06` §2).
- **Documento:** archivo recibido con una solicitud: PDF de la solicitud, plano (PDF o AutoCAD), fotografía de pieza patrón o diseño 3D (`tipoDocumento`, `nombreArchivo`, `ubicacion`). Pertenece a una `SolicitudCotizacion` (1 — 0..*). Un `ItemCotizacion` se vincula con cero o más documentos de su solicitud (0..* — 0..*), **sin documento principal**, lo que deja trazado qué archivos se usaron para cotizar cada pieza (RN47).

### 2.2 Cotización
- **Cotizacion:** oferta económica formal de una solicitud.
  - Agrupa los datos generales (moneda, fecha, plazo de validez, valor del dólar, seña), calcula el precio final y controla su vigencia.
  - Su número se forma con el de la solicitud y un número de orden (`COT-123-1`) y se asigna al crearse; la moneda es única y queda fija.
  - El precio final se obtiene aplicando sobre el costo total de cada ítem de primer nivel primero el descuento general y luego el del ítem (RN25).
  - Registra los datos de su **única** orden de compra (`nroOrdenCompra`, `fechaOrdenCompra`, `ordenCompraPdf`, `observacionesOC`). Su precio pactado no es un atributo: se calcula como la suma de los precios pactados de los ítems adjudicados.
  - Registra su condición de pago (`condicionPago`), de texto y obligatoria: se sugiere a partir de la condición de pago de la fábrica y el EC puede modificarla, o la ingresa manualmente si la fábrica no tiene (RN02).
  - Registra su responsable (`responsable : Usuario`, multiplicidad 1): el usuario que la crea en CU-14, que puede no ser el encargado asignado a la solicitud (RN48).
- **EstadoCotizacion:** codifica los estados de su máquina de estados (ver `06` §1).
- **ItemCotizacion (clase nuclear):** una línea de la cotización, es decir el trabajo que se presupuesta y, si se adjudica, se fabrica. Puede ser pieza individual, conjunto/ensamblaje o reparación.
  - Calcula su costo total separando los **costos de lote** (material, tercerizados e insumo de pintura) de los **costos por unidad** (procesos propios, mano de obra de pintura y repuestos), que se multiplican por su cantidad efectiva (RN23, RN24); aplica su descuento y fija su precio unitario y total (RN25).
  - `calcularCostoLote()`, `calcularCostoPorUnidad()` y `calcularCostoTotal()` expresan el cálculo económico.
  - Las piezas hijas registran su `cantidadPorConjunto`; `calcularCantidadEfectiva()` devuelve la cantidad solicitada en los ítems de primer nivel y `cantidadPorConjunto × cantidad efectiva del padre` en las hijas (RN46).
  - Los ítems de primer nivel registran su `plazoEntrega`, en días hábiles contados desde la fecha de la orden de compra.
  - En las piezas individuales el material es obligatorio (`ItemCotizacion 0..1 CompraDeMaterial` admite cero solo en conjuntos y reparaciones) y todo ítem debe tener al menos un costo (RN12).
  - En adjudicación parcial, `estaAdjudicado` indica si el ítem fue aprobado.
  - Al adjudicarse registra su `precioPactado` (unitario), precargado con el precio unitario cotizado y ajustable al registrar la OC (RN33); es el precio que su OT conserva congelado (RN34). Luego crea su OT.
- **TipoItem:** clase de trabajo. "Pieza hija" no es un tipo: es la posición en la jerarquía.
- **Descuento (siempre porcentual):** rebaja porcentual con su motivo. Se asocia opcionalmente al ítem de primer nivel (descuento por ítem) y opcionalmente a la cotización (descuento general). Un mismo descuento es general o por ítem, pero ambos pueden coexistir en una cotización y se acumulan: primero el general y luego el del ítem (RN26).
- **HistorialCambio:** traza de un cambio (valor anterior, valor nuevo, fecha y hora, responsable). Se usa en dos momentos:
  - sobre `ItemCotizacion` (`historialNegociacion`): variaciones de precios, cantidades, materiales y procesos mientras la cotización se negocia y no fue adjudicada;
  - sobre `OrdenDeTrabajo` (`historialPieza`): cambios de procesos y proveedores después de la adjudicación, que no alteran el precio.

### 2.3 Pieza, material y repuestos
- **Pieza:** identidad de una pieza de una fábrica cliente. Atributos: `idPieza` (interno), `numeroPlano` (opcional), `revision` (formato libre: A, B, 1.2, 4; opcional), `variante` (descripción de la diferencia; opcional), `codigoInterno` (solo sin plano, p. ej. `OXY-0001`) y `nombre`; se asocia a 1 `FabricaCliente`.
  - La combinación fábrica + número de plano + revisión + variante es **única** (o fábrica + código interno si no hay plano). Una revisión o una variante nuevas son piezas distintas que comparten el número de plano, lo que permite consultar juntas todas sus versiones (RN06, RN07).
  - **No guarda archivos:** su documentación es la de los ítems que la cotizaron.
  - Su relación con `ItemCotizacion` es 1 — 0..*: la misma pieza puede cotizarse en muchas solicitudes, en varias cotizaciones de una misma solicitud, más de una vez en una cotización o como componente de distintos conjuntos; cada ítem conserva su propia cantidad, costos y precio (RN47).
- **Material:** catálogo (nombre + calidad). No conoce proveedor ni presentación; participa de tantas compras (0..*) como veces se lo cotice o adquiera.
- **CompraDeMaterial:** compra de material asociada a un trabajo; desacopla material y proveedor del ítem y de la OT. Contiene cantidad, precio por unidad, presentación, unidad de medida (kg; metro para caño) y proveedor. `ambito` distingue sus dos instancias:
  - **MaterialCotizado:** la estimada por el EC;
  - **MaterialComprado:** la real, registrada por el JT.

  Compararlas da el desvío de material (RN40).
- **Repuesto:** componente que no se fabrica (rodamientos, retenes) y se compra afuera. Su cantidad se expresa **por unidad del ítem** (p. ej. 2 rodamientos por eje), por lo que su costo es un costo por unidad (RN22). Como el material, tiene una instancia cotizada y otra real, registrada por el JT en CU-63, que permite calcular su desvío.

### 2.4 Procesos planificados
- **ProcesoPlanificado (abstracta):** un paso del trabajo tal como se planifica. Tiene orden en la hoja de ruta, descripción y `calcularCostoEstimado()` polimórfico.
  - **ProcesoPropio:** trabajo del taller, con horas estimadas **por unidad del ítem** (`horasPorUnidad`); el tiempo de preparación de un lote se prorratea entre las unidades (RN16). Su `precioHora` es una copia editable del catálogo (RN17).
  - **Pintado:** combina insumo (litros × costo por litro, con su proveedor de pintura), que es un **costo de lote**, y mano de obra (`horasPintadoPorUnidad` × precio hora), que es un **costo por unidad** (RN20).
  - **ProcesoTercerizado:** servicio externo (galvanizado, zincado, tratamientos térmicos…) con su costo total para toda la cantidad efectiva (costo de lote) y su proveedor; no registra horas. **No se tipifica:** cada instancia se identifica con un `nombre` y una descripción (RN19).
- **TipoProceso:** catálogo con precio hora base en $ y USD (RN17, RN18). Solo se asocia a `ProcesoPropio` y `EjecucionPropio`, porque solo el trabajo del taller se cobra por hora según una categoría preestablecida.

### 2.5 Producción y ejecución real
- **OrdenDeTrabajo:** trabajo adjudicado en curso.
  - Sigue su ciclo de estados (`06` §3).
  - Registra la compra real del material (`MaterialComprado`) y las **contrataciones reales de tercerizados, insumo de pintura y repuestos** (CU-63); genera y registra la hoja de ruta; calcula desvíos; se marca demorada o se cancela.
  - Es donde vive lo "real" que difiere de lo planificado. **El precio, en cambio, queda congelado en el ítem adjudicado (`precioPactado`)** al recibirse la OC y no vuelve a tocarse (RN34).
  - Su `fechaEntregaPactada` se calcula sumando a la fecha de la OC el plazo de entrega del ítem en días hábiles; es la que controla CU-29 para marcarla como demorada (RN38).
- **EjecucionProceso (abstracta):** lo que efectivamente pasó con un proceso. Subclases: `EjecucionPropio` (responsable, horas y precio hora reales), `EjecucionPintado` (lo anterior más litros, costo y proveedor de pintura reales) y `EjecucionTercerizado` (costo y proveedor reales del servicio). Cada una tiene `calcularCostoReal()` y `calcularDesvio()` contra su contraparte planificada.
  - El **precio hora real** de `EjecucionPropio` no lo carga nadie: el sistema lo toma del `TipoProceso` vigente al registrarse la finalización (CU-30).
  - El costo y el proveedor reales de `EjecucionTercerizado` y del insumo de `EjecucionPintado` los registra el JT en CU-63.
- **Remito / Factura:** registran número y fecha (y monto en la factura). Como la entrega y la facturación pueden ser parciales, cada OT tiene los suyos. **El sistema no los emite.**

### 2.6 Proveedores, personal y acceso
- **Proveedor + TipoProveedor:** quien suministra material, servicios tercerizados, repuestos o pintura.
- **Empleado:** el personal. `activo = false` en la baja lógica, y eso **desactiva su `Usuario`** (RN44).
- **Usuario / Rol / Sesion:** autenticación y control de acceso por rol (RNF08, RNF09), base del requisito de que el taller no acceda a la información comercial reservada (RN42). Un usuario tiene `1..*` roles. `Usuario` es además el **encargado asignado** a cada solicitud y el **responsable** de cada cotización, lo que permite filtrar consultas y estadísticas por encargado de cotización (CU-15, CU-51, CU-57).

---

## 3. Relaciones clave (multiplicidades = reglas de negocio)

| Relación | Multiplicidad | Regla que codifica |
|---|---|---|
| `EncargadoCliente → SolicitudCotizacion` | 1 → 1..* | Un cliente pide muchas veces |
| `SolicitudCotizacion → Cotizacion` | 1 → 0..* | Reparto en varias cotizaciones y nuevas cotizaciones; mientras está `Pendiente` no tiene ninguna (RN05, RN45) |
| `SolicitudCotizacion → Documento` | 1 → 0..* | La documentación llega con la solicitud (RN03) |
| `SolicitudCotizacion → Usuario` (encargadoAsignado) | 0..* → 1 | Toda solicitud tiene un encargado de cotización asignado (RN48) |
| `Cotizacion → Usuario` (responsable) | 0..* → 1 | Toda cotización tiene un responsable (RN48) |
| `Cotizacion ◇ ItemCotizacion` | 1 → 1..* | La cotización tiene al menos un ítem; un ítem no existe fuera de ella (RN09) |
| `ItemCotizacion ◆ piezasHijas` | 0..* | Composite: conjunto/reparación de cualquier profundidad (RN11) |
| `Pieza → ItemCotizacion` | 1 → 0..* | Una pieza se cotiza muchas veces; historial por nº de plano (RN08, RN47) |
| `Pieza → FabricaCliente` | 1 | Unicidad por fábrica, nº de plano, revisión y variante (RN06) |
| `ItemCotizacion ↔ Documento` | 0..* ↔ 0..* | Archivos usados para cotizar el ítem, sin principal (RN47) |
| `ItemCotizacion → CompraDeMaterial` | 0..1 (MaterialCotizado) | Material obligatorio en piezas individuales, opcional en conjuntos y reparaciones (RN12) |
| `ItemCotizacion → ProcesoPlanificado` | 0..* | Procesos opcionales; al menos un costo por ítem (RN12) |
| `OrdenDeTrabajo → CompraDeMaterial` | 0..1 (MaterialComprado) | Material real para el desvío (RN40) |
| `OrdenDeTrabajo → ItemCotizacion` | 1 ↔ 0..1 | **Bisagra de la adjudicación parcial**: cada ítem adjudicado genera exactamente una OT (RN33) |
| `ProcesoPlanificado → EjecucionProceso` | 0..1 | Desvío par a par (RN40) |
| `Descuento` en cotización y en ítem | 0..1 / 0..1 | General y por ítem acumulables; un mismo descuento es de un solo tipo (RN26) |
| `Usuario → Rol` | 1..* | Múltiples roles por usuario (RN44) |

---

## 4. Observaciones para el diseño

- **Entidad faltante para RNF21:** el registro de envíos del informe (canal, destinatario, fecha y hora, usuario, resultado) no tiene clase en el modelo. `⚠️ SUPUESTO` Hay que agregarla en el diseño o en el `schema.prisma` (p. ej. `EnvioInforme`, asociada a `Cotizacion`).
- **Contadores correlativos:** `SolicitudCotizacion.nroSolicitud` (RN03), el número de orden de `Cotizacion.nroCotizacion` dentro de su solicitud (RN04) y el código interno de `Pieza` (RN06) necesitan una generación atómica bajo concurrencia.
- **Días hábiles:** `OrdenDeTrabajo.calcularFechaEntregaPactada()` suma días hábiles a la fecha de la OC (RN38). `⚠️ SUPUESTO` Falta definir si los días hábiles excluyen feriados y, en ese caso, cómo se administra el calendario. Para la validez de la oferta (RN29) se decidió no considerar feriados.
- **Instancia real de repuestos:** el modelo indica que `Repuesto` tiene una instancia cotizada y otra real (CU-63). `⚠️ SUPUESTO` Se representa con `ambito` y la asociación `OrdenDeTrabajo → 0..* Repuesto` (`repuestosReales`), por analogía con `CompraDeMaterial`.
