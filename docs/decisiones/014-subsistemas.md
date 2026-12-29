# ADR-014 — Subsistemas del backend

**Fecha:** 2026-10  
**Estado:** Propuesta  
**Responsables de la decisión:** Equipo técnico

---

## Contexto y problema

El backend es un monolito modular. Cada subsistema es un hexágono propio ([ADR-013](013-arquitectura-interna-backend.md)). Falta fijar **cuáles son esos subsistemas**: qué agregados agrupa cada uno y qué tablas puede escribir. Sin ese mapa, cada integrante decide dónde poner una entidad nueva, y las fronteras se definen por accidente.

Hoy existen dos subsistemas:

- `customers`: rubros, fábricas, encargados y piezas.
- `supplier`: proveedores.

El documento [visión general de arquitectura](../arquitectura/overview.md#backend) lista otros cinco módulos (`identity`, `customers`, `employees`, `supplier`, `technicalCatalog`). Esa lista no coincide con el código ni con la documentación funcional.

La documentación de [funcionalidades](../funcionalidades/) ya divide el negocio en áreas con reglas y casos de uso propios. Es la partición que el equipo usa para hablar del sistema y para repartir el trabajo.

Los archivos (pedido en PDF, planos, fotos de la pieza patrón, modelos 3D) se guardan en S3 ([ADR-009](009-deploy-infrastructure.md)). Pertenecen a entidades de distintas áreas: solicitud, pieza, cotización y orden de trabajo. La tabla `file` los vincula de forma polimórfica, mediante `entity_type` + `entity_id`, sin clave foránea real.

## Decisión

**Un subsistema por funcionalidad documentada, más un subsistema `files` para los archivos.**

| Carpeta (`backend/src/subsystems/`) | Funcionalidad | Agregados del dominio | Estado |
| --- | --- | --- | --- |
| `customers` | [Clientes, fábricas y rubros](../funcionalidades/clientes.md) | Rubro, FabricaCliente, EncargadoCliente, Pieza (las piezas son de la fábrica y llevan su id) | Implementado |
| `technical-catalog` | [Catálogos técnicos](../funcionalidades/catalogos-tecnicos.md) | Material, TipoProceso (con su historial de precio), cotización del dólar y parámetros del negocio (RNF15: validez de la oferta, % de seña) | Materiales y tipos de proceso implementados; el resto, contratado en el Sprint 2 y sin implementar |
| `identity` | [Usuarios y empleados](../funcionalidades/usuarios-y-empleados.md) | Usuario, Rol, Sesión, RefreshToken, Empleado | Contratado en el Sprint 2, sin implementar |
| `supplier` | Proveedores | Proveedor | Implementado |
| `quoting` | [Solicitudes y cotizaciones](../funcionalidades/cotizaciones.md) | SolicitudCotizacion, Cotizacion, ItemCotizacion (Composite), OrdenDeCompra, Descuento, HistorialCambio, ProcesoPlanificado, Repuesto | En implementación: ítems de cotización (CU-14.1) |
| `work-orders` | [Órdenes de trabajo](../funcionalidades/ordenes-de-trabajo.md) | OrdenDeTrabajo (con su historial de estados), EjecucionProceso, Remito, Factura | Propuesto |
| `reporting` | [Reportes](../funcionalidades/reportes.md) | Ninguno: solo modelos de lectura | Propuesto |
| `files` | Transversal; sin funcionalidad propia | Archivo (tabla `file`) y su almacenamiento en S3 | Implementado para la documentación de las solicitudes (CU-13, CU-14.1): subida en dos pasos, confirmación, limpieza programada, asociación con una pieza y miniaturas firmadas. Sin generación de vistas previas ni descarga |

Notas sobre la tabla:

- Los nombres de carpeta están en inglés y en *kebab-case*. Los de los agregados son los del [modelo de dominio](../dominio/05-modelo-de-dominio.md).
- `identity` reúne usuarios y empleados porque la funcionalidad es una sola. La regla de que la baja del empleado desactiva su usuario ([RN44](../dominio/02-reglas-de-negocio.md)) se resuelve **dentro** del subsistema, sin puertos.
- `reporting` es la única excepción a la regla general: lee la base directamente y nunca escribe. El detalle está en la [arquitectura del backend](../arquitectura/backend.md#reporting-solo-lectura).

### Propiedad del dato

Cada subsistema escribe solo en sus tablas. Las claves foráneas entre tablas de distintos subsistemas están permitidas.

| Subsistema | Tablas que escribe |
| --- | --- |
| `customers` | `category`, `factory_customer`, `manager_customer`, `part` |
| `supplier` | `supplier` |
| `technical-catalog` | `material`, `process_type`, `process_type_price_history`, `exchange_rate` |
| `identity` | `employee`, `app_user`, `role`, `permission`, `role_permission`, `user_role`, `user_session`, `refresh_token`, `login_attempt` |
| `quoting` | `quote_request`, `quote`, `quote_item`, `quoted_material`, `quoted_own_process`, `quoted_outsourced_process`, `quoted_painting`, `quoted_spare_part`, `quoted_item_file`, `purchase_order`, `quote_document`, `quote_request_status_change`, `quote_status_change` y las demás tablas de cotización que se creen |
| `work-orders` | `work_order`, `work_order_status_change` y las tablas de ejecución, remito y factura que se creen |
| `files` | `file` |
| `reporting` | Ninguna |

### Subsistema `files`

- **Qué tiene.** Es dueño de la tabla `file` y de **un único puerto de almacenamiento**, `FileStoragePort`. La implementación de producción usa S3. En desarrollo se usa SeaweedFS, que expone la API de S3 (`make storage-up`), así que el mismo adaptador sirve para los dos entornos: [`storage.config.ts`](../../backend/src/config/storage.config.ts) configura el *endpoint* del backend, el *endpoint* público de las URL firmadas y dos contenedores: el de las subidas, cuyo contenido es temporal, y el de los archivos confirmados. Ningún otro subsistema usa el SDK de S3. El emulador, los buckets, las credenciales y los vencimientos están en [ADR-024](024-almacenamiento-de-objetos.md).
- **Qué ofrece.** Casos de uso que exporta su módulo y que invoca el subsistema dueño de la entidad, por su adaptador anticorrupción. `files` no tiene endpoints HTTP propios.

  | Caso de uso | Qué hace |
  | --- | --- |
  | Registrar una subida | Crea el registro del archivo, sin confirmar, y entrega una URL firmada para que el navegador suba el contenido directo al almacenamiento. Si la entidad admite un solo archivo de ese tipo (el PDF de la solicitud), un índice único parcial de la base lo garantiza |
  | Confirmar una subida | Comprueba que el contenido llegó con el tamaño declarado, lo copia al contenedor definitivo y marca el archivo como confirmado. Confirmar dos veces devuelve el mismo resultado |
  | Listar los archivos confirmados | Los de una o varias entidades. Los sin confirmar no se muestran |
  | Asociar archivos a una pieza | Ver [ADR-015](015-archivos-de-cotizacion.md) |
  | Describir archivos por id | Para los ítems de cotización |
  | Limpiar las subidas sin confirmar | Tarea programada de `files`, cada hora: elimina el contenido subido y el registro de las subidas que no se confirmaron en 24 horas. Nunca toca el contenedor definitivo |
  | Bloquear un archivo en uso | Lo pide el dueño de la entidad dentro de su transacción, antes de empezar a usar un archivo confirmado, para que la limpieza de los sin usar no lo borre |
  | Eliminar los confirmados sin usar | Elimina el contenido y el registro de los archivos de un tipo, confirmados hasta una fecha, que el dueño informa que no usa. Conserva los descargados. La tarea programada es del dueño (hoy `quoting`, cada hora, para el documento de la orden de compra) |

- **Miniaturas.** Cuando la vista previa de un archivo está lista, `files` entrega su miniatura como URL firmada de 1 hora. **La generación de miniaturas y vistas previas no está implementada:** un archivo confirmado queda en procesamiento. La cola y los conversores necesitan su propio ADR (P-09 del contrato).
- **Qué no expone.** No hay un alta genérica de archivos: el registro de una subida lo pide siempre el subsistema dueño de la entidad.
- **Quién valida la entidad.** Lo hace el subsistema dueño de la entidad a la que pertenece el archivo. Primero valida esa entidad: que exista, que admita archivos y que el usuario tenga permiso. Después invoca, mediante su adaptador anticorrupción, el caso de uso de registro de `files`. Por ejemplo, para la documentación de una solicitud, `quoting` valida la solicitud y llama a `files`.
- **Por qué así.** `entity_id` se valida donde está el conocimiento sobre esa entidad, y `files` no depende de ningún otro subsistema.
- **Capas.** El dominio (la entidad del archivo y sus reglas, los errores y los puertos del repositorio y del almacenamiento) no conoce S3 ni Prisma. Los casos de uso usan solo esos puertos y el reloj. S3, Prisma, la configuración y la tarea programada viven en la infraestructura del subsistema.
- **Orden de las operaciones.** El contenido no pasa por el backend: lo sube el navegador con la URL firmada y la copia al contenedor definitivo la hace el almacenamiento. Las operaciones sobre el almacenamiento se hacen **fuera** de las transacciones de base de datos. Las carreras entre pedidos se resuelven con escrituras condicionales, como confirmar una sola vez o reservar un archivo antes de limpiarlo, y con el índice único parcial.

## Alternativas consideradas

### Para la partición

- **Un subsistema por entidad del modelo de dominio.** Produciría decenas de módulos con fronteras artificiales. Por ejemplo, ItemCotizacion separado de Cotizacion, cuando sus reglas cambian juntas.
- **Los módulos de la visión general de arquitectura.** Separa `employees` de `identity` y `supplier` de `technicalCatalog`, lo que no coincide con las funcionalidades documentadas.

### Para los archivos

| Alternativa | Por qué no se eligió |
| --- | --- |
| Registro de validadores: `files` expone un alta genérica y valida `entity_id` con un validador por `entity_type`, que implementa cada subsistema dueño | `files` pasaría a depender de todos los subsistemas que tienen archivos |
| Tablas puente con FK real (`part_file`, `quote_request_file`, …) | Requiere una migración del esquema y contradice la convención actual de FK polimórfica |
| Archivos como infraestructura dentro de `shared/` | Rompe la regla de admisión de `shared/`: el tipo de documento (`DocumentType`) es un concepto del negocio |

## Consecuencias

- Una persona asignada a una funcionalidad trabaja, en general, dentro de un único subsistema.
- `technical-catalog` e `identity` agrupan varios agregados. Su módulo NestJS va a ser más grande que el resto. Se acepta porque sus reglas cambian juntas.
- La integridad de `file.entity_id` sigue sin estar garantizada por la base de datos. Depende de que todo alta pase por el subsistema dueño de la entidad.
- La tabla de módulos de la [visión general de arquitectura](../arquitectura/overview.md#backend) queda desactualizada respecto de esta decisión.

## Referencias y pendientes

- [Arquitectura del backend](../arquitectura/backend.md) y [ADR-013](013-arquitectura-interna-backend.md).
- **`supplier` queda como subsistema propio** (decisión del equipo, 2026-12-07): muchos subsistemas dependen de los proveedores y su granularidad es la de los demás. Cancela [A-05](../seguimiento/pendientes-actuales.md#a-05--p2--mover-supplier-a-technical-catalog).
- **Frontera entre `quoting` y `work-orders`** (decisión del equipo, 2026-12-17). La orden de compra (`purchase_order`) es de `quoting`: se registra en la misma transacción que cambia el estado de la cotización y fija los precios pactados de sus ítems. La orden de trabajo y su historial (`work_order`, `work_order_status_change`) son de `work-orders`. `work_order.quote_item_id` es una clave foránea hacia `quote_item` (`RESTRICT`) y `work-orders` nunca escribe tablas de `quoting`. El historial de estados es una tabla por entidad, cada una del subsistema dueño de esa entidad: `quote_request_status_change` y `quote_status_change` de `quoting`, `work_order_status_change` de `work-orders` ([cambios de la base del Sprint 4](../database/cambios-bdd-sprint4.md#10-subsistemas-y-adr)). La consulta de OT (CU-19) pide los datos de la cotización, la pieza y el cliente a `quoting` por un puerto de `work-orders` y su adaptador anticorrupción, sin copiarlos en la OT; los dos subsistemas pasan a depender uno del otro. Lo que sigue abierto (compra de material, ejecución, remito y factura, y cómo se resuelve ese ciclo entre módulos) queda en [DA-01](../arquitectura/backend.md#decisiones-pendientes).
- **Creación de la orden de trabajo al adjudicar un ítem** ([RN33](../dominio/02-reglas-de-negocio.md), transición C8 de la [máquina de estados](../dominio/06-maquinas-de-estado.md)): [DA-02](../arquitectura/backend.md#decisiones-pendientes).
