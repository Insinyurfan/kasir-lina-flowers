## ADDED Requirements

### Requirement: Bukti akses pesanan dapat diserahkan dan diganti

Setelah checkout berhasil, pembeli MUST menerima bukti akses hanya pada respons yang sah untuk pesanan itu. Owner MUST dapat menerbitkan ulang bukti setelah verifikasi identitas melalui kanal toko, sehingga bukti lama tidak lagi dapat dipakai. Pengulangan checkout dengan kunci idempoten lama MUST NOT menghidupkan kembali bukti yang sudah dicabut. Bukti mentah MUST NOT disimpan pada pesanan atau audit.

#### Scenario: Bukti awal diserahkan saat checkout
- **WHEN** pesanan berhasil dibuat untuk pertama kali
- **THEN** pembeli memperoleh kode dan bukti akses yang dapat disimpan secara pribadi

#### Scenario: Akses diterbitkan ulang
- **WHEN** Owner menerbitkan bukti baru untuk pesanan yang sudah ada
- **THEN** hanya bukti baru yang dapat membuka rincian, sedangkan pengulangan checkout lama tidak mengembalikan hak akses lama
