# Verifikasi Phase 1.2

Pembanding lokal dc04ef2. Panduan Next.js lokal Route Handlers serta Server and Client Components diperiksa sebelum penulisan kode. Uji awal lulus untuk 84 operasi, 248 penolakan, 232 pemeriksaan integrasi dan rangkaian histori serta MTO. Kontrol negatif direktori dan port menolak klaster yang salah sebelum perubahan skema.

| Acuan | Jalur dan pembanding sebelum Apply |
|---|---|
| POS-02 | lib/satuan, POS dan nota. Rp216.000 per gross menghasilkan Rp1.500 per pcs, Rp18.000 per lusin dan Rp108.000 per setengah gross. Rp280.000 per gross dibulatkan sebelum dikali tiga lusin menjadi Rp69.999. |
| POS-03 | Harga khusus varian pelanggan, harga pelanggan tingkat produk, harga varian absolut dan harga dasar. API harga pelanggan dapat membersihkan patokan varian. Transaksi dapat menyimpan patokan di tingkat produk. |
| POS-04 | Cart membedakan produk, varian, satuan dan label. A dan B bertahan setelah reload. |
| POS-08 | API transaksi, laporan dan cetak mempertahankan Alfa Rp8.000 dan Beta Rp36.000. |
| MTO-04 | Katalog publik dan Tamu dibatasi. Belum ada sumber harga retail. Request lama mengandalkan konfirmasi staf. Publikasi kanal mengikuti Phase 1.3. |
| MTO-05 | Katalog dan cart MTO mempertahankan jumlah hingga contoh 7.200 pcs tanpa perubahan harga otomatis. |

## Hasil Apply pada data sintetis

| Pemeriksaan | Hasil |
|---|---|
| Skema bertahap | Tahap lama, histori 0.3, MTO 1.1 dan harga 1.2 dipisahkan. Skrip SQL 1.2 dijalankan dua kali. ID, stok 0 dan 99999, harga lama, satuan asing dan subtotal nota pembanding tetap. Produk tanpa pengaturan retail tidak memperoleh harga eceran otomatis. |
| Harga dan satuan | Harga produk Rp3.000 per pcs menghasilkan Rp36.000 untuk 12 pcs dan Rp21.600.000 untuk 7.200 pcs. Harga varian sendiri, pewarisan eksplisit, aturan kosong dan nonaktif diuji. Faktor 1, 12, 72 dan 144 divalidasi. Kode asing ditandai tanpa ditebak menjadi pcs. Masukan tidak sah dan subtotal melebihi Int ditolak. |
| Akses dan integritas | Matriks mencakup 87 operasi dengan 260 penolakan awal. Endpoint baru hanya bisa dipakai Owner. Katalog publik, Tamu, cart, verifikasi dan pelacakan pesanan manual diperiksa memakai harga privat penanda. Perubahan gabungan yang menyisipkan aturan retail ditolak. Basis data menolak duplikat harga dan satuan, faktor tidak sah serta varian salah induk. Penghapusan produk atau varian yang dirujuk harga ditolak dan diarahkan ke arsip. |
| Persaingan dan audit | Dua sesi menyimpan dari versi sama dengan hasil 200 lalu 409. Kegagalan audit membatalkan transaksi. Audit menyimpan aktor dari sesi. Perubahan harga induk hanya diperoleh varian yang memilih mengikuti induk. |
| Kasir dan histori | Pembanding Rp216.000 per gross menghasilkan Rp1.500 per pcs, Rp18.000 per lusin dan Rp108.000 per setengah gross. Tiga lusin dari Rp280.000 per gross menghasilkan Rp69.999. Tiga setengah gross tampil sebagai 1½ Gross. Harga pelanggan produk dan varian, label terpisah, ingat harga Rp4.100 serta muat ulang diuji di browser. Faktor yang diketahui disalin ke baris penjualan baru, sedangkan yang tidak terbukti tetap kosong. Koreksi, cetak ulang, pembayaran, packing, upah dan produksi manual mengikuti pengujian regresi. |
| Pemulihan | Sesudah cadangan T0, uji menahan penyimpanan harga dengan constraint sementara dan memastikan perubahan aturan, faktor, versi serta audit dibatalkan bersama. Salinan PostgreSQL hasil pemulihan cocok dengan T0 untuk harga, satuan, audit, produk, variasi, permintaan, cart, transaksi, pembayaran, pekerjaan, FK, indeks dan laporan. Selisih sesudah T0 teridentifikasi tepat satu transaksi. |

## Urutan penerapan

Verifikasi target dan cadangan menurut [prosedur pemulihan](../../../../docs/baseline/verifikasi-dan-pemulihan.md). Skema histori 0.3 harus berlaku sebelum MTO 1.1, kemudian baru [skema retail](../../../../prisma/scripts/harga-retail.sql). Rilis kode dan pengisian harga oleh Owner dilakukan terpisah. Pengisian harga tidak menerbitkan produk. Pemilihan kanal ada di Phase 1.3. Jika ada selisih, tahan penyuntingan baru dan cocokkan transaksi sejak cadangan sebelum memulihkan data. Pengujian ini tidak mengubah basis data produksi.

## Pemeriksaan akhir

- Pemeriksaan TypeScript tanpa emisi, ESLint pada sumber yang diubah, 87 operasi akses, 260 penolakan awal, serta 21 uji perhitungan lama lulus.
- Skema Prisma valid. Build Next.js 16.2.4 selesai dan memuat dua rute harga retail. Build masih mengeluarkan peringatan Node tentang `module.register()` serta penelusuran berkas Prisma oleh Turbopack.
- Uji integrasi PostgreSQL 18 sementara menghasilkan 512 pemeriksaan status dan 85 operasi berhasil. Uji browser Chromium memakai layar 390 × 844 dan 1440 × 900. Pengaturan Owner, konflik dua sesi, pemulihan draf, harga khusus pelanggan, dokumen, pesanan manual, Tamu, MTO dan histori lulus. Kamera, printer fisik dan cache service worker pada perangkat nyata belum diperiksa.
- Validasi OpenSpec ketat terhadap perubahan dan tiga spesifikasi utama lulus. Pemeriksaan diff tidak menemukan kesalahan whitespace. Pengujian build menggunakan URL basis data lokal yang tidak dapat terhubung. Pengujian integrasi membuat klaster PostgreSQL terisolasi dengan kredensial acak.
