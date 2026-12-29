## Purpose

Memastikan tagihan dan status pembayaran retail berasal dari Midtrans yang terverifikasi, dengan hasil yang dapat dipulihkan tanpa menggandakan order, voucher, atau penjualan.

## ADDED Requirements

### Requirement: Tagihan unik hanya untuk order sah

Pembeli yang membuktikan akses order MAY meminta atau melanjutkan satu percobaan pembayaran aktif untuk total order yang terkunci. Server MUST menentukan nominal, referensi, lingkungan, dan masa berlaku; kredensial rahasia MUST tidak diberikan ke browser. Saat konfigurasi atau gate belum siap, sistem MUST tidak membuat tagihan. Permintaan berulang MUST mengembalikan percobaan yang sama atau keadaan menunggu rekonsiliasi, bukan tagihan aktif kedua.

#### Scenario: Checkout belum dirilis
- **WHEN** tamu meminta tagihan saat gate mati atau kredensial belum siap
- **THEN** tidak ada percobaan atau panggilan provider baru

#### Scenario: Pembeli kembali ke order
- **WHEN** tamu sah mengulangi permintaan saat pembayaran lama masih aktif
- **THEN** referensi lama dilanjutkan tanpa menambah tagihan aktif

### Requirement: Dana diverifikasi sebelum status lunas

Server MUST memverifikasi autentisitas notifikasi dan mengonfirmasi status resmi provider sebelum mengubah order. Referensi, merchant, lingkungan, mata uang dan nominal MUST sesuai snapshot. Hanya status sukses yang sah dan status risiko `accept` bila disertakan provider yang MAY menandai order `PAID` dan klaim voucher `REDEEMED` satu kali. Callback browser, notifikasi ganda, pending terlambat, atau respons tidak dikenal MUST NOT membuat penjualan atau mengubah status lunas.

#### Scenario: Notifikasi sah berulang
- **WHEN** provider mengirim settlement yang sama lebih dari sekali
- **THEN** order hanya sekali menjadi lunas dan klaim voucher sekali menjadi terpakai

#### Scenario: Nominal atau tanda tangan salah
- **WHEN** notifikasi tidak autentik atau status resmi berbeda dari total terkunci
- **THEN** order tidak menjadi lunas dan anomali dicatat untuk staf

#### Scenario: Status terlambat
- **WHEN** pending atau expire lama datang setelah order lunas
- **THEN** status lunas tidak diturunkan

### Requirement: Kegagalan dan pemulihan dapat ditelusuri

Status gagal atau kedaluwarsa yang sudah definitif MUST menutup percobaan dan melepaskan hak voucher `RESERVED` yang belum lunas. Pembayaran ulang setelah itu MUST melalui checkout baru dengan persetujuan total terbaru. Status belum ditemukan atau respons jaringan tidak pasti MUST tetap dapat direkonsiliasi tanpa membuka tagihan kedua. Satu order hanya memiliki satu percobaan pada fase ini. Bila dana pada percobaan yang sudah ditutup ternyata terverifikasi, dana itu MUST terlihat sebagai anomali untuk penyelesaian staf tanpa penjualan kedua. Tamu hanya boleh melihat status dan tautan bayar milik order yang dibuktikan.

#### Scenario: Snap belum memilih metode
- **WHEN** pemeriksaan resmi belum menemukan transaksi Snap yang baru dibuat
- **THEN** percobaan tetap berstatus tidak pasti atau siap, tanpa dianggap gagal definitif

#### Scenario: Pembayaran definitif gagal
- **WHEN** provider memastikan percobaan gagal atau kedaluwarsa tanpa pembayaran
- **THEN** kuota voucher yang tertahan dilepaskan sekali dan order tidak menjadi penjualan
