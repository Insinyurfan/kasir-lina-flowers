-- Kebijakan awal sengaja kosong; Owner harus menetapkan tingkat biaya nyata.
CREATE TABLE IF NOT EXISTS "RetailPackingFeePolicy" (
  "id" INTEGER PRIMARY KEY CHECK ("id" = 1),
  "version" INTEGER NOT NULL DEFAULT 0 CHECK ("version" >= 0),
  "active" BOOLEAN NOT NULL,
  "basis" TEXT NOT NULL CHECK ("basis" IN ('ORDER', 'PARCEL')),
  "maxOrderFee" INTEGER NOT NULL CHECK ("maxOrderFee" BETWEEN 2000 AND 10000),
  "tiers" JSONB NOT NULL CHECK (jsonb_typeof("tiers") = 'array'),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
