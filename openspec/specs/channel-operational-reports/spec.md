## Purpose

Menyediakan laporan operasional lintas kanal yang dapat ditelusuri dan menggunakan tanggal WIB tanpa menetapkan kebijakan omzet atau laba resmi.

## Requirements

### Requirement: Laporan kanal memakai sumber penjualan tunggal dan periode WIB
Sistem SHALL menghitung ringkasan transaksi dari Transaction tepat satu kali per id dan mengelompokkan kanal POS, MANUAL, RETAIL, serta LEGACY tanpa menebak kanal historis. Kanal tak dikenal SHALL ditandai untuk pemeriksaan, bukan dimasukkan ke LEGACY. Filter harian dan bulanan pada laporan dan dashboard lama SHALL memakai batas kalender WIB yang konsisten.

#### Scenario: Transaksi retail memiliki order sumber
- **WHEN** satu OnlineOrder lunas menghasilkan satu Transaction retail dalam rentang laporan
- **THEN** total gabungan bertambah sekali dari Transaction dan rincian dapat menunjukkan kode order sumber

#### Scenario: Penjualan di sekitar tengah malam WIB
- **WHEN** transaksi terjadi pada 00:30 WIB
- **THEN** transaksi masuk ke hari kalender WIB yang baru

### Requirement: Pembayaran dan refund tidak menggandakan penjualan
Sistem SHALL menampilkan penerimaan Payment menurut tanggal bayar terpisah dari nilai transaksi menurut tanggal jual. Refund retail SHALL dikurangkan hanya jika status CONFIRMED dan dikelompokkan menurut tanggal konfirmasi, tanpa memutasi histori Transaction atau Payment.

#### Scenario: Cicilan dan refund lintas bulan
- **WHEN** pembayaran dan konfirmasi refund terjadi pada bulan setelah transaksi
- **THEN** nilai transaksi tetap pada bulan jual, sedangkan penerimaan dan refund muncul pada bulan kejadiannya

### Requirement: Komponen retail dan biaya kurir dapat direkonsiliasi
Sistem SHALL menampilkan subtotal barang, diskon barang, packing, ongkir, diskon ongkir dan total snapshot dari sale retail yang bertaut ke order. Biaya kurir aktual SHALL dilabeli biaya tercatat dan dihitung per paket tanpa mengganti tagihan pelanggan. Selisih sumber SHALL terlihat sebagai pengecualian.

#### Scenario: Biaya aktual melebihi kutipan
- **WHEN** biaya kurir aktual lebih tinggi daripada ongkir pelanggan
- **THEN** laporan menunjukkan keduanya dan selisih, tanpa menambah pendapatan penjualan

### Requirement: Produksi dan pengecualian operasi terlihat terbatas
Sistem SHALL menampilkan jumlah pcs order retail lunas, disiapkan, lolos QC dan paket dikemas dari snapshot serta progres yang tersimpan. Sistem SHALL menunjukkan anomali pembayaran, refund belum final, pesanan ditahan dan data yang tidak cocok sebagai pengecualian tanpa menyebutnya laba final.

#### Scenario: Pekerjaan produksi sebagian
- **WHEN** hanya sebagian pcs lolos QC
- **THEN** ringkasan menampilkan kebutuhan, disiapkan dan QC secara terpisah

### Requirement: Hanya Owner boleh membaca dan mengekspor laporan
API SHALL memeriksa peran Owner pada server; halaman SHALL menyediakan filter periode/kanal, rincian sumber dan CSV yang berasal dari hasil API yang sama. Respons SHALL tidak di-cache secara publik.

#### Scenario: Pengunjung bukan Owner
- **WHEN** tamu atau staf lain meminta API laporan
- **THEN** API menolak akses tanpa mengirim nilai keuangan

### Requirement: Laporan Kanal berada di Marketplace

Halaman dan pintu navigasi Laporan Kanal MUST berada di `/toko/dashboard/laporan-kanal` untuk Owner dan MUST tidak ditampilkan dalam menu atau ringkasan dashboard Kasir. URL lama `/laporan-kanal` MUST mengantar Owner ke lokasi baru agar bookmark tetap berguna. Filter, ekspor CSV, perhitungan, periode WIB, dan pembatasan API Owner MUST tetap berperilaku seperti sebelumnya.

#### Scenario: Owner membuka laporan dari Marketplace
- **WHEN** Owner memilih Laporan Kanal dari navigasi Marketplace
- **THEN** halaman menampilkan filter dan ekspor yang sama tanpa berpindah ke shell Kasir

#### Scenario: Bookmark lama
- **WHEN** Owner membuka `/laporan-kanal` dari bookmark lama
- **THEN** ia sampai di lokasi Marketplace dengan sesi yang sama

#### Scenario: Akses bukan Owner
- **WHEN** Admin, Tamu, atau pengunjung tanpa sesi membuka URL laporan baru atau lama maupun API laporan
- **THEN** nilai keuangan tidak ditampilkan dan aturan akses Owner tetap ditegakkan pada server
