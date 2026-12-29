## Purpose

Menyatukan rencana paket terukur dan pemeriksaan tarif retail agar layanan hanya ditawarkan untuk rute siap, dengan hasil yang dapat diperiksa ulang sebelum pembayaran.

## Requirements

### Requirement: Tarif bergantung pada paket dan rute yang sah

Sistem MUST menghitung rencana paket dari baris barang terukur dan rencana kemasan terpercaya sebelum meminta tarif. Sistem MUST NOT menghubungi provider atau mengeluarkan tarif ketika rencana paket belum siap. Untuk setiap mode, sistem MUST meminta tarif hanya bila rute mode itu sah. Bila ada beberapa paket, sistem MUST memeriksa tiap paket secara terpisah dan MUST hanya menyajikan layanan yang tersedia pada seluruh paket, dengan tarif total dari jumlah tarif per paket yang aman.

#### Scenario: Kemasan belum tersedia
- **WHEN** baris barang belum memiliki rencana kemasan terukur
- **THEN** hasil belum siap tanpa panggilan provider atau angka ongkir

#### Scenario: Satu mode siap
- **WHEN** asal aktif berkode pos sah belum memiliki pin, tetapi tujuan dan paket lengkap
- **THEN** sistem meminta SiCepat reguler saja dan menandai mode instan belum siap

#### Scenario: Semua mode siap
- **WHEN** asal dan tujuan mempunyai kode pos serta pin sah dan paket terukur lengkap
- **THEN** sistem memeriksa mode reguler serta instan secara terpisah

#### Scenario: Layanan tidak lengkap antar paket
- **WHEN** suatu layanan hanya tersedia untuk sebagian paket
- **THEN** sistem tidak menampilkan layanan itu sebagai pilihan untuk seluruh pesanan

### Requirement: Status penawaran tidak disalahartikan sebagai tagihan

Sistem MUST mengembalikan hasil per mode yang membedakan tarif tersedia, layanan tidak ada, kegagalan penyedia, dan data belum siap. Hasil MUST mencatat versi semua rencana paket dan waktu pemeriksaan bila provider memberi respons sah. Penawaran MUST ditandai perlu diperiksa ulang sebelum tagihan; sistem MUST NOT membuat tarif nol atau masa berlaku buatan.

#### Scenario: Provider gagal
- **WHEN** salah satu permintaan tarif gagal
- **THEN** mode tersebut berstatus tidak tersedia tanpa angka tarif; mode lain tetap melaporkan hasilnya sendiri

#### Scenario: Respons sah tanpa layanan
- **WHEN** provider memberi respons sah tanpa layanan yang didukung pada salah satu paket
- **THEN** mode tersebut berstatus tidak ada layanan, bukan ongkir nol

#### Scenario: Data sensitif tidak keluar
- **WHEN** hasil tarif disusun untuk pemanggil
- **THEN** hasil tidak memuat kunci API, alamat atau pin asal dan tujuan, maupun respons mentah penyedia
