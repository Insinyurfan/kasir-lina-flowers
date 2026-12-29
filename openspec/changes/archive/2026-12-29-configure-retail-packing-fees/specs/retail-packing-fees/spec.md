## Purpose

Menentukan biaya packing pelanggan dari kebijakan yang disahkan Owner, terpisah dari ongkir dan ukuran fisik paket, sebelum checkout retail membuat tagihan.

## ADDED Requirements

### Requirement: Kebijakan biaya packing diatur Owner

Sistem MUST membatasi pengaturan biaya packing kepada Owner. Owner MUST memilih dasar per order atau per paket, batas biaya total per order, dan tingkat biaya menurut jumlah pcs tanpa celah atau tumpang tindih. Tidak ada nilai awal yang otomatis berlaku. Kebijakan MUST mempunyai versi dan status; kebijakan belum lengkap atau tidak aktif MUST NOT dipakai untuk tagihan.

#### Scenario: Owner mengaktifkan kebijakan lengkap
- **WHEN** Owner menyimpan dasar, batas total, dan tingkat pcs yang sah
- **THEN** sistem menyediakan versi kebijakan aktif untuk perhitungan checkout berikutnya

#### Scenario: Pengaturan tidak sah atau aktor lain
- **WHEN** tingkat berlubang, biaya di luar rentang, versi usang, atau pemanggil bukan Owner
- **THEN** perubahan ditolak tanpa mengganti kebijakan efektif

### Requirement: Biaya dihitung dari jumlah dan kebijakan aktif

Sistem MUST menghitung biaya dari jumlah pcs yang telah divalidasi server. Untuk dasar per order, tingkat berlaku pada total pcs; untuk dasar per paket, tingkat berlaku pada jumlah pcs tiap paket dan totalnya dibatasi oleh batas per order. Biaya akhir MUST berada dalam rentang Rp2.000–Rp10.000 untuk satu order, dan MUST menyertakan versi kebijakan agar dapat disalin ke order. Bila data paket atau kebijakan belum siap, sistem MUST menyatakan belum siap tanpa menganggap biaya nol.

#### Scenario: Per order
- **WHEN** satu order berisi beberapa pilihan dan dasar kebijakan per order
- **THEN** satu tingkat dipilih dari total pcs semua pilihan

#### Scenario: Per paket
- **WHEN** satu order memiliki beberapa paket dan dasar kebijakan per paket
- **THEN** tingkat dipilih untuk setiap paket dan biaya digabung dengan batas total yang dipilih Owner

#### Scenario: Kebijakan tidak tersedia
- **WHEN** kebijakan tidak aktif atau jumlah pcs tidak dicakup tingkat yang sah
- **THEN** checkout tidak menghasilkan biaya packing atau tagihan final

### Requirement: Biaya packing terpisah dari ongkir

Sistem MUST menampilkan biaya packing sebagai komponen tersendiri ketika checkout tersedia dan MUST NOT menyamakan biaya tersebut dengan tarif kurir atau biaya bahan internal. Perubahan kebijakan MUST NOT mengubah nominal yang sudah disalin pada pesanan lama.

#### Scenario: Kebijakan berubah
- **WHEN** Owner mengubah tingkat setelah pesanan dibuat
- **THEN** tagihan pesanan lama tetap memakai nominal dan versi yang tersimpan
