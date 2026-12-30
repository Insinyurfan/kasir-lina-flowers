## Purpose

Memisahkan pilihan area kerja staf setelah login agar kasir lama dan pengelolaan marketplace mudah ditemukan tanpa mengubah hak akses, transaksi, maupun nota yang sudah berlaku.

## ADDED Requirements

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
