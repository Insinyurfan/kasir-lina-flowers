## 1. Penyimpanan dan rumus

- [x] 1.1 Tambahkan skema dan SQL aditif kebijakan biaya packing tanpa nilai aktif awal; validasi Prisma dan jalankan migrasi dua kali di database uji.
- [x] 1.2 Buat validator kebijakan dan kalkulator per order/per paket dengan batas total; uji rentang, celah, versi, jumlah besar, dan keadaan belum siap.

## 2. Pengaturan Owner

- [x] 2.1 Buat endpoint Owner untuk membaca dan mengganti kebijakan secara atomik dengan pemeriksaan versi serta audit; uji anonim/staf, input salah, dan konflik perubahan.
- [x] 2.2 Buat halaman Owner dengan pilihan dasar, tingkat jumlah dan pratinjau biaya tanpa nilai contoh; uji browser desktop/ponsel dan keadaan kosong/error.

## 3. Integrasi dan rilis

- [x] 3.1 Jalankan lint terarah, TypeScript, build, tes domain/integrasi, regresi POS/katalog manual/histori dan validasi OpenSpec strict; catat di `verifikasi.md`.
- [x] 3.2 Cadangkan dan uji pemulihan database target sebelum migrasi aditif; pastikan data lama stabil, lalu sinkronkan spec dan arsipkan change.
