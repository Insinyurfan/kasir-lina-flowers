# internal-api-boundaries Specification

## Purpose

Menjaga agar setiap pemanggil API Lina Flowers hanya menerima data dan melakukan tindakan yang sesuai dengan haknya, sambil mempertahankan katalog publik, pesanan manual dan operasional staf.

## Requirements

### Requirement: Batas akses per operasi dan cabang

Sistem MUST membatasi akses berdasarkan metode, tujuan operasi, peran, objek, dan kolom yang diizinkan. Cabang yang tidak terdaftar sebagai publik MUST menolak akses anonim. Penolakan MUST terjadi sebelum perubahan data bisnis, inisialisasi struktur, pengiriman notifikasi atau penyimpanan berkas.

#### Scenario: Permintaan internal tanpa sesi sah
- **WHEN** pemanggil tanpa sesi sah meminta cabang internal termasuk master produk, varian lengkap, kode pelanggan atau pengaturan penuh
- **THEN** sistem membalas 401 tanpa data internal maupun efek tulis

#### Scenario: Peran tidak berwenang
- **WHEN** akun bersesi meminta operasi staf di luar hak perannya
- **THEN** sistem membalas 403 tanpa menyertakan data yang diminta atau menjalankan operasi tersebut

#### Scenario: Tujuan operasi ambigu
- **WHEN** satu permintaan mencampur pilihan cabang publik dan privat yang tidak kompatibel
- **THEN** sistem menolak kombinasi tersebut tanpa memilih respons yang lebih luas atau memulai mutasi

### Requirement: Katalog dan informasi toko untuk publik

Sistem SHALL menyediakan katalog aktif dan informasi merek minimum tanpa login. Respons publik MUST mengecualikan produk arsip, angka stok internal, harga grosir, tarif varian, data pribadi dan informasi diagnostik layanan.

#### Scenario: Pengunjung membuka katalog dan login
- **WHEN** pengunjung membuka beranda atau login
- **THEN** halaman dapat menampilkan merek, logo publik dan kontak toko yang ditujukan untuk publik tanpa pengaturan cetak privat
- **AND** pembacaan tersebut tidak membuat pengaturan baru maupun mengubah struktur data

#### Scenario: Produk dengan variasi dan foto
- **WHEN** pengunjung melihat katalog produk aktif
- **THEN** ia melihat identitas produk, foto, pilihan variasi dan indikator ketersediaan tanpa harga internal atau jumlah stok termasuk dalam data variasi

#### Scenario: Jumlah permintaan tidak dapat dipenuhi
- **WHEN** pengajuan manual ditolak oleh validasi ketersediaan lama
- **THEN** pesan meminta penyesuaian tanpa mengungkap saldo stok, informasi basis data atau konfigurasi layanan

### Requirement: Kepemilikan pesanan manual

Sistem MUST membatasi akses berdasarkan kode saja pada status dan ringkasan barang tanpa identitas, kontak, catatan internal, nomor transaksi atau harga. Akses pembeli ke harga yang sudah disetujui dan revisi item MUST memerlukan kecocokan kode dan nomor terdaftar pada pesanan yang sama. Pelacakan TRX MUST memerlukan kecocokan telepon dan tidak memberikan hak perubahan.

#### Scenario: Pengajuan dan pembukaan kode yang dibagikan
- **WHEN** pembeli membuat pesanan tanpa akun dan membagikan kodenya
- **THEN** pengajuan menghasilkan satu kode dan penerima kode hanya dapat melihat ringkasan terbatas
- **AND** kode saja tidak dapat mengubah isi pesanan

#### Scenario: Harga berdasarkan status
- **WHEN** pembeli mencocokkan kode dan nomor terdaftar dengan benar
- **THEN** harga dan subtotal hanya tersedia untuk order yang sudah diterima dengan harga final
- **AND** order Menunggu atau Ditolak tidak mengungkap harga acuan atau total

#### Scenario: Revisi sah selama Menunggu
- **WHEN** bukti yang cocok dikirim bersama revisi item pada order yang masih Menunggu
- **THEN** hanya isi order tersebut yang diperbarui dengan validasi dan penghitungan ulang yang berlaku tanpa membuat pesanan kedua

#### Scenario: Revisi bersamaan dengan keputusan staf
- **WHEN** persetujuan atau penolakan dan perubahan item berlangsung bersamaan
- **THEN** keputusan hanya berlaku terhadap rincian yang benar-benar ditinjau, permintaan yang sudah tidak sesuai mendapat konflik 409 dan tidak ada perubahan sebagian, transaksi ganda atau revisi setelah keputusan

#### Scenario: Pelacakan dan bukti yang tidak sesuai
- **WHEN** pelanggan mengirim nomor TRX dan telepon yang cocok
- **THEN** sistem hanya menampilkan pelacakan yang diizinkan tanpa akses staf, hak revisi atau harga negosiasi
- **AND** bukti yang salah atau objek tidak ditemukan menghasilkan kegagalan umum yang sama tanpa membuat order baru

#### Scenario: Pembatasan verifikasi
- **WHEN** pemanggil melampaui batas percobaan verifikasi yang berlaku
- **THEN** sistem membalas 429 tanpa mengungkap keberadaan pesanan atau mengubahnya

### Requirement: Isolasi keranjang dan Tamu internal

Keranjang MUST dibatasi pada pengguna terautentikasi dan ruang pakai yang diizinkan. Tamu SHALL tetap dapat melihat dan menyusun permintaan produk melalui WhatsApp. Tamu MUST NOT menerima data POS, harga khusus, stok numerik, akun lain atau informasi operasi staf melalui keranjang maupun endpoint lain.

#### Scenario: Tamu memuat ulang halaman produk
- **WHEN** Tamu menambah produk tersedia, menyimpan keranjang produk dan memuat ulang
- **THEN** barang dan kuantitas yang sah tetap tersedia untuk permintaan WhatsApp tanpa harga internal atau angka stok master

#### Scenario: Perpindahan pengguna atau ruang pakai
- **WHEN** dua pengguna menggunakan perangkat yang sama atau Tamu meminta keranjang POS
- **THEN** tidak ada keranjang milik pihak lain yang dibaca, ditimpa atau dikosongkan
- **AND** Tamu tidak mendapatkan akses POS dan kegagalan pemuatan tidak menimpa keranjang tersimpan

#### Scenario: Data operasional di luar lingkup Tamu
- **WHEN** Tamu meminta dashboard, transaksi, piutang, pelanggan, tugas produksi, pengeluaran, log, notifikasi staf atau unggahan operasional
- **THEN** sistem menolak tanpa memberikan data operasi maupun menyimpan media

### Requirement: Akun, profil dan identitas staf

Sistem MUST memisahkan administrasi akun, pembacaan profil sendiri, dan pilihan kasir minimum. Hanya Owner dapat mengelola akun lain sesuai perlindungan Owner utama. Peran asing MUST ditolak tanpa memperoleh hak Admin.

#### Scenario: Pemilik profil memperbarui dirinya
- **WHEN** pengguna bersesi membaca atau memperbarui profil sendiri dengan verifikasi yang disyaratkan
- **THEN** hanya profilnya yang tersedia dan ia tidak memperoleh kewenangan baru melalui edit sendiri

#### Scenario: Pemilih kasir pada input nota
- **WHEN** Admin atau Owner memilih kasir pada input transaksi manual
- **THEN** pilihan berisi identitas dan label kasir seperlunya tanpa mengungkap profil lengkap atau memberi akses kelola akun
- **AND** aktor audit tetap pengguna sesi walau label kasir historis berbeda

#### Scenario: Peran di luar daftar
- **WHEN** Owner memasukkan peran yang tidak didukung saat membuat atau mengedit akun
- **THEN** sistem menolak masukan tanpa menyimpan perubahan
- **AND** akun yang memiliki peran tidak dikenal tidak memperoleh akses operasional staf

### Requirement: Hak staf atas katalog dan histori

Sistem SHALL mempertahankan penjualan, negosiasi dan penambahan produk atau varian baru oleh Owner dan Admin. Perubahan harga dasar, satuan, barcode dan varian lama serta penghapusan permanen produk atau varian MUST dibatasi untuk Owner pada seluruh jalur. Hak operasi tidak mengesampingkan pemeriksaan integritas.

#### Scenario: Admin melayani penjualan
- **WHEN** Admin menambah varian baru lewat POS, mengatur harga pelanggan atau mengarsipkan dan memulihkan produk
- **THEN** tindakan yang sah tetap tersedia tanpa memberi izin mengubah harga dasar atau varian lama

#### Scenario: Perubahan gabungan atau jalur alternatif
- **WHEN** Admin mencoba mengubah kolom terlindungi bersama kolom umum, mengubah varian lama atau menghapus permanen melalui jalur koleksi atau per ID
- **THEN** operasi terlarang ditolak utuh sebelum perubahan apa pun
- **AND** perubahan sah atas informasi umum saja mempertahankan nilai terlindungi termasuk barcode

#### Scenario: Pemisahan operasional dan koreksi histori
- **WHEN** Admin mencatat transaksi, pembayaran, packing, pengiriman atau mencetak dokumen sesuai izin
- **THEN** operasi sah tetap berfungsi tanpa kewajiban administrasi upah baru dan data kontak yang dibatasi tetap tersamarkan dalam respons terkait
- **AND** Admin tidak dapat mengubah isi histori, menghapus penjualan, mengubah pengaturan toko, menghapus log atau membuka laporan khusus Owner

### Requirement: Isolasi notifikasi menurut peran

Sistem MUST membatasi pembacaan dan perubahan notifikasi pada kotak masuk peran sesi, termasuk pilihan banyak item dan seluruh kotak masuk. Identitas pengirim staf MUST berasal dari sesi. Kejadian publik hanya dapat memicu pemberitahuan bisnis yang telah ditentukan.

#### Scenario: Operasi kolektif lintas peran
- **WHEN** pengguna meminta perubahan banyak notifikasi dengan sebagian objek di luar lingkupnya
- **THEN** seluruh operasi ditolak dan tidak ada tanda baca atau visibilitas yang berubah

#### Scenario: Pengirim dan target yang sah
- **WHEN** staf mengirim pemberitahuan yang diizinkan atau pembeli menyelesaikan pengajuan manual
- **THEN** identitas sumber dan tujuan mengikuti sesi atau kejadian bisnis yang sah tanpa kewenangan memilih identitas pihak lain
- **AND** melihat, menandai dibaca dan menyembunyikan pesan hanya memengaruhi kotak masuk yang diizinkan

### Requirement: Penanganan sesi dan kegagalan publik

Sistem MUST menutup akses internal saat konfigurasi sesi khusus tidak tersedia. Kegagalan verifikasi pelanggan MUST tetap berada dalam alur publik. Informasi privat dan bukti verifikasi MUST NOT disajikan kembali kepada pengguna lain melalui cache, URL atau log.

#### Scenario: Konfigurasi sesi tidak lengkap
- **WHEN** konfigurasi khusus sesi staf tidak tersedia
- **THEN** sistem tidak menerbitkan maupun menerima sesi staf dengan sumber konfigurasi lain dan tidak menampilkan detail konfigurasi

#### Scenario: Perbedaan kegagalan publik dan staf
- **WHEN** verifikasi pelanggan gagal dalam pengajuan, revisi atau pelacakan
- **THEN** pengguna tetap berada pada alur publik tanpa dialihkan ke login staf atau kehilangan sesi internal yang masih sah
- **AND** sesi internal kedaluwarsa pada operasi terlindungi tetap mengarahkan staf untuk login ulang

#### Scenario: Penggunaan perangkat bersama
- **WHEN** pengguna keluar dan pengguna lain membuka kembali halaman atau hasil sebelumnya
- **THEN** data privat pengguna pertama tidak ditampilkan kembali dan nomor verifikasi tidak tertinggal di URL atau penyimpanan browser aplikasi
