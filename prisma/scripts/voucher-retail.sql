CREATE TABLE IF NOT EXISTS "RetailVoucher" (
  "id" SERIAL PRIMARY KEY,
  "code" TEXT NOT NULL UNIQUE CHECK ("code" ~ '^[A-Z0-9_-]{4,24}$'),
  "name" TEXT NOT NULL,
  "kind" TEXT NOT NULL CHECK ("kind" IN ('GOODS', 'SHIPPING')),
  "amount" INTEGER NOT NULL CHECK ("amount" > 0),
  "quota" INTEGER CHECK ("quota" > 0),
  "active" BOOLEAN NOT NULL DEFAULT FALSE,
  "startsAt" TIMESTAMPTZ,
  "endsAt" TIMESTAMPTZ,
  "version" INTEGER NOT NULL DEFAULT 0 CHECK ("version" >= 0),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "RetailVoucher_period_check" CHECK ("startsAt" IS NULL OR "endsAt" IS NULL OR "startsAt" < "endsAt")
);
CREATE INDEX IF NOT EXISTS "RetailVoucher_active_code_idx" ON "RetailVoucher" ("active", "code");

ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "voucherCode" TEXT;
ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "voucherKind" TEXT;
ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "voucherAmount" INTEGER;
ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "voucherVersion" INTEGER;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OnlineOrder_voucher_consistency') THEN
    ALTER TABLE "OnlineOrder" ADD CONSTRAINT "OnlineOrder_voucher_consistency" CHECK ((
      ("voucherCode" IS NULL AND "voucherKind" IS NULL AND "voucherAmount" IS NULL AND "voucherVersion" IS NULL
        AND "discountGoods" = 0 AND "discountShipping" = 0)
      OR ("voucherCode" IS NOT NULL AND "voucherKind" = 'GOODS' AND "voucherAmount" > 0
        AND "voucherVersion" >= 0 AND "discountGoods" > 0 AND "discountShipping" = 0)
      OR ("voucherCode" IS NOT NULL AND "voucherKind" = 'SHIPPING' AND "voucherAmount" > 0
        AND "voucherVersion" >= 0 AND "discountShipping" > 0 AND "discountGoods" = 0)
    ) IS TRUE);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "RetailVoucherClaim" (
  "id" SERIAL PRIMARY KEY,
  "voucherId" INTEGER NOT NULL REFERENCES "RetailVoucher"("id") ON DELETE RESTRICT,
  "onlineOrderId" UUID NOT NULL UNIQUE REFERENCES "OnlineOrder"("id") ON DELETE RESTRICT,
  "status" TEXT NOT NULL CHECK ("status" IN ('RESERVED', 'REDEEMED', 'RELEASED')),
  "discount" INTEGER NOT NULL CHECK ("discount" > 0),
  "reservedUntil" TIMESTAMPTZ NOT NULL,
  "settledAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "RetailVoucherClaim_voucherId_status_idx" ON "RetailVoucherClaim" ("voucherId", "status");
