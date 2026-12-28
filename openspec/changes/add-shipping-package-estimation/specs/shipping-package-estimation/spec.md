## Purpose

Menyiapkan dasar berat dan ukuran beberapa paket retail dari pengukuran yang sah, agar tarif kurir berikutnya tidak memakai angka tebakan atau alokasi barang yang tidak lengkap.

## ADDED Requirements

### Requirement: Rencana paket dari pengukuran sah

Sistem MUST menghitung berat fisik tiap paket dari jumlah pcs per pilihan dikali berat per pcs yang berlaku, ditambah berat kemasan yang terukur. Dimensi luar tiap paket MUST berasal dari rencana kemasan yang diukur. Hasil MUST mencatat sumber dan versi rencana, serta MUST NOT menyajikan ukuran produk tunggal sebagai ukuran paket gabungan tanpa rencana.

#### Scenario: Satu paket terukur
- **WHEN** seluruh pilihan punya berat dan dimensi per pcs, lalu rencana satu paket berisi semua pcs serta berat dan ukuran luar kemasan yang terukur
- **THEN** hasil memuat berat fisik isi, kemasan, dan total paket secara terpisah beserta dimensi luar dan versi rencana

#### Scenario: Varian dengan ukuran khusus
- **WHEN** varian mempunyai set ukuran yang sah dan berbeda dari induknya
- **THEN** berat dan dimensi per pcs efektif varian dipakai pada rencana, bukan ukuran induk

### Requirement: Alokasi beberapa paket yang lengkap

Sistem MUST menerima satu atau beberapa paket dan MUST memastikan setiap pcs dari setiap pilihan dialokasikan tepat sekali. Identitas produk dan varian berbeda MUST tetap terpisah. Hasil MUST memuat rincian per paket dan total berat fisik lintas paket yang tidak melampaui batas hitung aman.

#### Scenario: Dua paket dengan varian berbeda
- **WHEN** pesanan berisi dua varian dan rencana membaginya ke dua paket
- **THEN** jumlah per varian cocok dengan keranjang dan berat tiap paket dihitung dari alokasi masing-masing

#### Scenario: Alokasi kurang, ganda, atau pilihan asing
- **WHEN** suatu pcs belum dialokasikan, dialokasikan berlebih, atau paket merujuk pilihan yang tidak ada
- **THEN** hasil dinyatakan belum siap dan tidak menghasilkan dasar tarif yang dapat digunakan

### Requirement: Ketiadaan data tidak menjadi ongkir nol

Sistem MUST menyatakan rencana belum siap jika berat atau dimensi produk, berat/dimensi luar kemasan, versi rencana, atau alokasi masih kosong/tidak sah. Faktor volumetrik dan pembulatan kurir MUST berasal dari aturan layanan yang dikonfigurasi pada tahap tarif, bukan angka tetap dari kalkulator paket ini. Hasil kalkulator MUST NOT berisi tarif kurir, biaya packing pelanggan, atau klaim ongkir gratis.

#### Scenario: Produk belum diukur
- **WHEN** pilihan retail belum mempunyai berat atau salah satu dimensi per pcs
- **THEN** estimasi menyebut pilihan yang perlu diukur dan tidak mengeluarkan paket siap kutip

#### Scenario: Aturan kemasan belum diisi
- **WHEN** produk sudah diukur tetapi rencana paket terukur belum tersedia
- **THEN** status tetap belum siap tanpa angka ukuran paket atau ongkir buatan

#### Scenario: Nilai atau jumlah tidak sah
- **WHEN** jumlah nol/pecahan, ukuran negatif, nilai di luar batas, atau perkalian berat melampaui batas hitung aman dikirim
- **THEN** perhitungan ditolak utuh tanpa membulatkan atau menghasilkan angka parsial sebagai dasar tarif
