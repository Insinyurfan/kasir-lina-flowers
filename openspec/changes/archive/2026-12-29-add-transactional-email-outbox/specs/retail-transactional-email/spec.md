## Purpose

Mengirim email transaksi retail yang dapat dipulihkan tanpa mengulang order, pembayaran atau refund, sambil melindungi bukti akses pesanan tamu.

## ADDED Requirements

### Requirement: Email mengikuti peristiwa bisnis tersimpan

Order baru, tautan bayar tersedia, pelunasan, kedaluwarsa, refund terkonfirmasi, rotasi bukti akses dan resi baru MUST menghasilkan paling banyak satu pekerjaan email untuk setiap peristiwa bisnis unik. Pekerjaan MUST disimpan bersama transisi bisnis yang relevan; percobaan pengiriman ulang MUST NOT memicu ulang transisi, voucher, penjualan atau refund. Isi email MUST memakai snapshot atau status yang sudah sah, tanpa menyatakan pembayaran pending sebagai lunas atau refund diterima sebagai selesai.

#### Scenario: Notifikasi pembayaran berulang
- **WHEN** webhook sah yang sama diproses dua kali
- **THEN** status order dan pekerjaan email pelunasan hanya tercatat satu kali

#### Scenario: Email gagal setelah pembayaran lunas
- **WHEN** provider email gagal saat order sudah `PAID`
- **THEN** order dan klaim voucher tetap lunas; pekerjaan email dapat ditinjau dan dicoba ulang

### Requirement: Bukti akses tamu terlindungi di email dan antrean

Pesan awal dan rotasi akses MAY mengirim kode serta bukti akses aktif melalui email tujuan order. Bukti MUST dienkripsi selama menunggu pengiriman, tidak disimpan sebagai teks biasa di order, audit, URL atau log, dan isi sensitif MUST dihapus dari antrean setelah pengiriman definitif. Pekerjaan lama MUST NOT mengirim bukti yang sudah dicabut. Link pelacakan MUST tetap meminta bukti akses di formulir, tanpa token pada URL.

#### Scenario: Akses diputar sebelum email awal terkirim
- **WHEN** Owner menerbitkan kunci baru sebelum pekerjaan email awal diproses
- **THEN** pekerjaan awal tidak mengirim kunci yang sudah dicabut

#### Scenario: Pengunjung hanya mengetahui tautan email
- **WHEN** pengunjung membuka tautan pelacakan tanpa bukti akses
- **THEN** rincian pesanan tetap tidak terbuka

### Requirement: Pengiriman dan pemulihan mencegah pengulangan berbahaya

Pekerja MUST mengklaim pekerjaan secara atomik, menggunakan identitas pengiriman yang stabil, membatasi percobaan, dan membedakan kegagalan pasti dari hasil jaringan ambigu. Pengiriman paralel atau pemanggilan jadwal berulang MUST NOT membuat pekerjaan baru atau mengirim dua instruksi bersamaan. Hasil ambigu yang sudah melewati jendela deduplikasi provider MUST menunggu tinjauan Owner, bukan dikirim otomatis lagi. Owner/Admin MUST dapat melihat status serta kesalahan aman; hanya Owner MAY memutuskan tindakan manual setelah pemeriksaan bukti provider.

#### Scenario: Dua pekerja mengeksekusi antrean bersama
- **WHEN** dua pemanggil mencoba mengirim pekerjaan yang sama bersamaan
- **THEN** hanya satu pemanggil memperoleh klaim pengiriman

#### Scenario: Batas deduplikasi terlewati
- **WHEN** hasil pengiriman masih ambigu setelah jendela aman provider
- **THEN** pekerjaan masuk tinjauan manual tanpa percobaan otomatis baru

### Requirement: Aktivasi email terpisah dari aplikasi lain

Tanpa konfigurasi, kunci enkripsi atau gate email, sistem MUST NOT mengirim email provider. Halaman staf MUST menampilkan alasan konfigurasi belum siap tanpa membocorkan rahasia. Checkout yang memerlukan email bukti awal MUST tidak dibuka sebelum kunci enkripsi dan mekanisme pengiriman tersedia. POS dan katalog permintaan manual MUST tetap bekerja.

#### Scenario: Provider belum dikonfigurasi
- **WHEN** pekerjaan email ada tetapi gate email mati atau kredensial tidak ada
- **THEN** tidak ada panggilan provider dan status order tidak berubah
