## MODIFIED Requirements

### Requirement: Resi paket dicatat oleh Owner

Hanya Owner MUST dapat menambah atau memperbarui resi, nama kurir, dan tautan pelacakan HTTPS per paket dari pesanan yang telah dibayar, tidak ditahan, seluruh barisnya lolos QC, seluruh paketnya telah dikemas, dan memiliki rekonsiliasi ongkir aktual lengkap serta persetujuan selisih yang berlaku bila diperlukan. Pengiriman sebagian sebelum seluruh paket siap MUST ditolak. Perubahan MUST mencatat pelaku, waktu dan versi tanpa menulis data rahasia ke audit umum. Jumlah paket MUST mengikuti snapshot order dan nomor paket tidak boleh bertabrakan.

#### Scenario: Menyimpan resi paket
- **WHEN** Owner menyimpan data lacak sah untuk paket pada order lunas dengan QC, pengemasan dan rekonsiliasi yang sudah siap
- **THEN** resi dan tautan dapat dibaca pembeli yang mempunyai bukti akses aktif

#### Scenario: Order belum dibayar atau tautan tidak sah
- **WHEN** staf mencoba menambah resi pada order menunggu pembayaran, atau memberi tautan yang bukan HTTPS sah
- **THEN** perubahan ditolak dan status lama tetap utuh

#### Scenario: Rekonsiliasi belum siap
- **WHEN** paket belum mempunyai biaya aktual lengkap atau kelebihan belum disetujui Owner
- **THEN** pencatatan resi ditolak dan staf diberi alasan

#### Scenario: QC atau paket belum siap
- **WHEN** satu baris belum lolos QC penuh atau satu paket belum dikemas
- **THEN** pencatatan resi ditolak tanpa mengubah paket lain
