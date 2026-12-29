# Verifikasi kebijakan biaya packing retail

Tanggal: 2026-12-29. Cabang: `codex/phase-0-3-histori`.

- `npx prisma validate`, `npx prisma generate`, `npx tsc --noEmit --incremental false`, `npm run build`, ESLint terarah, `node scripts/uji-biaya-kemasan-retail.mjs`, dan `npx openspec validate configure-retail-packing-fees --strict`: lulus.
- `node scripts/uji-integrasi-akses.cjs`: lulus, 692 pemeriksaan status dan 101 operasi berhasil pada PostgreSQL sementara. API Owner diuji untuk hak akses, validasi, konflik versi, audit, dan status nonaktif. POS, katalog manual dan histori tetap lulus.
- `node scripts/uji-integrasi-akses.cjs --browser`: lulus dengan Chrome lokal. Owner dapat mengubah kebijakan, melihat pratinjau biaya yang dibatasi, memuat ulang, serta melihat keadaan kosong/gagal. Lebar 1440 dan 390 piksel diperiksa bersama regresi toko dan POS.
- Migrasi diuji dua kali pada salinan backup, lalu target Supabase aktif dicadangkan ulang dan dipulihkan pada cluster sementara sebelum SQL diterapkan. Tabel `RetailPackingFeePolicy` kosong. Jumlah Product/Transaction/TransactionItem/User tetap `78|269|1125|4`.
- Cadangan sebelum migrasi: `C:\Users\USER\AppData\Local\Temp\lina-fee-before-live-ki5TdS\before-9e466790-b698-4f32-bd0b-7c653b1e6e3c.dump`; SHA-256 `b75d2cb858466812b0eff2e25dbb8f740c942be3e81eea54f34f456c6e94ab1a`.

Belum ada kebijakan biaya resmi, produk retail terbit, ataupun tarif provider yang aktif. Perhitungan diuji dengan angka sintetis, bukan harga toko. Tidak ada order, checkout atau pembayaran yang diaktifkan. Domain produksi belum dirilis. Berkas `lib/generated/prisma/index.d.ts` memuat spasi akhir dari generator Prisma; `git diff --check` pada sumber lain bersih.
