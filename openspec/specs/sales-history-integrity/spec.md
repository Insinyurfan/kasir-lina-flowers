# sales-history-integrity Specification

## Purpose

Menjaga agar penghentian, perubahan atau penghapusan produk dan varian tidak merusak histori pembelian dan penjualan, dokumen yang telah diterbitkan, laporan atau pekerjaan yang terkait.

## Requirements

### Requirement: Perlindungan melalui semua jalur hapus produk

Sistem MUST memeriksa izin dan keutuhan histori di server pada kedua jalur hapus permanen. Produk yang dirujuk oleh rincian transaksi atau permintaan pesanan MUST tetap tersimpan, terlepas dari status produk, pembayaran, produksi, pesanan maupun kelengkapan salinan historis.

#### Scenario: Owner mencoba menghapus produk tercatat
- **WHEN** Owner mengirim DELETE melalui koleksi atau per ID untuk produk pada penjualan lama atau baru, termasuk penjualan tanpa penugasan
- **THEN** keduanya mengembalikan 409 dengan alasan yang dapat dipahami dan arahan Arsipkan untuk produk aktif
- **AND** produk, detail, relasi, foto dan status arsip tetap utuh tanpa log keberhasilan hapus

#### Scenario: Hanya ada permintaan pembelian pelanggan
- **WHEN** suatu produk hanya dirujuk oleh permintaan Menunggu, Ditolak atau Diterima, termasuk yang tidak memiliki tautan transaksi
- **THEN** sistem menolak hapus permanen dengan 409 dan menjaga item, status, kode serta riwayat permintaan

#### Scenario: Pemanggil tidak berwenang
- **WHEN** pemanggil tanpa sesi sah, Admin atau Tamu mencoba menghapus produk atau varian melalui jalur khusus Owner
- **THEN** sistem mengembalikan 401 tanpa sesi sah atau 403 tanpa hak, sebelum mengungkap keberadaan objek atau data terkait

#### Scenario: Produk yang benar-benar bebas rujukan
- **WHEN** Owner mengonfirmasi penghapusan produk yang tidak mempunyai histori, keranjang, tarif, harga pelanggan atau rujukan lain yang perlu dipertahankan
- **THEN** penghapusan dapat berhasil dengan efek terbatas pada produk dan data miliknya yang aman dilepas
- **AND** pengulangan untuk objek yang sudah tidak ada menghasilkan 404 tanpa penghapusan atau log keberhasilan kedua

#### Scenario: Keamanan penghapusan tidak dapat dibuktikan
- **WHEN** produk masih memiliki rujukan operasional yang bisa terhapus atau tertinggal tanpa induk, atau pemeriksaan rujukan gagal
- **THEN** sistem menahan penghapusan tanpa menghapus rujukan untuk meloloskannya
- **AND** konflik rujukan memberi 409 dan gangguan pemeriksaan memberi galat umum yang dapat dicoba kembali tanpa detail layanan

### Requirement: Arsip dan pemulihan yang tidak merusak histori

Sistem SHALL mempertahankan aksi arsip dan pemulihan yang sudah tersedia bagi Owner dan Admin. Penghapusan yang ditolak MUST NOT otomatis mengarsipkan atau memulihkan produk.

#### Scenario: Produk aktif dihentikan
- **WHEN** staf memilih Arsipkan setelah penolakan atau langsung dari halaman produk
- **THEN** produk keluar dari daftar aktif, tetap dapat ditemukan pada arsip dan tetap terbaca dari transaksi serta dokumen lama

#### Scenario: Menghapus atau memulihkan produk arsip
- **WHEN** Owner mencoba menghapus produk arsip yang mempunyai histori
- **THEN** server menolak dengan 409 dan menjelaskan bahwa produk sudah diarsipkan tanpa menawarkan pengarsipan ulang
- **AND** pemulihan yang dipilih terpisah mengembalikan produk dengan identitas yang sama tanpa mengubah rincian terdahulu

### Requirement: Keutuhan variasi dan pembaruan gabungan

Sistem MUST mencegah penghilangan varian yang masih dirujuk, baik melalui hapus langsung maupun dengan mengeluarkannya dari daftar varian saat mengedit produk. Identitas produk induk dan varian MUST cocok.

#### Scenario: Varian yang pernah dipakai dikeluarkan dari produk
- **WHEN** Owner menghapus varian yang dirujuk langsung atau menyimpan daftar tanpa varian tersebut bersama perubahan nama, harga atau foto
- **THEN** sistem menolak seluruh perubahan dengan 409, mempertahankan daftar, nilai master serta media sebelumnya, dan menjelaskan pilihan mempertahankan varian atau mengarsipkan produk

#### Scenario: Varian bebas dan rujukan lama
- **WHEN** Owner menghapus varian bebas dari produk yang mempunyai histori hanya untuk varian lain yang teridentifikasi jelas
- **THEN** sistem dapat menghapus varian bebas tersebut tanpa memengaruhi rincian varian lain
- **AND** bila ada hubungan lama yang ambigu dan dampaknya belum dapat dipastikan, sistem menolak tindakan yang berisiko

#### Scenario: Perubahan nama dan harga yang diizinkan
- **WHEN** nama, harga, satuan dasar, foto atau nama varian pada master berubah secara sah
- **THEN** perubahan berlaku pada penggunaan master berikutnya dan tidak mengganti identitas, harga, jumlah, satuan, subtotal atau label pada transaksi terdahulu

### Requirement: Sumber informasi historis setiap baris

Sistem MUST mempertahankan nama produk, variasi termasuk keadaan tanpa varian, harga efektif, jumlah, satuan dan subtotal yang disepakati saat transaksi. Label pelanggan MUST tetap terpisah dari variasi. Data yang tidak dapat dibuktikan MUST NOT dinyatakan sebagai fakta historis.

#### Scenario: Transaksi POS dan input manual
- **WHEN** staf yang berwenang mencatat penjualan baru dari POS atau nota manual dengan harga khusus dan beberapa baris produk yang sama
- **THEN** setiap baris mempertahankan keenam rincian dan label masing-masing sesudah master berubah, termasuk perbedaan satuan dan harga hasil negosiasi

#### Scenario: Penerimaan pesanan manual
- **WHEN** staf menerima versi permintaan yang telah ditinjau setelah nama pada master berubah
- **THEN** transaksi mempertahankan identitas item yang ditinjau, harga final terkonfirmasi, jumlah, satuan yang berlaku saat penerimaan dan subtotal tanpa menambah harga varian dua kali
- **AND** kode publik dan pelacakan tetap mengikuti pembatasan akses Phase 0.2

#### Scenario: Baris lama yang kelengkapan datanya berbeda
- **WHEN** detail lama memiliki sebagian nilai tercatat tetapi nama atau satuan asli tidak dapat dibuktikan
- **THEN** nilai yang tersedia dipertahankan, sumber cadangan dapat dikenali oleh staf, dan kekosongan yang tidak dapat diisi tetap ditandai sebagai tidak diketahui
- **AND** perubahan master berikutnya tidak mengganti nilai pembanding yang telah diamankan, dan penghapusan berisiko tetap ditolak

#### Scenario: Koreksi sah pada nota yang sama
- **WHEN** Owner melakukan koreksi yang sudah diizinkan pada satu baris atau staf mengubah status, packing maupun pembayaran
- **THEN** rincian historis yang tidak dikoreksi beserta identitas baris dan centang packing yang masih berlaku tetap utuh
- **AND** baris baru pada koreksi memperoleh rincian historis sendiri tanpa memperluas hak koreksi

### Requirement: Konsistensi laporan dan dokumen

Sistem MUST menjaga identitas dan nilai masing-masing baris di riwayat, laporan dan dokumen sesudah perubahan katalog. Pemeriksaan MUST meliputi rincian, total, status pembayaran dan keterkaitan transaksi dengan periode serta filter yang sama.

#### Scenario: Pembanding nota dua baris
- **WHEN** nota lunas berisi Alfa 2 pcs dengan harga Rp4.000 dan Beta Merah 2 lusin dengan harga Rp18.000 diperiksa ulang setelah arsip, pemulihan, perubahan master atau penolakan hapus
- **THEN** kedua baris tetap ada dengan subtotal Rp8.000 dan Rp36.000 serta total Rp44.000 dan pembayaran yang sama
- **AND** laporan item dan nilai penjualan untuk nota tersebut tetap sesuai meskipun nama atau harga katalog sudah berubah

#### Scenario: Cetak ulang dan unduh
- **WHEN** staf menampilkan kembali nota A4, struk termal, label, unduhan atau surat jalan
- **THEN** setiap dokumen mempertahankan rincian historis yang memang ditampilkan oleh formatnya, termasuk kode pelanggan dan format pecahan gross bila relevan
- **AND** kolom harga dan kontak yang dibatasi tetap tersembunyi pada keluaran yang tidak berhak menampilkannya

### Requirement: Keutuhan saat operasi berjalan bersamaan

Sistem MUST menjaga konsistensi antara pemeriksaan rujukan dan mutasi, termasuk ketika transaksi atau pesanan baru masuk bersamaan. Penolakan atau kegagalan MUST NOT meninggalkan perubahan sebagian yang disebabkan oleh penghapusan.

#### Scenario: Penghapusan bersaing dengan penggunaan baru
- **WHEN** penyimpanan pesanan, penjualan atau rujukan varian berlangsung bersamaan dengan penghapusan master yang sama
- **THEN** jika rujukan tersimpan lebih dahulu, penghapusan ditolak, dan jika master sudah dihapus lebih dahulu, pembuatan rujukan gagal dengan aman
- **AND** tidak ada detail yatim, transaksi tanpa rincian, pengurangan stok tanpa penjualan atau notifikasi keberhasilan semu akibat konflik

#### Scenario: Ketergantungan produksi dan keuangan
- **WHEN** produk terkait nota dengan pembayaran sebagian atau penuh, packing, tugas tanpa setoran atau tugas yang sudah memiliki setoran dan pencairan upah
- **THEN** arsip dan percobaan penghapusan tidak mengubah pembayaran, piutang, penugasan, setoran, saldo, pencairan atau pengeluaran terkait
- **AND** pesanan tanpa pencatatan pengrajin tetap bisa diproses, dikemas dan dikirim secara manual
