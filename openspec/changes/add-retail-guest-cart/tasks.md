## 1. Model dan penyimpanan keranjang

- [x] 1.1 Buat model baris retail, pembaca penyimpanan defensif, penggabungan pilihan identik, dan validasi jumlah pcs serta batas nominal; uji duplikasi, varian berbeda, data rusak, dan jumlah besar yang sah.
- [x] 1.2 Buat provider keranjang khusus rute `/toko` dengan pemulihan setelah hidrasi, penulisan aman, dan sinkronisasi tab; verifikasi kunci penyimpanan tidak sama dengan keranjang manual/POS dan pemulihan tidak menimpa isi lama.

## 2. Pemilihan dan tampilan keranjang

- [x] 2.1 Tambahkan kontrol jumlah dan “Tambah ke keranjang” pada detail pilihan tersedia; uji pilihan varian, jumlah, status tidak tersedia, dan ketiadaan tombol “Beli Sekarang” atau bayar.
- [x] 2.2 Tambahkan tautan serta indikator isi keranjang pada header retail dan halaman `/toko/keranjang`; verifikasi akses anonim langsung, keadaan kosong, dan tautan balik ke etalase tanpa menu staf.
- [x] 2.3 Tambahkan ubah jumlah, hapus baris, dan kosongkan keranjang; uji penggabungan, penghapusan terarah, batas nominal, serta jumlah yang bertahan setelah pembacaan ulang.

## 3. Pembaruan data dan ringkasan

- [x] 3.1 Cocokkan setiap baris dengan katalog retail terkini, beri peringatan harga/status/estimasi berubah, dan sediakan peninjauan eksplisit; uji harga baru mengganti tampilan lama, varian ditarik tidak bocor, dan baris tidak tersedia tidak dapat ditandai siap.
- [x] 3.2 Tampilkan subtotal sementara hanya dari pilihan sah dan keadaan gagal API dengan coba lagi tanpa harga tersimpan; uji total, overflow, produk ditarik, serta penjelasan ongkir/checkout belum aktif.

## 4. Kompatibilitas dan rilis

- [x] 4.1 Jalankan pengujian terisolasi untuk katalog retail dan keranjang manual/POS, serta HTTP anonim `/toko/keranjang`; verifikasi tidak ada perubahan skema, endpoint internal, atau penyimpanan manual.
- [x] 4.2 Jalankan ESLint terarah, TypeScript/build, dan `openspec validate --strict`, lalu catat hasil serta batasan browser dan data produk nyata pada `verifikasi.md`.
