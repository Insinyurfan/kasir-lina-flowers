-- Pertahankan Product.gambar sebagai sampul agar foto lama tetap tampil.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "gambarTambahan" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "gambar" TEXT;
COMMIT;
