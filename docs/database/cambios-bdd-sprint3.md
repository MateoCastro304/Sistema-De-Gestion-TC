# Cambios en la base de datos para el Sprint 3

| Campo      | Valor                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Estado     | Aplicado en `schema.prisma` (05/12/2026). Migración A pendiente de crear y aplicar (§9). [ADR-015](../decisiones/015-archivos-de-cotizacion.md) aceptada |
| Fuentes    | [API Contract Sprint 3](../api-contract/API_CONTRACT_SPRINT_3.md), [reglas de negocio](../dominio/02-reglas-de-negocio.md), historias de `docs/dominio/historias-de-usuario/sprint3/`, [modelo de dominio](../dominio/05-modelo-de-dominio.md) y `backend/prisma/schema.prisma` |
| Base       | [Cambios del Sprint 2](cambios-bdd-sprint2.md): sus criterios y convenciones se mantienen                                                    |
| Diagrama   | [DER Sprint 3](der-sprint-3.md)                                                                                                             |

## Índice

1. [Criterios](#1-criterios)
2. [Decisiones del equipo](#2-decisiones-del-equipo)
3. [Enums](#3-enums)
4. [Tablas de la migración A](#4-tablas-de-la-migración-a)
5. [Correlativos y contadores](#5-correlativos-y-contadores)
6. [Restricciones](#6-restricciones)
7. [Reglas que quedan en la aplicación](#7-reglas-que-quedan-en-la-aplicación)
8. [Migración B: fábricas](#8-migración-b-fábricas)
9. [Plan de migraciones](#9-plan-de-migraciones)
10. [Pendientes](#10-pendientes)

---

## 1. Criterios

Los del [Sprint 2](cambios-bdd-sprint2.md#1-criterios-del-diseño), sin cambios:

- La base garantiza los invariantes declarativos (PK, FK, `UNIQUE`, `NOT NULL`,
  `CHECK`); la aplicación ejecuta las reglas de negocio. **Sin triggers,
  funciones ni extensiones.**
- Tablas en singular y `snake_case`; enums con sufijo `_enum`; identificadores
  enteros autoincrementales, salvo `file` (UUID).
- Instantes en `TIMESTAMPTZ(6)`. **Fechas de calendario en `DATE`** (fecha de
  solicitud, de cotización y vencimiento): el contrato las trata como días de
  Córdoba (D-74).
- Importes en `NUMERIC(12,2)`; horas, litros y cantidades decimales en
  `NUMERIC(10,2)`; porcentajes en `NUMERIC(5,2)`. Cantidades de unidades, plazos
  y días, `INTEGER`.
- Textos comparados sin mayúsculas ni acentos: columna normalizada que calcula la
  aplicación (`*_key`), como en el Sprint 2 (§6 de ese documento).
- Dueño de cada tabla según [ADR-014](../decisiones/014-subsistemas.md): cada
  subsistema escribe solo las suyas. Las FK entre subsistemas están permitidas.

## 2. Decisiones del equipo

Definidas el 05/12/2026:

| # | Decisión |
| - | -------- |
| BD3-01 | `file.id` sigue siendo **UUID**; el contrato lo expone como texto (D-91). |
| BD3-02 | **No hay archivos sueltos**: la solicitud se registra primero y su documentación se sube después, ya asociada (D-57, D-87). `entity_type` y `entity_id` siguen siendo obligatorios. |
| BD3-03 | Un archivo se asocia **como máximo a una pieza**: columna `file.part_id`, sin tabla `part_file` (D-94, [ADR-015](../decisiones/015-archivos-de-cotizacion.md)). |
| BD3-04 | Cada ítem conserva qué archivos usó: tabla `quoted_item_file` con clave `(quote_item_id, file_id)` (opción b). |
| BD3-05 | La tabla `part` es de `quoting` (cierra DA-01 para la pieza). |
| BD3-06 | El estado de la solicitud **se guarda** en una columna, actualizada por los métodos de la entidad. |
| BD3-07 | El ítem tiene **una tabla por tipo de componente**, todas con el prefijo `quoted_`: material (1), procesos propios (0..*), tercerizados (0..*), pintura (0..1) y repuestos (0..*). |
| BD3-08 | Los componentes 0..* tienen clave `(quote_item_id, id)`, con `id` correlativo dentro del ítem que **no se reutiliza**; los contadores viven en `quote_item` (§5). |
| BD3-09 | Dos migraciones: **A** (cotizaciones, archivos y sesión) y **B** (fábricas, junto con la implementación del fix de fábricas). |
| BD3-10 | La base **se reinicia**: no hay datos que migrar. |
| BD3-11 | Los estados **no son enums**: viven en la tabla `status` (`name`, `scope`), con FK simple desde cada tabla ([ADR-016](../decisiones/016-tabla-de-estados.md), propuesta). Cada subsistema escribe las filas de su `scope`. |

## 3. Enums

| Enum | Valores | Cambio |
| ---- | ------- | ------ |
| `status_scope_enum` | `QUOTE_REQUEST`, `QUOTE`, `PREVIEW` | Nuevo (BD3-11). `WORK_ORDERS` se suma con las órdenes de trabajo |
| `currency_enum` | `ARS`, `USD` | Nuevo |
| `item_type_enum` | `SINGLE_PART`, `ASSEMBLY`, `REPAIR` | Nuevo |
| `measure_unit_enum` | `KG`, `M` | Nuevo |
| `preview_format_enum` | `PDF`, `GLB`, `IMAGE` | Nuevo |
| `document_type_enum` | `REQUEST_PDF`, `DRAWING`, `PATTERN_PHOTO`, `MODEL_3D` | Cambia: eran `BLUEPRINT`, `REFERENCE_PART_PHOTO`, `DESIGN_3D` y `OTHER`. Con la base reiniciada, el SQL que genera Prisma alcanza |
| `session_end_reason_enum` | Suma `PASSWORD_CHANGED` | Cambia (D-55) |
| `entity_type_enum` | `QUOTE_REQUEST`, `PART`, `QUOTE`, `WORK_ORDER` | Sin cambios. En este sprint solo se usa `QUOTE_REQUEST` |

La clase de vista del archivo (`FileCategory` del contrato) **no se guarda**: sale
de la extensión.

### 3.1 `status` (BD3-11)

| Columna | Tipo | Nulo | Notas |
| ------- | ---- | :--: | ----- |
| `id` | `INTEGER` autoincremental | No | PK. El código no lo fija: busca por `(scope, name)` |
| `name` | `VARCHAR(40)` | No | El código del estado, el mismo que informa la API |
| `scope` | `status_scope_enum` | No | Área a la que pertenece el estado |

`UNIQUE (scope, name)`. Las 12 filas las carga el seed mínimo (`backend/prisma/seed/minimal.sql`, `npx prisma db seed`), que corre en el deploy, en desarrollo y en los tests de integración. La migración no inserta filas:

| `scope` | `name` |
| ------- | ------ |
| `QUOTE_REQUEST` | `PENDING`, `IN_QUOTATION`, `CONCLUDED`, `DISMISSED` |
| `QUOTE` | `DRAFT`, `QUOTED`, `EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED` |
| `PREVIEW` | `PROCESSING`, `READY`, `NO_PREVIEW` |

Dueño: cada subsistema, las filas de su `scope` (`quoting`: `QUOTE_REQUEST` y
`QUOTE`; `files`: `PREVIEW`). Que una fila sea del `scope` que corresponde a la
columna que la usa lo valida la entidad: no hay FK compuesta.

## 4. Tablas de la migración A

### 4.1 `file` (dueño `files`): cambios

| Columna | Tipo | Nulo | Cambio | Para qué |
| ------- | ---- | :--: | ------ | -------- |
| `document_type` | `document_type_enum` | No | Valores nuevos | Grupo de la solicitud (pedido, plano, foto, 3D) |
| `entity_type`, `entity_id` | | No | Sin cambios | La entidad dueña: en este sprint, la solicitud |
| `part_id` | `INTEGER` | Sí | Nueva. FK → `part`, `ON DELETE SET NULL` | Pieza a la que quedó asociado (BD3-03) |
| `uploaded_by_user_id` | `INTEGER` | No | Nueva. FK → `app_user`, `RESTRICT` | Quién pidió la subida |
| `upload_confirmed_at` | `TIMESTAMPTZ(6)` | Sí | Nueva | `NULL` mientras la subida no se confirmó: el archivo no se muestra y se limpia a las 24 horas |
| `preview_status_id` | `INTEGER` | No | Nueva. FK → `status` (scope `PREVIEW`), sin `DEFAULT` | Estado de la vista previa (`PROCESSING` al crearse) |
| `preview_format` | `preview_format_enum` | Sí | Nueva | Formato de la vista web, cuando está lista |
| `thumbnail_key`, `preview_key`, `printable_key` | `VARCHAR(1024)` | Sí | Nuevas | Claves en S3 de los derivados |
| `processing_error` | `VARCHAR(1000)` | Sí | Nueva | Último error de conversión (no se expone) |
| `processed_at` | `TIMESTAMPTZ(6)` | Sí | Nueva | Cuándo terminó el procesamiento |
| `uploaded_at` | | | **Se quita** | Repetía `created_at` |

Índices nuevos: `(entity_type, entity_id)` (documentación de una solicitud),
`(part_id)` (planos de una pieza) y `(upload_confirmed_at, created_at)` (limpieza
de subidas sin confirmar).

### 4.2 `file_download` (dueño `files`, nueva)

Auditoría de descargas (D-89). Solo `INSERT`: no hay operación que la modifique.

| Columna | Tipo | Nulo | Notas |
| ------- | ---- | :--: | ----- |
| `id` | `BIGINT` autoincremental | No | PK |
| `file_id` | `UUID` | No | FK → `file`, `RESTRICT` |
| `user_id` | `INTEGER` | No | FK → `app_user`, `RESTRICT` |
| `downloaded_at` | `TIMESTAMPTZ(6)` | No | `DEFAULT now()` |

Índice `(file_id, downloaded_at)`.

### 4.3 `quote_request` (dueño `quoting`): cambios

| Columna | Tipo | Nulo | Cambio |
| ------- | ---- | :--: | ------ |
| `number` | `INTEGER` | No | Nueva. `UNIQUE`. El `COT-n` del contrato (§5) |
| `status_id` | `INTEGER` | No | Nueva. FK → `status` (scope `QUOTE_REQUEST`), sin `DEFAULT`; la entidad la crea en `PENDING` (BD3-06) |
| `manager_factory_id`, `manager_customer_id` | `INTEGER` | No | Sin cambios: FK compuesta → `manager_customer` |
| `assigned_user_id` | `INTEGER` | No | Nueva. FK → `app_user`, `RESTRICT`. Encargado de Cotización asignado (RN48) |
| `request_date` | `DATE` | No | Renombrada (era `req_date`) |
| `customer_reference` | `VARCHAR(60)` | Sí | Renombrada (era `order_number`, `VARCHAR(50)`) |
| `description` | `VARCHAR(1000)` | No | Renombrada (era `descp`, `VARCHAR(200)` y nula) |
| `description_key` | `VARCHAR(1000)` | No | Nueva. Descripción normalizada, para `search` |
| `last_quote_sequence` | `INTEGER` | No | Nueva, `DEFAULT 0`. Contador de cotizaciones (§5) |
| `dismissed_at` | `DATE` | Sí | Nueva. Desestimación (CU-62, sprint posterior) |
| `dismissal_reason` | `VARCHAR(500)` | Sí | Nueva |
| `dismissed_by_user_id` | `INTEGER` | Sí | Nueva. FK → `app_user` |
| `created_by_user_id` | `INTEGER` | No | Nueva. FK → `app_user`. Trazabilidad (D-43) |
| `is_active` | | | **Se quita**: una solicitud no se da de baja, se desestima |

Índices: `(status)`, `(assigned_user_id)` y `(request_date DESC, number DESC)`
(orden de los listados).

### 4.4 `part` (dueño `quoting`, nueva)

| Columna | Tipo | Nulo | Notas |
| ------- | ---- | :--: | ----- |
| `id` | `INTEGER` autoincremental | No | PK |
| `factory_id` | `INTEGER` | No | FK → `factory_customer`, `RESTRICT` |
| `drawing_number` | `VARCHAR(60)` | Sí | Tal como se ingresó. `NULL` en una pieza sin plano |
| `drawing_key` | `VARCHAR(60)` | Sí | Plano normalizado: minúsculas, sin acentos, sin espacios ni guiones (RN06) |
| `revision` | `VARCHAR(20)` | Sí | |
| `revision_key` | `VARCHAR(20)` | No | Normalizada; `''` si no hay revisión |
| `variant` | `VARCHAR(500)` | Sí | Descripción de la diferencia (RN07) |
| `variant_key` | `VARCHAR(500)` | No | Normalizada; `''` si no es variante |
| `internal_sequence` | `SMALLINT` | Sí | Correlativo por fábrica de las piezas sin plano (1 a 9999) |
| `internal_code` | `VARCHAR(8)` | Sí | `OXY-0001`: código de la fábrica + correlativo |
| `name` | `VARCHAR(120)` | No | |
| `created_by_user_id` | `INTEGER` | No | FK → `app_user` |
| `created_at` | `TIMESTAMPTZ(6)` | No | |

- `UNIQUE (factory_id, drawing_key, revision_key, variant_key)`: plano + revisión
  + variante no se repiten en una fábrica (RN06). Las claves de revisión y
  variante son `''` y no `NULL` para que dos piezas sin revisión choquen.
  En las piezas sin plano, `drawing_key` es `NULL` y no participan.
- `UNIQUE (factory_id, internal_sequence)`.
- Los `*_key` existen por el mismo motivo que en el Sprint 2: la base no quita
  acentos sin extensiones.

### 4.5 `quote` (dueño `quoting`, nueva)

| Columna | Tipo | Nulo | Notas |
| ------- | ---- | :--: | ----- |
| `id` | `INTEGER` autoincremental | No | PK |
| `quote_request_id` | `INTEGER` | No | FK → `quote_request`, `RESTRICT` |
| `sequence` | `INTEGER` | No | Número de orden dentro de la solicitud (`COT-123-1`) |
| `status_id` | `INTEGER` | No | FK → `status` (scope `QUOTE`), sin `DEFAULT`; la entidad la crea en `DRAFT` |
| `responsible_user_id` | `INTEGER` | No | FK → `app_user`. Quien la creó (RN48) |
| `currency` | `currency_enum` | No | No cambia después de crearla |
| `exchange_rate` | `NUMERIC(12,2)` | No | Valor del dólar |
| `validity_days` | `INTEGER` | No | Plazo de validez en días hábiles |
| `notes` | `VARCHAR(1000)` | Sí | Observaciones |
| `quoted_at` | `DATE` | Sí | Fecha de emisión |
| `expires_at` | `DATE` | Sí | Vencimiento |
| `payment_terms` | `VARCHAR(200)` | Sí | Condición de pago. `NULL` mientras no hay condiciones registradas |
| `general_discount_percentage` | `NUMERIC(5,2)` | Sí | |
| `general_discount_reason` | `VARCHAR(200)` | Sí | |
| `down_payment_percentage` | `NUMERIC(5,2)` | Sí | Seña |
| `subtotal`, `general_discount_amount`, `item_discounts_amount`, `final_price` | `NUMERIC(12,2)` | No | Totales guardados, `DEFAULT 0` |
| `down_payment_amount` | `NUMERIC(12,2)` | Sí | |
| `created_at`, `updated_at` | `TIMESTAMPTZ(6)` | No | |

- `UNIQUE (quote_request_id, sequence)`.
- Índices: `(responsible_user_id)` y `(status_id)`, para los filtros de la consulta.
- **Los importes se guardan**: HU-14.3 pide que "se registren los precios", el
  listado muestra el precio final sin recalcular y una cotización emitida
  conserva sus precios.
- Los datos de la orden de compra (CU-23) se agregan cuando llegue ese sprint.

### 4.6 `quote_item` (dueño `quoting`, nueva)

| Columna | Tipo | Nulo | Notas |
| ------- | ---- | :--: | ----- |
| `id` | `INTEGER` autoincremental | No | PK |
| `quote_id` | `INTEGER` | No | FK → `quote`, `CASCADE` |
| `item_type` | `item_type_enum` | No | Solo `SINGLE_PART` en este sprint |
| `part_id` | `INTEGER` | No | FK → `part`, `RESTRICT` |
| `description` | `VARCHAR(300)` | No | |
| `quantity` | `INTEGER` | No | |
| `delivery_days` | `INTEGER` | No | Plazo de entrega en días hábiles |
| `discount_percentage` | `NUMERIC(5,2)` | Sí | Descuento del ítem |
| `discount_reason` | `VARCHAR(200)` | Sí | |
| `batch_cost`, `unit_cost`, `total_cost` | `NUMERIC(12,2)` | No | Costos calculados |
| `general_discount_amount`, `item_discount_amount` | `NUMERIC(12,2)` | No | |
| `gross_unit_price`, `gross_total_price`, `unit_price`, `total_price` | `NUMERIC(12,2)` | No | Precios calculados |
| `last_own_process_id` | `INTEGER` | No | `DEFAULT 0`. Contador de `quoted_own_process` (§5) |
| `last_outsourced_process_id` | `INTEGER` | No | `DEFAULT 0`. Contador de `quoted_outsourced_process` (§5) |
| `last_spare_part_id` | `INTEGER` | No | `DEFAULT 0`. Contador de `quoted_spare_part` (§5) |
| `created_at`, `updated_at` | `TIMESTAMPTZ(6)` | No | |

- Índices: `(quote_id)` y `(part_id)` (cotizaciones emitidas de una pieza, filtro
  por plano y borrado de la pieza huérfana).
- El `position` del contrato no se guarda: es el orden de los ítems por `id`
  dentro de la cotización.

### 4.7 Componentes del ítem (dueño `quoting`, nuevas)

Todas dependen del ítem: `quote_item_id` es FK → `quote_item` con
`ON DELETE CASCADE`. Las FK hacia los catálogos son `RESTRICT` (los catálogos
tienen baja lógica, no física).

**`quoted_material`** (1 por ítem, PK `quote_item_id`)

| Columna | Tipo | Notas |
| ------- | ---- | ----- |
| `quote_item_id` | `INTEGER` | PK y FK |
| `material_id` | `INTEGER` | FK → `material` |
| `supplier_id` | `INTEGER` | FK → `supplier` (tipo `MATERIAL`, lo controla la aplicación) |
| `presentation` | `VARCHAR(100)` | Texto libre (D-62) |
| `unit` | `measure_unit_enum` | kg o m |
| `quantity` | `NUMERIC(10,2)` | Para todo el lote |
| `unit_price` | `NUMERIC(12,2)` | Por kg o por m |
| `cost` | `NUMERIC(12,2)` | Calculado |

**`quoted_own_process`** (0..*, PK `(quote_item_id, id)`)

| Columna | Tipo | Notas |
| ------- | ---- | ----- |
| `quote_item_id`, `id` | `INTEGER` | PK compuesta; `id` correlativo dentro del ítem |
| `process_type_id` | `INTEGER` | FK → `process_type` |
| `description` | `VARCHAR(300)` | |
| `hours_per_unit` | `NUMERIC(10,2)` | |
| `hourly_rate` | `NUMERIC(12,2)` | Copia editable del catálogo (RN17) |
| `cost_per_unit` | `NUMERIC(12,2)` | Calculado |

**`quoted_outsourced_process`** (0..*, PK `(quote_item_id, id)`): `supplier_id`
(FK → `supplier`, tipo `PROCESS`), `name VARCHAR(100)`, `description
VARCHAR(300)`, `total_cost NUMERIC(12,2)`.

**`quoted_painting`** (0..1, PK `quote_item_id`): `supplier_id` (tipo `PAINT`),
`paint_type VARCHAR(100)`, `liters NUMERIC(10,2)`, `price_per_liter`,
`supply_cost`, `hours_per_unit NUMERIC(10,2)`, `hourly_rate` y
`labor_cost_per_unit` (`NUMERIC(12,2)`).

**`quoted_spare_part`** (0..*, PK `(quote_item_id, id)`): `supplier_id` (tipo
`REPLACEMENT`), `description VARCHAR(200)`, `quantity_per_unit NUMERIC(10,2)`,
`unit_price` y `cost_per_unit` (`NUMERIC(12,2)`).

**`quoted_item_file`** (0..*, PK `(quote_item_id, file_id)`): `file_id UUID`
(FK → `file`, `RESTRICT`). Qué archivos usó el ítem (BD3-04). La clave compuesta
impide vincular dos veces el mismo archivo. Índice `(file_id)`, para saber qué ítems usan
un archivo.

## 5. Correlativos y contadores

Cuatro números se asignan en la base. Cada uno resuelve la concurrencia en un
solo paso, como pide la [arquitectura](../arquitectura/backend.md#transacciones).

| Número | Dónde | Cómo se asigna | ¿Se reutiliza? |
| ------ | ----- | -------------- | -------------- |
| Número de solicitud (`COT-n`) | `quote_request.number` | `MAX(number) + 1` con `UNIQUE` y reintento ante `P2002` | No hace falta evitarlo: las solicitudes no se borran |
| Número de orden de la cotización (`COT-n-m`) | `quote.sequence`, contador `quote_request.last_quote_sequence` | `UPDATE quote_request SET last_quote_sequence = last_quote_sequence + 1 … RETURNING` | **No** (RN04, HU-14 escenario 8) |
| Código interno de pieza (`OXY-0001`) | `part.internal_sequence` | `MAX(internal_sequence) + 1` por fábrica con `UNIQUE` y reintento | Solo si se elimina la última pieza sin plano de la fábrica, que nunca se emitió (como en el prototipo) |
| Número de componente del ítem | `quoted_*.id`, contadores `quote_item.last_*_id` | Ver abajo | **No** (D-95) |

### Por qué existen `last_own_process_id`, `last_outsourced_process_id` y `last_spare_part_id`

Los procesos propios, los tercerizados y los repuestos de un ítem se identifican
por su número dentro del ítem: la clave es `(quote_item_id, id)` (BD3-08). El
contrato usa ese número para modificar el ítem con `PATCH` (D-95): un elemento con
`id` modifica ese componente, uno sin `id` es nuevo y uno que no figura se
elimina. Por eso **el número no se puede reutilizar**:

- **Con `MAX(id) + 1` se reutilizaría.** Si el ítem tiene los procesos 1 y 2 y se
  elimina el 2, el siguiente nuevo volvería a ser el 2. Un cliente que todavía
  tuviera la versión anterior del ítem (otra pestaña, un reintento) enviaría
  `{ "id": 2, … }` creyendo modificar el perforado y modificaría el rectificado.
  Con el contador, el nuevo es el 3 y el `id` 2 viejo responde `400`.
- **El historial de cambios de una cotización emitida** (CU-18, RN32) va a
  registrar los cambios de cada componente por su número. Un número reutilizado
  mezclaría dos componentes distintos en el mismo historial.
- **Un contador por tipo** porque cada tipo tiene su propia tabla y su propia
  numeración, y cada uno avanza solo cuando se agrega un componente de ese tipo.

Cómo se usa, en la misma transacción que escribe el ítem:

```sql
-- Se agregan k procesos propios nuevos al ítem 2
UPDATE quote_item
   SET last_own_process_id = last_own_process_id + k
 WHERE id = 2
RETURNING last_own_process_id;   -- los números nuevos son (valor - k + 1) … valor
```

El `UPDATE` bloquea la fila del ítem hasta el fin de la transacción, así que dos
modificaciones simultáneas del mismo ítem no obtienen los mismos números. El
material y la pintura no necesitan contador: hay uno solo por ítem y su clave es
`quote_item_id`.

## 6. Restricciones

### 6.1 Unicidad

| Tabla | Restricción | Dónde | Regla |
| ----- | ----------- | ----- | ----- |
| `quote_request` | `UNIQUE (number)` | `schema.prisma` | RN03 |
| `quote` | `UNIQUE (quote_request_id, sequence)` | `schema.prisma` | RN04 |
| `part` | `UNIQUE (factory_id, drawing_key, revision_key, variant_key)` | `schema.prisma` | RN06, RN07 |
| `part` | `UNIQUE (factory_id, internal_sequence)` | `schema.prisma` | RN06 |
| `quoted_*` (0..*) | `PRIMARY KEY (quote_item_id, id)` | `schema.prisma` | D-95 |
| `quoted_item_file` | `PRIMARY KEY (quote_item_id, file_id)` | `schema.prisma` | RN47 |

Un índice único parcial, escrito a mano porque Prisma no lo expresa:

```sql
-- Un solo PDF de la solicitud activo, confirmado o no (D-59)
CREATE UNIQUE INDEX "file_request_pdf_key"
  ON "file" ("entity_type", "entity_id")
  WHERE "document_type" = 'REQUEST_PDF' AND "is_active";
```

### 6.2 CHECK (SQL a mano, migración A)

Las reglas que miraban el estado **no son CHECK** (BD3-11): las validan las entidades.
`File`: una vista previa `READY` tiene miniatura, vista y formato. `QuoteRequest`: está
`DISMISSED` si y solo si tiene fecha de descarte. `Quote`: solo `DRAFT` carece de
fechas de emisión y vencimiento, y una emitida tiene fechas y condición de pago.

```sql
-- file
ALTER TABLE "file" ADD CONSTRAINT "ck_file_size_range" CHECK ("size_bytes" > 0 AND "size_bytes" <= 52428800);
ALTER TABLE "file" ADD CONSTRAINT "ck_file_extension_lower" CHECK ("extension" = lower("extension") AND "extension" <> '');

-- quote_request
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_number_positive" CHECK ("number" > 0);
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_last_sequence" CHECK ("last_quote_sequence" >= 0);
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_description_trimmed" CHECK ("description" = btrim("description") AND "description" <> '');
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_reference_trimmed"
  CHECK ("customer_reference" IS NULL OR ("customer_reference" = btrim("customer_reference") AND "customer_reference" <> ''));
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_dismissal_complete"
  CHECK ((("dismissed_at" IS NULL) = ("dismissal_reason" IS NULL)) AND (("dismissed_at" IS NULL) = ("dismissed_by_user_id" IS NULL)));

-- part
ALTER TABLE "part" ADD CONSTRAINT "ck_part_identity"
  CHECK (("drawing_number" IS NULL AND "drawing_key" IS NULL AND "internal_sequence" IS NOT NULL AND "internal_code" IS NOT NULL)
      OR ("drawing_number" IS NOT NULL AND "drawing_key" IS NOT NULL AND "internal_sequence" IS NULL AND "internal_code" IS NULL));
ALTER TABLE "part" ADD CONSTRAINT "ck_part_internal_sequence_range" CHECK ("internal_sequence" IS NULL OR "internal_sequence" BETWEEN 1 AND 9999);
ALTER TABLE "part" ADD CONSTRAINT "ck_part_internal_code_format" CHECK ("internal_code" IS NULL OR "internal_code" ~ '^[A-Z0-9]{3}-[0-9]{4}$');
ALTER TABLE "part" ADD CONSTRAINT "ck_part_name_trimmed" CHECK ("name" = btrim("name") AND "name" <> '');
ALTER TABLE "part" ADD CONSTRAINT "ck_part_variant_key" CHECK (("variant" IS NULL) = ("variant_key" = ''));

-- quote
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_sequence_positive" CHECK ("sequence" > 0);
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_general_data" CHECK ("exchange_rate" > 0 AND "validity_days" > 0);
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_general_discount"
  CHECK (("general_discount_percentage" IS NULL) = ("general_discount_reason" IS NULL)
     AND ("general_discount_percentage" IS NULL OR ("general_discount_percentage" > 0 AND "general_discount_percentage" < 100)));
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_down_payment"
  CHECK ("down_payment_percentage" IS NULL OR ("down_payment_percentage" > 0 AND "down_payment_percentage" < 100));
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_expires_after_quoted" CHECK ("expires_at" IS NULL OR "expires_at" > "quoted_at");
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_totals_non_negative"
  CHECK ("subtotal" >= 0 AND "general_discount_amount" >= 0 AND "item_discounts_amount" >= 0 AND "final_price" >= 0);

-- quote_item
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_quantities" CHECK ("quantity" > 0 AND "delivery_days" > 0);
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_discount"
  CHECK (("discount_percentage" IS NULL) = ("discount_reason" IS NULL)
     AND ("discount_percentage" IS NULL OR ("discount_percentage" > 0 AND "discount_percentage" < 100)));
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_counters"
  CHECK ("last_own_process_id" >= 0 AND "last_outsourced_process_id" >= 0 AND "last_spare_part_id" >= 0);
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_total_cost_positive" CHECK ("total_cost" > 0);

-- componentes
ALTER TABLE "quoted_material" ADD CONSTRAINT "ck_quoted_material_values" CHECK ("quantity" > 0 AND "unit_price" > 0);
ALTER TABLE "quoted_own_process" ADD CONSTRAINT "ck_quoted_own_process_values" CHECK ("id" > 0 AND "hours_per_unit" > 0 AND "hourly_rate" > 0);
ALTER TABLE "quoted_outsourced_process" ADD CONSTRAINT "ck_quoted_outsourced_values" CHECK ("id" > 0 AND "total_cost" > 0);
ALTER TABLE "quoted_painting" ADD CONSTRAINT "ck_quoted_painting_values"
  CHECK ("liters" > 0 AND "price_per_liter" > 0 AND "hours_per_unit" > 0 AND "hourly_rate" > 0);
ALTER TABLE "quoted_spare_part" ADD CONSTRAINT "ck_quoted_spare_part_values" CHECK ("id" > 0 AND "quantity_per_unit" > 0 AND "unit_price" > 0);
```

Textos sin espacios en los extremos, con el molde del Sprint 2:

```sql
ALTER TABLE "file" ADD CONSTRAINT "ck_file_original_name_trimmed" CHECK ("original_name" = btrim("original_name") AND "original_name" <> '');
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_dismissal_reason_trimmed" CHECK ("dismissal_reason" IS NULL OR ("dismissal_reason" = btrim("dismissal_reason") AND "dismissal_reason" <> ''));
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_texts_trimmed"
  CHECK (("notes" IS NULL OR ("notes" = btrim("notes") AND "notes" <> ''))
     AND ("payment_terms" IS NULL OR ("payment_terms" = btrim("payment_terms") AND "payment_terms" <> ''))
     AND ("general_discount_reason" IS NULL OR ("general_discount_reason" = btrim("general_discount_reason") AND "general_discount_reason" <> '')));
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_texts_trimmed"
  CHECK ("description" = btrim("description") AND "description" <> ''
     AND ("discount_reason" IS NULL OR ("discount_reason" = btrim("discount_reason") AND "discount_reason" <> '')));
ALTER TABLE "quoted_material" ADD CONSTRAINT "ck_quoted_material_presentation_trimmed" CHECK ("presentation" = btrim("presentation") AND "presentation" <> '');
ALTER TABLE "quoted_own_process" ADD CONSTRAINT "ck_quoted_own_process_description_trimmed" CHECK ("description" = btrim("description") AND "description" <> '');
ALTER TABLE "quoted_outsourced_process" ADD CONSTRAINT "ck_quoted_outsourced_texts_trimmed"
  CHECK ("name" = btrim("name") AND "name" <> '' AND "description" = btrim("description") AND "description" <> '');
ALTER TABLE "quoted_painting" ADD CONSTRAINT "ck_quoted_painting_type_trimmed" CHECK ("paint_type" = btrim("paint_type") AND "paint_type" <> '');
ALTER TABLE "quoted_spare_part" ADD CONSTRAINT "ck_quoted_spare_part_description_trimmed" CHECK ("description" = btrim("description") AND "description" <> '');
```

`ck_quote_item_total_cost_positive` expresa RN12 ("todo ítem debe tener al menos
un costo").

### 6.3 Claves foráneas entre subsistemas

| Desde (dueño) | Hacia (dueño) | `ON DELETE` |
| ------------- | ------------- | ----------- |
| `file.part_id` (`files`) | `part` (`quoting`) | `SET NULL` |
| `quoted_item_file.file_id` (`quoting`) | `file` (`files`) | `RESTRICT` |
| `quote_request.manager_*` (`quoting`) | `manager_customer` (`customers`) | `RESTRICT` |
| `part.factory_id` (`quoting`) | `factory_customer` (`customers`) | `RESTRICT` |
| `quoted_material.material_id`, `quoted_own_process.process_type_id`, `quoted_*.supplier_id` (`quoting`) | Catálogos (`technical-catalog`) | `RESTRICT` |
| `*.user_id`, `*_by_user_id`, `assigned_user_id`, `responsible_user_id` | `app_user` (`identity`) | `RESTRICT` |

### 6.4 Permisos (datos de la migración A)

La autorización usa la tabla `permission`. Se suman:

| Permiso | Roles |
| ------- | ----- |
| `quote-request:read` | ERP, EC |
| `quote:read` | ERP, EC |
| `quote:manage` | EC |
| `quote:read-costs` | EC (desglose de costos, D-65) |
| `factory:read`, `customer:read` | ERP, EC (D-67) |
| `file:read` | ERP, EC |

La subida de documentación usa `quote-request:manage` (ERP), que ya existe. El
cambio de contraseña no necesita permiso: alcanza con la sesión.

```sql
INSERT INTO "permission" ("code", "description") VALUES
    ('quote-request:read', 'Consultar solicitudes de cotización'),
    ('quote:read',         'Consultar cotizaciones'),
    ('quote:manage',       'Registrar y modificar cotizaciones'),
    ('quote:read-costs',   'Ver el desglose de costos de las cotizaciones'),
    ('factory:read',       'Consultar fábricas'),
    ('customer:read',      'Consultar encargados de cliente'),
    ('file:read',          'Ver y descargar documentación');

INSERT INTO "role_permission" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM (VALUES
    ('ERP', 'quote-request:read'), ('EC', 'quote-request:read'),
    ('ERP', 'quote:read'),         ('EC', 'quote:read'),
    ('EC',  'quote:manage'),
    ('EC',  'quote:read-costs'),
    ('ERP', 'factory:read'),       ('EC', 'factory:read'),
    ('ERP', 'customer:read'),      ('EC', 'customer:read'),
    ('ERP', 'file:read'),          ('EC', 'file:read')
) AS m ("role_code", "permission_code")
JOIN "role" r       ON r."code" = m."role_code"
JOIN "permission" p ON p."code" = m."permission_code";
```

## 7. Reglas que quedan en la aplicación

| Regla | Dónde | Por qué no la garantiza la base |
| ----- | ----- | ------------------------------- |
| El proveedor de cada componente es del tipo correcto (material, tercerizado, pintura, repuesto) | Caso de uso del ítem | Haría falta copiar el tipo del proveedor en cada fila y una FK compuesta |
| Un archivo vinculado a un ítem es de su solicitud y, si ya tiene pieza, de la misma pieza (`FILE_BELONGS_TO_OTHER_PART`) | Caso de uso del ítem, antes de pedir la asociación a `files` | Cruza tres tablas |
| Transiciones de estado de la solicitud y de la cotización | Métodos de las entidades (`06-maquinas-de-estado.md`) | Son reglas con efectos |
| Recalcular costos, precios y totales | Dominio (RN23 a RN27), en la misma transacción | Son cálculos |
| Eliminar la pieza sin ítems al borrar un ítem o un borrador (RN47) | Caso de uso, en la misma transacción | Regla con efectos |
| Limpieza de subidas sin confirmar a las 24 horas | Tarea programada de `files` | Depende del tiempo |
| Integridad de `file.entity_id` | Subsistema dueño de la entidad (ADR-014) | FK polimórfica |

## 8. Migración B: fábricas

Se hace **junto con la implementación** del
[fix de fábricas](../dominio/historias-de-usuario/sprint3/fix-fabricas-codigo-condicion-de-pago-y-baja.md),
porque cambia columnas que usa el subsistema `customers` (BD3-09).

| Cambio | Detalle |
| ------ | ------- |
| `code` | `VARCHAR(3) NOT NULL`, `UNIQUE`, `CHECK (code ~ '^[A-Z0-9]{3}$')`. Único entre todas las fábricas, incluidas las dadas de baja: no se reutiliza |
| `cuit` | Admite `NULL`. Se borra el índice parcial `factory_customer_cuit_active_key` y se crea `UNIQUE (cuit)` entre todas (D-81). Con `NULL` repetidos no choca |
| `pay_method` | Pasa a `payment_terms VARCHAR(200)` (renombre escrito a mano para no perder la columna) |
| Datos | Ninguno: la base se reinicia (BD3-10). El `populate.ts` suma el código de cada fábrica |

## 9. Plan de migraciones

| Orden | Migración | Quién | Contenido |
| ----- | --------- | ----- | --------- |
| 1 | `sprint3_quoting` | Generada por Prisma (`make migrate-create name=sprint3_quoting`, la corre el desarrollador) | Enums, cambios de `file` y `quote_request`, tablas nuevas, FK e índices de §4 |
| 1b | (misma migración) | SQL a mano agregado antes de aplicarla | `CHECK` de §6.2 y permisos de §6.4 |
| 2 | Reinicio y aplicación | El desarrollador (`make migrate-dev`, con la base reiniciada) | |
| 3 | `sprint3_factories` | Con la implementación del fix de fábricas | §8 |
| 4 | `sprint3_request_pdf_unique` | Creada vacía (`make migrate-create`, la corre el desarrollador), con HU-13 | Índice parcial `file_request_pdf_key` de §6.1, a mano |

**La IA no ejecuta migraciones** (CLAUDE.md): modifica `schema.prisma` y agrega el
SQL a mano a la migración que crea el desarrollador.

## 10. Pendientes

| ID | Tema | Detalle |
| -- | ---- | ------- |
| BD3-P2 | Búsqueda sin acentos sobre datos de `customers` | El `search` de solicitudes busca también por nombre del encargado y de la fábrica, que no tienen columna normalizada. Propuesta: `ILIKE` (sin mayúsculas, con acentos) hasta que `customers` sume sus `*_key` |
| BD3-P3 | Cola de tareas del procesamiento de archivos | ADR pendiente (P-09 del contrato). Si usa la base, suma sus propias tablas |
| BD3-P4 | Foto de la pieza sin plano | Pendiente (P-02). Podría ser un `file` asociado a la pieza |
| BD3-P5 | Código interno al llegar a 9999 | Pendiente (P-01). El `CHECK` lo limita a 9999 |
