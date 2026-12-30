## Purpose

Menyimpan niat pembelian retail dan snapshot tagihannya sebagai pesanan online terpisah, sehingga pembayaran dan pemenuhan kelak dapat diproses tanpa mengubah transaksi kasir lama.

## Requirements

### Requirement: Pesanan online menyimpan snapshot yang utuh

Pesanan MUST mempunyai kode unik, status menunggu pembayaran, waktu, kontak pembeli, alamat tujuan, asal terpilih, layanan, setiap paket, baris barang beserta nama/varian/jumlah/harga/ukuran/status MTO, versi aturan, serta komponen total yang telah disetujui. Snapshot MUST tetap terbaca walau katalog atau kebijakan berubah. Akses ke rincian pribadi MUST memerlukan bukti kepemilikan pada fitur pelacakan berikutnya; kode pesanan saja MUST NOT membuka alamat atau kontak.

#### Scenario: Produk kemudian diarsipkan
- **WHEN** produk pada pesanan lama diarsipkan atau harganya berubah
- **THEN** snapshot pesanan mempertahankan rincian yang disetujui tanpa mengambil harga terbaru

#### Scenario: Kode pesanan ditebak
- **WHEN** pengunjung mengetahui kode pesanan tanpa bukti akses
- **THEN** rincian alamat, kontak, dan tagihan pribadi tidak dapat dibaca

### Requirement: Pesanan menunggu pembayaran bukan penjualan

Pembuatan pesanan MUST NOT menulis Transaction POS, Payment, penerimaan dana, stok, penugasan pengrajin, atau penjualan retail. Pelunasan terverifikasi kelak MUST menjadi pemicu terpisah. Status yang belum dibayar MUST jelas dan tidak boleh disebut telah diproses produksi atau dikirim.

#### Scenario: Checkout berhasil disimpan
- **WHEN** pesanan baru menunggu pembayaran dibuat
- **THEN** hanya data pesanan dan riwayat status awal yang disimpan; laporan penjualan dan kas POS tidak bertambah

### Requirement: Bukti akses pesanan dapat diserahkan dan diganti

Setelah checkout berhasil, pembeli MUST menerima bukti akses hanya pada respons yang sah untuk pesanan itu. Owner MUST dapat menerbitkan ulang bukti setelah verifikasi identitas melalui kanal toko, sehingga bukti lama tidak lagi dapat dipakai. Pengulangan checkout dengan kunci idempoten lama MUST NOT menghidupkan kembali bukti yang sudah dicabut. Bukti mentah MUST NOT disimpan pada pesanan atau audit.

#### Scenario: Bukti awal diserahkan saat checkout
- **WHEN** pesanan berhasil dibuat untuk pertama kali
- **THEN** pembeli memperoleh kode dan bukti akses yang dapat disimpan secara pribadi

#### Scenario: Akses diterbitkan ulang
- **WHEN** Owner menerbitkan bukti baru untuk pesanan yang sudah ada
- **THEN** hanya bukti baru yang dapat membuka rincian, sedangkan pengulangan checkout lama tidak mengembalikan hak akses lama

### Requirement: Snapshot promo order terpisah dari harga katalog

Jika voucher dipakai, order MUST menyimpan kode, jenis, nominal dan potongan aktual yang disetujui bersama hak penggunaan yang ditahan. Perubahan voucher setelah order dibuat MUST NOT mengubah komponen total order. Status klaim MUST dapat diproses sekali saat pembayaran, pembatalan atau refund; order menunggu pembayaran tetap MUST NOT menjadi penjualan POS.

#### Scenario: Admin mengubah voucher setelah checkout
- **WHEN** admin mengubah nominal atau menonaktifkan kode setelah order sah tersimpan
- **THEN** snapshot order dan tagihan yang sudah disetujui tetap sama

### Requirement: Snapshot checkout memisahkan kontak, billing dan dasar ongkir

Pesanan baru MUST menyimpan nama depan/belakang dan email pembeli, tujuan pengiriman Indonesia, pilihan billing sama/berbeda beserta alamat billing yang disetujui, tarif kurir dasar, tambahan biaya kirim, biaya kirim pembeli, diskon, versi kebijakan, dan total yang diterima pembeli. Snapshot MUST tetap dapat dibaca setelah konfigurasi berubah serta MUST tidak menimpa atau mengarang billing pada pesanan lama. Data pribadi MUST hanya tersedia bagi pihak berwenang dan pembeli dengan bukti akses aktif.

#### Scenario: Billing sama dengan pengiriman

- **WHEN** pembeli memilih billing sama dengan pengiriman
- **THEN** snapshot menyimpan pilihan itu dan alamat efektif yang disetujui tanpa formulir kedua

#### Scenario: Billing berbeda

- **WHEN** pembeli mengisi alamat penagihan berbeda yang sah
- **THEN** snapshot menyimpan keduanya terpisah tanpa mengubah tarif berdasarkan alamat pengiriman

#### Scenario: Pesanan lama tanpa billing

- **WHEN** staf membaca pesanan yang dibuat sebelum perubahan
- **THEN** tampilan menunjukkan billing belum dicatat dan tidak menebak alamat baru

#### Scenario: Tarif berubah sesudah order

- **WHEN** tarif kurir atau kebijakan tambahan berubah setelah order sah dibuat
- **THEN** komponen dan total snapshot order tetap sama, dan biaya kurir aktual dicatat terpisah
