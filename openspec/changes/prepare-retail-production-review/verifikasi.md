# Verifikasi rilis review retail

## Sebelum deployment

- Baseline database target: 78 Product, 0 produk retail terbit, 0 OnlineOrder, 0 kategori katalog. Semua Product lama masih posEnabled=true. Katalog manual produksi mengembalikan 61 produk yang memenuhi aturan lama.
- Tabel retail penting tersedia (ProductPrice, OnlineOrder, RetailEmailOutbox, RetailItemWork).
- Variabel Vercel hanya memuat database dan layanan lama; RETAIL_CHECKOUT_ENABLED, RETAIL_PAYMENTS_ENABLED, RETAIL_REFUNDS_ENABLED, RETAIL_EMAIL_ENABLED serta kredensial retail provider belum diisi. Status checkout Preview: enabled=false.
- Cadangan format custom PostgreSQL di D:\kasir-lina-flowers-backups\retail-review-before-release-2026-12-30T05-37-29-270Z.dump, ukuran 2.343.167 byte, SHA-256 9008dc06d33c6defb3531823969bd0e2b3a7a46a4b9b19e07b43dd65578c2a9b. pg_restore --list menemukan 50 entri TABLE DATA.
- Build Next.js, TypeScript, ESLint terarah, dan validasi OpenSpec lulus. Build masih memberi peringatan NFT tracing Prisma yang sudah ada.
- Uji browser Chrome desktop/ponsel untuk katalog retail, manual, varian, keranjang, checkout dan alur internal lulus pada database sementara. Pengujian tambahan menjalankan seed dua kali, memastikan keluaran manual/Tamu/POS identik, menolak permintaan manual dan kutipan checkout pada produk uji, lalu membersihkan seed dua kali tanpa duplikasi atau kerusakan.

## Setelah deployment

Hasil pemeriksaan domain produksi, dua produk uji dan tautan review akan ditambahkan di sini.
