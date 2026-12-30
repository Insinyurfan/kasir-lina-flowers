## MODIFIED Requirements

### Requirement: Pemeriksaan kesiapan retail

Sistem MUST menghitung kesiapan tampilan, penambahan ke keranjang, dan checkout setiap produk serta varian dari data terbaru secara terpisah. Nama, foto, identitas URL, ketersediaan, dan harga retail per pcs yang sah MUST cukup untuk menampilkan pilihan awal dari galeri tanpa mewajibkan deskripsi, kategori, berat, atau dimensi per pcs. Data yang belum ada MUST tetap kosong dan diberi alasan kepada Owner, bukan diganti pengukuran buatan. Checkout MUST tetap tertahan bila profil paket dan prasyarat pengiriman yang berlaku belum siap. Pilihan yang diarsipkan atau disembunyikan MUST tetap tidak terbit.

#### Scenario: Satu variasi belum siap

- **WHEN** produk mempunyai Biru berfoto dan berharga sah, sedangkan Merah belum mempunyai harga retail sah
- **THEN** Owner melihat alasan per variasi dan hanya Biru yang dapat ditampilkan sebagai pilihan berharga
- **AND** Merah tetap dapat dikelola tanpa menjadi pilihan beli

#### Scenario: Kesiapan berubah setelah diterbitkan

- **WHEN** harga aktif dinonaktifkan, foto dihapus, profil paket tidak tersedia, atau status berubah sesudah publikasi
- **THEN** pilihan yang kehilangan syarat tampilan tidak muncul sebagai pilihan beli, sedangkan kekurangan profil paket menahan checkout
- **AND** alasan terbaru tersedia bagi Owner tanpa mengubah rincian penjualan yang sudah tercatat

#### Scenario: Banyak pesanan

- **WHEN** jumlah pesanan besar namun sah dipilih pada produk MTO yang siap
- **THEN** kesiapan produk tetap mengikuti data dan status, tanpa ambang review karena jumlah pcs atau nominal

#### Scenario: Produk galeri belum diukur per pcs

- **WHEN** produk aktif memiliki foto dan harga retail sah tetapi berat serta dimensi per pcs kosong
- **THEN** produk tetap dapat tampil di etalase dan masuk keranjang
- **AND** penawaran ongkir hanya siap bila profil paket standar atau aturan khusus yang sah dapat melayani jumlah itu

## ADDED Requirements

### Requirement: Inisialisasi katalog galeri tanpa mengubah kasir

Sistem MUST menyiapkan produk yang saat rilis terlihat di galeri utama sebagai pilihan retail dengan identitas URL stabil, foto lama, dan harga awal yang terpisah dari harga POS. Inisialisasi MUST idempoten, memberi ringkasan pengecualian kepada Owner, serta MUST NOT mengubah ID produk, stok, harga POS, nota, atau transaksi lama. Produk uji simulasi MUST ditarik dengan pemeriksaan rujukan sebelum katalog nyata menjadi jalur utama.

#### Scenario: Semua produk galeri disiapkan

- **WHEN** inisialisasi dijalankan pada produk aktif yang terlihat di `/`
- **THEN** tiap produk dan varian yang mempunyai harga sah dapat ditemukan di `/toko` dengan foto dan harga per pcs awal
- **AND** rerun tidak membuat harga, slug, kategori, atau produk ganda

#### Scenario: Produk uji mempunyai rujukan

- **WHEN** contoh `[UJI]` mempunyai rujukan pesanan atau transaksi saat pembersihan
- **THEN** pembersihan berhenti tanpa menghapus rujukan atau produk lain
