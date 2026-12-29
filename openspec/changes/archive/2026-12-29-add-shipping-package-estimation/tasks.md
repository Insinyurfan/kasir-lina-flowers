## 1. Kontrak dan validasi masukan

- [x] 1.1 Tetapkan tipe baris terukur, identitas varian, paket, alokasi dan hasil bertipe siap/belum siap; verifikasi TypeScript menolak campuran hasil tanpa pemeriksaan status.
- [x] 1.2 Validasi bilangan bulat positif, empat ukuran per pcs, ukuran luar, berat kemasan, jumlah pcs serta versi rencana; uji data kosong, parsial, pecahan, negatif, dan overflow.

## 2. Perhitungan paket

- [x] 2.1 Cocokkan alokasi per identitas produk/varian persis dengan keranjang dan tolak pilihan asing atau duplikasi; uji satu, dua, dan beberapa paket serta alokasi kurang/lebih.
- [x] 2.2 Hitung berat isi, berat kemasan, total fisik dan volume luar tiap paket serta agregat aman; uji varian berukuran khusus, jumlah besar sah, dan batas numerik tanpa berat volumetrik atau tarif buatan.

## 3. Verifikasi dan integrasi dasar

- [x] 3.1 Jalankan suite kalkulator, ESLint terarah, TypeScript/build, dan OpenSpec strict; catat hasil dan batas belum adanya aturan kemasan atau produk nyata pada `verifikasi.md`.
- [x] 3.2 Pastikan katalog retail publik, keranjang manual/POS, skema dan endpoint tidak berubah; periksa diff serta uji akses terisolasi.
