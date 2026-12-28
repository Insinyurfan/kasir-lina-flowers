-- Asal pengiriman retail; kosong hingga Owner mengisi lokasi nyata.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS "RetailShippingOrigin" (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  "contactName" TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  province TEXT NOT NULL,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  "postalCode" TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  "pickupNotes" TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  version INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RetailShippingOrigin_default_active_check" CHECK (NOT "isDefault" OR active),
  CONSTRAINT "RetailShippingOrigin_coordinates_check" CHECK (
    (latitude IS NULL AND longitude IS NULL) OR
    (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)
  ),
  CONSTRAINT "RetailShippingOrigin_version_check" CHECK (version >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS "RetailShippingOrigin_one_default_key"
  ON "RetailShippingOrigin" ("isDefault") WHERE "isDefault";

COMMIT;
