-- Permiso para consultar órdenes de trabajo (CU-19), para JT y ERP. Solo datos: no cambia el esquema.
INSERT INTO "permission" ("code", "description")
VALUES ('work-order:read', 'Consultar órdenes de trabajo')
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "role_permission" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "role" r
CROSS JOIN "permission" p
WHERE r."code" IN ('JT', 'ERP') AND p."code" = 'work-order:read'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
