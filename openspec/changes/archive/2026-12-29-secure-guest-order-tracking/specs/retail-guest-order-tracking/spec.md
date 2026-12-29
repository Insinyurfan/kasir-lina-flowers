## Purpose

Memberi pembeli tanpa akun akses terbatas ke status pesanan retail miliknya tanpa menjadikan kode pesanan sebagai kunci pembuka data pribadi.

## ADDED Requirements

### Requirement: Pelacakan tamu memerlukan bukti akses aktif

Sistem MUST meminta kode pesanan dan bukti akses rahasia untuk membaca rincian retail. Bukti MUST memiliki masa berlaku, dapat dicabut, dan hanya berlaku untuk satu pesanan. Kode saja, bukti salah, kedaluwarsa, atau milik pesanan lain MUST NOT membuka rincian pribadi. Percobaan MUST dibatasi, dan bukti MUST NOT ditempatkan di URL, log, atau penyimpanan browser yang bertahan lama.

#### Scenario: Pembeli sah membuka pesanan
- **WHEN** pembeli mengirim kode dan bukti aktif milik pesanan itu
- **THEN** sistem menampilkan status, baris barang, total yang disetujui dan informasi pengiriman yang tersedia

#### Scenario: Kode atau bukti tidak cocok
- **WHEN** pengunjung mengirim kode saja, bukti salah, atau bukti untuk pesanan lain
- **THEN** sistem menolak dengan respons yang tidak mengungkap keberadaan atau rincian pesanan

#### Scenario: Bukti telah kedaluwarsa atau dicabut
- **WHEN** pembeli memakai bukti yang melewati masa berlaku atau sudah diganti
- **THEN** rincian ditolak dan pembeli diarahkan meminta akses baru melalui toko

### Requirement: Pelacakan retail terpisah dari permintaan manual

Sistem MUST menyediakan halaman pelacakan retail yang dapat dipakai tanpa login dengan kode dan bukti akses, serta mempertahankan `/lacak` untuk permintaan manual. Data tujuan dan rincian pribadi MUST hanya muncul setelah otorisasi berhasil; status menunggu pembayaran MUST tidak digambarkan sebagai diproduksi atau dikirim.

#### Scenario: Membuka halaman pelacakan retail
- **WHEN** pengunjung membuka halaman tanpa bukti
- **THEN** yang terlihat hanya formulir akses dan penjelasan status, tanpa data pesanan
