## 1. Data tujuan

- [x] 1.1 Buat validator murni untuk nama, telepon, alamat, wilayah, kode pos dan pasangan koordinat; uji nilai sah, kosong, terlalu panjang, kode pos bernol awal, dan koordinat rusak.

## 2. Keranjang retail

- [x] 2.1 Tampilkan form tujuan hanya saat keranjang dan katalog siap; uji isian, tombol pemeriksaan, pesan kelengkapan dan tidak adanya tarif atau tombol bayar.
- [x] 2.2 Pasang pemilih pin dan fallback koordinat manual dengan state sementara; uji perubahan pasangan koordinat serta pastikan tidak ada penulisan alamat ke storage atau API.

## 3. Verifikasi

- [x] 3.1 Jalankan uji validator/form, ESLint terarah, TypeScript, build dan OpenSpec strict; periksa `/toko/keranjang` pada Preview dan catat keterbatasan interaksi browser nyata.
