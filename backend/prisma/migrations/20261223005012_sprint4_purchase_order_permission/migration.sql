-- ── permiso para registrar órdenes de compra (CU-23, §3.16) ──
INSERT INTO "permission" ("code", "description") VALUES
    ('purchase-order:manage', 'Registrar órdenes de compra');

INSERT INTO "role_permission" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM (VALUES
    ('ERP', 'purchase-order:manage')
) AS m ("role_code", "permission_code")
JOIN "role" r       ON r."code" = m."role_code"
JOIN "permission" p ON p."code" = m."permission_code";