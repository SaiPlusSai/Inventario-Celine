-- Inventario Celine. Reconstrucción del esquema de aplicación en PostgreSQL.
-- Fuente: backend/prisma/migrations, en orden. Ejecutar en una base sin esquema celine.
-- El historial de Prisma se gestiona con Prisma Migrate.

BEGIN;
CREATE SCHEMA "celine";
SET LOCAL search_path TO "celine", pg_catalog;

-- 202612280001_initial/migration.sql
-- CreateEnum
CREATE TYPE "MovementKind" AS ENUM ('ENTRY', 'ISSUE', 'SALE', 'TRANSFER_OUT', 'TRANSFER_IN', 'EXCHANGE_OUT', 'EXCHANGE_IN', 'RETURN', 'REVERSAL_IN', 'REVERSAL_OUT');

-- CreateEnum
CREATE TYPE "IncidentStatus" AS ENUM ('OPEN', 'RESOLVED');

-- CreateTable
CREATE TABLE "Branch" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Branch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Role" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" TEXT NOT NULL,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "roleId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("roleId","permissionId")
);

-- CreateTable
CREATE TABLE "Operator" (
    "id" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "branchId" TEXT,

    CONSTRAINT "Operator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Brand" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "categoryId" TEXT NOT NULL,
    "brandId" TEXT,
    "salePrice" DECIMAL NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductPhoto" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "relativePath" TEXT NOT NULL,

    CONSTRAINT "ProductPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Offer" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "price" DECIMAL NOT NULL,

    CONSTRAINT "Offer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Variant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "code" TEXT,
    "salePrice" DECIMAL,

    CONSTRAINT "Variant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Stock" (
    "id" SERIAL NOT NULL,
    "variantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reason" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isEntry" BOOLEAN NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Reason_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Movement" (
    "id" SERIAL NOT NULL,
    "stockId" INTEGER NOT NULL,
    "operatorId" TEXT NOT NULL,
    "reasonId" TEXT NOT NULL,
    "kind" "MovementKind" NOT NULL,
    "before" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "after" INTEGER NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "salePrice" DECIMAL,
    "originalId" INTEGER,

    CONSTRAINT "Movement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Layer" (
    "id" SERIAL NOT NULL,
    "stockId" INTEGER NOT NULL,
    "movementId" INTEGER NOT NULL,
    "originalLayerId" INTEGER,
    "sourceAllocationId" INTEGER,
    "receivedAt" TIMESTAMPTZ(3) NOT NULL,
    "originSequence" INTEGER NOT NULL,
    "unitCost" DECIMAL NOT NULL,
    "quantity" INTEGER NOT NULL,
    "remaining" INTEGER NOT NULL,

    CONSTRAINT "Layer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Allocation" (
    "id" SERIAL NOT NULL,
    "movementId" INTEGER NOT NULL,
    "layerId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "Allocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Incident" (
    "id" SERIAL NOT NULL,
    "kind" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "stockId" INTEGER NOT NULL,
    "operatorId" TEXT NOT NULL,
    "originalId" INTEGER,
    "quantity" INTEGER,
    "status" "IncidentStatus" NOT NULL DEFAULT 'OPEN',
    "reportedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Incident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CostConfirmation" (
    "id" SERIAL NOT NULL,
    "incidentId" INTEGER NOT NULL,
    "movementId" INTEGER NOT NULL,
    "operatorId" TEXT NOT NULL,
    "previousCost" DECIMAL,
    "confirmedCost" DECIMAL NOT NULL,
    "reason" TEXT NOT NULL,
    "confirmedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CostConfirmation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Role_name_key" ON "Role"("name");

-- CreateIndex
CREATE INDEX "RolePermission_permissionId_idx" ON "RolePermission"("permissionId");

-- CreateIndex
CREATE INDEX "Operator_roleId_idx" ON "Operator"("roleId");

-- CreateIndex
CREATE INDEX "Operator_branchId_idx" ON "Operator"("branchId");

-- CreateIndex
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");

-- CreateIndex
CREATE INDEX "Product_brandId_idx" ON "Product"("brandId");

-- CreateIndex
CREATE INDEX "Product_code_idx" ON "Product"("code");

-- CreateIndex
CREATE INDEX "ProductPhoto_productId_idx" ON "ProductPhoto"("productId");

-- CreateIndex
CREATE INDEX "Offer_productId_startsAt_idx" ON "Offer"("productId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "Variant_productId_color_size_key" ON "Variant"("productId", "color", "size");

-- CreateIndex
CREATE INDEX "Stock_branchId_idx" ON "Stock"("branchId");

-- CreateIndex
CREATE UNIQUE INDEX "Stock_variantId_branchId_key" ON "Stock"("variantId", "branchId");

-- CreateIndex
CREATE INDEX "Movement_stockId_occurredAt_id_idx" ON "Movement"("stockId", "occurredAt", "id");

-- CreateIndex
CREATE INDEX "Movement_originalId_kind_idx" ON "Movement"("originalId", "kind");

-- CreateIndex
CREATE INDEX "Movement_operatorId_idx" ON "Movement"("operatorId");

-- CreateIndex
CREATE INDEX "Movement_reasonId_idx" ON "Movement"("reasonId");

-- CreateIndex
CREATE INDEX "Layer_stockId_receivedAt_originSequence_id_idx" ON "Layer"("stockId", "receivedAt", "originSequence", "id");

-- CreateIndex
CREATE INDEX "Layer_movementId_idx" ON "Layer"("movementId");

-- CreateIndex
CREATE INDEX "Layer_originalLayerId_idx" ON "Layer"("originalLayerId");

-- CreateIndex
CREATE INDEX "Layer_sourceAllocationId_idx" ON "Layer"("sourceAllocationId");

-- CreateIndex
CREATE INDEX "Allocation_layerId_idx" ON "Allocation"("layerId");

-- CreateIndex
CREATE UNIQUE INDEX "Allocation_movementId_layerId_key" ON "Allocation"("movementId", "layerId");

-- CreateIndex
CREATE INDEX "Incident_stockId_status_idx" ON "Incident"("stockId", "status");

-- CreateIndex
CREATE INDEX "Incident_operatorId_idx" ON "Incident"("operatorId");

-- CreateIndex
CREATE INDEX "Incident_originalId_idx" ON "Incident"("originalId");

-- CreateIndex
CREATE UNIQUE INDEX "CostConfirmation_incidentId_key" ON "CostConfirmation"("incidentId");

-- CreateIndex
CREATE INDEX "CostConfirmation_movementId_idx" ON "CostConfirmation"("movementId");

-- CreateIndex
CREATE INDEX "CostConfirmation_operatorId_idx" ON "CostConfirmation"("operatorId");

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Operator" ADD CONSTRAINT "Operator_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Operator" ADD CONSTRAINT "Operator_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductPhoto" ADD CONSTRAINT "ProductPhoto_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Variant" ADD CONSTRAINT "Variant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stock" ADD CONSTRAINT "Stock_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stock" ADD CONSTRAINT "Stock_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "Variant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movement" ADD CONSTRAINT "Movement_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "Stock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movement" ADD CONSTRAINT "Movement_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movement" ADD CONSTRAINT "Movement_reasonId_fkey" FOREIGN KEY ("reasonId") REFERENCES "Reason"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movement" ADD CONSTRAINT "Movement_originalId_fkey" FOREIGN KEY ("originalId") REFERENCES "Movement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Layer" ADD CONSTRAINT "Layer_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "Stock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Layer" ADD CONSTRAINT "Layer_movementId_fkey" FOREIGN KEY ("movementId") REFERENCES "Movement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Layer" ADD CONSTRAINT "Layer_originalLayerId_fkey" FOREIGN KEY ("originalLayerId") REFERENCES "Layer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Layer" ADD CONSTRAINT "Layer_sourceAllocationId_fkey" FOREIGN KEY ("sourceAllocationId") REFERENCES "Allocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allocation" ADD CONSTRAINT "Allocation_movementId_fkey" FOREIGN KEY ("movementId") REFERENCES "Movement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allocation" ADD CONSTRAINT "Allocation_layerId_fkey" FOREIGN KEY ("layerId") REFERENCES "Layer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "Stock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_originalId_fkey" FOREIGN KEY ("originalId") REFERENCES "Movement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostConfirmation" ADD CONSTRAINT "CostConfirmation_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostConfirmation" ADD CONSTRAINT "CostConfirmation_movementId_fkey" FOREIGN KEY ("movementId") REFERENCES "Movement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostConfirmation" ADD CONSTRAINT "CostConfirmation_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- DECIMAL without typmod preserves the submitted scale for validation.
CREATE FUNCTION valid_money(value numeric) RETURNS boolean
LANGUAGE sql IMMUTABLE STRICT
RETURN scale(value) <= 2 AND value >= 0 AND value < 'Infinity'::numeric;

ALTER TABLE "Product" ADD CONSTRAINT product_sale_price_money CHECK (valid_money("salePrice"));
ALTER TABLE "Variant" ADD CONSTRAINT variant_sale_price_money CHECK (valid_money("salePrice"));
ALTER TABLE "Offer"
  ADD CONSTRAINT offer_price_money CHECK (valid_money(price)),
  ADD CONSTRAINT offer_period CHECK ("startsAt" < "endsAt");
ALTER TABLE "Stock" ADD CONSTRAINT stock_nonnegative CHECK (quantity >= 0);
ALTER TABLE "Movement"
  ADD CONSTRAINT movement_sale_price_money CHECK (valid_money("salePrice")),
  ADD CONSTRAINT movement_sale_price_required CHECK (
    (kind = 'SALE' AND "salePrice" IS NOT NULL AND "salePrice" > 0)
    OR (kind <> 'SALE' AND "salePrice" IS NULL)
  ),
  ADD CONSTRAINT movement_balances CHECK (
    quantity > 0 AND "before" >= 0 AND "after" >= 0
    AND "after"::bigint - "before"::bigint =
      CASE WHEN kind IN ('ENTRY', 'TRANSFER_IN', 'EXCHANGE_IN', 'RETURN', 'REVERSAL_IN')
           THEN quantity ELSE -quantity END
  ),
  ADD CONSTRAINT movement_link_required CHECK (
    kind NOT IN ('TRANSFER_IN', 'EXCHANGE_IN', 'REVERSAL_IN', 'REVERSAL_OUT')
    OR "originalId" IS NOT NULL
  );
ALTER TABLE "Layer"
  ADD CONSTRAINT layer_cost_money CHECK (valid_money("unitCost")),
  ADD CONSTRAINT layer_quantities CHECK (quantity > 0 AND remaining BETWEEN 0 AND quantity),
  ADD CONSTRAINT layer_origin CHECK (("originalLayerId" IS NULL) = ("sourceAllocationId" IS NULL));
ALTER TABLE "Allocation" ADD CONSTRAINT allocation_quantity CHECK (quantity > 0);
ALTER TABLE "Incident"
  ADD CONSTRAINT incident_quantity CHECK (quantity > 0),
  ADD CONSTRAINT incident_unknown_return_quantity CHECK (kind <> 'RETURN_COST_UNKNOWN' OR quantity IS NOT NULL);
ALTER TABLE "CostConfirmation"
  ADD CONSTRAINT confirmation_cost_money CHECK (valid_money("confirmedCost")),
  ADD CONSTRAINT confirmation_previous_cost_money CHECK (valid_money("previousCost")),
  ADD CONSTRAINT confirmation_reason_required CHECK (length(btrim(reason)) > 0);

CREATE FUNCTION reject_history_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'El historial es inmutable' USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER movement_immutable BEFORE UPDATE OR DELETE ON "Movement"
FOR EACH ROW EXECUTE FUNCTION reject_history_change();
CREATE TRIGGER allocation_immutable BEFORE UPDATE OR DELETE ON "Allocation"
FOR EACH ROW EXECUTE FUNCTION reject_history_change();
CREATE TRIGGER confirmation_immutable BEFORE UPDATE OR DELETE ON "CostConfirmation"
FOR EACH ROW EXECUTE FUNCTION reject_history_change();

CREATE FUNCTION protect_fifo_layer() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' OR (to_jsonb(NEW) - 'remaining') IS DISTINCT FROM (to_jsonb(OLD) - 'remaining') THEN
    RAISE EXCEPTION 'El origen y costo del tramo FIFO son inmutables' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER layer_trace_immutable BEFORE UPDATE OR DELETE ON "Layer"
FOR EACH ROW EXECUTE FUNCTION protect_fifo_layer();

INSERT INTO "Permission" (id) VALUES ('inventory.cost.confirm');
INSERT INTO "Reason" (id, name, "isEntry") VALUES
  ('purchase', 'Compra de mercadería', true),
  ('customer-return', 'Devolución de cliente', true),
  ('adjustment-in', 'Ajuste positivo', true),
  ('transfer-in', 'Recepción de traslado', true),
  ('exchange-in', 'Recepción de intercambio', true),
  ('other-in', 'Otro', true),
  ('sale', 'Venta', false),
  ('transfer-out', 'Traslado a otra sucursal', false),
  ('gift', 'Regalo o entrega gratuita', false),
  ('exchange-out', 'Intercambio de productos', false),
  ('damaged', 'Producto dañado o defectuoso', false),
  ('lost', 'Pérdida', false),
  ('supplier-return', 'Devolución a proveedor', false),
  ('adjustment-out', 'Ajuste negativo de inventario', false),
  ('other-out', 'Otros motivos autorizados', false);

-- 202612280002_local_access/migration.sql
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

-- 202612290003_inventory_permissions/migration.sql
INSERT INTO "Permission" ("id") VALUES
  ('inventory.read'), ('inventory.catalog.manage'), ('inventory.movements.manage')
ON CONFLICT DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT "Role".id, grants.id FROM "Role"
CROSS JOIN (VALUES ('inventory.read'), ('inventory.catalog.manage'), ('inventory.movements.manage')) AS grants(id)
WHERE "Role".id = 'general-administrator'
ON CONFLICT DO NOTHING;

COMMIT;
-- Price is now recorded per variant; preserve legacy product prices.
ALTER TABLE "Product" ALTER COLUMN "salePrice" DROP NOT NULL;
