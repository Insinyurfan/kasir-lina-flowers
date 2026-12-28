## Why

Harga retail dan status MTO sudah dapat dikelola, tetapi master produk belum memiliki kategori katalog, deskripsi, ukuran fisik, atau keputusan publikasi per kanal. Phase 1.3 menyiapkan pilihan produk secara bertahap agar toko bisa memeriksa kelengkapan data sebelum produk ditayangkan untuk retail.

## What Changes

- Tambahkan kategori katalog, identitas URL, deskripsi, serta berat dan dimensi per pcs dengan nilai khusus varian bila diperlukan.
- Sediakan status pengelolaan POS dan retail yang eksplisit. Data lama tetap tersedia di POS, sedangkan retail baru tayang setelah Owner menerbitkannya.
- Tampilkan daftar kesiapan per produk dan varian yang membedakan harga retail, ketersediaan, foto, pengukuran, dan alasan lain yang relevan.
- Pertahankan galeri produk dan foto varian yang sudah ada. Tambahkan pengelolaan informasi katalog tanpa mengubah foto, harga grosir, atau histori transaksi lama.
- Sediakan keluaran katalog retail yang terbatas pada produk terbit dan pilihan yang sah untuk dipakai Phase 2.1. Penerbitan produk belum membuat checkout berbayar.

## Capabilities

### New Capabilities

- `retail-product-catalog` mengatur kategori, isi produk, pengukuran, kesiapan, pilihan kanal, dan publikasi retail selektif.

### Modified Capabilities

Tidak ada. Spesifikasi harga, MTO, hak akses, dan integritas histori tetap berlaku. Katalog permintaan manual lama tetap memiliki aturan dan jalurnya sendiri.

## Impact

Perubahan yang direncanakan menyentuh skema produk dan varian, pengelolaan produk oleh Owner, pemeriksaan kesiapan server, serta keluaran katalog retail baru. Foto menggunakan jalur yang sudah tersedia. Berat dan dimensi diisi dari pengukuran toko, tanpa nilai contoh yang dipasang otomatis. Perhitungan kemasan, ongkir, tampilan etalase Phase 2.1, keranjang dan checkout berada pada tahap sesudahnya.
