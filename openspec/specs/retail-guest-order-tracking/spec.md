## Purpose

Memberi pembeli tanpa akun akses terbatas ke status pesanan retail miliknya tanpa menjadikan kode pesanan sebagai kunci pembuka data pribadi.

## Requirements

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

Sistem MUST menyediakan satu halaman publik `/lacak` untuk melihat pesanan retail serta permintaan manual lama tanpa login. Halaman itu MUST memakai kode dan bukti akses rahasia untuk retail, sedangkan permintaan manual lama tetap memakai kode/nomor transaksi dan nomor telepon yang cocok menurut aturan lama. `/toko/lacak` MUST mengarah ke `/lacak` tanpa menaruh bukti akses pada URL. Data tujuan dan rincian pribadi MUST hanya muncul setelah otorisasi sesuai jenis pesanan berhasil; status menunggu pembayaran MUST tidak digambarkan sebagai diproduksi atau dikirim. Resi dan tautan kurir resmi MUST hanya tampil setelah staf mencatatnya pada pesanan yang sah.

#### Scenario: Membuka halaman pelacakan retail

- **WHEN** pengunjung membuka halaman tanpa bukti
- **THEN** yang terlihat hanya formulir akses untuk jenis pesanan yang dipilih dan penjelasan status, tanpa data pesanan

#### Scenario: Pesanan manual lama

- **WHEN** pemilik permintaan manual lama memasukkan kode dan nomor telepon yang cocok
- **THEN** ia tetap dapat melihat statusnya pada `/lacak` tanpa memerlukan kunci retail

#### Scenario: Resi belum tersedia

- **WHEN** order sah sedang dibuat atau dikemas tetapi staf belum mencatat resi
- **THEN** halaman menampilkan status proses yang sah tanpa nomor resi buatan

### Requirement: Tamu melihat kemajuan pemenuhan manual secara terbatas

Setelah bukti akses pesanan terverifikasi, sistem MUST menampilkan kemajuan persiapan, pengemasan dan pickup yang dicatat staf secara manual. Status menunggu pembayaran MUST tidak dinyatakan sedang diproduksi. Respons MUST tidak memuat identitas pengrajin, catatan QC, rujukan pickup internal, biaya aktual kurir, atau kunci akses. Informasi kurir otomatis MUST tidak diklaim.

#### Scenario: Pembeli sah memeriksa order yang sudah lunas
- **WHEN** pembeli memakai kode dan bukti akses aktif untuk order dengan paket yang sudah dijemput
- **THEN** halaman menampilkan status pickup manual serta tautan resi tanpa data operasional internal

#### Scenario: Pengunjung tanpa bukti
- **WHEN** pengunjung membuka halaman pelacakan tanpa bukti aktif
- **THEN** status pemenuhan dan rincian pesanan tidak disajikan
