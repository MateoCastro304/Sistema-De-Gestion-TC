# DER — Base de datos (Sprint 3)

Tablas nuevas y modificadas por la migración A del Sprint 3, con las tablas de
sprints anteriores con las que se relacionan. El diseño y sus motivos están en
[cambios de la base del Sprint 3](cambios-bdd-sprint3.md); las tablas de los
Sprints 1 y 2, en el [DER Sprint 1 y 2](der-sprint-1-2.md).

```mermaid
erDiagram
    factory_customer ||--o{ manager_customer : "tiene"
    manager_customer ||--o{ quote_request : "pide"
    app_user ||--o{ quote_request : "asignado"
    quote_request ||--o{ quote : "origina"
    status ||--o{ quote_request : "estado (scope QUOTE_REQUEST)"
    status ||--o{ quote : "estado (scope QUOTE)"
    status ||--o{ file : "vista previa (scope PREVIEW)"
    app_user ||--o{ quote : "responsable"
    quote ||--|{ quote_item : "tiene (1..* al emitir)"
    factory_customer ||--o{ part : "tiene"
    part ||--o{ quote_item : "se cotiza en"
    quote_item ||--|| quoted_material : "material"
    material ||--o{ quoted_material : ""
    supplier ||--o{ quoted_material : ""
    quote_item ||--o{ quoted_own_process : "procesos propios"
    process_type ||--o{ quoted_own_process : ""
    quote_item ||--o{ quoted_outsourced_process : "tercerizados"
    supplier ||--o{ quoted_outsourced_process : ""
    quote_item ||--o| quoted_painting : "pintura"
    supplier ||--o{ quoted_painting : ""
    quote_item ||--o{ quoted_spare_part : "repuestos"
    supplier ||--o{ quoted_spare_part : ""
    quote_item ||--o{ quoted_item_file : "usa"
    file ||--o{ quoted_item_file : ""
    quote_request ||--o{ file : "documentación (FK polimórfica)"
    part |o--o{ file : "planos de la pieza"
    file ||--o{ file_download : "auditoría"
    app_user ||--o{ file_download : ""

    status {
        int id PK
        varchar name
        status_scope_enum scope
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
        date dismissed_at
        varchar dismissal_reason
        int dismissed_by_user_id FK
        int created_by_user_id FK
    }
    part {
        int id PK
        int factory_id FK
        varchar drawing_number
        varchar drawing_key
        varchar revision
        varchar revision_key
        varchar variant
        varchar variant_key
        smallint internal_sequence
        varchar internal_code
        varchar name
        int created_by_user_id FK
    }
    quote {
        int id PK
        int quote_request_id FK
        int sequence
        int status_id FK
        int responsible_user_id FK
        currency_enum currency
        numeric exchange_rate
        int validity_days
        varchar notes
        date quoted_at
        date expires_at
        varchar payment_terms
        numeric general_discount_percentage
        varchar general_discount_reason
        numeric down_payment_percentage
        numeric subtotal
        numeric general_discount_amount
        numeric item_discounts_amount
        numeric final_price
        numeric down_payment_amount
    }
    quote_item {
        int id PK
        int quote_id FK
        item_type_enum item_type
        int part_id FK
        varchar description
        int quantity
        int delivery_days
        numeric discount_percentage
        varchar discount_reason
        numeric batch_cost
        numeric unit_cost
        numeric total_cost
        numeric general_discount_amount
        numeric item_discount_amount
        numeric gross_unit_price
        numeric gross_total_price
        numeric unit_price
        numeric total_price
        int last_own_process_id
        int last_outsourced_process_id
        int last_spare_part_id
    }
    quoted_material {
        int quote_item_id PK
        int material_id FK
        int supplier_id FK
        varchar presentation
        measure_unit_enum unit
        numeric quantity
        numeric unit_price
        numeric cost
    }
    quoted_own_process {
        int quote_item_id PK
        int id PK
        int process_type_id FK
        varchar description
        numeric hours_per_unit
        numeric hourly_rate
        numeric cost_per_unit
    }
    quoted_outsourced_process {
        int quote_item_id PK
        int id PK
        int supplier_id FK
        varchar name
        varchar description
        numeric total_cost
    }
    quoted_painting {
        int quote_item_id PK
        int supplier_id FK
        varchar paint_type
        numeric liters
        numeric price_per_liter
        numeric supply_cost
        numeric hours_per_unit
        numeric hourly_rate
        numeric labor_cost_per_unit
    }
    quoted_spare_part {
        int quote_item_id PK
        int id PK
        int supplier_id FK
        varchar description
        numeric quantity_per_unit
        numeric unit_price
        numeric cost_per_unit
    }
    quoted_item_file {
        int quote_item_id PK
        uuid file_id PK
    }
    file {
        uuid id PK
        varchar s3_bucket
        varchar s3_key UK
        varchar original_name
        varchar extension
        varchar mime_type
        bigint size_bytes
        document_type_enum document_type
        entity_type_enum entity_type
        int entity_id
        int part_id FK
        int uploaded_by_user_id FK
        timestamptz upload_confirmed_at
        int preview_status_id FK
        preview_format_enum preview_format
        varchar thumbnail_key
        varchar preview_key
        varchar printable_key
        varchar processing_error
        timestamptz processed_at
    }
    file_download {
        bigint id PK
        uuid file_id FK
        int user_id FK
        timestamptz downloaded_at
    }
```

## Notas

- **Dueños (ADR-014, ADR-015):** `quoting` escribe `quote_request`, `part`,
  `quote`, `quote_item` y las `quoted_*`; `files` escribe `file` y
  `file_download`.
- **`file` → `quote_request`** es una FK polimórfica (`entity_type` +
  `entity_id`), sin integridad en la base: el diagrama la muestra como relación,
  pero no hay `FOREIGN KEY`.
- **Claves compuestas:** `quoted_own_process`, `quoted_outsourced_process` y
  `quoted_spare_part` usan `(quote_item_id, id)`, con `id` correlativo dentro del
  ítem y contadores en `quote_item` (§5 del documento de cambios).
  `quoted_material` y `quoted_painting` usan solo `quote_item_id`.
- **Migración B** (fábricas: `code`, `payment_terms`, CUIT opcional) no está en
  este diagrama: se aplica junto con el fix de fábricas.
- `created_at` y `updated_at` están en todas las tablas y se omiten por espacio.
