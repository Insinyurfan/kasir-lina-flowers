## Purpose

Memungkinkan pembeli retail menyiapkan tujuan pengiriman yang lengkap dan bertitik lokasi sebelum meminta penawaran ongkir pada tahap berikutnya.

## Requirements

### Requirement: Tujuan pengiriman dapat diisi pada keranjang retail

Sistem MUST menyediakan isian kontak dan alamat tujuan di checkout setelah pelanggan meninggalkan keranjang: email, nama depan dan belakang, negara/wilayah Indonesia, alamat, apartemen/suite opsional, kota/kabupaten, provinsi dari daftar, kode pos, serta telepon. Kecamatan dan titik tujuan MUST tersedia untuk pemeriksaan cakupan; pin MUST diminta bila pelanggan memilih layanan instan yang membutuhkannya, sedangkan layanan reguler tidak boleh terhalang hanya karena pin belum diberikan. Peta atau lokasi perangkat MUST hanya dibuka setelah tindakan pelanggan.

#### Scenario: Menyiapkan tujuan lengkap

- **WHEN** pembeli mengisi data kontak dan alamat Indonesia yang sah pada checkout
- **THEN** layanan reguler yang tersedia dapat diperiksa setelah wilayah dan kode pos cocok
- **AND** layanan instan baru diperiksa setelah titik tujuan sah diberikan

#### Scenario: Peta atau izin lokasi gagal

- **WHEN** peta gagal dimuat atau pembeli menolak izin lokasi perangkat
- **THEN** pembeli tetap dapat memasukkan koordinat secara manual untuk layanan instan
- **AND** layanan reguler yang sah tetap dapat digunakan

### Requirement: Data tujuan yang belum sah tidak dianggap siap

Sistem MUST menolak isian wajib kosong, kode pos selain lima digit, telepon atau email tidak sah, negara selain Indonesia, wilayah tidak cocok, koordinat tidak berpasangan/di luar rentang bumi bila dipakai, dan teks melebihi batas. Sistem MUST menampilkan alasan per kolom tanpa membuat pesanan. Validasi server MUST menggunakan data tujuan terkini, bukan hanya hasil pemeriksaan browser.

#### Scenario: Tujuan belum lengkap

- **WHEN** pembeli memeriksa formulir dengan salah satu isian wajib belum sah
- **THEN** formulir menunjukkan data yang perlu diperbaiki dan tidak menyatakan tujuan siap

#### Scenario: Pin instan tidak sah

- **WHEN** pembeli memilih layanan instan tetapi pin tujuan tidak lengkap atau di luar rentang
- **THEN** pilihan instan tidak dapat dikonfirmasi, sementara pilihan reguler yang sah tidak ditolak karena pin itu

### Requirement: Form tujuan tidak memulai transaksi

Mengisi data checkout atau memilih “Save this information for next time” MUST NOT membuat pesanan, memanggil pembayaran, atau menganggap tarif sebagai final. Tanpa persetujuan tersebut, data pribadi MUST hanya berada di memori halaman sampai checkout selesai/ditutup. Dengan persetujuan, browser MAY menyimpan hanya kontak dan alamat untuk pengisian berikutnya dengan masa simpan terbatas dan cara menghapus; data pembayaran, kode akses pesanan, dan pin MUST NOT disimpan. Pemeriksaan tarif MUST tidak menyimpan tujuan sebagai pesanan.

#### Scenario: Memuat ulang keranjang

- **WHEN** pembeli memuat ulang keranjang setelah mengisi data pada checkout tanpa persetujuan menyimpan
- **THEN** keranjang retail tetap ada, tetapi isian pribadi tidak dipulihkan dari penyimpanan browser
- **AND** belum ada pesanan atau ongkir final yang dibuat

#### Scenario: Menyimpan informasi secara opsional

- **WHEN** pembeli mencentang opsi simpan dan kemudian kembali pada perangkat yang sama dalam masa simpan
- **THEN** kontak dan alamat dapat diisi otomatis serta tetap dapat diedit atau dihapus
- **AND** token pelacakan dan data pembayaran tidak ikut disimpan

### Requirement: Tujuan checkout diperiksa ulang

Saat checkout diaktifkan, sistem MUST memeriksa ulang seluruh kontak, alamat, wilayah, kode pos, serta pin yang diperlukan oleh layanan terpilih sebelum menyimpan snapshot pesanan. Billing address MUST mengikuti alamat pengiriman bila pembeli memilih sama, atau divalidasi terpisah bila memilih berbeda. Isian tersimpan di browser MUST NOT dianggap sebagai bukti kepemilikan pesanan atau harga ongkir final.

#### Scenario: Alamat berubah sesudah cek ongkir

- **WHEN** pelanggan mengubah tujuan sebelum menyetujui tagihan
- **THEN** penawaran lama dibatalkan dan tujuan baru diperiksa ulang sebelum pesanan dibuat

#### Scenario: Billing berbeda

- **WHEN** pelanggan memilih alamat penagihan berbeda
- **THEN** kolom alamat penagihan wajib tervalidasi dan disalin ke snapshot tanpa mengubah tujuan pengiriman atau tarif kurir
