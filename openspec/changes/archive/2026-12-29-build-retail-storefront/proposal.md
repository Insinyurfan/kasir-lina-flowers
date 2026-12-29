## Why

Phase 1 sudah menyediakan data produk, varian, harga per pcs, status MTO, foto, dan API katalog retail yang diterbitkan secara selektif. Pelanggan belum mempunyai etalase retail untuk menemukan produk dan memahami harga serta estimasi tersebut. Phase 2.1 menyiapkan pengalaman melihat produk sebelum keranjang dan checkout dibuat.

## What Changes

- Tambahkan etalase publik responsif di `/toko` dan detail produk di `/toko/p/[slug]`, tanpa mengubah katalog permintaan manual yang saat ini berada di `/`.
- Tampilkan hanya produk serta pilihan yang keluar dari API retail publik: kategori, foto, harga retail per pcs, status ketersediaan, dan estimasi produksi MTO. Harga grosir, stok numerik, dan data operasional tidak masuk ke tampilan.
- Sediakan pencarian, filter kategori dan ketersediaan, urutan terbaru/nama/harga, serta pemuatan kartu bertahap. Detail memiliki galeri, pilihan varian dan foto terkait, deskripsi, harga pilihan, estimasi, dan informasi bahwa pengiriman dihitung pada tahap checkout mendatang.
- Sediakan keadaan kosong, produk yang ditarik, kegagalan pemuatan, dan navigasi publik yang jelas. Pembelian retail belum diaktifkan pada fase ini; tidak ada tombol checkout yang menyesatkan.
- Jaga halaman, tautan, keranjang, dan alur permintaan manual yang sudah digunakan. URL toko baru menjadi jalur retail sampai keputusan migrasi beranda dibuat kelak.

## Capabilities

### New Capabilities

- `retail-storefront`: Penemuan dan pembacaan detail produk retail publik beserta navigasi, filter, pengurutan, galeri, pilihan, harga, status, dan penanganan keadaan kosong.

### Modified Capabilities

Tidak ada. API dan aturan penerbitan, harga, serta MTO yang sudah didefinisikan tetap menjadi sumber data dan batasan.

## Impact

Halaman dan komponen frontend baru, pengenalan `/toko` sebagai rute publik pada layout bersama, penggunaan `GET /api/katalog-retail` dan komponen galeri/foto yang sudah ada, serta pemeriksaan perilaku service worker dan tautan manual. Tidak memerlukan migrasi database, integrasi pembayaran atau ekspedisi, perubahan harga, maupun perubahan API kasir.
