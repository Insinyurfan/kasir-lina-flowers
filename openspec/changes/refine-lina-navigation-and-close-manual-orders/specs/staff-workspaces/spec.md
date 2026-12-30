## Purpose

Menjaga identitas Lina Flowers dan perpindahan kerja staf konsisten pada pemilih area, Kasir, dan Marketplace tanpa memperluas hak akses masing-masing peran.

## ADDED Requirements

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
