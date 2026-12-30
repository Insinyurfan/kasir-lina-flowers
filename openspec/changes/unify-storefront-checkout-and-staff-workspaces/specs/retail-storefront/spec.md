## MODIFIED Requirements

### Requirement: Jalur publik retail yang terpisah

Sistem MUST menyediakan etalase retail di `/toko` dan detail berdasarkan identitas URL stabil di `/toko/p/[slug]` tanpa mewajibkan login. Halaman `/` MUST tetap menjadi galeri produk tanpa harga; tombol “Mau Pesan” MUST selalu membuka etalase dan aksi pada produk MUST membuka detail retail yang cocok. Pengajuan manual publik baru MUST ditutup terpisah dari kesiapan checkout dan pembayaran retail. Riwayat permintaan manual, tautan lama untuk melihat pesanan, serta operasi POS MUST tetap dapat digunakan. Navigasi publik MUST mengarahkan pembelian ke retail tanpa menyajikan jalur manual baru.

#### Scenario: Pengunjung tanpa akun

- **WHEN** pengunjung membuka `/toko` atau tautan detail retail secara langsung tanpa sesi staf
- **THEN** halaman yang sesuai dapat dibaca tanpa dialihkan ke login
- **AND** navigasi staf maupun data operasional tidak muncul sebagai bagian dari etalase

#### Scenario: Alur manual lama

- **WHEN** pelanggan membuka `/`, tautan lama, atau pelacakan permintaan manual setelah etalase retail menjadi jalur pembelian
- **THEN** galeri dan pesanan lama tetap dapat dilihat menurut izin semula, tetapi permintaan manual baru tidak dapat diajukan
- **AND** keranjang retail serta transaksi kasir tidak bercampur dengan data manual lama

#### Scenario: Aksi dari galeri

- **WHEN** pengunjung menekan “Mau Pesan” atau aksi produk pada galeri setelah pengajuan manual baru ditutup
- **THEN** ia tiba di `/toko` atau detail slug produk yang sama tanpa kehilangan pilihan varian yang dapat dipetakan

### Requirement: Penemuan produk retail

Etalase MUST menampilkan produk dan pilihan yang sah untuk publikasi retail, termasuk produk galeri yang telah diinisialisasi. Setiap kartu MUST menampilkan identitas, foto, harga retail per pcs, serta ketersediaan dan estimasi produksi yang berlaku; kategori hanya tampil bila tersedia. Harga awal pada produk dengan beberapa pilihan MUST dinyatakan sebagai harga mulai dari pilihan termurah yang tampil. Keadaan kosong MUST memberi penjelasan tanpa mengarahkan pembeli untuk membuat permintaan manual baru.

#### Scenario: Produk dengan beberapa harga

- **WHEN** satu produk terbit mempunyai pilihan yang tampil dengan harga retail berbeda
- **THEN** kartu menampilkan harga terendah sebagai “Mulai dari” per pcs
- **AND** harga gross POS, stok numerik, tarif pengrajin, serta rincian internal tidak tampil

#### Scenario: Produk tidak dapat dipesan sementara

- **WHEN** produk retail tetap terlihat tetapi seluruh pilihan yang tampil sementara tidak tersedia
- **THEN** kartu menjelaskan bahwa produk belum dapat dipesan tanpa menyatakan stok fisik atau kapasitas pengrajin

#### Scenario: Katalog belum berisi produk terbit

- **WHEN** tidak ada produk retail yang memenuhi syarat tampil
- **THEN** pengunjung mendapat keadaan kosong yang jelas tanpa kartu atau harga buatan
- **AND** tidak ditawari pengajuan manual baru

### Requirement: Informasi tahap pembelian dan pemulihan

Etalase dan detail MUST menjelaskan kesiapan pembelian sesuai status checkout aktual. Ketika checkout belum aktif atau statusnya gagal dibaca, sistem MUST NOT menyatakan bahwa pesanan baru atau pembayaran dapat diselesaikan dan MUST NOT menawarkan pengajuan manual sebagai pengganti; produk tetap boleh dilihat dan disimpan di keranjang. Ketika checkout aktif, sistem MUST menjelaskan bahwa ongkir dihitung dari alamat dan layanan pada checkout, tanpa mengklaim ongkir final di kartu atau detail produk. Kegagalan membaca katalog MUST dapat dicoba ulang tanpa mengganti harga/ketersediaan dengan tebakan.

#### Scenario: Pelanggan mencari ongkir atau checkout

- **WHEN** pelanggan membaca detail produk dan mencari informasi ongkir atau checkout
- **THEN** halaman menjelaskan apakah pemesanan online sudah dibuka sesuai status saat itu
- **AND** biaya pengiriman dinyatakan akan dihitung berdasarkan alamat dan layanan saat checkout

#### Scenario: Checkout belum aktif

- **WHEN** pelanggan membaca etalase atau detail saat checkout retail tidak aktif atau statusnya gagal dibaca
- **THEN** halaman menjelaskan bahwa pesanan baru dan pembayaran belum dapat diselesaikan tanpa mengarahkan ke pengajuan manual baru
- **AND** tidak ada klaim ongkir final atau tombol bayar yang membawa ke alur yang belum aktif

#### Scenario: Checkout aktif

- **WHEN** pelanggan membaca etalase atau detail saat checkout retail aktif
- **THEN** halaman menjelaskan bahwa ongkir dihitung saat checkout setelah alamat dan layanan dipilih
- **AND** informasi produk tidak menyebut checkout sebagai pekerjaan fase mendatang

#### Scenario: Katalog gagal dimuat

- **WHEN** layanan katalog retail tidak dapat diakses atau membalas galat
- **THEN** halaman menjelaskan kegagalan, menyediakan coba lagi, dan tidak menampilkan produk atau harga dari sumber lain sebagai pengganti

## ADDED Requirements

### Requirement: Identitas visual publik konsisten

Galeri, etalase, detail, keranjang, checkout, dan pelacakan MUST memakai logo serta nama toko dari pengaturan yang sama dan mengikuti keluarga font, warna, latar, serta pola header situs utama pada desktop dan ponsel. Kegagalan memuat logo MUST memakai pengganti yang layak tanpa memutus navigasi.

#### Scenario: Logo toko diubah Owner

- **WHEN** Owner mengganti logo pada pengaturan toko
- **THEN** header publik di `/` dan `/toko` menampilkan logo baru setelah pemuatan ulang yang sesuai

#### Scenario: Layar sempit

- **WHEN** pembeli membuka salah satu halaman publik retail pada ponsel
- **THEN** navigasi, logo, judul, keranjang, dan kontrol tetap dapat digunakan tanpa overflow horizontal
