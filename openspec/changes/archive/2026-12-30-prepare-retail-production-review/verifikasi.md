# Verifikasi rilis review retail

## Sebelum deployment

- Baseline database target: 78 Product, 0 produk retail terbit, 0 OnlineOrder, 0 kategori katalog. Semua Product lama masih posEnabled=true. Katalog manual produksi mengembalikan 61 produk yang memenuhi aturan lama.
- Tabel retail penting tersedia (ProductPrice, OnlineOrder, RetailEmailOutbox, RetailItemWork).
- Variabel Vercel hanya memuat database dan layanan lama; RETAIL_CHECKOUT_ENABLED, RETAIL_PAYMENTS_ENABLED, RETAIL_REFUNDS_ENABLED, RETAIL_EMAIL_ENABLED serta kredensial retail provider belum diisi. Status checkout Preview: enabled=false.
- Cadangan format custom PostgreSQL di D:\kasir-lina-flowers-backups\retail-review-before-release-2026-12-30T05-37-29-270Z.dump, ukuran 2.343.167 byte, SHA-256 9008dc06d33c6defb3531823969bd0e2b3a7a46a4b9b19e07b43dd65578c2a9b. pg_restore --list menemukan 50 entri TABLE DATA.
- Build Next.js, TypeScript, ESLint terarah, dan validasi OpenSpec lulus. Build masih memberi peringatan NFT tracing Prisma yang sudah ada.
- Uji browser Chrome desktop/ponsel untuk katalog retail, manual, varian, keranjang, checkout dan alur internal lulus pada database sementara. Pengujian tambahan menjalankan seed dua kali, memastikan keluaran manual/Tamu/POS identik, menolak permintaan manual dan kutipan checkout pada produk uji, lalu membersihkan seed dua kali tanpa duplikasi atau kerusakan.

## Setelah deployment

- Commit kode `867e819` dirilis melalui `main` ke Vercel Production, deployment `dpl_5J1rutimD9UUtVc6fk2bsGnHSuCy` berstatus Ready dan domain `https://linaflowers.my.id` mengarah ke rilis tersebut. Rute `/` dan `/toko` mengembalikan HTTP 200 sebelum seed.
- Seed idempoten menerbitkan hanya ID 105 `[UJI] Buket Mini Simulasi` (`/toko/p/uji-retail-buket-mini`) dan ID 106 `[UJI] Bando Bunga Simulasi` (`/toko/p/uji-retail-bando-bunga`, pilihan Pink/Marun). Keduanya memiliki harga, ukuran dan foto simulasi yang diberi label jelas. Tidak ada produk lama yang diubah atau diterbitkan ke retail.
- API retail produksi mengembalikan tepat dua slug uji. API manual tetap mengembalikan 61 ID yang identik dengan baseline sebelum deployment dan tidak memuat ID 105/106. Produk uji juga ditolak oleh jalur penjualan POS, permintaan manual serta kutipan checkout menurut uji integrasi database terisolasi.
- Browser Chrome anonim pada domain produksi lulus di desktop 1440 px dan ponsel 390 px: dua kartu dan label simulasi terlihat, detail buket terbuka, buket masuk keranjang, varian Marun mengubah harga yang tampil menjadi Rp32.000, serta tidak ada overflow horizontal. Tangkapan layar verifikasi tersimpan sementara di luar repo. Tidak ada page error.
- `https://linaflowers.my.id/api/checkout-retail/status` mengembalikan `enabled=false`; tidak ada checkout atau pembayaran nyata yang dibuka. Saat verifikasi sebelum seed, tabel OnlineOrder masih kosong.
- Tautan tinjau: `https://linaflowers.my.id/toko`; katalog permintaan manual: `https://linaflowers.my.id/`.
- Setelah review dan selama belum ada rujukan transaksi, jalankan `RETAIL_REVIEW_ALLOW_WRITE=1 node scripts/retail-review-products.cjs --remove` pada lingkungan PowerShell dengan variabel diatur melalui `$env:RETAIL_REVIEW_ALLOW_WRITE='1'`. Skrip menolak pembersihan bila data uji memiliki rujukan. Periksa hasilnya dengan `node scripts/retail-review-products.cjs --check`. Jika perlu rollback ke kode lama, tarik produk uji lebih dahulu agar versi lama katalog manual tidak menampilkannya.
