## 1. Validasi dan payload

- [x] 1.1 Bangun input server untuk satu paket siap, nilai barang, asal/tujuan berkode pos dan koordinat; uji semua data tidak siap menolak sebelum fetch.
- [x] 1.2 Bangun payload kode pos SiCepat dan koordinat Grab/Gojek dari berat serta ukuran luar paket; uji dua mode dengan data sintetis.

## 2. Hasil dan kegagalan

- [x] 2.1 Normalisasi respons hanya kurir/metode pickup/nominal IDR sah; uji layanan asing, harga hilang, layanan kosong, dan keluaran tanpa PII/token.
- [x] 2.2 Tangani kunci hilang, HTTP gagal, timeout, JSON tidak sah dan respons provider tidak sah tanpa tarif palsu; uji dengan fetch tiruan tanpa jaringan.

## 3. Verifikasi

- [x] 3.1 Jalankan suite adapter, ESLint terarah, TypeScript, build dan OpenSpec strict; catat hasil serta batas satu paket dan belum adanya API key nyata pada `verifikasi.md`.
- [x] 3.2 Bedakan kesiapan pin asal menurut mode: SiCepat REG memakai kode pos walau pin asal belum diisi, kurir instan tetap memerlukan dua pin; uji tanpa request jaringan dan validasi OpenSpec strict.
