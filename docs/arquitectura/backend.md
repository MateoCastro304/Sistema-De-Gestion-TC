# Arquitectura del backend

Este documento es el contrato interno del equipo para el backend. Dice dónde vive cada responsabilidad y qué puede depender de qué. Complementa la [visión general de arquitectura](overview.md).

- La elección del estilo está registrada en [ADR-013](../decisiones/013-arquitectura-interna-backend.md).
- El mapa de subsistemas está en [ADR-014](../decisiones/014-subsistemas.md).
- El paso a paso para implementar una historia está en la skill [`implementar-hu-backend`](../../.claude/skills/implementar-hu-backend/SKILL.md).

Este documento describe la arquitectura **objetivo**. Lo que el código actual no cumple figura como [desvío conocido](#desvíos-conocidos-del-código-actual), no como si existiera.

---

## Contexto y alcance

El backend es una API REST hecha con NestJS ([ADR-001](../decisiones/001-backend-framework.md)). Corre como un único proceso detrás de Nginx, que le deriva las rutas `/api/`. Lo usa solo el frontend.

Depende de seis sistemas:

| Sistema | Uso | Referencia |
| --- | --- | --- |
| PostgreSQL | Base de datos, accedida con Prisma | [ADR-002](../decisiones/002-data-base.md), [ADR-003](../decisiones/003-orm.md) |
| Servicio de PDF (Python) | Genera los PDF; se llama por HTTP interno | [ADR-004](../decisiones/004-generate-pdf.md) |
| Conversor de vistas previas (Python) | Genera la miniatura y la vista web de los archivos y arma el PDF del informe de cotización; se llama por HTTP interno ([README](../../services/file-converter/README.md)) | [ADR-017](../decisiones/017-cola-y-conversor-de-vistas-previas.md) |
| Amazon S3 | Guarda los archivos | [ADR-009](../decisiones/009-deploy-infrastructure.md) |
| Proveedor de correo | Envía el informe de cotización | [ADR-007](../decisiones/007-mail-integration.md) |
| Proveedor de WhatsApp | Envía el informe de cotización | [ADR-008](../decisiones/008-whatsapp-integration.md) |

```mermaid
flowchart LR
    FE["Frontend<br/>SPA React"]
    NG["Nginx"]
    BE["Backend<br/>NestJS"]
    DB["PostgreSQL"]
    PDF["Servicio PDF<br/>Python"]
    CONV["Conversor de vistas previas<br/>Python"]
    S3["Amazon S3"]
    MAIL[/Servidor de Correo/]
    WA[/Servidor de Mensajería/]

    FE --> NG
    NG --> BE
    BE --> DB
    BE -->|HTTP interno| PDF
    BE -->|HTTP interno| CONV
    BE --> S3
    CONV -->|URL firmadas| S3
    BE -->|Informe de cotización| MAIL
    BE -->|Informe de cotización| WA
```

| Dentro del alcance | Fuera del alcance |
| --- | --- |
| Organización del código y reglas de dependencia | Modelo de datos detallado ([DER](../database/der-sprint-1-2.md)) |
| Subsistemas, sus fronteras y cómo se comunican | Endpoints, campos y mensajes ([contrato vigente](../api-contract/), [OpenAPI](../api-contract/openapi/openapi.yaml)) |
| Errores, transacciones, reloj, configuración y nombres | Despliegue y CI ([ADR-009](../decisiones/009-deploy-infrastructure.md), [ADR-010](../decisiones/010-continuous-integration.md)) |
| Ubicación de autenticación y autorización | Reglas de permisos por rol ([matriz RBAC](../dominio/07-matriz-rbac.md)) |

---

## Bloques y responsabilidades

### Subsistemas

El backend es un **monolito modular**. El código de negocio vive en `backend/src/subsystems/`. Hay un subsistema por funcionalidad documentada, más `files` para los archivos. La justificación y la propiedad de las tablas están en [ADR-014](../decisiones/014-subsistemas.md).

| Subsistema | Responsabilidad | Estado |
| --- | --- | --- |
| `customers` | Rubros, fábricas, encargados y piezas | Implementado |
| `technical-catalog` | Materiales, tipos de proceso, tipo de cambio y parámetros del negocio | Implementado |
| `supplier` | Proveedores | Implementado |
| `identity` | Usuarios, roles, sesiones y empleados | Contratado en el Sprint 2 |
| `quoting` | Solicitudes, cotizaciones e ítems | En implementación: de la solicitud, el alta, la desestimación (elimina sus borradores y las piezas que solo figuraban en ellos), el listado (filtro por responsable, orden por fecha y aviso de ofertas vencidas), el detalle (con la desestimación, el aviso y el historial de cambios de estado), los usuarios asignables y la subida de documentación; de la cotización, el alta, la consulta (lista con filtros y responsables), la modificación, la baja y la emisión, el vencimiento automático, sus ítems, que son piezas individuales, conjuntos o reparaciones con componentes en varios niveles (la consulta informa `active` del material y de cada proveedor; el alta rechaza un material dado de baja y la modificación solo cuando cambia a otro `materialId`; conservar el mismo material dado de baja y cambiar otro campo se permite), sus condiciones comerciales, la búsqueda de piezas de la fábrica y el historial de cotizaciones de una pieza; de la orden de compra (CU-23), el registro del documento, su confirmación y el registro de la orden, que adjudica la cotización, fija el precio pactado de cada ítem y crea sus órdenes de trabajo en una sola transacción. La cotización devuelve además su orden de compra, la adjudicación y la orden de trabajo de cada ítem (puerto `ItemWorkOrders`) y su historial de estados (`QuotationHistoryReader`). Para las órdenes de trabajo, informa los datos del ítem cotizado, y el plan sin importes y los archivos de él y de sus componentes, en todos los niveles (`GetWorkOrderItemSummaries`, `GetWorkOrderItemData`, `FindItemIdsByDescription`). El historial de la solicitud (`history`, y la desestimación que sale de él) se lee con los puertos `RequestOffersReader` y `RequestHistoryReader`. Lo escriben el alta de la solicitud (CU-13); la creación, la emisión y la eliminación de un borrador (CU-14), con el paso de la solicitud a en cotización, su vuelta a pendiente o su cierre; el vencimiento automático (CU-22) y la adjudicación (CU-23), con el cierre que provocan; y la desestimación, con su motivo. Genera el informe al cliente de una cotización emitida (CU-20): arma lo que dice (`QuotationReport`, sin costos internos de fabricación), lo manda al conversor (`QuotationReportRenderer`), guarda el PDF en `files` (`ReportFiles`) y lo registra en `quote_document` |
| `work-orders` | Órdenes de trabajo, ejecución, remitos y facturas | En implementación: la consulta (listado con filtros e indicadores, y detalle, CU-19) y, para `quoting`, el alta de la orden de un ítem adjudicado con su primer cambio de estado (`CreateWorkOrder`) y la lectura por ítem (`GetWorkOrdersByQuoteItems`); también el control diario que marca las órdenes demoradas (`MarkDelayedWorkOrders`, CU-29). Se compone en [dos módulos](#dependencia-mutua-dos-módulos-en-work-orders). La ejecución, los remitos y las facturas, sin implementar |
| `reporting` | Reportes y consultas gerenciales, solo lectura | Propuesto |
| `files` | Archivos y su almacenamiento en S3 | En implementación: el registro, la confirmación y la limpieza de subidas, asociar archivos a una pieza y describirlos con su miniatura firmada, la cola de vistas previas (`ProcessPendingPreviews`, con un adaptador HTTP al [conversor](../../services/file-converter/README.md)) y la lectura por HTTP (`GET /files/{id}`, `/preview`, `/printable` y `/download`, con auditoría de la descarga). Un XLSX (categoría `OTHER`) queda en `NO_PREVIEW` al confirmarse, sin pasar por la cola. También guarda los archivos que genera el sistema, como el informe de cotización (`QUOTE_DOCUMENT`): reserva la clave en el lugar definitivo, los registra ya confirmados, firma su lectura y los descarta si no se llegan a registrar |

### Anatomía de un subsistema

Todos los subsistemas tienen la misma forma interna. Es deliberado: quien conoce uno sabe dónde buscar en los demás.

```
backend/src/subsystems/<subsistema>/
├── core/                         # No conoce NestJS, Prisma ni HTTP
│   ├── domain/
│   │   ├── entities/             # Agregados y entidades: reglas e invariantes
│   │   ├── value-objects/        # Datos que se validan al crearse (CUIT, mail…)
│   │   ├── ports/                # Clases abstractas: repositorios y necesidades externas
│   │   └── errors/               # Errores de dominio, sin códigos HTTP
│   └── application/
│       └── use-cases/            # Un caso de uso por clase, con un único execute()
└── infrastructure/               # Adaptadores: todo lo reemplazable
    ├── http/                     # Entrada: controllers, DTO, mappers de respuesta
    ├── scheduler/                # Entrada: tareas programadas
    ├── persistence/
    │   ├── prisma/               # Salida: repositorios y mappers Prisma ⇄ dominio
    │   └── in-memory/            # Fakes para los tests unitarios
    ├── acl/                      # Salida: adaptadores hacia otros subsistemas
    ├── external/                 # Salida: servicio de PDF, S3, correo, WhatsApp
    └── <subsistema>.module.ts    # Composición: qué implementación va en cada puerto
```

Cada subsistema crea solo las carpetas que necesita.

#### `core/domain/entities`: entidades

- Son clases con atributos privados y métodos que expresan **comportamiento** del negocio, no estructuras con *getters* y *setters*. Por ejemplo:
  - una cotización no tiene `setState()`, tiene `quote()`, `award()` y `markExpired()`;
  - cada método rechaza la transición si no es legal según la [máquina de estados](../dominio/06-maquinas-de-estado.md).
- El constructor es privado. Se crean con dos métodos estáticos:
  - `create(...)` para una entidad nueva: valida los invariantes.
  - `reconstruct(...)` para rehidratar desde la base.
- Lo que depende del tipo se resuelve con **polimorfismo**, no con `if` ni `switch`. Ejemplos:
  - `PlannedProcess.estimatedCost()` y `ProcessExecution.deviation()` en sus subclases (propio, tercerizado, pintado);
  - el Composite de `QuoteItem`.
- Ningún método hace entrada o salida, y ninguno lee el reloj del sistema: la fecha llega por parámetro, desde el [reloj](#reloj-y-zona-horaria).
- Ningún decorador de NestJS ni de Prisma.

#### `core/domain/value-objects`: objetos de valor

Representan un concepto que se define por su valor y tiene reglas propias.

- El molde es `Cuit` (`shared/domain/cuit.ts`): constructor privado, `create` que valida y normaliza, getters y `equals`.
- Cualquier `Cuit` que exista en memoria es válido. La validación ocurre una sola vez, al crearlo.

#### `core/domain/ports`: puertos

- **Son clases abstractas, no interfaces.** La misma clase es el tipo de TypeScript y el token de inyección de NestJS, así que no hace falta `Symbol` ni `@Inject`. Ejemplos: `SupplierRepository`, `CategoriesRepository`.
- **Hay dos tipos:**
  - repositorios del propio subsistema (`*.repository.ts`);
  - necesidades hacia afuera (`*.port.ts`).
- **Los declara el subsistema que los necesita, con su propio vocabulario.**
- **Se nombran por la necesidad del negocio, no por la tecnología.** Por ejemplo, `QuoteDocumentRenderer`, no `PdfServiceClient`.
- **Los tipos auxiliares** (parámetros, resultados) pueden vivir en el mismo archivo.

#### `core/application/use-cases`: casos de uso

Su función principal es **orquestar**: es la **clase de control** del Diseño de Sistemas. La correspondencia con las tres clases de análisis es:

| Clase de análisis | En este backend |
| --- | --- |
| Interfaz (*boundary*) | Adaptadores de entrada: controller HTTP o tarea programada |
| Control | Caso de uso |
| Entidad | Entidades y objetos de valor del dominio |

- Una clase por caso de uso, con **un único método público, `execute`**. Puede tener métodos privados.
- **Coordina, no decide:**
  - pide datos a los repositorios y puertos;
  - invoca métodos de las entidades;
  - persiste;
  - devuelve el resultado.

  Si un caso de uso tiene un `if` sobre una regla del negocio, esa decisión es de una entidad.
- **Recibe un tipo de entrada propio**, que se exporta desde el mismo archivo. Nunca recibe el DTO de HTTP.
- **Lleva `@Injectable()`.** Es la única concesión al framework dentro de `core`. `core/domain` no lleva decoradores.
- **Sus dependencias son obligatorias:** nunca hay un puerto opcional (`factoryQuery?`) que permita saltear una regla.
- `quoting` agrupa los suyos por agregado: `quote/`, `quote-item/` y `quote-request/`.

#### `infrastructure/http`: adaptador de entrada

El controller traduce un pedido HTTP a la invocación de un caso de uso, y el resultado a una respuesta. **No contiene reglas de negocio ni llama a Prisma.**

| Pieza | Qué hace |
| --- | --- |
| DTO de entrada | Validación **sintáctica** con class-validator: tipos, formatos, obligatoriedad, largos. El `ValidationPipe` global está en `app.setup.ts` |
| Dominio | Validación **semántica**. Por ejemplo, "el rubro está inactivo" |
| Mapper de respuesta | Clase con métodos estáticos que arma el cuerpo que define el contrato |

#### `infrastructure/persistence`: adaptador de salida

- **Repositorios Prisma** que implementan los puertos.
- **Mapper Prisma ⇄ dominio:** convierte los registros en entidades con `reconstruct` y las entidades en datos para Prisma. **Ningún modelo de Prisma sale de esta carpeta.**
- **Errores de Prisma:** se traducen a errores de dominio. Por ejemplo, `P2002` (violación de unicidad) pasa a ser un `ConflictError`.
- **Repositorios en memoria:** existen solo como *fakes* para los tests unitarios.

#### `infrastructure/acl`: adaptadores anticorrupción

Implementan los puertos que apuntan a otro subsistema. Ver [comunicación entre subsistemas](#entre-subsistemas-puerto-y-adaptador-anticorrupción).

#### `<subsistema>.module.ts`: composición

Es el único lugar que dice qué implementación va en cada puerto, con `{ provide: Puerto, useClass: Implementación }`. Hace tres cosas:

1. Enlaza puertos con implementaciones.
2. Declara los controllers.
3. Exporta los casos de uso que consumen otros subsistemas, y nada más.

### Kernel compartido (`shared/`)

`shared/` sin disciplina termina siendo el lugar donde va todo lo que no se supo dónde poner. Por eso tiene una regla de admisión: **solo entra lo genuinamente transversal y sin reglas de negocio**. Un concepto de un subsistema no entra a `shared/` aunque otro subsistema lo necesite; para eso están los puertos.

| Elemento | Ubicación | Estado |
| --- | --- | --- |
| `DomainError`, `DomainValidationError` y las familias del [modelo de errores](#modelo-de-errores) | `shared/domain/errors/` | Existen la base y las familias de validación, no encontrado, conflicto y regla de negocio; `ForbiddenActionError` y `LockedError`, pendientes |
| `Cuit`, `Mail`, `Phone` | `shared/domain/` | Existen |
| Paginación | `shared/domain/pagination.ts` | Existe, como función suelta (deuda) |
| Reloj (`ClockPort` y su implementación) | `shared/clock/` | Existe (`now`, `today`, `dateOf`, `endOfDay`) |
| Transacción (`TransactionManagerPort` y cliente de transacción) | `shared/` (dominio e infraestructura) | Existe (`PrismaTransactionManager` y `PrismaClientProvider`) |
| `AuthenticatedUser` (usuario de la sesión) | `shared/domain/` | Existe; lo deja el guard de sesión y se pide con `@CurrentUser()` (`shared/http/auth/`) |
| `PrismaService`, `PrismaModule` (global) | `shared/infrastructure/prisma/` | Existen |
| Filtro global de errores y *transforms* HTTP | `shared/http/` | Existen |

Fuera de `subsystems/` y `shared/` están:

- `main.ts`: arranque, CORS y apagado ordenado.
- `app.setup.ts`: pipe y filtro globales, compartidos con los tests.
- `app.module.ts`: composición raíz; solo importa módulos.
- `config/`: validación del entorno.
- `health/`: estado de la base.

---

## Relaciones e interacciones

### Reglas de dependencia

```mermaid
graph LR
    HTTP[infrastructure/http] --> APP[core/application]
    SCHED[infrastructure/scheduler] --> APP
    APP --> DOM[core/domain]
    PERS[infrastructure/persistence] -->|implementa| PORTS[domain/ports]
    ACL[infrastructure/acl] -->|implementa| PORTS
    EXT[infrastructure/external] -->|implementa| PORTS
```

En orden de importancia:

1. **`core/domain` no importa nada de `application` ni de `infrastructure`**, ni de NestJS, Prisma, class-validator o Express.
2. **`core/application` importa solo de `core/domain`.** Depende de los puertos, nunca de sus implementaciones, y no lanza excepciones HTTP de NestJS.
3. **`infrastructure` puede importar de `core`.** Es la única dirección permitida.
4. **Ningún subsistema importa el `core` de otro.**

**Cómo se verifican:**

- ESLint (`backend/eslint.config.mjs`, regla `no-restricted-imports` por capa). Corre en la CI y falla ante una violación de los puntos 1 a 3. Tiene huecos conocidos ([DA-07](#decisiones-pendientes)).
- La revisión del *pull request*, con la pregunta "¿hay algún import de infraestructura o de otro subsistema dentro de `core`?".

### Dentro de un subsistema: directo

Las entidades y los casos de uso de un mismo subsistema se usan directamente, sin puertos.

- **Los casos de uso** pueden usar los repositorios de cualquier agregado del subsistema y los puertos que necesiten. Por ejemplo, `CreateFactory` usa `CategoriesRepository` para comprobar que el rubro esté activo.
- **Las entidades nunca usan repositorios ni puertos.** Reciben por parámetro lo que necesitan.

### Entre subsistemas: puerto y adaptador anticorrupción

La comunicación entre subsistemas es **síncrona** y tiene cuatro piezas:

1. El consumidor declara el puerto en su `core/domain/ports`, con su vocabulario.
2. Un adaptador en `infrastructure/acl/` del consumidor implementa ese puerto.
3. El adaptador invoca un **caso de uso exportado** por el módulo del proveedor. Nunca usa su repositorio ni sus entidades.
4. El adaptador traduce entre los dos vocabularios, para que el modelo de un subsistema no se filtre en el otro.

```mermaid
sequenceDiagram
    participant UC as quoting/RegisterPurchaseOrder
    participant P as WorkOrderCreator<br/>(puerto, en quoting)
    participant A as WorkOrdersCreatorAdapter<br/>(quoting/infrastructure/acl)
    participant W as work-orders/CreateWorkOrder

    UC->>P: createFor(awardedItem)
    P->>A: implementación inyectada
    A->>A: traduce ítem → comando de work-orders
    A->>W: execute(command)
    W-->>A: resultado
    A-->>UC: referencia en términos de quoting
```

No se usan eventos de dominio. Si en el futuro un mismo hecho tiene varios efectos en otros subsistemas, se puede evaluar un mecanismo de publicación en el mismo proceso ([DA-02](#decisiones-pendientes)).

### Dependencias previstas

| Consumidor | Proveedor | Necesidad | Referencia |
| --- | --- | --- | --- |
| `quoting` | `customers` | Validar que el encargado y su fábrica existan y estén activos; buscar encargados y fábricas por nombre; registrar, buscar y eliminar las piezas de la fábrica | CU-13, CU-14, CU-14.1, CU-14.2 |
| `quoting` | `technical-catalog` | Material (con su `active`), tipo de proceso con su precio hora vigente, tipo de cambio, validez de la oferta y % de seña | RN13–RN22, RNF15 |
| `quoting` | `supplier` | Proveedor de cada componente: que exista, esté activo y sea del tipo que corresponde | RN19, RN20, RN22 |
| `quoting` | `identity` | Listar los Encargados de Cotización asignables; nombre del asignado a la solicitud y del responsable de la cotización | CU-13, CU-14.1 |
| `quoting` | `work-orders` | Crear la OT de cada ítem adjudicado; informar la de cada ítem en el historial de una pieza | RN33, C8 ([DA-02](#decisiones-pendientes)), CU-16 |
| `quoting`, `work-orders` | `files` | Registrar los archivos de solicitudes, piezas, cotizaciones y órdenes; hoy `quoting` registra, confirma y lista la documentación de las solicitudes y de las órdenes de compra, asocia archivos a las piezas del ítem y de sus componentes y los describe, bloquea y limpia los documentos de orden de compra, y guarda el PDF del informe de cotización | [ADR-014](../decisiones/014-subsistemas.md#subsistema-files) |
| `work-orders` | `quoting` | Datos del ítem adjudicado, su cotización, su pieza y su cliente, plan cotizado y archivos, para consultar las OT | CU-19, CU-29 ([DA-01](#decisiones-pendientes)) |
| `work-orders` | `identity` | Validar el empleado responsable de una ejecución propia | Modelo §2.5 |
| `work-orders` | `technical-catalog`, `supplier` | Proveedor y tipo de proceso reales | RN40 |

`customers`, `technical-catalog`, `supplier`, `identity` y `files` no dependen de otros subsistemas.

```mermaid
graph TD
    quoting --> customers
    quoting --> catalog[technical-catalog]
    quoting --> supplier
    quoting --> identity
    quoting --> workorders[work-orders]
    quoting --> files
    workorders --> quoting
    workorders --> identity
    workorders --> catalog
    workorders --> files
    reporting -.->|solo lectura| db[(PostgreSQL)]
```

#### Dependencia mutua: dos módulos en `work-orders`

`quoting` y `work-orders` se necesitan entre sí: el primero crea la OT al registrar la orden de compra (CU-23) y la muestra en el historial de una pieza (CU-16); el segundo muestra los datos del ítem cotizado (CU-19). Con un módulo por subsistema, los dos se importarían mutuamente. Por eso `work-orders` se compone en dos:

| Módulo | Contiene | Importa |
| --- | --- | --- |
| `WorkOrderRegistryModule` | Lo que usa `quoting`: `CreateWorkOrder` y `GetWorkOrdersByQuoteItems` | Ningún otro subsistema |
| `WorkOrdersModule` | La consulta (`WorkOrdersController`, `ListWorkOrders` y `GetWorkOrderDetail`) y el control diario de demoras (`MarkDelayedWorkOrders` y `MarkDelayedWorkOrdersScheduler`) | `QuotingModule`, `IdentityModule` |

```mermaid
graph LR
    wo[WorkOrdersModule] --> q[QuotingModule] --> reg[WorkOrderRegistryModule]
```

- **Sigue siendo un solo subsistema:** el dominio, los puertos y la persistencia son los mismos. Solo se divide la composición de NestJS.
- **Dónde va un caso de uso nuevo:** en `WorkOrderRegistryModule` si lo invoca `quoting`; si no, en `WorkOrdersModule`. `WorkOrderRegistryModule` nunca importa `QuotingModule` ni un módulo que dependa de él.
- **Por qué no `forwardRef()`:** NestJS toleraría el ciclo, pero seguiría existiendo, con el orden de inicialización y los imports circulares como riesgo.

### Propiedad del dato

- Hay una sola base de datos y un solo `schema.prisma`.
- Las claves foráneas entre tablas de distintos subsistemas están permitidas.
- Lo que no está permitido es que un subsistema **escriba** en una tabla ajena. La tabla que dice qué tablas escribe cada uno está en [ADR-014](../decisiones/014-subsistemas.md#propiedad-del-dato).
- El cliente de Prisma es único, así que técnicamente cualquier subsistema *podría* leer cualquier tabla. La regla se controla en la revisión de código.

### Archivos

`files` no tiene un alta genérica. El subsistema dueño de la entidad a la que pertenece el archivo la valida e invoca, por su ACL, los casos de uso de `files`:

1. **Pedir la subida:** el dueño valida el archivo y su entidad; `files` crea el registro sin confirmar y devuelve una URL firmada.
2. **Subir:** el navegador envía el contenido directo a S3, al contenedor de subidas.
3. **Confirmar:** el dueño valida su entidad; `files` comprueba que el original esté y que su tamaño coincida, lo copia al contenedor definitivo y marca el registro como confirmado. Si el dueño indica el tipo de documento, un archivo de otro tipo responde como inexistente y no se confirma.
4. **Procesar la vista previa:** el archivo confirmado queda en `PROCESSING` (salvo un XLSX, que no se procesa) y entra a la cola, que es la propia tabla `file` ([ADR-017](../decisiones/017-cola-y-conversor-de-vistas-previas.md)). `ProcessPendingPreviews` toma de a uno con `FOR UPDATE SKIP LOCKED`, llama al conversor por el puerto `PreviewGeneratorPort` (el conversor lee el original y escribe los derivados directo en S3) y deja el archivo en `READY` o `NO_PREVIEW`. Una falla definitiva (`422` del conversor) no se reintenta; una de infraestructura se reintenta hasta 4 intentos en total, con esperas de 1, 5 y 15 minutos. Un bloqueo de más de 10 minutos se retoma. Sin `FILE_CONVERTER_URL`, el procesamiento no toma archivos ni escribe la base: esperan en `PROCESSING`.

Las llamadas a S3 van **fuera** de la transacción. El control de permisos lo hacen los guards.

**Archivos confirmados que nadie usa.** Si un archivo se usa lo sabe solo su dueño, y `files` no puede leer las tablas del dueño. Por eso la limpieza la dispara el dueño (`PurgeUnusedPurchaseOrderDocuments`, de `quoting`) y el borrado lo hace `files` (`PurgeUnusedFiles`), que recibe una función `findInUse` para preguntar. Para que no se borre un archivo que se está empezando a usar, quien lo referencia lo bloquea con `HoldFile` dentro de su transacción, y la limpieza primero lo reserva, vuelve a preguntar por el uso y recién entonces borra ([guía de almacenamiento](almacenamiento.md#documentos-confirmados-que-nadie-usa)).

La **lectura** sí es de `files`: tiene su propio `FilesController` con los cuatro `GET /files/**`, abierto a cualquier usuario con sesión. Quién ve cada archivo lo decide `FileViewer` (permiso `file:read`) y quien no lo ve recibe el mismo `404` que un archivo inexistente. Las URL son firmadas: miniatura, vista y PDF imprimible 1 hora; descarga 5 minutos.

De esta forma, el `entity_id` polimórfico de la tabla `file` se valida en la aplicación, como exige la convención del esquema, y `files` no depende de nadie ([ADR-014](../decisiones/014-subsistemas.md#subsistema-files)).

Los buckets, las claves, los vencimientos y cómo mirar el almacenamiento en local están en la [guía de almacenamiento](almacenamiento.md).

### Tareas programadas

Las tareas que se disparan por tiempo usan `@nestjs/schedule` ([ADR-001](../decisiones/001-backend-framework.md), [ADR-025](../decisiones/025-procesos-automaticos.md)).

Las tareas implementadas son:

- `PurgeUnconfirmedFiles`, de `files`: corre cada hora y elimina el original subido y el registro de las subidas sin confirmar que tienen 24 horas o más.
- `ProcessPendingPreviews`, de `files`: corre cada 5 segundos, sin superponerse (`waitForCompletion`), y además se dispara sin esperarla al confirmar una subida. Un solo proceso hace una conversión por vez.
- `ExpireOverdueQuotations`, de `quoting`: corre todos los días a las 00:05, en la zona del negocio, y vence las cotizaciones cuya validez terminó (CU-22).
- `PurgeUnusedPurchaseOrderDocuments`, de `quoting`: corre cada hora y elimina el contenido y el registro de los documentos de orden de compra confirmados hace 24 horas o más que ninguna orden usa. Los que alguien descargó se conservan.
- `MarkDelayedWorkOrders`, de `work-orders`: corre todos los días a las 00:05, en la zona del negocio, y marca como demoradas las órdenes en un estado abierto cuya entrega pactada ya pasó, sin cambiar su estado (CU-29).

Toda tarea programada sigue la pauta de [ADR-025](../decisiones/025-procesos-automaticos.md#pauta-para-todo-proceso-automático):

- **Corre dentro del backend**, sin crontab del host, contenedores aparte ni servicios de AWS. El backend corre en una instancia EC2 siempre encendida ([ADR-009](../decisiones/009-deploy-infrastructure.md)), así que un temporizador interno es suficiente.
- **Son dos piezas del subsistema dueño:**
  - un **caso de uso** en `core/application/use-cases/`, que hace todo el trabajo y devuelve un resumen;
  - un ***scheduler*** en `infrastructure/scheduler/<accion>.scheduler.ts` (clase `<Accion>Scheduler`, en los `providers` del módulo). Es un **adaptador de entrada**, igual que un controller: solo dispara el caso de uso y registra el resultado. Captura cualquier error y no lo propaga. Molde: `PurgeUnconfirmedFilesScheduler`.
- **El decorador** es `@Cron(<expresión>, { name: '<accion-en-kebab-case>', waitForCompletion: true, timeZone })`. El `name` es único. `timeZone` (la de `APP_TIMEZONE`) es obligatorio si la tarea depende del día calendario, y no hace falta si depende solo del tiempo transcurrido.
- **El horario se fija en el código**, como constante junto al *scheduler*, sin una variable de entorno por tarea.
- **La fecha del negocio sale solo de `ClockPort`**, dentro del caso de uso: el *scheduler* no calcula ni pasa fechas. Las columnas `DATE` se comparan con `today()` como fecha, nunca con un instante.
- **El caso de uso** cumple tres propiedades:
  - **es idempotente:** cada cambio es una escritura condicional, y lo que lo acompaña (historial, efectos sobre otros registros) se hace solo si afectó la fila;
  - **se pone al día solo:** la condición describe el estado pendiente, no una fecha puntual;
  - **aísla cada registro:** cada uno en su propia transacción. Si uno falla, se registra en el log, queda como estaba y se sigue con el resto.
- **Los cambios son del sistema:** en el historial de estados, `changed_by_user_id` queda en `NULL` y la API muestra el actor `SYSTEM`.
- **Log:** una línea de resumen cuando cambió o falló algo y el error completo cuando falla la corrida entera. Si no hubo nada que hacer, no se escribe.
- **No corre al arrancar el backend** ni tiene un endpoint para dispararla a mano: la corrida perdida la recupera la siguiente.
- **Pruebas** (ninguna espera a que llegue la hora):
  - el caso de uso, con integración y el reloj fijo: fechas, corridas repetidas, recuperación y falla de un registro;
  - el *scheduler*, con una prueba unitaria: dispara el caso de uso, escribe el resumen y no propaga el error;
  - el módulo: la tarea queda programada con su nombre, expresión y, si corresponde, zona, leídos desde `SchedulerRegistry` (molde: `files.module.spec.ts`).

### Reporting: solo lectura

`reporting` es la **única excepción** a las reglas de comunicación. Cruza datos de varios subsistemas, así que no tiene dominio ni puertos: consulta la base directamente con modelos de lectura propios, con `$queryRaw` si hace falta ([ADR-003](../decisiones/003-orm.md)). Condiciones:

1. **Nunca escribe.**
2. **No impone invariantes.** Si un reporte necesita una regla, la regla vive en el subsistema dueño del dato.
3. **Sus modelos de lectura son solo de presentación** y no se reutilizan en otros subsistemas.
4. **Ningún otro subsistema puede invocar esta excepción como precedente.**

Consecuencia: `reporting` queda acoplado al esquema. Sus tests corren contra una base real para detectar cuando un cambio de columna lo rompe.

---

## Principios y restricciones

### Modelo de errores

> **Implementado en parte.** Existen `ValidationError`, `NotFoundError`, `ConflictError` y `BusinessRuleError`, el filtro global las traduce y las usan `quoting` y `files`. `ForbiddenActionError` y `LockedError` todavía no existen. El resto del código conserva varios modelos de error en paralelo, cada uno con su filtro de módulo (ver [desvíos](#desvíos-conocidos-del-código-actual)). Este modelo se diseñó para sumarse sin romper lo que existe.

**El dominio no conoce HTTP.** Un error de dominio no sabe que existe el código 404. Así, el mismo caso de uso se puede invocar desde un controller o desde una tarea programada sin arrastrar vocabulario HTTP.

Cada error de dominio extiende `DomainError` (`shared/domain/errors/domain.error.ts`) y lleva:

| Campo | Contenido |
| --- | --- |
| `code` | Identificador estable del catálogo del [contrato vigente](../api-contract/) (§5.3) y de `components/schemas/Error.yaml`. El frontend decide qué hacer según este campo |
| `message` | Texto **en español**, listo para mostrar en el frontend |
| `details` | Opcional: `[{ field, message }]` |

Los errores se agrupan en familias. Las familias son clases abstractas de `shared/domain/errors/`; cada error concreto de un subsistema extiende una de ellas.

| Familia | HTTP | Ejemplo |
| --- | --- | --- |
| `ValidationError` | 400 | Datos de una solicitud de cotización inválidos (`InvalidQuoteRequestData`). Es la única familia que lleva `details`. Extiende `DomainValidationError`, así los filtros de módulo que ya reconocen ese tipo la tratan como 400 |
| `NotFoundError` | 404 | Solicitud de cotización inexistente (`QuoteRequestNotFound`); archivo inexistente, sin confirmar o que el usuario no puede ver (`FileNotFound`); archivo sin PDF imprimible (`PrintableNotAvailable`) |
| `ConflictError` | 409 | Solicitud cerrada (`QuoteRequestClosed`), también al confirmar un documento; confirmar un archivo que no se subió (`FileNotUploaded`); vista previa que todavía no está lista o que el archivo no tiene (`PreviewNotReady`, `PreviewNotAvailable`) |
| `ForbiddenActionError` | 403 | Pendiente. Acción no permitida al rol, cuando depende del recurso |
| `BusinessRuleError` | 422 | Solicitante dado de baja (`RequesterInactive`); el archivo subido no tiene el tamaño declarado (`FileSizeMismatch`) |
| `LockedError` | 423 | Pendiente. Usuario bloqueado por intentos fallidos (RNF08) |

- **Dónde se traduce a HTTP.** En un único lugar para las familias: `DomainErrorTranslation`, que usa el `AllExceptionsFilter` global (`shared/http/filters/`). Reconoce la familia y arma el cuerpo de `Error.yaml`: `{ statusCode, error, code, message, details?, path, timestamp }`. `code` y `message` son los del error; el filtro no los cambia.
- **Un `DomainError` que no es de ninguna familia** no lo traduce el filtro global: responde 500. Por ejemplo, un `DomainValidationError` suelto, como el del CUIT, solo lo traducen los filtros de módulo que lo reconocen.
- **Errores que no son de dominio.** Una base caída o un servicio externo que no responde son errores de infraestructura: responden 500 o 502, registran el detalle en el log y no lo exponen.

**Convivencia con los filtros de módulo:**

- **Los filtros de módulo que ya existen siguen como están.** Reemplazarlos es una tarea aparte: no se hace al pasar por un módulo, ni se migran sus errores.
- **Un error nuevo** extiende una familia, y un controller nuevo no agrega filtro propio.
- **Un filtro de controller tiene prioridad sobre el global.** Si un error de familia sale por un controller con filtro propio, lo traduce ese filtro y no el global. `QuotingDomainErrorFilter` (cotizaciones, ítems, condiciones comerciales, responsables, piezas de una fábrica, orden de compra y desestimación de una solicitud) traduce por `code`, así que:
  - el `code` tiene que estar en sus listas; si no, responde 500;
  - el `409` de la desestimación agrega `blockingQuotations`, las cotizaciones que la impiden;
  - una validación puede informar varios campos: responde con la lista `issues` (la orden de compra) o `details` del error; si no trae ninguna, arma `details` con su `field`.

  Por eso, si un caso de uso que se invoca desde esos controllers empieza a lanzar un error de familia nuevo, se agrega su `code` a ese filtro, con el mismo status que le da su familia.

**Orden de los chequeos.** 401 → 400 de forma → 403 → 404 → 409/422 → 400 de contenido. Un pedido rechazado no escribe nada.

### Transacciones

Un caso de uso que escribe en varias tablas lo hace de forma atómica, pero el dominio no puede conocer la transacción de Prisma. Por eso existe el `TransactionManagerPort`:

- Vive en `shared/`, junto con el **cliente de transacción** basado en Prisma, y lo puede usar cualquier subsistema.
- El caso de uso envuelve la secuencia de escrituras en `runInTransaction(...)`.
- Los repositorios usan el cliente de la transacción activa.

Dos reglas de uso:

1. **No se llama a un servicio externo con una transacción abierta** (servicio de PDF, S3, correo, WhatsApp). Primero se confirma la transacción y después se llama al servicio.
2. **Las lecturas de validación se hacen antes de abrir la transacción.** Por ejemplo, comprobar que el cliente exista.

Las escrituras que pueden competir entre pedidos simultáneos se hacen con un `WHERE` condicional o con una restricción de la base, y el repositorio informa si escribió. Ejemplos: el número correlativo (RN04), el ID interno de pieza (RN06) y el bloqueo de inicio de sesión. Los casos concretos del Sprint 2 están en [cambios de base del Sprint 2, §7](../database/cambios-bdd-sprint2.md).

### Reloj y zona horaria

El dominio **nunca** llama a `new Date()`. Usa un `ClockPort` de `shared/clock/`, con cuatro operaciones: `now()`, `today()`, el día calendario de un instante (`dateOf()`) y el fin de día. Ese módulo resuelve la zona horaria del negocio, configurada en `APP_TIMEZONE`. Lo que la necesita al cargar una clase, como el `timeZone` del decorador de una tarea programada, usa `BUSINESS_TIME_ZONE`, del mismo módulo.

- Los instantes se guardan en UTC.
- Los vencimientos se calculan en la zona del negocio. Por ejemplo, una oferta que vence "el martes" vence al final del martes local.
- En los tests, el reloj se fija. Sin esto no se puede probar el vencimiento de una cotización (RN29) ni la demora de una OT.

### Persistencia

- Hay un único `backend/prisma/schema.prisma`.
- Las tablas y columnas van en `snake_case`, con `@@map` y `@map`; los modelos, en `PascalCase`.
- **Baja lógica:** las entidades principales tienen `isActive`, y su baja no las borra físicamente. **La API expone la baja con `DELETE`**, aunque sea lógica.
- **Borrados físicos:** los repositorios solo borran filas en estos casos:
  - `files`: el registro de una subida **nunca confirmada**, en la limpieza a las 24 horas, cuando al confirmar el tamaño no coincide con el declarado y al reemplazar un `REQUEST_PDF` pendiente. De los archivos **confirmados**, solo el documento de orden de compra que ninguna orden usa y nadie descargó, a las 24 horas de confirmado.
  - `identity`: los intentos de ingreso fallidos (`login_attempt`), cuando el ingreso tiene éxito; y las asignaciones de rol (`user_role`) al guardar un usuario existente, que se borran y se vuelven a crear en la misma transacción. Ningún caso de uso guarda todavía un usuario existente.
- **Cambios de esquema:** se modifica `schema.prisma` y después se genera la migración con `make migrate-create name=<nombre>`, que la crea sin aplicarla. El SQL a mano se agrega a esa migración solo para lo que Prisma no puede expresar: índices únicos parciales, CHECK, secuencias, triggers, funciones y `ALTER TYPE … ADD VALUE`. Nunca se edita una migración ya aplicada ([migraciones](../database/Prisma/Migrations.md)).
- **La IA nunca ejecuta migraciones** (`make migrate-*`, `prisma migrate`, `prisma db push`): edita `schema.prisma` y el SQL, y las migraciones las genera y aplica una persona. Además de estar escrito acá, lo bloquean las reglas `deny` de `.claude/settings.json` y el hook `.claude/hooks/guardia.mjs`.
- `$queryRaw` se usa solo para reportes o para SQL específico de PostgreSQL ([ADR-003](../decisiones/003-orm.md)).

### Configuración y registro de actividad

- **Validación al arranque.** Toda la configuración sale de variables de entorno y se valida al arrancar (`config/env.validation.ts`). La aplicación no arranca si falta una variable obligatoria.
- **Id de correlación.** Cada pedido debe llevar uno, y el log debe incluirlo. Está pendiente ([backlog de ingeniería, §7](../seguimiento/devops/backlog-devops.md#7-robustez-de-producción-antes-de-cargar-datos-reales)).
- **Datos que nunca se registran:** contraseñas, tokens ni el encabezado `Authorization`.

### Autenticación y autorización

La sesión y los permisos se rigen por [ADR-005](../decisiones/005-autentication.md), la [matriz RBAC](../dominio/07-matriz-rbac.md) y el [contrato vigente](../api-contract/) (§4).

Lo único que fija esta arquitectura es la regla de que **el filtrado de datos se hace en el backend, nunca solo en el frontend**. Por ejemplo, el taller (JT) no ve costos ni márgenes.

Falta definir dónde viven los guards y en qué capa se ocultan los campos ([DA-04](#decisiones-pendientes)).

### Nombres e idioma

- **El código va en inglés.** La documentación y los comentarios del código, **en español**, igual que los mensajes de error que ve el usuario.
- Los términos sin traducción limpia se conservan, y la correspondencia español→inglés debe registrarse en el glosario. Hoy no existe ([análisis SDD](../seguimiento/analisis-documentacion-sdd.md)).
- Los archivos **nuevos** siguen esta convención. Los existentes no se renombran: renombrarlos al pasar mezcla un refactor con una historia.

| Tipo | Patrón | Ejemplo |
| --- | --- | --- |
| Entidad | `<nombre>.entity.ts` | `quote.entity.ts` |
| Objeto de valor | `<nombre>.vo.ts` | `quote-number.vo.ts` |
| Puerto de repositorio | `<nombre>.repository.ts` | `quote.repository.ts` |
| Otro puerto | `<nombre>.port.ts` | `work-order-creator.port.ts` |
| Error | `<nombre>.error.ts` | `quote-not-awardable.error.ts` |
| Caso de uso | `<verbo>-<sustantivo>.use-case.ts` | `award-quote.use-case.ts` |
| DTO de entrada | `<caso-de-uso>.request.dto.ts` | `create-quote.request.dto.ts` |
| DTO o mapper de respuesta | `<nombre>.response.ts` | `quote.response.ts` |
| Repositorio Prisma | `prisma-<nombre>.repository.ts` | `prisma-quote.repository.ts` |
| Mapper Prisma | `<nombre>-prisma.mapper.ts` | `quote-prisma.mapper.ts` |
| Adaptador ACL | `<subsistema-destino>-<puerto>.adapter.ts` | `work-orders-creator.adapter.ts` |

### Programación orientada a objetos

- **El comportamiento vive en las clases del dominio.** No se agregan funciones sueltas que decidan reglas o armen respuestas.
- **Las funciones sueltas que existen hoy son deuda**, no un modelo a copiar: `isValidPage`, `isSupplierType`, `toCategoryResponse`, `toSupplierResponse`.
- **Única excepción:** los *callbacks* que exige el framework, como `bootstrap`, la función `validate` del `ConfigModule` y los *transforms* de class-transformer.

---

## Decisiones relevantes

El estado de cada decisión está en el encabezado de su ADR, y no se repite acá.

| Decisión | ADR |
| --- | --- |
| NestJS como framework | [ADR-001](../decisiones/001-backend-framework.md) |
| PostgreSQL | [ADR-002](../decisiones/002-data-base.md) |
| Prisma, con `$queryRaw` para reportes | [ADR-003](../decisiones/003-orm.md) |
| PDF en un servicio Python síncrono | [ADR-004](../decisiones/004-generate-pdf.md) |
| JWT y RBAC por guards | [ADR-005](../decisiones/005-autentication.md) |
| Correo saliente | [ADR-007](../decisiones/007-mail-integration.md) |
| WhatsApp saliente | [ADR-008](../decisiones/008-whatsapp-integration.md) |
| Docker Compose en EC2 y S3 | [ADR-009](../decisiones/009-deploy-infrastructure.md) |
| Integración continua | [ADR-010](../decisiones/010-continuous-integration.md) |
| Monolito modular con hexágono por subsistema | [ADR-013](../decisiones/013-arquitectura-interna-backend.md) |
| Subsistemas | [ADR-014](../decisiones/014-subsistemas.md) |
| Archivos de las solicitudes, piezas e ítems de cotización | [ADR-015](../decisiones/015-archivos-de-cotizacion.md) |
| Tabla `status`: los estados como datos | [ADR-016](../decisiones/016-tabla-de-estados.md) |
| Almacenamiento de objetos: emulador, buckets, credenciales y URL firmadas | [ADR-024](../decisiones/024-almacenamiento-de-objetos.md) |

### Decisiones pendientes

| ID | Tema | Qué falta decidir |
| --- | --- | --- |
| DA-01 | Frontera entre `quoting` y `work-orders` | Decidido en [ADR-014](../decisiones/014-subsistemas.md#referencias-y-pendientes): `purchase_order` es de `quoting`; `work_order` y su historial de estados son de `work-orders`, con una FK a `quote_item`. Falta: **(1)** resolver las consecuencias de cómo lee `work-orders` los datos de la cotización. La consulta de OT (CU-19) muestra la descripción, la cantidad, el código de la cotización, el plan cotizado, los archivos del ítem y sus componentes, y la fábrica, el encargado y la pieza. Decisión del equipo (2026-12-17): `work-orders` los pide a `quoting` por un puerto, con su adaptador en `infrastructure/acl/` que invoca un caso de uso exportado de `quoting`, y la OT no guarda copia. Con eso los dos subsistemas dependen uno del otro (la otra dirección es crear la OT al adjudicar, DA-02). El ciclo no llega a los módulos de NestJS: `QuotingModule` importa `WorkOrderRegistryModule` y `WorkOrdersModule` importa `QuotingModule` ([detalle](#dependencia-mutua-dos-módulos-en-work-orders)). Para filtrar el listado por la descripción, `work-orders` pide a `quoting` los ids de los ítems que cumplen (`FindItemIdsByDescription`). **(2)** El dueño de CompraDeMaterial, EjecucionProceso, Remito y Factura, cuando se diseñen. **(3)** El dueño de `part`: ADR-014 y el código lo asignan a `customers`; [BD3-05](../database/cambios-bdd-sprint3.md#2-decisiones-del-equipo) dice `quoting` |
| DA-02 | Creación de la OT al adjudicar (RN33, C8) | Puerto síncrono o evento en el mismo proceso. La recomendación es síncrono, porque C8 es atómica |
| DA-03 | Convenciones transversales de la API | Nombres de filtros (`name`, `nameContains`, `search`), activos por defecto, límite de página (100 en el contrato, 1000 en `openapi.yaml`), versionado y `restore`. La baja con `DELETE` ya está decidida |
| DA-04 | Autenticación y RBAC | Dónde viven los guards, cómo se verifica la sesión en cada pedido y en qué capa se ocultan los campos que JT no ve |
| DA-05 | Configuración tipada | Los `registerAs` de `config/jwt.config.ts` y `database.config.ts` no se cargan; `storage.config.ts` y `converter.config.ts` los carga `files`. La alternativa es que cada adaptador lea y valide sus propias variables |
| DA-06 | PDF, correo, WhatsApp y registro de envíos | Si son puertos de salida de `quoting` o un subsistema `notifications`. Falta además la entidad que registra los envíos (RNF21, [modelo §4](../dominio/05-modelo-de-dominio.md#4-observaciones-para-el-diseño)) |
| DA-07 | Reforzar ESLint | Hoy no hay regla contra imports entre subsistemas, `application` puede importar excepciones HTTP de `@nestjs/common` y los imports relativos (`../../persistence/...`) evaden la regla de `http` |
| DA-08 | Objetos de valor de identificador | `CategoryId`, `FactoryId` y `ManagerId` existen, se usan a medias y lanzan `Error` genérico. Falta decidir si se adoptan o se eliminan |

---

## Atributos de calidad y límites

### Requisitos que orientan la estructura

| Requisito | Cómo lo atiende la arquitectura |
| --- | --- |
| [RNF08–RNF09](../dominio/03-requerimientos.md) (autenticación, RBAC) | Guards en la entrada HTTP; filtrado de datos en el backend |
| [RNF10](../dominio/03-requerimientos.md) (trazabilidad) | Historial de cambios como parte del dominio. Ejemplo: historial de precios de tipos de proceso |
| [RNF11](../dominio/03-requerimientos.md) (integridad, dos decimales) | `TransactionManagerPort`, restricciones en la base y cálculo de importes en el dominio |
| [RNF13](../dominio/03-requerimientos.md) (registro de errores) | Filtro global y log sin datos sensibles |
| [RNF15](../dominio/03-requerimientos.md) (parámetros configurables) | Parámetros del negocio en `technical-catalog`, sin valores fijos en el código |

### Riesgos

| ID | Riesgo | Mitigación |
| --- | --- | --- |
| R-01 | La ceremonia hexagonal (5 a 7 archivos por ABMC) frena el avance | Usar `supplier` como molde. No inventar lógica para llenar capas: los catálogos simples tienen casos de uso delgados |
| R-02 | Conviven dos estilos (`customers` y `supplier`) y un módulo nuevo copia el equivocado | Lista de desvíos (abajo) y regla del flujo HU, que fija `supplier` como molde |
| R-03 | Acoplamiento síncrono con el servicio de PDF, S3 y los proveedores de mensajería | Nunca llamarlos con una transacción abierta. Definir el comportamiento ante fallas en DA-06 |
| R-04 | Traducción del dominio al inglés: dos personas traducen el mismo concepto de forma distinta | Glosario español→inglés obligatorio (falta crearlo). Por ejemplo, hoy *encargado* aparece como `Customer` en Prisma y `Manager` en el código |
| R-05 | `reporting` queda acoplado al esquema | Tests de `reporting` contra una base real |
| R-06 | `schema.prisma` único, que crece y genera conflictos de fusión | Avisar al equipo antes de fusionar un cambio de esquema |

### Desvíos conocidos del código actual

Lo que el código implementado no cumple de esta arquitectura. **No se corrige al pasar:** se corrige cuando se toca el módulo, o en una tarea propia.

| Desvío | Dónde | Regla que incumple |
| --- | --- | --- |
| Casos de uso que lanzan `BadRequestException` o `ConflictException` de NestJS | `customers/core/application/use-cases/` (`list-categories`, `deactivate-category`) | El dominio no conoce HTTP |
| Dos modelos de error: `DomainError` y `CategoryDomainError extends Error` | `customers/core/domain/errors/` (rubros) | Modelo de errores único |
| Filtros por módulo; uno con `@Catch()` que deduce el campo leyendo el texto del mensaje | `supplier/infrastructure/http/filters/` | Traducción en un único filtro |
| Ningún error emite `code` | Todos los filtros | Contrato, §5 |
| Puerto opcional que permite saltear la regla (`factoryQuery?`) | `DeactivateCategory` | Dependencias obligatorias |
| Puerto de consulta entre agregados del mismo subsistema (`FactoryQuery`) | `customers` | Dentro de un subsistema, acceso directo |
| Las entidades llaman a `new Date()` (`Manager.create`, `Manager.update`, valores por defecto de `Manager.reconstruct`; `Category`); `Manager` tiene *setters* públicos | `customers/core/domain/entities/` | Reloj inyectado; entidades ricas |
| Mapper Prisma dentro del repositorio; traducción de `P2002` a excepciones HTTP | `customers/infrastructure/persistence/prisma/categories-prisma.repository.ts` | Mapper aparte; error de dominio |
| Funciones sueltas | `shared/domain/pagination.ts`, `supplier-type.ts`, mappers HTTP | Programación orientada a objetos |
| Respuestas con formas distintas: ids como texto o número, `active` frente a `isActive`, timestamps presentes o no | Encargados (`isActive`) frente a fábricas, rubros y proveedores | Contrato |
| Archivos sin la convención de nombres (`category.ts`, `create-category.dto.ts`) | `customers`, `supplier` | Nombres; no se renombran |
| El id de correlación no existe todavía | `shared/` | Registro de actividad |

---

## Documentación relacionada

- **Decisiones:** [ADR-013](../decisiones/013-arquitectura-interna-backend.md) (estilo) y [ADR-014](../decisiones/014-subsistemas.md) (subsistemas).
- **Contrato:** [contrato vigente de la API](../api-contract/) (el `API_CONTRACT_SPRINT_<n>.md` de número más alto) y [OpenAPI](../api-contract/openapi/openapi.yaml).
- **Base de datos:** [DER](../database/der-sprint-1-2.md), [cambios del Sprint 2](../database/cambios-bdd-sprint2.md) y [migraciones](../database/Prisma/Migrations.md).
- **Dominio:** [reglas de negocio](../dominio/02-reglas-de-negocio.md), [casos de uso](../dominio/04-actores-y-casos-de-uso.md), [modelo](../dominio/05-modelo-de-dominio.md), [máquinas de estado](../dominio/06-maquinas-de-estado.md) y [matriz RBAC](../dominio/07-matriz-rbac.md).
- **Pruebas:** [pruebas del backend](../testing/pruebas-backend.md) y [suite de integración](../../backend/test/README.md).
- **Desarrollo:** [`backend/README.md`](../../backend/README.md) y la skill [`implementar-hu-backend`](../../.claude/skills/implementar-hu-backend/SKILL.md).
- **Estado de la documentación:** [análisis SDD](../seguimiento/analisis-documentacion-sdd.md).
