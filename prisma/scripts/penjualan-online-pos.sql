ALTER TABLE "Transaction" ADD COLUMN IF NOT EXISTS "channel" TEXT NOT NULL DEFAULT 'LEGACY';
ALTER TABLE "Transaction" ADD COLUMN IF NOT EXISTS "sourceOrderId" UUID;
ALTER TABLE "Transaction" ADD COLUMN IF NOT EXISTS "retailCode" TEXT;
ALTER TABLE "Transaction" ADD COLUMN IF NOT EXISTS "retailBreakdown" JSONB;
ALTER TABLE "OnlineOrderItem" ADD COLUMN IF NOT EXISTS "mtoStatus" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Transaction_sourceOrderId_key" ON "Transaction" ("sourceOrderId");
CREATE UNIQUE INDEX IF NOT EXISTS "Transaction_retailCode_key" ON "Transaction" ("retailCode");

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Transaction_sourceOrderId_fkey') THEN
    ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_sourceOrderId_fkey"
      FOREIGN KEY ("sourceOrderId") REFERENCES "OnlineOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Transaction_retail_channel_check') THEN
    ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_retail_channel_check"
      CHECK (("channel" = 'RETAIL' AND "sourceOrderId" IS NOT NULL AND "retailCode" IS NOT NULL AND "retailBreakdown" IS NOT NULL)
          OR ("channel" IN ('LEGACY','POS','MANUAL') AND "sourceOrderId" IS NULL AND "retailCode" IS NULL AND "retailBreakdown" IS NULL));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OnlineOrderItem_productId_fkey') THEN
    ALTER TABLE "OnlineOrderItem" ADD CONSTRAINT "OnlineOrderItem_productId_fkey"
      FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION protect_retail_sale_record() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."channel" = 'RETAIL' THEN
    RAISE EXCEPTION 'Penjualan retail bersifat tetap; gunakan refund dan anomali retail.' USING ERRCODE = '23514';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;
DROP TRIGGER IF EXISTS protect_retail_sale_record ON "Transaction";
CREATE TRIGGER protect_retail_sale_record BEFORE UPDATE OR DELETE ON "Transaction"
  FOR EACH ROW EXECUTE FUNCTION protect_retail_sale_record();

CREATE OR REPLACE FUNCTION protect_retail_sale_child() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE sale_channel TEXT;
DECLARE parent_id INTEGER;
BEGIN
  parent_id := CASE WHEN TG_OP = 'INSERT' THEN NEW."transactionId" ELSE OLD."transactionId" END;
  SELECT "channel" INTO sale_channel FROM "Transaction" WHERE "id" = parent_id FOR UPDATE;
  IF sale_channel = 'RETAIL' THEN
    IF TG_OP <> 'INSERT' THEN
      RAISE EXCEPTION 'Detail penjualan retail bersifat tetap.' USING ERRCODE = '23514';
    END IF;
    IF TG_TABLE_NAME = 'Payment' AND EXISTS (SELECT 1 FROM "Payment" WHERE "transactionId" = parent_id) THEN
      RAISE EXCEPTION 'Bukti pembayaran retail sudah ada.' USING ERRCODE = '23505';
    END IF;
    IF TG_TABLE_NAME = 'TransactionItem' AND EXISTS (SELECT 1 FROM "Payment" WHERE "transactionId" = parent_id) THEN
      RAISE EXCEPTION 'Detail penjualan retail sudah ditutup.' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;
DROP TRIGGER IF EXISTS protect_retail_sale_payment ON "Payment";
CREATE TRIGGER protect_retail_sale_payment BEFORE INSERT OR UPDATE OR DELETE ON "Payment"
  FOR EACH ROW EXECUTE FUNCTION protect_retail_sale_child();
DROP TRIGGER IF EXISTS protect_retail_sale_item ON "TransactionItem";
CREATE TRIGGER protect_retail_sale_item BEFORE INSERT OR UPDATE OR DELETE ON "TransactionItem"
  FOR EACH ROW EXECUTE FUNCTION protect_retail_sale_child();
