## ADDED Requirements

### Requirement: Tujuan checkout diperiksa ulang

Saat checkout diaktifkan, sistem MUST memeriksa ulang seluruh kontak, alamat, kode pos, dan titik tujuan di server sebelum menyimpan snapshot pesanan. Isian yang masih ada di memori keranjang MUST NOT dianggap sebagai bukti kepemilikan pesanan atau harga ongkir final.

#### Scenario: Alamat berubah sesudah cek ongkir
- **WHEN** pelanggan mengubah tujuan sebelum menyetujui tagihan
- **THEN** penawaran lama dibatalkan dan tujuan baru diperiksa ulang sebelum pesanan dibuat
