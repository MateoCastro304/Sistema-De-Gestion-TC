# 07 · Matriz de control de acceso por rol (RBAC)

> Fuente: actores de los CU (Casos de Uso V1.5), RN42, RN44 y RNF09 (ERS V1.5).
>
> **Principios**
> 1. **Denegar por defecto:** un rol solo hace lo que esta matriz le permite.
> 2. **Un usuario puede tener varios roles** (RN44); sus permisos son la **unión** de los de cada rol.
> 3. **El EC hereda del AT** (tiene todos los permisos del AT).
> 4. **Todo rol hereda de Usuario** (CU-52, 53, 54).
> 5. **El control se hace en el backend**, sobre la operación **y sobre los campos de la respuesta** (RNF09). La UI solo refleja lo que la API ya filtró.

Roles: `JT` Jefe de Taller · `ERP` Encargado de Recepción · `ER` Encargado de Reportes · `EC` Encargado de Cotización · `AT` Administrativo Técnico · `AS` Administrador del Sistema.

Para CU-55 y CU-56 rige la asignación de la [Matriz de permisos](Matriz%20de%20permisos.md): CU-55 corresponde a EC y JT, y CU-56 únicamente a ER.

Leyenda: ✅ permitido · ⛔ denegado · 👁 solo lectura · 🔒 solo con la **información de producción** (nivel b de RN42, ver §2).

---

## 1. Matriz de operaciones (por caso de uso)

| CU | Operación | JT | ERP | ER | EC | AT | AS |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|
| 52–54 | Iniciar y cerrar sesión, cambiar contraseña propia | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 01–04 | ABMC Cliente (encargado) | ⛔ | ✅ | ⛔ | ⛔ | ⛔ | ⛔ |
| 58, 59, 61 | Registrar, modificar y dar de baja Fábrica | ⛔ | ✅ | ⛔ | ⛔ | ⛔ | ⛔ |
| 60 | Consultar Fábrica (también el EC, para filtrar cotizaciones por fábrica y ver sus encargados) | ⛔ | 👁 | ⛔ | 👁 | ⛔ | ⛔ |
| 41–44 | ABMC Rubro | ⛔ | ✅ | ⛔ | ⛔ | ⛔ | ⛔ |
| 05–08 | ABMC Usuario y asignación de roles | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ✅ |
| 45–48 | ABMC Empleado | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ✅ |
| 09–12 | ABMC Tipo de Proceso (precio hora) | ⛔ | ⛔ | ⛔ | ✅ | ✅ | ⛔ |
| 33 | Registrar Proveedor | ✅ | ⛔ | ⛔ | ✅ | ✅ | ⛔ |
| 34–36 | Modificar, consultar y dar de baja Proveedor | ⛔ | ⛔ | ⛔ | ✅ | ✅ | ⛔ |
| 37 | Registrar Material | ✅ | ⛔ | ⛔ | ✅ | ✅ | ⛔ |
| 38–40 | Modificar, consultar y dar de baja Material | ⛔ | ⛔ | ⛔ | ✅ | ✅ | ⛔ |
| 55 | Historial de compras a proveedores | 👁 | ⛔ | ⛔ | 👁 | ⛔ | ⛔ |
| 69 | Calcular Cantidad de Material (sin mostrar costos) | ✅ | ⛔ | ⛔ | ✅ | ⛔ | ⛔ |
| 13 | Registrar Solicitud de Cotización (con asignación del encargado de cotización) | ⛔ | ✅ | ⛔ | ⛔ | ⛔ | ⛔ |
| 62 | Registrar Desestimación de Solicitud | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | ⛔ |
| 67 | Consultar Solicitudes de Cotización | ⛔ | 👁 | ⛔ | 👁 | ⛔ | ⛔ |
| 68 | Modificar Solicitud de Cotización (incluye reasignar) | ⛔ | ✅ | ⛔ | ⛔ | ⛔ | ⛔ |
| 14, 14.1–14.3 | Registrar Cotización (incl. borrador, ítems, componentes y condiciones comerciales) | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | ⛔ |
| 15 | Consultar Cotizaciones (con detalle; retomar un borrador, solo EC) | ⛔ | 👁 | ⛔ | 👁 | ⛔ | ⛔ |
| 16 | Historial de cotizaciones de una pieza | ⛔ | ⛔ | ⛔ | 👁 | ⛔ | ⛔ |
| 17 | Registrar Ítem a partir de Cotización Anterior | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | ⛔ |
| 18 | Modificar y re-emitir Cotización (solo `Cotizado` vigente) | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | ⛔ |
| 64 | Recotizar Cotización Vencida | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | ⛔ |
| 65 | Obtener Valor del Dólar (abstracto; lo invoca el sistema, actor SCD) | — | — | — | — | — | — |
| 20 | Generar Informe de Cotización | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | ⛔ |
| 21 | Enviar Informe de Cotización | ⛔ | ⛔ | ⛔ | ✅ | ⛔ | ⛔ |
| 23 | Registrar Orden de Compra (adjudicar) | ⛔ | ✅ | ⛔ | ⛔ | ⛔ | ⛔ |
| 19 | Consultar OTs (cualquier estado; por defecto, no facturadas ni canceladas) y sus movimientos de compras y contrataciones (el JT, sin costo de la mano de obra ni desvío económico total) | 🔒 | 🔒 | ⛔ | ⛔ | ⛔ | ⛔ |
| 24 | Registrar Cancelación de Trabajo | ⛔ | ✅ | ⛔ | ⛔ | ⛔ | ⛔ |
| 25 | Registrar Compra de Material (**con precios de material**) | ✅ | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| 63 | Registrar Contratación de Servicios y Compra de Insumos (tercerizados, pintura y repuestos, **con costos reales**) | ✅ | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| 26 | Registrar Recepción de Material | ✅ | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| 27 | Registrar Inicio de Construcción (genera hoja de ruta) | ✅ | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| 28 | Modificar Hoja de Ruta | ✅ | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| 30 | Registrar Finalización (hoja de ruta real) | ✅ | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| 31 | Registrar Entrega (remito, fecha y cantidad; total o parcial) | ⛔ | ✅ | ⛔ | ⛔ | ⛔ | ⛔ |
| 32 | Registrar Facturación (factura, fecha, importe neto, moneda, valor del dólar y cantidad; total o parcial) | ⛔ | ✅ | ⛔ | ⛔ | ⛔ | ⛔ |
| 56 | Consultar Trabajos Realizados (historial de OTs) | ⛔ | ⛔ | 👁 | ⛔ | ⛔ | ⛔ |
| 49 | Reporte mensual de facturación por fábrica (en pesos o dólares) | ⛔ | ⛔ | 👁 | ⛔ | ⛔ | ⛔ |
| 50 | Reporte anual de facturación por rubro (en pesos o dólares) | ⛔ | ⛔ | 👁 | ⛔ | ⛔ | ⛔ |
| 51 | Estadísticas de desvíos | ⛔ | ⛔ | 👁 | ⛔ | ⛔ | ⛔ |
| 57 | Efectividad de adjudicación | ⛔ | ⛔ | 👁 | ⛔ | ⛔ | ⛔ |
| — | Ver o descargar planos y diseños 3D | ✅ | ✅ | ⛔ | ✅ | ⛔ | ⛔ |
| — | Administrar credenciales de correo y WhatsApp (RNF21) | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ✅ |
| 66 | Modificar Parámetros del Sistema (validez por defecto, días de aviso, tipo de dólar de referencia; RNF15) | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ✅ |
| — | Modificar o eliminar registros de auditoría | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| — | Modificar `precioPactado` de un ítem adjudicado | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |

`⚠️ SUPUESTO` Las filas marcadas con "—" (sin CU) las derivó el analista de RNF09, RNF10, RNF15, RNF21 y RN34. En particular, el acceso a planos se otorgó a quien los necesita para trabajar (ERP los carga, EC cotiza, JT fabrica), y los parámetros económicos al EC. Validar con el cliente.

El ERP ve los importes de los movimientos de la OT, que no puede corregir, y todos los desvíos, incluido el económico total (RN42, CU-19, prototipo V5.0).

---

## 2. Visibilidad de datos del Jefe de Taller

Regla (RN42): la información se clasifica en tres niveles y **el JT solo accede al nivel (b), información de producción**.

| Nivel | Quién lo ve | Contenido |
|---|---|---|
| (a) Información al cliente | Cliente (informe), EC, ERP, ER | Precios unitarios y totales por ítem, precio final, plazos de entrega, condición de pago, seña y validez de la oferta |
| (b) Información de producción | JT, EC, ER | Material (calidad, presentación, cantidad, proveedor y precio, cotizados y comprados); tercerizados, insumo de pintura y repuestos (proveedor y costo, cotizados y reales); procesos propios sin importes (tipo, descripción y horas por unidad); horas reales; desvíos en horas y de material, tercerizados, pintura y repuestos, en cantidad y en importe |
| (c) Información comercial reservada | EC, ER, ERP según su operación | Costo hora y mano de obra de procesos propios y de pintura; costo total del ítem; precios cotizados y pactados; descuentos; seña; condición de pago; ajustes y observaciones de la OC; desvío económico de los procesos propios y de las horas de pintado; desvío económico total (rentabilidad); montos facturados; reportes de facturación y efectividad |

`⚠️ SUPUESTO` La columna "Quién lo ve" la derivó el analista de los actores de cada CU; RN42 solo restringe explícitamente al JT y al informe al cliente.

### 2.1 Qué OTs ve

| Vista | Alcance |
|---|---|
| Consulta operativa (CU-19) | OTs en cualquier estado; por defecto, las que aún no fueron facturadas ni canceladas. |

### 2.2 Campos por entidad

| Entidad | Campos **visibles** para JT | Campos **prohibidos** para JT (no deben viajar en la respuesta) |
|---|---|---|
| `OrdenDeTrabajo` | estado, estaDemorado, observaciones, observacionInicial, motivoCancelacion, fechaEntregaPactada, fechaRecepcionMaterial, cantidadRealizada, huboRetrabajos, motivoRetraso, cantidad de piezas, descripción | — |
| `ItemCotizacion` | descripción, cantidad, cantidadPorConjunto, tipoItem, plazoEntrega, piezasHijas (estructura) | precioUnitario, **precioPactado**, costo total, costos de lote y por unidad, descuentoItem |
| `Cotizacion` | nroCotizacion, fábrica/cliente (nombre), moneda | precioFinal, porcSeña, descuentoGeneral, condicionPago, observacionesOC |
| `Pieza` | nº de plano, revisión, variante, código interno, nombre, documentos vinculados | — |
| `CompraDeMaterial` (cotizado y comprado) | material, calidad, presentación con sus medidas y largo total, unidadMedida, cantidadMaterial, **precioXUnidad**, proveedor, usuario y fecha de registro | — |
| `ProcesoPropio` | orden, descripción, tipo de proceso (nombre), horasPorUnidad | **precioHora**, costo estimado |
| `ProcesoTercerizado` | orden, nombre, descripción, proveedor, **costoTotalServicio** | — |
| `Pintado` | orden, descripción, cantidadLitros, **costoXLitro**, proveedor, horasPintadoPorUnidad | **precioHora**, costo de mano de obra |
| `Repuesto` (cotizado y real) | nombre, descripción, cantidadPorUnidad, proveedor, **precio** | — |
| `ProcesoHojaRuta` | orden, descripción, horasPlanificadas (sin importes) | — |
| `EjecucionProceso` | responsable, fecha, horaInicio, horaFin, horasReales, observaciones | **precioHoraReferencia**, costo real, desvío económico |
| `ContratacionReal` (tercerizado, insumo de pintura y repuesto) | proveedor real, **costoReal**, cantidadReal, moneda, valor del dólar, fecha, usuario y fecha de registro | — |
| `TipoProceso` | nombre, descripción | **precioHoraBasePesos**, **precioHoraBaseUSD** |
| `Entrega` / `ItemEntregado` | número de remito, fecha, cantidad entregada por OT | — |
| `Factura` / `ItemFacturado` | número, fecha, cantidad facturada por OT | **importe neto, moneda y valor del dólar** de la factura |
| Desvíos | En horas; de material, tercerizados, insumo de pintura y repuestos, en cantidad y en importe | Desvío económico de las horas (procesos propios y pintado) y desvío económico total |

`⚠️ SUPUESTO` La `moneda` de la cotización es visible para el JT porque la necesita para interpretar los precios de material, tercerizados y repuestos.

> **Hoja de ruta impresa (RNF04):** sin ningún valor monetario.

---

## 3. Separación cliente / interno (RN30, RN42)

| Destino | Datos permitidos |
|---|---|
| **Informe al cliente (CU-20, PDF)** | Solo el nivel (a): por ítem, descripción, nº de plano con revisión (o código interno), nombre de la pieza, cantidad, precio unitario, precio total y plazo de entrega en días hábiles. Además: condición de pago, validez de la oferta, observaciones, precio final y, si corresponde, seña. Según el nivel de detalle elegido, los componentes y los descuentos (RN30). |
| **Prohibido en el informe** | Costos de material, mano de obra, tercerizados y repuestos; horas; precios hora; proveedores; horas reales; desvíos; historial de cambios. |

---

## 4. Verificación

Por cada fila de la §1 y cada entidad de la §2.2 debe existir un **test de integración** que:
1. Autentique con el rol.
2. Llame a la operación.
3. Verifique el código HTTP esperado (200/201 o 403).
4. Para 🔒, **verifique que las claves prohibidas no existan en el JSON de respuesta**, no solo que la UI no las muestre.
