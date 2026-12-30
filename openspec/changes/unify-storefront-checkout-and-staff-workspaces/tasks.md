## 1. Baseline dan perubahan data

- [x] 1.1 Catat baseline produk galeri, harga gross/varian, order manual aktif, transaksi/nota POS, serta gate Production; verifikasi laporan inventaris hanya baca dan tidak memuat rahasia.
- [x] 1.2 Siapkan migrasi aditif untuk profil paket, kebijakan tambahan ongkir, snapshot billing dan komponen ongkir; verifikasi migrasi dua kali pada database sementara dan pembacaan order lama.
- [x] 1.3 Siapkan cadangan serta rehearsal migrasi/rollback pada salinan database sebelum target; verifikasi jumlah Product, OrderRequest, Transaction, Payment, dan OnlineOrder identik sebelum dan sesudah rehearsal.

## 2. Katalog dan harga awal

- [x] 2.1 Buat konversi harga awal gross ke pcs dengan pembulatan rupiah serta sumber harga varian absolut; verifikasi contoh 144 pcs, empat induk Rp0 bervarian, nilai ekstrem, dan rerun idempoten.
- [x] 2.2 Buat pratinjau Owner atas daftar produk galeri dan harga hasil konversi beserta pengecualian; verifikasi perubahan harga retail setelah pratinjau tidak mengubah harga POS atau nota.
- [x] 2.3 Buat inisialisasi idempoten slug, satuan pcs, harga retail dan publikasi produk galeri yang sah tanpa deskripsi/ukuran buatan; verifikasi pada salinan DB bahwa tiap produk/varian aktif muncul sekali dan produk arsip tidak ikut.
- [x] 2.4 Pisahkan kesiapan tampil/keranjang dari kesiapan paket/checkout dalam domain dan API katalog; verifikasi produk tanpa ukuran per pcs dapat tampil tetapi checkout ditahan saat tidak ada profil paket cocok.
- [x] 2.5 Sediakan pengelolaan harga, foto, pilihan dan status publikasi retail di area Marketplace; verifikasi Owner dapat mengubah harga per pcs tanpa memengaruhi data POS serta peran lain mengikuti hak lama.

## 3. Identitas publik dan perpindahan alur

- [x] 3.1 Gunakan sumber logo, nama, font, warna, latar dan pola header galeri utama pada seluruh halaman retail; verifikasi perbandingan visual desktop/ponsel serta logo baru tampil setelah pengaturan diubah.
- [x] 3.2 Jadikan `/` galeri foto tanpa harga dengan tombol umum ke `/toko` dan aksi produk ke slug retail sesuai ID/varian; verifikasi tautan tiap produk galeri aktif serta fungsi lihat foto tetap bekerja.
- [x] 3.3 Tutup pembuatan permintaan manual baru di UI dan endpoint setelah jalur retail siap, sambil mempertahankan pembacaan/penanganan pesanan lama; verifikasi permintaan baru ditolak dan order manual lama masih terlacak tanpa perubahan.
- [x] 3.4 Satukan pelacakan di `/lacak` dengan mode manual lama dan retail berotorisasi berbeda, lalu arahkan `/toko/lacak` ke sana; verifikasi kode saja tidak membuka rincian, status proses sah, dan resi hanya tampil sesudah dicatat.

## 4. Keranjang dan formulir checkout

- [x] 4.1 Hapus formulir alamat/ongkir dari keranjang retail dan rapikan baris foto, pilihan, harga per pcs, kontrol −/+/hapus serta subtotal sementara; verifikasi diskon/packing/ongkir belum dihitung di keranjang dan data lama di browser tidak dipercaya.
- [x] 4.2 Bangun checkout dua kolom desktop serta tumpukan ponsel dengan header berlogo dan ringkasan barang/voucher/biaya; verifikasi semua bagian dapat digunakan pada desktop dan ponsel tanpa overflow.
- [x] 4.3 Tambahkan email, nama depan/belakang, Indonesia saja, alamat, apartemen opsional, kota, provinsi pilihan, kode pos, telepon dan validasi server; verifikasi isian tidak sah ditolak dengan alasan yang dapat diperbaiki.
- [x] 4.4 Tambahkan pilihan billing sama/berbeda beserta validasi alamat kedua; verifikasi billing berbeda tersimpan tanpa mengubah tarif berdasarkan alamat kirim.
- [x] 4.5 Tambahkan penyimpanan kontak/alamat berbasis centang dengan kedaluwarsa 30 hari dan hapus, tanpa pin/token/pembayaran; verifikasi data tidak disimpan saat kotak kosong dan dapat dibersihkan oleh pengguna.

## 5. Tarif, paket dan total

- [x] 5.1 Sediakan profil paket standar dan pengecualian/aturan khusus yang diatur Owner dengan kapasitas, berat/ukuran luar, cakupan, versi dan audit; verifikasi profil kosong/tidak cocok tidak menghasilkan penawaran serta tulip dapat memerlukan aturan khusus.
- [x] 5.2 Gunakan profil paket aktif ketika ukuran per pcs kosong tanpa mengklaim hasil ukur produk; verifikasi alokasi semua pcs tepat sekali, batas kapasitas, versi, dan penolakan rencana berlebih.
- [x] 5.3 Pindahkan pemanggilan penawaran ongkir ke checkout setelah alamat sah; verifikasi reguler dapat memakai rute sah tanpa pin dan instan meminta titik tujuan yang sah.
- [x] 5.4 Terapkan kebijakan tambahan ongkir bawaan 100% sekali dari tarif kurir sah; verifikasi tarif Rp10.000 menjadi satu angka Rp20.000 bagi pembeli, komponen internal tersimpan, dan provider gagal tidak menghasilkan tarif.
- [x] 5.5 Periksa ulang harga, voucher, packing, profil paket, tarif dan total sebelum submit; verifikasi perubahan nilai meminta persetujuan ulang tanpa order atau tagihan ganda.
- [x] 5.6 Sesuaikan rekonsiliasi dan laporan staf untuk tarif dasar, tambahan, biaya kirim pembeli, diskon dan biaya aktual; verifikasi kelebihan biaya aktual terhadap dasar tetap perlu persetujuan Owner.

## 6. Pesanan dan pembayaran

- [x] 6.1 Simpan snapshot nama, shipping/billing, tarif dasar, tambahan, versi kebijakan dan total pada order baru; verifikasi order lama tanpa kolom baru tetap terbaca dan data pribadi tidak muncul pada API publik tanpa bukti.
- [x] 6.2 Hubungkan “Pay now” ke satu order idempoten dan satu percobaan Midtrans Snap; verifikasi klik ganda serta respons provider ambigu tidak menggandakan order, voucher, atau tagihan.
- [x] 6.3 Siapkan pemulihan pembayaran dari pelacakan dan pengiriman bukti akses melalui email outbox; verifikasi redirect browser sendiri tidak menandai order lunas dan kegagalan Snap tetap dapat dilanjutkan secara aman.

## 7. Dua area staf

- [x] 7.1 Tambahkan pemilih Kasir/Marketplace setelah login, termasuk sesi yang telah tersimpan dan peran Tamu; verifikasi pengguna yang berhak tiba di area pilihan tanpa login ulang.
- [x] 7.2 Jadikan `/kasir/dashboard` pintu dashboard dan navigasi POS lama serta pertahankan alias `/dashboard`, `/pos`, `/produk`; verifikasi pembuatan nota, histori dan bookmark lama sama seperti baseline.
- [x] 7.3 Lindungi `/toko/dashboard` dan semua anaknya dengan sesi/peran server sebelum render, lalu buat navigasi Marketplace sesuai hak; verifikasi anonim, Tamu dan peran terbatas tidak membaca data internal melalui URL langsung atau API.
- [x] 7.4 Pindahkan kontrol katalog retail dari tampilan kasir ke area Marketplace tanpa menggandakan Product/Transaction; verifikasi edit retail tidak mengubah tampilan dan operasi kasir yang tidak terkait.

## 8. Regresi, cutover dan kesiapan transaksi

- [x] 8.1 Jalankan build, TypeScript, lint terarah, validasi OpenSpec serta uji integrasi database/API untuk harga, katalog, manual lama, checkout, pembayaran, pelacakan dan peran; verifikasi hasil dicatat dalam `verifikasi.md`.
- [x] 8.2 Uji browser desktop/ponsel untuk galeri → detail → keranjang → checkout, satu pelacak, logo, serta area staf; verifikasi screenshot dan daftar masalah tersimpan di luar data pelanggan.
- [ ] 8.3 Dengan cadangan target yang telah dicek, terapkan skema aditif dan rilis kode bergate mati; verifikasi Production `/`, `/toko`, `/lacak`, POS dan status checkout sebelum inisialisasi produk.
- [ ] 8.4 Pratinjau dan jalankan inisialisasi produk galeri pada target, lalu tarik dua contoh `[UJI]` bila tanpa rujukan; verifikasi jumlah/slug/harga retail, daftar POS/nota, dan pesanan lama terhadap baseline tanpa menutup jalur manual sebelum checkout siap.
- [ ] 8.5 Dokumentasikan nilai profil paket, asal, tarif, Midtrans dan email yang masih perlu diisi Owner serta jalankan pilot sandbox ketika tersedia; verifikasi tarif reguler/instan, webhook ganda, pembayaran gagal, bukti email, refund dan resi manual.
- [ ] 8.6 Setelah harga dan paket disetujui Owner serta pilot provider lulus, aktifkan gate transaksi dan pada cutover yang sama arahkan CTA galeri ke retail serta tutup pengajuan manual baru; verifikasi satu order lengkap pada domain Production atau catat gate tetap mati dan alur manual tetap aktif beserta alasan yang tersisa.
