CREATE TABLE IF NOT EXISTS "RetailRefundRequest" (
  "id" UUID PRIMARY KEY,
  "paymentAttemptId" UUID NOT NULL REFERENCES "RetailPaymentAttempt"("id") ON DELETE RESTRICT,
  "status" TEXT NOT NULL CHECK ("status" IN ('REQUESTED', 'APPROVED', 'REJECTED', 'SUBMITTING', 'UNKNOWN', 'ACCEPTED', 'CONFIRMED', 'MANUAL_REVIEW', 'REVIEW')),
  "reason" TEXT NOT NULL,
  "decisionReason" TEXT,
  "amountGoods" INTEGER NOT NULL DEFAULT 0 CHECK ("amountGoods" >= 0),
  "amountPacking" INTEGER NOT NULL DEFAULT 0 CHECK ("amountPacking" >= 0),
  "amountShipping" INTEGER NOT NULL DEFAULT 0 CHECK ("amountShipping" >= 0),
  "amount" INTEGER NOT NULL DEFAULT 0 CHECK ("amount" >= 0 AND "amount" = "amountGoods" + "amountPacking" + "amountShipping"),
  "refundKey" TEXT UNIQUE,
  "shipmentReviewed" BOOLEAN NOT NULL DEFAULT FALSE,
  "fulfillmentReleasedAt" TIMESTAMPTZ,
  "version" INTEGER NOT NULL DEFAULT 0,
  "requestedById" INTEGER NOT NULL,
  "requestedByName" TEXT NOT NULL,
  "decidedById" INTEGER,
  "decidedByName" TEXT,
  "providerAcceptedAt" TIMESTAMPTZ,
  "bankConfirmedAt" TIMESTAMPTZ,
  "lastCheckedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE "RetailRefundRequest" ADD COLUMN IF NOT EXISTS "fulfillmentReleasedAt" TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS "RetailRefundRequest_paymentAttemptId_status_idx" ON "RetailRefundRequest" ("paymentAttemptId", "status");
CREATE INDEX IF NOT EXISTS "RetailRefundRequest_createdAt_idx" ON "RetailRefundRequest" ("createdAt");

CREATE TABLE IF NOT EXISTS "RetailRefundEvent" (
  "id" SERIAL PRIMARY KEY,
  "refundId" UUID NOT NULL REFERENCES "RetailRefundRequest"("id") ON DELETE RESTRICT,
  "action" TEXT NOT NULL,
  "actorId" INTEGER,
  "actorName" TEXT,
  "note" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "RetailRefundEvent_refundId_createdAt_idx" ON "RetailRefundEvent" ("refundId", "createdAt");
