# Verifikasi etalase retail

- `npx tsc --noEmit`: lulus.
- ESLint terarah untuk halaman, header, hook dan skrip browser yang diubah: lulus.
- `npm run build`: lulus. Build masih mengeluarkan peringatan NFT tracing dari konfigurasi Prisma yang sudah ada.
- `openspec validate polish-retail-storefront-review --strict`: lulus.
- `node scripts/uji-integrasi-akses.cjs --browser` dengan Chrome: lulus. Meliputi PostgreSQL sementara, katalog manual, data retail terbit sintetis, keranjang, detail/varian, checkout, dan halaman retail pada 1440 serta 390 px. Tambahan pemeriksaan memastikan katalog kosong tidak menampilkan produk contoh dan status checkout mati, gagal dibaca serta aktif diberi pesan yang tepat.
- Tinjauan visual lokal pada 1440 dan 390 px: keadaan kosong tampil, tautan ke katalog manual dapat dilihat dan tidak ada overflow horizontal.

- Preview commit `020bee7` berstatus Ready di `linaflowers-chiwcf7jr-insinyurfan-s-projects.vercel.app`. Pemeriksaan terautentikasi: `/toko` dan `/` HTTP 200, `/api/katalog-retail` memberi daftar kosong, dan `/api/checkout-retail/status` memberi `enabled:false`.

Data produk, harga, ukuran, kredensial provider dan pembayaran nyata tidak dibuat sebagai bagian dari perubahan ini.
