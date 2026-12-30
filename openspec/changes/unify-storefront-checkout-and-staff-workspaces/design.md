## Context

**Keputusan terbaru (30 Desember 2026):** change `refine-lina-navigation-and-close-manual-orders` mengganti urutan cutover pada bagian desain dan rencana migrasi di bawah. Pengajuan manual publik baru ditutup terpisah dari kesiapan checkout retail; CTA galeri menuju retail walaupun checkout belum aktif. Pernyataan lama yang menunggu provider/pilot sebelum menutup manual tidak lagi menjadi aturan rilis.

Lihat `proposal.md`. Saat ini `/` mengambil produk dari `/api/produk?public=1`, memakai logo dari `/api/pengaturan?tampilan=1`, dan menyimpan keranjang permintaan manual tersendiri. `/toko` memakai katalog, header, warna dan keranjang retail terpisah. `/lacak` meminta nomor transaksi + telepon untuk alur lama, sedangkan `/toko/lacak` meminta kode + bukti rahasia retail. Halaman kasir dan pengaturan retail berbagi `app/layout.tsx` serta daftar menu yang sama.

Pemeriksaan baca saja pada 30 Desember 2026 menemukan 61 produk aktif di galeri, 12 di antaranya bervarian (45 pilihan), semuanya berfoto. Seluruh harga dasarnya dalam satuan gross; empat induk bernilai Rp0 tetapi semua varian pada empat produk itu berharga positif. Belum ada kategori, deskripsi katalog, aturan satuan retail, atau ukuran per pcs untuk produk lama. Production masih menampilkan dua produk `[UJI]`; checkout publik mengembalikan `enabled=false` dan konfigurasi Production belum memuat kredensial tarif, Midtrans, maupun email. Ini adalah kondisi data saat perencanaan, bukan angka permanen untuk implementasi.

## Goals / Non-Goals

**Goals:** satu jalur pembelian retail dari galeri, visual publik yang konsisten, satu pintu pelacakan, checkout bertahap yang menjaga total dan privasi, serta dua area staf tanpa mengubah hasil kerja kasir lama.

**Non-Goals:** menyalin desain atau aset Press Play, mengubah tarif POS atau nota lama, menyatakan harga/berat simulasi sebagai hasil ukur, mengaktifkan transaksi nyata tanpa penyedia dan pilot, membuat pemesanan kurir atau tracking otomatis. Referensi Press Play dipakai untuk pola ringkasan keranjang dan tata letak checkout dua kolom; halaman checkout mereka tidak dapat diverifikasi melalui akses publik tanpa keranjang aktif.

## Decisions

### 1. Pindahkan tombol pesanan, pertahankan galeri dan pesanan lama

`/` tetap mengambil daftar foto lama tanpa harga. Pada cutover ketika pembayaran retail siap, tombol umum “Mau Pesan” menuju `/toko` dan aksi dari kartu/modal menuju slug retail dari ID produk yang sama. Penutupan pengajuan manual baru dilakukan di UI **dan** endpoint pada cutover yang sama. `/orderan`, histori permintaan, dan pemeriksaan manual lama tetap dapat dibaca dengan bukti akses lama; tautan lama tidak kehilangan data. Keranjang manual yang tersimpan tidak diubah menjadi retail secara diam-diam. Alternatif mengalihkan seluruh `/` ke `/toko` ditolak karena pemilik memakai `/` sebagai galeri cepat untuk foto.

### 2. Harga awal retail dibuat sekali dan dapat direvisi

Jalankan pratinjau idempoten atas **produk yang memenuhi aturan tampil di `/` pada saat migrasi**, bukan semua baris `Product` termasuk arsip. Untuk produk tanpa varian ambil `Product.harga`; untuk setiap varian ambil `priceModifier` absolutnya. Konversikan dari gross melalui faktor yang sudah ada (`gross=144`) dengan pembulatan rupiah yang sama seperti utilitas satuan saat ini (`Math.round`). Simpan hasil sebagai aturan harga retail per pcs tersendiri, lengkap dengan asal nilai serta waktu inisialisasi di audit. Tetapkan slug stabil, satuan retail `pcs`, foto yang ada, dan status katalog secara idempoten; tidak ada nilai kategori, deskripsi, atau pengukuran palsu. Jika harga suatu pilihan ternyata tidak positif, tampilkan pengecualian Owner dan jangan beri tombol beli. Harga POS, harga pelanggan, dan transaksi lama tidak ditulis ulang. Alternatif membuat harga retail selalu mengikuti harga gross ditolak karena koreksi Owner kemudian harus independen.

Produk nyata dapat terlihat dan masuk keranjang setelah inisialisasi, sementara tombol bayar Production tetap tertutup sampai Owner meninjau harga dan kesiapan layanan. Hapus dua contoh `[UJI]` melalui cleanup yang sudah ada setelah memastikan tidak ada rujukan; kegagalan cleanup menghentikan cutover, bukan menghapus data paksa.

### 3. Pisahkan kesiapan tampil dari kesiapan kutip ongkir

Ubah pemeriksaan katalog agar nama, slug, foto dan harga retail sah cukup untuk tampil/masuk keranjang. Berat/dimensi per pcs tetap dapat diisi dan dipakai jika diketahui, tetapi tidak lagi memblokir etalase. Untuk kutipan, sediakan profil paket **yang disetujui Owner** dengan kapasitas pcs, berat paket konservatif termasuk isi, ukuran luar, cakupan produk dan versi; aturan khusus produk/varian didahulukan. Barang yang tak cocok dengan profil standar (khususnya produk tulip) harus dikecualikan dan diberi profil sendiri sebelum bisa checkout. Tidak ada nilai berat/ukuran default yang dibuat oleh migrasi. Alternatif mengasumsikan setiap pcs 100 g atau semua pesanan 1 kg ditolak: keduanya tidak membuktikan ukuran luar maupun cakupan kurir, dan penggandaan ongkir tidak memperbaiki permintaan tarif dengan paket yang salah.

### 4. Kutip tarif resmi, tagih satu angka 2×, simpan komponennya

Adapter tarif yang sudah ada tetap meminta tarif per paket dari penyedia terkonfigurasi. Setelah layanan sah untuk semua paket, kebijakan Owner berversi menetapkan tambahan bawaan 100% dari tarif dasar; pembeli hanya melihat angka “Biaya kirim” untuk pilihan layanan (contoh tarif dasar Rp10.000 → biaya kirim Rp20.000). Server menghitungnya dengan bilangan rupiah bulat aman dan menerapkan kebijakan satu kali saja. Simpan tarif dasar, tambahan, biaya kirim pembeli dan versi pada snapshot order; voucher ongkir membatasi biaya kirim pembeli. Rekonsiliasi staf membandingkan biaya aktual dengan tarif dasar kurir, sementara tambahan pelanggan ditampilkan terpisah dalam laporan internal. Biaya packing tetap komponen lain. Bila provider, asal, profil, atau rute belum siap, tidak ada harga kirim dan tidak ada pembayaran. Alternatif tarif tetap atau “dua kali tarif” tanpa kutipan resmi ditolak karena tidak memenuhi permintaan harga menurut alamat.

### 5. Keranjang ringkas, checkout menyelesaikan data secara berurutan

Keranjang memakai penyimpanan dan pemeriksaan harga retail yang sudah ada; hapus `RetailShippingDestinationForm` dari keranjang, pertahankan baris foto/varian/harga, kontrol −/+, hapus, subtotal dan keterangan biaya lain dihitung nanti. Checkout menjadi halaman dua kolom desktop dan tersusun pada ponsel: kiri kontak → pengiriman → metode → pembayaran → billing; kanan daftar barang, voucher, subtotal, diskon, packing, biaya kirim dan total. Header memakai logo dari sumber pengaturan yang sama dengan `/`, latar visual bertema Lina Flowers, tautan kembali dan ikon keranjang. `Country/Region` menampilkan Indonesia saja; provinsi dipilih dari daftar terversi, kota dan kode pos divalidasi, kecamatan dapat diminta untuk kecocokan cakupan. Alamat dan kode pos cukup untuk mencoba layanan reguler; koordinat tujuan diminta saat memilih layanan instan. Alamat berbeda untuk billing divalidasi dan disimpan di snapshot tanpa mengubah rute pengiriman.

Centang “Save this information for next time” bersifat opt-in. Hanya kontak dan alamat yang boleh disimpan pada browser yang sama, dengan kedaluwarsa 30 hari dan aksi hapus; pin, token akses order, serta data pembayaran tidak disimpan. Data itu tetap diperiksa ulang di server setiap checkout. Alternatif menyimpan semua isian secara permanen ditolak karena perangkat bersama dapat membuka data pelanggan lain.

### 6. “Pay now” melanjutkan satu order ke Midtrans

Saat gate, alamat, layanan, voucher, packing, email, dan Midtrans siap, server melakukan pratinjau dan validasi ulang, lalu memakai kunci idempoten untuk membuat satu `OnlineOrder` dan satu percobaan Snap. Respons mengarahkan pelanggan ke halaman resmi Midtrans. Akses order diserahkan melalui mekanisme bukti tamu yang ada dan email outbox yang sudah aktif; kegagalan memulai Snap memberi jalur melanjutkan order yang sama melalui pelacakan tanpa membuat tagihan kedua. Status lunas tetap hanya dari verifikasi provider, bukan redirect browser. Migrasi menambah snapshot nama depan/belakang, billing, tarif dasar, tambahan dan versi; order lama tetap terbaca dengan nilai belum dicatat. Alternatif membuat form kartu sendiri ditolak karena integrasi Midtrans yang sudah ada memakai Snap.

### 7. Satu halaman pelacakan, dua pemeriksaan akses

`/lacak` menjadi pintu tunggal dengan pilihan jenis kode yang mudah dimengerti. Permintaan manual lama memakai kode/nomor transaksi + telepon; retail memakai kode + bukti rahasia aktif. Hasil disajikan dalam komponen status bersama dengan label pembayaran, produksi, packing, pickup dan pengiriman sesuai data yang benar-benar dicatat. `/toko/lacak` mengalihkan ke `/lacak`; `/orderan` lama tetap menangani akses order manual yang sudah ada sampai selesai. Resi dan tautan kurir tampil hanya setelah dicatat staf. Alternatif memakai kode saja ditolak karena memungkinkan pembukaan rincian pelanggan lain.

### 8. Dua area staf memakai sesi dan API yang sama

Login yang berhasil masuk ke pemilih area. `/kasir/dashboard` memakai fungsi dashboard POS lama, `/toko/dashboard` menjadi beranda pengaturan dan operasi retail. Navigasi kasir berisi POS, nota, histori, pelanggan dan pekerjaan lama; navigasi Marketplace berisi pengaturan katalog/harga, kemasan/asal, order, pembayaran, voucher, produksi, pengiriman, email, refund dan laporan sesuai peran. Rute internal lama tetap menjadi alias atau pengalihan untuk bookmark. Komponen pengaturan retail yang kini tercampur di halaman Produk dipindah ke area Marketplace tanpa membuat salinan Product/Transaction. **Penting:** pemeriksaan `pathname.startsWith('/toko')` saat ini menggolongkan seluruh subrute sebagai publik; `/toko/dashboard` dan anaknya harus dikecualikan terlebih dahulu, lalu dijaga dengan sesi/peran server dan API yang sudah ada. Tampilan menu klien saja tidak cukup sebagai kontrol akses. Akun Tamu tidak mendapat hak baru. Alternatif memindahkan seluruh POS ke URL baru sekaligus ditolak karena terlalu banyak tautan/nota lama dan tidak diperlukan untuk pemisahan kerja.

## Risks / Trade-offs

- **[Harga gross awal tidak sama dengan harga eceran resmi]** → tampilkan sumber konversi di Owner, beri ruang koreksi, tahan pembayaran Production sampai Owner menyetujui harga dan uji pilot; jangan sinkronkan kembali dari POS.
- **[Profil paket standar terlalu ringan/kecil untuk barang tertentu]** → Owner mengukur profil nyata, batasi cakupan dan kapasitas, tandai pengecualian tulip; tidak ada tarif untuk pilihan tanpa profil cocok.
- **[Tambahan 100% menaikkan ongkir pelanggan]** → tampilkan satu angka final sebelum setuju, simpan komponen internal untuk audit dan laporan, buat kebijakan Owner berversi yang dapat disesuaikan.
- **[Perpindahan jalur manual memutus pesanan tertunda]** → audit pengajuan aktif, pertahankan akses lacak/ubah yang masih perlu sampai selesai, uji bookmark dan API lama; hanya pembuatan baru yang ditutup saat cutover.
- **[Rute `/toko/dashboard` terdeteksi publik oleh shell lama]** → uji akses anonim/Owner/Admin/Tamu langsung pada setiap rute dan API, cek server guard sebelum data dirender.
- **[Pay now gagal di tengah proses]** → idempotensi order/pembayaran, status menunggu yang jelas, email bukti akses dan rekonsiliasi; tidak pernah menyatakan lunas dari browser.
- **[Kutipan provider berbiaya atau berubah]** → kuota/rate limit yang sudah ada tetap berlaku, kutip ulang sebelum tagihan, tampilkan kegagalan tanpa angka fallback.

## Migration Plan

1. Buat cadangan database dan inventaris pesanan manual aktif, produk galeri, harga gross/varian, serta variabel Production. Rehearsal skema baru, inisialisasi harga/slug dan rollback pada salinan database.
2. Rilis kompatibilitas lebih dahulu: komponen brand bersama, profil paket, snapshot billing/ongkir, pemilih area, rute terlindungi dan checkout baru tetap dengan gate transaksi mati. Periksa POS/nota, pelacakan manual, API dan browser desktop/ponsel.
3. Jalankan pratinjau inisialisasi 61 produk aktual; periksa pengecualian dan harga hasil konversi. Seed secara idempoten setelah cadangan terverifikasi; periksa galeri dan etalase. Tarik dua produk `[UJI]` dengan skrip aman. Selama checkout belum siap, alur manual baru tetap tersedia agar pembeli tidak kehilangan jalur pemesanan.
4. Owner mengisi profil paket standar/khusus, asal, kebijakan biaya, serta meninjau harga. Siapkan kredensial layanan tarif, Midtrans dan email untuk sandbox; uji tarif reguler/instan pada alamat nyata, webhook, pembayaran, kegagalan, refund dan resi manual. Aktifkan gate Production hanya setelah pilot disetujui dan pemantauan siap, lalu pada cutover yang sama arahkan CTA galeri ke retail serta tutup pengajuan manual publik baru.
5. Jika kode bermasalah, kembalikan deployment sebelumnya dan matikan gate terlebih dahulu. Bila kembali ke kode yang belum mengisolasi produk uji/retail, hentikan publikasi retail sebelum rollback agar galeri manual tidak menampilkan contoh. Skema aditif dan snapshot order dipertahankan untuk histori; jangan menghapus order atau transaksi untuk rollback.

## Open Questions

- Angka berat/ukuran, kapasitas dan cakupan profil paket standar serta pengecualian tulip akan diisi Owner dari kemasan fisik sebelum tarif nyata diaktifkan.
- Akun dan kredensial Biteship, Midtrans, serta layanan email Production harus disediakan dan diuji terpisah; ketiadaannya tidak mengubah desain checkout, tetapi menunda aktivasi pembayaran nyata.
