# 05 · Modelo de dominio (diagramas de clases)

> Fuente: Modelo de Dominio V1.5 (§1, dividido por funcionalidad). Los diagramas son los del documento V1.5 (código Mermaid en `Workspace/Diagramas/md*.mmd` y, los modificados en esa versión, en `Workspace/Diagramas V1.5/md*.mmd`).
> **No se especifican tipos de datos.** Los tipos los define `schema.prisma`.
> Cada diagrama muestra solo las clases de su funcionalidad y los atributos y responsabilidades esenciales; una clase que aparece en varios diagramas es la misma. En cada relación, «Cambio» señala lo que difiere de la versión 1.3.

---

El modelo del dominio se presenta dividido por funcionalidad. Cada diagrama muestra sólo las clases que intervienen en esa funcionalidad y, de ellas, los atributos y responsabilidades esenciales para entender sus relaciones; una clase que aparece en varios diagramas es la misma, vista desde otro aspecto, y sus atributos completos son la unión de lo que muestran.
Las multiplicidades codifican reglas del negocio y se leen desde cada extremo: «ItemCotizacion 1..* → 1 Pieza» significa que cada ítem cotiza una pieza y que una pieza se cotiza en uno o más ítems. El rombo lleno (composición) indica que la parte no existe fuera del todo y se elimina con él; la flecha indica qué clase conoce a la otra. En cada relación se indica, con «Cambio», lo que difiere de la versión 1.3.

## 1. Clientes y solicitudes de cotización

```mermaid
classDiagram
direction LR
class Rubro {
  nombre
}
class FabricaCliente {
  codigoFabrica
  nombre
  condicionPago
  darDeBaja()
}
class EncargadoCliente {
  nombre
  apellido
  mail
  telefono
}
class SolicitudCotizacion {
  numero
  fechaSolicitud
  pedidoCliente
  descripcion
  agregarCotizacion()
  evaluarCierre()
  desestimar(motivo)
  reasignar(encargado)
}
class Documento {
  tipoDocumento
  nombreArchivo
}
class Usuario
class Cotizacion
FabricaCliente "0..*" --> "1" Rubro : rubro
FabricaCliente "1" *-- "0..*" EncargadoCliente : encargados
SolicitudCotizacion "0..*" --> "1" EncargadoCliente : solicitante
SolicitudCotizacion "1" *-- "0..*" Documento : documentacion
SolicitudCotizacion "0..*" --> "1" Usuario : encargadoAsignado
SolicitudCotizacion "1" --> "0..*" Cotizacion : cotizaciones
```

**Clases**

FabricaCliente concentra los datos comerciales de la fábrica (código, CUIT, condición de pago) y su baja da de baja a sus encargados (RN01, RN02). EncargadoCliente es la persona que pide cotizaciones; un particular se registra como encargado de una fábrica de rubro «Particular». El término «cliente» designa al encargado y, por extensión, a su fábrica (RN01). SolicitudCotizacion representa el pedido que llega por mail o WhatsApp antes de que exista un presupuesto: es la entrada administrativa que cierra «el abismo» (ningún trabajo entra a producción sin registro, RN03), lleva el número correlativo del que derivan los de sus cotizaciones y evalúa su propio cierre (RN45). Documento es cada archivo recibido con la solicitud.

**Relaciones**

- FabricaCliente 0..* → 1 Rubro. Toda fábrica pertenece a un único rubro, que el reporte anual de facturación usa para agrupar (CU-50); un rubro puede no tener fábricas todavía. Sin cambios.
- FabricaCliente 1 ◆ 0..* EncargadoCliente. Un encargado sólo existe como contacto de su fábrica y se da de baja con ella (RN01), por eso es composición. Cambio: el mínimo pasa de 1 a 0, porque la fábrica se registra antes que sus encargados (CU-58 y luego CU-1).
- SolicitudCotizacion 0..* → 1 EncargadoCliente (solicitante). Cada solicitud la pide un encargado concreto (RN01), del que se toman el correo y el teléfono para enviar el informe. Cambio: en la versión 1.3 la relación se leía «Cliente 1..* Solicitud», lo que impedía registrar un encargado que todavía no pidió nada.
- SolicitudCotizacion 1 ◆ 0..* Documento. Los archivos llegan con la solicitud y sólo tienen sentido dentro de ella; la documentación es opcional (RN03). Los ítems de cotización los referencian sin poseerlos (funcionalidad 2). Sin cambios.
- SolicitudCotizacion 0..* → 1 Usuario (encargadoAsignado). La solicitud entra en la cola de trabajo de un encargado de cotización (RN48). Cambio: se agrega la responsabilidad reasignar(), porque el vínculo puede cambiar mientras la solicitud está abierta (CU-68).
- SolicitudCotizacion 1 → 0..* Cotizacion. Una solicitud puede repartirse en varias cotizaciones elaboradas en paralelo o recibir una recotización (RN05); mientras está pendiente no tiene ninguna. Es asociación y no composición porque la cotización tiene identidad, historial y orden de compra propios. Sin cambios.
- Estado de la solicitud. La solicitud conoce su historial de estados mediante CambioEstado (funcionalidad 5). Cambio: la clase EstadoSolicitud se unifica en Estado, y los datos de la desestimación (fecha, motivo y responsable) pasan al CambioEstado que la registra.

---

## 2. Cotización y composición del ítem

```mermaid
classDiagram
direction LR
class Cotizacion {
  numero
  moneda
  valorDolar
  plazoValidez
  fechaEmision
  fechaVencimiento
  condicionPago
  porcentajeSena
  emitir()
  reEmitir()
  calcularPrecioFinal()
}
class ItemCotizacion {
  tipo: TipoItem
  cantidad
  cantidadPorConjunto
  plazoEntrega
  calcularCantidadEfectiva()
  calcularCostoTotal()
}
class TipoItem {
  <<enumeration>>
  PiezaIndividual
  Conjunto
  Reparacion
}
class Pieza {
  numeroPlano
  revision
  variante
  codigoInterno
  nombre
}
class Descuento {
  porcentaje
  motivo
}
class CompraDeMaterial {
  ambito
  densidadUsada
  unidadMedida
  cantidad
  precioUnitario
}
class ProcesoPlanificado {
  <<abstract>>
  orden
  descripcion
  calcularCostoEstimado()
}
class ProcesoPropio {
  horasPorUnidad
  costoHora
}
class Pintado {
  litros
  precioLitro
  horasPintadoPorUnidad
}
class ProcesoTercerizado {
  nombre
  costoTotal
}
class Repuesto {
  descripcion
  cantidadPorUnidad
  precioUnitario
}
class Material {
  nombre
  calidad
  densidad
}
class Presentacion {
  <<abstract>>
  largoTotal
  calcularPeso(densidad)
}
class TipoProceso
class Proveedor
class FabricaCliente
class Documento
class Usuario
Cotizacion "1" *-- "0..*" ItemCotizacion : items
ItemCotizacion "1" *-- "0..*" ItemCotizacion : piezasHijas
ItemCotizacion "1..*" --> "1" Pieza : pieza
Pieza "0..*" --> "1" FabricaCliente : fabrica
ItemCotizacion "0..*" --> "0..*" Documento : documentos
Cotizacion "1" *-- "0..1" Descuento : descuentoGeneral
ItemCotizacion "1" *-- "0..1" Descuento : descuentoItem
ItemCotizacion "1" *-- "0..1" CompraDeMaterial : materialCotizado
CompraDeMaterial "0..*" --> "1" Material : material
CompraDeMaterial "1" *-- "1" Presentacion : presentacion
CompraDeMaterial "0..*" --> "1" Proveedor : proveedor
ItemCotizacion "1" *-- "0..*" ProcesoPlanificado : procesos
ProcesoPlanificado <|-- ProcesoPropio
ProcesoPlanificado <|-- Pintado
ProcesoPlanificado <|-- ProcesoTercerizado
ProcesoPropio "0..*" --> "1" TipoProceso : tipo
Pintado "0..*" --> "1" Proveedor : proveedorPintura
ProcesoTercerizado "0..*" --> "1" Proveedor : proveedor
ItemCotizacion "1" *-- "0..*" Repuesto : repuestos
Repuesto "0..*" --> "1" Proveedor : proveedor
Cotizacion "0..*" --> "1" Usuario : responsable
Cotizacion "0..1" --> "0..1" Cotizacion : antecedente
ItemCotizacion ..> TipoItem
```

**Clases**

Cotizacion es la oferta formal: agrupa los datos generales (moneda única, valor del dólar, plazo de validez, fechas de emisión y vencimiento, condición de pago y seña), calcula el precio final y controla su vigencia (RN25 a RN31). ItemCotizacion es la clase nuclear: la línea que se presupuesta y que, si se adjudica, se fabrica; calcula su cantidad efectiva y su costo total separando costos de lote y por unidad (RN23, RN24, RN46). Pieza es la identidad de lo que se fabrica para una fábrica (plano, revisión, variante o código interno, RN06, RN07). CompraDeMaterial representa una compra de material: en este diagrama, la estimada al cotizar (ámbito cotizado); en la funcionalidad 3, la real. ProcesoPlanificado y sus subclases capturan las tres formas de costear un proceso.

**Relaciones**

- Cotizacion 1 ◆ 0..* ItemCotizacion (items). Un ítem no existe fuera de su cotización (RN09). Cambio: en la versión 1.3 figuraba como agregación con 1..*; se corrige a composición, que es lo que la propia argumentación describía, y el mínimo pasa a 0 porque un borrador puede quedar momentáneamente sin ítems (CU-14, A6). Emitir con al menos un ítem lo controla la emisión (CU-14, A13).
- ItemCotizacion 1 ◆ 0..* ItemCotizacion (piezasHijas). Composición reflexiva que resuelve conjuntos y reparaciones de cualquier profundidad (RN11, RN24); se desarrolla más abajo. Sin cambios.
- ItemCotizacion 1..* → 1 Pieza. Cada ítem cotiza una única pieza, y una pieza existe mientras al menos un ítem la use: se registra al confirmar el primero y se elimina con el último (RN47). Esta relación es la que hace posible la consulta de antecedentes por número de plano (CU-16). Cambio: la argumentación de la versión 1.3 decía 0..*; se unifica en 1..*, como indicaba su historial de cambios y RN47.
- Pieza 0..* → 1 FabricaCliente. La identidad de la pieza es única dentro de su fábrica (RN06), y el código interno se forma con el código de la fábrica. Sin cambios.
- ItemCotizacion 0..* → 0..* Documento. Cada ítem indica qué archivos de su solicitud se usaron para cotizarlo, sin un archivo principal, y los componentes pueden compartir los del conjunto (RN47). Sin cambios.
- Cotizacion 1 ◆ 0..1 Descuento (general) e ItemCotizacion 1 ◆ 0..1 Descuento (por ítem). Ambos son opcionales, porcentuales y acumulables: primero el general y luego el del ítem (RN26). Sólo los ítems de primer nivel tienen descuento. Cambio: pasan de asociación a composición, porque un descuento no existe sin aquello sobre lo que se aplica.
- ItemCotizacion 1 ◆ 0..1 CompraDeMaterial (materialCotizado). A lo sumo una estimación de material por ítem: obligatoria en piezas individuales y opcional en conjuntos y reparaciones (RN12); la presentación se elige de una lista cerrada (ver `Presentacion`) y la unidad de medida la elige el encargado de cotización (RN13, RN14). Cambio: se unifica la multiplicidad, que la versión 1.3 daba como 0..1 en un párrafo y como 1 en otro.
- CompraDeMaterial 0..* → 1 Material y → 1 Proveedor. El catálogo de materiales aporta la identidad (nombre y calidad) y la densidad; presentación, cantidad, precio y proveedor viven en cada compra, junto con la densidad utilizada en el cálculo, que es lo que permite comparar la cotizada con la real (RN15). Cambio: se agrega la densidad.
- CompraDeMaterial 1 ◆ 1 Presentacion. Cambio: relación nueva. Cada material cotizado o comprado registra su presentación con sus medidas y su largo total. Presentacion es abstracta y tiene una subclase por formato (BarraRedonda, Placa, TuboRedondo, BarraHexagonal, BarraCuadrada, CanoCuadrado, PerfilL y HierroT), con su imagen, sus medidas y su propio calcularSeccion(); calcularPeso(densidad) es común a todas (RN50). Es el mismo recurso que ya usa ProcesoPlanificado: agregar un formato exige una subclase nueva, y por eso la lista es cerrada y no se administra desde el sistema. La densidad utilizada se copia en la compra, de modo que un cambio posterior del catálogo no la altera. En la versión 1.4 la presentación era un texto.
- ItemCotizacion 1 ◆ 0..* ProcesoPlanificado y la generalización en ProcesoPropio, Pintado y ProcesoTercerizado. Tres formas reales de costear: horas por unidad según un tipo de proceso, insumo más mano de obra, o un servicio externo por su costo total (RN16, RN19, RN20); calcularCostoEstimado() es polimórfica. Sin cambios.
- ProcesoPropio 0..* → 1 TipoProceso. Sólo el trabajo propio se valoriza con el catálogo (RN17). El costo hora usado queda copiado en el proceso, de modo que un cambio posterior del catálogo no altera las cotizaciones existentes. Sin cambios.
- Pintado, ProcesoTercerizado y Repuesto 0..* → 1 Proveedor; ItemCotizacion 1 ◆ 0..* Repuesto. Cada componente externo tiene su proveedor preseleccionado (RN15), y los repuestos se cotizan por unidad del ítem (RN22). Sin cambios.
- Cotizacion 0..* → 1 Usuario (responsable). Quien crea la cotización, que puede no ser el encargado asignado a la solicitud (RN48). Sin cambios.
- Cotizacion 0..1 → 0..1 Cotizacion (antecedente). Cambio: relación nueva. Vincula una recotización con la cotización vencida que reemplaza (CU-64), de modo que puede seguirse la negociación de una misma demanda a través de sucesivas ofertas.
- TipoItem. Enumeración con los tres tipos reales de trabajo (pieza individual, conjunto, reparación); «ser hija» es una posición en la jerarquía, no un tipo. Sin cambios.

### Presentaciones de material

```mermaid
classDiagram
direction LR
class CompraDeMaterial {
  cantidad
  unidadMedida
  densidadUsada
}
class Material {
  nombre
  calidad
  densidad
}
class Presentacion {
  <<abstract>>
  imagen
  largoTotal
  calcularSeccion()
  calcularPeso(densidad)
}
class BarraRedonda {
  diametro
  calcularSeccion()
}
class BarraCuadrada {
  lado
  calcularSeccion()
}
class BarraHexagonal {
  distanciaEntreCaras
  calcularSeccion()
}
class Placa {
  ancho
  espesor
  calcularSeccion()
}
class TuboRedondo {
  diametroExterior
  espesor
  calcularSeccion()
}
class CanoCuadrado {
  lado
  espesor
  calcularSeccion()
}
class PerfilL {
  ladoA
  ladoB
  espesor
  calcularSeccion()
}
class HierroT {
  ala
  alto
  espesor
  calcularSeccion()
}
CompraDeMaterial "0..*" --> "1" Material : material
CompraDeMaterial "1" *-- "1" Presentacion : presentacion
Presentacion <|-- BarraRedonda
Presentacion <|-- BarraCuadrada
Presentacion <|-- BarraHexagonal
Presentacion <|-- Placa
Presentacion <|-- TuboRedondo
Presentacion <|-- CanoCuadrado
Presentacion <|-- PerfilL
Presentacion <|-- HierroT
```

Cada subclase define sus medidas y su fórmula de sección; las fórmulas, las validaciones y un ejemplo de prueba por presentación están en [RN50](02-reglas-de-negocio.md#rn50--cálculo-de-la-cantidad-de-material).

### Autorrelación de ItemCotizacion (Composite)

ItemCotizacion —◆ 0..* piezasHijas es una composición reflexiva, y es la pieza más interesante del modelo porque resuelve, con un solo mecanismo, la estructura jerárquica que la ERS describe para conjuntos y reparaciones. En la realidad, un conjunto o ensamblaje es "un grupo de piezas individuales más procesos del conjunto", y una reparación es "un conjunto de piezas individuales más procesos de reparación (armado, desarmado)". Es decir: un ítem puede estar compuesto por otros ítems.

Esto es el patrón Composite. Un ItemCotizacion que es pieza individual es una hoja: no tiene hijas (0 en piezasHijas) y su costo sale de su propio material y procesos. Un ItemCotizacion que es conjunto es un compuesto: contiene varias piezas hijas —cada una un ItemCotizacion completo, con su propia pieza, su propia compra de material y sus propios procesos— y además puede tener procesos propios del conjunto (ensamblaje, pintura del conjunto, tratamiento final). La potencia del patrón está en que el cálculo del costo se vuelve recursivo y uniforme: el costo total de cualquier ítem es su costo de lote más su costo por unidad multiplicado por su cantidad efectiva, más el costo total de sus hijas (RN24), y calcularCostoTotal() funciona igual sobre una hoja o sobre un compuesto sin código especial para cada caso. La cantidad de cada hija se expresa por conjunto y su cantidad efectiva se obtiene multiplicándola por la del padre, de modo que un cambio en la cantidad de conjuntos se propaga sola a toda la estructura. Lo mismo vale para la hoja de ruta y los desvíos, que se agregan naturalmente hacia arriba.

La multiplicidad 0..* es correcta porque cubre los dos casos con la misma asociación: cero hijas para la pieza individual, una o más para el conjunto o la reparación. Y es composición (rombo lleno), no agregación, porque una pieza hija no tiene sentido ni vida fuera del conjunto en el contexto de esa cotización: si se elimina el conjunto, sus hijas se eliminan con él.

Un beneficio lateral de esta autorrelación es que vuelve innecesario el valor "PiezaHija" que aparecía en TipoItem: la condición de "ser hija" no es un tipo del ítem sino su posición en la jerarquía, que la propia relación ya expresa. TipoItem queda entonces limpio, con los tres tipos reales de trabajo (pieza individual, conjunto, reparación), y la recursión se encarga de la composición. Así, el modelo representa piezas simples y ensamblajes de complejidad arbitraria con una sola clase y una sola relación, que es exactamente la flexibilidad que el taller necesita para cotizar desde un buje suelto hasta una máquina completa.

---

## 3. Adjudicación y producción

```mermaid
classDiagram
direction LR
class Cotizacion {
  adjudicar()
}
class OrdenDeCompra {
  tipo
  numero
  fecha
  documento
  observaciones
}
class ItemCotizacion {
  estaAdjudicado
  precioPactado
}
class OrdenDeTrabajo {
  numero
  fechaEntregaPactada
  estaDemorado
  fechaMarcaDemora
  motivoCancelacion
  fechaRecepcionMaterial
  observacionInicial
  cantidadRealizada
  huboRetrabajos
  motivoRetraso
  registrarCompra()
  iniciarConstruccion()
  finalizar()
  cancelar(motivo)
  marcarDemorada()
  calcularDesvio()
}
class ProcesoHojaRuta {
  orden
  descripcion
  horasPlanificadas
}
class EjecucionProceso {
  fecha
  horaInicio
  horaFin
  horasReales
  precioHoraReferencia
  observaciones
  calcularDesvio()
}
class CompraDeMaterial {
  ambito
  cantidad
  precioTotal
  cantidadUtilizada
  moneda
  valorDolar
  fecha
  fechaRegistro
}
class ContratacionReal {
  costoReal
  cantidadReal
  moneda
  valorDolar
  fecha
  fechaRegistro
}
class ProcesoPlanificado {
  <<abstract>>
}
class ProcesoTercerizado
class Pintado
class Repuesto
class TipoProceso
class Proveedor
class Empleado
class Usuario
Cotizacion "1" *-- "0..1" OrdenDeCompra : ordenCompra
OrdenDeTrabajo "0..1" --> "1" ItemCotizacion : item
OrdenDeTrabajo "1" *-- "0..*" ProcesoHojaRuta : planProduccion
ProcesoHojaRuta "0..*" --> "0..1" ProcesoPlanificado : origen
ProcesoHojaRuta "0..*" --> "0..1" TipoProceso : tipo
ProcesoHojaRuta "1" *-- "0..1" EjecucionProceso : ejecucion
EjecucionProceso "0..*" --> "1" Empleado : responsable
OrdenDeTrabajo "1" *-- "0..*" CompraDeMaterial : materialComprado
CompraDeMaterial "0..*" --> "0..1" CompraDeMaterial : cotizada
CompraDeMaterial "0..*" --> "1" Proveedor : proveedor
OrdenDeTrabajo "1" *-- "0..*" ContratacionReal : contrataciones
ContratacionReal "0..*" --> "1" Proveedor : proveedor
ContratacionReal "0..*" --> "0..1" ProcesoTercerizado : tercerizadoCotizado
ContratacionReal "0..*" --> "0..1" Pintado : pinturaCotizada
ContratacionReal "0..*" --> "0..1" Repuesto : repuestoCotizado
CompraDeMaterial "0..*" --> "1" Usuario : registradaPor
ContratacionReal "0..*" --> "1" Usuario : registradaPor
note for ContratacionReal "Se vincula con un solo componente cotizado {xor},<br>o con ninguno si es una contratación no cotizada"
```

**Clases**

OrdenDeCompra registra la aprobación del cliente. OrdenDeTrabajo es el trabajo adjudicado en curso: sigue su ciclo de estados, registra lo real que difiere de lo planificado, calcula los desvíos y se marca demorada o se cancela (RN36 a RN40). Conserva además la fecha en que se recibió el material, la observación inicial de la hoja de ruta y su cierre: cantidad realizada, si hubo retrabajos y motivo del retraso (RN39). ProcesoHojaRuta es cada proceso del plan de producción de la orden, que se imprime como hoja de ruta, y EjecucionProceso lo que efectivamente ocurrió con él. CompraDeMaterial (ámbito real) y ContratacionReal registran los costos externos reales.

**Relaciones**

- Cotizacion 1 ◆ 0..1 OrdenDeCompra. Cambio: clase nueva. En la versión 1.3 la orden de compra eran atributos de Cotizacion (nroOrdenCompra, fechaOrdenCompra, ordenCompraPdf, observacionesOC). Se extrae porque es un concepto del negocio con datos propios (tipo formal o informal, número o referencia interna, documento y observaciones que justifican los ajustes de precio), existe a lo sumo una por cotización y no existe hasta la adjudicación (RN33).
- OrdenDeTrabajo 0..1 → 1 ItemCotizacion. Es la bisagra de la adjudicación parcial: cada ítem adjudicado de primer nivel origina exactamente una orden (RN33), y por eso órdenes de una misma cotización avanzan por estados distintos. Un ítem no adjudicado o una pieza hija no tienen orden. El ítem conserva el precio pactado congelado (RN34), que la orden nunca modifica. Sin cambios.
- OrdenDeTrabajo 1 ◆ 0..* ProcesoHojaRuta (planProduccion). Cambio: clase nueva. Al iniciar la construcción (CU-27) se copia cada proceso cotizado del ítem y de sus componentes; el jefe de taller modifica esa copia (CU-28) y la cotización, que ya está en un estado final, no se toca (RN35). Reemplaza la relación OrdenDeTrabajo → 0..* ProcesoPlanificado (procAgregados) de la versión 1.3, que mezclaba lo cotizado con lo agregado sobre la misma clase.
- ProcesoHojaRuta 0..* → 0..1 ProcesoPlanificado (origen) y → 0..1 TipoProceso. Cada proceso del plan conoce el proceso cotizado del que proviene, contra el que se mide el desvío; uno agregado después de adjudicar no tiene origen y se compara contra cero horas cotizadas (RN40). El desvío económico usa el costo hora del proceso cotizado de origen (en el pintado, su precio hora de pintado); si el proceso no estaba cotizado, su tipo permite tomar el precio hora vigente al finalizar. El pintado no tiene tipo.
- ProcesoHojaRuta 1 ◆ 0..1 EjecucionProceso → 1 Empleado (responsable). Lo que efectivamente ocurrió con cada proceso del plan (fecha, horas de inicio y de final —opcionales—, horas reales, observaciones y quién lo hizo, y el precio hora de referencia sólo si el proceso no estaba cotizado), registrado con la hoja de ruta completada (CU-30); un proceso no realizado no tiene ejecución. Cambio: en la versión 1.3 la ejecución apuntaba al proceso cotizado y tenía tres subclases; ahora apunta al plan de producción y registra sólo la mano de obra del taller, porque los costos externos se registran como compras y contrataciones.
- OrdenDeTrabajo 1 ◆ 0..* CompraDeMaterial (materialComprado) y CompraDeMaterial 0..* → 0..1 CompraDeMaterial (cotizada). Cada compra real se vincula con el material cotizado que satisface, del ítem o de cualquiera de sus componentes; una compra adicional no cotizada no tiene vínculo (CU-25). La compra real registra además la cantidad utilizada, que alimenta el desvío técnico, y su moneda y valor del dólar si se pagó en otra moneda (RN28, RN40). Cambio: en la versión 1.3 la orden tenía exactamente una compra, lo que no permitía registrar las compras de un conjunto con varios materiales. Pendiente de relevamiento: compras de material en conjuntos.
- OrdenDeTrabajo 1 ◆ 0..* ContratacionReal → 1 Proveedor. Cambio: clase nueva. Registra el costo real de cada servicio tercerizado, insumo de pintura y repuesto (CU-63) y su proveedor real, que puede diferir del cotizado (RN15, RN35). Se vincula con a lo sumo uno de los componentes cotizados —ProcesoTercerizado, Pintado o Repuesto, restricción {xor}— o con ninguno si no estaba cotizado. Reemplaza a EjecucionTercerizado, al insumo de EjecucionPintado y a la instancia real de Repuesto de la versión 1.3, de modo que todo costo externo real se registra de una única forma.
- CompraDeMaterial y ContratacionReal 0..* → 1 Usuario (registradaPor). Cambio: relación nueva. Quién registró cada compra o contratación y cuándo (fechaRegistro), igual que en Entrega y Factura (RNF10). Con sus correcciones, que quedan en RegistroModificacion, son los movimientos que muestra el detalle de la orden de trabajo (CU-19).

---

## 4. Entrega y facturación

```mermaid
classDiagram
direction LR
class OrdenDeTrabajo {
  cantidad
  calcularCantidadEntregada()
  calcularCantidadFacturada()
}
class Entrega {
  numeroRemito
  fecha
}
class ItemEntregado {
  cantidad
}
class Factura {
  numeroFactura
  fecha
  importeNeto
  moneda
  valorDolar
}
class ItemFacturado {
  cantidad
}
class Usuario
Entrega "1" *-- "1..*" ItemEntregado : items
ItemEntregado "0..*" --> "1" OrdenDeTrabajo : ordenTrabajo
Factura "1" *-- "1..*" ItemFacturado : items
ItemFacturado "0..*" --> "1" OrdenDeTrabajo : ordenTrabajo
Entrega "0..*" --> "1" Usuario : registradaPor
Factura "0..*" --> "1" Usuario : registradaPor
note for Entrega "Todas sus OT son de la misma fábrica"
note for ItemFacturado "Σ facturado ≤ Σ entregado ≤ cantidad de la OT"
```

**Clases**

Entrega y Factura representan el remito y la factura que emite la empresa fuera del sistema (RN41). ItemEntregado e ItemFacturado registran qué cantidad de cada Orden de Trabajo comprende cada documento.

**Relaciones**

- Entrega 1 ◆ 1..* ItemEntregado → 1 OrdenDeTrabajo. Un remito puede comprender varias órdenes de la misma fábrica, y una orden puede entregarse en varias entregas parciales por cantidad (RN41); ItemEntregado registra cuánto de cada orden entregó cada remito. La orden pasa a Entregado cuando la suma de lo entregado alcanza su cantidad. Cambio: en la versión 1.3 Remito se relacionaba 1 a 1 con la orden y no admitía entregas parciales de una misma orden ni remitos de varias órdenes.
- Factura 1 ◆ 1..* ItemFacturado → 1 OrdenDeTrabajo. La misma estructura para la facturación. La factura registra el importe neto (a validar: neto sin IVA), su moneda y el valor del dólar, con los que los reportes convierten a la moneda que elige el usuario (CU-49, CU-50). Cambio: en la versión 1.3 Factura se relacionaba con una sola orden y su monto no tenía moneda.
- Entrega y Factura 0..* → 1 Usuario (registradaPor). Atribución de la operación a quien la registró (RNF10). Cambio: relación nueva.
- Restricciones. La cantidad facturada de una orden no puede superar la entregada, ni ésta la cantidad de la orden; todas las órdenes de un remito o una factura son de la misma fábrica. OrdenDeTrabajo calcula sus cantidades entregada y facturada para decidir sus transiciones.

---

## 5. Trazabilidad e historial

```mermaid
classDiagram
direction LR
class SolicitudCotizacion
class Cotizacion
class OrdenDeTrabajo
class TipoProceso {
  nombre
  conocerPrecioVigente(fecha)
}
class Estado {
  ambito
  nombre
  esFinal()
}
class CambioEstado {
  fechaHoraInicio
  fechaHoraFin
  motivo
  esActual()
  calcularDuracion()
}
class RegistroModificacion {
  fechaHora
  motivo
  origen
  reemision
}
class DetalleModificacion {
  elemento
  atributo
  tipoCambio
  valorAnterior
  valorNuevo
}
class PrecioTipoProceso {
  fechaDesde
  fechaHasta
  precioHoraPesos
  valorDolar
}
class Envio {
  fechaHora
  canal
  destinatario
  resultado
  detalleError
}
class Usuario
SolicitudCotizacion "1" *-- "1..*" CambioEstado : historialEstados
Cotizacion "1" *-- "1..*" CambioEstado : historialEstados
OrdenDeTrabajo "1" *-- "1..*" CambioEstado : historialEstados
CambioEstado "0..*" --> "1" Estado : estado
CambioEstado "0..*" --> "0..1" Usuario : usuario
SolicitudCotizacion "1" *-- "0..*" RegistroModificacion : historialCambios
Cotizacion "1" *-- "0..*" RegistroModificacion : historialCambios
OrdenDeTrabajo "1" *-- "0..*" RegistroModificacion : historialCambios
RegistroModificacion "1" *-- "1..*" DetalleModificacion : detalles
RegistroModificacion "0..*" --> "1" Usuario : usuario
TipoProceso "1" *-- "1..*" PrecioTipoProceso : historialPrecios
PrecioTipoProceso "0..*" --> "1" Usuario : usuario
Cotizacion "1" *-- "0..*" Envio : envios
Envio "0..*" --> "1" Usuario : usuario
```

**Clases**

Estas clases sostienen los requisitos de trazabilidad y no repudio (RNF10, RNF21): el historial de estados, el historial de modificaciones, el historial de precios del catálogo y el registro de envíos. Ninguna tiene responsabilidades de modificación ni de eliminación; sólo se eliminan junto con un borrador de cotización, que todavía no constituye una oferta.

**Relaciones**

- SolicitudCotizacion, Cotizacion y OrdenDeTrabajo 1 ◆ 1..* CambioEstado → 1 Estado. Cada transición cierra el cambio de estado vigente y abre uno nuevo; el vigente es el estado actual (RN49). Además de auditar, permite medir cuánto tiempo pasa cada entidad en cada estado, por ejemplo cuánto tarda el material en llegar. Cambio: reemplaza los atributos de estado y las clases EstadoSolicitud, EstadoCotizacion y EstadoOT de la versión 1.3 por una única clase Estado con su ámbito; la desestimación y la cancelación guardan su motivo en el cambio de estado.
- CambioEstado 0..* → 0..1 Usuario. Quien produjo la transición; queda vacío cuando la produce el temporizador (CU-22, CU-29).
- SolicitudCotizacion, Cotizacion y OrdenDeTrabajo 1 ◆ 0..* RegistroModificacion 1 ◆ 1..* DetalleModificacion. Cada confirmación de cambios (CU-18, 25, 28, 63 y 68) genera un registro con usuario, fecha y hora, motivo y origen, y un detalle por dato modificado con su valor anterior y nuevo (RN32, RN35). Los valores se guardan como texto, de modo que el registro sigue siendo legible aunque el elemento se elimine. Cambio: reemplaza a HistorialCambio de la versión 1.3, que no registraba el usuario y sólo se asociaba al ítem y a la orden, por lo que quedaban sin historial los datos generales y las condiciones comerciales de la cotización y los cambios de la solicitud.
- RegistroModificacion 0..* → 1 Usuario. El responsable de los cambios, que no puede desconocerlos (RNF10).
- TipoProceso 1 ◆ 1..* PrecioTipoProceso. Cambio: clase nueva. Historial de precios con vigencia, precio en pesos y valor del dólar utilizado (RN18); conocerPrecioVigente(fecha) resuelve el precio hora vigente a la fecha de finalización que pide el desvío de los procesos no cotizados (RN40).
- Cotizacion 1 ◆ 0..* Envio → 1 Usuario. Cambio: clase nueva. Registra cada envío del informe con su canal, destinatario, resultado y error, consultable desde la cotización (RNF21).

---

## 6. Seguridad, personal y parámetros

```mermaid
classDiagram
direction LR
class Empleado {
  nombre
  apellido
  activo
  darDeBaja()
}
class Usuario {
  nombre
  activo
  bloqueado
  intentosFallidos
  validarContrasena()
}
class Rol {
  <<enumeration>>
  EncargadoRecepcion
  EncargadoCotizacion
  AdministrativoTecnico
  JefeTaller
  EncargadoReportes
  AdministradorSistema
}
class Sesion {
  fechaHoraInicio
  fechaHoraFin
  estaActiva()
}
class Parametro {
  nombre
  valor
  fechaDesde
  fechaHasta
}
class Proveedor {
  razonSocial
  cuit
}
class TipoProveedor {
  <<enumeration>>
  Material
  ServicioTercerizado
  Pintura
  Repuesto
}
Usuario "0..1" --> "1" Empleado : empleado
Usuario "0..*" --> "1..*" Rol : roles
Sesion "0..*" --> "1" Usuario : usuario
Parametro "0..*" --> "1" Usuario : modificadoPor
Proveedor "0..*" --> "1..*" TipoProveedor : tipos
```

**Clases**

Empleado representa al personal, que puede o no usar el sistema. Usuario y Sesion sostienen la autenticación y el control de acceso por rol, base de la separación entre la información del cliente, la de producción y la comercial reservada (RN42). Parametro guarda los parámetros del negocio administrables (RNF15). Proveedor se muestra aquí por su clasificación.

**Relaciones**

- Usuario 0..1 → 1 Empleado. Cada usuario pertenece a un empleado; un empleado puede no tener usuario (CU-45), y su baja desactiva el usuario (RN44). Sin cambios.
- Usuario 0..* → 1..* Rol. El rol es un permiso del usuario y no un atributo del empleado (RN44); los roles son un catálogo cerrado que se corresponde con los actores, por lo que se modelan como enumeración. Cambio: en la versión 1.3 Rol era una clase administrable y la argumentación lo asociaba al empleado. Usuario incorpora además bloqueado e intentosFallidos (RNF08).
- Sesion 0..* → 1 Usuario. Cada sesión pertenece a un usuario y vence por inactividad (RNF08). Sin cambios.
- Parametro 0..* → 1 Usuario (modificadoPor). Cambio: clase nueva. Plazo de validez por defecto, días de aviso de solicitudes vencidas y tipo de dólar de referencia (CU-66); cada cambio cierra el valor vigente y crea uno nuevo, de modo que queda su historial.
- Proveedor 0..* → 1..* TipoProveedor. Lista cerrada (material, servicio tercerizado, pintura, repuesto); un proveedor puede tener varios tipos, y el tipo filtra los proveedores que se ofrecen al cotizar cada componente. Cambio: en la versión 1.3 TipoProveedor era una clase administrable y cada proveedor tenía uno solo.

---

## 7. Valores de dominio (catálogos cerrados)

| Clase / atributo | Valores |
|---|---|
| `Estado` (solicitud) | `Pendiente`, `EnCotizacion`, `Concretada`, `Desestimada` |
| `Estado` (cotización) | `Borrador`, `Cotizado`, `Vencido`, `Adjudicado`, `AdjudicadoParcial` |
| `Estado` (OT) | `PteCompraMaterial`, `MaterialPedido`, `PteConstruccion`, `EnConstruccion`, `Finalizado`, `Entregado`, `Facturado`, `Cancelado` |
| `TipoItem.nombre` | `PiezaIndividual`, `Conjunto`, `Reparacion` |
| `Documento.tipoDocumento` | PDF de la solicitud, plano (PDF o AutoCAD), fotografía de pieza patrón, diseño 3D |
| `TipoProveedor` | Lista cerrada: material, servicio tercerizado, pintura, repuesto; un proveedor puede tener varios (V1.4) |
| `CompraDeMaterial.ambito` / `Repuesto.ambito` | `Cotizado`, `Real` (en `CompraDeMaterial`: `MaterialCotizado`, `MaterialComprado`) |
| `CompraDeMaterial.unidadMedida` | `kg`, `metro` (metro solo para tubo redondo y caño cuadrado, RN14) |
| `Presentacion` (subclases) | Lista cerrada: `BarraRedonda`, `Placa`, `TuboRedondo`, `BarraHexagonal`, `BarraCuadrada`, `CanoCuadrado`, `PerfilL`, `HierroT` (RN13, RN50) |
| `Rol` | Enumeración: `JT`, `ERP`, `ER`, `EC`, `AT`, `AS` (RN44); un usuario tiene `1..*` roles |
| `SolicitudCotizacion.nroSolicitud` | Correlativo, p. ej. `COT-123` (RN03) |
| `Cotizacion.nroCotizacion` | Número de la solicitud + número de orden, p. ej. `COT-123-1` (RN04) |
| `Pieza.codigoInterno` | Solo sin número de plano: `<código fábrica>-<correlativo de 4 dígitos>` (p. ej. `OXY-0001`, RN06) |

---

## 8. Observaciones para el diseño

- **Registro de envíos (RNF21):** resuelto en V1.4 con la clase `Envio` (canal, destinatario, resultado y error; `Cotizacion 1 ◆ 0..* Envio → 1 Usuario`), diagrama 5.
- **Contadores correlativos:** `SolicitudCotizacion.nroSolicitud` (RN03), el número de orden de `Cotizacion.nroCotizacion` dentro de su solicitud (RN04) y el código interno de `Pieza` (RN06) necesitan una generación atómica bajo concurrencia.
- **Días hábiles:** `OrdenDeTrabajo.calcularFechaEntregaPactada()` suma días hábiles a la fecha de la OC (RN38). `⚠️ SUPUESTO` Falta definir si los días hábiles excluyen feriados y, en ese caso, cómo se administra el calendario. Para la validez de la oferta (RN29) se decidió no considerar feriados.
- **Contratación real de repuestos, tercerizados y pintura:** en V1.4 se registran con la clase `ContratacionReal` (CU-63), vinculada a lo sumo a uno de los componentes cotizados ({xor}); reemplaza la instancia real de `Repuesto` supuesta en V1.3 (diagrama 3).
- **Historial de estados:** `CambioEstado`/`Estado` reemplazan a los atributos de estado y a `EstadoSolicitud`/`EstadoCotizacion`/`EstadoOT` (RN49); el estado actual es el cambio vigente.
