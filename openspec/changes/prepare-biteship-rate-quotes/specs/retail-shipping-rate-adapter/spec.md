## Purpose

Menyiapkan penawaran ongkir retail dari data lokasi dan paket yang terukur tanpa membuka kunci provider atau menampilkan tarif buatan ketika data belum siap.

## ADDED Requirements

### Requirement: Tarif hanya diminta untuk rute dan paket siap

Sistem MUST menolak permintaan tarif bila asal/tujuan, kode pos, koordinat, nilai barang, atau paket fisik belum sah. Sistem MUST NOT mengirim permintaan ke provider untuk data belum siap.

#### Scenario: Rencana paket belum lengkap
- **WHEN** rencana paket belum siap atau berisi lebih dari satu paket yang belum didukung oleh kontrak tarif
- **THEN** hasil menyatakan belum siap tanpa panggilan provider dan tanpa angka ongkir

#### Scenario: Titik tujuan belum sah
- **WHEN** kode pos atau pin tujuan kosong, di luar rentang, atau bukan koordinat berpasangan
- **THEN** hasil menyatakan belum siap tanpa panggilan provider

### Requirement: Tarif reguler dan instan dibedakan

Sistem MUST mengirim parameter area/kode pos untuk SiCepat reguler dan koordinat untuk Grab/Gojek instan sesuai kebutuhan masing-masing. Hanya penawaran layanan yang didukung, berharga eksplisit sah, dan dapat dijemput yang dapat disajikan.

#### Scenario: Respons berisi layanan lain
- **WHEN** provider mengembalikan SiCepat, Grab, Gojek, dan kurir lain
- **THEN** mode reguler hanya memuat SiCepat dan mode instan hanya memuat Grab/Gojek, tanpa rincian alamat asal atau kunci API

#### Scenario: Rute tidak tersedia
- **WHEN** respons provider sah tetapi tidak memiliki layanan yang memenuhi syarat
- **THEN** hasil menyatakan tidak ada layanan, tanpa menganggap ongkir nol

### Requirement: Kegagalan provider tidak menjadi tarif palsu

Sistem MUST membedakan kegagalan HTTP, timeout, atau respons tidak sah dari tidak adanya layanan. Kunci API MUST dikirim hanya dari server dan tidak boleh muncul dalam keluaran atau pesan galat.

#### Scenario: Provider gagal
- **WHEN** provider gagal atau memberi respons tidak sah
- **THEN** hasil menyatakan layanan belum dapat diperiksa dan tidak memuat angka ongkir atau rahasia
