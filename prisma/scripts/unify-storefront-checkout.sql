-- Aditif dan aman dijalankan ulang. Tidak mengisi ukuran/berat buatan.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS "RetailPackageProfile" (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('STANDARD', 'CATEGORY', 'PRODUCT', 'VARIANT')),
  "categoryId" INTEGER REFERENCES "CatalogCategory"(id) ON DELETE RESTRICT,
  "productId" INTEGER REFERENCES "Product"(id) ON DELETE RESTRICT,
  "variantId" INTEGER,
  "maxPieces" INTEGER NOT NULL CHECK ("maxPieces" BETWEEN 1 AND 100000),
  "weightGrams" INTEGER NOT NULL CHECK ("weightGrams" BETWEEN 1 AND 100000000),
  "lengthMm" INTEGER NOT NULL CHECK ("lengthMm" BETWEEN 1 AND 1000000),
  "widthMm" INTEGER NOT NULL CHECK ("widthMm" BETWEEN 1 AND 1000000),
  "heightMm" INTEGER NOT NULL CHECK ("heightMm" BETWEEN 1 AND 1000000),
  active BOOLEAN NOT NULL DEFAULT false,
  version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
  "approvedById" INTEGER,
  "approvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RetailPackageProfile_scope_fields_check" CHECK (
    (scope = 'STANDARD' AND "categoryId" IS NULL AND "productId" IS NULL AND "variantId" IS NULL)
    OR (scope = 'CATEGORY' AND "categoryId" IS NOT NULL AND "productId" IS NULL AND "variantId" IS NULL)
    OR (scope = 'PRODUCT' AND "categoryId" IS NULL AND "productId" IS NOT NULL AND "variantId" IS NULL)
    OR (scope = 'VARIANT' AND "categoryId" IS NULL AND "productId" IS NOT NULL AND "variantId" IS NOT NULL)
  ),
  CONSTRAINT "RetailPackageProfile_approval_check" CHECK (
    NOT active OR ("approvedById" IS NOT NULL AND "approvedAt" IS NOT NULL)
  ),
  CONSTRAINT "RetailPackageProfile_variant_fkey" FOREIGN KEY ("productId", "variantId")
    REFERENCES "ProductVariant"("productId", id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS "RetailPackageProfile_scope_active_idx" ON "RetailPackageProfile" (scope, active);
CREATE INDEX IF NOT EXISTS "RetailPackageProfile_productId_variantId_idx" ON "RetailPackageProfile" ("productId", "variantId");
CREATE UNIQUE INDEX IF NOT EXISTS "RetailPackageProfile_standard_active_key" ON "RetailPackageProfile" (scope) WHERE active AND scope = 'STANDARD';
CREATE UNIQUE INDEX IF NOT EXISTS "RetailPackageProfile_category_active_key" ON "RetailPackageProfile" ("categoryId") WHERE active AND scope = 'CATEGORY';
CREATE UNIQUE INDEX IF NOT EXISTS "RetailPackageProfile_product_active_key" ON "RetailPackageProfile" ("productId") WHERE active AND scope = 'PRODUCT';
CREATE UNIQUE INDEX IF NOT EXISTS "RetailPackageProfile_variant_active_key" ON "RetailPackageProfile" ("productId", "variantId") WHERE active AND scope = 'VARIANT';

CREATE TABLE IF NOT EXISTS "RetailPackageProfileEvent" (
  id SERIAL PRIMARY KEY,
  "profileId" INTEGER NOT NULL REFERENCES "RetailPackageProfile"(id) ON DELETE RESTRICT,
  version INTEGER NOT NULL CHECK (version >= 0),
  snapshot JSONB NOT NULL,
  "actorId" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "RetailPackageProfileEvent_profileId_createdAt_idx"
  ON "RetailPackageProfileEvent" ("profileId", "createdAt");

CREATE TABLE IF NOT EXISTS "RetailShippingSurchargePolicy" (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
  active BOOLEAN NOT NULL DEFAULT false,
  percentage INTEGER NOT NULL DEFAULT 100 CHECK (percentage BETWEEN 0 AND 1000),
  "approvedById" INTEGER,
  "approvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RetailShippingSurchargePolicy_approval_check" CHECK (
    NOT active OR ("approvedById" IS NOT NULL AND "approvedAt" IS NOT NULL)
  )
);
INSERT INTO "RetailShippingSurchargePolicy" (id, version, active, percentage)
  VALUES (1, 0, false, 100) ON CONFLICT (id) DO NOTHING;

ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "buyerFirstName" TEXT;
ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "buyerLastName" TEXT;
ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "billingAddress" JSONB;
ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "shippingBaseFee" INTEGER;
ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "shippingSurcharge" INTEGER;
ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "surchargePolicyVersion" INTEGER;

-- Kolom nullable menjaga histori order sebelum fase ini tetap terbaca.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OnlineOrder_shipping_components_check') THEN
    ALTER TABLE "OnlineOrder" ADD CONSTRAINT "OnlineOrder_shipping_components_check" CHECK (
      ("shippingBaseFee" IS NULL AND "shippingSurcharge" IS NULL AND "surchargePolicyVersion" IS NULL)
      OR ("shippingBaseFee" >= 0 AND "shippingSurcharge" >= 0
        AND "surchargePolicyVersion" >= 0
        AND "shippingFee"::BIGINT = "shippingBaseFee"::BIGINT + "shippingSurcharge"::BIGINT)
    );
  END IF;
END $$;

-- Biaya aktual dibandingkan dengan tarif dasar kurir. Order lama tetap
-- memakai shippingFee bila snapshot tarif dasar belum ada.
CREATE OR REPLACE FUNCTION guard_retail_shipping_approval() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE current_order "OnlineOrder"%ROWTYPE;
DECLARE item_count INTEGER;
DECLARE cost_total BIGINT;
DECLARE base_fee BIGINT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Persetujuan tidak dapat dihapus.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO current_order FROM "OnlineOrder" WHERE id = NEW."onlineOrderId" FOR UPDATE;
  SELECT count(*), coalesce(sum("actualFee"), 0) INTO item_count, cost_total FROM "RetailShippingCost" WHERE "onlineOrderId" = NEW."onlineOrderId";
  base_fee := coalesce(current_order."shippingBaseFee", current_order."shippingFee");
  IF current_order.id IS NULL OR current_order.status <> 'PAID' OR current_order."paymentHold" OR
     EXISTS (SELECT 1 FROM "OnlineOrderShipment" WHERE "onlineOrderId" = NEW."onlineOrderId") OR
     item_count <> jsonb_array_length(current_order.parcels) OR
     cost_total <= base_fee OR
     NEW."orderRevision" <> current_order."shippingCostRevision" OR
     NEW."actualTotal" <> cost_total OR NEW.excess <> cost_total - base_fee THEN
    RAISE EXCEPTION 'Persetujuan selisih tidak cocok dengan biaya paket terkini.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION guard_retail_shipment_cost() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE current_order "OnlineOrder"%ROWTYPE;
DECLARE item_count INTEGER;
DECLARE cost_total BIGINT;
DECLARE base_fee BIGINT;
BEGIN
  SELECT * INTO current_order FROM "OnlineOrder" WHERE id = NEW."onlineOrderId" FOR UPDATE;
  SELECT count(*), coalesce(sum("actualFee"), 0) INTO item_count, cost_total FROM "RetailShippingCost" WHERE "onlineOrderId" = NEW."onlineOrderId";
  base_fee := coalesce(current_order."shippingBaseFee", current_order."shippingFee");
  IF current_order.id IS NULL OR current_order.status <> 'PAID' OR current_order."paymentHold" OR
     item_count <> jsonb_array_length(current_order.parcels) OR
     (cost_total > base_fee AND NOT EXISTS (
       SELECT 1 FROM "RetailShippingCostApproval" a WHERE a."onlineOrderId" = current_order.id
       AND a."orderRevision" = current_order."shippingCostRevision" AND a."actualTotal" = cost_total)) THEN
    RAISE EXCEPTION 'Rekonsiliasi ongkir belum siap untuk resi.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

COMMIT;
