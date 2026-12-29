CREATE TABLE IF NOT EXISTS "RetailEmailOutbox" (
  "id" UUID PRIMARY KEY,
  "onlineOrderId" UUID NOT NULL REFERENCES "OnlineOrder"("id") ON DELETE RESTRICT,
  "eventKey" TEXT NOT NULL UNIQUE,
  "kind" TEXT NOT NULL CHECK ("kind" IN ('ORDER_CREATED', 'ACCESS_ROTATED', 'PAYMENT_READY', 'PAYMENT_PAID', 'PAYMENT_EXPIRED', 'REFUND_CONFIRMED', 'SHIPMENT_RECORDED')),
  "toEmail" TEXT NOT NULL,
  "fromEmail" TEXT,
  "ciphertext" TEXT,
  "proofHash" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING', 'SENDING', 'RETRY', 'UNKNOWN', 'REVIEW', 'SENT', 'STALE', 'CANCELLED')),
  "version" INTEGER NOT NULL DEFAULT 0,
  "attemptCount" INTEGER NOT NULL DEFAULT 0 CHECK ("attemptCount" >= 0),
  "firstAttemptAt" TIMESTAMPTZ,
  "nextAttemptAt" TIMESTAMPTZ,
  "leaseUntil" TIMESTAMPTZ,
  "providerMessageId" TEXT,
  "errorCode" TEXT,
  "sentAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE "RetailEmailOutbox" ADD COLUMN IF NOT EXISTS "fromEmail" TEXT;
CREATE INDEX IF NOT EXISTS "RetailEmailOutbox_status_nextAttemptAt_createdAt_idx" ON "RetailEmailOutbox" ("status", "nextAttemptAt", "createdAt");
CREATE INDEX IF NOT EXISTS "RetailEmailOutbox_onlineOrderId_createdAt_idx" ON "RetailEmailOutbox" ("onlineOrderId", "createdAt");
