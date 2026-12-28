## 1. Pembanding dan skema

- [ ] 1.1 Baca panduan Next.js lokal sesuai AGENTS.md. Catat pembanding produk, foto, varian, harga, POS, request dan nota dalam verifikasi.md. Jalankan uji akses, histori, MTO dan harga retail di klaster terisolasi.
- [ ] 1.2 Tambahkan kategori katalog, identitas URL, deskripsi, ukuran, kanal dan penanda terbit varian melalui skema aditif. Uji SQL dua kali setelah skema 0.3, 1.1 dan 1.2 serta bandingkan ID, FK, stok, harga, foto dan nota lama.
- [ ] 1.3 Tetapkan default POS aktif, retail mati dan ukuran kosong bagi produk lama. Uji bawaan pada produk dengan dan tanpa varian, termasuk stok 0 serta 99999, tanpa menyalin nilai contoh.

## 2. Data katalog dan pengukuran

- [ ] 2.1 Buat pengelolaan kategori terpisah dari kelompok pengrajin. Uji nama dan slug unik, penonaktifan, serta penolakan hapus kategori yang masih dirujuk.
- [ ] 2.2 Buat penyimpanan slug stabil, deskripsi dan kategori pada produk. Uji perubahan nama sesudah penerbitan, konflik slug, kelengkapan kosong dan perlindungan riwayat.
- [ ] 2.3 Buat pengisian berat gram serta panjang, lebar dan tinggi dalam satuan yang jelas pada produk dan varian. Uji pewarisan penuh, penolakan empat nilai sebagian, pecahan di luar ketelitian, nol dan nilai terlalu besar.
- [ ] 2.4 Pertahankan foto utama, galeri tambahan dan foto varian saat edit katalog. Uji kegagalan tengah operasi, pembersihan foto setelah commit dan pelindungan foto yang masih dipakai.

## 3. Kesiapan dan publikasi

- [ ] 3.1 Hitung kesiapan produk dan pilihan varian dari kategori, slug, deskripsi, foto, pengukuran, satuan serta harga retail. Uji alasan terpisah per pilihan dan bahwa pembacaan tidak menulis data.
- [ ] 3.2 Terapkan aturan status MTO dan arsip pada kesiapan. Uji tersedia, pre-order, sementara tidak tersedia, tersembunyi, arsip dan kombinasi varian. Pastikan jumlah pcs besar tidak memicu ambang review.
- [ ] 3.3 Tambahkan izin POS dan retail pada produk serta terbit per varian. Uji penerbitan selektif Biru ketika Merah belum siap, penarikan kembali, dan varian baru dari Admin yang belum terbit.
- [ ] 3.4 Periksa ulang kesiapan saat harga, foto, ukuran atau status berubah setelah penerbitan. Uji pilihan yang tidak lagi siap hilang dari opsi beli tanpa mengubah histori.
- [ ] 3.5 Terapkan versi dan audit dalam transaksi pengelolaan. Uji dua sesi yang bertabrakan, 409 untuk versi usang dan rollback utuh saat audit atau perubahan foto gagal.

## 4. Akses dan antarmuka

- [ ] 4.1 Tambahkan operasi Owner untuk kategori, data katalog, pemeriksaan kesiapan dan penerbitan. Perluas matriks akses serta uji 401, 403, penyisipan melalui edit gabungan, ID salah dan daftar kolom yang ditolak.
- [ ] 4.2 Tambahkan kontrol pengelolaan produk yang menampilkan alasan kesiapan per varian dan pengukuran kosong. Uji simpan, muat ulang, perubahan foto dan penerbitan pada ponsel serta desktop.
- [ ] 4.3 Tambahkan keluaran katalog retail terbatas. Uji penanda data privat agar harga grosir, patokan pelanggan, stok numerik, tarif pengrajin, pilihan tersembunyi dan produk arsip tidak bocor melalui respons maupun galat.
- [ ] 4.4 Jaga API katalog manual, Tamu dan cart yang sudah ada. Uji perbandingan respons sebelum dan sesudah serta service worker tanpa mengubah pemesanan manual lama.

## 5. POS dan histori

- [ ] 5.1 Terapkan larangan penjualan baru POS untuk produk dengan kanal POS mati pada pencarian, cart, transaksi dan penerimaan request. Uji keranjang usang yang tetap bisa ditinjau tanpa membuang baris lain.
- [ ] 5.2 Uji koreksi nota yang mempertahankan baris, packing, pembayaran, laporan dan cetak ulang setelah kanal, kategori atau slug berubah. Cocokkan POS-08 dan POS-10 serta produksi manual tanpa penugasan.

## 6. Regresi dan pemulihan

- [ ] 6.1 Simulasikan cadangan T0, penghentian penerbitan dan pemulihan terisolasi. Cocokkan konfigurasi kanal, pengukuran, audit, gambar, harga, relasi dan transaksi sejak T0. Catat urutan skema, rilis dan aktivasi.
- [ ] 6.2 Jalankan TypeScript, lint terhadap pembanding, build, uji akses, perhitungan, PostgreSQL, browser, diff dan validasi OpenSpec ketat. Rekam hasil dan batas bukti perangkat di verifikasi.md.
