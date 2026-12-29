## 1. Dasar rute dan data publik

- [x] 1.1 Baca panduan Next.js 16 lokal yang relevan di `node_modules/next/dist/docs/` untuk rute App Router dan data client; verifikasi pendekatan halaman `/toko` serta `/toko/p/[slug]` sesuai API versi terpasang.
- [x] 1.2 Daftarkan `/toko` dan turunannya sebagai rute publik pada layout bersama dan siapkan navigasi retail terpisah; verifikasi kunjungan anonim langsung serta refresh tidak menuju `/login` dan menu staf tidak muncul.
- [x] 1.3 Buat pembaca dan tipe respons `GET /api/katalog-retail` untuk etalase serta detail dengan penanganan payload/galat yang aman; verifikasi data retail berhasil dibaca, sedangkan galat tidak memakai harga, stok, atau data dari API internal sebagai cadangan.

## 2. Etalase dan penemuan produk

- [x] 2.1 Bangun `/toko` responsif dengan merek, pengantar MTO, tautan manual/grosir yang jelas, kartu foto, kategori, harga per pcs, status serta estimasi yang relevan; verifikasi kartu berasal hanya dari produk retail terbit dan tidak menampilkan stok numerik atau harga grosir.
- [x] 2.2 Tambahkan pencarian nama/deskripsi, filter kategori dan ketersediaan, serta urutan terbaru/nama/harga dengan harga awal varian dan pemecah seri stabil; verifikasi gabungan kriteria, produk sementara tidak tersedia, dan harga “Mulai dari” pada data contoh.
- [x] 2.3 Gunakan pemuatan kartu bertahap setelah kriteria diterapkan dan atur ulang batas saat kriteria berubah; verifikasi daftar panjang dapat dibuka sampai akhir tanpa duplikasi termasuk ketika dua pencarian menghasilkan jumlah sama.
- [x] 2.4 Bedakan keadaan memuat, katalog kosong, filter tanpa hasil, dan gagal memuat dengan aksi coba lagi; verifikasi setiap keadaan tampil sesuai respons API tanpa produk contoh atau harga tebakan.

## 3. Detail produk

- [x] 3.1 Bangun `/toko/p/[slug]` yang hanya membaca produk terbit dari sumber retail dan menyediakan jalan kembali bila slug tidak ada atau ditarik; verifikasi tautan langsung, refresh, slug salah, dan produk tersembunyi tidak mengungkap detail.
- [x] 3.2 Hubungkan galeri lama melalui adapter foto retail dan pilihan varian; verifikasi foto induk/tambahan, foto khusus varian, navigasi sentuh, zoom, dan fallback tanpa foto pada ukuran ponsel serta desktop.
- [x] 3.3 Tampilkan deskripsi, harga pilihan `/pcs`, status, dan rentang hari kalender produksi yang mengikuti pilihan; verifikasi pilihan tersedia, sementara tidak tersedia, pre-order, serta produk tanpa varian menampilkan informasi yang benar tanpa klaim waktu pengiriman.
- [x] 3.4 Jelaskan tahap checkout dan ongkir retail yang belum aktif tanpa tombol beli/bayar palsu; verifikasi pelanggan tidak dapat masuk ke alur pembayaran belum tersedia dari etalase atau detail.

## 4. Kompatibilitas dan pemeriksaan akhir

- [x] 4.1 Periksa perlakuan navigasi `/toko` pada service worker dan pemuatan ulang harga/status dari API tanpa cache bisnis; verifikasi pembukaan ulang setelah produk ditarik tidak menyajikan harga atau status lama sebagai data terkini.
- [x] 4.2 Jalankan lint, build, dan pemeriksaan perilaku yang relevan untuk filter, harga varian, akses anonim, serta galat; verifikasi semuanya lulus dan catat hasilnya.
- [x] 4.3 Uji manual alur `/` lama, keranjang/permintaan manual, tautan pelacakan, dan etalase baru pada ponsel serta desktop; verifikasi tidak ada pencampuran keranjang atau regresi navigasi lalu catat hasil dan batasan rilis.

Pemeriksaan browser yang dahulu ditunda kemudian dijalankan pada PostgreSQL sementara dengan Chrome desktop dan emulasi ponsel. Tugas 2.1, 3.2, 3.3, dan 4.3 selesai dengan fixture retail sintetis tanpa penerbitan produk ke database aktif. Lihat `verifikasi.md` untuk cakupan dan batasnya.
