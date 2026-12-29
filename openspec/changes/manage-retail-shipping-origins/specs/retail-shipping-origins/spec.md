## Purpose

Memungkinkan Owner mengelola titik penjemputan retail secara privat dan memilih tepat satu asal default aktif sebelum tarif kurir atau order online diaktifkan.

## ADDED Requirements

### Requirement: Lokasi asal retail dikelola Owner

Sistem MUST memungkinkan Owner membuat dan memperbarui nama lokasi, kontak operasional, telepon, alamat lengkap, wilayah, kode pos, koordinat opsional untuk kurir instan, serta catatan pickup. Koordinat MUST diisi berpasangan dan berada dalam rentang sah bila dipakai. Nilai wajib MUST divalidasi dan perubahan yang ditolak MUST tidak mengubah data lama. Sistem MUST NOT mengisi alamat rumah atau Jakarta Kota secara otomatis.

#### Scenario: Lokasi pertama
- **WHEN** Owner menyimpan lokasi asal dengan seluruh data wajib yang sah
- **THEN** lokasi tersimpan tanpa mengubah pengiriman grosir atau POS
- **AND** data kontak dan alamat hanya tersedia pada antarmuka Owner

#### Scenario: Data tidak lengkap
- **WHEN** alamat, kontak, wilayah, atau kode pos belum sah
- **THEN** penyimpanan ditolak dengan alasan tanpa membuat lokasi separuh terisi

#### Scenario: Koordinat instan tidak lengkap
- **WHEN** Owner hanya mengisi latitude, hanya longitude, atau angka di luar rentang bumi
- **THEN** penyimpanan ditolak tanpa mengaktifkan lokasi untuk penawaran instan

#### Scenario: Pilih titik pickup di peta
- **WHEN** Owner memilih titik pada peta atau memakai lokasi perangkat dengan izin browser
- **THEN** formulir mengisi latitude dan longitude berpasangan, tetap dapat ditinjau sebelum disimpan
- **AND** bila peta gagal dimuat Owner tetap dapat mengisi koordinat secara manual

### Requirement: Satu default aktif

Sistem MUST menjamin paling banyak satu lokasi asal default dan lokasi itu MUST aktif. Owner MUST dapat mengganti default secara atomik. Menonaktifkan default MUST ditolak sampai default dipindah, sementara ketiadaan lokasi atau default MUST berarti tarif retail belum siap.

#### Scenario: Pindah asal default
- **WHEN** Owner menjadikan lokasi aktif kedua sebagai default
- **THEN** default lama dilepas dan default baru dipilih dalam satu perubahan utuh

#### Scenario: Nonaktifkan default
- **WHEN** Owner mencoba menonaktifkan lokasi default tanpa pengganti
- **THEN** perubahan ditolak dan default sebelumnya tetap aktif

### Requirement: Akses privat dan konflik perubahan

Sistem MUST membatasi pembacaan serta mutasi rincian asal kepada Owner. Perubahan MUST menggunakan versi agar formulir lama tidak menimpa data lebih baru. Sistem MUST mencatat pelaku dan perubahan tanpa memasukkan alamat pribadi ke log umum yang bisa dibaca peran lain.

#### Scenario: Akses bukan Owner
- **WHEN** pengunjung anonim, Tamu, atau Admin meminta daftar atau mengubah asal melalui API langsung
- **THEN** akses ditolak tanpa membocorkan alamat atau telepon

#### Scenario: Formulir lama
- **WHEN** dua formulir Owner mengubah lokasi sama dan formulir lama menyimpan belakangan
- **THEN** penyimpanan lama ditolak sebagai konflik dan data terbaru tetap ada
