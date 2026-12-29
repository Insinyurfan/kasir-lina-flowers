## Purpose

Memungkinkan pembeli tanpa akun meninjau rincian tagihan retail yang dihitung server dan membuat tepat satu pesanan untuk satu maksud checkout setelah semua prasyarat rilis siap.

## ADDED Requirements

### Requirement: Checkout tamu dibuka hanya ketika siap

Sistem MUST menutup tindakan checkout publik sampai sakelar rilis aktif. Saat dibuka, checkout MUST menerima pembeli tanpa login dan tanpa minimum pembelian. Produk, harga, ukuran, paket, asal, ongkir, dan biaya packing MUST berasal dari data server yang divalidasi ulang; ketiadaan salah satunya MUST menutup pembuatan tagihan tanpa angka pengganti.

#### Scenario: Fitur belum dirilis
- **WHEN** pengunjung mencoba membuka atau mengirim checkout saat sakelar rilis mati
- **THEN** sistem tidak membuat pesanan dan menjelaskan bahwa pembelian online belum dibuka

#### Scenario: Satu pcs yang sah
- **WHEN** pelanggan mengirim satu pcs yang diterbitkan dengan tujuan dan seluruh dasar biaya sah
- **THEN** tidak ada aturan minimum yang menolak pembelian itu

### Requirement: Total ditinjau dan dihitung ulang sebelum pesanan

Sistem MUST menampilkan rincian subtotal barang, diskon barang, biaya packing, tarif ongkir, diskon ongkir, dan total dalam rupiah bilangan bulat aman. Pelanggan MUST memilih layanan yang tersedia untuk seluruh paket dan menyetujui total yang ditampilkan. Server MUST menghitung ulang saat pembuatan pesanan; perubahan harga, status, paket, tarif, atau biaya MUST meminta peninjauan baru tanpa menyimpan pesanan.

#### Scenario: Data berubah setelah pratinjau
- **WHEN** harga atau tarif berubah sebelum pelanggan mengirim persetujuan
- **THEN** server menolak total lama dan mengembalikan rincian baru untuk ditinjau

#### Scenario: Layanan atau tarif belum siap
- **WHEN** layanan yang dipilih hilang, provider gagal, atau biaya packing tidak aktif
- **THEN** tidak ada total final dan tidak ada pesanan yang dibuat

### Requirement: Pengiriman checkout idempoten dan dibatasi

Sistem MUST membuat paling banyak satu pesanan untuk satu kunci idempoten dan isi checkout yang sama. Pengulangan dengan isi berbeda MUST ditolak. Akses publik MUST dibatasi sebelum memanggil provider atau menulis pesanan. Identitas pembeli serta alamat MUST NOT muncul pada URL, log, atau respons untuk pemanggil lain.

#### Scenario: Klik ulang atau koneksi terputus
- **WHEN** permintaan checkout yang sama dikirim dua kali dengan kunci sama
- **THEN** keduanya merujuk satu pesanan tanpa menambah baris pesanan atau penjualan

#### Scenario: Kunci dipakai ulang untuk isi lain
- **WHEN** kunci yang sudah dipakai dikirim dengan keranjang, tujuan, atau layanan berbeda
- **THEN** sistem menolak konflik tanpa mengubah pesanan pertama
