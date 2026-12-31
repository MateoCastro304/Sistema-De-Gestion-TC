# 00 · Índice y convenciones — Sistema de Gestión Tornería Castro SRL

> **Qué es esto.** La documentación de análisis del sistema (ERS, Casos de Uso y Modelo de Dominio V1.5) organizada en archivos Markdown delimitados. Cada archivo trata un único tema y cada ítem tiene un ID estable que se puede referenciar desde código, tests, issues y PRs.

---

## 1. Índice de archivos

| # | Archivo | Contenido | IDs que define |
|---|---|---|---|
| 00 | `00-indice-y-convenciones.md` | Este archivo: índice y convenciones | — |
| 01 | `01-introduccion-alcance.md` | Flujo propuesto, objetivos, alcance y **no alcance**, perspectiva del producto y restricciones. El contexto, el propósito y los usuarios están en [`vision-general.md`](../vision-general.md); el glosario, en [`glosario.md`](../glosario.md) | `OBJ-xx` |
| 02 | `02-reglas-de-negocio.md` | Las 50 reglas de negocio, tipificadas y trazadas (RN43 eliminada) | `RN01`…`RN50` |
| 03 | `03-requerimientos.md` | Requerimientos funcionales (globales y detallados) y no funcionales | `RF01`…`RF12`, `RF01.1`…, `RNF01`…`RNF21` |
| 04 | `04-actores-y-casos-de-uso.md` | Actores, catálogo de 72 CU, diagramas de CU (Mermaid), descripciones de CU 13, 14, 14.1–14.3, 18, 19, 23 a 32 y 62 a 69 | `CU-01`…`CU-69`, `CU-14.1`…`CU-14.3` |
| 05 | `05-modelo-de-dominio.md` | 7 diagramas de clases por funcionalidad (Mermaid) y argumentación por relación | Clases del dominio |
| 06 | `06-maquinas-de-estado.md` | Máquinas de estado de `Cotizacion`, `SolicitudCotizacion` y `OrdenDeTrabajo` + tabla evento ↔ CU | Estados y transiciones |
| 07 | `07-matriz-rbac.md` | Roles × operaciones y visibilidad de datos por rol | Permisos |
| 08 | `08-glosario.md` | Glosario del dominio | — |
| — | `Matriz de permisos.md` | Permisos por historia de usuario (Jira) y rol | — |

**Orden de lectura recomendado para implementar una funcionalidad:** `03` (qué RF) → `04` (qué CU, quién, pasos) → `02` (qué reglas aplican) → `05`/`06` (qué clases y estados toca) → `07` (quién puede y qué ve).

---

## 2. Convenciones

### 2.1 Identificadores (estables: no se renumeran, se deprecan)

| Prefijo | Elemento | Ejemplo | Nota |
|---|---|---|---|
| `RNxx` | Regla de negocio | `RN34` | Numeración de la ERS V1.5 |
| `RFxx` | Requerimiento funcional global | `RF08` | |
| `RFxx.y` | Requerimiento funcional detallado (alcance) | `RF08.3` | Numeración nueva, introducida en esta documentación |
| `RNFxx` | Requerimiento no funcional | `RNF09` | Numeración de la ERS V1.5 |
| `CU-xx` | Caso de uso | `CU-23` | Numeración del documento de CU V1.5 (los abstractos del CU 14 son `CU-14.1`…`CU-14.3`) |

Si un ítem se elimina, **no se reutiliza su número**: se marca `~~DEPRECADO~~` con el motivo.

### 2.2 Marcas en el texto

| Marca | Significado |
|---|---|
| *(sin marca)* | Transcripción fiel de la documentación V1.5 |
| `⚠️ SUPUESTO` | Inferencia del analista no confirmada explícitamente por el cliente; validar antes de implementar si es crítica |
| `⚠️ Pendiente de relevamiento con el cliente` | Definición que falta y que solo puede dar el cliente; no resolverla por cuenta propia al implementar |

### 2.3 Nomenclatura (alineada con el modelo de dominio)

| Elemento | Convención | Ejemplo |
|---|---|---|
| Clase | PascalCase, singular | `OrdenDeTrabajo`, `ItemCotizacion` |
| Atributo | camelCase | `fechaVencimiento`, `estaDemorado` |
| Método / evento | camelCase con `()` | `adjudicar()`, `marcarDemorado()` |
| Estado | PascalCase compacto (como en los diagramas) | `EnCotizacion`, `EnConstruccion` |
| Caso de uso | Frase verbal en infinitivo | `Registrar Orden de Compra` |

### 2.4 Abreviaturas de actores

`JT` Jefe de Taller · `ERP` Encargado de Recepción · `ER` Encargado de Reportes · `EC` Encargado de Cotización · `AT` Administrativo Técnico · `AS` Administrador del Sistema · `US` Usuario (genérico) · `SC` Servidor de Correo · `SM` Servidor de Mensajería · `SCD` Servicio de Cotización del Dólar (DolarAPI) · `T` Temporizador.

---

## 3. Historial

| Versión | Fecha | Responsable | Cambios |
|---|---|---|---|
| DOM 1.0 | 15/10/2026 | M. Castro | Primera versión en Markdown. Hace referencia a la documentación V1.1 (ERS, Casos de Uso y Modelo de Dominio). |
| DOM 2.0 | 20/11/2026 | M. Castro | Actualización a la documentación V1.3: reglas RN45 a RN48 y RN43 deprecada; casos de uso CU-14.1 a CU-14.3, CU-62 y CU-63; máquina de estados de la solicitud; identidad de la pieza y `Documento`; costos de lote y por unidad; niveles de información de RN42. Se quitan las marcas de decisiones D-01 a D-05, ya incorporadas en la V1.3. |
| DOM 2.1 | 03/12/2026 | M. Castro | Decisiones de la revisión de las historias del sprint 3: código de fábrica y código interno de 4 dígitos (RN01, RN06); condición de pago única en texto por fábrica, sugerida y obligatoria en la cotización (RN02, CU-14.3); documentación opcional y fecha de solicitud no futura, alta de fábrica y encargado desde la solicitud y baja de fábrica en cascada (RN03, CU-13, CU-61); valor del dólar desde una API externa y validez en días hábiles sin feriados (RN04, RN29, RNF15, CU-14); separación del historial del registro del ítem (CU-14.1); porcentajes y seña con dos decimales (RN26, RN27); contraseña con al menos un número (RNF08); filtros, orden, detalle y actor ERP de Consultar Cotizaciones (RF09.2, CU-15). Historias del sprint 3 en `historias-de-usuario/sprint3`. |
| DOM 3.0 | 12/12/2026 | M. Castro | Actualización a la documentación V1.4 (ERS, Casos de Uso y Modelo de Dominio del 11/12/2026): RN49 (historial de estados) y RN43 eliminada; RN13, 14, 18, 28, 31 a 33, 35, 37, 39 a 41 y 48 reescritas o ampliadas; RF12 (Administrar Parámetros) y nuevos RF08.10 a RF08.13; RNF10 y RNF15 modificados; CU-64 a CU-68, actor Servicio de Cotización del Dólar (SCD) y CU-17 renombrado «Registrar Ítem a partir de Cotización Anterior»; descripciones de CU 18, 23, 25, 30 y 62 a 68; diagramas de CU, de clases (6) y de estados (3) en Mermaid de la V1.4; nuevo modelo (OrdenDeCompra, ProcesoHojaRuta, ContratacionReal, Entrega/Factura por ítem, CambioEstado, RegistroModificacion, Parametro, Envio); OT con estado inicial `PteConstruccion` sin material cotizado, compras múltiples y entregas y facturaciones parciales; recotización (CU-64). |
| DOM 4.0 | 30/12/2026 | M. Castro | Actualización a la documentación V1.5 (ERS, Casos de Uso y Modelo de Dominio del 27, 28 y 30/12/2026). Reglas: RN50 nueva (cálculo de la cantidad de material); RN01 (alcance del término «cliente»), RN13 y RN14 (presentación de una lista cerrada con sus medidas, y densidad), RN40 (el desvío de horas usa el costo hora cotizado e incluye el pintado), RN42 (el JT ve importes de materiales, tercerizados, pintura y repuestos, pero no de la mano de obra ni el total) y RN45 (cierre al eliminar un borrador); pendientes de relevamiento en RN27, RN33, RN37, RN41 y RN45. Requerimientos: RF06.5 nuevo, y RF06, RF08.2, RF10, RF11, RNF15 y RNF21. Casos de uso: CU-69 nuevo (Calcular Cantidad de Material); descripciones nuevas de CU-19, 24, 26, 27, 28, 29, 31, 32 y 69; CU-63 renombrado «Registrar Contratación de Servicios y Compra de Insumos»; ERP como actor del CU-19; CU-49 por fábrica. Modelo: `Presentacion` y sus subclases, `Material.densidad`, `registradaPor` y `fechaRegistro` en compras y contrataciones, y `precioHoraReferencia` en `EjecucionProceso`. Según el prototipo V5.0 (30/12/2026): RN37 (fecha de recepción), RN39 y RNF04 (formato de la hoja de ruta, observación inicial y cierre), RN42 (el ERP ve los importes y el desvío total en el detalle de la OT), RNF19 (asunto del correo) y CU-19, 21, 26, 27, 28, 30 y 31; la calculadora de material (RN13, RN50, CU-69) queda sin sprint asignado. Historias del sprint 5 en `historias-de-usuario/sprint5` e historias sin sprint asignado en `historias-de-usuario/backlog`. |
