# Verifikasi pembayaran Snap retail

Tanggal: 2026-12-29. Cabang: `codex/phase-0-3-histori`.

- `npx prisma validate`, `npx tsc --noEmit`, `npm run build`, ESLint terarah, unit adapter Snap, dan `npx openspec validate integrate-midtrans-snap-payments --strict`: lulus. Peringatan NFT Next.js pada `next.config.ts` berasal dari jejak Prisma yang juga muncul pada build sebelumnya.
- `node scripts/uji-integrasi-akses.cjs --browser`: lulus dengan 788 pemeriksaan status dan 115 operasi pada PostgreSQL sementara. Pengujian mencakup akses tamu, gate mati, satu tagihan pada permintaan serentak, respons jaringan tidak pasti, verifikasi tanda tangan, GET Status 404, dua webhook serentak, event ganda/terlambat, nominal salah, voucher terpakai/dilepas, reversal, penahanan pengiriman, serta izin Owner/Admin. Jumlah `Transaction` POS tidak bertambah.
- Chrome desktop 1440 piksel dan ponsel 390 piksel menguji tampilan status/tautan pembayaran tamu dan rekonsiliasi Owner, beserta regresi retail, POS, katalog manual, MTO, voucher, dan pelacakan.
- Cadangan Supabase baru dibuat sebelum penerapan. Migrasi `prisma/scripts/pembayaran-snap-retail.sql` lulus dua kali pada salinan `public` hasil pemulihan cadangan. Setelah pemeriksaan skema dan hitungan, migrasi aditif diterapkan pada target. Tabel `RetailPaymentAttempt`, `RetailPaymentEvent`, dan `RetailPaymentAnomaly` kosong; `OnlineOrder` tetap 0. Jumlah Product/Transaction/TransactionItem/User tetap `78|269|1125|4`.
- Cadangan lokal: `C:\Users\USER\AppData\Local\Temp\lina-payment-before-live-Gv2dYl\before-210f3e18-17d1-4e6f-95cb-8f488e0092a0.dump`; SHA-256 `e696ae3f6b488a89edcb6d2f910b3fa3f1b9722bda00bb9bbdfb497840c29c50`.
- Commit `f369abe` mencapai cabang pengembangan. Vercel Preview `https://linaflowers-9nx4eo0zl-insinyurfan-s-projects.vercel.app` berstatus Ready; `/toko` dan `/pembayaran-retail` merespons 200, API rekonsiliasi anonim 401, permintaan mulai bayar dengan gate mati 503, dan `/api/checkout-retail/status` mengembalikan `enabled:false`.

Sandbox Midtrans belum diuji dengan akun/kunci provider nyata. Semua respons provider pada tes berasal dari fixture; tidak ada dana, tagihan, refund atau notifikasi nyata. `RETAIL_PAYMENTS_ENABLED` dan `RETAIL_CHECKOUT_ENABLED` tidak diaktifkan. Integrasi ini belum dirilis ke domain produksi.
