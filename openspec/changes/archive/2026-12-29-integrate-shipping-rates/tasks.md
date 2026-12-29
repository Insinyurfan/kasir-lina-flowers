## 1. Aturan kemasan

- [x] 1.1 Tambahkan skema dan migrasi aditif aturan kemasan dengan batas numerik serta indeks unik; verifikasi skema dan migrasi dua kali pada database uji.
- [x] 1.2 Buat validator, endpoint Owner berversi, dan audit ringkas; uji akses anonim/staf, input salah, relasi varian, serta konflik versi.
- [x] 1.3 Sediakan halaman Owner untuk mengisi dan menonaktifkan aturan tanpa nilai contoh; uji alur pengisian dan error.
- [x] 1.4 Bangun planner yang mengalokasikan seluruh pcs dari aturan efektif dan membatasi jumlah paket; uji varian, pecahan jumlah, ukuran tidak cocok, dan aturan hilang.

## 2. Tarif multi paket dan endpoint

- [x] 2.1 Perluas orkestrator agar mengutip per paket dan menjumlahkan hanya layanan yang sama pada semua paket; uji respons parsial, overflow, dan dua mode tanpa API nyata.
- [x] 2.2 Bangun endpoint publik yang memuat ulang keranjang, harga, ukuran, asal dan aturan dari server; uji perubahan produk, kolom klien palsu, ketiadaan data, dan privasi respons.
- [x] 2.3 Tambahkan kuota tarif atomik per pemanggil dan global sebelum provider; uji 429, jendela baru, serta kegagalan tanpa secret.
- [x] 2.4 Hubungkan form tujuan di keranjang dengan hasil ongkir sementara serta invalidasi saat input berubah; uji tampilan desktop/ponsel dan keadaan gagal/kosong.

## 3. Integrasi dan batas rilis

- [x] 3.1 Jalankan lint terarah, TypeScript, build, tes domain/integrasi, dan validasi OpenSpec strict; catat bukti pada `verifikasi.md`.
- [x] 3.2 Pastikan katalog manual `/`, POS dan histori tidak berubah; siapkan cadangan dan terapkan migrasi hanya setelah pemeriksaan database target aman.
