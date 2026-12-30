## ADDED Requirements

### Requirement: Produk simulasi untuk peninjauan retail

Produk simulasi retail MUST diberi identitas dan penjelasan yang jelas sebagai data uji. Produk ini MUST tampil hanya pada etalase retail, bukan pada katalog permintaan manual atau daftar produk untuk penjualan POS. Permintaan manual langsung dan checkout retail MUST menolak produk simulasi. Katalog manual dan riwayat produk lama MUST tetap dapat digunakan. Produk simulasi MUST dapat ditarik kembali tanpa mengubah produk lama.

#### Scenario: Dua contoh retail ditinjau publik
- **WHEN** pengunjung membuka etalase retail yang berisi produk simulasi
- **THEN** kartu dan detail menandai produk serta harga sebagai data uji
- **AND** pilihan tanpa varian maupun dengan varian dapat diperiksa

#### Scenario: Pengunjung membuka katalog permintaan manual
- **WHEN** katalog manual atau katalog Tamu dibaca setelah contoh retail diterbitkan
- **THEN** produk simulasi tidak disertakan
- **AND** produk lama tetap tampil menurut aturan yang sudah berlaku

#### Scenario: Operator membuka daftar POS
- **WHEN** operator membuka daftar produk untuk penjualan POS
- **THEN** produk simulasi retail tidak tersedia untuk penjualan POS

#### Scenario: Produk uji dikirim lewat API pesanan
- **WHEN** pelanggan mencoba mengajukan produk simulasi melalui API permintaan manual atau checkout retail
- **THEN** pengajuan ditolak tanpa membuat pesanan
