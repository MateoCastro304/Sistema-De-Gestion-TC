-- ═════════════════════════════════════════════════════════════════════
-- Sprint 3 · SQL a mano (docs/database/cambios-bdd-sprint3.md §6.2 y §6.4)
-- ═════════════════════════════════════════════════════════════════════

-- ── file ──
ALTER TABLE "file" ADD CONSTRAINT "ck_file_size_range" CHECK ("size_bytes" > 0 AND "size_bytes" <= 52428800);
ALTER TABLE "file" ADD CONSTRAINT "ck_file_extension_lower" CHECK ("extension" = lower("extension") AND "extension" <> '');
ALTER TABLE "file" ADD CONSTRAINT "ck_file_original_name_trimmed" CHECK ("original_name" = btrim("original_name") AND "original_name" <> '');
ALTER TABLE "file" ADD CONSTRAINT "ck_file_ready_has_derivatives"
  CHECK ("preview_status" <> 'READY' OR ("thumbnail_key" IS NOT NULL AND "preview_key" IS NOT NULL AND "preview_format" IS NOT NULL));

-- ── quote_request ──
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_number_positive" CHECK ("number" > 0);
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_last_sequence" CHECK ("last_quote_sequence" >= 0);
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_description_trimmed" CHECK ("description" = btrim("description") AND "description" <> '');
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_reference_trimmed"
  CHECK ("customer_reference" IS NULL OR ("customer_reference" = btrim("customer_reference") AND "customer_reference" <> ''));
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_dismissal_reason_trimmed"
  CHECK ("dismissal_reason" IS NULL OR ("dismissal_reason" = btrim("dismissal_reason") AND "dismissal_reason" <> ''));
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_dismissal_complete"
  CHECK ((("dismissed_at" IS NULL) = ("dismissal_reason" IS NULL)) AND (("dismissed_at" IS NULL) = ("dismissed_by_user_id" IS NULL)));
ALTER TABLE "quote_request" ADD CONSTRAINT "ck_quote_request_dismissed_status"
  CHECK (("status" = 'DISMISSED') = ("dismissed_at" IS NOT NULL));

-- ── part ──
ALTER TABLE "part" ADD CONSTRAINT "ck_part_identity"
  CHECK (("drawing_number" IS NULL AND "drawing_key" IS NULL AND "internal_sequence" IS NOT NULL AND "internal_code" IS NOT NULL)
      OR ("drawing_number" IS NOT NULL AND "drawing_key" IS NOT NULL AND "internal_sequence" IS NULL AND "internal_code" IS NULL));
ALTER TABLE "part" ADD CONSTRAINT "ck_part_internal_sequence_range" CHECK ("internal_sequence" IS NULL OR "internal_sequence" BETWEEN 1 AND 9999);
ALTER TABLE "part" ADD CONSTRAINT "ck_part_internal_code_format" CHECK ("internal_code" IS NULL OR "internal_code" ~ '^[A-Z0-9]{3}-[0-9]{4}$');
ALTER TABLE "part" ADD CONSTRAINT "ck_part_name_trimmed" CHECK ("name" = btrim("name") AND "name" <> '');
ALTER TABLE "part" ADD CONSTRAINT "ck_part_variant_key" CHECK (("variant" IS NULL) = ("variant_key" = ''));

-- ── quote ──
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_sequence_positive" CHECK ("sequence" > 0);
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_general_data" CHECK ("exchange_rate" > 0 AND "validity_days" > 0);
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_general_discount"
  CHECK (("general_discount_percentage" IS NULL) = ("general_discount_reason" IS NULL)
     AND ("general_discount_percentage" IS NULL OR ("general_discount_percentage" > 0 AND "general_discount_percentage" < 100)));
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_down_payment"
  CHECK ("down_payment_percentage" IS NULL OR ("down_payment_percentage" > 0 AND "down_payment_percentage" < 100));
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_issued_data"
  CHECK ("status" = 'DRAFT' OR ("quoted_at" IS NOT NULL AND "expires_at" IS NOT NULL AND "payment_terms" IS NOT NULL));
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_draft_dates" CHECK ("status" <> 'DRAFT' OR ("quoted_at" IS NULL AND "expires_at" IS NULL));
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_expires_after_quoted" CHECK ("expires_at" IS NULL OR "expires_at" > "quoted_at");
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_totals_non_negative"
  CHECK ("subtotal" >= 0 AND "general_discount_amount" >= 0 AND "item_discounts_amount" >= 0 AND "final_price" >= 0);
ALTER TABLE "quote" ADD CONSTRAINT "ck_quote_texts_trimmed"
  CHECK (("notes" IS NULL OR ("notes" = btrim("notes") AND "notes" <> ''))
     AND ("payment_terms" IS NULL OR ("payment_terms" = btrim("payment_terms") AND "payment_terms" <> ''))
     AND ("general_discount_reason" IS NULL OR ("general_discount_reason" = btrim("general_discount_reason") AND "general_discount_reason" <> '')));

-- ── quote_item ──
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_quantities" CHECK ("quantity" > 0 AND "delivery_days" > 0);
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_discount"
  CHECK (("discount_percentage" IS NULL) = ("discount_reason" IS NULL)
     AND ("discount_percentage" IS NULL OR ("discount_percentage" > 0 AND "discount_percentage" < 100)));
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_counters"
  CHECK ("last_own_process_id" >= 0 AND "last_outsourced_process_id" >= 0 AND "last_spare_part_id" >= 0);
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_total_cost_positive" CHECK ("total_cost" > 0);
ALTER TABLE "quote_item" ADD CONSTRAINT "ck_quote_item_texts_trimmed"
  CHECK ("description" = btrim("description") AND "description" <> ''
     AND ("discount_reason" IS NULL OR ("discount_reason" = btrim("discount_reason") AND "discount_reason" <> '')));

-- ── componentes del ítem ──
ALTER TABLE "quoted_material" ADD CONSTRAINT "ck_quoted_material_values" CHECK ("quantity" > 0 AND "unit_price" > 0);
ALTER TABLE "quoted_material" ADD CONSTRAINT "ck_quoted_material_presentation_trimmed" CHECK ("presentation" = btrim("presentation") AND "presentation" <> '');
ALTER TABLE "quoted_own_process" ADD CONSTRAINT "ck_quoted_own_process_values" CHECK ("id" > 0 AND "hours_per_unit" > 0 AND "hourly_rate" > 0);
ALTER TABLE "quoted_own_process" ADD CONSTRAINT "ck_quoted_own_process_description_trimmed" CHECK ("description" = btrim("description") AND "description" <> '');
ALTER TABLE "quoted_outsourced_process" ADD CONSTRAINT "ck_quoted_outsourced_values" CHECK ("id" > 0 AND "total_cost" > 0);
ALTER TABLE "quoted_outsourced_process" ADD CONSTRAINT "ck_quoted_outsourced_texts_trimmed"
  CHECK ("name" = btrim("name") AND "name" <> '' AND "description" = btrim("description") AND "description" <> '');
ALTER TABLE "quoted_painting" ADD CONSTRAINT "ck_quoted_painting_values"
  CHECK ("liters" > 0 AND "price_per_liter" > 0 AND "hours_per_unit" > 0 AND "hourly_rate" > 0);
ALTER TABLE "quoted_painting" ADD CONSTRAINT "ck_quoted_painting_type_trimmed" CHECK ("paint_type" = btrim("paint_type") AND "paint_type" <> '');
ALTER TABLE "quoted_spare_part" ADD CONSTRAINT "ck_quoted_spare_part_values" CHECK ("id" > 0 AND "quantity_per_unit" > 0 AND "unit_price" > 0);
ALTER TABLE "quoted_spare_part" ADD CONSTRAINT "ck_quoted_spare_part_description_trimmed" CHECK ("description" = btrim("description") AND "description" <> '');

-- ── permisos (§6.4) ──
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