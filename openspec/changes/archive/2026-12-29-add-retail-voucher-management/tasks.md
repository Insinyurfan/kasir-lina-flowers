## 1. Skema dan domain

- [x] 1.1 Tambah voucher, klaim unik per order, snapshot promo dan migrasi aditif; validasi Prisma serta jalankan SQL dua kali pada PostgreSQL sementara.
- [x] 1.2 Buat validator kode, nominal, periode, kuota dan kalkulasi potongan komponen; uji batas barang/ongkir, satuan IDR, overflow, kode salah dan tanpa minimum.

## 2. Pengelolaan dan checkout

- [x] 2.1 Buat API dan halaman Owner/Admin untuk kode, kuota, status, versi, audit dan riwayat klaim; uji izin, privasi dan konflik perubahan.
- [x] 2.2 Tambah satu kode opsional pada pratinjau checkout, layanan dan rincian total; uji tanpa kode, kode tidak aktif dan potongan yang dibatasi komponen.
- [x] 2.3 Reservasi kuota atomik serta snapshot promo saat order dibuat; uji dua checkout paralel untuk hak terakhir, retry idempoten, perubahan kode dan tidak adanya penjualan POS.

## 3. Verifikasi

- [x] 3.1 Jalankan uji browser desktop/ponsel, TypeScript, lint terarah, build, integrasi dan regresi katalog manual/POS/histori; catat batas pembayaran pada laporan.
- [x] 3.2 Cadangkan target, rehearsal dan terapkan migrasi bila aman; sinkronkan spec, arsipkan change, push cabang dan periksa Preview dengan checkout publik tetap mati.
