BEGIN;

INSERT INTO "Permission" ("id") VALUES
  ('inventory.read'), ('inventory.catalog.manage'), ('inventory.movements.manage')
ON CONFLICT DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT "Role".id, grants.id FROM "Role"
CROSS JOIN (VALUES ('inventory.read'), ('inventory.catalog.manage'), ('inventory.movements.manage')) AS grants(id)
WHERE "Role".id = 'general-administrator'
ON CONFLICT DO NOTHING;

COMMIT;
