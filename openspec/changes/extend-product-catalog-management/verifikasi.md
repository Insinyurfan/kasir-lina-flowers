# Verifikasi Phase 1.3

## Pembanding T0

Commit pembanding `762ae1c`. Panduan Next.js lokal yang dibaca: `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`, khususnya konvensi `route.ts` dan perilaku cache GET. Sebelum perubahan, `node scripts/uji-akses.cjs` lulus dengan 87 operasi dan 260 penolakan; `node scripts/uji-integrasi-akses.cjs` lulus dengan 512 pemeriksaan, 85 operasi berhasil, PostgreSQL sementara, dan pemulihan T0.

Pembanding source: `Product` mempunyai nama, harga grosir, satuan, stok, MTO, arsip, `gambar` dan `gambarTambahan`; `ProductVariant` mempunyai nama, harga grosir pilihan, foto serta status MTO. Harga retail ada di `ProductUnit` dan `ProductPrice` dengan konfirmasi satuan dan versi tersendiri. `/api/produk?public=1` adalah katalog permintaan manual tanpa harga; `?tamu=1` untuk Tamu internal; GET biasa untuk Owner/Admin. `/api/cart` menyimpan cart kasir; `/api/transaksi` membuat dan mengoreksi nota; `/api/request-pesanan` menerima request. `TransactionItem` menyimpan snapshot nama, varian, satuan dan harga; koreksi, packing, laporan dan cetak ulang sudah diperiksa suite histori. `Kelompok` adalah kelompok pengrajin.

## Skema aditif

`prisma/scripts/katalog-retail.sql` diterapkan hanya dalam klaster PostgreSQL sekali pakai sesudah skrip histori, MTO dan harga retail. Skrip dijalankan dua kali untuk menguji pengulangan. Suite membandingkan baris master lama, varian, nota, stok, harga, foto dan jumlah FK, lalu memeriksa `posEnabled=true`, `retailEnabled=false`, `retailPublished=false`, versi nol serta semua data katalog dan ukuran kosong. Data 0 dan 99999 tetap dibaca sebagai stok lama, bukan ukuran atau kesiapan retail.

## Implementasi dan uji perilaku

| Area | Bukti klaster sementara |
|---|---|
| Kategori | Nama unik tanpa membedakan besar huruf, slug unik, edit versi, penonaktifan dan pengaktifan, penolakan hapus saat dirujuk produk. `CatalogCategory` tidak memakai `Kelompok` pengrajin. |
| Identitas | Produk tanpa kategori tetap terbaca tetapi belum siap. Slug unik, dikunci setelah terbit pertama, dan tetap sama saat nama produk berubah. Deskripsi, kategori, foto serta galeri lama tetap tersimpan. |
| Pengukuran | Gram bulat dan milimeter bulat disimpan; formulir menerima cm dengan satu desimal. Empat kolom harus seluruhnya ada atau seluruhnya kosong. Varian Biru memakai pengukuran khusus dan Merah mewarisi seluruhnya. Nilai nol, negatif, pecahan, terlalu besar serta set parsial ditolak oleh API dan pembatas SQL. Tidak ada berat contoh pada produk lama. |
| Foto | Foto utama, galeri, dan foto varian tidak berubah saat simpan katalog. URL foto tidak sah ditolak tanpa mutasi. Foto tak terpakai dibersihkan sesudah commit, sementara foto yang masih dipakai varian lain dipertahankan. Penghapusan foto varian yang sudah terbit langsung mengeluarkannya dari katalog retail. |
| Kesiapan | Alasan per varian mencakup kategori, slug, deskripsi, foto, pengukuran, satuan, harga, arsip dan status. GET tidak membuat harga maupun audit. Harga dari aturan Phase 1.2, status dan estimasi dari Phase 1.1. Tersedia, pre-order, sementara tidak tersedia, tersembunyi, varian tersembunyi, arsip, harga mati, foto kosong dan ukuran kosong diuji. Tidak ada ambang konfirmasi berbasis pcs. |
| Publikasi | Produk lama POS aktif dan retail mati. Biru dapat terbit saat Merah belum siap. Merah menyusul setelah siap, varian baru Admin tetap belum terbit, dan penarikan harga, varian, produk atau kategori berefek pada pembacaan berikutnya. |
| Konsistensi | Dua penulis katalog serentak menghasilkan 200 dan 409. Versi lama, slug ganda, ID salah dan kolom tak diizinkan ditolak. Kegagalan audit menggulung kembali produk, varian dan versi. Penolakan foto tak sah tidak menimpa foto lama. |
| Akses | Matriks berisi 94 operasi. Uji tanpa sesi, peran asing, Admin dan Tamu menolak operasi Owner sebelum data bisnis disentuh. Penyisipan kolom katalog ke endpoint produk atau varian lama ditolak, termasuk untuk Owner yang harus memakai endpoint khusus. |
| Privasi | `/api/katalog-retail` memakai daftar kolom eksplisit dan `Cache-Control: no-store`. Hanya produk serta varian terbit dan siap yang keluar. Uji respons dan galat tidak membawa harga grosir, stok numerik, patokan pelanggan, tarif pengrajin, baris tersembunyi atau arsip. API manual dan Tamu tetap berbeda. |
| POS dan histori | Pencarian POS, cart baru, transaksi baru dan penerimaan request menolak produk dengan `posEnabled=false`. Cart lama ditandai usang tetapi baris lain tetap ada, termasuk produk LEGACY yang stoknya menjadi nol. Permintaan manual masih dapat diajukan. Koreksi nota yang mempertahankan baris, packing, pembayaran, laporan, nota A4, struk termal, surat jalan, POS-08, POS-10 serta produksi manual tanpa pengrajin tetap diuji. |

## Pemulihan T0 dan urutan rilis

Suite membuat `pg_dump` dari klaster sementara setelah data katalog, harga dan penjualan tersedia. Simulasi penghentian penerbitan melalui pembatas tabel menolak mutasi katalog tanpa mengubah data atau pembaca publik. Pemulihan ke database kedua dibandingkan per baris untuk produk, varian, kategori, pengukuran, kanal, harga, audit, galeri, cart, request, penjualan, pembayaran, FK, indeks, produksi dan laporan. Transaksi yang ditambahkan sesudah T0 diidentifikasi untuk rekonsiliasi. Tidak ada database live yang diubah.

Urutan rilis jika kelak disetujui: cadangkan dan catat T0; terapkan `histori-penjualan.sql`, `mto.sql`, `harga-retail.sql`, lalu `katalog-retail.sql` pada database tujuan; periksa default POS aktif, retail mati dan ukuran kosong; rilis aplikasi dengan pembaca dan pengelolaan baru; Owner mengisi kategori, foto, harga, berat serta dimensi nyata; terbitkan produk pilihan satu per satu. Jika penerbitan harus dihentikan, tutup izin retail, pertahankan skema untuk pembaca histori, lalu rekonsiliasi transaksi sejak T0 sebelum pemulihan.

## Hasil perintah

| Pemeriksaan | Hasil |
|---|---|
| `node scripts/uji-akses.cjs` | Lulus: 94 operasi sesuai matriks, 284 penolakan tanpa akses bisnis, service worker. |
| `node scripts/uji-integrasi-akses.cjs` | Lulus: 632 pemeriksaan status, 92 operasi berhasil pada PostgreSQL sekali pakai, termasuk migrasi dua kali dan pemulihan T0. |
| `node scripts/uji-integrasi-akses.cjs --browser` | Lulus pada Chromium terisolasi untuk desktop 1440 px dan ponsel 390 px. Form katalog menyimpan, memuat ulang, menampilkan alasan foto hilang, pengukuran dan publikasi varian. Uji lama MTO, harga, cart, struk dan surat jalan juga lulus. |
| `tsc --noEmit --incremental false`, `next build`, `openspec validate ... --strict` | Lulus. Build memakai URL database lokal tak valid agar tidak terhubung ke produksi. |
| ESLint | Seluruh repo gagal pada 814 galat dan 1.944 peringatan, terutama kode Prisma hasil generate serta sumber lama. ESLint terarah pada file baru Phase 1.3 lulus. Pada seluruh berkas sumber yang disentuh, hanya ada satu peringatan `<img>` di `ManualTransactionModal.tsx` yang juga ada pada commit pembanding. |
| `git diff --check` | Berkas sumber selain `lib/generated/prisma` bersih. Keluaran Prisma menambahkan whitespace dokumentasi hasil generate, yang tidak diedit manual. |

## Batas bukti

Pengujian browser menggunakan Chromium desktop dengan viewport ponsel dan desktop. Tidak ada uji perangkat fisik atau layanan penyimpanan foto live. Foto uji memakai URL sintetis dan pembersihan media disimulasikan; URL toko tetap membutuhkan unggahan nyata. Skema belum diterapkan pada database produksi dan belum ada produk toko yang diterbitkan. Berat dan dimensi tetap perlu diukur oleh Owner. Checkout berbayar, ongkir, volumetrik, kemasan dan pembayaran online berada pada fase selanjutnya.
