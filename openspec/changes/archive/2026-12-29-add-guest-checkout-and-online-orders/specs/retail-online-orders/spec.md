## Purpose

Menyimpan niat pembelian retail dan snapshot tagihannya sebagai pesanan online terpisah, sehingga pembayaran dan pemenuhan kelak dapat diproses tanpa mengubah transaksi kasir lama.

## ADDED Requirements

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
