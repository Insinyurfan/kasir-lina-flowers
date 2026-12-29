## Why

Tarif kurir retail memerlukan dasar berat dan ukuran paket, sedangkan ukuran produk baru tersedia per pcs dan aturan kemasan toko belum diukur. Perhitungan perlu dapat menolak data yang belum lengkap tanpa membuat ongkir atau biaya packing palsu.

## What Changes

- Tambahkan kontrak dan kalkulator server untuk rencana kemasan satu atau beberapa paket berdasarkan jumlah pilihan retail, berat/dimensi terukur, alokasi baris per paket, serta berat dan ukuran luar kemasan yang diisi petugas.
- Catat versi aturan/hasil ukur yang dipakai pada hasil estimasi; tolak alokasi kurang/lebih, ukuran tidak sah, dan jumlah yang melampaui batas aman.
- Sediakan status belum siap bila rencana kemasan atau data ukur belum lengkap. Jangan mengirim tarif, ongkir nol, atau biaya packing contoh kepada pelanggan.
- Siapkan sambungan untuk master aturan kemasan dan penawaran tarif pada perubahan berikutnya. Alur POS, keranjang manual, checkout, dan pengiriman nyata belum berubah.

## Capabilities

### New Capabilities

- `shipping-package-estimation`: validasi dan perhitungan rencana paket terukur untuk keranjang retail, termasuk beberapa paket dan kondisi belum siap.

### Modified Capabilities

Tidak ada; kebutuhan penyimpanan ukuran per pcs pada `retail-product-catalog` tetap berlaku.

## Impact

Modul domain server dan pengujian baru. Tahap ini tidak menambah migrasi database, endpoint publik, tarif kurir, atau perubahan data produk. Aturan kemasan tersimpan dan antarmuka Owner dirancang pada perubahan lanjutan sesudah kebutuhan ukuran riil tersedia.
