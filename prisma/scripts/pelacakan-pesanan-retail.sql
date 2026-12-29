ALTER TABLE "OnlineOrder" ADD COLUMN IF NOT EXISTS "guestAccessExpiresAt" TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '180 days');

CREATE TABLE IF NOT EXISTS "OnlineOrderShipment" (
  "id" SERIAL PRIMARY KEY,
  "onlineOrderId" UUID NOT NULL REFERENCES "OnlineOrder"("id") ON DELETE RESTRICT,
  "parcelIndex" INTEGER NOT NULL CHECK ("parcelIndex" >= 0),
  "courierName" TEXT NOT NULL,
  "trackingNumber" TEXT NOT NULL,
  "trackingUrl" TEXT NOT NULL CHECK ("trackingUrl" LIKE 'https://%'),
  "version" INTEGER NOT NULL DEFAULT 0 CHECK ("version" >= 0),
  "updatedById" INTEGER,
  "updatedByName" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "OnlineOrderShipment_order_parcel_unique" UNIQUE ("onlineOrderId", "parcelIndex")
);
CREATE INDEX IF NOT EXISTS "OnlineOrderShipment_onlineOrderId_idx" ON "OnlineOrderShipment" ("onlineOrderId");
