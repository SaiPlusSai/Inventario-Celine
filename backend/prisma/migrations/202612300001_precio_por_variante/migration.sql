-- Preserve existing product prices for legacy records.
ALTER TABLE "Product" ALTER COLUMN "salePrice" DROP NOT NULL;
