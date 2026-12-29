# Verifikasi voucher retail

Tanggal: 2026-12-29. Cabang: `codex/phase-0-3-histori`.

- `npx prisma validate`, `npx tsc --noEmit`, `npm run build`, ESLint terarah, `npx openspec validate add-retail-voucher-management --strict`, dan `npx openspec validate --specs`: lulus. Peringatan NFT Next.js pada `next.config.ts` sudah ada pada build sebelumnya.
- `node scripts/uji-voucher-retail.mjs`, `node scripts/uji-integrasi-akses.cjs --browser`, dan uji integrasi ulang setelah perbaikan retry: lulus. Integrasi terakhir mencatat 761 pemeriksaan status dan 111 operasi berhasil. Harga barang dan ongkir tetap berasal dari server; diskon dibatasi komponen terkait. Dua checkout bersamaan untuk satu kuota menghasilkan tepat satu order dan satu penolakan. Dua permintaan serentak dengan kunci idempoten sama mengembalikan satu order; retry tidak menambah klaim. Voucher nonaktif, belum mulai, kode lama, kode salah, versi konflik, dan hak Owner/Admin diuji. Transaction POS tetap tidak bertambah.
- Browser Chrome 1440 dan 390 piksel memeriksa formulir Owner, pembaruan voucher, rincian diskon checkout, katalog manual, retail, POS, histori, MTO, resi, dan pelacakan. Produk dan pembayaran pada tes adalah fixture sintetis; tidak ada transaksi pembayaran nyata.
- Migrasi `prisma/scripts/voucher-retail.sql` dijalankan dua kali pada salinan `public` hasil pemulihan cadangan baru. Setelah rehearsal lulus, migrasi aditif diterapkan pada Supabase aktif. `RetailVoucher`, `RetailVoucherClaim`, dan `OnlineOrder` tetap kosong. Jumlah Product/Transaction/TransactionItem/User tetap `78|269|1125|4`.
- Cadangan sebelum migrasi: `C:\Users\USER\AppData\Local\Temp\lina-voucher-before-live-Nze7Mz\before-f88986f4-d3ac-440e-8281-5895c9baad34.dump`; SHA-256 `aa66acf4462c3558b1db7cd6bf7f72ed35fefb8f816f1e8467904d24ce69d184`.

Checkout publik tetap mati. Klaim voucher baru berstatus `RESERVED`; Phase pembayaran harus memverifikasi pelunasan atau kegagalan definitif sebelum mengubah klaim menjadi `REDEEMED` atau `RELEASED`. Kode, nominal, produk terbit, ukuran, asal, biaya packing, dan kredensial provider yang nyata belum diisi. Domain produksi belum dirilis dalam change ini.
