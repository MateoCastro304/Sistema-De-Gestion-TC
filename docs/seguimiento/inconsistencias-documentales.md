# Inconsistencias documentales

Diferencias entre documentos, o entre un documento y el código, que todavía no se resolvieron. Se registran sin resolverlas: cada documento conserva su formulación hasta que el equipo decida cuál es la vigente. Cuando una se resuelve, se borra de acá; la historia queda en git. Los números no se reutilizan.

## Resumen

| # | Inconsistencia | Estado |
|---|---|---|
| DOC-01 | Estados de los ADR: encabezado frente al texto de la decisión | Abierta |
| DOC-02 | Frecuencia de respaldos: RNF14 frente a ADR-009 | Abierta |
| DOC-03 | Formato del informe de cotización: RN30 frente a ADR-004 | Abierta |
| DOC-04 | Referencias a reglas en ADR-008 | Abierta |
| DOC-05 | Roles y accesos de ADR-005 y de la arquitectura frente al dominio | Abierta |
| DOC-07 | Tipos por proveedor: modelo de dominio frente al prototipo | Abierta |
| DOC-08 | Decisiones `D-xx` sin catálogo y con identificadores repetidos | Abierta |
| DOC-09 | Archivos citados que no existen en el repositorio | Abierta |
| DOC-13 | Política de contraseña: RNF08 frente a `POST /users` | Decidida en el contrato (D-56) |
| DOC-14 | Unidad del material: HU-14.1 y RN14 frente al prototipo V3.1 | Decidida en el contrato (D-62) |
| DOC-15 | Estado `PteCotizacion` en la funcionalidad de cotizaciones | Abierta |
| DOC-16 | Desglose de costos para el Encargado de Recepción: prototipo frente a RN42 y CU-14.1 | Decidida en el contrato (D-65) |
| DOC-17 | Email del encargado: prototipo frente a HU-01 | Abierta |
| DOC-18 | Fábricas: HU-58 y HU-61 frente al prototipo V3.1 | Decidida en el contrato (D-68, D-69, D-96) |
| DOC-19 | Presentaciones del material: modelo de dominio frente al prototipo V3.1 | Definida en la V1.5 (RN13, RN50): lista cerrada; se implementa con la calculadora (DOC-68) |
| DOC-20 | Alta de proveedores por el Jefe de Taller: matriz de permisos frente a lo implementado | Decidida en el contrato V5 (D-137): el JT lee y registra proveedores |
| DOC-21 | Formatos de la documentación: HU-13, CU-13 y RNF17 frente al flujo de vistas previas | Decidida en el contrato (D-59) |
| DOC-23 | Foto de la pieza sin plano: HU-14.1 y CU-14.1 frente al prototipo V3.2 | Abierta (punto abierto P-02 del contrato) |
| DOC-24 | Dueño de la tabla `part`: ADR-015 frente a ADR-014 y el código | Abierta |
| DOC-25 | Modelo de sesión y RBAC: ADR-005 frente al código y el contrato | Abierta |
| DOC-26 | Fuente de verdad del contrato de la API: `CONTRIBUTING.MD` frente a `CLAUDE.md` | Abierta |
| DOC-27 | Patrón de nombres de rama: `CONTRIBUTING.MD` frente a `CLAUDE.md` | Abierta |
| DOC-28 | Proceso de PR: `CONTRIBUTING.MD` frente a ADR-010 | Abierta |
| DOC-29 | Estado de `identity` y módulos citados: ADR-014 frente al código | Abierta |
| DOC-30 | Decisiones pendientes ya resueltas en el código: DA-04 y DA-07 de `backend.md` | Abierta |
| DOC-31 | Dos matrices de permisos en el dominio | Abierta |
| DOC-32 | Variables de entorno de seguridad fuera de los `.env.example` | Abierta |
| DOC-33 | Links rotos en `docs/dominio/` | Abierta |
| DOC-34 | Comandos, rutas y referencias viejos en ADR-010, ADR-012, `CONTRIBUTING.MD`, la plantilla de PR y la suite de integración | Abierta |
| DOC-35 | Stack del `CLAUDE.md` frente a lo implementado | Abierta |
| DOC-36 | `factory.code` en las solicitudes de cotización: contrato frente a la base sin la columna | Resuelta (07/12/2026) con el fix de fábricas |
| DOC-37 | Alta de solicitudes y su documentación: tipos de `factoryId` y `managerId` y mensajes de error sin definir en el contrato | Tipos: resuelta en el contrato (actualización documental del 21/12/2026): el alta acepta el entero o el entero como texto, D-79. Mensajes: sin definir en el contrato |
| DOC-38 | Confirmación de una subida: el contrato encola los derivados y la implementación no | Abierta: pendiente en DTC-245 y del ADR de P-09; fuera de HU-13 |
| DOC-39 | Otras diferencias de HU-13 con el contrato y las reglas | Abierta: a–d decididas, pendientes en la documentación normativa; e–f sin decisión |
| DOC-40 | Número de la solicitud antes de registrarla: prototipo frente al contrato | Abierta |
| DOC-41 | Consulta de órdenes de trabajo: las dos matrices de permisos frente a DTC-7 y el prototipo V4.0 | Resuelta (30/12/2026): las dos matrices suman el ERP |
| DOC-42 | Estados en que se genera el informe: RN31 frente a DTC-8 y el prototipo V4.0 | Decidida en el contrato (D-108) |
| DOC-43 | Número de la orden de compra informal: RN33 frente al prototipo V4.0 | Decidida en el contrato (D-111) |
| DOC-44 | Forma del desvío de costo: RN40 frente al prototipo V4.0 | Decidida en el contrato V5 (D-143): importe y porcentaje |
| DOC-45 | Columnas de la consulta de cotizaciones: DTC-3 frente al prototipo V4.0 | Decidida en el contrato (D-120) |
| DOC-46 | Archivos para el Jefe de Taller: D-88 del contrato V3 frente a `07-matriz-rbac.md` | Decidida en el contrato (D-110) |
| DOC-47 | Hoja de ruta desde el historial de la pieza: DTC-4 frente al prototipo V4.0 | Decidida en el contrato (D-104) y completada en el V5 (D-139): el EC lee la hoja de ruta |
| DOC-48 | «Modificar» la solicitud: DTC-252 frente al alcance del Sprint 4 y el prototipo V4.0 | Decidida en el contrato (D-119) |
| DOC-49 | Información económica de la orden de trabajo: `07-matriz-rbac.md` §2.2 frente al prototipo V4.0 | Decidida en el contrato (D-115) |
| DOC-51 | Historial de un borrador eliminado: RN49 frente a D-126 | Decidida en el contrato (D-126) |
| DOC-52 | Archivos para el Jefe de Taller: DTC-245 en Jira frente al contrato V4 | Abierta |
| DOC-53 | Huecos del contrato V4 en los componentes de conjunto (DTC-230, CU-14.2) | Abierta: los mocks del front y el backend siguen una propuesta decidida por el desarrollador (17/12/2026) |
| DOC-54 | Un archivo de una sola pieza frente a los componentes de un conjunto: D-94 y RN47 frente a HU-14.2 | Decidida por el desarrollador (18/12/2026), pendiente en la normativa |
| DOC-55 | Tipos de archivo que lee el Jefe de Taller: D-110 y D-123 frente a la decisión del desarrollador | Decidida por el desarrollador (18/12/2026), pendiente en el contrato |
| DOC-56 | SLDPRT: el contrato y la task frente a ADR-017 | Resuelta (23/12/2026): el contrato, DTC-245 y Jira sacan SLDPRT de la conversión |
| DOC-57 | `files` con endpoints HTTP propios: ADR-014 frente al contrato y a DTC-245 | Decidida por el desarrollador (22/12/2026), pendiente en ADR-014 |
| DOC-58 | Textos del contrato sobre `INVALID_PATH_PARAMETER`, la confirmación con la solicitud cerrada y el orden de los chequeos | Decididas por el desarrollador (18/12/2026), pendientes en el contrato |
| DOC-59 | Red del conversor: la task y ADR-017 frente a lo implementado | Resuelta (23/12/2026): task, ADR-017 y Jira |
| DOC-60 | Memoria del conversor: la task, ADR-017 y ADR-026 frente a lo implementado | Resuelta (23/12/2026) en la normativa y en Jira; falta que DevOps confirme la instancia |
| DOC-61 | Miniatura de los modelos 3D grandes: la task frente a la decisión del desarrollador | Resuelta (23/12/2026): contrato (D-129), task, DTC-245 y Jira |
| DOC-62 | Salida de red del conversor: la task y ADR-017 frente a lo implementado | Abierta: pendiente de DevOps |
| DOC-63 | Quién firma las URL del conversor: la task se contradice | Resuelta (23/12/2026): task y Jira |
| DOC-64 | Jobs de la CI: ADR-010 frente al workflow | Resuelta (23/12/2026): ADR-010 |
| DOC-65 | Herramientas del conversor: ADR-026 frente a lo implementado | Resuelta (23/12/2026): ADR-026, que sigue en estado Propuesta |
| DOC-66 | Huecos del contrato V4 en el historial de la pieza (DTC-4, CU-16) | Decidida en el contrato V5 (D-150) |
| DOC-67 | Descuentos en el informe de cotización: RN42 frente a RN30 | Decidida por el desarrollador (26/12/2026): se sigue RN30 y el contrato |
| DOC-68 | Calculadora de material (CU-69): V1.5 frente al prototipo V5.0 | Decidida (30/12/2026): queda definida, sin sprint asignado (DTC-293) |
| DOC-69 | Importes para el Jefe de Taller en el detalle de la orden: RN42 y DTC-294 frente a DTC-7 y el prototipo V5.0 | Decidida en el contrato V5 (D-136): el JT no ve importes en el detalle hasta DTC-294 |
| DOC-70 | Material utilizado: CU-30 frente a la hoja de ruta impresa del prototipo V5.0 | Abierta (punto abierto P-20 del contrato V5) |
| DOC-71 | Cantidad realizada menor a la pedida: CU-30 frente a RN41 y CU-31 | Abierta (punto abierto P-19 del contrato V5): por ahora el tope es la cantidad pedida |
| DOC-72 | Compra adicional en Pendiente de compra de material: CU-25 frente al prototipo V5.0 | Decidida en el contrato V5 (D-134): los cuatro estados anteriores a Finalizado |
| DOC-73 | «Eliminar» y «dar de baja»: prototipo V5.0 frente a los casos de uso | Abierta |
| DOC-74 | Pintura y repuestos utilizados: HU-30, CU-30 y RN40 frente al prototipo V5.0 | Decidida en el contrato V5 (D-140) |
| DOC-75 | HU-30 usa el costo real de las contrataciones, pero CU-63 no está en el Sprint 5 | Abierta (punto abierto P-18 del contrato V5) |
| DOC-76 | Descripción del rol Jefe de Taller: prototipo V5.0 frente a RN42 | Abierta |
| DOC-77 | Dólar para valorizar un proceso no cotizado: CU-30 (A9) frente a RNF11 y el prototipo V5.0 | Decidida en el contrato V5 (D-142), pendiente en CU-30 |

> Las «decididas en el contrato» tienen una decisión del [contrato vigente](../api-contract/), pero los documentos de origen (historias, reglas, prototipo) todavía dicen otra cosa. Se borran cuando esos documentos se alinean.

---

## Estados de los ADR

### DOC-01 · Estados de los ADR

ADR-001, ADR-003, ADR-005 y ADR-006 tienen estado **Decisión pendiente**; ADR-002 y ADR-004, **Recomendado** (pendiente de confirmación); ADR-009, **Pendiente de aprobación**; ADR-011, ADR-012, ADR-013, ADR-014 y ADR-016, **Propuesta**. Sin embargo, el apartado «Decisión» de ADR-001, 003 y 006 dice «La decisión final es adoptar…», y los demás formulan la elección como adoptada. Varios describen lo que el código ya implementa.

**A resolver:** confirmar el estado de cada ADR y alinear encabezado y texto (AUD-37).

## Requisitos y ADR

### DOC-02 · Frecuencia de respaldos

[RNF14](../dominio/03-requerimientos.md#rnf14--confiabilidad--backups-y-recuperación) exige respaldo automático **diario** de la base y los adjuntos, conservando **≥ 15 copias** (RPO ≤ 24 h). [ADR-009](../decisiones/009-deploy-infrastructure.md) propone una **frecuencia semanal** de respaldos. El backup de desarrollo (`backup` en `docker-compose.dev.yaml`) ya es diario.

### DOC-03 · Formato del informe de cotización

[RN30](../dominio/02-reglas-de-negocio.md#rn30--formato-y-contenido-del-informe-de-cotización) establece que el informe se emite en el **formato propio de Tornería Castro**, cualquiera sea el formato que pida el cliente. [ADR-004](../decisiones/004-generate-pdf.md) parte de que **cada cliente puede tener un formato específico** y prevé plantillas por formato de cliente.

### DOC-04 · Referencias a reglas en ADR-008

[ADR-008](../decisiones/008-whatsapp-integration.md) liga la vigencia de la oferta al envío mediante «RN-06», pero en el [catálogo de reglas](../dominio/02-reglas-de-negocio.md) RN06 es «Identificación y documentación de la pieza»; la validez de la oferta está en RN29. Además, ADR-007 y ADR-008 citan los casos de uso como `UC-xx` y ADR-008 las reglas como `RN-xx`, distinto de `CU-xx` y `RNxx` del dominio.

## Roles y permisos

### DOC-05 · Roles y accesos de ADR-005 y de la arquitectura

- [ADR-005](../decisiones/005-autentication.md) menciona **7 roles** y su tabla de autorización incluye el rol `A`; el [catálogo de actores](../dominio/04-actores-y-casos-de-uso.md#11-catálogo) define seis roles (JT, ERP, ER, EC, AT, AS). La [arquitectura](../arquitectura/overview.md) también incluye `A` entre el personal administrativo.
- La tabla de ADR-005 asigna accesos distintos de las matrices del dominio (por ejemplo, Cotizaciones a AT y AS, y Reportes a AT y AS). Las asignaciones de referencia del dominio están en la [Matriz de permisos](../dominio/Matriz%20de%20permisos.md) y la [matriz RBAC](../dominio/07-matriz-rbac.md).

Relacionada con DOC-25 (modelo de sesión de ADR-005) y DOC-31 (dos matrices).

## Modelo y prototipo

### DOC-07 · Tipos por proveedor

El [modelo de dominio](../dominio/05-modelo-de-dominio.md) asocia cada proveedor con **un** `TipoProveedor` (`Proveedor --> "1" TipoProveedor`), y lo implementado admite uno. El prototipo admite **varios tipos** por proveedor. El [contrato vigente](../api-contract/) lo deja como punto abierto (P-05), pero dice que el modelo de dominio también admite varios, lo que no coincide con el modelo.

## Trazabilidad

### DOC-08 · Decisiones `D-xx`

El dominio marca textos modificados con `🔁 D-01`, `🔁 D-02` y `🔁 D-03` ([convenciones, §2.2](../dominio/00-indice-y-convenciones.md#22-marcas-en-el-texto)), pero no existe un catálogo de esas decisiones: [02-reglas-de-negocio.md](../dominio/02-reglas-de-negocio.md) remitía a un «§4» de `00-indice-y-convenciones.md` que no existe. Además, [pendientes actuales](pendientes-actuales.md) usa `D-02` y `D-03` para decisiones de proceso distintas (merge de PR y promoción a `main`), y el contrato usa `D-nn` para sus propias decisiones. El [backlog DevOps](devops/backlog-devops.md) usa a su vez identificadores `I-xx` (`I-02`, `I-04`, `I-05`) del `pendientes-sprint-1.md` ausente.

### DOC-09 · Archivos citados que no existen

| Archivo citado | Dónde se cita |
|---|---|
| `docs/pendientes-sprint-1.md` | [Pendientes actuales](pendientes-actuales.md) (líneas 3 y 166) y un ítem descartado del [backlog DevOps](devops/backlog-devops.md#6-documentación) |
| `docs/decisiones-clientes-fabricas.md` | Comentarios en `backend/prisma/schema.prisma` y en dos archivos de `frontend/src/features/catalogs/customers/` (detalle en [pendientes actuales](pendientes-actuales.md), línea 174) y un ítem descartado del backlog DevOps |
| `docs/inconsistencias-clientes-fabricas.md` | Un ítem descartado del [backlog DevOps](devops/backlog-devops.md#6-documentación) |
| Fuentes V1.1 (ERS, Casos de Uso, Modelo de Dominio y diagramas `.png`) | [Historial de `00-indice-y-convenciones.md`](../dominio/00-indice-y-convenciones.md) y [contexto del prototipo](../prototipo/fuente/CONTEXTO.md) (en `uploads/`) |
| `docs/Supuestos Sprint 3.md` «del proyecto de diseño» | [LEEME del prototipo](../prototipo/LEEME.md), línea 19 |
| `Castro Tornería - Prototipo (un solo archivo).html` (hoy hay `… V3.html`, `… V3.1.html` y `… 3.2.html`) | [LEEME del prototipo](../prototipo/LEEME.md), línea 5 |

## Sprint 3 (contrato V3)

Detectadas al escribir [API_CONTRACT_SPRINT_3.md](../api-contract/API_CONTRACT_SPRINT_3.md) (05/12/2026). Las marcadas «decidida» tienen una decisión del contrato; los documentos de origen no se modificaron.

### DOC-13 · Política de contraseña

[RNF08](../dominio/03-requerimientos.md) pide contraseñas de «mínimo 8 caracteres y al menos un número»; el contrato del Sprint 2 (`POST /users`) pide solo 8 caracteres. HU-54 (CA-3.4) sigue a RNF08. El contrato V3 aplica la regla completa al cambio de contraseña y deja `POST /users` como está (D-56).

### DOC-14 · Unidad del material

[HU-14.1](../dominio/historias-de-usuario/sprint3/hu-14.1-registrar-item-de-cotizacion.md) (escenario 17) y [RN14](../dominio/02-reglas-de-negocio.md) deducen la unidad de la presentación (metro solo para caño o cilindro hueco). El prototipo V3.1 tiene la presentación como texto libre y un selector «Unidad de medida» que elige el Encargado de Cotización. El contrato sigue al prototipo (D-62).

### DOC-15 · Estado `PteCotizacion`

[Solicitudes y cotizaciones](../funcionalidades/cotizaciones.md) dice que al registrar la solicitud «se crea la cotización asociada en `PteCotizacion`» y menciona ese estado en el ciclo de vida. [HU-13](../dominio/historias-de-usuario/sprint3/hu-13-registrar-solicitud-de-cotizacion.md) (escenario 1), [RN45](../dominio/02-reglas-de-negocio.md) y la [máquina de estados](../dominio/06-maquinas-de-estado.md) dicen que al registrar la solicitud no se crea ninguna cotización, y `PteCotizacion` no es un estado.

### DOC-16 · Desglose de costos para el Encargado de Recepción

El prototipo V3.1 muestra el desglose de costos de cada ítem (proveedores, horas, costo hora) a cualquiera que abra el detalle de una cotización, incluido el ERP. [CU-14.1](../dominio/04-actores-y-casos-de-uso.md) (observaciones) lo limita a los roles con acceso a la información comercial reservada (RN42, nivel c), y la [matriz RBAC](../dominio/07-matriz-rbac.md) §2 asigna ese nivel al ERP «según su operación», como supuesto. Además, RN42 ubica la condición de pago y la seña tanto en el nivel (a) como en el (c). El contrato no le envía el desglose al ERP (D-65).

### DOC-17 · Email del encargado

El prototipo exige el email del encargado; [HU-01](../dominio/historias-de-usuario/sprint1/hu-01-registrar-encargado.md) (escenario 3) y lo implementado piden email o teléfono. El contrato sigue lo implementado y lo deja como punto abierto (P-04).

### DOC-18 · Fábricas

[HU-58](../dominio/historias-de-usuario/sprint1/hu-58-registrar-fabrica.md) pide «al menos una forma de pago»; [HU-61](../dominio/historias-de-usuario/sprint1/hu-61-registrar-baja-de-fabrica.md) bloquea la baja con cotizaciones vigentes u órdenes de trabajo, pide un motivo y permite reactivar. El prototipo V3.1 tiene una condición de pago de texto opcional, CUIT opcional y modificable, baja en cascada sin motivo ni bloqueo y sin reactivación. Lo implementado tiene el CUIT inmutable. El contrato sigue al prototipo a través del [fix de fábricas](../dominio/historias-de-usuario/sprint3/fix-fabricas-codigo-condicion-de-pago-y-baja.md) (D-68). El 07/12/2026 el equipo decidió además: la baja lleva un motivo opcional y se bloquea con cotizaciones sin estado final (el bloqueo por órdenes de trabajo queda para cuando existan), la baja de la fábrica es `DELETE /factories/{id}`, y la fábrica se reactiva al registrarla de nuevo con su CUIT, con los encargados que se dieron de baja con ella (D-69, D-96). La lectura de fábricas para el EC (matrices de permisos y CU-60) pasa a coincidir con el contrato (D-67).

### DOC-19 · Presentaciones del material

El [modelo de dominio](../dominio/05-modelo-de-dominio.md) (§1.1) define las presentaciones como valores parametrizables (cilindro sólido, hexágono sólido, planchuela, caño, cilindro hueco…) y RNF15 pide administrarlas. El prototipo V3.1 las carga como texto libre (y conserva una lista `PRESENT` distinta que ya no usa).

### DOC-20 · Alta de proveedores por el Jefe de Taller

La [matriz de permisos](../dominio/Matriz%20de%20permisos.md) da al JT el alta de proveedores (CU-33); lo implementado, y el contrato, solo la permiten a AT y EC (P-08).

### DOC-21 · Formatos de la documentación

[HU-13](../dominio/historias-de-usuario/sprint3/hu-13-registrar-solicitud-de-cotizacion.md) («Tipos de documentación admitida»), [CU-13](../dominio/04-actores-y-casos-de-uso.md) (observaciones) y [RNF17](../dominio/03-requerimientos.md) admiten planos en PDF o AutoCAD y diseños 3D en STEP, STP o SLDPRT; el prototipo V3.2 acepta al subir solo PDF y DWG en planos y STEP, STP y SLDPRT en 3D. El flujo de vistas previas definido por el equipo (05/12/2026) suma DXF, IGES, STL y OBJ. El contrato sigue al flujo (D-59).

### DOC-23 · Foto de la pieza sin plano

[HU-14.1](../dominio/historias-de-usuario/sprint3/hu-14.1-registrar-item-de-cotizacion.md) (escenario 11) y [CU-14.1](../dominio/04-actores-y-casos-de-uso.md) (A3) muestran la foto de las piezas sin plano para elegirlas. El prototipo V3.2 la muestra solo si la pieza tiene una. El contrato no le da foto a la pieza y deja el origen como punto abierto (P-02, D-63): la pantalla muestra la tarjeta sin imagen hasta que se defina.

## Solicitudes de cotización (HU-13)

Registradas como DOC-23 a DOC-26 en la rama de HU-13 y renumeradas al integrarla con `develop`, que ya usaba esos números.

### DOC-36 · Código de fábrica en las solicitudes de cotización

El [contrato del Sprint 3](../api-contract/API_CONTRACT_SPRINT_3.md) (§3.11) devuelve `factory.code` y `factory.paymentTerms` en las solicitudes, y la base no tenía la columna `code`.

> **Resuelta el 07/12/2026.** El [fix de fábricas](../dominio/historias-de-usuario/sprint3/fix-fabricas-codigo-condicion-de-pago-y-baja.md) agregó `code`, obligatorio y único, y `paymentTerms` (que sigue en la columna `pay_method`, limitado a 200 caracteres por el dominio). `FindRequester` devuelve los dos. El CUIT pasó a ser opcional: en la solicitud, `factory.cuit` puede ser `null`.

### DOC-37 · Tipos y mensajes de error del alta de solicitudes

**Tipos.** El [contrato del Sprint 3](../api-contract/API_CONTRACT_SPRINT_3.md) declara `factoryId` y `managerId` como `Integer` en el cuerpo de `POST /quotation-requests` (tabla y ejemplo), mientras que las respuestas y D-79 los definen como texto. La implementación acepta el entero y el entero como texto (D-79), y un cuerpo con números, como el del ejemplo, es válido. **Resuelto (actualización documental del 21/12/2026):** la tabla del contrato declara `Integer | String`; las respuestas siguen devolviendo texto.

**Mensajes.** El contrato no define el mensaje de `details` para estos casos, y la implementación usa los siguientes:

| Caso | `field` | Mensaje implementado |
| --- | --- | --- |
| `factoryId` ausente o mal formado, o `managerId` mal formado. Los dos se validan juntos y ningún `details` lleva `field` `factoryId`; el contrato solo define este texto para «Falta el encargado» | `managerId` | «Elegí el encargado cliente solicitante» |
| Alta: `requestDate`, `customerReference`, `description` o `assigneeId` con un tipo que no corresponde | el del dato | «Valor inválido» |
| Alta: `requestDate` que no es una fecha `AAAA-MM-DD` válida, `customerReference` de más de 60 o `description` de más de 1000 caracteres | el del dato | «Valor inválido» |
| Pedido de subida: falta `type`, `fileName`, `mimeType` o `sizeBytes` (ausente o `null`; en `type`, `mimeType` y `sizeBytes`, también vacío) | el del dato | «Ingresá el dato» |
| Pedido de subida: `type`, `fileName`, `mimeType` o `sizeBytes` presente pero inválido (otro tipo, grupo desconocido, `mimeType` de más de 100 caracteres o tamaño no entero) | el del dato | «Valor inválido» |
| Pedido de subida: `fileName` vacío o de más de 255 caracteres; `sizeBytes` igual o menor que 0 | el del dato | «Valor inválido» |
| `page` o `limit` fuera de rango en el listado | el del parámetro | «Debe ser un número entero…», con el rango |
| `search` de más de 120 caracteres | `search` | «Valor inválido» |
| Formato no permitido en `REQUEST_PDF`, `PATTERN_PHOTO` o `MODEL_3D` (el contrato solo da el ejemplo de un plano) | `fileName` | «El archivo «{fileName}» no tiene un formato permitido.», seguido de los formatos del grupo. Provisorio hasta su aprobación |

**Propuesta:** corregir los tipos en el contrato y decidir si esos mensajes se incorporan.

### DOC-38 · Encolado de los derivados al confirmar una subida

El [contrato del Sprint 3](../api-contract/API_CONTRACT_SPRINT_3.md) (§3.15) dice que `POST …/documents/{fileId}/confirm` encola la generación de los derivados y que confirmar dos veces no encola dos tareas. **Confirmar un archivo no encola la generación de derivados**: no hay cola ni worker, y un archivo confirmado queda en `PROCESSING`, sin miniatura ni vista previa. La confirmación en sí está implementada.

La cola, el worker y los conversores son infraestructura nueva y requieren un ADR antes de implementarse (P-09). **Esta funcionalidad no se implementa en HU-13.**

La [tarea de archivos y previsualizaciones](../dominio/historias-de-usuario/sprint3/task-archivos-y-previsualizaciones.md) (DTC-245) incluye «Confirmar la subida y encolar el procesamiento»: el encolado queda pendiente ahí, condicionado al ADR de P-09.

### DOC-39 · Otras diferencias de HU-13 con el contrato y las reglas

**Decididas por el desarrollador, pendientes de reflejar en la documentación normativa:**

| | Diferencia |
| --- | --- |
| a | El alta responde `404 FACTORY_NOT_FOUND`; el [contrato del Sprint 3](../api-contract/API_CONTRACT_SPRINT_3.md) no lo lista para ese endpoint |
| b | En el alta y en el pedido de subida, el contenido se valida antes del 404, y antes del 422 en el alta o del 409 en la subida; el 403 sale antes que el 400 de forma. Difiere de la regla general de la [arquitectura](../arquitectura/backend.md#modelo-de-errores); el contrato no fija este orden |
| c | Un `REQUEST_PDF` pendiente con la URL vencida y sin contenido válido se reemplaza; el contrato solo menciona el rechazo del segundo PDF |
| d | Las 24 horas son el criterio de limpieza, no un vencimiento: mientras el registro y el original existan, se puede confirmar. El contrato no lo aclara |

**Pendientes, sin decisión:**

| | Asunto |
| --- | --- |
| e | El error 500 dice «Unexpected error.» y el contrato muestra «Ocurrió un error inesperado.». Es del filtro global, anterior a HU-13 |
| f | Al reemplazar un `REQUEST_PDF` pendiente, el anterior se borra antes de dar de alta el nuevo: si el alta falla, o si otro pedido gana el lugar, el borrado ya ocurrió |

### DOC-40 · Número de la solicitud antes de registrarla

El prototipo V3.2 muestra el número de la solicitud (COT-n) en el formulario y en la confirmación, antes de registrarla. En el contrato el número lo asigna el backend al crearla y llega en la respuesta de `POST /quotation-requests`. El frontend (HU-13) no lo muestra hasta registrar y lo informa en el aviso "Solicitud registrada correctamente. Número: COT-n.".

## Auditoría DevOps (08/12/2026)

Detectadas en la [auditoría DevOps](devops/auditoria-devops.md) (Anexo F.5 y AUD-19) y verificadas contra el repositorio al corregir la documentación descriptiva. Los documentos normativos citados no se modificaron.

### DOC-24 · Dueño de la tabla `part`

[ADR-015](../decisiones/015-archivos-de-cotizacion.md) (línea 36) llama a `part` «una tabla de `quoting`». [ADR-014](../decisiones/014-subsistemas.md) (línea 51) la asigna a `customers`, y el código la tiene en ese subsistema.

**A resolver:** corregir ADR-015 (AUD-37).

### DOC-25 · Modelo de sesión y RBAC

[ADR-005](../decisiones/005-autentication.md) propone JWT «sin estado en el servidor» (línea 20) y «RBAC basado en roles (no permisos granulares)» (línea 54), y habla de 7 roles (línea 11). El código y el [contrato vigente](../api-contract/) (§4) usan sesiones de servidor (`user_session`), refresh token rotativo y permisos por rol (`permission`, `role_permission`), con seis roles.

**A resolver:** reemplazar ADR-005 por un ADR que registre lo implementado (AUD-37, AUD-38). Relacionada con DOC-05.

### DOC-26 · Fuente de verdad del contrato de la API

[CONTRIBUTING.MD](../CONTRIBUTING.MD) (línea 70) dice que «el contrato OpenAPI es la fuente de verdad», y [backend/test/README.md](../../backend/test/README.md) (líneas 12 y 59) escribe las pruebas contra el OpenAPI. `.claude/CLAUDE.md` y `.claude/rules/docs.md` dicen que manda el contrato Markdown vigente (`API_CONTRACT_SPRINT_<n>.md`) y que el OpenAPI no se consulta.

**A resolver:** decisión del equipo, con ADR (AUD-39). Mientras tanto, la documentación descriptiva enlaza a los dos sin decir cuál manda.

### DOC-27 · Patrón de nombres de rama

[CONTRIBUTING.MD](../CONTRIBUTING.MD) (línea 14) define `<type>/-<short-description>`, con un guion de más. `.claude/CLAUDE.md` define `feature/DTC-<xx>-<slug-en-inglés>-<frontend|backend>` para las HU.

**A resolver:** un solo patrón, en `CONTRIBUTING.MD`, que cubra las HU y el trabajo sin HU (documentación, CI, infraestructura).

### DOC-28 · Proceso de PR

[CONTRIBUTING.MD](../CONTRIBUTING.MD) (líneas 51-56) pide PR con revisión «al subir cambios a main». [ADR-010](../decisiones/010-continuous-integration.md) (línea 15) establece que `develop` recibe pushes directos, sin PR. `CONTRIBUTING.MD` no menciona `develop`.

**A resolver:** describir en `CONTRIBUTING.MD` el flujo `develop` → `main` que fija ADR-010, o cambiar el ADR.

### DOC-29 · Estado de `identity` y módulos citados en ADR-014

[ADR-014](../decisiones/014-subsistemas.md) (línea 32) marca `identity` como «Contratado en el Sprint 2, sin implementar»; [backend.md](../arquitectura/backend.md#subsistemas) dice «Contratado en el Sprint 2». El subsistema está implementado (`backend/src/subsystems/identity/`: sesión, usuarios, roles y empleados). Además, ADR-014 (líneas 18 y 73) discute una tabla de módulos de la [visión general de arquitectura](../arquitectura/overview.md) que ya no existe: esa visión remite ahora a la tabla de subsistemas de `backend.md`.

**A resolver:** actualizar ADR-014 (AUD-37) y la fila de `backend.md`.

### DOC-30 · Decisiones pendientes ya resueltas en el código

[backend.md](../arquitectura/backend.md#decisiones-pendientes) lista como pendientes DA-04 (dónde viven los guards y cómo se verifica la sesión) y DA-07 (reforzar ESLint contra imports entre subsistemas). El código ya tiene los guards de sesión y `PermissionsGuard` en `identity`, y las fronteras entre subsistemas las controla `.claude/hooks/fronteras.mjs`.

**A resolver:** confirmar si las dos decisiones están cerradas y, si lo están, registrarlas (en `backend.md` o en un ADR) y quitarlas de pendientes. No se actualizaron de paso porque `.claude/rules/docs.md` lo prohíbe para las decisiones que enuncian estos documentos.

### DOC-31 · Dos matrices de permisos

[07-matriz-rbac.md](../dominio/07-matriz-rbac.md) y [Matriz de permisos.md](../dominio/Matriz%20de%20permisos.md) describen los mismos permisos. Ya divergieron una vez (CU-55 y CU-56), y se resolvió a favor de la segunda.

**A resolver:** una sola matriz; la otra se elimina o pasa a ser una vista derivada.

### DOC-32 · Variables de entorno de seguridad

[CONTRIBUTING.MD](../CONTRIBUTING.MD) (línea 62) exige que toda variable nueva figure en los `.env.example`. `backend/src/config/env.validation.ts` valida `TRUST_PROXY`, `COOKIE_*`, `SESSION_INACTIVITY_TTL`, `BCRYPT_COST` y `LOGIN_LOCK_*`, que no están en `infrastructure/docker/.env.example` ni en `backend/.env.example`.

**A resolver:** agregarlas a los ejemplos y documentarlas (AUD-04).

### DOC-33 · Links rotos en `docs/dominio/`

26 links relativos de `docs/dominio/` apuntan a archivos que no existen (verificado el 08/12/2026):

- [08-glosario.md](../dominio/08-glosario.md): 24. Se movió de `docs/` a `docs/dominio/` sin ajustar las rutas: los links a `dominio/<archivo>.md` tienen que perder el prefijo `dominio/`, y `conceptos-transversales/` pasa a ser `../conceptos-transversales/`.
- [00-indice-y-convenciones.md](../dominio/00-indice-y-convenciones.md) (línea 12) y [01-introduccion-alcance.md](../dominio/01-introduccion-alcance.md) (línea 116): `../glosario.md` pasa a ser `08-glosario.md`.

**A resolver:** corregir las rutas. Es un cambio mecánico, sin efecto sobre las reglas, pero `docs/dominio/` es normativo y necesita autorización.

### DOC-34 · Comandos, rutas y referencias viejos

| Dónde | Qué dice | Realidad |
| --- | --- | --- |
| [ADR-010](../decisiones/010-continuous-integration.md), líneas 69 y 97 | `make test-int` | El target es `make backend-test-int` |
| [pendientes-actuales.md](pendientes-actuales.md), línea 54 | `make test-int` y `make test-api` | `make backend-test-int`; `test-api` no existe |
| [ADR-010](../decisiones/010-continuous-integration.md), línea 34 | `docs/openapi/openapi.yaml` | `docs/api-contract/openapi/openapi.yaml` |
| [CONTRIBUTING.MD](../CONTRIBUTING.MD), línea 70 | `openapi/` | `docs/api-contract/openapi/` (ver también DOC-26) |
| `.github/PULL_REQUEST_TEMPLATE.md`, línea 13 | `docs/openapi/` | `docs/api-contract/openapi/` |
| [backend/test/README.md](../../backend/test/README.md), línea 12 | `docs/openapi/` | `docs/api-contract/openapi/` |
| [ADR-012](../decisiones/012-frontend-e2e-tests.md), línea 46 | «Diferencia con las guías de testing: no contemplan esta suite y prevén Vitest», con un link a DOC-06 | Esas guías se eliminaron el 22/10/2026 y DOC-06 se cerró: el punto y su link sobran |

**A resolver:** corregir las rutas, los nombres de los targets y el punto de ADR-012 (AUD-19, ítems 15 y 16).

### DOC-35 · Stack del `CLAUDE.md`

`.claude/CLAUDE.md` (líneas 3-5) presenta como parte del sistema un «servicio auxiliar de PDF en Python» y S3. No hay ningún archivo Python en el repositorio, y el almacenamiento solo existe en desarrollo (SeaweedFS). Los dos están planificados ([ADR-004](../decisiones/004-generate-pdf.md), [ADR-009](../decisiones/009-deploy-infrastructure.md)).

**A resolver:** marcarlos como planificados en el `CLAUDE.md` (AUD-19, ítem 18).

## Sprint 4 (contrato V4)

Detectadas al escribir [API_CONTRACT_SPRINT_4.md](../api-contract/API_CONTRACT_SPRINT_4.md) (14/12/2026), cotejando las tareas del sprint «DTC Sprint 4» de Jira con el prototipo V4.0 y `docs/dominio/`. Las marcadas «decidida» tienen una decisión del contrato; los documentos de origen no se modificaron.

### DOC-41 · Consulta de órdenes de trabajo

[`07-matriz-rbac.md`](../dominio/07-matriz-rbac.md), línea 51, y la [matriz de permisos](../dominio/Matriz%20de%20permisos.md), línea 66, dan CU-19 solo al Jefe de Taller. DTC-7 (escenario 12) y el prototipo V4.0 (menú «Taller») la dan al Jefe de Taller y al Encargado de Recepción. El contrato sigue a la historia y al prototipo (D-114).

**Propuesta:** sumar el ERP a CU-19 en las dos matrices.

### DOC-42 · Estados en que se genera el informe

[RN31](../dominio/02-reglas-de-negocio.md), línea 364, admite «Generar o enviar informe» solo en `Cotizado`. DTC-8 (escenario 14) solo lo prohíbe en `Borrador`, y el prototipo V4.0 ofrece «Generar informe» en cualquier cotización emitida (también vencida o adjudicada). El contrato sigue al prototipo (D-108).

**Propuesta:** en RN31, «Generar informe: cualquier estado salvo `Borrador`; enviar informe: `Cotizado`» (o confirmar con el Product Owner que solo se genera en `Cotizado`).

### DOC-43 · Número de la orden de compra informal

[RN33](../dominio/02-reglas-de-negocio.md), línea 387, dice que en una orden de compra informal el número y el documento son opcionales y que, **si no tiene número**, se asigna la referencia `OCI-COT-123-1`. El prototipo V4.0 no pide número en la informal: siempre usa la referencia interna, y el documento es opcional. DTC-10 (escenario 13) describe la informal «sin número ni documento». El contrato sigue al prototipo: la informal no lleva número (D-111).

**Propuesta:** en RN33, «la orden informal no tiene número: se identifica con la referencia interna».

### DOC-44 · Forma del desvío de costo

[RN40](../dominio/02-reglas-de-negocio.md), líneas 446 a 455, define el desvío económico como un **importe** (real menos cotizado). El historial de la pieza del prototipo V4.0 lo muestra como **porcentaje** («+12,5 %»). El contrato lo devuelve en `null` hasta que exista CU-30 y deja la forma abierta (P-11, D-118).

### DOC-45 · Columnas de la consulta de cotizaciones

DTC-3 (escenario 1) pide mostrar moneda y precio final en el listado; el prototipo V4.0 («Legibilidad», 14/12/2026) los sacó de la tabla y los deja en el detalle. La API los sigue devolviendo (D-120): es una decisión de la pantalla.

**Propuesta:** confirmar con el Product Owner qué columnas lleva el listado y ajustar la historia o el prototipo.

### DOC-46 · Archivos para el Jefe de Taller

El [contrato del Sprint 3](../api-contract/API_CONTRACT_SPRINT_3.md) (D-88, línea 6457, y §3.15, línea 5411) da la lectura de archivos solo a `ERP` y `EC`. [`07-matriz-rbac.md`](../dominio/07-matriz-rbac.md), línea 66, da al Jefe de Taller «Ver o descargar planos y diseños 3D», y el detalle de la orden de trabajo del prototipo V4.0 tiene «Plano y archivos». El contrato V4 suma al `JT` para los archivos vinculados a una orden de trabajo (D-110).

### DOC-47 · Hoja de ruta desde el historial de la pieza

DTC-4 (escenario 8) ofrece «acceder a la hoja de ruta» de una cotización que generó una orden de trabajo. El prototipo V4.0 muestra el botón «Hoja de ruta» como «a futuro»: la hoja de ruta se genera con CU-27 y se registra con CU-30, que no son del sprint. El contrato informa `workOrderId` en el historial y deja la hoja de ruta para cuando exista (D-104).

**Propuesta:** mover el escenario 8 de DTC-4 al sprint de CU-27 / CU-30, o aclarar en la historia que en el Sprint 4 solo se indica si hubo orden de trabajo.

### DOC-48 · «Modificar» la solicitud

DTC-252 (escenario 13) ofrece al ERP «modificar» la solicitud. Modificarla o reasignarla es CU-68, que no está en el sprint; el prototipo V4.0 muestra la acción como «A futuro». El contrato no tiene `PATCH /quotation-requests` (D-119).

**Propuesta:** aclarar en DTC-252 que la acción se habilita con CU-68.

### DOC-49 · Información económica de la orden de trabajo

[`07-matriz-rbac.md`](../dominio/07-matriz-rbac.md) §2.2 deja ver al Jefe de Taller el precio del material y el costo de tercerizados, insumo de pintura y repuestos (nivel (b) de RN42). DTC-7 (escenario 11) dice que el JT no ve «precios, descuentos, costos hora ni precio pactado», y el prototipo V4.0 no muestra ningún importe en la orden de trabajo. El contrato no le da a la OT ningún importe, para ningún rol (D-115); los costos reales de compras y contrataciones llegan con CU-25 y CU-63.

**Propuesta:** revisar §2.2 de la matriz cuando se definan CU-25 y CU-63.

### DOC-51 · Historial de un borrador eliminado

[RN49](../dominio/02-reglas-de-negocio.md), línea 392, dice que el historial de estados «no puede modificarse». La transición C3 de [`06-maquinas-de-estado.md`](../dominio/06-maquinas-de-estado.md), línea 45, dice que el borrador eliminado «deja de existir», y el contrato V4 decide que se lleva su historial, también del historial de la solicitud, tanto al eliminarlo a mano como al desestimar la solicitud (D-126, 15/12/2026). La solicitud conserva sus propios cambios de estado; no queda registro de los números de los borradores eliminados (D-127, 17/12/2026).

**Propuesta:** en RN49, «salvo el de un borrador eliminado, que deja de existir con él (C3)».

### DOC-52 · Archivos para el Jefe de Taller en DTC-245

La descripción de DTC-245 en Jira sigue citando el contrato del Sprint 3: su escenario 16 da los archivos solo al Encargado de Recepción y al Encargado de Cotización, y su «Fuera de alcance» dice que el Jefe de Taller no accede a los archivos «en este sprint». El contrato V4 le da al `JT` los archivos vinculados al ítem de una orden de trabajo (D-110) y a sus componentes, en todos los niveles (D-123).

**Propuesta:** actualizar DTC-245 en Jira: el escenario 16 con la excepción del `JT` para los archivos de sus órdenes de trabajo (ítem y componentes), la referencia al contrato vigente y el «Fuera de alcance».

### DOC-53 · Huecos del contrato en los componentes de conjunto

Detectados al especificar HU-14.2 (DTC-230) contra [API_CONTRACT_SPRINT_4.md](../api-contract/API_CONTRACT_SPRINT_4.md). El contrato no resuelve estos puntos; mientras tanto, los mocks del front siguen la propuesta de cada uno (decisión del desarrollador, 17/12/2026). El backend (DTC-268) sigue las mismas propuestas, de la **a** a la **h**.

- **a. Orden de las validaciones del alta.** `POST /quotations/{quotationId}/items` (líneas 5639-5980) no tiene «Orden de las validaciones»; el `PATCH` (líneas 6156-6163) remite al del alta. **Propuesta:** 400 → 404 → 409 de pieza → 422 `ASSEMBLY_WITHOUT_COMPONENTS` → 422 `ITEM_WITHOUT_COST`.
- **b. `components` ausente en un `ASSEMBLY` o `REPAIR`.** La tabla del cuerpo lo marca requerido (línea 5728), lo que sugiere 400; los 422 (líneas 5978-5980) y HU-14.2 (escenario 11) dicen `ASSEMBLY_WITHOUT_COMPONENTS`. **Propuesta:** 422 `ASSEMBLY_WITHOUT_COMPONENTS`, ausente o vacía.
- **c. `quantityPerAssembly` mayor a 1.000.000.** El tope está en la línea 5739; la tabla de 400 (línea 5927) no tiene mensaje para el exceso. **Propuesta:** «La cantidad por conjunto puede ser de hasta 1.000.000».
- **d. Descuento sobre un componente.** HU-14.2 (escenario 14) y CU-14.2 ([`04-actores-y-casos-de-uso.md`](../dominio/04-actores-y-casos-de-uso.md), línea 758) lo prohíben; el contrato (líneas 6262-6266) solo define «El ítem no es de esta cotización.» para un `itemId` que no está en `items`. **Propuesta:** el mismo `400` con ese mensaje.
- **e. `DELETE` de un ítem con el `{itemId}` de un componente.** El contrato (líneas 6177-6178) dice que un componente se elimina con el `PATCH` de su conjunto, pero en las respuestas (líneas 6194-6195) no dice qué pasa. **Propuesta:** `404 QUOTATION_ITEM_NOT_FOUND`, como el `PATCH` (líneas 5993-5994).
- **f. Mensajes de un componente sin definir.** `deliveryDays` en un componente (la línea 5928 da solo el ejemplo de `quantity`) y `type`/`part` en el `PATCH` de un componente (líneas 6029-6032, sin `message`). **Propuesta:** «Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto» y «El tipo de ítem y la pieza no se modifican» (el del ítem, líneas 6043-6044).
- **g. Aviso de «revisar los costos de lote».** HU-14.2 (escenarios 7 y 8) y CU-14.2 A3 (línea 747) dicen «el sistema advierte»; el contrato (líneas 5616-5617 y 6106-6108) dice que es del cliente. **Propuesta:** aclarar en la HU que el aviso lo muestra la pantalla.
- **h. `details` de `QUOTATION_NOT_DRAFT`, `ASSEMBLY_WITHOUT_COMPONENTS` e `ITEM_WITHOUT_COST`.** El contrato (líneas 5956 y 5975-5980) no lo dice. **Propuesta:** sin `details`.

### DOC-54 · Un archivo de una sola pieza frente a los componentes de un conjunto

Un archivo queda asociado a **una** pieza (D-94, [contrato V4](../api-contract/API_CONTRACT_SPRINT_4.md) línea 6409) y se vincula a todos los ítems que lo usan (RN47). HU-14.2 deja que el conjunto y sus componentes compartan los planos, pero el contrato responde `409 FILE_BELONGS_TO_OTHER_PART` si el archivo ya es de otra pieza, sin decir qué pasa con las piezas de los componentes del mismo conjunto.

**Decisión del desarrollador (18/12/2026), implementada:** un archivo se vincula a un ítem si no tiene pieza, si es de la pieza del ítem o si su pieza es del mismo árbol (el ítem raíz y todos sus componentes, en cualquier nivel). El `partId` del archivo sigue siendo el de la primera pieza. De una pieza ajena al árbol, `409`. Rige también en el `PATCH`, con el árbol que resulta de él.

**Propuesta:** agregarlo a D-94 y a RN47.

### DOC-55 · Tipos de archivo que lee el Jefe de Taller

El contrato V4 le da al `JT` los archivos vinculados al ítem de una orden de trabajo y a sus componentes (D-110, D-123) sin distinguir el tipo. **Decisión del desarrollador (18/12/2026), implementada para cuando exista el acceso:** el `JT` lee solo planos, fotografías de pieza patrón y diseños 3D (`DRAWING`, `PATTERN_PHOTO`, `MODEL_3D`); nunca lo comercial (`REQUEST_PDF`, `PURCHASE_ORDER`, `QUOTE_DOCUMENT`), que le da `404` y la orden de trabajo no lista. El acceso del `JT` queda para HU-19: hoy `file:read` lo tienen solo `ERP` y `EC`.

**Propuesta:** agregar el filtro por tipo a D-110 y a §3.15 del contrato.

### DOC-56 · SLDPRT: el contrato y la task frente a ADR-017

El contrato V4 (línea 6429) y DTC-245 listan SLDPRT entre los formatos que se convierten a `THREE_D` con GLB, con la excepción de P-10 (línea 8490: «sin conversor, esos archivos quedan en `NO_PREVIEW` y solo se descargan»). [ADR-017](../decisiones/017-cola-y-conversor-de-vistas-previas.md) (línea 34) decide que SLDPRT **no tiene vista previa** y no pasa por el conversor. Implementado así: el primer ciclo del procesamiento lo pasa a `NO_PREVIEW` con el error fijo «Formato sin conversor: SLDPRT» y un aviso en el log.

**Resuelta (23/12/2026):** el contrato (tabla de derivados y P-10), DTC-245 y su tarea de Jira dicen que SLDPRT no tiene conversor y queda sin vista previa.

### DOC-57 · `files` con endpoints HTTP propios

[ADR-014](../decisiones/014-subsistemas.md) (línea 63) dice que `files` «no tiene endpoints HTTP propios». El contrato (§3.15) define `GET /files/{fileId}`, `/preview`, `/printable` y `/download`, y la task DTC-245 los incluye. **Decisión del desarrollador (22/12/2026):** `files` tiene su propio `FilesController` con esos cuatro `GET`; el alta y la confirmación siguen por el subsistema dueño.

**Propuesta:** en ADR-014, «`files` no tiene alta ni confirmación HTTP propias; sí expone la lectura de un archivo (`GET /files/**`)».

### DOC-58 · Textos del contrato sobre la lectura y la confirmación de archivos

- **a. `INVALID_PATH_PARAMETER`.** El catálogo (línea 7952) dice «Identificador de la ruta que no es un entero»; en `/files/{fileId}` y en `…/documents/{fileId}/confirm` es un UUID. **Propuesta:** «que no es un entero ni un UUID válido».
- **b. Confirmar con la solicitud cerrada.** El `409 QUOTATION_REQUEST_CLOSED` figura solo para `POST /quotations` y `POST …/documents` (línea 8018 y siguientes) y `…/confirm` no lo declara (líneas 6641-6647). **Decisión del desarrollador (18/12/2026), implementada:** `confirm` responde el mismo `409` y no descarta nada. **Propuesta:** agregarlo a `…/confirm` y al catálogo.
- **c. Orden de los chequeos de la confirmación y de la lectura.** El contrato no lo fija. Implementado: en `POST …/documents` y `…/confirm`, 401, 403, 400 de forma, 404, 409, S3; en `GET /files/**`, 401, 400 por UUID inválido y 404 (el mismo para el inexistente y el que el rol no puede ver, nunca 403). `…/confirm` con la solicitud cerrada y un archivo inexistente responde `404`, no `409`: la existencia del archivo va antes que el estado de la solicitud (decisión del desarrollador, 22/12/2026). **Propuesta:** agregar «Orden de las validaciones» a esos endpoints con ese orden.

### DOC-59 · Red del conversor

La [task del conversor](../dominio/historias-de-usuario/sprint4/task-servicio-conversor-de-archivos.md) (línea 184) y [ADR-017](../decisiones/017-cola-y-conversor-de-vistas-previas.md) (línea 141) ponen `file-converter` en `torneria-network`, donde está la base. El conversor procesa archivos de terceros con código nativo. **Decisión del desarrollador (22/12/2026), implementada:** red propia, `converter-network`, compartida solo con el backend (y con SeaweedFS en desarrollo).

**Resuelta (23/12/2026):** la task, ADR-017 y Jira ponen el conversor en `converter-network`.

### DOC-60 · Memoria del conversor

La task (línea 185) y ADR-017 (línea 142) proponen 1 CPU y 1 GB (reserva 512 MB) y una instancia de al menos 4 GB. [ADR-026](../decisiones/026-herramientas-del-conversor.md) (líneas 44-47) propone 1536 MB por trabajo y 2 GB de contenedor. **Decisión del desarrollador (23/12/2026), implementada:** la vista previa es decorativa y no puede llevarse la mitad de la instancia: contenedor de 768 MB (reserva 256 MB) y 650 MB por trabajo. Con eso no entran en memoria, entre los archivos sintéticos medidos, un STEP de 52 MB, un IGES de 50 MB y un DXF de 50.000 líneas: quedan sin vista previa.

La instancia planificada es una `t4g.small` de 2 GB ([auditoría DevOps](devops/auditoria-devops.md)) y los límites de producción suman justo 2048 MB (backend 512, PostgreSQL 512, web 256, conversor 768). Son topes y no reservas, pero el sistema y Docker también usan memoria.

**Resuelta (23/12/2026):** la task, ADR-017, ADR-026 y Jira dicen 768 MB y 1 CPU. **Pendiente:** DevOps tiene que confirmar la instancia antes de desplegar.

### DOC-61 · Miniatura de los modelos 3D grandes

La task (tabla de formatos, línea 60, y escenarios 3 y 4, líneas 96 y 103) pide una miniatura renderizada del modelo en todos los 3D. **Decisión del desarrollador (23/12/2026), implementada:** se dibuja hasta 10 MB (10.485.760 bytes) inclusive; por encima, el modelo se convierte igual y lleva una miniatura genérica. No es «sin miniatura», porque el backend necesita una para dejar el archivo listo.

**Resuelta (23/12/2026):** la regla está en el contrato (§3.15 y D-129), en las dos tasks y en sus tareas de Jira.

### DOC-62 · Salida de red del conversor

La task (línea 70) y ADR-017 (línea 146) piden salida de red solo hacia S3. Lo implementado lo cumple en la aplicación (`CONVERTER_ALLOWED_HOSTS`, sin redirecciones), pero `converter-network` es una red `bridge` común: un proceso comprometido podría salir a internet. El filtro de salida quedó fuera del alcance de la task.

**Pendiente:** la task, ADR-017 y Jira ya dicen que el filtro de salida queda a cargo de DevOps; falta ponerlo en la instancia.

### DOC-63 · Quién firma las URL del conversor

La task dice en la línea 187 que «el conversor firma contra el endpoint interno de S3», y en el resto que el conversor no recibe credenciales: las URL las firma el backend. Implementado así.

**Resuelta (23/12/2026):** la task y Jira dicen que las URL las firma el backend.

### DOC-64 · Jobs de la CI

[ADR-010](../decisiones/010-continuous-integration.md) lista los jobs del workflow y no está el del conversor, que ADR-017 (línea 147) sí pide. El workflow tiene un job `file-converter` que corre solo en los pull requests, y `docker-build` incluye el servicio.

**Resuelta (23/12/2026):** ADR-010 lista el job `file-converter`.

### DOC-65 · Herramientas del conversor: ADR-026

[ADR-026](../decisiones/026-herramientas-del-conversor.md) es anterior a parte de la implementación:

- La línea 37 dice que `dwg2dxf` ocupa unos 85 MB: compilado sin escritura de DWG ni JSON ocupa 11 MB.
- Las líneas 90-91 y 98 dan la imagen sin medir y 5 minutos de compilación: la imagen de producción pesa 2,02 GB y LibreDWG compila en una fracción de ese tiempo.
- No menciona que en los 3D la lectura, la compresión y la miniatura corren en procesos separados, ni la miniatura genérica por encima de 10 MB.
- La línea 86 sigue vigente: si dibujar la miniatura de un modelo de hasta 10 MB se pasa de memoria o de tiempo, se pierde también el GLB.

**Resuelta (23/12/2026):** ADR-026 tiene los límites, las etapas, la miniatura genérica y los tamaños medidos. Sigue en estado Propuesta.

### DOC-66 · Huecos del contrato en el historial de la pieza

`GET /factories/{factoryId}/parts/history` en [API_CONTRACT_SPRINT_4.md](../api-contract/API_CONTRACT_SPRINT_4.md) no define estos puntos:

- **a. `itemId` de una fila de componente.** El contrato (líneas 5319-5321) fija `quantity` y `unitPrice`, pero no dice si `itemId` es el del componente o el del conjunto, y «Usar como base» (líneas 5354-5358) copia desde ese ítem. **Implementado:** el del componente.
- **b. `drawing` con solo espacios o guiones.** El `400` (línea 5340) solo nombra el parámetro ausente o de más de 60 caracteres. **Implementado** (decisión del desarrollador, 23/12/2026): `400 VALIDATION_ERROR`, «Ingresá el número de plano o el código interno.», también con una fábrica inexistente.
- **c. Orden.** Las líneas 5302-5304 dicen «ordenado por revisión y variante» y «de la más reciente a la más antigua por `quotedAt`». **Implementado:** las revisiones y variantes vacías primero y los números en orden (`2` antes que `10`); a igual fecha, la solicitud de número más alto, después la cotización de orden más alto y después la posición del ítem.

### DOC-67 · Descuentos en el informe de cotización

[RN42](../dominio/02-reglas-de-negocio.md), líneas 480-482, pone los descuentos y el costo total del ítem en el nivel (c), información comercial reservada, y dice que el informe al cliente «solo contiene el nivel (a)». RN30 (líneas 349-351), el contrato V4 (`POST /quotations/{quotationId}/report`), DTC-8 y [07-matriz-rbac.md](../dominio/07-matriz-rbac.md) muestran en el informe los descuentos discriminados y el costo total de los componentes.

**Decisión (26/12/2026):** el informe sigue a RN30 y al contrato.

**Propuesta:** en RN42, aclarar que el informe puede mostrar los descuentos y el costo total de cada componente según las opciones de RN30.

## Sprint 5 (prototipo V5.0)

Detectadas el 30/12/2026 al alinear las historias del sprint «DTC Sprint 5» y la documentación V1.5 con el prototipo V5.0. Las historias y los casos de uso siguen al prototipo, salvo en estos puntos.

### DOC-68 · Calculadora de material

[RN50](../dominio/02-reglas-de-negocio.md) y CU-69 definen la calculadora y la lista cerrada de presentaciones (RN13). El prototipo V5.0 la muestra «a futuro», quitó el campo «Largo total» de la compra y mantiene la presentación como texto.

**Decisión (30/12/2026):** la calculadora queda definida, sin sprint asignado (DTC-293). Hasta entonces la presentación se carga como texto, con sus medidas, y la cantidad, a mano (DTC-12, escenario 10).

### DOC-69 · Importes para el Jefe de Taller en el detalle de la orden

[RN42](../dominio/02-reglas-de-negocio.md), CU-19 y DTC-294 dejan ver al Jefe de Taller los importes de materiales, tercerizados, insumo de pintura y repuestos. El prototipo V5.0 no le muestra ningún importe en el detalle de la orden, como DTC-7 (escenario 11); solo los ve al registrar la compra y al finalizar el trabajo.

**Propuesta:** mostrarlos también en el detalle cuando se implemente DTC-294, y ajustar entonces el escenario 11 de DTC-7.

### DOC-70 · Material utilizado

CU-30 y el prototipo V5.0 piden la cantidad utilizada de cada material al finalizar. La hoja de ruta impresa de ese mismo prototipo no tiene un espacio para anotarla, que RNF04 pedía hasta la V1.4. Tampoco muestra las horas planificadas de cada proceso.

**A resolver:** con el cliente, si se agrega el espacio a la hoja o si el Jefe de Taller obtiene el dato de otra forma.

### DOC-71 · Cantidad realizada menor a la pedida

El prototipo V5.0 permite finalizar una orden con menos unidades que las pedidas (CU-30). [RN41](../dominio/02-reglas-de-negocio.md) y CU-31 pasan la orden a `Entregado` solo cuando se entrega toda la cantidad pedida, y el prototipo permite entregar la cantidad pedida aunque se hayan hecho menos unidades.

**A resolver:** con el cliente, si la entrega y la facturación se limitan a la cantidad realizada y cómo se cierra la orden.

### DOC-72 · Compra adicional en Pendiente de compra de material

CU-25 (A7) admite una compra adicional en cualquier estado anterior a `Finalizado`. El prototipo V5.0 la ofrece desde `MaterialPedido` y no en `PteCompraMaterial`.

**A resolver:** qué estados la admiten.

### DOC-73 · «Eliminar» y «dar de baja»

El prototipo V5.0 usa «Eliminar» en todos los textos donde decía «Dar de baja»; sigue siendo una baja lógica. DTC-200 y DTC-202 ya usan «eliminar». Los nombres de los casos de uso, los requerimientos y las historias de los sprints anteriores dicen «baja».

**Propuesta:** conservar «baja» como término del dominio y «Eliminar» como texto de la interfaz.

### DOC-74 · Pintura y repuestos utilizados

El prototipo V5.0 pide, al registrar la finalización, los litros de pintura y las unidades de repuestos utilizados. [HU-30](../dominio/historias-de-usuario/sprint5/hu-30-registrar-finalizacion-de-trabajo.md) (escenarios 10 y 19), CU-30 y RN40 toman el costo real de la contratación (CU-63) y no piden esos datos.

**Decisión del contrato V5 (D-140):** la finalización no los recibe; hasta que exista CU-63 quedan pendientes y el desvío total es parcial.

### DOC-75 · Costo real de las contrataciones sin CU-63

HU-30 calcula el desvío de tercerizados, pintura y repuestos con su costo real (escenario 10), avisa los pendientes (escenario 19) y recalcula al registrarlos después (escenario 20). Ese costo se registra con CU-63 (DTC-250), que no está en el Sprint 5. En este sprint toda orden con contrataciones cotizadas queda con el desvío parcial, y los escenarios 10 y 20 no se pueden probar completos.

**A resolver:** con el Product Owner, si CU-63 entra en el sprint o si esos escenarios se verifican cuando se implemente.

### DOC-76 · Descripción del rol Jefe de Taller

El prototipo V5.0 describe al rol, al asignarlo, con «No ve precios ni costos». [RN42](../dominio/02-reglas-de-negocio.md) le deja ver los importes de materiales, tercerizados, insumo de pintura y repuestos, y el mismo prototipo se los muestra al registrar la compra y al finalizar.

**Propuesta:** cambiar la descripción por «No ve precios de venta ni costos de mano de obra».

### DOC-77 · Dólar para valorizar un proceso no cotizado

CU-30 (A9) obtiene el valor del dólar con CU-65, es decir, el actual, para pasar a dólares el precio hora de un proceso no cotizado. RNF11 pide calcular «respetando el dólar registrado al cotizar» y el prototipo V5.0 usa el de la cotización. HU-30 (escenario 15) no dice cuál es.

**Decisión del contrato V5 (D-142):** el dólar de la cotización, para que el desvío se mida con el mismo valor que lo cotizado.

**Propuesta:** corregir A9 de CU-30 y quitarle la extensión CU-65.
