CREATE TABLE IF NOT EXISTS "RetailItemWork" (
  "onlineOrderItemId" INTEGER PRIMARY KEY REFERENCES "OnlineOrderItem"("id") ON DELETE RESTRICT,
  "preparedQty" INTEGER NOT NULL DEFAULT 0 CHECK ("preparedQty" >= 0),
  "qcQty" INTEGER NOT NULL DEFAULT 0 CHECK ("qcQty" >= 0 AND "qcQty" <= "preparedQty"),
  "version" INTEGER NOT NULL DEFAULT 0 CHECK ("version" >= 0),
  "note" TEXT NOT NULL DEFAULT '' CHECK (char_length("note") <= 500),
  "updatedById" INTEGER NOT NULL,
  "updatedByName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS "RetailItemWorkEvent" (
  "id" SERIAL PRIMARY KEY,
  "onlineOrderItemId" INTEGER NOT NULL REFERENCES "RetailItemWork"("onlineOrderItemId") ON DELETE RESTRICT,
  "preparedQty" INTEGER NOT NULL,
  "qcQty" INTEGER NOT NULL,
  "version" INTEGER NOT NULL,
  "note" TEXT NOT NULL,
  "actorId" INTEGER NOT NULL,
  "actorName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "RetailItemWorkEvent_onlineOrderItemId_createdAt_idx" ON "RetailItemWorkEvent"("onlineOrderItemId", "createdAt");

CREATE TABLE IF NOT EXISTS "RetailParcelWork" (
  "id" SERIAL PRIMARY KEY,
  "onlineOrderId" UUID NOT NULL REFERENCES "OnlineOrder"("id") ON DELETE RESTRICT,
  "parcelIndex" INTEGER NOT NULL CHECK ("parcelIndex" >= 0),
  "status" TEXT NOT NULL DEFAULT 'PACKED' CHECK ("status" IN ('UNPACKED','PACKED','PICKUP_BOOKED','PICKUP_FAILED','PICKED_UP','DELIVERED','RETURNED')),
  "actualWeightGrams" INTEGER NOT NULL CHECK ("actualWeightGrams" BETWEEN 1 AND 2147483647),
  "lengthMm" INTEGER NOT NULL CHECK ("lengthMm" BETWEEN 1 AND 1000000),
  "widthMm" INTEGER NOT NULL CHECK ("widthMm" BETWEEN 1 AND 1000000),
  "heightMm" INTEGER NOT NULL CHECK ("heightMm" BETWEEN 1 AND 1000000),
  "pickupPlannedAt" TIMESTAMP(3),
  "pickupReference" TEXT CHECK (char_length("pickupReference") <= 200),
  "version" INTEGER NOT NULL DEFAULT 0 CHECK ("version" >= 0),
  "note" TEXT NOT NULL DEFAULT '' CHECK (char_length("note") <= 500),
  "updatedById" INTEGER NOT NULL,
  "updatedByName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("onlineOrderId", "parcelIndex")
);
CREATE INDEX IF NOT EXISTS "RetailParcelWork_onlineOrderId_idx" ON "RetailParcelWork"("onlineOrderId");
CREATE TABLE IF NOT EXISTS "RetailParcelWorkEvent" (
  "id" SERIAL PRIMARY KEY,
  "parcelWorkId" INTEGER NOT NULL REFERENCES "RetailParcelWork"("id") ON DELETE RESTRICT,
  "status" TEXT NOT NULL,
  "actualWeightGrams" INTEGER NOT NULL,
  "lengthMm" INTEGER NOT NULL,
  "widthMm" INTEGER NOT NULL,
  "heightMm" INTEGER NOT NULL,
  "pickupPlannedAt" TIMESTAMP(3),
  "pickupReference" TEXT,
  "version" INTEGER NOT NULL,
  "note" TEXT NOT NULL,
  "actorId" INTEGER NOT NULL,
  "actorName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "RetailParcelWorkEvent_parcelWorkId_createdAt_idx" ON "RetailParcelWorkEvent"("parcelWorkId", "createdAt");

CREATE OR REPLACE FUNCTION retail_work_refund_blocked(order_id UUID) RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM "RetailRefundRequest" r JOIN "RetailPaymentAttempt" p ON p.id = r."paymentAttemptId"
    WHERE p."onlineOrderId" = order_id AND r.status <> 'REJECTED' AND r."fulfillmentReleasedAt" IS NULL)
$$;

CREATE OR REPLACE FUNCTION guard_retail_item_work() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE order_id UUID;
DECLARE order_status TEXT;
DECLARE order_hold BOOLEAN;
DECLARE ordered_qty INTEGER;
BEGIN
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Riwayat produksi tidak dapat dihapus.' USING ERRCODE = '23514'; END IF;
  SELECT "onlineOrderId", quantity INTO order_id, ordered_qty FROM "OnlineOrderItem" WHERE id = NEW."onlineOrderItemId";
  SELECT status, "paymentHold" INTO order_status, order_hold FROM "OnlineOrder" WHERE id = order_id FOR UPDATE;
  IF order_id IS NULL OR order_status <> 'PAID' OR order_hold OR retail_work_refund_blocked(order_id) OR
     EXISTS (SELECT 1 FROM "OnlineOrderShipment" WHERE "onlineOrderId"=order_id) OR
     EXISTS (SELECT 1 FROM "RetailParcelWork" WHERE "onlineOrderId"=order_id AND status <> 'UNPACKED') THEN
    RAISE EXCEPTION 'Produksi terkunci atau pembayaran/refund belum siap.' USING ERRCODE = '23514';
  END IF;
  IF NEW."preparedQty" > ordered_qty OR NEW."qcQty" > NEW."preparedQty" OR NEW."updatedById" <= 0 OR
     char_length(trim(NEW."updatedByName")) = 0 OR
     (TG_OP = 'INSERT' AND NEW.version <> 0) OR
     (TG_OP = 'UPDATE' AND (NEW."onlineOrderItemId" <> OLD."onlineOrderItemId" OR NEW.version <> OLD.version+1 OR NEW."createdAt" <> OLD."createdAt")) THEN
    RAISE EXCEPTION 'Jumlah atau versi produksi tidak sah.' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' AND (NEW."preparedQty" < OLD."preparedQty" OR NEW."qcQty" < OLD."qcQty") AND
     char_length(trim(NEW.note)) = 0 THEN
    RAISE EXCEPTION 'Koreksi mundur memerlukan alasan.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_retail_item_work ON "RetailItemWork";
CREATE TRIGGER guard_retail_item_work BEFORE INSERT OR UPDATE OR DELETE ON "RetailItemWork"
  FOR EACH ROW EXECUTE FUNCTION guard_retail_item_work();

CREATE OR REPLACE FUNCTION audit_retail_item_work() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "RetailItemWorkEvent"("onlineOrderItemId","preparedQty","qcQty",version,note,"actorId","actorName")
  VALUES (NEW."onlineOrderItemId",NEW."preparedQty",NEW."qcQty",NEW.version,NEW.note,NEW."updatedById",NEW."updatedByName");
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS audit_retail_item_work ON "RetailItemWork";
CREATE TRIGGER audit_retail_item_work AFTER INSERT OR UPDATE ON "RetailItemWork"
  FOR EACH ROW EXECUTE FUNCTION audit_retail_item_work();

CREATE OR REPLACE FUNCTION guard_retail_parcel_work() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE current_order "OnlineOrder"%ROWTYPE;
DECLARE incomplete BOOLEAN;
DECLARE has_shipment BOOLEAN;
DECLARE has_any_shipment BOOLEAN;
BEGIN
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Riwayat paket tidak dapat dihapus.' USING ERRCODE = '23514'; END IF;
  SELECT * INTO current_order FROM "OnlineOrder" WHERE id=NEW."onlineOrderId" FOR UPDATE;
  IF current_order.id IS NULL OR current_order.status <> 'PAID' OR current_order."paymentHold" OR
     retail_work_refund_blocked(current_order.id) OR
     NEW."parcelIndex" >= jsonb_array_length(current_order.parcels) OR
     NEW."updatedById" <= 0 OR char_length(trim(NEW."updatedByName")) = 0 THEN
    RAISE EXCEPTION 'Paket atau status pembayaran/refund tidak sah.' USING ERRCODE = '23514';
  END IF;
  SELECT EXISTS (SELECT 1 FROM "OnlineOrderShipment" WHERE "onlineOrderId"=current_order.id AND "parcelIndex"=NEW."parcelIndex") INTO has_shipment;
  SELECT EXISTS (SELECT 1 FROM "OnlineOrderShipment" WHERE "onlineOrderId"=current_order.id) INTO has_any_shipment;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'PACKED' OR NEW.version <> 0 OR has_any_shipment THEN
      RAISE EXCEPTION 'Paket pertama harus dikemas sebelum resi.' USING ERRCODE = '23514';
    END IF;
  ELSE
    IF NEW.id <> OLD.id OR NEW."onlineOrderId" <> OLD."onlineOrderId" OR NEW."parcelIndex" <> OLD."parcelIndex" OR
       NEW.version <> OLD.version+1 OR NEW."createdAt" <> OLD."createdAt" THEN
      RAISE EXCEPTION 'Versi paket tidak sah.' USING ERRCODE = '23514';
    END IF;
    IF NOT ((OLD.status IN ('UNPACKED','PACKED') AND NEW.status='PACKED' AND NOT has_any_shipment) OR
      (OLD.status='PACKED' AND NEW.status='UNPACKED' AND NOT has_any_shipment) OR
      (OLD.status IN ('PACKED','PICKUP_FAILED') AND NEW.status='PICKUP_BOOKED' AND has_shipment) OR
      (OLD.status='PICKUP_BOOKED' AND NEW.status IN ('PICKED_UP','PICKUP_FAILED') AND has_shipment) OR
      (OLD.status='PICKED_UP' AND NEW.status IN ('DELIVERED','RETURNED') AND has_shipment)) THEN
      RAISE EXCEPTION 'Urutan status paket tidak sah.' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NEW.status='PACKED' THEN
    SELECT EXISTS (SELECT 1 FROM "OnlineOrderItem" i LEFT JOIN "RetailItemWork" w ON w."onlineOrderItemId"=i.id
      WHERE i."onlineOrderId"=current_order.id AND (w."qcQty" IS NULL OR w."qcQty"<>i.quantity)) INTO incomplete;
    IF incomplete OR NOT EXISTS (SELECT 1 FROM "OnlineOrderItem" WHERE "onlineOrderId"=current_order.id) THEN
      RAISE EXCEPTION 'Semua baris harus lolos QC sebelum pengemasan.' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NEW.status='PICKUP_BOOKED' AND (NEW."pickupPlannedAt" IS NULL OR char_length(trim(coalesce(NEW."pickupReference",'')))=0) THEN
    RAISE EXCEPTION 'Jadwal dan rujukan pickup wajib.' USING ERRCODE = '23514';
  END IF;
  IF NEW.status IN ('PICKUP_BOOKED','PICKUP_FAILED','PICKED_UP','DELIVERED','RETURNED') AND
     (SELECT count(*) FROM "OnlineOrderShipment" WHERE "onlineOrderId"=current_order.id) <>
       jsonb_array_length(current_order.parcels) THEN
    RAISE EXCEPTION 'Semua resi diperlukan sebelum pickup.' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status='UNPACKED' AND char_length(trim(NEW.note))=0 THEN
    RAISE EXCEPTION 'Alasan membuka kemasan wajib.' USING ERRCODE = '23514';
  END IF;
  IF NEW.status IN ('PICKUP_FAILED','DELIVERED','RETURNED') AND char_length(trim(NEW.note))=0 THEN
    RAISE EXCEPTION 'Alasan atau bukti status wajib.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_retail_parcel_work ON "RetailParcelWork";
CREATE TRIGGER guard_retail_parcel_work BEFORE INSERT OR UPDATE OR DELETE ON "RetailParcelWork"
  FOR EACH ROW EXECUTE FUNCTION guard_retail_parcel_work();

CREATE OR REPLACE FUNCTION audit_retail_parcel_work() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "RetailParcelWorkEvent"("parcelWorkId",status,"actualWeightGrams","lengthMm","widthMm","heightMm",
    "pickupPlannedAt","pickupReference",version,note,"actorId","actorName")
  VALUES (NEW.id,NEW.status,NEW."actualWeightGrams",NEW."lengthMm",NEW."widthMm",NEW."heightMm",
    NEW."pickupPlannedAt",NEW."pickupReference",NEW.version,NEW.note,NEW."updatedById",NEW."updatedByName");
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS audit_retail_parcel_work ON "RetailParcelWork";
CREATE TRIGGER audit_retail_parcel_work AFTER INSERT OR UPDATE ON "RetailParcelWork"
  FOR EACH ROW EXECUTE FUNCTION audit_retail_parcel_work();

CREATE OR REPLACE FUNCTION guard_retail_shipment_cost() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE current_order "OnlineOrder"%ROWTYPE;
DECLARE item_count INTEGER;
DECLARE cost_total BIGINT;
BEGIN
  SELECT * INTO current_order FROM "OnlineOrder" WHERE id = NEW."onlineOrderId" FOR UPDATE;
  SELECT count(*), coalesce(sum("actualFee"), 0) INTO item_count, cost_total FROM "RetailShippingCost" WHERE "onlineOrderId" = NEW."onlineOrderId";
  IF current_order.id IS NULL OR current_order.status <> 'PAID' OR current_order."paymentHold" OR
     retail_work_refund_blocked(current_order.id) OR
     item_count <> jsonb_array_length(current_order.parcels) OR
     (cost_total > current_order."shippingFee" AND NOT EXISTS (
       SELECT 1 FROM "RetailShippingCostApproval" a WHERE a."onlineOrderId" = current_order.id
       AND a."orderRevision" = current_order."shippingCostRevision" AND a."actualTotal" = cost_total)) OR
     EXISTS (SELECT 1 FROM "OnlineOrderItem" i LEFT JOIN "RetailItemWork" w ON w."onlineOrderItemId"=i.id
       WHERE i."onlineOrderId"=current_order.id AND (w."qcQty" IS NULL OR w."qcQty"<>i.quantity)) OR
     NOT EXISTS (SELECT 1 FROM "OnlineOrderItem" WHERE "onlineOrderId"=current_order.id) OR
     (SELECT count(*) FROM "RetailParcelWork" WHERE "onlineOrderId"=current_order.id AND status <> 'UNPACKED')
       <> jsonb_array_length(current_order.parcels) THEN
    RAISE EXCEPTION 'Produksi, paket atau rekonsiliasi belum siap untuk resi.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
