## Purpose

Menyimpan pilihan produk retail bagi pengunjung tanpa akun sambil mempertahankan harga dan ketersediaan terkini, terpisah dari keranjang permintaan manual serta kasir.

## Requirements

### Requirement: Keranjang retail tamu yang terpisah

Sistem MUST menyediakan keranjang retail tanpa login yang bertahan setelah muat ulang pada perangkat yang sama. Keranjang retail MUST terpisah dari keranjang permintaan manual, POS, dan keranjang Tamu internal. Produk serta pilihan berbeda MUST menjadi baris berbeda, sedangkan penambahan pilihan yang sama MUST menggabungkan jumlah pcs.

#### Scenario: Tambah dan muat ulang
- **WHEN** pelanggan menambahkan dua kali pilihan varian yang sama lalu memuat ulang `/toko/keranjang`
- **THEN** satu baris dengan jumlah gabungan tetap tersedia tanpa login
- **AND** keranjang permintaan manual di `/` tidak berubah

#### Scenario: Variasi berbeda
- **WHEN** pelanggan menambahkan dua varian dari produk yang sama
- **THEN** keduanya menjadi baris terpisah dengan foto, harga, status, dan estimasi masing-masing

### Requirement: Pilihan dan jumlah yang sah

Sistem MUST mengizinkan penambahan hanya dari pilihan retail yang sedang terbit dan dapat dipesan. Jumlah MUST berupa bilangan bulat positif dalam pcs; perubahan jumlah, penghapusan, dan pengosongan keranjang MUST tersedia. Keranjang MUST NOT mengubah stok, menciptakan permintaan manual, atau mengirim pesanan.

#### Scenario: Produk sementara tidak tersedia
- **WHEN** pelanggan memilih varian yang terlihat tetapi tidak dapat dipesan
- **THEN** tindakan tambah ditolak dengan alasan yang jelas tanpa mengubah isi keranjang

#### Scenario: Jumlah tidak sah
- **WHEN** pelanggan memasukkan nol, pecahan, nilai negatif, atau jumlah yang membuat perhitungan melebihi batas nominal yang sah
- **THEN** perubahan ditolak tanpa membulatkan atau mengubah baris yang sudah benar

### Requirement: Harga dan status selalu ditinjau ulang

Sistem MUST membaca ulang katalog retail publik tanpa cache bisnis ketika keranjang dibuka atau halaman aktif kembali. Harga, nama, foto, status, dan estimasi yang ditampilkan sebagai data terkini MUST berasal dari katalog tersebut, bukan dari nilai tersimpan di browser. Baris yang harga, status, atau estimasinya berubah MUST ditandai untuk ditinjau; produk atau pilihan yang ditarik MUST tetap dapat dihapus tanpa mengungkap rincian lama sebagai informasi kini.

#### Scenario: Harga berubah
- **WHEN** harga pilihan diubah setelah pelanggan menyimpannya
- **THEN** keranjang menampilkan harga baru dan menandai perubahan sebelum pelanggan menyatakan telah meninjau
- **AND** harga lama tidak dipakai sebagai total berlaku

#### Scenario: Produk ditarik atau tidak tersedia
- **WHEN** produk diarsipkan, varian disembunyikan, atau status pilihan menjadi tidak tersedia
- **THEN** baris tidak dapat dianggap siap untuk checkout mendatang dan dapat dihapus
- **AND** rincian produk yang sudah ditarik tidak diambil dari API internal atau keranjang manual

#### Scenario: Katalog gagal dimuat
- **WHEN** katalog retail gagal dibaca
- **THEN** keranjang memberi aksi coba lagi dan tidak menyajikan harga atau ketersediaan tersimpan sebagai data terkini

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
