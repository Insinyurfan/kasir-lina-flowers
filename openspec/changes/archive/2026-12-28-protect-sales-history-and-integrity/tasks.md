## 1. Persiapan dan bukti awal

- [x] 1.1 Baca panduan Next.js lokal sesuai AGENTS.md sebelum menulis kode. Cocokkan rute, pemanggil dan tipe detail dengan [desain](design.md) dan catat matriks perubahan beserta jalur verifikasi H1.
- [x] 1.2 Perluas [uji integrasi](../../../../scripts/uji-integrasi-akses.cjs) dengan data sintetis [POS-08 dan POS-10](../../../../docs/baseline/kasus-regresi.md). Buktikan bahwa klaster uji dibuat terpisah, media disimulasikan dan pengujian berhenti jika tujuan koneksi tidak dapat dipastikan.
- [x] 1.3 Rekam pembanding sebelum perubahan untuk nota Alfa dan Beta Merah, request tanpa transaksi, produk tanpa rujukan, keranjang, tarif dan harga khusus. Uji bahwa hilangnya satu baris terdeteksi walau total kepala masih Rp44.000.

## 2. Penghapusan dan arsip

- [x] 2.1 Satukan pemeriksaan izin, ID dan rujukan untuk DELETE koleksi dan per ID. Hapus jalur yang membuang detail histori. Uji 401, 403, 400, 404 dan 409 pada kedua jalur serta sukses Owner untuk produk bebas.
- [x] 2.2 Periksa detail transaksi dan request pada seluruh status, cart, tarif dan harga pelanggan. Uji produk aktif maupun arsip dengan satu jenis rujukan per kasus dan pastikan tidak ada mutasi ketika pemeriksaan gagal.
- [x] 2.3 Lindungi DELETE varian dan PATCH daftar varian dengan pemeriksaan induk, ID yang dikeluarkan dan referensi ambigu. Uji daftar kosong, daftar tidak dikirim, salah induk, varian bebas dan penolakan seluruh edit gabungan.
- [x] 2.4 Batasi pembersihan foto dan log keberhasilan pada operasi yang berhasil. Uji penolakan, foto bersama, pengulangan hapus dan kegagalan media menggunakan pengganti penyimpanan.
- [x] 2.5 Ganti peringatan penghapusan di halaman produk dengan arahan arsip. Uji browser untuk Owner dan Admin, pembatalan, arsip eksplisit, produk yang sudah diarsipkan dan pemulihan dengan ID yang sama.

## 3. Data historis dan kompatibilitas

- [x] 3.1 Siapkan perubahan skema aditif dan rencana pemulihan untuk nama serta asal nilai historis dan satuan request. Uji di basis data terisolasi bahwa pembaca lama dapat berjalan, FK dan jumlah baris tetap sama, serta Prisma Client yang sesuai dapat dibangun.
- [x] 3.2 Terapkan pengisian data lama yang dapat diulang dengan mode pratinjau. Uji bukti unik, kecocokan ganda, data kosong, nama saat transisi, label lama dan jumlah nol. Bandingkan hasil dua kali eksekusi tanpa menimpa nilai asli.
- [x] 3.3 Simpan keenam rincian pada transaksi POS dan input manual menggunakan identitas produk terverifikasi. Uji varian, tanpa varian, harga khusus, satuan berbeda, label Aneka dan nama masukan yang tidak cocok.
- [x] 3.4 Pertahankan identitas item saat pengajuan, revisi dan penerimaan request beserta satuan dan harga final. Uji perubahan nama master sebelum penerimaan, penolakan versi lama dan batas data publik.
- [x] 3.5 Pertahankan nilai historis pada baris yang digunakan ulang oleh koreksi Owner. Uji dua baris identik, penambahan item, perubahan status dan pembayaran. Cocokkan ID, label, nilai dan centang packing sebelum serta sesudah.

## 4. Konsistensi penulisan dan pembacaan

- [x] 4.1 Terapkan urutan penguncian dan pemeriksaan ulang yang sama untuk penghapusan, perubahan varian, penjualan dan request. Jalankan dua koneksi dengan kedua urutan pemenang. Pastikan tidak ada rincian yatim atau transaksi sebagian.
- [x] 4.2 Selaraskan penulis rujukan cart, tarif dan harga khusus. Uji pembuatan rujukan bersamaan dengan hapus, termasuk ID varian tanpa FK serta dua produk dengan urutan masukan terbalik.
- [x] 4.3 Uji kegagalan transaksi di antara pencatatan rincian, pembayaran awal dan perubahan stok. Verifikasi tidak ada efek sebagian, notifikasi palsu atau pembersihan foto sebelum commit.
- [x] 4.4 Gunakan sumber nilai historis yang sama pada riwayat, detail, status, packing dan laporan. Uji dua nama historis untuk satu ID, harga master berubah, filter sama, penyamaran kontak serta total per transaksi dan per periode.
- [x] 4.5 Perbarui sumber data nota A4, unduhan, struk termal, label dan surat jalan. Bandingkan contoh sebelum dan setelah mutasi katalog. Verifikasi angka, pemisahan varian dan label, format setengah gross serta kolom yang sengaja disembunyikan.

## 5. Regresi dan kesiapan

- [x] 5.1 Buktikan POS-08 dengan dua subtotal Rp8.000 dan Rp36.000 serta total Rp44.000 pada setiap jalur. Uji nota lunas, piutang dan cicilan. Cocokkan pembayaran, saldo dan laporan sebelum serta sesudah operasi.
- [x] 5.2 Uji produksi tanpa penugasan, tugas tanpa setoran dan tugas dengan setoran serta pencairan. Bandingkan relasi pekerjaan, upah, pengeluaran dan packing. Pastikan pengiriman manual tetap dapat diselesaikan.
- [x] 5.3 Jalankan uji akses Phase 0.2, integrasi PostgreSQL, browser, perhitungan lama, TypeScript, lint, build dan validasi OpenSpec ketat. Catat hasil serta batas bukti fisik dan lingkungan yang belum diperiksa.
- [x] 5.4 Simulasikan penghentian pengisian dan pemulihan versi aman menurut [prosedur baseline](../../../../docs/baseline/verifikasi-dan-pemulihan.md). Tinjau diff dan bukti bahwa tidak ada handler lama yang menghapus detail. Pisahkan persetujuan perubahan lingkungan aktif dari pengujian lokal.
