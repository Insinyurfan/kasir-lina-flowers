## MODIFIED Requirements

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
