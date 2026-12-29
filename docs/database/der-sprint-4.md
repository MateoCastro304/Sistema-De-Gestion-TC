# DER — Base de datos (Sprint 4)

Tablas nuevas y modificadas en el Sprint 4, con las tablas anteriores con las que
se relacionan. El diseño y sus motivos están en
[cambios de la base del Sprint 4](cambios-bdd-sprint4.md); las tablas del Sprint 3,
en el [DER Sprint 3](der-sprint-3.md), y las de los Sprints 1 y 2, en el
[DER Sprint 1 y 2](der-sprint-1-2.md).

**Estado:** aplicado en `schema.prisma` (17/12/2026); la migración está pendiente.

```mermaid
erDiagram
    quote_request ||--o{ quote : "origina"
    quote ||--|{ quote_item : "tiene (1..* al emitir)"
    quote_item |o--o{ quote_item : "contiene (componentes)"
    part ||--o{ quote_item : "se cotiza en"

    quote ||--o| purchase_order : "se adjudica con"
    file |o--o| purchase_order : "documento (D-111)"
    app_user ||--o{ purchase_order : "registra"

    quote ||--o{ quote_document : "documentos generados"
    file ||--o| quote_document : "PDF (QUOTE_DOCUMENT)"
    app_user ||--o{ quote_document : "genera"

    quote_item ||--o| work_order : "genera (solo primer nivel)"
    status ||--o{ work_order : "estado (scope WORK_ORDER)"

    quote_request ||--o{ quote_request_status_change : "historial"
    quote ||--o{ quote_status_change : "historial (CASCADE)"
    work_order ||--o{ work_order_status_change : "historial"
    status ||--o{ quote_request_status_change : "from y to (scope QUOTE_REQUEST)"
    status ||--o{ quote_status_change : "from y to (scope QUOTE)"
    status ||--o{ work_order_status_change : "from y to (scope WORK_ORDER)"
    app_user |o--o{ quote_request_status_change : "actor (NULL = sistema)"
    app_user |o--o{ quote_status_change : "actor (NULL = sistema)"
    app_user |o--o{ work_order_status_change : "actor (NULL = sistema)"

    status {
        int id PK
        varchar name
        status_scope_enum scope "suma WORK_ORDER"
    }
    app_user {
        int id PK
    }
    part {
        int id PK
    }
    file {
        uuid id PK
        document_type_enum document_type "suma PURCHASE_ORDER y QUOTE_DOCUMENT"
        entity_type_enum entity_type
        int entity_id
    }
    quote_request {
        int id PK
        int number UK
        int status_id FK
        int manager_factory_id FK
        int manager_customer_id FK
        int assigned_user_id FK
        date request_date
        varchar customer_reference
        varchar description
        varchar description_key
        int last_quote_sequence
        int created_by_user_id FK
    }
    quote {
        int id PK
        int quote_request_id FK
        int sequence
        int status_id FK
        int responsible_user_id FK
        currency_enum currency
        date quoted_at
        date expires_at
        numeric final_price
    }
    quote_item {
        int id PK
        int quote_id FK
        int parent_item_id FK "NULL en primer nivel"
        item_type_enum item_type
        int part_id FK
        varchar description
        varchar description_key
        int quantity "raiz: unidades; hijo: por conjunto"
        int delivery_days "solo primer nivel"
        numeric discount_percentage "solo primer nivel"
        varchar discount_reason "solo primer nivel"
        numeric batch_cost
        numeric unit_cost
        numeric own_cost
        numeric components_cost
        numeric total_cost
        numeric general_discount_amount "solo primer nivel"
        numeric item_discount_amount "solo primer nivel"
        numeric gross_unit_price "solo primer nivel"
        numeric gross_total_price "solo primer nivel"
        numeric unit_price "solo primer nivel"
        numeric total_price "solo primer nivel"
        numeric agreed_unit_price "solo primer nivel, NULL = no adjudicado"
        int last_own_process_id
        int last_outsourced_process_id
        int last_spare_part_id
    }
    purchase_order {
        int id PK
        int quote_id FK, UK
        purchase_order_type_enum type
        varchar number "solo FORMAL"
        date date
        uuid document_file_id FK, UK "obligatorio en FORMAL"
        varchar notes
        int registered_by_user_id FK
        timestamptz registered_at
    }
    quote_document {
        int id PK
        int quote_id FK
        uuid file_id FK, UK
        varchar components_detail
        varchar discounts_detail
        int generated_by_user_id FK
        timestamptz generated_at
    }
    quote_request_status_change {
        int id PK
        int quote_request_id FK
        int from_status_id FK "NULL en el alta"
        int to_status_id FK
        int changed_by_user_id FK "NULL = sistema"
        varchar reason
        timestamptz changed_at
    }
    quote_status_change {
        int id PK
        int quote_id FK
        int from_status_id FK "NULL en el alta"
        int to_status_id FK
        int changed_by_user_id FK "NULL = sistema"
        varchar reason
        timestamptz changed_at
    }
    work_order {
        int id PK "es el numero de OT"
        int quote_item_id FK, UK
        int status_id FK
        date agreed_delivery_date
        timestamptz delayed_at "NULL = no demorada"
        timestamptz created_at
    }
    work_order_status_change {
        int id PK
        int work_order_id FK
        int from_status_id FK "NULL en el alta"
        int to_status_id FK
        int changed_by_user_id FK "NULL = sistema"
        varchar reason
        timestamptz changed_at
    }
```

## Notas

- **Qué muestra.** Las tablas nuevas (`purchase_order`, `quote_document`,
  `quote_request_status_change`, `quote_status_change`, `work_order` y
  `work_order_status_change`), las modificadas (`quote_item` y `quote_request`) y,
  con solo sus claves o las columnas que cambian, las que se relacionan con ellas
  (`status`, `file`, `quote`, `part`, `app_user`). Las columnas de `quote` y de
  `part` están en el [DER Sprint 3](der-sprint-3.md). Las tablas `quoted_*` y
  `quoted_item_file` no cambian y cuelgan de `quote_item` como allí.
- **Dueños (ADR-014):** `quoting` escribe `purchase_order`, `quote_document`,
  `quote_request_status_change` y `quote_status_change`; `work-orders` escribe
  `work_order` y `work_order_status_change`.
- **Composite.** `quote_item.parent_item_id` es una FK a la misma tabla
  (`ON DELETE CASCADE`). Un ítem de primer nivel tiene `parent_item_id` nulo y es
  el único que tiene plazo, descuento, precios al cliente y `agreed_unit_price`;
  lo exige un `CHECK`. No hay columna `is_root`. Que una OT o un precio pactado
  sean de un ítem de primer nivel lo valida el dominio.
- **Lo que no se guarda.** Cantidad efectiva de un componente, `awarded`, total
  pactado, `code` de la OT (`OT-` + `id`), referencia de la orden de compra, marca
  `delayed` (es `delayed_at IS NOT NULL`) y los datos de la desestimación (salen de la
  fila `→ DISMISSED` de `quote_request_status_change`).
- **Historial.** Una tabla por entidad, con FK real. `quote_status_change` se borra
  en cascada con su cotización (D-126); las otras dos usan `RESTRICT`. Las dos
  columnas `from_status_id` y `to_status_id` apuntan a `status` sin FK compuesta con
  el `scope`: lo valida la API (ADR-016).
- **FK entre subsistemas.** `work_order.quote_item_id` (`work-orders` →
  `quoting`, `RESTRICT`), `purchase_order.document_file_id` y
  `quote_document.file_id` (`quoting` → `files`, `RESTRICT`).
- **`purchase_order` → `file`** es una FK real (`document_file_id`); el archivo
  además tiene `entity_type = QUOTE` y `entity_id` de la cotización, como el resto
  de la documentación (FK polimórfica, sin integridad en la base).
- `created_at` y `updated_at` de las tablas del Sprint 3 se omiten por espacio.
