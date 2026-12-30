## ADDED Requirements

### Requirement: Tamu melihat kemajuan pemenuhan manual secara terbatas

Setelah bukti akses pesanan terverifikasi, sistem MUST menampilkan kemajuan persiapan, pengemasan dan pickup yang dicatat staf secara manual. Status menunggu pembayaran MUST tidak dinyatakan sedang diproduksi. Respons MUST tidak memuat identitas pengrajin, catatan QC, rujukan pickup internal, biaya aktual kurir, atau kunci akses. Informasi kurir otomatis MUST tidak diklaim.

#### Scenario: Pembeli sah memeriksa order yang sudah lunas
- **WHEN** pembeli memakai kode dan bukti akses aktif untuk order dengan paket yang sudah dijemput
- **THEN** halaman menampilkan status pickup manual serta tautan resi tanpa data operasional internal

#### Scenario: Pengunjung tanpa bukti
- **WHEN** pengunjung membuka halaman pelacakan tanpa bukti aktif
- **THEN** status pemenuhan dan rincian pesanan tidak disajikan
