## Why

Halaman keranjang sudah mengumpulkan tujuan dan modul tarif sudah dapat memeriksa satu paket, tetapi belum ada aturan kemasan nyata yang dapat diatur Owner maupun endpoint untuk mengutip ongkir dari data server. Tahap ini membuat penawaran ongkir berfungsi segera setelah Owner mengisi data ukur, kemasan, asal, dan kredensial penyedia.

## What Changes

- Owner mengelola aturan kemasan terukur per produk atau varian, tanpa nilai awal buatan.
- Server membangun paket dari keranjang retail yang divalidasi ulang dan memeriksa tarif SiCepat REG serta Grab/Gojek Instant untuk semua paket.
- Keranjang menampilkan hasil cek ongkir setelah alamat serta pin diisi; kegagalan atau data belum siap tetap jelas.
- Data pribadi, kunci penyedia, harga grosir, dan tarif mentah tidak keluar lewat endpoint.

## Capabilities

### New Capabilities

- `retail-packing-rules`: pengelolaan aturan kemasan per pilihan dan perencanaan paket dari jumlah barang nyata.
- `retail-shipping-quote-api`: penawaran ongkir publik dari keranjang dan tujuan tervalidasi oleh server.

### Modified Capabilities

- `retail-shipping-quote-orchestration`: mengutip dan menjumlahkan layanan yang sama untuk beberapa paket yang dikirim terpisah.

## Impact

Skema Prisma dan SQL migrasi aditif, API Owner dan publik, modul domain, halaman Owner serta keranjang retail. Katalog permintaan manual di `/`, POS, checkout, order, dan pembayaran tidak diubah oleh change ini.
