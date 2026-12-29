## Why

Pemilik ingin kode diskon nominal barang atau ongkir dengan kuota terbatas maupun tanpa batas. Checkout sekarang menyimpan komponen diskon nol, tetapi belum dapat memeriksa kode, mempertahankan kuota, atau menyimpan promo yang disetujui pembeli.

## What Changes

- Sediakan pengelolaan kode voucher retail untuk Owner dan Admin: jenis nominal barang atau ongkir, jumlah rupiah, kuota terbatas/unlimited, periode opsional, status aktif dan audit. Kode dimasukkan manual, tidak ada daftar publik.
- Pratinjau checkout menghitung potongan yang dibatasi subtotal barang atau ongkir dan memperbarui total sebelum persetujuan. Checkout tanpa voucher tetap dapat membeli satu pcs tanpa minimum.
- Pembuatan order memeriksa ulang voucher dan menahan satu hak penggunaan secara atomik; order menyimpan snapshot promo. Kuota tidak boleh terpakai ganda pada dua checkout bersamaan.
- Siapkan status hak promo untuk pelunasan, kedaluwarsa, pembatalan dan refund pada change pembayaran berikutnya. Checkout publik tetap tertutup sampai siklus pembayaran diuji.

## Capabilities

### New Capabilities

- `retail-voucher-management`: manajemen kode dan kuota promo yang hanya memotong barang atau ongkir.

### Modified Capabilities

- `retail-guest-checkout`: peninjauan total dan pembuatan order dengan satu voucher opsional yang diverifikasi server.
- `retail-online-orders`: snapshot voucher dan hak penggunaan sementara terhubung ke satu order, tanpa menambah penjualan POS sebelum lunas.

## Impact

Tabel voucher serta klaim, API dan halaman staf, kalkulasi checkout, respons order dan pengujian. Tidak mengubah harga katalog, POS, permintaan manual, atau domain produksi pada change ini.
