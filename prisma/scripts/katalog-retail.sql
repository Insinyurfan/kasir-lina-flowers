-- Phase 1.3, setelah histori-penjualan.sql, mto.sql dan harga-retail.sql.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS "CatalogCategory" (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT true,
  version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS "CatalogCategory_name_ci_key" ON "CatalogCategory" (lower(name));

ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "categoryId" INTEGER;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "catalogSlug" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "catalogDescription" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "weightGrams" INTEGER;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "lengthMm" INTEGER;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "widthMm" INTEGER;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "heightMm" INTEGER;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "posEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "retailEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "catalogSlugLocked" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "catalogVersion" INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS "Product_catalogSlug_key" ON "Product" ("catalogSlug");

ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "retailPublished" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "weightGrams" INTEGER;
ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "lengthMm" INTEGER;
ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "widthMm" INTEGER;
ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "heightMm" INTEGER;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Product_categoryId_fkey') THEN
    ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey"
      FOREIGN KEY ("categoryId") REFERENCES "CatalogCategory"(id) ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Product_catalogVersion_check') THEN
    ALTER TABLE "Product" ADD CONSTRAINT "Product_catalogVersion_check" CHECK ("catalogVersion" >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Product_measurements_check') THEN
    ALTER TABLE "Product" ADD CONSTRAINT "Product_measurements_check" CHECK (
      ("weightGrams" IS NULL AND "lengthMm" IS NULL AND "widthMm" IS NULL AND "heightMm" IS NULL) OR
      (num_nonnulls("weightGrams","lengthMm","widthMm","heightMm") = 4
       AND "weightGrams" BETWEEN 1 AND 10000000 AND "lengthMm" BETWEEN 1 AND 1000000
       AND "widthMm" BETWEEN 1 AND 1000000 AND "heightMm" BETWEEN 1 AND 1000000)
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductVariant_measurements_check') THEN
    ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_measurements_check" CHECK (
      ("weightGrams" IS NULL AND "lengthMm" IS NULL AND "widthMm" IS NULL AND "heightMm" IS NULL) OR
      (num_nonnulls("weightGrams","lengthMm","widthMm","heightMm") = 4
       AND "weightGrams" BETWEEN 1 AND 10000000 AND "lengthMm" BETWEEN 1 AND 1000000
       AND "widthMm" BETWEEN 1 AND 1000000 AND "heightMm" BETWEEN 1 AND 1000000)
    );
  END IF;
END $$;
COMMIT;
