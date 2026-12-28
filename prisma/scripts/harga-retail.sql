-- Phase 1.2, setelah histori-penjualan.sql dan mto.sql.
BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE "TransactionItem" ADD COLUMN IF NOT EXISTS "pcsFactor" INTEGER
  CHECK ("pcsFactor" IN (1,12,72,144));
CREATE UNIQUE INDEX IF NOT EXISTS "ProductVariant_productId_id_key"
  ON "ProductVariant" ("productId", id);

CREATE TABLE IF NOT EXISTS "ProductUnit" (
  "productId" INTEGER NOT NULL REFERENCES "Product"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  code TEXT NOT NULL,
  factor INTEGER NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  PRIMARY KEY ("productId", code),
  CHECK ((code, factor) IN (('pcs',1),('lusin',12),('setengah_gross',72),('gross',144)))
);

CREATE TABLE IF NOT EXISTS "ProductPrice" (
  id SERIAL PRIMARY KEY,
  "productId" INTEGER NOT NULL,
  "unitCode" TEXT NOT NULL CHECK ("unitCode" = 'pcs'),
  "variantId" INTEGER,
  channel TEXT NOT NULL CHECK (channel = 'RETAIL'),
  mode TEXT NOT NULL,
  amount INTEGER,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  FOREIGN KEY ("productId","unitCode") REFERENCES "ProductUnit"("productId",code)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("productId","variantId") REFERENCES "ProductVariant"("productId",id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CHECK ((mode = 'OWN' AND amount IS NOT NULL AND amount > 0)
      OR (mode = 'INHERIT' AND "variantId" IS NOT NULL AND amount IS NULL)
      OR (mode = 'OFF' AND amount IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS "retail_product_price"
  ON "ProductPrice" ("productId",channel,"unitCode") WHERE "variantId" IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "retail_variant_price"
  ON "ProductPrice" ("productId",channel,"unitCode","variantId") WHERE "variantId" IS NOT NULL;
COMMIT;
