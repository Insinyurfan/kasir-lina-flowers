## Why

Pemilik perlu meninjau etalase di domain daring dengan kartu, detail, variasi dan keranjang yang benar-benar terisi. Belum ada produk retail resmi yang siap terbit, sehingga dua produk simulasi diperlukan tanpa mengubah produk lama atau mengundang pesanan nyata.

## What Changes

- Cadangkan dan periksa database yang dipakai Preview serta Production sebelum menulis data.
- Tambahkan dua aset foto contoh dan dua produk retail berlabel [UJI], dengan data harga serta ukuran yang jelas dinyatakan simulasi.
- Pastikan produk simulasi tidak tampil di katalog permintaan manual atau POS, sementara etalase retail tetap memperlihatkan kartu dan detailnya.
- Terbitkan cabang yang sudah diuji ke domain produksi dengan checkout, pembayaran, refund dan email transaksi tetap tertutup, kemudian verifikasi rute lama serta baru.
- Siapkan cara menghapus data simulasi setelah review.

## Capabilities

### New Capabilities

Tidak ada.

### Modified Capabilities

- `retail-product-catalog`: Produk simulasi retail memakai identitas khusus, ditandai jelas dan tidak masuk ke katalog manual.

## Impact

Katalog publik manual dan retail, aset gambar, skrip data review, dokumentasi rilis, database bersama serta deployment Vercel. Tidak ada produk lama yang diubah, tidak ada harga resmi yang ditetapkan dan sakelar transaksi tidak dinyalakan.
