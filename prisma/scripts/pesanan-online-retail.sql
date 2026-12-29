-- Hanya tabel baru; pesanan menunggu bayar tidak masuk Transaction POS.
CREATE TABLE IF NOT EXISTS "OnlineOrder" (
  "id" UUID PRIMARY KEY,
  "code" TEXT NOT NULL UNIQUE,
  "idempotencyHash" TEXT NOT NULL UNIQUE,
  "requestHash" TEXT NOT NULL,
  "guestAccessHash" TEXT NOT NULL UNIQUE,
  "status" TEXT NOT NULL CHECK ("status" IN ('WAITING_PAYMENT', 'CANCELLED', 'EXPIRED', 'PAID')),
  "buyerEmail" TEXT NOT NULL,
  "destination" JSONB NOT NULL,
  "origin" JSONB NOT NULL,
  "service" JSONB NOT NULL,
  "parcels" JSONB NOT NULL,
  "packageVersion" TEXT NOT NULL,
  "packingFeePolicyVersion" INTEGER NOT NULL CHECK ("packingFeePolicyVersion" >= 0),
  "itemSubtotal" INTEGER NOT NULL CHECK ("itemSubtotal" > 0),
  "discountGoods" INTEGER NOT NULL DEFAULT 0 CHECK ("discountGoods" >= 0),
  "packingFee" INTEGER NOT NULL CHECK ("packingFee" BETWEEN 2000 AND 10000),
  "shippingFee" INTEGER NOT NULL CHECK ("shippingFee" > 0),
  "discountShipping" INTEGER NOT NULL DEFAULT 0 CHECK ("discountShipping" >= 0),
  "total" INTEGER NOT NULL CHECK ("total" > 0),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "OnlineOrder_total_consistency" CHECK
    ("total"::BIGINT = "itemSubtotal"::BIGINT - "discountGoods"::BIGINT +
      "packingFee"::BIGINT + "shippingFee"::BIGINT - "discountShipping"::BIGINT)
);
CREATE INDEX IF NOT EXISTS "OnlineOrder_createdAt_idx" ON "OnlineOrder" ("createdAt");
CREATE INDEX IF NOT EXISTS "OnlineOrder_status_createdAt_idx" ON "OnlineOrder" ("status", "createdAt");

CREATE TABLE IF NOT EXISTS "OnlineOrderItem" (
  "id" SERIAL PRIMARY KEY,
  "onlineOrderId" UUID NOT NULL REFERENCES "OnlineOrder"("id") ON DELETE RESTRICT,
  "productId" INTEGER NOT NULL,
  "variantId" INTEGER,
  "productName" TEXT NOT NULL,
  "variantName" TEXT,
  "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
  "unitPrice" INTEGER NOT NULL CHECK ("unitPrice" > 0),
  "subtotal" INTEGER NOT NULL CHECK ("subtotal" > 0),
  "fulfillment" TEXT NOT NULL,
  "mtoMin" INTEGER,
  "mtoMax" INTEGER,
  "measurements" JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS "OnlineOrderItem_onlineOrderId_idx" ON "OnlineOrderItem" ("onlineOrderId");

CREATE TABLE IF NOT EXISTS "OnlineOrderStatusHistory" (
  "id" SERIAL PRIMARY KEY,
  "onlineOrderId" UUID NOT NULL REFERENCES "OnlineOrder"("id") ON DELETE RESTRICT,
  "fromStatus" TEXT,
  "toStatus" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "OnlineOrderStatusHistory_onlineOrderId_createdAt_idx"
  ON "OnlineOrderStatusHistory" ("onlineOrderId", "createdAt");
