# channel-pricing-and-product-units Specification

## Purpose

Menentukan harga eceran per pcs secara independen dan memastikan satuan, negosiasi grosir, serta rincian penjualan Lina Flowers tetap konsisten.

## Requirements

### Requirement: Harga retail produk dan varian

Sistem MUST menyediakan harga retail per pcs dalam rupiah bulat positif. Satu kombinasi produk, pilihan, kanal dan satuan hanya boleh memiliki satu harga aktif. Untuk inisialisasi katalog dari produk yang saat ini tampil di galeri, sistem MUST membuat harga awal satu kali dari harga dasar atau harga varian absolut per gross yang tersimpan, dibagi faktor 144 dan dibulatkan ke rupiah terdekat. Hasil MUST dapat diperiksa dan diganti Owner tanpa mengubah harga POS. Setelah inisialisasi, perubahan harga gross, patokan pelanggan, atau histori transaksi MUST NOT mengubah harga retail secara otomatis.

#### Scenario: Produk baru atau lama belum diberi harga

- **WHEN** produk baru mempunyai harga Rp216.000 per gross tetapi belum ikut inisialisasi dan belum diberi harga eceran
- **THEN** pemeriksaan retail menyatakan harga belum siap tanpa menghasilkan harga Rp1.500 per pcs secara diam-diam
- **AND** kasir tetap dapat memakai patokan gross yang berlaku

#### Scenario: Tiga varian dengan aturan berbeda

- **WHEN** harga produk Rp3.000 per pcs, Merah memiliki harga sendiri Rp3.500, Biru diatur mengikuti produk dan Hijau belum dikonfigurasi
- **THEN** pemeriksaan masing-masing menghasilkan Rp3.500, Rp3.000 dan status belum siap
- **AND** perubahan harga induk hanya memengaruhi pilihan yang mengikuti induk serta penjualan tanpa variasi yang sah

#### Scenario: Penonaktifan dan data tidak sah

- **WHEN** harga khusus varian dinonaktifkan atau harga induk yang diwarisi berhenti aktif
- **THEN** pilihan tersebut tidak menghasilkan harga retail sampai aturan sah dipilih kembali
- **AND** percobaan menyimpan harga nol, negatif, pecahan, kosong atau di luar rentang penyimpanan ditolak utuh

#### Scenario: Harga dasar nol dan varian berharga

- **WHEN** produk galeri memiliki harga induk Rp0 tetapi tiap varian mempunyai harga gross positif
- **THEN** setiap harga retail awal memakai harga gross variannya sendiri dibagi 144 dan dibulatkan, bukan harga induk Rp0

#### Scenario: Harga berubah setelah inisialisasi

- **WHEN** Owner mengubah harga gross POS atau harga retail hasil inisialisasi
- **THEN** kedua kanal tetap independen dan transaksi lama menyimpan harga snapshot semula

### Requirement: Pengaturan dan akses harga

Sistem SHALL membatasi pengaturan dan pratinjau harga retail sebelum publikasi kepada Owner. Perubahan MUST mencatat aktor sesi, sasaran, waktu serta nilai yang berubah. Penetapan harga MUST NOT menerbitkan produk atau mengubah izin staf yang sudah ada.

#### Scenario: Permintaan tanpa wewenang
- **WHEN** pemanggil mencoba membaca pengaturan atau mengirim perubahan langsung maupun melalui formulir gabungan
- **THEN** tanpa sesi sah mendapat 401 dan Admin atau Tamu yang meminta pengaturan khusus Owner mendapat 403 tanpa efek sebagian
- **AND** Admin tetap bisa menambah varian, mengatur harga pelanggan dan menjual sesuai hak sebelumnya

#### Scenario: Data untuk pengguna lain
- **WHEN** katalog publik, Tamu, keranjang atau halaman pelacakan lama dimuat setelah harga retail disiapkan
- **THEN** tidak ada harga baru, patokan grosir, data pelanggan lain atau rincian privat tambahan dalam respons maupun pesan galat
- **AND** akses ke harga final pesanan manual tetap mengikuti verifikasi dan status pesanan

### Requirement: Kepastian satuan produk

Sistem MUST membedakan pcs, lusin, setengah gross dan gross dengan faktor 1, 12, 72 dan 144 pcs. Sistem MUST menandai konversi yang belum terbukti dan menahan perhitungan baru yang bergantung padanya.

#### Scenario: Satuan asing pada data lama
- **WHEN** produk memakai satuan yang tidak dikenali atau konfigurasi faktornya tidak konsisten
- **THEN** Owner melihat satuan dan alasan perlu pemeriksaan, tanpa penggantian otomatis menjadi pcs
- **AND** harga dan nota lama tetap tersedia, sedangkan kesiapan retail ditahan sampai data diperbaiki

#### Scenario: Perubahan satuan yang tidak sah
- **WHEN** konfigurasi menduplikasi satuan atau memasukkan faktor kosong, pecahan, nonpositif atau bertentangan dengan satuan baku
- **THEN** penyimpanan ditolak tanpa mengubah konfigurasi sebelumnya atau kuantitas stok

### Requirement: Perhitungan retail oleh server

Sistem MUST menghitung harga efektif, jumlah pcs dan subtotal dari data tepercaya per pilihan. Perhitungan retail MUST NOT menggunakan diskon, mengubah estimasi, atau meminta persetujuan khusus karena jumlah atau nilai belanja.

#### Scenario: Jumlah kecil hingga besar
- **WHEN** harga aktif Rp3.000 per pcs diperiksa untuk 1, 12, 13, 24, 25, 99, 100 dan 7.200 pcs
- **THEN** semua jumlah memakai harga satuan yang sama, termasuk Rp36.000 untuk 12 dan Rp21.600.000 untuk 7.200 pcs

#### Scenario: Masukan tidak sah
- **WHEN** klien menyisipkan kanal grosir, harga, subtotal, satuan selain pcs, varian salah induk, atau melewatkan pilihan yang wajib
- **THEN** server menolak permintaan tanpa menyimpan transaksi atau mengungkap data internal
- **AND** jumlah bukan bilangan bulat positif atau nilai yang melampaui batas penyimpanan ditolak tanpa pembulatan

#### Scenario: Kesiapan dan ketersediaan
- **WHEN** sebuah pilihan mempunyai harga tetapi diarsipkan, disembunyikan atau ditutup
- **THEN** Owner dapat membedakan kesiapan harga dari alasan pilihan tidak bisa dipesan
- **AND** pratinjau tidak memberikan hak beli, mengurangi stok atau membuka jalur publik baru

### Requirement: Kompatibilitas kasir dan pesanan manual

Sistem SHALL mempertahankan prioritas harga pelanggan, harga varian absolut, pembulatan per satuan pesan, negosiasi staf dan harga akhir request lama secara terpisah dari retail.

#### Scenario: Konversi dan format cetak
- **WHEN** kasir menjual dari patokan Rp216.000 per gross
- **THEN** harga pcs, lusin, setengah gross dan gross berturut-turut Rp1.500, Rp18.000, Rp108.000 dan Rp216.000
- **AND** tiga setengah gross tampil sebagai 1½ Gross dengan subtotal Rp324.000, sementara tiga lusin dari patokan Rp280.000 per gross menghasilkan Rp69.999

#### Scenario: Patokan pelanggan dan label
- **WHEN** produk Rp4.000 dan varian Rp5.000 memiliki patokan pelanggan Rp4.500 di produk serta Rp4.200 di varian
- **THEN** dua pcs varian memakai Rp8.400, kemudian Rp9.000 tanpa patokan varian dan Rp10.000 tanpa kedua patokan
- **AND** koreksi sah Rp4.100 menghasilkan Rp8.200 dan baris label A serta B tetap terpisah setelah muat ulang

#### Scenario: Penerimaan manual
- **WHEN** staf mengonfirmasi harga akhir request berbeda dari harga retail
- **THEN** nota memakai harga final tepat sekali dan tetap mengikuti aturan ketersediaan, estimasi serta stok yang berlaku

### Requirement: Konsistensi perubahan dan histori

Sistem MUST menjaga konsistensi harga, faktor dan histori saat konfigurasi berubah atau dua operasi berjalan bersamaan. Sistem MUST NOT menyatakan faktor lama yang tidak dapat dibuktikan sebagai fakta.

#### Scenario: Penyimpanan bersamaan
- **WHEN** dua sesi mengubah kombinasi yang sama dari versi awal yang sama
- **THEN** satu perubahan tersimpan dan sesi dengan versi usang mendapat konflik serta kesempatan meninjau ulang
- **AND** pembacaan melihat satu versi lengkap tanpa harga ganda atau campuran nilai lama dan baru

#### Scenario: Koreksi, arsip dan cetak ulang
- **WHEN** harga, satuan atau status produk berubah setelah penjualan
- **THEN** baris yang dipertahankan menyimpan faktor yang terbukti pada saat penjualan beserta harga, satuan, jumlah, subtotal, label dan estimasi semula
- **AND** histori lama tanpa faktor tetap terbaca, dan penghapusan yang merusak rujukan diarahkan ke arsip
