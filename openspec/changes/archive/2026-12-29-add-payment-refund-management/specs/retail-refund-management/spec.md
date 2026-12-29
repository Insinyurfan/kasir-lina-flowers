## Purpose

Menelusuri pengembalian dana retail dari permintaan sampai konfirmasi provider dengan batas kumulatif yang aman, persetujuan Owner, dan status yang jujur bagi pembeli.

## ADDED Requirements

### Requirement: Permintaan refund dicatat dan diputuskan oleh pihak berwenang

Admin dan Owner MUST dapat mencatat alasan permintaan refund untuk order dengan dana terverifikasi. Hanya Owner yang MUST dapat menyetujui atau menolak, dengan nominal per komponen barang, packing, dan ongkir yang jumlahnya tepat sama dengan nilai refund. Keputusan dan pengubahannya MUST diaudit. Permintaan atau persetujuan MUST NOT mengirim dana atau otomatis membatalkan order. Order yang sudah dikirim MUST memerlukan tinjauan Owner yang eksplisit sebelum instruksi refund apa pun.

#### Scenario: Admin mencatat permintaan WhatsApp
- **WHEN** Admin mencatat permintaan pembeli untuk order lunas
- **THEN** permintaan tercatat untuk diputuskan Owner tanpa pengiriman dana

#### Scenario: Admin mencoba menyetujui
- **WHEN** Admin mengirim keputusan persetujuan atau penolakan
- **THEN** sistem menolak tindakan tanpa mengubah permintaan

#### Scenario: Order telah dikirim
- **WHEN** refund order dengan resi yang sudah dicatat akan dikirim ke provider
- **THEN** Owner harus terlebih dahulu mencatat hasil tinjauan pengiriman secara eksplisit

### Requirement: Refund tidak melampaui dana sah

Sistem MUST membatasi refund kumulatif yang telah dikonfirmasi atau masih berpotensi diproses pada total dana sah order, dan setiap komponen pada nilai neto komponen itu. Keputusan bersamaan MUST diserialisasi agar dua refund tidak memakai sisa dana yang sama. Kunci refund unik MUST dibuat dan disimpan sebelum permintaan provider; retry atau timeout MUST NOT membuat instruksi kedua dengan kunci baru. Refund tidak boleh membuat penjualan atau pembayaran POS kedua, dan tidak boleh otomatis mengembalikan kuota voucher yang sudah `REDEEMED`.

#### Scenario: Dua persetujuan bersamaan
- **WHEN** dua permintaan disetujui saat sisa dana hanya cukup untuk satu
- **THEN** paling banyak satu disetujui dan yang lain ditolak karena batas dana

#### Scenario: Pengiriman instruksi tidak pasti
- **WHEN** koneksi putus setelah instruksi refund dikirim
- **THEN** permintaan tetap dapat direkonsiliasi dengan kunci lama tanpa mengirim refund baru

### Requirement: Status refund berasal dari bukti provider

Instruksi refund Midtrans MUST hanya tersedia bila payment asli sah, konfigurasi serta gate aktif, metode mendukung, dan persetujuan Owner sudah ada. Sistem MUST mencocokkan kunci, nominal, referensi pembayaran, mata uang, lingkungan, dan identitas merchant pada status resmi. Respons pengajuan atau callback browser MUST NOT dianggap dana sudah kembali. Status `CONFIRMED` MUST hanya diberikan bila status resmi memuat refund yang cocok dan waktu konfirmasi provider/bank; notifikasi berulang MUST idempoten. Metode yang tidak didukung atau status yang tidak dapat dipastikan MUST tetap dalam tinjauan, tanpa label selesai.

#### Scenario: Provider menerima permintaan, bank belum mengonfirmasi
- **WHEN** refund tercantum pada status resmi tanpa konfirmasi provider/bank
- **THEN** permintaan tetap berstatus menunggu konfirmasi, bukan selesai

#### Scenario: Refund terverifikasi
- **WHEN** status resmi mencantumkan kunci, nominal dan konfirmasi yang cocok
- **THEN** permintaan menjadi selesai tepat satu kali dan saldo dapat dikembalikan berkurang sesuai nominal

#### Scenario: Metode tidak mendukung refund provider
- **WHEN** order memakai metode yang tidak dapat diproses melalui Midtrans
- **THEN** sistem menampilkan tindak lanjut manual dan tidak mengklaim dana sudah dikembalikan

### Requirement: Pemenuhan dan informasi tamu mencerminkan refund

Order dengan refund terbuka atau anomali refund MUST ditahan dari pemenuhan baru. Refund penuh yang terkonfirmasi MUST NOT membatalkan order secara otomatis; Owner MUST dapat menutup order yang belum dikirim melalui keputusan terpisah. Refund parsial MUST tetap mempertahankan snapshot barang dan riwayat serta memerlukan keputusan operasional sebelum penahanan dilepas. Tamu dengan bukti akses sah MUST dapat melihat ringkasan status refund tanpa data audit internal, sedangkan kode order saja MUST NOT membukanya.

#### Scenario: Refund parsial terkonfirmasi
- **WHEN** sebagian ongkir dikembalikan dan dikonfirmasi provider
- **THEN** status refund terlihat pada order tamu tanpa menghapus barang, ongkir awal, atau histori

#### Scenario: Tamu tanpa bukti akses
- **WHEN** pengunjung hanya mengetahui kode order
- **THEN** rincian permintaan dan refund tidak dibuka
