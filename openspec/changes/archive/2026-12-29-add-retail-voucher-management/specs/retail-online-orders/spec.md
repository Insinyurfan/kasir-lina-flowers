## ADDED Requirements

### Requirement: Snapshot promo order terpisah dari harga katalog

Jika voucher dipakai, order MUST menyimpan kode, jenis, nominal dan potongan aktual yang disetujui bersama hak penggunaan yang ditahan. Perubahan voucher setelah order dibuat MUST NOT mengubah komponen total order. Status klaim MUST dapat diproses sekali saat pembayaran, pembatalan atau refund; order menunggu pembayaran tetap MUST NOT menjadi penjualan POS.

#### Scenario: Admin mengubah voucher setelah checkout
- **WHEN** admin mengubah nominal atau menonaktifkan kode setelah order sah tersimpan
- **THEN** snapshot order dan tagihan yang sudah disetujui tetap sama

