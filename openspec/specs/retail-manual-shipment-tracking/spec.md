## Purpose

Memungkinkan toko mencatat resi dan tautan resmi kurir secara manual agar pelanggan yang berhak dapat mengikuti paket tanpa Tracking API berbayar.

## Requirements

### Requirement: Resi paket dicatat oleh Owner

Hanya Owner MUST dapat menambah atau memperbarui resi, nama kurir, dan tautan pelacakan HTTPS per paket dari pesanan yang telah dibayar, tidak ditahan, dan memiliki rekonsiliasi ongkir aktual lengkap serta persetujuan selisih yang berlaku bila diperlukan. Perubahan MUST mencatat pelaku, waktu dan versi tanpa menulis data rahasia ke audit umum. Jumlah paket MUST mengikuti snapshot order dan nomor paket tidak boleh bertabrakan.

#### Scenario: Menyimpan resi paket
- **WHEN** Owner menyimpan data lacak sah untuk paket pada order lunas dengan rekonsiliasi yang sudah siap
- **THEN** resi dan tautan dapat dibaca pembeli yang mempunyai bukti akses aktif

#### Scenario: Order belum dibayar atau tautan tidak sah
- **WHEN** staf mencoba menambah resi pada order menunggu pembayaran, atau memberi tautan yang bukan HTTPS sah
- **THEN** perubahan ditolak dan status lama tetap utuh

#### Scenario: Rekonsiliasi belum siap
- **WHEN** paket belum mempunyai biaya aktual lengkap atau kelebihan belum disetujui Owner
- **THEN** pencatatan resi ditolak dan staf diberi alasan

### Requirement: Tautan kurir disajikan tanpa klaim pelacakan otomatis

Sistem MUST menyajikan resi serta tautan yang dimasukkan Owner sebagai informasi manual, dan MUST tidak menyatakan status paket diperbarui otomatis. Tautan MUST aman untuk dibuka di tab baru tanpa membawa bukti akses retail.

#### Scenario: Paket mempunyai tautan lacak
- **WHEN** pembeli sah melihat paket yang telah mempunyai tautan
- **THEN** pembeli dapat membuka laman kurir di tab baru tanpa mengirim kode aksesnya ke laman tersebut
