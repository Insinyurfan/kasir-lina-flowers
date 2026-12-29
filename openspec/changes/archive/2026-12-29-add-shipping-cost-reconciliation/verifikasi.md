# Verifikasi rekonsiliasi ongkir retail

Tanggal: 2026-12-29. Cabang: `codex/phase-0-3-histori`.

- OpenSpec strict, Prisma validate, TypeScript, lint terarah dan Next build lulus. Build mencatat peringatan NFT trace lama dari Prisma/next.config.ts, tetapi selesai.
- PostgreSQL sementara: 859 pemeriksaan status dan 126 operasi lulus. Ongkir per paket, koreksi versi, persetujuan Owner, resi, refund, pembayaran dan POS lama teruji. Uji domain memisahkan kutipan bruto, promo, beban pembeli, aktual dan selisih.
- Migrasi SQL pada pemulihan cadangan diuji dua kali, dengan trigger penolak resi sebelum biaya lengkap dan persetujuan kelebihan, penolak versi usang, serta pengunci biaya setelah resi. Jalur pelacakan tamu tidak memuat biaya atau rujukan internal.
- Browser Chrome lokal desktop 1440 px dan ponsel 390 px lulus. Owner memasukkan biaya sebelum tombol resi aktif; regresi katalog, POS, checkout, pembayaran, refund dan email lulus.
- Cadangan target baru: `C:\Users\USER\AppData\Local\Temp\lina-shipping-before-live-dkmHbo\before-29a9876e-0c59-4b76-83d5-c31e5689ea1a.dump`, SHA-256 `0b2a239a25a89fdbf6c4c429c81f0ab3db59a92d3af9ee5e1b970fc33b008952`. Cadangan dipulihkan pada PostgreSQL sementara, migrasi diulang dua kali, lalu target diterapkan. OnlineOrder dan OnlineOrderShipment tetap 0; Product/Transaction/TransactionItem/User `78|269|1125|4`.
- Toleransi kelebihan awal Rp0. Keputusan tarif lebih besar, tagihan tambahan dan pickup otomatis belum diaktifkan. Tidak ada produk, order, ongkir kurir atau pembayaran nyata untuk pembuktian end-to-end. Gate checkout/pembayaran/refund/email tetap mati dan domain produksi tidak dirilis.
- Preview commit `4b22b33` siap di `https://linaflowers-6vsxdp8df-insinyurfan-s-projects.vercel.app`: `/toko` dan `/pengiriman-retail` HTTP 200, API rekonsiliasi PUT anonim HTTP 401, serta status checkout `enabled:false`.
