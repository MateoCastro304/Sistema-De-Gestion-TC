# 06 · Máquinas de estado

> Fuente: Modelo de Dominio V1.3 §2.
> **Regla de implementación:** toda transición que **no** figure en estas tablas debe **rechazarse** (p. ej. HTTP 409). Cada evento es un método explícito de la clase.
> Notación de transición: `evento() [guarda] / acción`.

---

## 1. Cotización (`Cotizacion.estado : EstadoCotizacion`)

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Borrador : CU-14 confirmar datos generales / new()
    Borrador --> Borrador : CU-14 / guardarBorrador()
    Borrador --> [*] : CU-14 A10 / eliminarBorrador()
    Borrador --> Cotizado : CU-14 [≥ 1 ítem y condición de pago] / emitir()
    Cotizado --> Cotizado : CU-22 [hoy <= fechaVtoOferta] / controlarFechaValidez()
    Cotizado --> Cotizado : CU-18 Modificar / registra HistorialCambio
    Cotizado --> Vencido : CU-22 [hoy > fechaVtoOferta] / marcarVencido()
    Cotizado --> Adjudicado : CU-23 [todos los ítems adjudicados] / adjudicar()
    Cotizado --> AdjudicadoParcial : CU-23 [algún ítem no adjudicado] / adjudicar()
    Vencido --> [*]
    Adjudicado --> [*]
    AdjudicadoParcial --> [*]
```

### 1.1 Estados

| Estado | Significado | Operaciones admitidas |
|---|---|---|
| `Borrador` | La cotización nace aquí al confirmarse sus datos generales (CU-14). Se cargan ítems y condiciones; todo queda guardado y admite guardados sucesivos. **No corre el plazo de validez** (la fecha de vencimiento se calcula al emitir). Los cambios no van al historial. | Cargar, modificar, guardar, **eliminar**, emitir |
| `Cotizado` | Oferta emitida y vigente: el único estado en que se presenta al cliente. Si se modifica, **sigue en `Cotizado`** y el cambio va al historial. | Modificar (CU-18), generar o enviar informe, adjudicar |
| `Vencido` | Venció el plazo sin adjudicación. Final. Si el cliente sigue interesado se crea una **nueva cotización** de la misma solicitud; si se intenta modificarla, el sistema genera directamente esa nueva cotización (RN31). | Solo consulta |
| `Adjudicado` | El cliente aprobó **todos** los ítems. Final. | Solo consulta |
| `AdjudicadoParcial` | El cliente aprobó **algunos** ítems (`ItemCotizacion.estaAdjudicado`). Final: la OC es única y los ítems no adjudicados quedan sin adjudicar en forma definitiva (RN33). | Solo consulta |

### 1.2 Transiciones

| # | Origen | Evento (método) | Guarda | Destino | Efectos | CU | RN |
|---|---|---|---|---|---|---|---|
| C1 | — | `new()` | Solicitud en `Pendiente` o `EnCotizacion`; datos generales completos y válidos | `Borrador` | Asigna `nroCotizacion` (`COT-123-n`) y `responsable`; la solicitud ejecuta `agregarCotizacion()` (T2 o T3) | CU-14 (paso 6), CU-17, CU-18 (cotización vencida) | RN04, RN05, RN45, RN48 |
| C2 | `Borrador` | `guardarBorrador()` | — | `Borrador` | Autotransición: persiste lo cargado | CU-14 (A9) | RN31 |
| C3 | `Borrador` | `eliminarBorrador()` | Confirmación del EC | — (deja de existir) | Elimina sus ítems; el número no se reutiliza; la solicitud ejecuta `quitarCotizacion()` (T4) y `evaluarCierre()` (T5) | CU-14 (A10), CU-62 | RN04, RN31, RN45 |
| C4 | `Borrador` | `emitir()` | ≥ 1 ítem y condición de pago registrada | `Cotizado` | Registra `fechaCotizacion` (fecha de emisión), conserva el valor del dólar, calcula `precioFinal` y `fechaVtoOferta` (en días hábiles) | CU-14 (paso 15) | RN25, RN29 |
| C5 | `Cotizado` | modificación | — | `Cotizado` | Registra `HistorialCambio` y recalcula precios. `⚠️ SUPUESTO` No reinicia `fechaVtoOferta` | CU-18 | RN32 |
| C6 | `Cotizado` | `controlarFechaValidez()` | `hoy <= fechaVtoOferta` | `Cotizado` | Ninguno | CU-22 | RN29 |
| C7 | `Cotizado` | `marcarVencido()` | `hoy > fechaVtoOferta` | `Vencido` | La solicitud ejecuta `evaluarCierre()` | CU-22 | RN29, RN45 |
| C8 | `Cotizado` | `adjudicar()` | Todos los ítems adjudicados | `Adjudicado` | Registra los datos de la OC; por ítem: `marcarAdjudicado()`, `precioPactado` (ajustable) y `crearOrdenDeTrabajo()`; la solicitud ejecuta `evaluarCierre()`. **Atómico** (RNF11) | CU-23 | RN33, RN34, RN45 |
| C9 | `Cotizado` | `adjudicar()` | Al menos un ítem adjudicado **y** al menos uno no | `AdjudicadoParcial` | Igual que C8, solo para los ítems adjudicados | CU-23 | RN33, RN34, RN45 |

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

## 2. Solicitud de cotización (`SolicitudCotizacion.estado : EstadoSolicitud`)

> El estado responde a una sola pregunta: ¿queda trabajo comercial pendiente sobre esa demanda?

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Pendiente : T1 CU-13 / new()
    Pendiente --> EnCotizacion : T2 CU-14 / agregarCotizacion()
    EnCotizacion --> EnCotizacion : T3 CU-14, CU-17, CU-18 / agregarCotizacion()
    EnCotizacion --> Pendiente : T4 [sin cotizaciones] / quitarCotizacion()
    EnCotizacion --> Concretada : T5 [todas finales ∧ ≥ 1 adjudicada] / evaluarCierre()
    Pendiente --> Desestimada : T6 CU-62 / desestimar(motivo)
    EnCotizacion --> Desestimada : T7 CU-62 [ninguna adjudicada ∧ ninguna Cotizado vigente] / desestimar(motivo)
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
| T3 | `EnCotizacion` | `agregarCotizacion()` | — | `EnCotizacion` | Autotransición: se crea `COT-123-n` en `Borrador` (otra parte elaborada en paralelo o una nueva cotización que reemplaza a una vencida) | CU-14, CU-17, CU-18 | RN05, RN31 |
| T4 | `EnCotizacion` | `quitarCotizacion()` | La solicitud se quedó sin cotizaciones | `Pendiente` | Vuelve a la cola como si nadie la hubiera tocado | CU-14 (A10) | RN45 |
| T5 | `EnCotizacion` | `evaluarCierre()` | Todas sus cotizaciones en estado final y al menos una adjudicada | `Concretada` | Si la guarda no se cumple, sigue en `EnCotizacion`. Lo invoca la cotización al llegar a un estado final y al eliminarse un borrador | CU-22, CU-23, CU-14 (A10) | RN45 |
| T6 | `Pendiente` | `desestimar(motivo)` | Motivo informado | `Desestimada` | Registra fecha, motivo y responsable. La demanda terminó sin haberse cotizado | CU-62 | RN45 |
| T7 | `EnCotizacion` | `desestimar(motivo)` | Ninguna cotización adjudicada ∧ ninguna en `Cotizado` vigente | `Desestimada` | Registra fecha, motivo y responsable y **elimina los borradores**. La demanda se ofertó y se perdió | CU-62 | RN45 |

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

## 3. Orden de Trabajo (`OrdenDeTrabajo.estado : EstadoOT`)

```mermaid
stateDiagram-v2
    direction LR
    [*] --> PteCompraMaterial : CU-23 Registrar OC / new()
    PteCompraMaterial --> MaterialPedido : CU-25 / comprarMaterial()
    MaterialPedido --> PteConstruccion : CU-26 / recibirMaterial()
    PteConstruccion --> EnConstruccion : CU-27 / construir() + generarHojaDeRuta()
    EnConstruccion --> Finalizado : CU-30 / finalizar() + registrarHojaDeRuta()
    Finalizado --> Entregado : CU-31 [nroRemito] / entregar()
    Entregado --> Facturado : CU-32 [nroFactura] / facturar()
    PteCompraMaterial --> Cancelado : CU-24 [motivo] / cancelar()
    MaterialPedido --> Cancelado : CU-24 [motivo] / cancelar()
    PteConstruccion --> Cancelado : CU-24 [motivo] / cancelar()
    EnConstruccion --> Cancelado : CU-24 [motivo] / cancelar()
    Facturado --> [*]
    Cancelado --> [*]

    note right of EnConstruccion
        estaDemorado es una MARCA ortogonal (CU-29),
        no un estado. Aplica a los 4 estados
        previos a Finalizado.
    end note
```

### 3.1 Estados

| Estado | Significado |
|---|---|
| `PteCompraMaterial` | Inicial. Trabajo autorizado; falta comprar el material. |
| `MaterialPedido` | Material solicitado: ya se registraron el proveedor, el precio y la cantidad reales. |
| `PteConstruccion` | Material disponible; el trabajo no empezó. |
| `EnConstruccion` | Fabricación o reparación en curso; hoja de ruta generada e imprimible. |
| `Finalizado` | Trabajo terminado; hoja de ruta registrada y desvíos calculados. Ya no se puede cancelar. |
| `Entregado` | Entregado al cliente con su nº de remito. |
| `Facturado` | Facturado con su nº de factura. **Fin del ciclo operativo.** |
| `Cancelado` | Salida excepcional, con motivo. Final. |

### 3.2 Transiciones

| # | Origen | Evento (método) | Guarda | Destino | Efectos | CU | RN |
|---|---|---|---|---|---|---|---|
| O1 | — | `new()` | Ítem adjudicado | `PteCompraMaterial` | Toma el `precioPactado` del ítem, congelado; calcula `fechaEntregaPactada` = fecha de la OC + plazo de entrega en días hábiles | CU-23 | RN33, RN34, RN38 |
| O2 | `PteCompraMaterial` | `comprarMaterial()` | Proveedor, cantidad y precio informados | `MaterialPedido` | Crea `CompraDeMaterial` (`MaterialComprado`); un cambio de proveedor o material va a `historialPieza` | CU-25 | RN15, RN35, RN37 |
| O3 | `MaterialPedido` | `recibirMaterial()` | — | `PteConstruccion` | — | CU-26 | RN37 |
| O4 | `PteConstruccion` | `construir()` | — | `EnConstruccion` | `generarHojaDeRuta()` con los procesos planificados (modificables, con historial) | CU-27 | RN37, RN39 |
| O5 | `EnConstruccion` | modificar hoja de ruta | — | `EnConstruccion` | Cambia procesos propios (`procAgregados`); `HistorialCambio`; **el precio no cambia** | CU-28 | RN35 |
| O6 | Cualquier estado previo a `Finalizado` | `registrarContratacion()` | Proveedor y costo real informados | (sin cambio) | Registra el proveedor y el costo real de tercerizados, insumo de pintura y repuestos; los cambios de proveedor van a `historialPieza` | CU-63 | RN35, RN40 |
| O7 | `EnConstruccion` | `finalizar()` | Hoja de ruta completa (responsable y horas reales por proceso, material real) | `Finalizado` | `registrarHojaDeRuta()`: crea las `EjecucionProceso`, toma el precio hora vigente del catálogo y calcula desvíos. **Atómico** | CU-30 | RN39, RN40 |
| O8 | `Finalizado` | `entregar()` | `nroRemito` informado | `Entregado` | Crea `Remito` | CU-31 | RN41 |
| O9 | `Entregado` | `facturar()` | `nroFactura` informado | `Facturado` | Crea `Factura` | CU-32 | RN41 |
| O10 | `PteCompraMaterial`, `MaterialPedido`, `PteConstruccion`, `EnConstruccion` | `cancelar()` | `motivoCancelacion` informado | `Cancelado` | — | CU-24 | RN36 |

`⚠️ SUPUESTO` O6: el CU-63 no define en qué estados de la OT se registran las contrataciones; se asume cualquier estado previo a `Finalizado`.

### 3.3 Marca ortogonal: demora

| Evento | Condición | Efecto | CU | RN |
|---|---|---|---|---|
| `verificarDemora()` (diario, Temporizador) | `estado ∈ {PteCompraMaterial, MaterialPedido, PteConstruccion, EnConstruccion}` ∧ `hoy > fechaEntregaPactada` | `marcarDemorado()` → `estaDemorado = true`. **No cambia el estado.** | CU-29 | RN38 |

### 3.4 Transiciones ilegales (deben rechazarse)

| Intento | Motivo |
|---|---|
| Saltear estados (p. ej. `PteCompraMaterial` → `Facturado`) | El ciclo es lineal (RN37) |
| Cancelar desde `Finalizado`, `Entregado` o `Facturado` | Una pieza construida no se cancela (RN36) |
| Entregar sin nº de remito / facturar sin nº de factura | Guardas O8 y O9 |
| Finalizar sin hoja de ruta completa | Guarda O7 |
| Cualquier transición desde `Facturado` o `Cancelado` | Estados finales |
| Modificar `precioPactado` en cualquier estado | Invariante RN34 |

---

## 4. Correspondencia evento ↔ caso de uso ↔ paso

| Clase | Evento / método | CU | Paso del CU que produce el cambio |
|---|---|---|---|
| SolicitudCotizacion | `new()` | CU-13 | Paso 17 |
| SolicitudCotizacion | `agregarCotizacion()` | CU-14 | Paso 6 |
| SolicitudCotizacion | `quitarCotizacion()`, `evaluarCierre()` | CU-14 | A10 |
| SolicitudCotizacion | `evaluarCierre()` | CU-22, CU-23 | (no descripto) |
| SolicitudCotizacion | `desestimar()` | CU-62 | (no descripto) |
| Cotizacion | `new()` | CU-14 | Paso 6 |
| Cotizacion | `guardarBorrador()` | CU-14 | A9 |
| Cotizacion | `eliminarBorrador()` | CU-14 | A10 |
| Cotizacion | `emitir()` | CU-14 | Paso 15 |
| Cotizacion | `controlarFechaValidez()` / `marcarVencido()` | CU-22 | (no descripto) |
| Cotizacion | `adjudicar()` | CU-23 | (no descripto) |
| OrdenDeTrabajo | `new()` | CU-23 | (no descripto) |
| OrdenDeTrabajo | `comprarMaterial()` | CU-25 | (no descripto) |
| OrdenDeTrabajo | `registrarContratacion()` | CU-63 | (no descripto) |
| OrdenDeTrabajo | `recibirMaterial()` | CU-26 | (no descripto) |
| OrdenDeTrabajo | `construir()`, `generarHojaDeRuta()` | CU-27 | (no descripto) |
| OrdenDeTrabajo | `finalizar()`, `registrarHojaDeRuta()` | CU-30 | (no descripto) |
| OrdenDeTrabajo | `entregar()` | CU-31 | (no descripto) |
| OrdenDeTrabajo | `facturar()` | CU-32 | (no descripto) |
| OrdenDeTrabajo | `cancelar()` | CU-24 | (no descripto) |
| OrdenDeTrabajo | `verificarDemora()`, `marcarDemorado()` | CU-29 | (no descripto) |

---

## 5. Procesos programados (Temporizador)

| CU | Frecuencia | Sobre qué | Condición de disparo | Efecto | Si no corre un día |
|---|---|---|---|---|---|
| CU-22 | Diaria | Cotizaciones en `Cotizado` | `hoy > fechaVtoOferta` | → `Vencido`; la solicitud evalúa su cierre | `⚠️ SUPUESTO` La corrida siguiente procesa todas las vencidas (idempotente, condición por fecha y no por "ayer") |
| CU-29 | Diaria | OTs en los 4 estados previos a `Finalizado` | `hoy > fechaEntregaPactada` | `estaDemorado = true` | Igual: idempotente |
| — (aviso) | Diaria o al consultar | Solicitudes en `EnCotizacion` | Todas sus cotizaciones vencidas hace más de N días (parámetro) | Aviso al encargado de cotización | No cambia estados |

> **Nota de implementación:** la lógica de decisión (¿venció?, ¿está demorado?) va en una función pura que recibe la fecha actual (reloj inyectable), para poder testearla sin depender del reloj real.
