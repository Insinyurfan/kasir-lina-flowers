## 1. Tetapkan bukti acuan

- [x] 1.1 Buat `docs/baseline/pos-dan-database.md` dengan revisi yang diperiksa, tanggal WIB, tautan master context dan status bukti sesuai design. Pastikan H1, P1 dan S1 tercantum sebagai keputusan pemilik.
- [x] 1.2 Cocokkan inventaris master context dengan revisi yang diperiksa. Catat jumlah model, berkas API dan operasi per metode beserta penjelasan jika berbeda dari acuan 24 model, 40 berkas dan 84 operasi.
- [x] 1.3 Susun peta modul POS, pelanggan, produk, permintaan manual, transaksi, laporan, produksi dan cetak. Pastikan setiap modul menunjuk sumber relatif, aturan yang dipegang dan change terkait bila ada.

## 2. Petakan database dan izin tanpa mutasi

- [x] 2.1 Bandingkan skema Prisma, client lokal yang tersedia, riwayat SQL dan DDL runtime. Catat perbedaan tipe, kunci, indeks, relasi, default dan aturan hapus serta tandai referensi tanpa FK.
- [x] 2.2 Bandingkan metadata aktif hanya jika tersedia melalui akses baca yang sah dan aman. Sertakan tabel hasil perbandingan atau status belum terverifikasi beserta sebab, cakupan dan dampaknya. Pastikan tidak ada baris bisnis, perubahan data atau pelemahan verifikasi koneksi.
- [x] 2.3 Lengkapi matriks rute dan metode dengan cabang akses, pemeriksaan sesi, peran, kepemilikan, kelompok data dan efek tulis. Cocokkan total dengan 1.2 dan tandai selisih terhadap `harden-api-auth` untuk Phase 0.2.

## 3. Dokumentasikan batas operasional pemilik

- [x] 3.1 Telusuri H1 pada arsip, pulihkan, kedua jalur hapus produk, perubahan varian dan penghapusan terkait secara statis. Tampilkan urutan mutasi, relasi terdampak serta lokasi yang dapat merusak histori tanpa menjalankan penghapusan.
- [x] 3.2 Petakan asal nama, variasi, harga, jumlah, satuan dan subtotal dari item hingga laporan, nota dan cetak ulang. Tandai snapshot, pembacaan master dan data yang tidak dapat dibuktikan untuk histori pembelian maupun penjualan.
- [x] 3.3 Dokumentasikan P1 pada jalur manual, tercatat dan campuran. Pastikan tabel membedakan kesiapan fisik, indikator setoran, centang packing, pengiriman dan penyelesaian, serta menandai upah retail ditunda.
- [x] 3.4 Inventarisasi S1 dari input produk hingga katalog, keranjang, POS, request dan transaksi. Cantumkan lokasi baca, validasi, filter, pengurangan dan penulisan serta hasil bila nilai `99999`, nol atau tidak tersedia. Pastikan tidak ada inferensi stok fisik atau kapasitas.

## 4. Siapkan kasus pembanding sintetis

- [x] 4.1 Buat `docs/baseline/kasus-regresi.md` dengan format kasus dari design. Lengkapi POS-01–04 mengenai pencarian, barcode, varian, harga pelanggan, satuan dan keranjang. Verifikasi contoh konversi gross ke lusin serta pemisahan harga retail.
- [x] 4.2 Lengkapi POS-05–07 dengan contoh pembayaran penuh dan sebagian, pelunasan lintas hari WIB, laporan, piutang dan permintaan manual. Tampilkan hitungan kontrol penjualan, uang masuk dan saldo secara terpisah.
- [x] 4.3 Lengkapi POS-08 dan POS-10 untuk barang dengan dan tanpa varian. Sertakan perbandingan H1 per baris, angka laporan, A4, termal 58 mm, label dan surat jalan. Tuliskan penolakan hapus berisiko serta arahan arsip sebagai target 0.3 dan bedakan dari hasil aktual.
- [x] 4.4 Lengkapi POS-09 dan MTO-11 dengan regresi pengrajin lama, produksi manual sepenuhnya dan campuran 6 + 4 pcs. Nyatakan hasil yang diharapkan tanpa penugasan atau upah wajib, termasuk kasus barang belum lengkap dan pencatatan susulan.
- [x] 4.5 Lengkapi MTO-01 untuk nilai stok pengganti dan status manual. Periksa bahwa perbandingan membedakan batas sistem lama dari target Phase 1.1 dan tidak mengubah data.
- [x] 4.6 Verifikasi cakupan `scripts/uji-perhitungan.mts` dan catat hasil uji lokal tanpa DB jika dapat dijalankan secara aman, atau alasan belum diuji. Pisahkan bukti perhitungan dari simulasi, uji browser dan cetak fisik yang belum dijalankan.

## 5. Tinjau kesiapan fase berikutnya

- [x] 5.1 Susun `docs/baseline/verifikasi-dan-pemulihan.md` dengan urutan verifikasi, kriteria berhenti, pemeriksaan cadangan, jalur kembali dan rekonsiliasi transaksi sesudah titik cadangan. Pastikan tidak ada pemulihan atau perubahan lingkungan yang dijalankan.
- [x] 5.2 Hubungkan setiap kesenjangan dengan bukti, risiko, kasus pembanding serta Phase 0.2, 0.3, 1.1 atau 5.2 sesuai roadmap. Pastikan H1, P1 dan S1 dapat ditelusuri dan perhitungan upah retail tidak menjadi prasyarat.
- [x] 5.3 Tinjau ketiga dokumen keluaran, tautan sumber, kelengkapan POS-01–10, MTO-01 dan MTO-11, serta status tiap bukti. Pastikan tidak memuat data pribadi atau rahasia. Periksa selisih Git dari awal apply untuk memastikan pekerjaan ini hanya menyentuh dokumentasi dan pencatatan tugas change ini.
