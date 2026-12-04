# 00 · Índice y convenciones — Sistema de Gestión Tornería Castro SRL

> **Qué es esto.** La documentación de análisis del sistema (ERS, Casos de Uso y Modelo de Dominio V1.3) organizada en archivos Markdown delimitados. Cada archivo trata un único tema y cada ítem tiene un ID estable que se puede referenciar desde código, tests, issues y PRs.

---

## 1. Índice de archivos

| # | Archivo | Contenido | IDs que define |
|---|---|---|---|
| 00 | `00-indice-y-convenciones.md` | Este archivo: índice y convenciones | — |
| 01 | `01-introduccion-alcance.md` | Flujo propuesto, objetivos, alcance y **no alcance**, perspectiva del producto y restricciones. El contexto, el propósito y los usuarios están en [`vision-general.md`](../vision-general.md); el glosario, en [`glosario.md`](../glosario.md) | `OBJ-xx` |
| 02 | `02-reglas-de-negocio.md` | Las 48 reglas de negocio, tipificadas y trazadas (RN43 deprecada) | `RN01`…`RN48` |
| 03 | `03-requerimientos.md` | Requerimientos funcionales (globales y detallados) y no funcionales | `RF01`…`RF11`, `RF01.1`…, `RNF01`…`RNF21` |
| 04 | `04-actores-y-casos-de-uso.md` | Actores, catálogo de 66 CU, diagramas de CU, descripciones de CU 13, CU 14, CU 14.1, CU 14.2 y CU 14.3 | `CU-01`…`CU-63`, `CU-14.1`…`CU-14.3` |
| 05 | `05-modelo-de-dominio.md` | Diagrama de clases (Mermaid) y argumentación | Clases del dominio |
| 06 | `06-maquinas-de-estado.md` | Máquinas de estado de `Cotizacion`, `SolicitudCotizacion` y `OrdenDeTrabajo` + tabla evento ↔ CU | Estados y transiciones |
| 07 | `07-matriz-rbac.md` | Roles × operaciones y visibilidad de datos por rol | Permisos |
| 08 | `08-erd.md` *(pendiente)* | Diagrama entidad-relación derivado de `schema.prisma` | — |

**Orden de lectura recomendado para implementar una funcionalidad:** `03` (qué RF) → `04` (qué CU, quién, pasos) → `02` (qué reglas aplican) → `05`/`06` (qué clases y estados toca) → `07` (quién puede y qué ve).

---

## 2. Convenciones

### 2.1 Identificadores (estables: no se renumeran, se deprecan)

| Prefijo | Elemento | Ejemplo | Nota |
|---|---|---|---|
| `RNxx` | Regla de negocio | `RN34` | Numeración de la ERS V1.3 |
| `RFxx` | Requerimiento funcional global | `RF08` | |
| `RFxx.y` | Requerimiento funcional detallado (alcance) | `RF08.3` | Numeración nueva, introducida en esta documentación |
| `RNFxx` | Requerimiento no funcional | `RNF09` | Numeración de la ERS V1.3 |
| `CU-xx` | Caso de uso | `CU-23` | Numeración del documento de CU V1.3 (los abstractos del CU 14 son `CU-14.1`…`CU-14.3`) |

Si un ítem se elimina, **no se reutiliza su número**: se marca `~~DEPRECADO~~` con el motivo.

### 2.2 Marcas en el texto

| Marca | Significado |
|---|---|
| *(sin marca)* | Transcripción fiel de la documentación V1.3 |
| `⚠️ SUPUESTO` | Inferencia del analista no confirmada explícitamente por el cliente; validar antes de implementar si es crítica |

### 2.3 Nomenclatura (alineada con el modelo de dominio)

| Elemento | Convención | Ejemplo |
|---|---|---|
| Clase | PascalCase, singular | `OrdenDeTrabajo`, `ItemCotizacion` |
| Atributo | camelCase | `fechaVtoOferta`, `estaDemorado` |
| Método / evento | camelCase con `()` | `adjudicar()`, `marcarDemorado()` |
| Estado | PascalCase compacto (como en los diagramas) | `EnCotizacion`, `EnConstruccion` |
| Caso de uso | Frase verbal en infinitivo | `Registrar Orden de Compra` |

### 2.4 Abreviaturas de actores

`JT` Jefe de Taller · `ERP` Encargado de Recepción · `ER` Encargado de Reportes · `EC` Encargado de Cotización · `AT` Administrativo Técnico · `AS` Administrador del Sistema · `US` Usuario (genérico) · `SC` Servidor de Correo · `SM` Servidor de Mensajería · `T` Temporizador.

---

## 3. Historial

| Versión | Fecha | Responsable | Cambios |
|---|---|---|---|
| DOM 1.0 | 15/10/2026 | M. Castro | Primera versión en Markdown. Hace referencia a la documentación V1.1 (ERS, Casos de Uso y Modelo de Dominio). |
| DOM 2.0 | 20/11/2026 | M. Castro | Actualización a la documentación V1.3: reglas RN45 a RN48 y RN43 deprecada; casos de uso CU-14.1 a CU-14.3, CU-62 y CU-63; máquina de estados de la solicitud; identidad de la pieza y `Documento`; costos de lote y por unidad; niveles de información de RN42. Se quitan las marcas de decisiones D-01 a D-05, ya incorporadas en la V1.3. |
| DOM 2.1 | 03/12/2026 | M. Castro | Decisiones de la revisión de las historias del sprint 3: código de fábrica y código interno de 4 dígitos (RN01, RN06); condición de pago única en texto por fábrica, sugerida y obligatoria en la cotización (RN02, CU-14.3); documentación opcional y fecha de solicitud no futura, alta de fábrica y encargado desde la solicitud y baja de fábrica en cascada (RN03, CU-13, CU-61); valor del dólar desde una API externa y validez en días hábiles sin feriados (RN04, RN29, RNF15, CU-14); separación del historial del registro del ítem (CU-14.1); porcentajes y seña con dos decimales (RN26, RN27); contraseña con al menos un número (RNF08); filtros, orden, detalle y actor ERP de Consultar Cotizaciones (RF09.2, CU-15). Historias del sprint 3 en `historias-de-usuario/sprint3`. |
