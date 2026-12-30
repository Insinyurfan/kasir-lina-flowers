## MODIFIED Requirements

### Requirement: Ringkasan dan tahap pembelian yang jujur

Keranjang MUST menampilkan foto/nama/varian, harga per pcs, jumlah dengan tombol kurang/tambah dan hapus, jumlah pcs, serta estimasi subtotal barang dari pilihan yang saat ini sah. Keranjang MUST menjelaskan bahwa diskon, biaya packing, biaya kirim dan total bayar dihitung pada checkout. Form kontak, alamat, pin, pilihan kurir, voucher, dan pembayaran MUST berada pada checkout, bukan di keranjang. Saat checkout belum dirilis, sistem MUST NOT menyediakan tindakan membuat order atau bayar. Subtotal MUST NOT disebut tagihan final.

#### Scenario: Keranjang berisi pilihan sah

- **WHEN** pelanggan membuka keranjang dengan beberapa pilihan yang masih dapat dipesan
- **THEN** ia dapat mengubah jumlah atau menghapus baris dan melihat harga tiap pilihan serta subtotal barang terbaru
- **AND** belum ada formulir alamat atau tarif final pada keranjang

#### Scenario: Data tersimpan disunting atau rusak

- **WHEN** penyimpanan browser berisi ID, jumlah, atau harga buatan yang tidak sesuai bentuk keranjang
- **THEN** data itu tidak dipercaya sebagai harga atau hak membeli dan tidak membuka produk tersembunyi

#### Scenario: Checkout siap

- **WHEN** checkout dan pembayaran sudah dirilis serta keranjang berisi pilihan yang sah
- **THEN** pelanggan dapat melanjutkan ke checkout untuk mengisi kontak, memilih layanan, meninjau tagihan dan membayar

#### Scenario: Checkout belum siap

- **WHEN** sakelar checkout mati atau katalog tidak bisa diperiksa ulang
- **THEN** keranjang tetap bisa ditinjau dan diedit tanpa menawarkan tombol bayar yang tidak berfungsi
