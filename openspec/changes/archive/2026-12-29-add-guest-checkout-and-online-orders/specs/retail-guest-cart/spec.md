## MODIFIED Requirements

### Requirement: Ringkasan dan tahap pembelian yang jujur

Keranjang MUST menampilkan jumlah pcs dan subtotal sementara dari pilihan yang saat ini sah, dengan penjelasan bahwa ongkir belum termasuk sampai penawaran diperiksa. Saat checkout belum dirilis, sistem MUST NOT menyediakan tindakan membuat order atau bayar. Setelah checkout benar-benar siap, keranjang MUST memberi jalan ke peninjauan checkout; tombol “Beli Sekarang” dan pembayaran MUST menunggu alur pembayaran sungguhan siap. Subtotal MUST NOT disebut tagihan final.

#### Scenario: Keranjang berisi pilihan sah
- **WHEN** pelanggan membuka keranjang dengan beberapa pilihan yang masih dapat dipesan
- **THEN** ringkasan menghitung harga retail per pcs yang berlaku dan menjelaskan bahwa biaya pengiriman belum termasuk sampai diperiksa
- **AND** ketika checkout belum dirilis, tidak ada tindakan yang membawa pelanggan ke pembayaran belum tersedia

#### Scenario: Data tersimpan disunting atau rusak
- **WHEN** penyimpanan browser berisi ID, jumlah, atau harga buatan yang tidak sesuai bentuk keranjang
- **THEN** data itu tidak dipercaya sebagai harga atau hak membeli dan tidak membuka produk tersembunyi

#### Scenario: Checkout siap
- **WHEN** checkout dan pembayaran sudah dirilis serta keranjang berisi pilihan yang sah
- **THEN** pelanggan dapat melanjutkan ke peninjauan rincian tagihan sebelum mengirim pesanan
