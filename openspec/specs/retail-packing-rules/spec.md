## Purpose

Memberi Owner kendali atas kemasan yang sudah diukur agar keranjang retail dapat dibagi menjadi paket fisik tanpa memakai berat atau ukuran buatan.

## Requirements

### Requirement: Aturan kemasan dikelola Owner

Sistem MUST membatasi pembuatan, perubahan, dan penonaktifan aturan kemasan kepada Owner. Owner MUST dapat mengatur profil paket standar untuk pilihan yang belum diukur per pcs, serta aturan khusus produk/varian yang lebih diutamakan. Setiap profil aktif MUST memuat kapasitas pcs, berat paket konservatif termasuk isi dan kemasan, dimensi luar yang diuji, cakupan pilihan, status, serta versi. Profil khusus untuk barang yang tidak cocok dengan profil ringan, termasuk rangkaian tulip, MUST dapat diwajibkan. Perubahan MUST terlacak dan MUST NOT mengubah snapshot penawaran atau pesanan lama; angka kosong MUST NOT menjadi paket aktif.

#### Scenario: Aturan baru

- **WHEN** Owner mengisi profil standar atau aturan khusus dengan ukuran dan kapasitas paket yang sah
- **THEN** sistem menyimpan aturan berversi yang dapat dipakai oleh penawaran baru untuk pilihan dalam cakupannya

#### Scenario: Input atau aktor tidak sah

- **WHEN** data paket tidak lengkap, cakupan pilihan tidak sah, atau pemanggil bukan Owner
- **THEN** perubahan ditolak tanpa membuat aturan efektif

#### Scenario: Perubahan bersaing

- **WHEN** Owner menyimpan versi lama setelah aturan diubah
- **THEN** sistem menolak perubahan dan meminta muat ulang

### Requirement: Paket dari aturan aktif dan jumlah terkini

Sistem MUST membuat paket untuk seluruh pcs dalam keranjang yang tervalidasi server. Aturan varian aktif MUST mendahului aturan produk, lalu profil standar yang cocok; bila tidak ada aturan cocok, hasil MUST belum siap. Jumlah MAY dipecah menjadi beberapa paket menurut kapasitas profil, tanpa menghilangkan atau menggandakan pcs dan tanpa melebihi batas panggilan tarif. Paket MUST memakai berat, ukuran luar, sumber, serta versi aturan yang berlaku, dan MUST tidak mengklaim ukuran per pcs yang belum diukur sebagai ukuran nyata.

#### Scenario: Beberapa pilihan

- **WHEN** keranjang berisi dua pilihan dengan aturan khusus atau profil standar berbeda
- **THEN** paket mengalokasikan semua pcs tepat sekali dan mencatat sumber serta versi masing-masing aturan

#### Scenario: Jumlah melampaui kapasitas satu paket

- **WHEN** jumlah satu pilihan melebihi kapasitas aturan
- **THEN** sistem membaginya ke beberapa paket dengan berat dan dimensi yang tidak lebih rendah dari dasar profil untuk paket terakhir

#### Scenario: Data belum siap

- **WHEN** aturan khusus maupun profil standar yang cocok tidak ada, suatu pilihan dikecualikan, atau jumlah paket melampaui batas
- **THEN** hasil belum siap tanpa meminta tarif

#### Scenario: Barang khusus

- **WHEN** pilihan termasuk kelompok yang dikecualikan dari profil paket standar
- **THEN** checkout menunggu aturan khusus yang disetujui Owner, meskipun produk tetap tampil di etalase
