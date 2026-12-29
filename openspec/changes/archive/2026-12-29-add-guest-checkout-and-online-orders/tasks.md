## 1. Kontrak dan penyimpanan

- [x] 1.1 Tambah skema order retail, baris, status awal, indeks unik idempotensi, dan SQL aditif; validasi Prisma serta migrasi dua kali pada database uji.
- [x] 1.2 Buat validator checkout, total IDR aman, pemilihan layanan, dan persetujuan ulang; uji harga palsu, perubahan nominal dan overflow.
- [x] 1.3 Buat snapshot order yang menyimpan produk, MTO, asal/tujuan, paket, layanan dan komponen total; uji perubahan/arsip produk setelah order dan ketiadaan penjualan POS.

## 2. API checkout

- [x] 2.1 Ekstrak pemuatan ulang keranjang/paket dari API ongkir agar pratinjau dan pembuatan order memakai aturan server yang sama; uji regresi quote lama.
- [x] 2.2 Buat pratinjau checkout publik tertutup sakelar rilis, menghitung ongkir dan biaya packing serta mengembalikan layanan sah; uji tanpa konfigurasi, mode gagal, privasi, dan kuota.
- [x] 2.3 Buat endpoint order idempoten dengan kutip ulang dan perbandingan persetujuan, batas akses, HMAC dan audit aman; uji klik ganda paralel, konflik payload, perubahan data, dan status awal.

## 3. Antarmuka dan integrasi

- [x] 3.1 Buat halaman `/toko/checkout` untuk tujuan, layanan, rincian total dan persetujuan ulang; jaga aksi publik tertutup sampai pembayaran serta voucher siap. Uji desktop/ponsel, keadaan gagal, dan keranjang berubah.
- [x] 3.2 Jalankan lint terarah, TypeScript, build, integrasi/browser dan regresi katalog manual/POS/histori; catat hasil dan batas rilis di `verifikasi.md`.
- [x] 3.3 Cadangkan serta rehearsal migrasi target, terapkan setelah aman, sinkronkan spec dan arsipkan change; verifikasi tabel awal dan data lama tetap stabil.
