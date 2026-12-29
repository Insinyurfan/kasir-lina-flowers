ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "paymentHold" BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS "RetailPaymentAttempt" (
  "id" UUID PRIMARY KEY,
  "onlineOrderId" UUID NOT NULL UNIQUE REFERENCES "OnlineOrder"("id") ON DELETE RESTRICT,
  "providerOrderId" TEXT NOT NULL UNIQUE,
  "environment" TEXT NOT NULL CHECK ("environment" IN ('sandbox', 'production')),
  "amount" INTEGER NOT NULL CHECK ("amount" > 0),
  "currency" TEXT NOT NULL DEFAULT 'IDR' CHECK ("currency" = 'IDR'),
  "status" TEXT NOT NULL CHECK ("status" IN ('CREATING', 'READY', 'PENDING', 'PAID', 'FAILED', 'EXPIRED', 'UNKNOWN', 'REVIEW')),
  "snapUrl" TEXT,
  "snapExpiresAt" TIMESTAMPTZ,
  "providerTransactionId" TEXT,
  "paymentType" TEXT,
  "lastCheckedAt" TIMESTAMPTZ,
  "settledAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "RetailPaymentAttempt_status_updatedAt_idx" ON "RetailPaymentAttempt" ("status", "updatedAt");

CREATE TABLE IF NOT EXISTS "RetailPaymentEvent" (
  "id" SERIAL PRIMARY KEY,
  "attemptId" UUID NOT NULL REFERENCES "RetailPaymentAttempt"("id") ON DELETE RESTRICT,
  "eventHash" TEXT NOT NULL UNIQUE,
  "source" TEXT NOT NULL CHECK ("source" IN ('WEBHOOK', 'RECONCILE')),
  "providerStatus" TEXT NOT NULL,
  "outcome" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "RetailPaymentEvent_attemptId_createdAt_idx" ON "RetailPaymentEvent" ("attemptId", "createdAt");

CREATE TABLE IF NOT EXISTS "RetailPaymentAnomaly" (
  "id" SERIAL PRIMARY KEY,
  "attemptId" UUID NOT NULL REFERENCES "RetailPaymentAttempt"("id") ON DELETE RESTRICT,
  "reason" TEXT NOT NULL,
  "resolvedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "RetailPaymentAnomaly_attemptId_resolvedAt_idx" ON "RetailPaymentAnomaly" ("attemptId", "resolvedAt");
