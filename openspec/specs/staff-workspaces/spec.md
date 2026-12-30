# staff-workspaces Specification

## Purpose

Memisahkan pilihan area kerja staf setelah login agar kasir lama dan pengelolaan marketplace mudah ditemukan tanpa mengubah hak akses, transaksi, maupun nota yang sudah berlaku.

## Requirements

### Requirement: Pemilih area setelah login

Setelah login staf yang berhak, sistem MUST menampilkan pilihan Kasir dan Marketplace sebelum masuk dashboard area. Kasir MUST membuka `/kasir/dashboard` dan Marketplace MUST membuka `/toko/dashboard`; setiap area MUST mempunyai navigasi yang hanya memuat pekerjaan terkait dan jalan kembali ke pemilih area. Peran yang tidak berhak pada suatu area MUST tidak diberi akses melalui kartu, URL langsung, atau API. Pengunjung publik di `/toko` MUST tidak melihat dashboard staf.

#### Scenario: Owner masuk kasir

- **WHEN** Owner selesai login dan memilih Kasir
- **THEN** dashboard, pembuatan order, POS, nota, dan histori yang biasa dipakai tetap tersedia tanpa perubahan aturan bisnis

#### Scenario: Owner masuk marketplace

- **WHEN** Owner memilih Marketplace
- **THEN** dashboard retail menyediakan jalan ke produk dan harga retail, asal/kemasan, voucher, pembayaran, produksi, pengiriman, refund, email, serta laporan sesuai hak yang ada

#### Scenario: Akses tanpa wewenang

- **WHEN** pengunjung tanpa sesi atau staf tanpa hak membuka `/toko/dashboard` langsung
- **THEN** akses ditolak atau diarahkan ke login tanpa data internal

### Requirement: Rute lama tetap kompatibel

Tautan staf lama seperti `/dashboard`, `/pos`, dan `/produk` MUST tetap menuju fungsi yang sesuai untuk pengguna yang berwenang, sementara dashboard Kasir dan Marketplace menggunakan rute serta menu area yang jelas. Pemisahan area MUST NOT memindahkan atau menggandakan transaksi POS, order retail, nota, maupun data pelanggan. Akun Tamu internal MUST mempertahankan akses lama yang sah tanpa memperoleh hak Marketplace baru.

#### Scenario: Bookmark lama

- **WHEN** staf yang berhak membuka bookmark `/dashboard` atau `/pos` setelah perubahan
- **THEN** ia mencapai area Kasir yang sesuai tanpa kehilangan sesi atau fungsi nota lama

#### Scenario: Produk dikelola dari dua area

- **WHEN** Owner mengubah harga retail dari Marketplace
- **THEN** harga POS dan nota lama tidak berubah, sedangkan tampilan produk kasir tetap memakai aturan POS

### Requirement: Identitas visual staf memakai sumber toko yang sama

Pemilih area dan seluruh halaman Marketplace MUST memakai logo dan nama toko dari pengaturan yang juga dipakai header Kasir, dengan keluarga font, warna, latar, tinggi header, dan pola navigasi yang selaras pada desktop serta ponsel. Ketika logo tidak tersedia, header MUST tetap menampilkan pengganti dan tautan yang dapat dipakai.

#### Scenario: Logo toko diperbarui
- **WHEN** Owner mengganti logo atau nama toko melalui pengaturan yang sudah ada
- **THEN** header Kasir, Marketplace, dan pemilih area menampilkan identitas baru setelah pemuatan ulang
- **AND** perubahan itu tidak memerlukan unggahan logo terpisah untuk tiap area

#### Scenario: Ponsel dan logo gagal dimuat
- **WHEN** staf membuka salah satu area pada layar sempit atau gambar logo gagal dimuat
- **THEN** judul area, navigasi penting, dan pengganti logo tetap dapat dipakai tanpa overflow horizontal

### Requirement: Pemilih area menyambut staf dan menunjukkan dua pilihan yang jelas

Pemilih area MUST menampilkan logo, judul “Lina Flowers”, sapaan “Selamat Datang, [nama staf]”, serta kartu Kasir dan Marketplace bagi peran yang berhak. Kartu MUST memberi umpan balik visual berupa gerak naik ringan saat hover atau fokus tanpa menjadikan animasi syarat navigasi; preferensi gerak berkurang MUST dihormati. Akun Tamu MUST tetap mengikuti akses lama dan tidak memperoleh pilihan Marketplace.

#### Scenario: Staf memilih area dengan pointer atau keyboard
- **WHEN** Owner atau Admin membuka `/pilih-area` lalu mengarahkan pointer atau fokus keyboard ke kartu area
- **THEN** kartu memberi penanda interaktif yang jelas dan membuka dashboard area yang dipilih saat diaktifkan

#### Scenario: Pengguna meminta gerak berkurang
- **WHEN** perangkat mengaktifkan preferensi gerak berkurang
- **THEN** pemilih area tetap dapat digunakan tanpa animasi gerak naik

### Requirement: Kasir dan Marketplace memiliki jalan dua arah

Header Kasir MUST menyediakan tombol Marketplace yang terlihat tepat di kiri tombol Katalog pada desktop, serta akses Marketplace dan pemilih area yang jelas di ponsel. Header Marketplace dan halaman turunannya MUST menyediakan jalan ke Kasir, pemilih area, serta toko publik. Perpindahan MUST memakai sesi yang sama tanpa login ulang dan tidak mengubah hak URL/API yang telah berlaku.

#### Scenario: Owner beralih area
- **WHEN** Owner membuka `/kasir/dashboard`, memilih Marketplace, lalu kembali ke Kasir atau pemilih area
- **THEN** setiap tujuan terbuka dengan sesi yang sama dan fungsi Kasir tetap tersedia

#### Scenario: Halaman Marketplace turunan
- **WHEN** staf membuka halaman produk, ongkir, atau laporan dari Marketplace
- **THEN** header dan jalan kembali antararea tetap tersedia, bukan hanya pada beranda Marketplace

#### Scenario: Peran tanpa hak
- **WHEN** akun Tamu atau pengunjung tanpa sesi mengikuti URL Marketplace secara langsung
- **THEN** akses ditolak atau diarahkan sesuai aturan lama tanpa menampilkan data staf

### Requirement: Menu Marketplace tertata menurut pekerjaan

Marketplace MUST menampilkan pintu produk/harga, pengiriman/kemasan, pesanan/pembayaran, dan laporan menurut hak peran dalam kelompok yang mudah dipindai. Pratinjau harga awal yang panjang MUST tidak menguasai tampilan awal beranda; Owner tetap dapat membukanya dari area produk.

#### Scenario: Beranda Owner
- **WHEN** Owner masuk ke Marketplace
- **THEN** ia dapat menemukan pengaturan produk dan Laporan Kanal tanpa menelusuri daftar tautan mentah atau tabel harga panjang terlebih dahulu
