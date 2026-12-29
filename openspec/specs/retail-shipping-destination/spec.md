## Purpose

Memungkinkan pembeli retail menyiapkan tujuan pengiriman yang lengkap dan bertitik lokasi sebelum meminta penawaran ongkir pada tahap berikutnya.

## Requirements

### Requirement: Tujuan pengiriman dapat diisi pada keranjang retail

Sistem MUST menyediakan isian nama penerima, telepon, alamat lengkap, provinsi, kota/kabupaten, kecamatan, kode pos, serta titik latitude dan longitude pada keranjang retail berisi produk. Sistem MUST mengizinkan pembeli memilih pin pada peta atau mengetik koordinat secara manual. Lokasi perangkat MUST hanya dibaca setelah pembeli memintanya.

#### Scenario: Menyiapkan tujuan lengkap
- **WHEN** pembeli mengisi seluruh isian yang sah dan memilih titik tujuan
- **THEN** formulir menyatakan data tujuan lengkap untuk tahap penawaran ongkir berikutnya
- **AND** alamat dan kode pos tetap dapat ditinjau terpisah dari pin

#### Scenario: Peta atau izin lokasi gagal
- **WHEN** peta gagal dimuat atau pembeli menolak izin lokasi perangkat
- **THEN** pembeli tetap dapat memasukkan koordinat secara manual

### Requirement: Data tujuan yang belum sah tidak dianggap siap

Sistem MUST menolak isian wajib kosong, kode pos selain lima digit, telepon tidak sah, koordinat tidak berpasangan atau di luar rentang bumi, dan teks melebihi batas. Sistem MUST menampilkan alasan yang dapat diperbaiki pembeli tanpa membuat pesanan.

#### Scenario: Tujuan belum lengkap
- **WHEN** pembeli memeriksa formulir dengan salah satu isian wajib atau koordinat belum sah
- **THEN** formulir menunjukkan data yang perlu diperbaiki dan tidak menyatakan tujuan siap

### Requirement: Form tujuan tidak memulai transaksi

Sistem MUST NOT menyimpan data pribadi tujuan sebagai pesanan, menampilkan tarif buatan, atau membuka pembayaran sebelum integrasi ongkir dan checkout tersedia. Isian hanya berlaku selama halaman keranjang terbuka dan tidak ditulis ke penyimpanan browser.

#### Scenario: Memuat ulang keranjang
- **WHEN** pembeli memuat ulang halaman setelah mengisi data tujuan
- **THEN** isian tujuan kembali kosong, sedangkan keranjang retail mengikuti mekanisme penyimpanannya sendiri
- **AND** belum ada pesanan atau ongkir yang dibuat

### Requirement: Tujuan checkout diperiksa ulang

Saat checkout diaktifkan, sistem MUST memeriksa ulang seluruh kontak, alamat, kode pos, dan titik tujuan di server sebelum menyimpan snapshot pesanan. Isian yang masih ada di memori keranjang MUST NOT dianggap sebagai bukti kepemilikan pesanan atau harga ongkir final.

#### Scenario: Alamat berubah sesudah cek ongkir
- **WHEN** pelanggan mengubah tujuan sebelum menyetujui tagihan
- **THEN** penawaran lama dibatalkan dan tujuan baru diperiksa ulang sebelum pesanan dibuat
