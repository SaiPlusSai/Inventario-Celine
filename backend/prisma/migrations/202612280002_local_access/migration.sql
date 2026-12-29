BEGIN;

ALTER TABLE "Operator"
  ADD COLUMN "username" TEXT,
  ADD COLUMN "passwordHash" TEXT,
  ADD COLUMN "enabled" BOOLEAN NOT NULL DEFAULT true,
  ADD CONSTRAINT "Operator_credentials_pair" CHECK (("username" IS NULL) = ("passwordHash" IS NULL));
CREATE UNIQUE INDEX "Operator_username_key" ON "Operator"("username");

CREATE TABLE "LocalSession" (
  "digest" TEXT PRIMARY KEY,
  "operatorId" TEXT NOT NULL,
  "activeBranchId" TEXT,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "LocalSession_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "LocalSession_activeBranchId_fkey" FOREIGN KEY ("activeBranchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "LocalSession_operatorId_idx" ON "LocalSession"("operatorId");
CREATE INDEX "LocalSession_activeBranchId_idx" ON "LocalSession"("activeBranchId");
CREATE INDEX "LocalSession_expiresAt_idx" ON "LocalSession"("expiresAt");

INSERT INTO "Permission" ("id") VALUES
  ('access.users.manage'),
  ('access.roles.manage'),
  ('access.permissions.manage');

COMMIT;
