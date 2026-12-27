-- Phase 0.3. Penambahan kompatibel, tanpa mengubah nilai baris lama.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE "TransactionItem"
  ADD COLUMN IF NOT EXISTS "productName" TEXT,
  ADD COLUMN IF NOT EXISTS "nameSource" TEXT,
  ADD COLUMN IF NOT EXISTS "unitSource" TEXT;
ALTER TABLE "OrderRequestItem" ADD COLUMN IF NOT EXISTS "unitSnapshot" TEXT;
COMMIT;
