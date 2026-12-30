## Why

Etalase retail di Preview tampak hampir sama dengan situs lama ketika belum ada produk terbit. Teksnya juga masih menyebut checkout dan ongkir sebagai pekerjaan fase berikutnya, padahal kode sudah dibuat dan hanya belum diaktifkan untuk penjualan nyata.

## What Changes

- Menata ulang halaman `/toko` dengan visual editorial floral, hierarki jelas, penjelasan jalur retail, serta keadaan kosong yang tetap layak ditinjau tanpa produk contoh atau harga buatan.
- Menyelaraskan pesan di etalase dan detail produk dengan status checkout aktual; keranjang dan pembelian tidak mengklaim siap saat sakelar rilis mati.
- Menambahkan panduan ringkas pemilik tentang syarat data, layanan dan uji pilot sebelum rilis serta bukti pengujian Preview.

## Capabilities

### New Capabilities

Tidak ada.

### Modified Capabilities

- `retail-storefront`: Keadaan kosong dan informasi kesiapan pembelian mengikuti status saat ini, sambil menjaga jalur katalog permintaan manual.

## Impact

Halaman `/toko`, detail `/toko/p/[slug]`, header retail, aset gambar publik dan dokumentasi kesiapan. Tidak ada perubahan database, harga, publikasi produk, checkout gate, pembayaran, atau domain produksi.
