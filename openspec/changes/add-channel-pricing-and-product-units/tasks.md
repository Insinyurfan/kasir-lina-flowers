## 1. Pembanding dan prasyarat

- [ ] 1.1 Baca panduan Next.js lokal yang relevan sesuai AGENTS.md. Petakan [skenario](specs/channel-pricing-and-product-units/spec.md) dan [desain](design.md) ke jalur tulis dan baca. Catat pembanding POS-02, POS-03, POS-04, POS-08 dan MTO-04 sampai MTO-05 di verifikasi.md.
- [ ] 1.2 Jalankan uji akses, histori dan MTO di klaster sintetis sementara. Buktikan pemeriksaan koneksi menolak direktori atau port yang salah sebelum menyentuh skema.
- [ ] 1.3 Pisahkan pembentukan skema sebelum 0.3, setelah 0.3, setelah 1.1 dan setelah 1.2. Uji pembaca lama terhadap contoh pcs, lusin, gross, satuan asing dan produk tanpa harga retail.

## 2. Skema dan integritas

- [ ] 2.1 Tambahkan satuan, aturan harga, versi dan faktor opsional pada rincian transaksi. Validasi skema Prisma serta generate klien dan bandingkan SQL aditif dua kali terhadap ID, stok, patokan dan transaksi sebelumnya.
- [ ] 2.2 Terapkan batas faktor dan nominal, kepemilikan satuan serta varian dan keunikan harga. Uji penolakan duplikat untuk varian kosong maupun terisi, ID silang dan kombinasi tidak sah langsung pada PostgreSQL.
- [ ] 2.3 Perluas proteksi hapus dan edit gabungan. Uji penolakan tanpa kehilangan foto atau rujukan, arsip dan pemulihan konfigurasi produk serta penghapusan aman produk tanpa rujukan.

## 3. Penentuan harga di server

- [ ] 3.1 Terapkan pengecekan satuan dan faktor per produk. Uji 1, 12, 72, 144, faktor bertentangan dan kode tak dikenal. Pastikan pemeriksaan tidak menulis data saat membaca atau mengubah hasil POS lama.
- [ ] 3.2 Terapkan aturan harga sendiri, mengikuti induk, kosong dan nonaktif. Uji contoh tiga warna, perubahan harga induk serta ketiadaan harga retail pada produk yang hanya memiliki patokan grosir.
- [ ] 3.3 Hitung jumlah dan subtotal pcs dari sumber server. Uji 1, 12, 13, 24, 25, 99, 100 dan 7200 pcs, nol, pecahan, negatif, batas Int dan luapan perkalian atau penjumlahan. Bandingkan dengan contoh Rp3.000 per pcs.
- [ ] 3.4 Gabungkan hasil dengan pemeriksaan LEGACY dan MTO. Uji produk arsip, pre-order, tertutup, tersembunyi, varian wajib, ID asing dan perubahan estimasi. Verifikasi pratinjau tidak memesan atau mengubah stok.

## 4. Pengelolaan Owner dan akses

- [ ] 4.1 Tambahkan pembacaan, penyimpanan dan pratinjau khusus Owner. Perbarui matriks akses dan uji 401, 403, masukan terlarang, pemalsuan kanal, perubahan gabungan oleh Admin dan isolasi cache.
- [ ] 4.2 Terapkan kunci, versi dan audit dalam satu transaksi. Uji dua sesi saat pembuatan pertama serta edit bersamaan, konflik 409 dan kegagalan penulisan audit tanpa perubahan sebagian.
- [ ] 4.3 Tambahkan pengaturan produk dan varian serta pratinjau Owner. Uji pada ponsel dan desktop untuk simpan, muat ulang, nonaktifkan, pulihkan draf setelah konflik dan tampilkan alasan belum siap.
- [ ] 4.4 Uji respons katalog, Tamu, cart, kode publik, verifikasi pesanan, pelacakan, galat dan service worker memakai nilai penanda privat. Pastikan belum ada harga baru di jalur publik dan Admin masih bisa menambah varian biasa.

## 5. Histori dan regresi lintas jalur

- [ ] 5.1 Simpan faktor satuan pesan yang terbukti pada rincian penjualan baru dari POS, nota manual dan request. Uji data lama tanpa bukti, koreksi, arsip dan cetak ulang tanpa menghitung ulang dari master.
- [ ] 5.2 Bandingkan konversi gross, setengah gross, lusin dan pcs di POS, cart, nota dan dokumen. Uji Rp69.999 untuk tiga lusin dari Rp280.000 per gross dan tampilan 1½ Gross untuk tiga setengah gross.
- [ ] 5.3 Uji prioritas harga pelanggan per varian dan produk, varian absolut, negosiasi manual, ingat harga, perubahan pelanggan, label A dan B serta reload. Bandingkan subtotal per baris dengan POS-03 dan POS-04.
- [ ] 5.4 Uji penerimaan manual dan transaksi campuran setelah perubahan harga retail. Cocokkan pembayaran, laporan, stok, packing, estimasi MTO dan dokumen lama dengan pembanding. Verifikasi upah serta produksi manual tetap berjalan tanpa aturan baru.

## 6. Pemulihan dan penyelesaian

- [ ] 6.1 Simulasikan penghentian penyuntingan retail dan pemulihan cadangan terisolasi. Cocokkan harga, versi, faktor, FK, indeks, audit serta transaksi setelah waktu cadangan. Dokumentasikan urutan rilis terpisah dari aktivasi.
- [ ] 6.2 Jalankan TypeScript, lint terhadap pembanding, build, pemeriksaan diff, validasi ketat OpenSpec, uji akses, perhitungan, PostgreSQL dan browser. Catat hasil serta batas bukti perangkat di verifikasi.md.
