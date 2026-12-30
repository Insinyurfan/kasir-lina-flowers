# Verifikasi Phase 6 laporan kanal

Tanggal: 2026-12-30. Cabang: `codex/phase-0-3-histori`.

- `node scripts/uji-laporan-kanal.cjs` lulus: batas hari WIB, transaksi retail sekali, komponen order, dua cicilan bernilai sama, refund lintas bulan, produksi parsial, biaya aktual, anomali, kanal tak dikenal dan sumber tak cocok.
- `node scripts/uji-akses.cjs` lulus: 132 operasi, 391 penolakan tanpa akses bisnis. API baru Owner only.
- `node scripts/uji-integrasi-akses.cjs` lulus: PostgreSQL sementara, 889 pemeriksaan status dan 130 operasi. Filter transaksi pukul 00.30 WIB masuk tanggal 30, bukan 29; tanggal tidak sah ditolak oleh tiga API lama.
- Browser Chrome lokal lulus pada 1440 dan 390 px: laporan Owner, filter hari/kanal, sumber retail, komponen, unduhan CSV dan tanpa luapan horizontal; regresi POS, retail, refund, pengiriman, katalog dan autentikasi lulus.
- TypeScript, lint terarah, Next build dan OpenSpec strict lulus. Build masih mengeluarkan peringatan NFT trace pada Prisma/next.config.ts yang sudah ada.
- Tidak ada migrasi. Report baru baca saja. Nilai transaksi/biaya/penerimaan operasional belum menjadi kebijakan omzet atau laba resmi. Data retail nyata belum tersedia; Preview tetap membatasi checkout.
- Commit implementasi `88a0b4b` telah didorong. Preview `https://linaflowers-nydjmzxby-insinyurfan-s-projects.vercel.app` Ready: `/toko`, `/dashboard` dan `/laporan-kanal` 200, GET anonim `/api/laporan-kanal` 401, `/api/checkout-retail/status` `{"enabled":false}`. Domain produksi tidak berubah.
