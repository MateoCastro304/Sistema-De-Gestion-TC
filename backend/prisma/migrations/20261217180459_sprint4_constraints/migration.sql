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
