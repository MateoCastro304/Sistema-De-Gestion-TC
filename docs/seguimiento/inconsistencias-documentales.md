# Inconsistencias documentales

Diferencias entre documentos detectadas durante la reorganización de la documentación (octubre de 2026). Se registran sin resolverlas: cada documento conserva su formulación hasta que el equipo decida cuál es la vigente.

## Resumen

| # | Inconsistencia | Estado |
|---|---|---|
| DOC-01 | Estados de los ADR: encabezados, texto de la decisión y tabla de arquitectura | Abierta (la tabla de arquitectura se corrigió el 08/12/2026; quedan encabezados y texto) |
| DOC-02 | Frecuencia de respaldos: RNF14 frente a ADR-009 | Abierta |
| DOC-03 | Formato del informe de cotización: RN30 frente a ADR-004 | Abierta |
| DOC-04 | Referencias a reglas en ADR-008 | Abierta |
| DOC-05 | Roles y accesos de ADR-005 y de la arquitectura frente al dominio | Abierta |
| DOC-06 | Organización y ejecución de las pruebas | Resuelta |
| DOC-07 | Tipos por proveedor: modelo de dominio frente al prototipo | Abierta |
| DOC-08 | Decisiones `D-xx` sin catálogo y con identificadores repetidos | Abierta |
| DOC-09 | Archivos citados que no existen en el repositorio | Abierta |
| DOC-10 | Ítems de documentación del backlog de ingeniería | Abierta |
| DOC-11 | `make migrate` documentado pero inexistente en el `Makefile` | Resuelta (08/12/2026) |
| DOC-12 | Módulos del backend: arquitectura frente al código | Resuelta (08/12/2026) |
| DOC-13 | Política de contraseña: RNF08 frente a `POST /users` | Decidida en el contrato (D-56) |
| DOC-14 | Unidad del material: HU-14.1 y RN14 frente al prototipo V3.1 | Decidida en el contrato (D-62) |
| DOC-15 | Estado `PteCotizacion` en la funcionalidad de cotizaciones | Abierta |
| DOC-16 | Desglose de costos para el Encargado de Recepción: prototipo frente a RN42 y CU-14.1 | Decidida en el contrato (D-65) |
| DOC-17 | Email del encargado: prototipo frente a HU-01 | Abierta |
| DOC-18 | Fábricas: HU-58 y HU-61 frente al prototipo V3.1 | Decidida en el contrato (D-68, D-69, D-96) |
| DOC-19 | Presentaciones del material: modelo de dominio frente al prototipo V3.1 | Abierta |
| DOC-20 | Alta de proveedores por el Jefe de Taller: matriz de permisos frente a lo implementado | Abierta |
| DOC-21 | Formatos de la documentación: HU-13, CU-13 y RNF17 frente al flujo de vistas previas | Decidida en el contrato (D-59) |
| DOC-22 | Documentación de una solicitud cancelada: HU-13 frente a la subida previa | Resuelta (05/12/2026): la documentación se sube después del alta (D-57, D-87) |
| DOC-23 | Foto de la pieza sin plano: HU-14.1 y CU-14.1 frente al prototipo V3.2 | Abierta (punto abierto P-02 del contrato) |
| DOC-24 | Dueño de la tabla `part`: ADR-015 frente a ADR-014 y el código | Abierta |
| DOC-25 | Modelo de sesión y RBAC: ADR-005 frente al código y el contrato | Abierta |
| DOC-26 | Fuente de verdad del contrato de la API: `CONTRIBUTING.MD` frente a `CLAUDE.md` | Abierta |
| DOC-27 | Patrón de nombres de rama: `CONTRIBUTING.MD` frente a `CLAUDE.md` | Abierta |
| DOC-28 | Proceso de PR: `CONTRIBUTING.MD` frente a ADR-010 | Abierta |
| DOC-29 | Estado de `identity`: ADR-014 frente al código | Abierta |
| DOC-30 | Decisiones pendientes ya resueltas en el código: DA-04 y DA-07 de `backend.md` | Abierta |
| DOC-31 | Dos matrices de permisos en el dominio | Abierta |
| DOC-32 | Variables de entorno de seguridad fuera de los `.env.example` | Abierta |
| DOC-33 | Links rotos en `docs/dominio/` | Abierta |
| DOC-34 | Comandos y rutas viejos en ADR-010, `CONTRIBUTING.MD`, la plantilla de PR y la suite de integración | Abierta |
| DOC-35 | Stack del `CLAUDE.md` frente a lo implementado | Abierta |

---

## Estados de los ADR

### DOC-01 · Estados de los ADR

- ADR-001, ADR-003, ADR-005 y ADR-006 tienen estado **Decisión pendiente**; ADR-002 y ADR-004, **Recomendado** (pendiente de confirmación); ADR-009, **Pendiente de aprobación**. Sin embargo, el apartado «Decisión» de ADR-001, 003 y 006 dice «La decisión final es adoptar…», y los demás formulan la elección como adoptada.
- La tabla de [arquitectura](../arquitectura/overview.md#decisiones-de-arquitectura-adr) muestra ADR-001 a 006 y ADR-009 como **Aprobado**, y no incluye ADR-010 (**Aceptado**, implementado parcialmente).

**A resolver:** confirmar el estado de cada ADR y alinear encabezado, texto y tabla.

> **Tabla corregida el 08/12/2026.** Las tablas de ADR de [overview.md](../arquitectura/overview.md#decisiones-de-arquitectura-adr) y [backend.md](../arquitectura/backend.md#decisiones-relevantes) ya no copian estados: el estado de cada decisión está solo en el encabezado de su ADR. Sigue abierta la diferencia entre el encabezado y el texto de la decisión (primer punto). Ver también AUD-37 en la [auditoría DevOps](devops/auditoria-devops.md).

## Requisitos y ADR

### DOC-02 · Frecuencia de respaldos

[RNF14](../dominio/03-requerimientos.md#rnf14--confiabilidad--backups-y-recuperación) exige respaldo automático **diario** de la base y los adjuntos, conservando **≥ 15 copias** (RPO ≤ 24 h). [ADR-009](../decisiones/009-deploy-infrastructure.md) propone una **frecuencia semanal** de respaldos.

### DOC-03 · Formato del informe de cotización

[RN30](../dominio/02-reglas-de-negocio.md#rn30--formato-y-contenido-del-informe-de-cotización) establece que el informe se emite en el **formato propio de Tornería Castro**, cualquiera sea el formato que pida el cliente. [ADR-004](../decisiones/004-generate-pdf.md) parte de que **cada cliente puede tener un formato específico** y prevé plantillas por formato de cliente.

### DOC-04 · Referencias a reglas en ADR-008

[ADR-008](../decisiones/008-whatsapp-integration.md) liga la vigencia de la oferta al envío mediante «RN-06», pero en el [catálogo de reglas](../dominio/02-reglas-de-negocio.md) RN06 es «Identificación y documentación de la pieza»; la validez de la oferta está en RN29. Además, ADR-007 y ADR-008 citan los casos de uso como `UC-xx` y ADR-008 las reglas como `RN-xx`, distinto de `CU-xx` y `RNxx` del dominio.

## Roles y permisos

### DOC-05 · Roles y accesos de ADR-005 y de la arquitectura

- [ADR-005](../decisiones/005-autentication.md) menciona **7 roles** y su tabla de autorización incluye el rol `A`; el [catálogo de actores](../dominio/04-actores-y-casos-de-uso.md#11-catálogo) define seis roles (JT, ERP, ER, EC, AT, AS). La [arquitectura](../arquitectura/overview.md) también incluye `A` entre el personal administrativo.
- La tabla de ADR-005 asigna accesos distintos de las matrices del dominio (por ejemplo, Cotizaciones a AT y AS, y Reportes a AT y AS). Las asignaciones de referencia del dominio están en la [Matriz de permisos](../dominio/Matriz%20de%20permisos.md) y la [matriz RBAC](../dominio/07-matriz-rbac.md).

**Resuelto aparte:** la diferencia de CU-55 y CU-56 entre la matriz RBAC y la Matriz de permisos se resolvió a favor de esta última (CU-55: EC; CU-56: ER).

## Testing

### DOC-06 · Organización y ejecución de las pruebas

> **Resuelta el 22/10/2026.** Las dos guías anteriores se reemplazaron por [pruebas del backend](../testing/pruebas-backend.md): el backend tiene solo pruebas unitarias e integración (sin nivel de API ni suite `e2e/` de QA), sin identificadores `CP-NN`, y la CI queda descripta según ADR-010. Los tests de proveedores repartidos en `int/` y `api/` quedan como pendiente ([A-06](pendientes-actuales.md#a-06--p2--unificar-los-tests-de-proveedores-y-quitar-el-nivel-de-api)). Lo que sigue es el registro original.

- *Estructura de pruebas de QA* (guía eliminada) separa las pruebas de integración (`int/`) y de API (`api/`); el [README de la suite](../../backend/test/README.md) documenta tests de integración que verifican contrato y base en el mismo test.
- La guía indica que CI ejecuta `test:int` y `test:api` en cada push; [ADR-010](../decisiones/010-continuous-integration.md) ubica las pruebas de integración en el nivel de validación previo a `main`.
- La guía describe una suite `e2e/` en la raíz del repositorio, que todavía no existe.
- Las pruebas del frontend (`frontend/e2e/`, *estructura de pruebas, §2.5* (guía eliminada)) se vinculan con la historia de Jira y los casos de uso (`[DTC-33][CU-53]`), mientras que la *guía de casos de prueba* (guía eliminada) pide vincular cada prueba con un id `CP-NN` del catálogo y una fila en el README del módulo. Ver [ADR-012](../decisiones/012-frontend-e2e-tests.md).

## Modelo y prototipo

### DOC-07 · Tipos por proveedor

El [modelo de dominio](../dominio/05-modelo-de-dominio.md) asocia cada proveedor con **un** `TipoProveedor`; el [contexto del prototipo](../prototipo/fuente/CONTEXTO.md) admite **varios tipos** por proveedor.

## Trazabilidad

### DOC-08 · Decisiones `D-xx`

El dominio marca textos modificados con `🔁 D-01`, `🔁 D-02` y `🔁 D-03` ([convenciones, §2.2](../dominio/00-indice-y-convenciones.md#22-marcas-en-el-texto)), pero no existe un catálogo de esas decisiones: [02-reglas-de-negocio.md](../dominio/02-reglas-de-negocio.md) remitía a un «§4» de `00-indice-y-convenciones.md` que no existe. Además, [pendientes actuales](pendientes-actuales.md) usa `D-02` y `D-03` para decisiones de proceso distintas (merge de PR y promoción a `main`). El [backlog de ingeniería](devops/backlog-devops.md) usa a su vez `I-01`, `I-02`, `I-04` e `I-05`, identificadores del `pendientes-sprint-1.md` ausente.

### DOC-09 · Archivos citados que no existen

| Archivo citado | Dónde se cita |
|---|---|
| `docs/testing/estrategia-qa.md` | La guía de casos de prueba, eliminada el 22/10/2026. Ya no se cita |
| `docs/database/README.md`, `docs/prototipo/LEEME.md`, `docs/decisions/decisiones-clientes-fabricas.md`, `docs/seguimiento/pendientes-sprint-1.md`, `docs/seguimiento/inconsistencias-clientes-fabricas.md` | Índice anterior de [docs/README.md](../README.md) |
| `docs/pendientes-sprint-1.md` | [Pendientes actuales](pendientes-actuales.md) y [backlog de ingeniería](devops/backlog-devops.md#6-documentación) |
| `docs/decisiones-clientes-fabricas.md`, `docs/inconsistencias-clientes-fabricas.md` | [Backlog de ingeniería](devops/backlog-devops.md#6-documentación) |
| Fuentes V1.1 (ERS, Casos de Uso, Modelo de Dominio y diagramas `.png`) | Encabezados de `domain/` y del [contexto del prototipo](../prototipo/fuente/CONTEXTO.md) (en `uploads/`) |
| `docs/Supuestos Sprint 3.md` «del proyecto de diseño» | [LEEME del prototipo](../prototipo/LEEME.md) |
| `Castro Tornería - Prototipo (un solo archivo).html` (hoy hay `… V3.html` y `… V3.1.html`) | [LEEME del prototipo](../prototipo/LEEME.md) |

### DOC-10 · Ítems de documentación del backlog de ingeniería

La sección 6 del [backlog de ingeniería](devops/backlog-devops.md#6-documentación) pide **traducir al inglés** varios documentos «según la regla de `CONTRIBUTING`», pero [CONTRIBUTING](../CONTRIBUTING.MD#idioma) establece hoy que la documentación se escribe en español. Los archivos que menciona ese ítem, salvo `backend/test/README.md`, no existen (ver DOC-09).

### DOC-11 · `make migrate`

El `Makefile` solo define `migrate-dev`, `migrate-deploy` y `migrate-create` (`migrate` aparece en `.PHONY` sin receta). [SETUP.md](../SETUP.md) ya usa `make migrate-dev`; [`infrastructure/docker/README.md`](../../infrastructure/docker/README.md) todavía indica `make migrate`.

**A resolver:** actualizar ese README o agregar el target `migrate` al `Makefile`.

> **Resuelta el 08/12/2026.** El README de Docker usa `make migrate-dev` y `make migrate-create`, y explica que el contenedor `migrate` aplica las migraciones solo al levantar el entorno.

### DOC-12 · Módulos del backend

La [arquitectura](../arquitectura/overview.md#backend) lista los módulos `identity`, `customers`, `employees`, `supplier` y `technicalCatalog`; `backend/src/` contiene hoy `categories`, `customers`, `factory`, `suppliers`, `health`, `config` y `shared`.

> **Resuelta el 08/12/2026.** `overview.md` ya no tiene tabla de módulos: remite a la [tabla de subsistemas de backend.md](../arquitectura/backend.md#subsistemas), que coincide con `backend/src/subsystems/`. El texto de [ADR-014](../decisiones/014-subsistemas.md) que cita la tabla vieja (líneas 18 y 73) es normativo y no se tocó.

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

### DOC-22 · Documentación de una solicitud cancelada

[HU-13](../dominio/historias-de-usuario/sprint3/hu-13-registrar-solicitud-de-cotizacion.md) (escenario 16) dice que, al cancelar, «no registra la solicitud ni almacena la documentación». Con la subida directa a S3 del flujo de vistas previas, los archivos se guardan antes de confirmar la solicitud. El contrato los trata como archivos sueltos: el cliente los borra al cancelar y el backend elimina a las 24 horas los que queden (D-87).

> **Resuelta el 05/12/2026.** El equipo definió que la solicitud se registra primero y la documentación se sube después, ya asociada a ella: si se cancela antes de confirmar, no se guarda nada y no hay archivos sueltos (D-57 y D-87 del contrato).

### DOC-23 · Foto de la pieza sin plano

[HU-14.1](../dominio/historias-de-usuario/sprint3/hu-14.1-registrar-item-de-cotizacion.md) (escenario 11) y [CU-14.1](../dominio/04-actores-y-casos-de-uso.md) (A3) muestran la foto de las piezas sin plano para elegirlas. El prototipo V3.2 la muestra solo si la pieza tiene una. El contrato no le da foto a la pieza y deja el origen como punto abierto (P-02, D-63): la pantalla muestra la tarjeta sin imagen hasta que se defina.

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

### DOC-29 · Estado de `identity`

[ADR-014](../decisiones/014-subsistemas.md) (línea 32) marca `identity` como «Contratado en el Sprint 2, sin implementar»; [backend.md](../arquitectura/backend.md#subsistemas) dice «Contratado en el Sprint 2». El subsistema está implementado (`backend/src/subsystems/identity/`: sesión, usuarios, roles y empleados).

**A resolver:** actualizar ADR-014 (AUD-37) y la fila de `backend.md`.

### DOC-30 · Decisiones pendientes ya resueltas en el código

[backend.md](../arquitectura/backend.md#decisiones-pendientes) lista como pendientes DA-04 (dónde viven los guards y cómo se verifica la sesión) y DA-07 (reforzar ESLint contra imports entre subsistemas). El código ya tiene los guards de sesión y `PermissionsGuard` en `identity`, y las fronteras entre subsistemas las controla `.claude/hooks/fronteras.mjs`.

**A resolver:** confirmar si las dos decisiones están cerradas y, si lo están, registrarlas (en `backend.md` o en un ADR) y quitarlas de pendientes. No se actualizaron de paso porque `.claude/rules/docs.md` lo prohíbe para las decisiones que enuncian estos documentos.

### DOC-31 · Dos matrices de permisos

[07-matriz-rbac.md](../dominio/07-matriz-rbac.md) y [Matriz de permisos.md](../dominio/Matriz%20de%20permisos.md) describen los mismos permisos. DOC-05 ya registra una diferencia entre ellas (CU-55 y CU-56), resuelta a favor de la segunda.

**A resolver:** una sola matriz; la otra se elimina o pasa a ser una vista derivada.

### DOC-32 · Variables de entorno de seguridad

[CONTRIBUTING.MD](../CONTRIBUTING.MD) (línea 62) exige que toda variable nueva figure en los `.env.example`. `backend/src/config/env.validation.ts` valida `TRUST_PROXY`, `COOKIE_*`, `SESSION_INACTIVITY_TTL`, `BCRYPT_COST` y `LOGIN_LOCK_*`, que no están en `infrastructure/docker/.env.example` ni en `backend/.env.example`.

**A resolver:** agregarlas a los ejemplos y documentarlas (AUD-04).

### DOC-33 · Links rotos en `docs/dominio/`

26 links relativos de `docs/dominio/` apuntan a archivos que no existen (verificado el 08/12/2026):

- [08-glosario.md](../dominio/08-glosario.md): 24. Se movió de `docs/` a `docs/dominio/` sin ajustar las rutas: los links a `dominio/<archivo>.md` tienen que perder el prefijo `dominio/`, y `conceptos-transversales/` pasa a ser `../conceptos-transversales/`.
- [00-indice-y-convenciones.md](../dominio/00-indice-y-convenciones.md) (línea 12) y [01-introduccion-alcance.md](../dominio/01-introduccion-alcance.md) (línea 116): `../glosario.md` pasa a ser `08-glosario.md`.

**A resolver:** corregir las rutas. Es un cambio mecánico, sin efecto sobre las reglas, pero `docs/dominio/` es normativo y necesita autorización.

### DOC-34 · Comandos y rutas viejos en ADR-010, `CONTRIBUTING.MD`, la plantilla de PR y la suite de integración

| Dónde | Qué dice | Realidad |
| --- | --- | --- |
| [ADR-010](../decisiones/010-continuous-integration.md), líneas 69 y 97 | `make test-int` | El target es `make backend-test-int` |
| [pendientes-actuales.md](pendientes-actuales.md), línea 54 | `make test-int` y `make test-api` | `make backend-test-int`; `test-api` no existe |
| [ADR-010](../decisiones/010-continuous-integration.md), línea 34 | `docs/openapi/openapi.yaml` | `docs/api-contract/openapi/openapi.yaml` |
| [CONTRIBUTING.MD](../CONTRIBUTING.MD), línea 70 | `openapi/` | `docs/api-contract/openapi/` (ver también DOC-26) |
| `.github/PULL_REQUEST_TEMPLATE.md`, línea 13 | `docs/openapi/` | `docs/api-contract/openapi/` |
| [backend/test/README.md](../../backend/test/README.md), línea 12 | `docs/openapi/` | `docs/api-contract/openapi/` |

**A resolver:** corregir las rutas y los nombres de los targets (AUD-19, ítems 15 y 16).

### DOC-35 · Stack del `CLAUDE.md`

`.claude/CLAUDE.md` (líneas 3-5) presenta como parte del sistema un «servicio auxiliar de PDF en Python» y S3. No hay ningún archivo Python en el repositorio, y el almacenamiento solo existe en desarrollo (SeaweedFS). Los dos están planificados ([ADR-004](../decisiones/004-generate-pdf.md), [ADR-009](../decisiones/009-deploy-infrastructure.md)).

**A resolver:** marcarlos como planificados en el `CLAUDE.md` (AUD-19, ítem 18).
