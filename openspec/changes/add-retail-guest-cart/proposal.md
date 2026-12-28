## Why

Etalase `/toko` sudah menampilkan produk retail yang diterbitkan, tetapi pelanggan belum dapat menyimpan pilihannya untuk pembelian mendatang. Keranjang tamu perlu dibuat sebelum checkout, dengan harga dan status yang selalu ditinjau ulang serta tanpa menyentuh keranjang permintaan manual atau POS.

## What Changes

- Tambahkan keranjang retail anonim pada `/toko` dengan pilihan produk, varian, jumlah pcs, ubah jumlah, hapus, dan pemulihan setelah halaman dimuat ulang.
- Baca ulang katalog retail publik untuk menampilkan harga, status, dan estimasi terkini. Tandai baris yang berubah, ditarik, atau tidak tersedia; minta pelanggan meninjau perubahan sebelum baris dianggap siap.
- Tambahkan “Tambah ke keranjang” pada detail produk yang dapat dipesan. Sesuai keputusan pemilik, “Beli Sekarang” baru muncul ketika checkout benar-benar tersedia.
- Tetap jelaskan bahwa checkout, ongkir, dan pembayaran retail belum aktif. Tidak ada pesanan, transaksi, tagihan, atau stok yang diubah oleh keranjang ini.

## Capabilities

### New Capabilities

- `retail-guest-cart`: penyimpanan pilihan retail tamu, penggabungan pilihan yang sama, pembaruan dari katalog publik, penanganan perubahan, dan pemisahan dari keranjang lama.

### Modified Capabilities

Tidak ada. Persyaratan katalog retail dan harga per pcs yang sudah ada tetap menjadi sumber pembacaan serta batasan.

## Impact

Rute dan komponen frontend retail, penyimpanan browser dengan kunci terpisah, serta pengujian logika keranjang dan regresi katalog manual. Phase ini tidak menambah skema database, endpoint pembayaran, atau akses baru ke API internal.
