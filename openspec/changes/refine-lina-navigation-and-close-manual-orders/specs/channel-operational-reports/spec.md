## ADDED Requirements

### Requirement: Laporan Kanal berada di Marketplace

Halaman dan pintu navigasi Laporan Kanal MUST berada di `/toko/dashboard/laporan-kanal` untuk Owner dan MUST tidak ditampilkan dalam menu atau ringkasan dashboard Kasir. URL lama `/laporan-kanal` MUST mengantar Owner ke lokasi baru agar bookmark tetap berguna. Filter, ekspor CSV, perhitungan, periode WIB, dan pembatasan API Owner MUST tetap berperilaku seperti sebelumnya.

#### Scenario: Owner membuka laporan dari Marketplace
- **WHEN** Owner memilih Laporan Kanal dari navigasi Marketplace
- **THEN** halaman menampilkan filter dan ekspor yang sama tanpa berpindah ke shell Kasir

#### Scenario: Bookmark lama
- **WHEN** Owner membuka `/laporan-kanal` dari bookmark lama
- **THEN** ia sampai di lokasi Marketplace dengan sesi yang sama

#### Scenario: Akses bukan Owner
- **WHEN** Admin, Tamu, atau pengunjung tanpa sesi membuka URL laporan baru atau lama maupun API laporan
- **THEN** nilai keuangan tidak ditampilkan dan aturan akses Owner tetap ditegakkan pada server
