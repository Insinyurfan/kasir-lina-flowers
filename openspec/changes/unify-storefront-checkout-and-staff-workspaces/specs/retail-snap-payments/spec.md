## ADDED Requirements

### Requirement: Pay now membuka pembayaran untuk satu order sah

Setelah pelanggan menyetujui rincian checkout terbaru, “Pay now” MUST membuat atau memakai ulang satu order idempoten dan satu percobaan pembayaran Midtrans yang sesuai, lalu membuka halaman pembayaran resmi. Tombol itu MUST tetap tidak aktif ketika checkout, penyedia tarif, atau Midtrans belum siap. Respons jaringan ambigu MUST dapat dipulihkan melalui kode/bukti order tanpa membuat order, voucher, atau tagihan aktif kedua. Kembali dari Midtrans MUST menampilkan status yang telah diverifikasi server; callback browser saja MUST NOT menyatakan lunas.

#### Scenario: Pembayaran siap

- **WHEN** semua data sah dan Midtrans menghasilkan sesi pembayaran untuk total terkunci
- **THEN** pembeli langsung diarahkan ke pembayaran resmi dari checkout dan tetap dapat kembali ke status order

#### Scenario: Klik dua kali

- **WHEN** pelanggan mengirim “Pay now” dua kali untuk maksud checkout yang sama
- **THEN** hanya satu order dan satu percobaan pembayaran aktif yang digunakan

#### Scenario: Midtrans sementara gagal

- **WHEN** order berhasil tersimpan tetapi pembuatan sesi pembayaran gagal atau tidak pasti
- **THEN** pembeli mendapat jalan pemulihan dengan bukti order dan tidak melihat klaim telah lunas
