# Cambios en la base de datos para el Sprint 4

| Campo      | Valor                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Estado     | Aplicado en `schema.prisma` (17/12/2026). **Migración pendiente de crear y aplicar** (§11); el SQL a mano de §7.2, §7.4 y el índice de §6.4 va en ella. ADR de §10 pendientes |
| Fuentes    | [API Contract Sprint 4](../api-contract/API_CONTRACT_SPRINT_4.md) (§7, §8.1 D-98 a D-126, §8.2 P-11 a P-16, §8.4), [reglas de negocio](../dominio/02-reglas-de-negocio.md), [máquinas de estado](../dominio/06-maquinas-de-estado.md), historias de `docs/dominio/historias-de-usuario/sprint4/` y `backend/prisma/schema.prisma` |
| Base       | [Cambios del Sprint 3](cambios-bdd-sprint3.md): sus criterios y convenciones se mantienen                                                    |
| Diagrama   | [DER Sprint 4](der-sprint-4.md)                                                                                                             |

## Índice

1. [Criterios](#1-criterios)
2. [Decisiones del equipo](#2-decisiones-del-equipo)
3. [Resumen de cambios](#3-resumen-de-cambios)
4. [Enums y datos](#4-enums-y-datos)
5. [Tablas modificadas](#5-tablas-modificadas)
6. [Tablas nuevas](#6-tablas-nuevas)
7. [Restricciones](#7-restricciones)
8. [Concurrencia y transacciones](#8-concurrencia-y-transacciones)
9. [Reglas que quedan en la aplicación](#9-reglas-que-quedan-en-la-aplicación)
10. [Subsistemas y ADR](#10-subsistemas-y-adr)
11. [Plan de migraciones](#11-plan-de-migraciones)
12. [Alternativas descartadas](#12-alternativas-descartadas)
13. [Pendientes](#13-pendientes)

---

## 1. Criterios

Los del [Sprint 3](cambios-bdd-sprint3.md#1-criterios), sin cambios:

- La base garantiza los invariantes declarativos (PK, FK, `UNIQUE`, `NOT NULL`,
  `CHECK`); la aplicación ejecuta las reglas de negocio. **Sin triggers,
  funciones ni extensiones.**
- Tablas en singular y `snake_case`; enums con sufijo `_enum`; identificadores
  enteros autoincrementales, salvo `file` (UUID).
- Instantes en `TIMESTAMPTZ(6)`; fechas de calendario (días de Córdoba) en `DATE`.
- Importes en `NUMERIC(12,2)`; porcentajes en `NUMERIC(5,2)`.
- Dueño de cada tabla según [ADR-014](../decisiones/014-subsistemas.md): cada
  subsistema escribe solo las suyas.

Criterios de este sprint:

- **No se guarda lo que se deduce.** Una columna que se calcula a partir de otras
  filas inmutables (código de la OT, total pactado, cantidad efectiva) no existe:
  duplicarla agrega una regla de sincronización y ninguna ventaja.
- **Integridad referencial real sobre FK polimórficas.** El historial de estados
  tiene una tabla por entidad, con FK verdadera, y no una tabla única con
  `entity_type` + `entity_id`.
- **Lo que no se puede expresar sin complejidad extra queda en el dominio** y se
  declara en la [§9](#9-reglas-que-quedan-en-la-aplicación).

## 2. Decisiones del equipo

Definidas el 17/12/2026:

| # | Decisión |
| - | -------- |
| BD4-01 | `quote_item` es un **Composite**: `parent_item_id` nullable. Un componente es un ítem hijo. No hay columna `is_root`: raíz es `parent_item_id IS NULL`. |
| BD4-02 | `quote_item.quantity` es **una sola columna relativa al contenedor**: en la raíz son las unidades pedidas; en un componente, la cantidad por conjunto (`quantityPerAssembly`). La cantidad efectiva (RN46) **no se guarda**: la calcula el dominio. |
| BD4-03 | **No hay `purchase_order_item`.** El precio pactado es `quote_item.agreed_unit_price` (nullable, solo en la raíz). `awarded` lo resuelve la aplicación. |
| BD4-04 | `purchase_order` es de `quoting` (se escribe en la misma transacción que cambia la cotización y los precios pactados). |
| BD4-05 | El historial de estados (RN49) son **tres tablas con FK real**: `quote_request_status_change`, `quote_status_change` y `work_order_status_change`. `changed_by_user_id` nulo significa "sistema". |
| BD4-06 | La **desestimación no se guarda en `quote_request`**: sale de la fila `→ DISMISSED` del historial. Se quitan `dismissed_at`, `dismissal_reason` y `dismissed_by_user_id`. |
| BD4-07 | **No se guardan los números de los borradores eliminados al desestimar.** El contrato va a quitar `deletedQuotationCodes`; no hay tabla ni columna para eso. |
| BD4-08 | El número de la OT es `work_order.id` autoincremental. **No hay `work_order_counter`.** El código `OT-0031` lo arma la API (D-113). |
| BD4-09 | `work_order.delayed_at` reemplaza a un booleano `delayed`. La causa de una cancelación vive en `reason` del historial. |
| BD4-10 | El documento que genera `POST …/report` se registra en la tabla `quote_document` y como `file` de tipo `QUOTE_DOCUMENT` (no es un "informe": es el documento de la cotización que se envía). |
| BD4-11 | Que el `scope` de un estado sea el que corresponde **lo valida la API** (como en ADR-016). No se agregan FK compuestas contra `status`. |
| BD4-12 | Las tablas de órdenes de trabajo son del subsistema `work-orders`. |

## 3. Resumen de cambios

| Tipo | Elementos |
| ---- | --------- |
| Tablas nuevas (6) | `purchase_order`, `quote_document`, `quote_request_status_change`, `quote_status_change`, `work_order`, `work_order_status_change` |
| Tablas modificadas (2) | `quote_item` y `quote_request` |
| Enums | `status_scope_enum` suma `WORK_ORDER`; `document_type_enum` suma `PURCHASE_ORDER` y `QUOTE_DOCUMENT`; nuevo `purchase_order_type_enum` |
| Datos | 8 filas de `status` (alcance `WORK_ORDER`) y permisos nuevos |
| Sin cambios | Todo lo del Sprint 1 y 2, `file` (estructura), `part`, `status` (estructura), `quoted_*`, `quoted_item_file` |

## 4. Enums y datos

| Enum | Valores | Cambio |
| ---- | ------- | ------ |
| `status_scope_enum` | `QUOTE_REQUEST`, `QUOTE`, `PREVIEW`, **`WORK_ORDER`** | Suma `WORK_ORDER` (el Sprint 3 lo anticipó como `WORK_ORDERS`; se usa el singular, como los demás) |
| `document_type_enum` | `REQUEST_PDF`, `DRAWING`, `PATTERN_PHOTO`, `MODEL_3D`, **`PURCHASE_ORDER`**, **`QUOTE_DOCUMENT`** | Suma dos valores |
| `purchase_order_type_enum` | `FORMAL`, `INFORMAL` | Nuevo |
| `entity_type_enum` | `QUOTE_REQUEST`, `PART`, `QUOTE`, `WORK_ORDER` | Sin cambios. El documento de la orden de compra y el de la cotización son `entity_type = QUOTE` |

`ReportComponents`, `ReportDiscounts` y `HistoryActor` son tipos de la API y **no
se guardan**.

**`ALTER TYPE … ADD VALUE` no puede usarse en la misma transacción que el valor
nuevo**: va en una migración propia (§11).

### 4.1 Filas de `status` (seed mínimo)

Las carga el seed (`backend/prisma/seed/minimal.sql`), no la migración, como en el
Sprint 3.

| `scope` | `name` |
| ------- | ------ |
| `WORK_ORDER` | `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION`, `FINISHED`, `DELIVERED`, `INVOICED`, `CANCELLED` |

Dueño: `work-orders`.

## 5. Tablas modificadas

### 5.1 `quote_item` (dueño `quoting`)

**Columnas nuevas**

| Columna | Tipo | Nulo | Notas |
| ------- | ---- | :--: | ----- |
| `parent_item_id` | `INTEGER` | Sí | FK → `quote_item`, `ON DELETE CASCADE`. `NULL` en un ítem de primer nivel |
| `agreed_unit_price` | `NUMERIC(12,2)` | Sí | "Precio pactado" por unidad. Se escribe una sola vez, al registrar la orden de compra (RN34). `NULL` = no adjudicado (o todavía sin orden). Solo la raíz lo tiene |
| `own_cost` | `NUMERIC(12,2)` | No | `batch_cost + q × unit_cost`, con `q` la cantidad efectiva del nodo |
| `components_cost` | `NUMERIC(12,2)` | No | `DEFAULT 0`. Suma de los `total_cost` de sus hijos directos |
| `description_key` | `VARCHAR(300)` | No | `description` normalizada (sin mayúsculas ni acentos), para buscar OT por descripción (CU-19) |

**Columnas que cambian**

| Columna | Cambio |
| ------- | ------ |
| `quantity` | Mismo nombre y tipo. En la raíz son las unidades pedidas; en un componente, la cantidad por conjunto (BD4-02) |
| `delivery_days` | Pasa a **nullable**: solo la raíz tiene plazo (el de un componente es el de su raíz) |
| `discount_percentage`, `discount_reason` | Ya eran nullable. Un componente no tiene descuento |
| `general_discount_amount`, `item_discount_amount`, `gross_unit_price`, `gross_total_price`, `unit_price`, `total_price` | Pasan a **nullable**: solo la raíz tiene precios al cliente. `batch_cost`, `unit_cost` y `total_cost` siguen en todos los nodos |

**Qué tiene cada nodo**

| | Raíz (`parent_item_id IS NULL`) | Componente |
| - | - | - |
| Pieza, descripción, tipo, archivos, partidas de costo, costos | Sí | Sí |
| `quantity` | Unidades pedidas | Cantidad por conjunto |
| `delivery_days`, descuento, precios al cliente | Sí | No |
| `agreed_unit_price` (adjudicación) | Sí | No |
| Hijos | Si es conjunto o reparación | Si es conjunto o reparación (sin límite de profundidad) |

**Restricciones nuevas**

- FK opcional `(quote_id, parent_item_id) → (quote_id, id)`, con
  `UNIQUE (quote_id, id)`: un hijo no puede colgar de un ítem de otra cotización.
  **No está en `schema.prisma`**: la FK compuesta con una columna nullable
  complica las acciones referenciales de Prisma. Hoy `parent_item_id` es una FK
  simple y que el padre sea de la misma cotización lo valida el dominio.
- `CHECK` de coherencia raíz / componente (§7.2).
- Índice `(parent_item_id)` (recorrido del árbol) y `(quote_id, description_key)` si
  la búsqueda por descripción lo necesita.

**Contadores.** Los `last_own_process_id`, `last_outsourced_process_id` y
`last_spare_part_id` siguen siendo **por nodo**: cada componente es un ítem con
sus propias partidas (D-95 aplica igual).

**Lo que se deduce y no se guarda**

| Dato del contrato | Cómo se obtiene |
| ----------------- | --------------- |
| `position` | Orden por `id` entre los hijos del mismo padre (ver BD4-P1) |
| `effectiveQuantity` | `quantity` del nodo × `effectiveQuantity` de su padre; en la raíz, `quantity` |
| `awarded` | `NULL` si la cotización no tiene `purchase_order`. `true` si la raíz tiene `agreed_unit_price`. `false` si hay orden y la raíz no lo tiene. Un componente hereda el de su raíz (D-106) |
| `agreedTotalPrice` | `agreed_unit_price × quantity`, a dos decimales |
| `purchaseOrder.totalAmount` | Suma de `agreedTotalPrice` de los ítems de la cotización |
| `workOrder` de un ítem | `work_order.quote_item_id` |

Los costos guardados de un nodo **sí se recalculan** cuando cambia la cantidad de
su raíz (cambia `q` de todos sus descendientes); los de lote no (RN32, contrato
§3.13).

### 5.2 `quote_request` (dueño `quoting`)

| Columna | Cambio |
| ------- | ------ |
| `dismissed_at`, `dismissal_reason`, `dismissed_by_user_id` | **Se quitan** (BD4-06). Los datos de la desestimación salen de la fila `→ DISMISSED` de `quote_request_status_change` (`changed_at`, `reason`, `changed_by_user_id`) |
| `ck_quote_request_dismissal_complete` y `ck_quote_request_dismissal_reason_trimmed` | **Se quitan** |

No se pierden datos: el estado `DISMISSED` era inalcanzable hasta este sprint (CU-62
llega ahora). Si hubiera solicitudes `DISMISSED` previas, se pasan al historial en
la migración (§11).

## 6. Tablas nuevas

### 6.1 `purchase_order` (dueño `quoting`)

Una por cotización (RN33). Registrarla adjudica (CU-23).

| Columna | Tipo | Nulo | Notas |
| ------- | ---- | :--: | ----- |
| `id` | `INTEGER` autoincremental | No | PK |
| `quote_id` | `INTEGER` | No | FK → `quote`, `RESTRICT`. `UNIQUE` |
| `type` | `purchase_order_type_enum` | No | `FORMAL` o `INFORMAL` |
| `number` | `VARCHAR(60)` | Sí | "N.º de orden de compra". Solo `FORMAL` |
| `date` | `DATE` | No | Entre la fecha de emisión de la cotización y el día |
| `document_file_id` | `UUID` | Sí | FK → `file`, `RESTRICT`. `UNIQUE`. Obligatorio en `FORMAL` |
| `notes` | `VARCHAR(1000)` | Sí | Obligatorias si un precio pactado difiere del cotizado |
| `registered_by_user_id` | `INTEGER` | No | FK → `app_user`, `RESTRICT` |
| `registered_at` | `TIMESTAMPTZ(6)` | No | `DEFAULT now()` |

- **No se guarda** `reference` (`OCI-COT-123-1` en una informal): se arma con el
  código de la cotización.
- **No se guarda** `total_amount`: se calcula (§5.1).
- La FK con `RESTRICT` desde `document_file_id` protege al archivo de la limpieza
  de subidas sin confirmar (24 horas).
- `quote.status` pasa a `AWARDED` o `PARTIALLY_AWARDED` en la misma transacción.

### 6.2 `quote_document` (dueño `quoting`)

Documento de la cotización que genera `POST …/report` (CU-20) y que usa el envío
por correo (CU-21).

| Columna | Tipo | Nulo | Notas |
| ------- | ---- | :--: | ----- |
| `id` | `INTEGER` autoincremental | No | PK |
| `quote_id` | `INTEGER` | No | FK → `quote`, `CASCADE` |
| `file_id` | `UUID` | No | FK → `file`, `RESTRICT`. `UNIQUE`. `document_type = QUOTE_DOCUMENT` |
| `components_detail` | `VARCHAR(20)` | No | Opción de detalle de componentes con la que se generó |
| `discounts_detail` | `VARCHAR(20)` | No | Opción de detalle de descuentos |
| `generated_by_user_id` | `INTEGER` | No | FK → `app_user`, `RESTRICT` |
| `generated_at` | `TIMESTAMPTZ(6)` | No | `DEFAULT now()` |

El PDF se genera y se sube a S3 **antes** de la transacción corta que inserta el
`file` y esta fila (§8). El `CASCADE` desde `quote` solo aplica si se elimina un
borrador, y un borrador no tiene documento.

> Los valores de `components_detail` y `discounts_detail` son los de
> `ReportComponents` y `ReportDiscounts` del contrato. Si el equipo prefiere
> enums de base en lugar de `VARCHAR`, se agregan en esta migración (BD4-P3).

### 6.3 Historial de estados (RN49)

Tres tablas con la misma forma. Solo reciben `INSERT`; la inmutabilidad la
garantiza la aplicación.

| Tabla | Dueño | FK a la entidad |
| ----- | ----- | --------------- |
| `quote_request_status_change` | `quoting` | `quote_request_id` → `quote_request`, `RESTRICT` |
| `quote_status_change` | `quoting` | `quote_id` → `quote`, **`ON DELETE CASCADE`** |
| `work_order_status_change` | `work-orders` | `work_order_id` → `work_order`, `RESTRICT` |

| Columna | Tipo | Nulo | Notas |
| ------- | ---- | :--: | ----- |
| `id` | `INTEGER` autoincremental | No | PK |
| `<entidad>_id` | `INTEGER` | No | Ver tabla anterior |
| `from_status_id` | `INTEGER` | Sí | FK → `status`, `RESTRICT`. `NULL` en el alta |
| `to_status_id` | `INTEGER` | No | FK → `status`, `RESTRICT` |
| `changed_by_user_id` | `INTEGER` | Sí | FK → `app_user`, `RESTRICT`. **`NULL` = el sistema** (vencimiento, marca de demora, cierre automático) |
| `reason` | `VARCHAR(500)` | Sí | Motivo (desestimación, cancelación) |
| `changed_at` | `TIMESTAMPTZ(6)` | No | `DEFAULT now()` |

Índice `(<entidad>_id, changed_at)` en cada una.

- **El borrador y D-126.** El historial de una cotización se borra con ella
  (`CASCADE`), sin código. El historial de la solicitud que "reúne" el de sus
  cotizaciones (`GET …/quotation-requests/{id}`) se arma uniendo ambas tablas, y
  pierde solo el tramo del borrador eliminado.
- **El actor** (`USER` o `SYSTEM`) de la API sale de `changed_by_user_id IS NULL`.
- **La marca de demora de una OT** no es un cambio de estado: es `work_order.delayed_at`.
  Si el contrato pide registrarla en el historial, se inserta una fila con
  `from_status_id = to_status_id` (a confirmar: BD4-P6).
- **La desestimación** (BD4-06): `GET` busca la fila de la solicitud con
  `to_status_id = DISMISSED`.
- **DOC-51**: la tensión entre "el historial no se modifica" (RN49) y la baja del
  historial de un borrador sigue registrada en
  `docs/seguimiento/inconsistencias-documentales.md`. Esta tabla la resuelve con
  el `CASCADE` y no la cierra: lo decide la normativa.

### 6.4 `work_order` (dueño `work-orders`)

Una por ítem adjudicado (CU-23). Se crea en la misma transacción que la orden de
compra.

| Columna | Tipo | Nulo | Notas |
| ------- | ---- | :--: | ----- |
| `id` | `INTEGER` autoincremental | No | PK. **Es el número de la OT**; `OT-0031` es `OT-` + `id` con al menos 4 dígitos (D-113), armado por la API |
| `quote_item_id` | `INTEGER` | No | FK → `quote_item`, `RESTRICT`. `UNIQUE`. Debe ser un ítem de primer nivel (lo valida el dominio) |
| `status_id` | `INTEGER` | No | FK → `status` (alcance `WORK_ORDER`), sin `DEFAULT` |
| `agreed_delivery_date` | `DATE` | No | Fecha de la orden de compra + plazo del ítem en días hábiles. **Se congela** al crearla (RN38) |
| `delayed_at` | `TIMESTAMPTZ(6)` | Sí | Cuándo se marcó como demorada. `NULL` = no demorada. Ortogonal al estado |
| `created_at` | `TIMESTAMPTZ(6)` | No | `DEFAULT now()` |

- **No se guardan** `code`, `delayed`, `cancellation_reason` (queda en `reason`
  del historial), ni `description` y `quantity` (se leen del ítem, que es
  inmutable una vez adjudicado).
- Índices: `(status_id)` y un parcial, escrito a mano, para el control diario:

  ```sql
  CREATE INDEX "work_order_delay_check_idx"
    ON "work_order" ("agreed_delivery_date")
    WHERE "delayed_at" IS NULL;
  ```

- Los huecos en el número no importan (decisión de BD4-08). Si el cliente exige
  numeración continua al resolver P-15, se agrega un contador (§12).

## 7. Restricciones

### 7.1 Unicidad y claves

| Tabla | Restricción | Regla |
| ----- | ----------- | ----- |
| `quote_item` | `UNIQUE (quote_id, id)` | Soporte de la FK compuesta del árbol (opcional) |
| `purchase_order` | `UNIQUE (quote_id)` | Una orden por cotización (RN33) |
| `purchase_order` | `UNIQUE (document_file_id)` | Un documento no se reusa |
| `quote_document` | `UNIQUE (file_id)` | |
| `work_order` | `UNIQUE (quote_item_id)` | Una OT por ítem adjudicado |

### 7.2 CHECK (SQL a mano)

```sql
-- quote_item: el ítem de primer nivel tiene plazo y precios; el componente no
ALTER TABLE "quote_item" DROP CONSTRAINT "ck_quote_item_quantities";
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_quantity_positive"
  CHECK ("quantity" > 0 AND ("delivery_days" IS NULL OR "delivery_days" > 0));

ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_root_or_component"
  CHECK (
    ("parent_item_id" IS NULL
       AND "delivery_days" IS NOT NULL
       AND "general_discount_amount" IS NOT NULL AND "item_discount_amount" IS NOT NULL
       AND "gross_unit_price" IS NOT NULL AND "gross_total_price" IS NOT NULL
       AND "unit_price" IS NOT NULL AND "total_price" IS NOT NULL)
    OR
    ("parent_item_id" IS NOT NULL
       AND "delivery_days" IS NULL
       AND "discount_percentage" IS NULL AND "discount_reason" IS NULL
       AND "general_discount_amount" IS NULL AND "item_discount_amount" IS NULL
       AND "gross_unit_price" IS NULL AND "gross_total_price" IS NULL
       AND "unit_price" IS NULL AND "total_price" IS NULL
       AND "agreed_unit_price" IS NULL)
  );

ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_agreed_price" CHECK ("agreed_unit_price" IS NULL OR "agreed_unit_price" > 0);
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_costs" CHECK ("own_cost" >= 0 AND "components_cost" >= 0 AND "total_cost" = "own_cost" + "components_cost");

-- solo en la raíz, que tiene la cantidad efectiva igual a su quantity
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_root_own_cost"
  CHECK ("parent_item_id" IS NOT NULL OR "own_cost" = "batch_cost" + "quantity" * "unit_cost");

ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_description_key_nonempty" CHECK ("description_key" <> '');
```

`ck_quote_item_total_cost_positive` (RN12) y `ck_quote_item_counters` no cambian.

> **El `own_cost` de un componente no se puede verificar en la base**: depende
> de la cantidad efectiva, que no se guarda (BD4-02). Lo calcula y valida el
> dominio en cada recálculo. `ck_quote_item_root_own_cost` cubre solo la raíz.
> Redondeo: el contrato redondea cada paso con `r2` (§3.13); si el equipo observa
> diferencias de centavos en la raíz, ese `CHECK` pasa al dominio (BD4-P2).

```sql
-- purchase_order
ALTER TABLE "purchase_order" ADD CONSTRAINT "ck_purchase_order_type"
  CHECK (("type" = 'FORMAL') = ("number" IS NOT NULL)
     AND ("type" <> 'FORMAL' OR "document_file_id" IS NOT NULL));
ALTER TABLE "purchase_order" ADD CONSTRAINT "ck_purchase_order_texts_trimmed"
  CHECK (("number" IS NULL OR ("number" = btrim("number") AND "number" <> ''))
     AND ("notes" IS NULL OR ("notes" = btrim("notes") AND "notes" <> '')));

-- historial: el cambio es real
ALTER TABLE "quote_request_status_change" ADD CONSTRAINT "ck_quote_request_status_change_real" CHECK ("from_status_id" IS NULL OR "from_status_id" <> "to_status_id");
ALTER TABLE "quote_status_change"         ADD CONSTRAINT "ck_quote_status_change_real"         CHECK ("from_status_id" IS NULL OR "from_status_id" <> "to_status_id");
ALTER TABLE "work_order_status_change"    ADD CONSTRAINT "ck_work_order_status_change_real"    CHECK ("from_status_id" IS NULL OR "from_status_id" <> "to_status_id");
-- los motivos, sin espacios en los extremos
ALTER TABLE "quote_request_status_change" ADD CONSTRAINT "ck_quote_request_status_change_reason" CHECK ("reason" IS NULL OR ("reason" = btrim("reason") AND "reason" <> ''));
ALTER TABLE "quote_status_change"         ADD CONSTRAINT "ck_quote_status_change_reason"         CHECK ("reason" IS NULL OR ("reason" = btrim("reason") AND "reason" <> ''));
ALTER TABLE "work_order_status_change"    ADD CONSTRAINT "ck_work_order_status_change_reason"    CHECK ("reason" IS NULL OR ("reason" = btrim("reason") AND "reason" <> ''));

-- quote_document
ALTER TABLE "quote_document" ADD CONSTRAINT "ck_quote_document_detail" CHECK ("components_detail" <> '' AND "discounts_detail" <> '');
```

### 7.3 Claves foráneas entre subsistemas

| Desde (dueño) | Hacia (dueño) | `ON DELETE` |
| ------------- | ------------- | ----------- |
| `work_order.quote_item_id` (`work-orders`) | `quote_item` (`quoting`) | `RESTRICT` |
| `work_order.status_id`, `work_order_status_change.*_status_id` (`work-orders`) | `status` (cada subsistema su `scope`) | `RESTRICT` |
| `purchase_order.document_file_id`, `quote_document.file_id` (`quoting`) | `file` (`files`) | `RESTRICT` |
| `*_by_user_id` | `app_user` (`identity`) | `RESTRICT` |

### 7.4 Permisos (datos de la migración)

Nombres propuestos, a ajustar con los que ya cargó el Sprint 3.

| Permiso | Roles | Función |
| ------- | ----- | ------- |
| `quote-request:dismiss` | EC | Desestimar solicitud (CU-62) |
| `quote:report` | EC | Generar el documento de la cotización (CU-20) |
| `purchase-order:register` | ERP | Subir el documento y registrar la orden de compra (CU-23) |
| `work-order:read` | ERP, JT | Consultar OT y sus archivos (CU-19) |
| `file:read` | + JT | Solo los archivos de una OT; lo acota la aplicación (D-123) |

El historial de piezas (CU-16, EC) reutiliza el permiso de los endpoints de piezas
del Sprint 3; hay que confirmar cuál es (BD4-P5). Se escriben con el mismo patrón
de `INSERT … SELECT` del Sprint 3 (§6.4 de ese documento).

## 8. Concurrencia y transacciones

La base usa `READ COMMITTED` (el valor por defecto de Postgres) con bloqueos
explícitos y escrituras condicionales. No se usa `SERIALIZABLE`.

| Riesgo | Solución |
| ------ | -------- |
| **Cierre de la solicitud (T5).** Una cotización se adjudica y otra vence al mismo tiempo: cada transacción ve a la otra todavía abierta y la solicitud queda en `IN_QUOTATION` para siempre (write skew) | Toda operación que cambia el estado de una cotización, o la cantidad de cotizaciones de una solicitud, empieza con `SELECT … FOR UPDATE` sobre la fila de `quote_request`. Cubre también desestimar vs. emitir un borrador, y crear vs. eliminar un borrador |
| **Totales de una cotización.** Editar un ítem recalcula el descuento general y todos los totales | La modificación de ítems toma `SELECT … FOR UPDATE` de la fila de `quote` |
| **Orden de compra vs. vencimiento** | Los dos cambian la cotización con `UPDATE … WHERE status_id = :esperado`; gana uno y el otro recibe 0 filas |
| **Precio pactado** (RN34) | `UPDATE quote_item SET agreed_unit_price = … WHERE id = … AND agreed_unit_price IS NULL`, en la misma transacción que crea la orden |
| **Dos adjudicaciones de la misma cotización** | `UNIQUE (quote_id)` en `purchase_order`; el repositorio traduce `P2002` a `QUOTATION_NOT_QUOTED` |
| **Una OT por ítem** | `UNIQUE (quote_item_id)` |
| **Controles diarios (CU-22, CU-29)** | Son idempotentes por sus condiciones (`expires_at < hoy`, `agreed_delivery_date < hoy AND delayed_at IS NULL`). Una transacción por registro aísla las fallas. Con varias instancias se evita la ejecución doble con `pg_try_advisory_lock` o una tabla `scheduled_job_run` (BD4-P4) |

**Atomicidad de la adjudicación** (RNF11): una sola transacción escribe la orden de
compra, los precios pactados, el cambio de estado de la cotización con su
historial, las OT con su historial y, si corresponde, el cierre de la solicitud.
La creación de las OT cruza de `quoting` a `work-orders` por puerto y ACL (DA-02) y
**participa de la misma transacción** (`TransactionManagerPort`): no abre otra.

**Durabilidad y servicios externos.** El PDF del documento de la cotización se genera
y se sube a S3 antes de abrir la transacción corta que inserta el `file` y
`quote_document`. Si falla la inserción, el objeto huérfano lo limpia la tarea
programada de `files` (mismo criterio que las subidas sin confirmar a las 24 horas).
Lo mismo con el documento de la orden de compra.

**Vencimiento "diferido".** Una cotización `QUOTED` con `expires_at` pasada se
trata como vencida aunque el control diario no haya corrido (`QUOTATION_EXPIRED`).
Ese criterio va en un único predicado de repositorio, no repetido en cada consulta.
Índices: `quote (status_id, expires_at)` y `quote (quote_request_id, status_id)`.

## 9. Reglas que quedan en la aplicación

| Regla | Dónde | Por qué no la garantiza la base |
| ----- | ----- | ------------------------------- |
| Solo un ítem de primer nivel se adjudica y tiene OT | Caso de uso de la orden de compra | Sin `is_root` no hay FK que lo exprese (BD4-01) |
| Un ítem con `agreed_unit_price` pertenece a una cotización con `purchase_order` | Caso de uso de la orden de compra | Cruza dos tablas |
| Los ítems de una cotización con orden de compra no se modifican (RN34) | Dominio | Es una regla con efectos |
| La cantidad efectiva y el `own_cost` de un componente | Dominio, en cada recálculo | Depende de la cadena de ancestros (BD4-02) |
| La suma `components_cost` de un nodo es la de sus hijos | Dominio | Es un cálculo entre filas |
| El `scope` del estado es el de la entidad | API (BD4-11) | Sin FK compuesta |
| Transiciones de la solicitud, la cotización y la OT | Métodos de las entidades | Reglas con efectos (`06-maquinas-de-estado.md`) |
| Cierre automático de la solicitud (`evaluarCierre`, T5) | Entidad `QuoteRequest`, con el bloqueo de §8 | Regla con efectos |
| Un componente no puede ser de su propia pieza (ciclo lógico) | Dominio (BD4-P7) | Cruza `part` con el árbol |
| Orden y alcance de los archivos de un componente (D-123) | Caso de uso | Cruza tres tablas |
| Que el historial de un borrador se elimine con él | `ON DELETE CASCADE` (declarativo) | — |

## 10. Subsistemas y ADR

| Subsistema | Tablas |
| ---------- | ------ |
| `quoting` | `quote_request`, `quote`, `quote_item`, `quoted_*`, `quoted_item_file`, `purchase_order`, `quote_document`, `quote_request_status_change`, `quote_status_change` |
| `work-orders` | `work_order`, `work_order_status_change` |

Hay que actualizar o crear, antes de implementar:

- **ADR-014** y **DA-01**: cerrar la frontera entre `quoting` y `work-orders` con la
  tabla de arriba. Las lecturas de OT sobre la cotización van por puerto y ACL, y
  los dos subsistemas quedan con dependencia en ambos sentidos (BD4-P11).
- **ADR-016** (propuesta): agregar `WORK_ORDER` y las 8 filas de `status`.
- **ADR del planificador** (P-12): los controles diarios (00:05, hora de Córdoba)
  son infraestructura nueva y requieren ADR antes de implementarse.
- **ADR del procesamiento de archivos** (BD3-P3, P-09): sigue pendiente.

## 11. Plan de migraciones

La IA **no ejecuta migraciones**: modifica `schema.prisma` y agrega el SQL a mano a
la migración que crea el desarrollador (`make migrate-create name=<nombre>`, luego
`make migrate-dev`).

| Orden | Migración | Contenido |
| ----- | --------- | --------- |
| 1 | `sprint4_enum_values` | Solo `ALTER TYPE … ADD VALUE` (`WORK_ORDER`, `PURCHASE_ORDER`, `QUOTE_DOCUMENT`). Separada: el valor no puede usarse en la misma transacción |
| 2 | `sprint4_orders_and_history` | Enum `purchase_order_type_enum`; columnas de `quote_item` como **nullable**; tablas nuevas (§6); FK e índices; permisos de §7.4 |
| 2b | (misma migración, SQL a mano) | Relleno de los ítems existentes (abajo), `NOT NULL` y los `CHECK` de §7.2, el índice parcial de §6.4 y la baja de las columnas de `quote_request` |

**Relleno (P-13).** La base de desarrollo y de pruebas se reinicia (como en el
Sprint 3, BD3-10) o se migran los datos existentes:

1. Los ítems existentes son de primer nivel: `parent_item_id = NULL`; `own_cost` =
   `batch_cost + quantity × unit_cost`; `components_cost = 0`; `agreed_unit_price = NULL`.
2. `description_key`: `lower(translate(description, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN'))`
   (función incorporada, no es una extensión), o lo calcula un script de la
   aplicación con la misma función que usa en línea.
3. Historial de lo anterior: una fila `NULL → PENDING` en cada solicitud con
   `created_at`; `NULL → DRAFT` en cada cotización con `created_at`;
   `DRAFT → QUOTED` con `quoted_at`; las solicitudes y cotizaciones que no estén
   en su estado inicial suman la fila del estado actual con el instante de su
   última modificación, a falta de otra fuente (a confirmar: BD4-P8).
4. Solicitudes `DISMISSED` previas (si las hubiera): una fila en
   `quote_request_status_change` con sus tres campos de desestimación antes de
   quitar las columnas.

Orden de aplicación: columnas nullable → relleno → `NOT NULL` y `CHECK` → quitar
columnas viejas.

## 12. Alternativas descartadas

| Alternativa | Por qué no |
| ----------- | ---------- |
| `is_root` + FK compuesta a `(id, is_root)` desde la orden y la OT | Obliga a duplicar un dato derivado de `parent_item_id`. Se prefiere validar "solo raíces" en el dominio (BD4-01) |
| `purchase_order_item` (una fila por ítem adjudicado) | Más pura, pero el precio pactado cabe como atributo del ítem; `awarded` se resuelve en la aplicación (BD4-03) |
| Guardar la cantidad efectiva en cada nodo | Al cambiar la cantidad de la raíz hay que reescribir todo el árbol; es un dato derivado (BD4-02) |
| Partir `quote_item` en `quote_item` + una tabla 1:1 de precios | La base no puede exigir que cada raíz tenga su fila 1:1, y suma un join en cada lectura |
| Tabla única de historial con `entity_type` + `entity_id` | Sin integridad referencial: una baja de borrador (D-126) quedaría en manos del código, con huérfanos |
| Una sola tabla de historial con FK exclusivas (una por entidad, todas nullable) | Rompe la propiedad por subsistema (ADR-014) |
| `work_order_counter` con `UPDATE … RETURNING` | Serializa todas las adjudicaciones y evita huecos que el contrato no exige. Si P-15 lo pide, se agrega después |
| Guardar `dismissed_*` en `quote_request` | Duplica la fila `→ DISMISSED` del historial (BD4-06) |
| `quote_request_deleted_quote` o `SMALLINT[]` con los números eliminados | El contrato quita `deletedQuotationCodes` (BD4-07) |
| `FK compuesta (status_id, status_scope)` contra `status` | El `scope` lo valida la API (BD4-11) |
| `SERIALIZABLE` | `READ COMMITTED` con bloqueos explícitos alcanza y evita reintentos globales |

## 13. Pendientes

| ID | Tema | Detalle |
| -- | ---- | ------- |
| BD4-P1 | Reordenar componentes | `position` sale hoy del orden por `id`. Si el `PATCH` permite reordenarlos, hace falta una columna `position` |
| BD4-P2 | `ck_quote_item_root_own_cost` y el redondeo | Si el redondeo por paso (`r2`) produjera diferencias, ese `CHECK` pasa al dominio |
| BD4-P3 | Opciones del documento de la cotización | `components_detail` y `discounts_detail`: `VARCHAR` o enums |
| BD4-P4 | Ejecución única de los controles diarios | `pg_try_advisory_lock` o `scheduled_job_run`. Depende del ADR del planificador (P-12) |
| BD4-P5 | Permiso del historial de piezas (CU-16) | Confirmar cuál usan hoy los endpoints de piezas |
| BD4-P6 | Marca de demora en el historial de la OT | Si se registra, como fila con `from_status_id = to_status_id` |
| BD4-P7 | Una pieza como componente de sí misma | El contrato no lo prohíbe |
| BD4-P8 | Historial anterior al Sprint 4 (P-13) | Qué se reconstruye al migrar, si hay datos |
| BD4-P9 | Formato y continuidad del número de OT (P-15) | Si el cliente exige numeración sin huecos, se agrega un contador |
| BD4-P10 | DOC-51 | Resolver la tensión entre RN49 y el `CASCADE` del historial de un borrador |
| BD4-P11 | Lecturas de OT sobre la cotización | `work-orders` pide a `quoting`, por puerto y ACL, los datos que muestra CU-19 (2026-12-17): `work_order` no guarda copia. Falta definir cómo se filtra y pagina el listado por datos de la cotización; `quote_item (quote_id, description_key)` de §5.1 sirve a esa búsqueda (DA-01 de `backend.md`) |
