## MODIFIED Requirements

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
