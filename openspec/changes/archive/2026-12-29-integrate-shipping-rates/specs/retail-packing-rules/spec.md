## Purpose

Memberi Owner kendali atas kemasan yang sudah diukur agar keranjang retail dapat dibagi menjadi paket fisik tanpa memakai berat atau ukuran buatan.

## ADDED Requirements

### Requirement: Aturan kemasan dikelola Owner

Sistem MUST membatasi pembuatan, perubahan, dan penonaktifan aturan kemasan kepada Owner. Setiap aturan MUST merujuk produk atau varian yang sah dan memuat jumlah pcs maksimum, berat kemasan, dimensi luar terukur, status aktif, serta versi. Aturan tanpa hasil ukur MUST NOT aktif; perubahan MUST terlacak dan MUST NOT mengubah snapshot penawaran atau pesanan lama.

#### Scenario: Aturan baru
- **WHEN** Owner mengisi hasil ukur sah untuk produk atau varian
- **THEN** sistem menyimpan aturan berversi yang dapat dipakai oleh penawaran baru

#### Scenario: Input atau aktor tidak sah
- **WHEN** data ukur tidak lengkap, varian bukan milik produk, atau pemanggil bukan Owner
- **THEN** perubahan ditolak tanpa membuat aturan efektif

#### Scenario: Perubahan bersaing
- **WHEN** Owner menyimpan versi lama setelah aturan diubah
- **THEN** sistem menolak perubahan dan meminta muat ulang

### Requirement: Paket dari aturan aktif dan jumlah terkini

Sistem MUST membuat paket untuk seluruh pcs dalam keranjang yang tervalidasi server. Aturan varian aktif MUST mendahului aturan produk; bila tidak ada aturan cocok, hasil MUST belum siap. Jumlah boleh dipecah menjadi beberapa paket menurut kapasitas aturan, tanpa mencampur pilihan berbeda dan tanpa melebihi batas panggilan tarif yang aman. Paket MUST memakai ukuran luar, berat kemasan, dan versi aturan yang berlaku.

#### Scenario: Beberapa pilihan
- **WHEN** keranjang berisi dua pilihan dengan aturan berbeda
- **THEN** paket terpisah mengalokasikan semua pcs tepat sekali dan mencatat versi masing-masing aturan

#### Scenario: Jumlah melampaui kapasitas satu paket
- **WHEN** jumlah satu pilihan melebihi kapasitas aturan
- **THEN** sistem membaginya ke beberapa paket dengan ukuran aturan yang sama untuk paket terakhir

#### Scenario: Data belum siap
- **WHEN** aturan tidak ada, pengukuran produk kosong, ukuran produk melebihi ukuran luar aturan, atau jumlah paket melampaui batas
- **THEN** hasil belum siap tanpa meminta tarif
