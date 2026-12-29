## Purpose

Menyediakan pemeriksaan ongkir retail yang dapat dipakai pelanggan setelah mengisi alamat dan pin, dengan harga barang dan dasar paket selalu diperiksa ulang oleh server.

## ADDED Requirements

### Requirement: Permintaan publik memakai data server

Sistem MUST menerima identitas pilihan, jumlah pcs, dan tujuan yang tervalidasi. Server MUST mengambil ulang publikasi, harga, ketersediaan, ukuran, asal default, serta aturan kemasan sebelum mengutip. Nilai harga, berat, ukuran, dan asal yang dikirim klien MUST NOT dipercaya. Permintaan tidak sah atau terlalu besar MUST ditolak tanpa menghubungi provider.

#### Scenario: Harga dari klien diubah
- **WHEN** permintaan membawa harga atau ukuran buatan klien
- **THEN** server menolak kolom tersebut atau mengabaikannya dan memakai nilai yang dimuat ulang

#### Scenario: Keranjang usang
- **WHEN** produk atau varian ditarik atau tidak tersedia
- **THEN** penawaran ditolak dan pelanggan diminta meninjau keranjang

### Requirement: Hasil penawaran yang aman di keranjang

Sistem MUST menampilkan layanan reguler dan instan yang dapat melayani semua paket beserta total tarif IDR, jumlah paket, waktu pemeriksaan, dan penanda bahwa tarif perlu dicek ulang sebelum tagihan. Data tujuan MUST tidak disimpan oleh pemeriksaan tarif. Kegagalan atau kesiapan yang kurang MUST tampil jelas tanpa ongkir nol. Keluaran MUST NOT membuka alamat asal, kunci penyedia, harga grosir, atau respons mentah.

#### Scenario: Layanan tersedia
- **WHEN** alamat, pin, produk, paket, asal, dan provider siap
- **THEN** pelanggan melihat penawaran layanan yang sah beserta total tarif sementara

#### Scenario: Provider belum dikonfigurasi
- **WHEN** kredensial tarif tidak tersedia
- **THEN** pelanggan melihat kegagalan pemeriksaan, tanpa tarif buatan atau pesanan

#### Scenario: Keranjang berubah
- **WHEN** jumlah, pilihan, harga atau tujuan berubah setelah penawaran
- **THEN** penawaran lama tidak dipakai sebagai harga berlaku dan harus diperiksa ulang

### Requirement: Biaya API tarif dibatasi

Sistem MUST membatasi jumlah pemeriksaan tarif yang mencapai penyedia per pemanggil dan secara global lintas instance. Permintaan yang melewati batas MUST ditolak sebelum panggilan provider dengan waktu coba ulang yang jelas. Identitas jaringan pemanggil MUST tidak disimpan mentah dalam catatan batas.

#### Scenario: Batas per pemanggil tercapai
- **WHEN** pemanggil mengulang pemeriksaan melebihi jatah jendela waktu
- **THEN** sistem mengembalikan penolakan sementara tanpa panggilan provider

#### Scenario: Batas global tercapai
- **WHEN** total pemeriksaan aktif melampaui jatah global meskipun IP berbeda
- **THEN** sistem menolak permintaan berikutnya sebelum biaya provider muncul
