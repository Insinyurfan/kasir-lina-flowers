## MODIFIED Requirements

### Requirement: Penemuan produk retail

Etalase MUST menampilkan hanya produk dan pilihan yang sah untuk publikasi retail. Setiap kartu MUST menampilkan identitas, foto, kategori bila ada, harga retail per pcs, serta ketersediaan dan estimasi produksi yang berlaku. Harga awal pada produk dengan beberapa pilihan MUST dinyatakan sebagai harga mulai dari pilihan termurah yang tampil. Ketika katalog kosong, etalase MUST menyediakan jalan jelas ke katalog permintaan manual tanpa menampilkan produk atau harga contoh.

#### Scenario: Produk dengan beberapa harga
- **WHEN** satu produk terbit mempunyai pilihan yang tampil dengan harga retail berbeda
- **THEN** kartu menampilkan harga terendah sebagai “Mulai dari” per pcs
- **AND** harga grosir, stok numerik, tarif pengrajin, serta rincian internal tidak tampil

#### Scenario: Produk tidak dapat dipesan sementara
- **WHEN** produk retail tetap terlihat tetapi seluruh pilihan yang tampil sementara tidak tersedia
- **THEN** kartu menjelaskan bahwa produk belum dapat dipesan tanpa menyatakan stok fisik atau kapasitas pengrajin

#### Scenario: Katalog belum berisi produk terbit
- **WHEN** tidak ada produk retail yang memenuhi syarat tampil
- **THEN** pengunjung mendapat keadaan kosong yang jelas dan tautan ke katalog permintaan manual
- **AND** tidak ada kartu produk contoh atau harga buatan

### Requirement: Informasi tahap pembelian dan pemulihan

Etalase dan detail MUST menjelaskan kesiapan pembelian sesuai status checkout aktual. Ketika checkout belum aktif atau statusnya gagal dibaca, sistem MUST NOT menyatakan bahwa pembelian atau pembayaran dapat diselesaikan. Ketika checkout aktif, sistem MUST menjelaskan bahwa ongkir dihitung dari alamat dan layanan pada checkout, tanpa mengklaim ongkir final di kartu atau detail produk. Kegagalan membaca katalog MUST ditampilkan dengan cara yang dapat dicoba ulang tanpa mengganti data dengan harga atau ketersediaan tebakan.

#### Scenario: Pelanggan mencari ongkir atau checkout
- **WHEN** pelanggan membaca detail produk dan mencari informasi ongkir atau checkout
- **THEN** halaman menjelaskan apakah pemesanan online sudah dibuka sesuai status saat itu
- **AND** biaya pengiriman dinyatakan akan dihitung berdasarkan alamat dan layanan saat checkout, tanpa mengklaim tarif final sebelum kutipan

#### Scenario: Checkout belum aktif
- **WHEN** pelanggan membaca etalase atau detail saat checkout retail tidak aktif atau statusnya gagal dibaca
- **THEN** halaman menjelaskan bahwa pemesanan online belum dibuka dan menyediakan jalur katalog manual
- **AND** tidak ada klaim ongkir final atau tombol bayar yang membawa ke alur yang belum aktif

#### Scenario: Checkout aktif
- **WHEN** pelanggan membaca etalase atau detail saat checkout retail aktif
- **THEN** halaman menjelaskan bahwa ongkir dihitung saat checkout setelah alamat dan layanan dipilih
- **AND** informasi produk tidak menyebut checkout sebagai pekerjaan fase mendatang

#### Scenario: Katalog gagal dimuat
- **WHEN** layanan katalog retail tidak dapat diakses atau membalas galat
- **THEN** halaman menjelaskan kegagalan, menyediakan coba lagi, dan tidak menampilkan produk atau harga dari sumber lain sebagai pengganti
