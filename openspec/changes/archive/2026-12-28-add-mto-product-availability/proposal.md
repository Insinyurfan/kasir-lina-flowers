## Why

Produk Lina Flowers dibuat sesuai pesanan, tetapi stok nol bisa menghalangi pesanan yang sanggup dibuat dan angka pengganti seperti 99999 bisa membuat produk terlihat tersedia ketika bahan habis. Phase 1.1 memisahkan keputusan menerima pesanan dari angka tersebut sebelum harga retail dan kanal penjualan diperluas.

## What Changes

- Sediakan pilihan Made to Order (MTO) per produk. Pertahankan nilai dan perilaku stok lama sampai pemilik secara eksplisit mengaktifkan MTO.
- Izinkan pemilik mengatur ketersediaan dan rentang waktu produksi toko, produk dan varian. Tampilkan perkiraan awal 2–4 hari pengerjaan, terpisah dari perjalanan kurir.
- Gunakan aturan yang sama di katalog, keranjang setelah muat ulang, permintaan manual, penerimaan staf, dan kasir. Produk MTO tidak memerlukan pengisian, pencadangan atau pengurangan stok.
- Pertahankan jumlah yang dipilih tanpa batas bisnis otomatis berdasarkan pcs atau nominal. Beri tahu pengguna jika pilihan berubah dan periksa ulang sebelum penjualan disimpan.
- Jaga arsip, histori nota, izin staf, harga khusus dan alur kerja tanpa penugasan pengrajin.

## Capabilities

### New Capabilities

- `mto-product-availability` — Penetapan mode MTO, status dan estimasi efektif, konsistensi antarlayar serta validasi akhir pada pesanan campuran.

### Modified Capabilities

Tidak ada. [Batas akses](../../../specs/internal-api-boundaries/spec.md) dan [keutuhan histori](../../../specs/sales-history-integrity/spec.md) tetap berlaku.

## Impact

- Acuan keputusan pemilik ada di [S1](../../../../LINA_FLOWERS_MASTER_CONTEXT.md#11-klarifikasi-operasional-terbaru), [aturan ketersediaan](../../../../LINA_FLOWERS_MASTER_CONTEXT.md#63-aturan-ketersediaan-kebutuhan-usul) dan [peta ketergantungan](../../../../docs/baseline/pos-dan-database.md#s1--peta-ketergantungan-stok). Pilihan status, pewarisan dan hak pengaturan baru dijabarkan sebagai usulan di [desain](design.md).
- Perubahan menyentuh Prisma/PostgreSQL, API produk dan varian, pengaturan toko, cart, request, transaksi, katalog publik, produk internal dan POS. Migrasi harus aditif serta diuji pada PostgreSQL sementara.
- Harga dan konversi retail tetap di Phase 1.2. Publikasi kanal, berat dan dimensi mengikuti Phase 1.3. Checkout berbayar, pengiriman, upah retail, inventaris fisik dan penjadwalan otomatis berada di luar perubahan ini.
