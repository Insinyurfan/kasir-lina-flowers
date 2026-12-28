# mto-product-availability Specification

## Purpose

Menentukan produk yang dapat dibuat sesuai pesanan dan memberi pelanggan perkiraan waktu pengerjaan yang konsisten dari pemilihan barang hingga penerimaan pesanan.

## Requirements

### Requirement: Aktivasi MTO dan perlindungan stok lama

Sistem MUST mengaktifkan MTO melalui pilihan eksplisit per produk. Angka stok MUST NOT menentukan mode, ketersediaan, kapasitas, harga, estimasi atau jumlah yang boleh dipesan untuk MTO.

#### Scenario: Peralihan produk lama
- **WHEN** data lama dimuat setelah pembaruan dan Owner memilih satu produk untuk dijadikan MTO
- **THEN** produk lain tetap mengikuti aturan lama dan seluruh nilai stok awal tetap utuh, termasuk 0 dan 99999
- **AND** mengedit atau mengarsipkan produk MTO tidak menimpa stok yang tersimpan

#### Scenario: Produk baru tanpa stok fisik
- **WHEN** Owner membuat produk MTO yang tersedia tanpa mengisi stok
- **THEN** produk dapat dipesan sesuai statusnya dan tidak ada angka pengganti yang ditampilkan sebagai persediaan
- **AND** kembali ke mode lama memerlukan peninjauan dan konfirmasi stok oleh Owner

#### Scenario: Hak kelola
- **WHEN** Admin atau Tamu mencoba menyisipkan perubahan mode, status MTO atau rentang produksi melalui operasi apa pun
- **THEN** sistem menolak seluruh perubahan tersebut dengan 403 dan tanpa sesi membalas 401
- **AND** Admin tetap dapat menjual, menambah produk dan varian sesuai izin lama serta mengarsipkan dan memulihkan produk

### Requirement: Status efektif produk dan pilihan varian

Sistem MUST membedakan tersedia, pre-order, sementara tidak tersedia, tersembunyi dan arsip. Produk yang ditutup MUST mengalahkan izin pada varian. Pembeli hanya dapat memilih varian sah milik produk tersebut.

#### Scenario: Satu warna tidak dapat dibuat
- **WHEN** warna merah sementara tidak tersedia, biru mengikuti produk tersedia dan hijau tersembunyi
- **THEN** merah terlihat tanpa aksi pesan, biru bisa dipilih dan hijau tidak muncul dalam respons katalog, pencarian maupun detail publik
- **AND** pesanan yang langsung mengirim ID hijau, merah atau varian milik produk lain ditolak

#### Scenario: Induk menutup pesanan
- **WHEN** produk diarsipkan, disembunyikan atau dinyatakan tidak tersedia saat varian masih berstatus tersedia
- **THEN** penjualan baru untuk kombinasi tersebut ditolak termasuk dari keranjang lama
- **AND** produk arsip dan tersembunyi tidak tampil kepada publik, sedangkan produk sementara tidak tersedia tetap terlihat

#### Scenario: Semua varian ditutup
- **WHEN** tidak ada varian yang dapat dipesan pada produk yang memiliki variasi
- **THEN** sistem tidak menawarkan pemesanan tanpa varian sebagai jalan masuk
- **AND** produk dengan semua varian tersembunyi tidak muncul di katalog publik

### Requirement: Perkiraan waktu produksi yang dapat disesuaikan

Sistem SHALL menggunakan rentang awal 2–4 hari kalender untuk MTO. Owner dapat menggantinya di tingkat toko, produk dan varian. Estimasi produksi MUST terpisah dari pengiriman dan tenggat pengrajin.

#### Scenario: Pewarisan dan perubahan sementara
- **WHEN** toko memakai 2–4 hari, produk memakai 3–5 dan varian merah memakai 5–7
- **THEN** merah menampilkan 5–7 hari dan varian tanpa pengaturan menampilkan 3–5 hari termasuk akhir pekan
- **AND** menghapus pengaturan khusus mengembalikan rentang dari tingkat di atasnya

#### Scenario: Pre-order karena kendala bahan
- **WHEN** Owner menetapkan pre-order dengan rentang pengerjaan khusus yang sah
- **THEN** pelanggan melihat keterangan pre-order dan rentang yang berlaku sebelum mengirim pesanan
- **AND** penyimpanan rentang sebagian, pecahan, negatif, terbalik atau pre-order tanpa rentang khusus ditolak utuh

#### Scenario: Beberapa barang dikerjakan bersamaan
- **WHEN** satu pesanan berisi barang MTO dengan rentang 2–4 dan 5–7 hari
- **THEN** rincian menunjukkan masing-masing rentang dan perkiraan gabungan 5–7 hari untuk satu pengiriman
- **AND** perubahan berikutnya tidak mengubah estimasi yang telah diterima

### Requirement: Konsistensi keranjang dan jumlah

Sistem MUST mempertahankan jumlah MTO yang sah saat menambah, mengganti pilihan dan memuat ulang. Besaran pcs atau nominal MUST NOT memicu konfirmasi khusus, harga grosir otomatis atau penambahan hari otomatis.

#### Scenario: Pesanan besar dan stok nol
- **WHEN** pengguna memesan 1, 12, 13, 24, 25, 99, 100 atau 7200 pcs yang valid pada MTO tersedia dengan stok lama nol
- **THEN** jumlah tetap sama setelah disimpan dan dimuat ulang, tanpa pemotongan menurut stok atau batas lama 99 pcs

#### Scenario: Kuantitas tidak valid
- **WHEN** jumlah nol, negatif, pecahan atau hasil perhitungan melewati batas bilangan yang dapat disimpan
- **THEN** sistem menolak permintaan dengan penjelasan yang dapat ditindaklanjuti tanpa membulatkan, memotong atau membuang sebagian isi pesanan

#### Scenario: Keranjang usang atau gagal dimuat
- **WHEN** status atau estimasi berubah setelah penambahan barang atau pembacaan ulang gagal
- **THEN** pengguna diminta meninjau perubahan atau mencoba lagi tanpa menimpa keranjang tersimpan
- **AND** transaksi baru ditahan hingga pilihan sah, tanpa membocorkan rincian tersembunyi, harga internal atau angka stok ke publik dan Tamu

### Requirement: Validasi akhir dan transaksi campuran

Sistem MUST memeriksa ulang status serta estimasi terkini pada pengajuan, revisi, penerimaan dan penjualan baru. Sistem MUST menjaga keutuhan seluruh operasi dan hanya menerapkan aturan stok lama pada baris non-MTO.

#### Scenario: Permintaan menunggu ketika bahan habis
- **WHEN** produk ditutup setelah pembeli mengajukan request dan staf kemudian mencoba menerimanya
- **THEN** permintaan bertahan dalam status Menunggu tanpa transaksi, pengurangan stok atau notifikasi keberhasilan
- **AND** penolakan oleh staf dan revisi sah oleh pembeli tetap dimungkinkan

#### Scenario: Rentang berubah atau dua operasi bertabrakan
- **WHEN** pemanggil mengirim versi lama atau pengaturan MTO berubah sebelum operasi memperoleh hak menyimpan
- **THEN** perubahan relevan memicu konflik 409 dan peninjauan ulang tanpa mencatat sebagian pesanan
- **AND** bila penerimaan tersimpan dahulu, perubahan berikutnya tidak menulis ulang pesanan yang diterima

#### Scenario: Penjualan campuran
- **WHEN** penjualan sah mencakup produk MTO dan produk lama
- **THEN** hanya produk lama mengikuti aturan pengurangan stok yang berlaku pada jalur itu, tanpa reservasi atau pengurangan stok MTO
- **AND** kegagalan satu baris membatalkan seluruh penjualan termasuk pembayaran awal dan pengurangan stok

### Requirement: Kompatibilitas kasir dan dokumen lama

Sistem MUST menjaga izin, harga negosiasi, satuan, label, arsip, produksi manual dan histori yang telah tercatat saat mode atau ketersediaan berubah.

#### Scenario: Koreksi atau cetak ulang setelah penutupan produk
- **WHEN** Owner mengoreksi bagian lain dari nota atau staf mencetak ulang setelah produk berubah status
- **THEN** baris yang tidak dikoreksi tetap memuat identitas, varian, harga, jumlah, satuan, subtotal, label dan centang packing lama
- **AND** pembayaran, laporan dan pekerjaan terkait tetap konsisten

#### Scenario: Pesanan tanpa pengrajin
- **WHEN** staf menerima pesanan MTO yang sah dan menyelesaikan produksi secara manual
- **THEN** packing dan pengiriman dapat dilanjutkan tanpa penugasan, setoran atau pencatatan upah
