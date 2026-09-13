## Purpose

Memungkinkan perangkat kasir menghubungkan dirinya ke printer termal Bluetooth 58mm dari dalam aplikasi, menguji hasil cetaknya, lalu mencetak struk penjualan dan surat jalan langsung ke printer itu tanpa melewati dialog cetak sistem.

## ADDED Requirements

### Requirement: Menghubungkan printer dari dalam aplikasi

Aplikasi SHALL menyediakan halaman konfigurasi printer termal yang dapat memulai pemilihan perangkat Bluetooth, dan MUST hanya memulainya sebagai tanggapan atas tindakan pengguna yang disengaja. Setelah sebuah perangkat dipilih dan berhasil tersambung, aplikasi SHALL menampilkan nama perangkat itu beserta status sambungannya.

#### Scenario: Kasir memilih printer untuk pertama kali
- **WHEN** kasir membuka konfigurasi printer lalu menekan tombol hubungkan
- **THEN** aplikasi menampilkan pemilih perangkat Bluetooth milik peramban
- **AND** setelah kasir memilih printernya, aplikasi menampilkan nama printer itu dengan status tersambung

#### Scenario: Kasir membatalkan pemilihan perangkat
- **WHEN** kasir menutup pemilih perangkat tanpa memilih apa pun
- **THEN** aplikasi kembali ke keadaan semula tanpa pesan galat
- **AND** konfigurasi printer yang tersimpan sebelumnya (bila ada) tidak berubah

#### Scenario: Printer dipilih tapi tidak bisa disambungkan
- **WHEN** kasir memilih perangkat yang sedang mati atau di luar jangkauan
- **THEN** aplikasi menampilkan pesan bahwa printer tidak dapat dihubungi
- **AND** menyebutkan langkah yang bisa dicoba: nyalakan printer, dekatkan, atau pasangkan dulu lewat setelan Bluetooth perangkat

### Requirement: Konfigurasi printer melekat pada perangkat

Konfigurasi printer SHALL disimpan per perangkat kasir, bukan per akun pengguna. Aplikasi MUST mengingat printer yang terakhir dikonfigurasi pada perangkat itu sehingga kunjungan berikutnya tidak perlu memilih ulang dari daftar.

#### Scenario: Pengguna lain login di perangkat yang sama
- **WHEN** kasir lain login di HP yang printernya sudah dikonfigurasi
- **THEN** printer itu tetap terkonfigurasi dan siap dipakai

#### Scenario: Pengguna yang sama membuka di perangkat lain
- **WHEN** kasir yang sama login di perangkat yang belum pernah dikonfigurasi
- **THEN** aplikasi menampilkan keadaan "belum ada printer" dan menawarkan untuk menghubungkan

#### Scenario: Kembali setelah aplikasi ditutup
- **WHEN** kasir membuka lagi aplikasi di perangkat yang sama setelah sesi sebelumnya ditutup
- **THEN** printer yang tersimpan ditampilkan sebagai printer terpilih
- **AND** bila sambungan belum hidup, aplikasi menyambungkan kembali saat cetak diminta tanpa memaksa kasir memilih ulang dari daftar, sejauh peramban mengizinkan

### Requirement: Test print

Halaman konfigurasi SHALL menyediakan tombol test print yang mengirim satu cetakan contoh ke printer yang sedang terkonfigurasi. Hasilnya MUST memperlihatkan identitas toko dan contoh bentuk baris struk, sehingga kasir bisa menilai kualitas cetak dan kelurusan kertas tanpa membuat transaksi palsu.

#### Scenario: Test print berhasil
- **WHEN** kasir menekan test print pada printer yang tersambung
- **THEN** printer mengeluarkan cetakan contoh
- **AND** aplikasi menampilkan konfirmasi bahwa cetakan sudah dikirim

#### Scenario: Test print saat printer tidak terjangkau
- **WHEN** kasir menekan test print sementara printer mati atau menjauh
- **THEN** aplikasi menampilkan pesan gagal yang menyebutkan printer tidak terjangkau
- **AND** tidak menampilkan konfirmasi berhasil

#### Scenario: Test print sebelum ada printer
- **WHEN** belum ada printer yang dikonfigurasi
- **THEN** tombol test print tidak dapat ditekan

### Requirement: Mencetak struk lewat Bluetooth

Halaman struk SHALL menyediakan aksi cetak Bluetooth yang berdiri sendiri, terpisah dari aksi cetak sistem yang sudah ada. Aksi cetak sistem MUST tetap tersedia dan perilakunya tidak berubah, sehingga kasir dapat memilih jalur mana pun pada setiap cetakan.

#### Scenario: Cetak struk ke printer termal
- **WHEN** kasir membuka struk lalu menekan cetak Bluetooth dengan printer terkonfigurasi
- **THEN** struk keluar dari printer termal
- **AND** dialog cetak sistem tidak muncul

#### Scenario: Jalur cetak lama tetap utuh
- **WHEN** kasir menekan tombol cetak yang lama
- **THEN** dialog cetak sistem muncul seperti sebelumnya, terlepas dari ada tidaknya printer Bluetooth terkonfigurasi

#### Scenario: Menekan cetak Bluetooth tanpa printer terkonfigurasi
- **WHEN** kasir menekan cetak Bluetooth padahal belum ada printer tersimpan
- **THEN** aplikasi mengarahkan kasir ke konfigurasi printer
- **AND** tidak menampilkan galat teknis

### Requirement: Isi cetakan setia pada struk di layar

Cetakan Bluetooth SHALL memuat isi yang sama dengan struk yang tampil di layar: identitas dan logo toko, nomor transaksi, tanggal, kasir, pelanggan, rincian barang, dan catatan penutup. Bila struk sedang dalam mode surat jalan, cetakan MUST ikut menyembunyikan harga satuan, subtotal, dan total, persis seperti tampilannya di layar.

#### Scenario: Mode struk penjualan
- **WHEN** kasir mencetak struk dalam mode penjualan
- **THEN** cetakan memuat harga satuan, subtotal tiap barang, dan total keseluruhan

#### Scenario: Mode surat jalan
- **WHEN** kasir mencetak struk dalam mode surat jalan
- **THEN** cetakan memuat rincian barang dan jumlahnya tanpa harga maupun total

#### Scenario: Toko belum memasang logo struk
- **WHEN** pengaturan toko tidak memiliki logo struk
- **THEN** cetakan tetap keluar dengan nama toko sebagai kepala, tanpa ruang kosong menggantung

#### Scenario: Nama barang lebih panjang dari lebar kertas
- **WHEN** sebuah barang bernama panjang dicetak
- **THEN** namanya dipotong ke baris berikutnya, bukan terpangkas hilang atau meluber keluar kertas

### Requirement: Keterusterangan pada peramban yang tidak mendukung

Pada peramban tanpa dukungan Web Bluetooth — termasuk seluruh peramban di iOS — aplikasi MUST TIDAK menampilkan aksi cetak Bluetooth dan konfigurasi printer seolah dapat dipakai. Aplikasi SHALL menjelaskan secara singkat bahwa peramban tersebut tidak mendukungnya dan menunjuk aksi cetak sistem sebagai gantinya.

#### Scenario: Membuka struk di iPhone
- **WHEN** kasir membuka halaman struk lewat peramban di iOS
- **THEN** aksi cetak Bluetooth tidak ditawarkan sebagai tombol yang bisa ditekan
- **AND** aksi cetak sistem tetap tersedia dan berfungsi

#### Scenario: Membuka konfigurasi printer di peramban tak didukung
- **WHEN** kasir membuka halaman konfigurasi printer di peramban tanpa Web Bluetooth
- **THEN** halaman menerangkan bahwa fitur ini butuh Chrome atau Edge di Android, Windows, macOS, atau Linux
- **AND** menyebutkan bahwa struk tetap bisa dicetak lewat tombol cetak biasa

### Requirement: Kegagalan cetak harus terlihat

Bila pengiriman cetakan gagal atau sambungan terputus di tengah jalan, aplikasi MUST memberi tahu kasir bahwa cetakan tidak selesai. Aplikasi SHALL NOT menampilkan keadaan berhasil untuk cetakan yang tidak terkirim.

#### Scenario: Sambungan putus saat mencetak
- **WHEN** printer mati atau menjauh di tengah pengiriman cetakan
- **THEN** aplikasi menampilkan pesan bahwa cetakan gagal diselesaikan
- **AND** kasir dapat mencoba mencetak lagi tanpa memuat ulang halaman

#### Scenario: Mencetak dua kali berturut-turut
- **WHEN** kasir menekan cetak Bluetooth dua kali berurutan dengan cepat
- **THEN** cetakan tidak tumpang tindih atau tercampur
- **AND** aplikasi mencegah cetakan kedua berjalan sebelum yang pertama selesai
