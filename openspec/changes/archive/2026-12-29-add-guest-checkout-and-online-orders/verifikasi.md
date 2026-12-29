# Verifikasi checkout tamu dan pesanan online retail

Tanggal: 2026-12-29. Cabang: `codex/phase-0-3-histori`.

- `npx prisma validate`, `npx prisma generate`, `npx tsc --noEmit --incremental false`, `npm run build`, ESLint terarah, `node scripts/uji-checkout-retail.mjs`, dan `npx openspec validate add-guest-checkout-and-online-orders --strict`: lulus.
- `node scripts/uji-integrasi-akses.cjs --browser`: lulus dengan PostgreSQL sementara dan Chrome lokal. Tercatat 712 pemeriksaan status dan 104 operasi berhasil. Uji API meliputi sakelar rilis, validasi tujuan, tarif dan biaya packing yang dimuat ulang server, idempotensi paralel, konflik payload, perubahan harga, snapshot produk, privasi, kuota, dan tidak bertambahnya Transaction POS.
- Browser memeriksa katalog retail, keranjang, peninjauan checkout, keadaan tarif gagal, perubahan alamat yang membatalkan penawaran lama, rincian total dan pembuatan pesanan pada lebar 1440 dan 390 piksel. Regresi katalog permintaan manual, POS, histori, dan halaman Owner juga lulus. Browser menggunakan fixture sintetis serta provider tiruan, bukan tarif atau produk nyata.
- SQL migrasi dicoba dua kali pada pemulihan cadangan baru ke PostgreSQL sementara. Migrasi aditif diterapkan pada Supabase aktif setelah rehearsal. Tabel `OnlineOrder`, `OnlineOrderItem`, dan `OnlineOrderStatusHistory` kosong. Jumlah Product/Transaction/TransactionItem/User tetap `78|269|1125|4`.
- Cadangan sebelum migrasi: `C:\Users\USER\AppData\Local\Temp\lina-order-before-live-hBqQjY\before-e86042c9-c570-4554-a348-2d964d2d12b1.dump`; SHA-256 `7d5cd11d28c79d5441c186b47e720b57f9d1325e3ca86e2a05970cc0f2f5b353`.
- `npx openspec validate --specs`: 17 spesifikasi lulus. `git diff --check` untuk sumber selain berkas generator Prisma bersih; generator sendiri menghasilkan spasi akhir.

Checkout publik tetap mati secara bawaan melalui `RETAIL_CHECKOUT_ENABLED`. Belum ada produk retail terbit, asal dan aturan kemasan nyata, kebijakan biaya packing aktif, kunci tarif provider, voucher, pembayaran, atau pelacakan order online. Jangan menyalakan sakelar sampai alur pembayaran, voucher, akses order, konfigurasi resmi dan pengujian sandbox selesai. Domain produksi belum dirilis dalam change ini.
