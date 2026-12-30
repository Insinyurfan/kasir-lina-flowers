## Purpose

Menyediakan etalase dan detail produk retail publik agar pelanggan dapat menemukan pilihan yang diterbitkan serta memahami harga per pcs, ketersediaan, estimasi produksi dan kesiapan pembelian.

## Requirements

### Requirement: Jalur publik retail yang terpisah

Sistem MUST menyediakan etalase retail di `/toko` dan detail berdasarkan identitas URL stabil di `/toko/p/[slug]` tanpa mewajibkan login. Halaman `/` MUST tetap menjadi galeri foto tanpa harga, tetapi tombol “Mau Pesan” MUST selalu membuka `/toko` dan aksi pada produk MUST membuka detail retail yang cocok beserta varian yang dipilih bila ada. Pembuatan permintaan manual publik baru MUST ditutup pada rilis perubahan ini walaupun checkout retail belum aktif. Galeri, penelusuran dan penanganan pesanan manual lama, serta operasi POS MUST tetap tersedia. Navigasi publik MUST tidak menawarkan jalur pengajuan manual baru.

#### Scenario: Pengunjung tanpa akun
- **WHEN** pengunjung membuka `/toko` atau tautan detail retail secara langsung tanpa sesi staf
- **THEN** halaman yang sesuai dapat dibaca tanpa dialihkan ke login
- **AND** navigasi staf maupun data operasional tidak muncul sebagai bagian dari etalase

#### Scenario: Alur manual lama
- **WHEN** pelanggan membuka `/`, tautan lama, atau pelacakan permintaan manual setelah pengajuan baru ditutup
- **THEN** galeri dan pesanan lama tetap dapat dilihat menurut bukti akses semula, tetapi pengajuan manual baru tidak tersedia
- **AND** entri dari etalase retail tidak bercampur dengan data manual lama

#### Scenario: Aksi dari galeri
- **WHEN** pengunjung menekan “Mau Pesan” atau aksi pada produk di galeri
- **THEN** ia tiba di `/toko` atau detail slug produk yang sama tanpa kehilangan pilihan varian yang dapat dipetakan

### Requirement: Penemuan produk retail

Etalase MUST menampilkan hanya produk dan pilihan yang sah untuk publikasi retail. Setiap kartu MUST menampilkan identitas, foto, kategori bila ada, harga retail per pcs, serta ketersediaan dan estimasi produksi yang berlaku. Harga awal pada produk dengan beberapa pilihan MUST dinyatakan sebagai harga mulai dari pilihan termurah yang tampil. Ketika katalog kosong, etalase MUST menjelaskan keadaan tersebut tanpa menawarkan pengajuan manual baru dan tanpa menampilkan produk atau harga contoh.

#### Scenario: Produk dengan beberapa harga
- **WHEN** satu produk terbit mempunyai pilihan yang tampil dengan harga retail berbeda
- **THEN** kartu menampilkan harga terendah sebagai “Mulai dari” per pcs
- **AND** harga grosir, stok numerik, tarif pengrajin, serta rincian internal tidak tampil

#### Scenario: Produk tidak dapat dipesan sementara
- **WHEN** produk retail tetap terlihat tetapi seluruh pilihan yang tampil sementara tidak tersedia
- **THEN** kartu menjelaskan bahwa produk belum dapat dipesan tanpa menyatakan stok fisik atau kapasitas pengrajin

#### Scenario: Katalog belum berisi produk terbit
- **WHEN** tidak ada produk retail yang memenuhi syarat tampil
- **THEN** pengunjung mendapat keadaan kosong yang jelas tanpa tawaran pengajuan manual baru
- **AND** tidak ada kartu produk contoh atau harga buatan

### Requirement: Pencarian, filter, urutan, dan pemuatan bertahap

Etalase MUST mendukung pencarian produk, filter kategori dan ketersediaan, serta urutan terbaru, nama, harga terendah, dan harga tertinggi. Hasil yang cocok MUST dapat dijelajahi bertahap pada layar kecil maupun besar. Pencarian dan filter MUST memakai hanya data retail yang boleh tampil.

#### Scenario: Gabungan kriteria
- **WHEN** pelanggan mencari nama produk, memilih satu kategori, lalu memilih hanya yang dapat dipesan
- **THEN** hasil memenuhi ketiga kriteria secara bersamaan
- **AND** perubahan urutan tidak mengembalikan produk yang disembunyikan atau tidak terbit

#### Scenario: Urutan harga produk bervarian
- **WHEN** pelanggan mengurutkan katalog menurut harga
- **THEN** setiap produk dibandingkan berdasarkan harga awal dari pilihan yang tampil, dengan hasil stabil ketika harga sama

#### Scenario: Tidak ada hasil dan daftar panjang
- **WHEN** filter menghasilkan nol produk atau daftar melebihi tampilan awal
- **THEN** keadaan tanpa hasil dibedakan dari kegagalan pemuatan
- **AND** pelanggan dapat memuat seluruh hasil yang cocok secara bertahap tanpa produk terduplikasi

### Requirement: Detail dan pemilihan variasi

Halaman detail MUST menampilkan deskripsi, galeri foto, pilihan varian yang tampil, harga retail per pcs untuk pilihan yang dipilih, status ketersediaan, dan estimasi produksi yang relevan. Foto khusus varian MUST mengikuti pilihan varian. Pilihan yang sementara tidak dapat dipesan MUST terlihat sebagai tidak tersedia; pilihan tersembunyi MUST NOT ditampilkan. Estimasi produksi MUST dibedakan dari waktu pengiriman.

#### Scenario: Pemilihan varian
- **WHEN** pelanggan memilih varian yang mempunyai foto, harga, status atau rentang produksi khusus
- **THEN** detail memperbarui informasi pilihan tersebut secara konsisten
- **AND** galeri menampilkan foto varian sesuai aturan galeri yang berlaku

#### Scenario: Pilihan tanpa varian
- **WHEN** produk retail yang sah tidak mempunyai varian wajib
- **THEN** detail menampilkan harga dan status pilihan produk tanpa meminta varian yang tidak ada

#### Scenario: Slug tidak ada atau produk ditarik
- **WHEN** pengunjung membuka slug yang tidak ada atau produk yang tidak lagi sah untuk katalog retail
- **THEN** halaman tidak mengungkap rincian produk tersebut dan menyediakan jalan kembali ke etalase

### Requirement: Informasi tahap pembelian dan pemulihan

Etalase dan detail MUST menjelaskan kesiapan pembelian sesuai status checkout aktual. Ketika checkout belum aktif atau statusnya gagal dibaca, sistem MUST NOT menyatakan bahwa pembelian atau pembayaran dapat diselesaikan dan MUST NOT menawarkan permintaan manual sebagai pengganti. Ketika checkout aktif, sistem MUST menjelaskan bahwa ongkir dihitung dari alamat dan layanan pada checkout, tanpa mengklaim ongkir final di kartu atau detail produk. Kegagalan membaca katalog MUST ditampilkan dengan cara yang dapat dicoba ulang tanpa mengganti data dengan harga atau ketersediaan tebakan.

#### Scenario: Pelanggan mencari ongkir atau checkout
- **WHEN** pelanggan membaca detail produk dan mencari informasi ongkir atau checkout
- **THEN** halaman menjelaskan apakah pemesanan online sudah dibuka sesuai status saat itu
- **AND** biaya pengiriman dinyatakan akan dihitung berdasarkan alamat dan layanan saat checkout, tanpa mengklaim tarif final sebelum kutipan

#### Scenario: Checkout belum aktif
- **WHEN** pelanggan membaca etalase atau detail saat checkout retail tidak aktif atau statusnya gagal dibaca
- **THEN** halaman menjelaskan bahwa pesanan baru belum dapat diselesaikan, meski produk masih dapat dilihat dan keranjang dapat disiapkan
- **AND** tidak ada klaim ongkir final, tombol bayar aktif, atau tautan pengajuan manual baru

#### Scenario: Checkout aktif
- **WHEN** pelanggan membaca etalase atau detail saat checkout retail aktif
- **THEN** halaman menjelaskan bahwa ongkir dihitung saat checkout setelah alamat dan layanan dipilih
- **AND** informasi produk tidak menyebut checkout sebagai pekerjaan fase mendatang

#### Scenario: Katalog gagal dimuat
- **WHEN** layanan katalog retail tidak dapat diakses atau membalas galat
- **THEN** halaman menjelaskan kegagalan, menyediakan coba lagi, dan tidak menampilkan produk atau harga dari sumber lain sebagai pengganti

### Requirement: Identitas visual publik konsisten

Galeri, etalase, detail, keranjang, checkout, dan pelacakan MUST memakai logo serta nama toko dari pengaturan yang sama dan mengikuti keluarga font, warna, latar, serta pola header situs utama pada desktop dan ponsel. Kegagalan memuat logo MUST memakai pengganti yang layak tanpa memutus navigasi.

#### Scenario: Logo toko diubah Owner

- **WHEN** Owner mengganti logo pada pengaturan toko
- **THEN** header publik di `/` dan `/toko` menampilkan logo baru setelah pemuatan ulang yang sesuai

#### Scenario: Layar sempit

- **WHEN** pembeli membuka salah satu halaman publik retail pada ponsel
- **THEN** navigasi, logo, judul, keranjang, dan kontrol tetap dapat digunakan tanpa overflow horizontal

### Requirement: Penutupan pengajuan manual tidak bergantung pada checkout

Gerbang pengajuan manual publik baru MUST dapat diaktifkan terpisah dari gerbang checkout retail. Ketika gerbang penutupan aktif, permintaan pembuatan baru melalui API lama MUST ditolak dengan pesan yang dapat diperbaiki dan tanpa membuat baris order atau notifikasi; pemeriksaan kode/telepon untuk order lama, penanganan staf, dan data POS MUST tetap berfungsi. Kegagalan membaca status di browser MUST NOT membuka kembali kontrol pembuatan manual.

#### Scenario: Checkout masih nonaktif
- **WHEN** gerbang penutupan manual aktif tetapi checkout retail masih nonaktif dan pelanggan mengirim permintaan manual baru melalui tautan atau API lama
- **THEN** API menolak pembuatan dan menjelaskan bahwa belum ada jalur pesanan baru yang dapat diselesaikan
- **AND** jumlah order, notifikasi, dan transaksi tidak bertambah

#### Scenario: Pesanan lama diperiksa
- **WHEN** pelanggan memasukkan bukti yang sah untuk permintaan manual lama atau staf memproses pesanan itu
- **THEN** pembacaan dan penanganan lama tetap dapat dilakukan sesuai hak yang telah berlaku

### Requirement: Header publik ringkas dan konsisten

Galeri dan toko MUST memakai identitas Lina Flowers yang sama, dengan logo/nama dari pengaturan toko serta tata letak responsif yang menonjolkan pencarian galeri, aksi “Mau Pesan”, pelacakan, dan akun. Di halaman `/toko`, label Etalase yang menandai halaman aktif MUST tidak menjadi tautan ke URL yang sama; pada halaman retail lain, tautan kembali ke etalase MUST tetap tersedia. Tombol keranjang di header retail MUST berupa ikon dengan nama aksesibel dan penanda jumlah bila berisi barang. Perubahan tata letak MUST tidak menyalin aset atau identitas pihak referensi.

#### Scenario: Pengunjung berada di etalase
- **WHEN** pengunjung membuka `/toko` pada desktop atau ponsel
- **THEN** header menampilkan logo Lina Flowers, navigasi yang dapat dipakai tanpa overflow, dan ikon keranjang yang dapat dikenali pembaca layar
- **AND** tidak ada tautan Etalase yang hanya memuat ulang halaman yang sama

#### Scenario: Pengunjung berada di detail produk
- **WHEN** pengunjung membuka `/toko/p/[slug]`
- **THEN** ia dapat kembali ke `/toko`, membuka keranjang, dan melacak pesanan lama dari header yang konsisten
