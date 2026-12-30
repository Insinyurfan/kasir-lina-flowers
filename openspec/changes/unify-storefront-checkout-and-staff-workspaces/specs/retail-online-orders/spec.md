## ADDED Requirements

### Requirement: Snapshot checkout memisahkan kontak, billing dan dasar ongkir

Pesanan baru MUST menyimpan nama depan/belakang dan email pembeli, tujuan pengiriman Indonesia, pilihan billing sama/berbeda beserta alamat billing yang disetujui, tarif kurir dasar, tambahan biaya kirim, biaya kirim pembeli, diskon, versi kebijakan, dan total yang diterima pembeli. Snapshot MUST tetap dapat dibaca setelah konfigurasi berubah serta MUST tidak menimpa atau mengarang billing pada pesanan lama. Data pribadi MUST hanya tersedia bagi pihak berwenang dan pembeli dengan bukti akses aktif.

#### Scenario: Billing sama dengan pengiriman

- **WHEN** pembeli memilih billing sama dengan pengiriman
- **THEN** snapshot menyimpan pilihan itu dan alamat efektif yang disetujui tanpa formulir kedua

#### Scenario: Billing berbeda

- **WHEN** pembeli mengisi alamat penagihan berbeda yang sah
- **THEN** snapshot menyimpan keduanya terpisah tanpa mengubah tarif berdasarkan alamat pengiriman

#### Scenario: Pesanan lama tanpa billing

- **WHEN** staf membaca pesanan yang dibuat sebelum perubahan
- **THEN** tampilan menunjukkan billing belum dicatat dan tidak menebak alamat baru

#### Scenario: Tarif berubah sesudah order

- **WHEN** tarif kurir atau kebijakan tambahan berubah setelah order sah dibuat
- **THEN** komponen dan total snapshot order tetap sama, dan biaya kurir aktual dicatat terpisah
