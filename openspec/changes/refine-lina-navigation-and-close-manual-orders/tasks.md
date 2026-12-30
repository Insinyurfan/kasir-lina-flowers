## 1. Gerbang pesanan baru

- [x] 1.1 Baca panduan Next.js yang relevan di `node_modules/next/dist/docs/` sebelum mengubah rute/layout/API; catat panduan dan keputusan yang dipakai pada catatan verifikasi perubahan ini.
- [x] 1.2 Pisahkan status penutupan manual dari `checkoutEnabled()` pada server dan endpoint status; verifikasi kombinasi manual tutup/checkout mati menghasilkan `publicCutover=true` dan `enabled=false`, termasuk ketika konfigurasi provider belum lengkap.
- [x] 1.3 Tolak hanya tindakan `create` baru di `/api/request-pesanan` saat manual ditutup sebelum operasi tulis/notifikasi; verifikasi POST langsung mendapat `410`, tidak menambah order/notifikasi, sementara `verify`/`track`, revisi lama yang sah, dan tindakan staf tetap bekerja.
- [x] 1.4 Ubah `/` dan `/pesan` agar tombol utama selalu ke `/toko`, aksi produk menuju slug/varian retail bila tersedia, dan kegagalan status/pemetaan tidak membuka lagi formulir manual; verifikasi alur tanpa sesi, status API gagal, dan tautan produk ditarik.
- [x] 1.5 Hapus ajakan manual yang tersisa di etalase, detail, keranjang, dan checkout; verifikasi saat checkout nonaktif setiap halaman menjelaskan pesanan baru belum dapat diselesaikan dan tidak ada tombol bayar aktif.

## 2. Identitas dan navigasi staf

- [x] 2.1 Satukan pembacaan logo/nama serta komponen brand untuk Kasir, Marketplace, dan pemilih area dengan pengganti saat gambar gagal; verifikasi perubahan pengaturan tampak setelah muat ulang tanpa logo terpisah.
- [x] 2.2 Tempatkan header Marketplace pada layout yang membungkus semua anak rute, sediakan Kasir/pilih area/toko publik, dan hapus header beranda yang ganda; verifikasi dari halaman produk, ongkir, dan pembayaran navigasi tetap tersedia pada desktop/ponsel.
- [x] 2.3 Tata ulang beranda Marketplace menjadi kelompok pekerjaan sesuai peran dan pindahkan pratinjau harga panjang ke area produk Owner; verifikasi tautan pengaturan lama tetap dapat dicapai dan Admin tidak melihat kontrol Owner.
- [x] 2.4 Perbarui `/pilih-area` dengan header/logo Lina Flowers, sapaan nama, dua kartu, hover/fokus naik, serta `prefers-reduced-motion`; verifikasi keyboard, ponsel, dan Tamu yang tetap mengikuti hak sebelumnya.
- [x] 2.5 Tambahkan Marketplace tepat sebelum Katalog pada header Kasir desktop dan pintu Marketplace/pilih area di ponsel; verifikasi perjalanan Kasir → Marketplace → Kasir/pilih area memakai sesi yang sama dan fungsi POS/nota tidak berubah.

## 3. Laporan dan header publik

- [x] 3.1 Pindahkan UI Laporan Kanal ke `/toko/dashboard/laporan-kanal`, batasi rute baru untuk Owner pada server, dan jadikan `/laporan-kanal` pengarah bookmark; verifikasi Owner melihat data/filter/CSV yang sama dan Admin/Tamu/anonim tidak membaca nilai laporan lewat UI/API.
- [x] 3.2 Hapus Laporan Kanal dari menu serta ringkasan Kasir dan tampilkan pintunya dalam kelompok Marketplace Owner; verifikasi desktop/ponsel tidak menyisakan dua halaman laporan aktif.
- [x] 3.3 Rapikan header `/` dan `RetailHeader` sesuai tema Lina Flowers: logo dari pengaturan, aksi yang mudah dipindai, Etalase tanpa self-link pada `/toko`, dan keranjang ikon dengan nama aksesibel/badge; verifikasi desktop/ponsel, keyboard, pembaca layar dasar, serta jumlah keranjang berubah sesuai isi.

## 4. Regresi, rilis, dan spesifikasi

- [x] 4.1 Jalankan pemeriksaan TypeScript, build, lint terarah, uji integrasi API, dan uji browser yang mencakup checkout mati, manual tutup, laporan Owner, galeri→retail, serta navigasi staf; catat hasil dan batas pengujian pada catatan verifikasi perubahan ini.
- [ ] 4.2 Periksa konfigurasi gerbang pada target, rilis perubahan dengan manual ditutup dan checkout tetap mati, lalu verifikasi domain Production untuk CTA, API create, pelacakan lama, Kasir, Laporan Kanal, serta tampilan desktop/ponsel; catat hasil deploy tanpa nilai rahasia.
- [x] 4.3 Selesaikan pertentangan aturan cutover pada change aktif sebelumnya, sinkronkan delta yang tidak bertentangan dalam urutan yang aman, lalu validasi OpenSpec akhir; verifikasi spesifikasi utama menyatakan manual ditutup terpisah dari kesiapan checkout dan tidak ada aturan lama yang membuka lagi pesanan baru.
