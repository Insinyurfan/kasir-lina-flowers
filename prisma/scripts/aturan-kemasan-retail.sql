-- Aturan kemasan kosong; Owner mengisi ukuran hasil ukur melalui halaman privat.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS "RetailPackingRule" (
  id SERIAL PRIMARY KEY,
  "productId" INTEGER NOT NULL REFERENCES "Product"(id) ON DELETE RESTRICT,
  "variantId" INTEGER,
  "maxPieces" INTEGER NOT NULL,
  "tareGrams" INTEGER NOT NULL,
  "lengthMm" INTEGER NOT NULL,
  "widthMm" INTEGER NOT NULL,
  "heightMm" INTEGER NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  version INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RetailPackingRule_variant_fkey" FOREIGN KEY ("productId", "variantId")
    REFERENCES "ProductVariant"("productId", id) ON DELETE CASCADE,
  CONSTRAINT "RetailPackingRule_values_check" CHECK (
    "maxPieces" BETWEEN 1 AND 100000 AND "tareGrams" BETWEEN 0 AND 2147483647
    AND "lengthMm" BETWEEN 1 AND 1000000 AND "widthMm" BETWEEN 1 AND 1000000
    AND "heightMm" BETWEEN 1 AND 1000000 AND version >= 0
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS "RetailPackingRule_product_key"
  ON "RetailPackingRule" ("productId") WHERE "variantId" IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "RetailPackingRule_variant_key"
  ON "RetailPackingRule" ("productId", "variantId") WHERE "variantId" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "RetailPackingRule_product_idx" ON "RetailPackingRule" ("productId");

CREATE TABLE IF NOT EXISTS "RetailQuoteBudget" (
  "bucketKey" TEXT PRIMARY KEY,
  hits INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RetailQuoteBudget_hits_check" CHECK (hits >= 0)
);
CREATE INDEX IF NOT EXISTS "RetailQuoteBudget_createdAt_idx" ON "RetailQuoteBudget" ("createdAt");

COMMIT;
