## Purpose

Mengelola kode potongan retail nominal barang atau ongkir dengan kuota yang terjaga, sehingga promo yang disetujui pembeli dapat dilacak tanpa memengaruhi kasir lama.

## ADDED Requirements

### Requirement: Kode promo dibuat dan diatur oleh staf berwenang

Owner dan Admin MUST dapat membuat kode unik, nama promo, jenis diskon nominal barang atau ongkir, nominal rupiah positif, status aktif, kuota terbatas atau tanpa batas, serta periode opsional. Sistem MUST menolak persentase, diskon packing, nominal di luar batas aman, kode ganda, dan aturan tanpa kuota yang sah. Perubahan MUST berversi dan diaudit tanpa mengubah snapshot order lama. Kode tidak otomatis dipublikasikan.

#### Scenario: Membuat kode kuota terbatas
- **WHEN** staf berwenang membuat kode barang atau ongkir dengan nominal dan kuota sah
- **THEN** kode tersimpan dan hanya dapat dipakai selama aktif serta kuotanya tersedia

#### Scenario: Kode dikelola oleh pihak tanpa izin
- **WHEN** pengunjung atau peran lain mencoba membaca daftar atau mengubah voucher
- **THEN** sistem menolak tanpa mengungkap daftar kode

### Requirement: Satu hak penggunaan promo ditahan untuk satu order

Setiap order MUST memakai paling banyak satu kode. Sistem MUST menahan satu hak penggunaan secara atomik ketika order dibuat, sehingga penggunaan terpakai dan tertahan tidak melampaui kuota. Retry order yang sama MUST tidak menahan hak kedua. Hak promo MUST mempunyai status yang memungkinkan pelunasan sah, pembatalan, kedaluwarsa, serta refund diproses kemudian tanpa mengubah tagihan yang telah disetujui.

#### Scenario: Dua pembeli berebut kuota terakhir
- **WHEN** dua checkout berbeda berusaha memakai satu hak promo terakhir secara bersamaan
- **THEN** paling banyak satu order memperoleh hak; yang lain diminta meninjau ulang tanpa diskon buatan

#### Scenario: Checkout yang sama diulang
- **WHEN** permintaan checkout identik dikirim kembali dengan kunci idempoten sama
- **THEN** tidak ada klaim voucher atau order baru

