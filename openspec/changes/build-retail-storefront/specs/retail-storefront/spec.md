## Purpose

Menyediakan etalase dan detail produk retail publik agar pelanggan dapat menemukan pilihan yang diterbitkan serta memahami harga per pcs, ketersediaan, dan estimasi produksi sebelum alur pembelian tersedia.

## ADDED Requirements

### Requirement: Jalur publik retail yang terpisah

Sistem MUST menyediakan etalase retail di `/toko` dan detail berdasarkan identitas URL stabil di `/toko/p/[slug]` tanpa mewajibkan login. Katalog permintaan manual di `/` beserta tautan, keranjang, pengajuan, dan pelacakannya MUST tetap berfungsi. Navigasi retail MUST membedakan alur retail dari permintaan manual atau grosir.

#### Scenario: Pengunjung tanpa akun
- **WHEN** pengunjung membuka `/toko` atau tautan detail retail secara langsung tanpa sesi staf
- **THEN** halaman yang sesuai dapat dibaca tanpa dialihkan ke login
- **AND** navigasi staf maupun data operasional tidak muncul sebagai bagian dari etalase

#### Scenario: Alur manual lama
- **WHEN** pelanggan membuka `/`, tautan lama, atau keranjang permintaan manual setelah etalase retail ditambahkan
- **THEN** alur manual tetap memakai perilaku, penyimpanan, dan permintaan yang sudah berlaku
- **AND** entri dari etalase retail tidak bercampur dengan keranjang manual

### Requirement: Penemuan produk retail

Etalase MUST menampilkan hanya produk dan pilihan yang sah untuk publikasi retail. Setiap kartu MUST menampilkan identitas, foto, kategori bila ada, harga retail per pcs, serta ketersediaan dan estimasi produksi yang berlaku. Harga awal pada produk dengan beberapa pilihan MUST dinyatakan sebagai harga mulai dari pilihan termurah yang tampil.

#### Scenario: Produk dengan beberapa harga
- **WHEN** satu produk terbit mempunyai pilihan yang tampil dengan harga retail berbeda
- **THEN** kartu menampilkan harga terendah sebagai “Mulai dari” per pcs
- **AND** harga grosir, stok numerik, tarif pengrajin, serta rincian internal tidak tampil

#### Scenario: Produk tidak dapat dipesan sementara
- **WHEN** produk retail tetap terlihat tetapi seluruh pilihan yang tampil sementara tidak tersedia
- **THEN** kartu menjelaskan bahwa produk belum dapat dipesan tanpa menyatakan stok fisik atau kapasitas pengrajin

#### Scenario: Katalog belum berisi produk terbit
- **WHEN** tidak ada produk retail yang memenuhi syarat tampil
- **THEN** pengunjung mendapat keadaan kosong yang jelas, tanpa kartu produk contoh atau harga buatan

### Requirement: Pencarian, filter, urutan, dan pemuatan bertahap

Etalase MUST mendukung pencarian produk, filter kategori dan ketersediaan, serta urutan terbaru, nama, harga terendah, dan harga tertinggi. Hasil yang cocok MUST dapat dijelajahi bertahap pada layar kecil maupun besar. Pencarian dan filter MUST memakai hanya data retail yang boleh tampil.

#### Scenario: Gabungan kriteria
- **WHEN** pelanggan mencari nama produk, memilih satu kategori, lalu memilih hanya yang dapat dipesan
- **THEN** hasil memenuhi ketiga kriteria secara bersamaan
- **AND** perubahan urutan tidak mengembalikan produk yang disembunyikan atau tidak terbit

#### Scenario: Urutan harga produk bervarian
- **WHEN** pelanggan mengurutkan katalog menurut harga
- **THEN** setiap produk dibandingkan berdasarkan harga awal dari pilihan yang tampil, dengan hasil stabil ketika harga sama

#### Scenario: Tidak ada hasil dan daftar panjang
- **WHEN** filter menghasilkan nol produk atau daftar melebihi tampilan awal
- **THEN** keadaan tanpa hasil dibedakan dari kegagalan pemuatan
- **AND** pelanggan dapat memuat seluruh hasil yang cocok secara bertahap tanpa produk terduplikasi

### Requirement: Detail dan pemilihan variasi

Halaman detail MUST menampilkan deskripsi, galeri foto, pilihan varian yang tampil, harga retail per pcs untuk pilihan yang dipilih, status ketersediaan, dan estimasi produksi yang relevan. Foto khusus varian MUST mengikuti pilihan varian. Pilihan yang sementara tidak dapat dipesan MUST terlihat sebagai tidak tersedia; pilihan tersembunyi MUST NOT ditampilkan. Estimasi produksi MUST dibedakan dari waktu pengiriman.

#### Scenario: Pemilihan varian
- **WHEN** pelanggan memilih varian yang mempunyai foto, harga, status atau rentang produksi khusus
- **THEN** detail memperbarui informasi pilihan tersebut secara konsisten
- **AND** galeri menampilkan foto varian sesuai aturan galeri yang berlaku

#### Scenario: Pilihan tanpa varian
- **WHEN** produk retail yang sah tidak mempunyai varian wajib
- **THEN** detail menampilkan harga dan status pilihan produk tanpa meminta varian yang tidak ada

#### Scenario: Slug tidak ada atau produk ditarik
- **WHEN** pengunjung membuka slug yang tidak ada atau produk yang tidak lagi sah untuk katalog retail
- **THEN** halaman tidak mengungkap rincian produk tersebut dan menyediakan jalan kembali ke etalase

### Requirement: Informasi tahap pembelian dan pemulihan

Etalase MUST menyatakan dengan jelas bahwa checkout retail dan ongkir otomatis belum tersedia pada fase ini. Sistem MUST NOT menampilkan tindakan pembelian atau pembayaran yang seolah dapat diselesaikan ketika alurnya belum tersedia. Kegagalan membaca katalog MUST ditampilkan dengan cara yang dapat dicoba ulang tanpa mengganti data dengan harga atau ketersediaan tebakan.

#### Scenario: Pelanggan mencari ongkir atau checkout
- **WHEN** pelanggan membaca detail sebelum keranjang dan checkout retail tersedia
- **THEN** halaman menjelaskan bahwa biaya pengiriman dihitung pada checkout mendatang dan tidak mengklaim ongkir final
- **AND** tidak ada tombol beli atau bayar yang membawa ke alur retail yang belum selesai

#### Scenario: Katalog gagal dimuat
- **WHEN** layanan katalog retail tidak dapat diakses atau membalas galat
- **THEN** halaman menjelaskan kegagalan, menyediakan coba lagi, dan tidak menampilkan produk atau harga dari sumber lain sebagai pengganti
