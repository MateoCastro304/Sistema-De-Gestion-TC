# 06 · Máquinas de estado

> Fuente: Modelo de Dominio V1.5 §2 (diagramas Mermaid de `Workspace/Diagramas/me1..me3`; `me2`, en `Workspace/Diagramas V1.5`).
> **Historial de estados (RN49):** en el modelo V1.5 el estado de cada entidad no es un atributo sino el `CambioEstado` vigente (`CambioEstado → Estado`); cada transición cierra el cambio vigente y abre uno nuevo, con fecha y hora y usuario (vacío si lo produjo el temporizador).
> **Regla de implementación:** toda transición que **no** figure en estas tablas debe **rechazarse** (p. ej. HTTP 409). Cada evento es un método explícito de la clase.
> Notación de transición: `evento() [guarda] / acción`.

---

## 1. Cotización (estado = `CambioEstado` vigente de la cotización)

```mermaid
stateDiagram-v2
direction LR
[*] --> Borrador : CU 14 · new()<br/>[datos generales confirmados]
Borrador --> Borrador : CU 14 · guardar()
Borrador --> [*] : CU 14 · eliminar()
Borrador --> Cotizado : CU 14 · emitir()<br/>[tiene ítems y condición de pago]<br/>/ calcularFechaVencimiento()
Cotizado --> Cotizado : CU 22 · controlarVigencia() [fechaActual ≤ fechaVencimiento]<br/>CU 18 · reEmitir() / recalcular vencimiento
Cotizado --> Vencido : CU 22 · marcarVencida()<br/>[fechaActual > fechaVencimiento]
Cotizado --> Adjudicado : CU 23 · adjudicar()<br/>[se adjudican todos los ítems]
Cotizado --> AdjudicadoParcial : CU 23 · adjudicar()<br/>[se adjudican algunos ítems]
Vencido --> [*]
Adjudicado --> [*]
AdjudicadoParcial --> [*]
note right of Vencido : CU 64 · recotizar() crea una nueva cotización<br/>de la misma solicitud, y la vencida no cambia
```

### 1.1 Estados

| Estado | Significado | Operaciones admitidas |
|---|---|---|
| `Borrador` | La cotización nace aquí al confirmarse sus datos generales (CU-14). Se cargan ítems y condiciones; todo queda guardado y admite guardados sucesivos. **No corre el plazo de validez** (la fecha de vencimiento se calcula al emitir). Los cambios no van al historial. | Cargar, modificar, guardar, **eliminar**, emitir |
| `Cotizado` | Oferta emitida y vigente: el único estado en que se presenta al cliente. Si se modifica (CU-18), **sigue en `Cotizado`**: el cambio va al historial y, si el EC decide **re-emitirla** (`reEmitir()`), se registra la fecha de emisión actual y se recalcula el vencimiento. | Modificar o re-emitir (CU-18), generar o enviar informe, adjudicar |
| `Vencido` | Venció el plazo sin adjudicación. Final. No se modifica: desde su detalle se **recotiza** (CU-64), que crea una nueva cotización de la misma solicitud vinculada a la vencida como antecedente; la vencida **no cambia de estado** (RN31). | Solo consulta; recotizar (CU-64) |
| `Adjudicado` | El cliente aprobó **todos** los ítems. Final. | Solo consulta |
| `AdjudicadoParcial` | El cliente aprobó **algunos** ítems (`ItemCotizacion.estaAdjudicado`). Final: la OC es única y los ítems no adjudicados quedan sin adjudicar en forma definitiva (RN33). | Solo consulta |

### 1.2 Transiciones

| # | Origen | Evento (método) | Guarda | Destino | Efectos | CU | RN |
|---|---|---|---|---|---|---|---|
| C1 | — | `new()` | Solicitud en `Pendiente` o `EnCotizacion`; datos generales completos y válidos | `Borrador` | Asigna `nroCotizacion` (`COT-123-n`) y `responsable`; la solicitud ejecuta `agregarCotizacion()` (T2 o T3) | CU-14 (paso 6), CU-64 (recotización) | RN04, RN05, RN45, RN48 |
| C2 | `Borrador` | `guardarBorrador()` | — | `Borrador` | Autotransición: persiste lo cargado | CU-14 (A9) | RN31 |
| C3 | `Borrador` | `eliminarBorrador()` | Confirmación del EC | — (deja de existir) | Elimina sus ítems; el número no se reutiliza; la solicitud ejecuta `quitarCotizacion()` (T4) y `evaluarCierre()` (T5) | CU-14 (A10), CU-62 | RN04, RN31, RN45 |
| C4 | `Borrador` | `emitir()` | ≥ 1 ítem y condición de pago registrada | `Cotizado` | Registra `fechaEmision`, conserva el valor del dólar, calcula `precioFinal` y `fechaVencimiento` (en días hábiles) | CU-14 (paso 15) | RN25, RN29 |
| C5 | `Cotizado` | modificación / `reEmitir()` | — | `Cotizado` | Registra `RegistroModificacion` (RN32) y recalcula precios; si el EC decide re-emitirla, registra la fecha de emisión actual y recalcula `fechaVencimiento` (autotransición) | CU-18 | RN29, RN31, RN32 |
| C6 | `Cotizado` | `controlarVigencia()` | `hoy <= fechaVencimiento` | `Cotizado` | Ninguno | CU-22 | RN29 |
| C7 | `Cotizado` | `marcarVencida()` | `hoy > fechaVencimiento` | `Vencido` | La solicitud ejecuta `evaluarCierre()` | CU-22 | RN29, RN45 |
| C8 | `Cotizado` | `adjudicar()` | Todos los ítems adjudicados | `Adjudicado` | Registra los datos de la OC; por ítem: `marcarAdjudicado()`, `precioPactado` (ajustable) y `crearOrdenDeTrabajo()`; la solicitud ejecuta `evaluarCierre()`. **Atómico** (RNF11) | CU-23 | RN33, RN34, RN45 |
| C9 | `Cotizado` | `adjudicar()` | Al menos un ítem adjudicado **y** al menos uno no | `AdjudicadoParcial` | Igual que C8, solo para los ítems adjudicados | CU-23 | RN33, RN34, RN45 |

**Recotizar (no es una transición de la cotización vencida):** CU-64 crea una nueva cotización en `Borrador` de la misma solicitud (C1 y T3), vinculada a la vencida mediante `antecedente`; la vencida permanece en `Vencido`.

### 1.3 Transiciones ilegales (deben rechazarse)

| Intento | Motivo |
|---|---|
| Adjudicar desde `Borrador` o `Vencido` | Solo se adjudica una oferta emitida y vigente (RN31) |
| Modificar en `Adjudicado` o `AdjudicadoParcial` | Estados finales; precio congelado (RN31, RN34) |
| Modificar en `Vencido` | No se modifica: se genera una nueva cotización de la misma solicitud (RN31) |
| Eliminar en `Cotizado` o en un estado final | Solo se elimina un borrador (RN31) |
| Adjudicar con cero ítems aprobados | No es adjudicación |
| Una segunda OC sobre una cotización adjudicada | La OC es única (RN33) |
| Volver de `Cotizado` a `Borrador` | No hay transición; los cambios se hacen en `Cotizado` |
| Crear una cotización sobre una solicitud `Concretada` o `Desestimada` | Estados finales de la solicitud (RN05, RN45) |

---

## 2. Solicitud de cotización (estado = `CambioEstado` vigente de la solicitud)

> El estado responde a una sola pregunta: ¿queda trabajo comercial pendiente sobre esa demanda?

```mermaid
stateDiagram-v2
direction LR
[*] --> Pendiente : T1 · CU 13 · new()
Pendiente --> EnCotizacion : T2 · CU 14 · agregarCotizacion()
EnCotizacion --> EnCotizacion : T3 · CU 14 / CU 64 · agregarCotizacion()
EnCotizacion --> Pendiente : T4 · CU 14 · quitarCotizacion()<br/>[sin cotizaciones]
EnCotizacion --> Concretada : T5 · CU 14 / CU 22 / CU 23 · evaluarCierre()<br/>[todas en estado final y alguna adjudicada]
Pendiente --> Desestimada : T6 · CU 62 · desestimar(motivo)
EnCotizacion --> Desestimada : T7 · CU 62 · desestimar(motivo)<br/>[ninguna adjudicada ni cotizada vigente]
Concretada --> [*]
Desestimada --> [*]
```

### 2.1 Estados

| Estado | Significado |
|---|---|
| `Pendiente` | Registrada, sin cotizaciones. Está en la cola de trabajo del encargado de cotización asignado. |
| `EnCotizacion` | Tiene al menos una cotización y la demanda sigue abierta. |
| `Concretada` | Todas sus cotizaciones están en estado final (`Adjudicado`, `AdjudicadoParcial` o `Vencido`) y al menos una fue adjudicada. Final: la demanda se convirtió en trabajo y su vida continúa en las OT. |
| `Desestimada` | La demanda terminó sin trabajo; se registran fecha, motivo y responsable. Final. |

### 2.2 Transiciones

| # | Origen | Evento (método) | Guarda | Destino | Efectos | CU | RN |
|---|---|---|---|---|---|---|---|
| T1 | — | `new()` | — | `Pendiente` | Asigna el número correlativo (`COT-123`) y registra fecha, encargado cliente, referencia del cliente, descripción, documentación y encargado de cotización asignado | CU-13 | RN03, RN45, RN48 |
| T2 | `Pendiente` | `agregarCotizacion()` | — | `EnCotizacion` | Se crea `COT-123-1` en `Borrador` | CU-14 | RN45 |
| T3 | `EnCotizacion` | `agregarCotizacion()` | — | `EnCotizacion` | Autotransición: se crea `COT-123-n` en `Borrador` (otra parte elaborada en paralelo o una nueva cotización que reemplaza a una vencida) | CU-14, CU-64 | RN05, RN31 |
| T4 | `EnCotizacion` | `quitarCotizacion()` | La solicitud se quedó sin cotizaciones | `Pendiente` | Vuelve a la cola como si nadie la hubiera tocado | CU-14 (A10) | RN45 |
| T5 | `EnCotizacion` | `evaluarCierre()` | Todas sus cotizaciones en estado final y al menos una adjudicada | `Concretada` | Si la guarda no se cumple, sigue en `EnCotizacion`. Lo invoca la cotización al llegar a un estado final y al eliminarse un borrador | CU-22, CU-23, CU-14 (A10) | RN45 |
| T6 | `Pendiente` | `desestimar(motivo)` | Motivo informado | `Desestimada` | Registra el `CambioEstado` con fecha y hora, motivo y responsable. La demanda terminó sin haberse cotizado | CU-62 | RN45 |
| T7 | `EnCotizacion` | `desestimar(motivo)` | Ninguna cotización adjudicada ∧ ninguna en `Cotizado` vigente | `Desestimada` | Registra el `CambioEstado` con fecha y hora, motivo y responsable y **elimina los borradores**. La demanda se ofertó y se perdió | CU-62 | RN45 |

**Modificaciones (no son transiciones):** mientras está `Pendiente` o `EnCotizacion` la solicitud puede modificarse y reasignarse a otro encargado de cotización (CU-68); los cambios quedan en su historial de modificaciones (`RegistroModificacion`).

**Ejemplo de T5:** si se adjudica `COT-123-1` mientras `COT-123-2` sigue en `Borrador`, la solicitud solo se concreta cuando esta última se adjudica, vence o se elimina.

**Aviso (no es una transición):** el sistema informa las solicitudes en `EnCotizacion` cuyas cotizaciones están todas vencidas desde hace más de una cantidad de días parametrizable (RNF15), para que el encargado de cotización decida crear una nueva cotización (T3) o desestimar (T7).

### 2.3 Transiciones ilegales (deben rechazarse)

| Intento | Motivo |
|---|---|
| Crear cotizaciones sobre `Concretada` o `Desestimada` | Estados finales (RN45) |
| Desestimar con una cotización adjudicada o en `Cotizado` vigente | Guarda de T7 (RN45) |
| Desestimar sin motivo | Guarda de T6 y T7 |
| Cualquier transición desde `Concretada` o `Desestimada` | Estados finales |

---

## 3. Orden de Trabajo (estado = `CambioEstado` vigente de la orden)

```mermaid
stateDiagram-v2
direction TB
[*] --> PteCompraMaterial : CU 23 · new()<br/>[hay material cotizado]
[*] --> PteConstruccion : CU 23 · new()<br/>[no hay material cotizado]
PteCompraMaterial --> PteCompraMaterial : CU 25 · registrarCompra()<br/>[quedan materiales sin comprar]
PteCompraMaterial --> MaterialPedido : CU 25 · registrarCompra()<br/>[todos los materiales comprados]
MaterialPedido --> PteConstruccion : CU 26 · recibirMaterial()
PteConstruccion --> EnConstruccion : CU 27 · iniciarConstruccion()<br/>/ generar plan de producción
EnConstruccion --> EnConstruccion : CU 28 · modificarHojaRuta()
EnConstruccion --> Finalizado : CU 30 · finalizar()<br/>/ calcular desvíos
Finalizado --> Finalizado : CU 31 · registrarEntrega() [entregado < cantidad]<br/>CU 32 · registrarFacturacion() [facturado ≤ entregado]
Finalizado --> Entregado : CU 31 · registrarEntrega()<br/>[entregado = cantidad]
Entregado --> Entregado : CU 32 · registrarFacturacion()<br/>[facturado < cantidad]
Entregado --> Facturado : CU 32 · registrarFacturacion()<br/>[facturado = cantidad]
PteCompraMaterial --> Cancelado : CU 24 · cancelar(motivo)
MaterialPedido --> Cancelado : CU 24 · cancelar(motivo)
PteConstruccion --> Cancelado : CU 24 · cancelar(motivo)
EnConstruccion --> Cancelado : CU 24 · cancelar(motivo)
Cancelado --> [*]
Facturado --> [*]
note right of EnConstruccion : CU 29 · marcarDemorada() [fechaActual > fechaEntregaPactada]<br/>es una marca (estaDemorado), no un estado
```

### 3.1 Estados

| Estado | Significado |
|---|---|
| `PteCompraMaterial` | Inicial si el ítem o alguno de sus componentes tiene material cotizado. Trabajo autorizado; falta comprar el material. Se mantiene mientras queden materiales cotizados sin compra (CU-25). |
| `MaterialPedido` | Todos los materiales cotizados tienen su compra registrada (proveedor, precio y cantidad reales). |
| `PteConstruccion` | Material disponible (o sin material cotizado: estado inicial en ese caso); el trabajo no empezó. |
| `EnConstruccion` | Fabricación o reparación en curso; hoja de ruta generada e imprimible. |
| `Finalizado` | Trabajo terminado; hoja de ruta registrada y desvíos calculados. Ya no se puede cancelar. Admite entregas y facturaciones parciales sin cambiar de estado. |
| `Entregado` | Se entregó **toda** la cantidad de la orden (suma de las entregas parciales, con sus remitos). Admite facturaciones parciales. |
| `Facturado` | Se facturó **toda** la cantidad con sus facturas. **Fin del ciclo operativo.** |
| `Cancelado` | Salida excepcional, con motivo. Final. |

### 3.2 Transiciones

| # | Origen | Evento (método) | Guarda | Destino | Efectos | CU | RN |
|---|---|---|---|---|---|---|---|
| O1 | — | `new()` | Ítem adjudicado; el ítem o algún componente tiene material cotizado | `PteCompraMaterial` | Toma el `precioPactado` del ítem, congelado; calcula `fechaEntregaPactada` = fecha de la OC + plazo de entrega en días hábiles | CU-23 | RN33, RN34, RN37, RN38 |
| O1b | — | `new()` | Ítem adjudicado sin material cotizado en el ítem ni en sus componentes | `PteConstruccion` | Igual que O1 | CU-23 | RN33, RN34, RN37, RN38 |
| O2 | `PteCompraMaterial` | `registrarCompra()` | Proveedor, cantidad y precio informados | `PteCompraMaterial` | Crea una `CompraDeMaterial` real vinculada al material cotizado que satisface (o adicional, sin vínculo); admite varias compras por OT. Autotransición mientras queden materiales cotizados sin comprar | CU-25 | RN15, RN35, RN37 |
| O2b | `PteCompraMaterial` | `registrarCompra()` | Todos los materiales cotizados tienen compra | `MaterialPedido` | Igual que O2; un cambio de proveedor o material queda en el historial de modificaciones | CU-25 | RN15, RN35, RN37 |
| O3 | `MaterialPedido` | `recibirMaterial()` | Fecha de recepción entre la última compra y la fecha actual | `PteConstruccion` | Registra la fecha de recepción | CU-26 | RN37 |
| O4 | `PteConstruccion` | `iniciarConstruccion()` | — | `EnConstruccion` | Genera el plan de producción (`ProcesoHojaRuta`: copia de los procesos cotizados, modificable) y registra la observación inicial, si la hay | CU-27 | RN35, RN37, RN39 |
| O5 | `EnConstruccion` | `modificarHojaRuta()` | — | `EnConstruccion` | Cambia el plan de producción; `RegistroModificacion`; **el precio no cambia** | CU-28 | RN35 |
| O6 | Cualquier estado salvo `Cancelado` | `registrarContratacion()` | Proveedor y costo real informados | (sin cambio) | Crea una `ContratacionReal`; si la OT ya está `Finalizado` o posterior, recalcula su desvío (las facturas de tercerizados suelen llegar después) | CU-63 | RN35, RN40 |
| O7 | `EnConstruccion` | `finalizar()` | Hoja de ruta completa (fecha, responsable y horas reales por proceso; cantidad real de material; cantidad realizada y retrabajos; motivo del retraso si la OT está atrasada) | `Finalizado` | `registrarHojaDeRuta()`: crea las `EjecucionProceso`, toma el precio hora vigente (`PrecioTipoProceso`) a la fecha de finalización solo para los procesos no cotizados, y calcula los desvíos técnico y económico. **Atómico** | CU-30 | RN39, RN40 |
| O8 | `Finalizado` | `registrarEntrega()` | Remito y cantidad informados; entregado < cantidad | `Finalizado` | Crea `Entrega` / `ItemEntregado` (un remito puede abarcar varias OT de la misma fábrica). Autotransición | CU-31 | RN41 |
| O8b | `Finalizado` | `registrarEntrega()` | Entregado = cantidad | `Entregado` | Igual que O8 | CU-31 | RN41 |
| O9 | `Finalizado`, `Entregado` | `registrarFacturacion()` | Factura, importe, moneda y valor del dólar informados; facturado ≤ entregado; facturado < cantidad | (sin cambio) | Crea `Factura` / `ItemFacturado`. Autotransición | CU-32 | RN41 |
| O9b | `Entregado` | `registrarFacturacion()` | Facturado = cantidad | `Facturado` | Igual que O9 | CU-32 | RN41 |
| O10 | `PteCompraMaterial`, `MaterialPedido`, `PteConstruccion`, `EnConstruccion` | `cancelar()` | `motivoCancelacion` informado | `Cancelado` | — | CU-24 | RN36 |

O6: según la descripción V1.5 del CU-63, las contrataciones pueden registrarse en cualquier estado salvo `Cancelado`.

⚠️ Pendiente de relevamiento con el cliente (RN37, RN41): cómo avanza la OT cuando el material cotizado no requiere una compra (stock o provisto por el cliente), y si pueden registrarse entregas antes de `Finalizado`.

### 3.3 Marca ortogonal: demora

| Evento | Condición | Efecto | CU | RN |
|---|---|---|---|---|
| `verificarDemora()` (diario, Temporizador) | `estado ∈ {PteCompraMaterial, MaterialPedido, PteConstruccion, EnConstruccion}` ∧ `hoy > fechaEntregaPactada` | `marcarDemorado()` → `estaDemorado = true`. **No cambia el estado.** | CU-29 | RN38 |

### 3.4 Transiciones ilegales (deben rechazarse)

| Intento | Motivo |
|---|---|
| Saltear estados (p. ej. `PteCompraMaterial` → `Facturado`) | El ciclo es lineal (RN37); la única variante es el inicio en `PteConstruccion` sin material cotizado |
| Cancelar desde `Finalizado`, `Entregado` o `Facturado` | Una pieza construida no se cancela (RN36) |
| Entregar sin remito o sin cantidad / facturar sin factura o sin cantidad | Guardas O8 y O9 |
| Facturar más cantidad que la entregada, o entregar más que la cantidad de la OT | Restricciones de CU-31 y CU-32 (RN41) |
| Finalizar sin hoja de ruta completa | Guarda O7 |
| Cualquier transición desde `Facturado` o `Cancelado` | Estados finales |
| Modificar `precioPactado` en cualquier estado | Invariante RN34 |

---

## 4. Correspondencia evento ↔ caso de uso ↔ paso

| Clase | Evento / método | CU | Paso del CU que produce el cambio |
|---|---|---|---|
| SolicitudCotizacion | `new()` | CU-13 | Paso 17 |
| SolicitudCotizacion | `agregarCotizacion()` | CU-14, CU-64 | Paso 6 (CU-14); paso 6 (CU-64) |
| SolicitudCotizacion | `quitarCotizacion()`, `evaluarCierre()` | CU-14 | A10 |
| SolicitudCotizacion | `evaluarCierre()` | CU-22, CU-23 | (no descripto) |
| SolicitudCotizacion | `desestimar()` | CU-62 | (no descripto) |
| SolicitudCotizacion | modificación / `reasignar()` | CU-68 | (no es transición) |
| Cotizacion | `new()` | CU-14 | Paso 6 |
| Cotizacion | `guardarBorrador()` | CU-14 | A9 |
| Cotizacion | `eliminarBorrador()` | CU-14 | A10 |
| Cotizacion | `emitir()` | CU-14 | Paso 15 |
| Cotizacion | `controlarVigencia()` / `marcarVencida()` | CU-22 | (no descripto) |
| Cotizacion | `reEmitir()` | CU-18 | (no es cambio de estado) |
| Cotizacion | recotizar (crea nueva cotización) | CU-64 | Paso 6 |
| Cotizacion | `adjudicar()` | CU-23 | (no descripto) |
| OrdenDeTrabajo | `new()` | CU-23 | (no descripto) |
| OrdenDeTrabajo | `registrarCompra()` | CU-25 | (no descripto) |
| OrdenDeTrabajo | `registrarContratacion()` | CU-63 | (no descripto) |
| OrdenDeTrabajo | `recibirMaterial()` | CU-26 | Paso 4 |
| OrdenDeTrabajo | `iniciarConstruccion()` (genera el plan de producción) | CU-27 | Paso 4 |
| OrdenDeTrabajo | `modificarHojaRuta()` | CU-28 | Paso 8 |
| OrdenDeTrabajo | `finalizar()`, `registrarHojaDeRuta()` | CU-30 | (no descripto) |
| OrdenDeTrabajo | `registrarEntrega()` | CU-31 | Paso 6 |
| OrdenDeTrabajo | `registrarFacturacion()` | CU-32 | Paso 6 |
| OrdenDeTrabajo | `cancelar()` | CU-24 | Paso 6 |
| OrdenDeTrabajo | `verificarDemora()`, `marcarDemorado()` | CU-29 | (no descripto) |

---

## 5. Procesos programados (Temporizador)

| CU | Frecuencia | Sobre qué | Condición de disparo | Efecto | Si no corre un día |
|---|---|---|---|---|---|
| CU-22 | Diaria | Cotizaciones en `Cotizado` | `hoy > fechaVencimiento` | → `Vencido`; la solicitud evalúa su cierre | `⚠️ SUPUESTO` La corrida siguiente procesa todas las vencidas (idempotente, condición por fecha y no por "ayer") |
| CU-29 | Diaria | OTs en los 4 estados previos a `Finalizado` | `hoy > fechaEntregaPactada` | `estaDemorado = true` | Igual: idempotente |
| — (aviso) | Diaria o al consultar | Solicitudes en `EnCotizacion` | Todas sus cotizaciones vencidas hace más de N días (parámetro) | Aviso al encargado de cotización | No cambia estados |

> **Nota de implementación:** la lógica de decisión (¿venció?, ¿está demorado?) va en una función pura que recibe la fecha actual (reloj inyectable), para poder testearla sin depender del reloj real.
