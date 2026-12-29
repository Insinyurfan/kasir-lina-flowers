## 1. Skema dan migrasi

- [x] 1.1 Tambah relasi order-penjualan unik, kanal, kode dan rincian snapshot; lindungi produk order pending dengan FK, tanpa mereklasifikasi histori lama.
- [x] 1.2 Tambah perlindungan mutasi database untuk penjualan/pembayaran retail; uji SQL dua kali, FK dan data lama pada PostgreSQL sementara.

## 2. Pelunasan dan historis

- [x] 2.1 Bentuk satu Transaction dan Payment dari snapshot saat pelunasan sah dalam transaksi DB yang sama; uji total, item, MTO, kode dan idempotensi webhook/rekonsiliasi.
- [x] 2.2 Tandai kanal POS dan permintaan manual baru; tampilkan kode retail, kanal dan rincian order pada histori/cetak tanpa mengubah identitas transaksi lama.
- [x] 2.3 Larang operasi edit/hapus transaksi dan pembayaran POS pada penjualan retail, termasuk hapus massal dan efek harga/pelanggan/stok; uji izin dan data tetap.

## 3. Verifikasi dan rilis terbatas

- [x] 3.1 Uji regresi PostgreSQL, browser desktop/ponsel, TypeScript, lint, build dan OpenSpec; catat keterbatasan definisi laporan serta provider nyata.
- [x] 3.2 Cadangkan target, pulihkan salinan dan terapkan migrasi bila aman; sinkronkan spec, arsipkan, push cabang dan periksa Preview dengan seluruh gate retail mati.
