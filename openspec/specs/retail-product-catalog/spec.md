# retail-product-catalog Specification

## Purpose

Memastikan produk Lina Flowers dapat disiapkan dan diterbitkan secara selektif untuk katalog retail dengan data, foto, harga, ukuran, dan ketersediaan yang dapat diperiksa.

## Requirements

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

### Requirement: Kategori dan identitas katalog

Sistem MUST menyediakan kategori katalog yang terpisah dari kelompok pengrajin, identitas URL yang unik, dan deskripsi produk. Produk lama MUST tetap dapat dibaca walaupun data katalog baru belum dilengkapi.

#### Scenario: Produk lama tanpa kategori
- **WHEN** skema baru diterapkan pada produk POS lama
- **THEN** produk tetap ada dengan ID, harga, satuan, foto, dan transaksi semula
- **AND** produk dinyatakan belum siap untuk retail sampai informasi wajib diisi

#### Scenario: Nama produk berubah
- **WHEN** Owner mengganti nama produk yang sudah mempunyai identitas URL
- **THEN** identitas URL tetap stabil dan tautan lama tetap merujuk produk yang sama
- **AND** identitas yang sama tidak dapat dipakai produk lain

#### Scenario: Kategori masih digunakan
- **WHEN** sebuah kategori masih dirujuk produk dan Owner mencoba menghapusnya
- **THEN** sistem menolak penghapusan tanpa mengubah produk
- **AND** kategori dapat dinonaktifkan untuk pilihan baru sambil mempertahankan rujukan lama

### Requirement: Data fisik produk dan variasi

Sistem SHALL menyimpan berat fisik per pcs serta panjang, lebar, dan tinggi yang diukur. Varian MAY mempunyai satu set ukuran khusus. Nilai yang belum diukur MUST tetap kosong dan MUST NOT diganti angka contoh atau hasil tebakan.

#### Scenario: Pengukuran belum tersedia
- **WHEN** produk atau varian belum ditimbang atau diukur
- **THEN** Owner melihat alasan data pengiriman belum siap
- **AND** operasi POS dan histori lama tetap berjalan tanpa ukuran tersebut

#### Scenario: Varian lebih berat
- **WHEN** bando bermutiara mempunyai berat dan ukuran khusus yang sah
- **THEN** pemeriksaan varian memakai ukuran khusus itu
- **AND** varian lain tetap memakai ukuran induk yang telah diukur

#### Scenario: Ukuran tidak sah
- **WHEN** klien mengirim angka nol, negatif, pecahan yang melampaui ketelitian, nilai terlalu besar, atau hanya sebagian dari empat ukuran varian
- **THEN** penyimpanan ditolak utuh tanpa menimpa ukuran sebelumnya

### Requirement: Kanal dan penerbitan selektif

Sistem MUST memberi Owner pilihan eksplisit untuk penggunaan POS dan publikasi retail. Semua produk lama MUST tetap aktif untuk POS dan belum diterbitkan ke retail sesudah penambahan skema. Arsip dan status MTO tetap berlaku terlepas dari kanal.

#### Scenario: Migrasi dan aktivasi awal
- **WHEN** produk lama dimuat setelah pembaruan
- **THEN** izin POS tetap seperti sebelumnya dan publikasi retail bernilai mati
- **AND** harga retail yang sudah diatur tidak menerbitkan produk dengan sendirinya

#### Scenario: Produk khusus retail
- **WHEN** Owner memilih retail saja pada produk yang siap
- **THEN** produk dapat tampil pada katalog retail dan tidak muncul sebagai pilihan penjualan baru pada POS
- **AND** nota, packing, laporan, dan cetak ulang dari transaksi POS terdahulu tetap tersedia

#### Scenario: Produk disembunyikan atau diarsipkan
- **WHEN** produk terbit disembunyikan, ditutup sementara, atau diarsipkan
- **THEN** keputusan tampil dan dapat dibeli mengikuti status efektif yang sah
- **AND** arsip dan pilihan tersembunyi tidak dapat dibeli melalui pengiriman ID langsung

### Requirement: Pemeriksaan kesiapan retail

Sistem MUST menghitung kesiapan setiap produk dan varian dari data terbaru. Owner MUST dapat melihat alasan spesifik seperti harga, satuan, kategori, deskripsi, foto, berat, dimensi, dan ketersediaan. Publikasi hanya dapat dilakukan ketika pilihan yang diterbitkan memenuhi syarat yang disepakati.

#### Scenario: Satu variasi belum siap
- **WHEN** produk mempunyai Biru yang lengkap dan Merah tanpa harga atau foto
- **THEN** Owner melihat kesiapan per variasi dan hanya Biru yang dapat diterbitkan
- **AND** Merah tetap dapat dikelola tanpa keluar sebagai pilihan retail

#### Scenario: Kesiapan berubah setelah diterbitkan
- **WHEN** harga aktif dinonaktifkan, foto dihapus, ukuran dikosongkan, atau status berubah sesudah publikasi
- **THEN** pilihan yang tidak lagi siap hilang dari pilihan beli retail pada pembacaan berikutnya
- **AND** alasan terbaru tersedia bagi Owner tanpa mengubah rincian penjualan yang sudah tercatat

#### Scenario: Banyak pesanan
- **WHEN** jumlah pesanan besar namun sah dipilih pada produk MTO yang siap
- **THEN** kesiapan produk tetap mengikuti data dan status, tanpa ambang review karena jumlah pcs atau nominal

### Requirement: Batas keluaran dan hak pengelolaan

Sistem SHALL menjaga API katalog manual dan Tamu yang sudah ada. Keluaran retail baru MUST dibatasi pada produk terbit dan data yang diperlukan pelanggan. Pengelolaan kanal, kategori, ukuran, dan identitas katalog MUST dibatasi kepada Owner.

#### Scenario: Keluaran publik dan internal
- **WHEN** pelanggan membaca katalog retail
- **THEN** ia hanya menerima produk serta varian terbit yang sah beserta harga retail, foto, deskripsi, status, dan estimasi yang boleh ditampilkan
- **AND** harga grosir, tarif pengrajin, stok numerik, patokan pelanggan, produk arsip, dan data staf tidak ikut dikirim

#### Scenario: Peran tidak berwenang
- **WHEN** Admin atau Tamu mencoba menerbitkan produk atau mengubah data katalog khusus Owner melalui API langsung maupun edit gabungan
- **THEN** tindakan ditolak tanpa efek sebagian
- **AND** Admin tetap dapat memakai operasi produk dan POS lama yang diizinkan

#### Scenario: Keranjang dan dokumen yang sudah ada
- **WHEN** pilihan POS dimatikan atau produk retail ditarik setelah ada transaksi dan keranjang lama
- **THEN** penjualan baru mengikuti kanal saat ini, sedangkan transaksi lama tetap dapat dicetak ulang
- **AND** keranjang lama perlu ditinjau sebelum transaksi baru tanpa membuang baris lain
