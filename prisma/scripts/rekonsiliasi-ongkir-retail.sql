ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "shippingCostRevision" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS "RetailShippingCost" (
  "id" SERIAL PRIMARY KEY,
  "onlineOrderId" UUID NOT NULL REFERENCES "OnlineOrder"("id") ON DELETE RESTRICT,
  "parcelIndex" INTEGER NOT NULL CHECK ("parcelIndex" >= 0),
  "actualFee" INTEGER NOT NULL CHECK ("actualFee" BETWEEN 0 AND 100000000),
  "reference" TEXT NOT NULL CHECK (char_length("reference") BETWEEN 1 AND 200),
  "version" INTEGER NOT NULL DEFAULT 0 CHECK ("version" >= 0),
  "updatedById" INTEGER NOT NULL,
  "updatedByName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("onlineOrderId", "parcelIndex")
);
CREATE INDEX IF NOT EXISTS "RetailShippingCost_onlineOrderId_idx" ON "RetailShippingCost"("onlineOrderId");

CREATE TABLE IF NOT EXISTS "RetailShippingCostEvent" (
  "id" SERIAL PRIMARY KEY,
  "costId" INTEGER NOT NULL REFERENCES "RetailShippingCost"("id") ON DELETE RESTRICT,
  "actualFee" INTEGER NOT NULL,
  "reference" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "actorId" INTEGER NOT NULL,
  "actorName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "RetailShippingCostEvent_costId_createdAt_idx" ON "RetailShippingCostEvent"("costId", "createdAt");

CREATE TABLE IF NOT EXISTS "RetailShippingCostApproval" (
  "onlineOrderId" UUID PRIMARY KEY REFERENCES "OnlineOrder"("id") ON DELETE RESTRICT,
  "orderRevision" INTEGER NOT NULL,
  "actualTotal" INTEGER NOT NULL,
  "excess" INTEGER NOT NULL,
  "reason" TEXT NOT NULL CHECK (char_length("reason") BETWEEN 1 AND 500),
  "approvedById" INTEGER NOT NULL,
  "approvedByName" TEXT NOT NULL,
  "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE FUNCTION guard_retail_shipping_cost() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE current_order "OnlineOrder"%ROWTYPE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Biaya kurir tidak dapat dihapus; catat koreksi.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO current_order FROM "OnlineOrder" WHERE id = NEW."onlineOrderId" FOR UPDATE;
  IF current_order.id IS NULL OR current_order.status <> 'PAID' OR current_order."paymentHold" THEN
    RAISE EXCEPTION 'Biaya kurir hanya untuk pesanan lunas tanpa penahanan.' USING ERRCODE = '23514';
  END IF;
  IF NEW."parcelIndex" >= jsonb_array_length(current_order.parcels) OR
     (TG_OP = 'UPDATE' AND (NEW."onlineOrderId" <> OLD."onlineOrderId" OR NEW."parcelIndex" <> OLD."parcelIndex")) THEN
    RAISE EXCEPTION 'Nomor paket tidak sah.' USING ERRCODE = '23514';
  END IF;
  IF EXISTS (SELECT 1 FROM "OnlineOrderShipment" WHERE "onlineOrderId" = current_order.id) THEN
    RAISE EXCEPTION 'Biaya kurir terkunci setelah resi pertama.' USING ERRCODE = '23514';
  END IF;
  IF (TG_OP = 'INSERT' AND NEW.version <> 0) OR
     (TG_OP = 'UPDATE' AND (NEW.id <> OLD.id OR NEW.version <> OLD.version + 1 OR NEW."createdAt" <> OLD."createdAt")) OR
     NEW."updatedById" <= 0 OR char_length(trim(NEW."updatedByName")) = 0 THEN
    RAISE EXCEPTION 'Versi atau pelaku biaya tidak sah.' USING ERRCODE = '23514';
  END IF;
  UPDATE "OnlineOrder" SET "shippingCostRevision" = "shippingCostRevision" + 1 WHERE id = current_order.id;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_retail_shipping_cost ON "RetailShippingCost";
CREATE TRIGGER guard_retail_shipping_cost BEFORE INSERT OR UPDATE OR DELETE ON "RetailShippingCost"
  FOR EACH ROW EXECUTE FUNCTION guard_retail_shipping_cost();

CREATE OR REPLACE FUNCTION audit_retail_shipping_cost() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "RetailShippingCostEvent"("costId", "actualFee", "reference", "version", "actorId", "actorName")
  VALUES (NEW.id, NEW."actualFee", NEW.reference, NEW.version, NEW."updatedById", NEW."updatedByName");
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS audit_retail_shipping_cost ON "RetailShippingCost";
CREATE TRIGGER audit_retail_shipping_cost AFTER INSERT OR UPDATE ON "RetailShippingCost"
  FOR EACH ROW EXECUTE FUNCTION audit_retail_shipping_cost();

CREATE OR REPLACE FUNCTION guard_retail_shipping_approval() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE current_order "OnlineOrder"%ROWTYPE;
DECLARE item_count INTEGER;
DECLARE cost_total BIGINT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Persetujuan tidak dapat dihapus.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO current_order FROM "OnlineOrder" WHERE id = NEW."onlineOrderId" FOR UPDATE;
  SELECT count(*), coalesce(sum("actualFee"), 0) INTO item_count, cost_total FROM "RetailShippingCost" WHERE "onlineOrderId" = NEW."onlineOrderId";
  IF current_order.id IS NULL OR current_order.status <> 'PAID' OR current_order."paymentHold" OR
     EXISTS (SELECT 1 FROM "OnlineOrderShipment" WHERE "onlineOrderId" = NEW."onlineOrderId") OR
     item_count <> jsonb_array_length(current_order.parcels) OR
     cost_total <= current_order."shippingFee" OR
     NEW."orderRevision" <> current_order."shippingCostRevision" OR
     NEW."actualTotal" <> cost_total OR NEW.excess <> cost_total - current_order."shippingFee" THEN
    RAISE EXCEPTION 'Persetujuan selisih tidak cocok dengan biaya paket terkini.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_retail_shipping_approval ON "RetailShippingCostApproval";
CREATE TRIGGER guard_retail_shipping_approval BEFORE INSERT OR UPDATE OR DELETE ON "RetailShippingCostApproval"
  FOR EACH ROW EXECUTE FUNCTION guard_retail_shipping_approval();

CREATE OR REPLACE FUNCTION guard_retail_shipment_cost() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE current_order "OnlineOrder"%ROWTYPE;
DECLARE item_count INTEGER;
DECLARE cost_total BIGINT;
BEGIN
  SELECT * INTO current_order FROM "OnlineOrder" WHERE id = NEW."onlineOrderId" FOR UPDATE;
  SELECT count(*), coalesce(sum("actualFee"), 0) INTO item_count, cost_total FROM "RetailShippingCost" WHERE "onlineOrderId" = NEW."onlineOrderId";
  IF current_order.id IS NULL OR current_order.status <> 'PAID' OR current_order."paymentHold" OR
     item_count <> jsonb_array_length(current_order.parcels) OR
     (cost_total > current_order."shippingFee" AND NOT EXISTS (
       SELECT 1 FROM "RetailShippingCostApproval" a WHERE a."onlineOrderId" = current_order.id
       AND a."orderRevision" = current_order."shippingCostRevision" AND a."actualTotal" = cost_total)) THEN
    RAISE EXCEPTION 'Rekonsiliasi ongkir belum siap untuk resi.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_retail_shipment_cost ON "OnlineOrderShipment";
CREATE TRIGGER guard_retail_shipment_cost BEFORE INSERT OR UPDATE ON "OnlineOrderShipment"
  FOR EACH ROW EXECUTE FUNCTION guard_retail_shipment_cost();
