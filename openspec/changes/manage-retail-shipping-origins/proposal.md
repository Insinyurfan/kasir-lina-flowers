## Why

Tarif dan penjemputan retail membutuhkan titik asal yang dapat dipilih, sedangkan alamat rumah dan Jakarta Kota belum boleh ditebak atau dibuka pada katalog publik. Owner perlu mengisi lokasi secara privat sebelum penawaran ongkir diaktifkan.

## What Changes

- Tambahkan master lokasi asal retail dengan alamat, kontak operasional, kode pos, wilayah, koordinat opsional untuk kurir instan, catatan pickup, status aktif, satu lokasi default aktif, dan versi perubahan.
- Sediakan pengelolaan khusus Owner untuk membuat, memperbarui, menonaktifkan, dan memilih default. Jangan isi alamat contoh atau mengubah pengiriman grosir/POS.
- Batasi pembacaan rincian lokasi ke Owner; antarmuka publik kelak hanya menerima pilihan layanan/ongkir yang diperlukan tanpa alamat pribadi.

## Capabilities

### New Capabilities

- `retail-shipping-origins`: pengelolaan privat asal retail, validasi lokasi, dan aturan satu default aktif.

### Modified Capabilities

Tidak ada.

## Impact

Skema Prisma dan SQL aditif, API Owner, halaman pengaturan Owner, pengujian akses dan migrasi pada database uji. Penerapan migrasi pada Supabase aktif memerlukan pemeriksaan dan persetujuan tersendiri. API tarif, order, pickup, dan checkout belum diaktifkan.
