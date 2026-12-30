## Purpose

Mengelola pekerjaan fisik pesanan retail yang telah lunas dari persiapan pcs dan QC hingga paket dikemas, dijemput, dan dinyatakan selesai secara manual.

## Requirements

### Requirement: Antrean dan jumlah fisik mengikuti snapshot order

Sistem MUST menampilkan order retail lunas serta jumlah pcs per baris dan total kebutuhan dari snapshot saat checkout, tanpa membaca ulang harga, stok atau status produk saat ini. Owner/Admin MUST dapat mencatat jumlah disiapkan dan lolos QC secara bertahap dengan batas `0 â‰¤ lolos QC â‰¤ disiapkan â‰¤ jumlah dipesan`, versi optimistis, pelaku, waktu dan alasan koreksi. Pencatatan MUST NOT membuat tugas pengrajin, setoran, upah, perubahan stok atau penjualan tambahan. Order belum lunas, ditahan, dibatalkan, atau refund yang belum dilepas MUST tidak dapat diproses.

#### Scenario: Produksi parsial dan perbaikan
- **WHEN** staf mencatat sebagian pcs, lalu mengurangi jumlah lolos QC dengan alasan perbaikan
- **THEN** sisa pcs tetap terlihat, riwayat mencatat kedua tindakan, dan order belum siap dikemas

#### Scenario: Tanpa pengrajin
- **WHEN** seluruh item disiapkan dan lolos QC secara manual tanpa penugasan
- **THEN** order dapat maju ke pengemasan tanpa catatan tugas, setoran atau upah

#### Scenario: Order belum sah atau versi usang
- **WHEN** staf mengubah jumlah pada order belum lunas/ditahan atau memakai versi lama
- **THEN** operasi ditolak tanpa perubahan parsial

### Requirement: Pengemasan fisik dan label memakai paket snapshot

Owner/Admin MUST dapat mencatat berat dan dimensi fisik positif serta menandai setiap paket sebagai dikemas hanya setelah semua baris order lolos QC. Jumlah dan alokasi paket MUST mengikuti snapshot order; perubahan produk berikutnya MUST tidak mengubah isi label. Pengiriman sebagian sebelum seluruh paket dikemas MUST ditolak. Label cetak MUST memakai identitas paket, penerima, alamat tujuan dan isi snapshot tanpa mengekspos kunci akses atau rincian biaya internal.

#### Scenario: Satu dari beberapa paket belum dikemas
- **WHEN** hanya sebagian paket ditandai dikemas
- **THEN** resi belum dapat dicatat dan antrean menunjukkan paket tersisa

#### Scenario: Label dicetak ulang setelah produk berubah
- **WHEN** staf mencetak label dari order lunas setelah nama atau foto master diubah
- **THEN** label tetap memakai nama dan alokasi yang disetujui dalam snapshot order

### Requirement: Status pickup dan penyelesaian manual dapat diaudit

Setelah seluruh paket dikemas dan resi dicatat, Owner MUST dapat mencatat jadwal/rujukan pickup, serah terima kurir, pickup gagal, pengiriman selesai, atau retur per paket. Perubahan MUST mengikuti urutan status yang sah, memerlukan versi terkini dan alasan/bukti untuk kegagalan, penyelesaian, dan retur; semua transisi MUST dicatat dengan pelaku serta waktu. Sistem MUST tidak mengklaim status kurir otomatis, membuat biaya atau mengubah pembayaran.

#### Scenario: Pickup gagal lalu dijadwal ulang
- **WHEN** pickup yang dijadwalkan gagal dengan alasan, kemudian Owner membuat jadwal baru
- **THEN** kedua peristiwa terlihat pada histori dan paket belum ditandai diserahkan kurir

#### Scenario: Serah terima dan selesai
- **WHEN** Owner mencatat serah terima setelah jadwal dan kemudian penyelesaian dengan bukti manual
- **THEN** status paket maju satu kali, tanpa penjualan, stok atau upah tambahan

#### Scenario: Status melompati langkah atau tertahan refund
- **WHEN** aksi selesai diajukan sebelum pickup, atau order ditahan/refund belum dilepas
- **THEN** operasi ditolak dan status lama bertahan
