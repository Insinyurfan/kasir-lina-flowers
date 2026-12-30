## Purpose

Menyiapkan dasar berat dan ukuran beberapa paket retail dari pengukuran yang sah, agar tarif kurir berikutnya tidak memakai angka tebakan atau alokasi barang yang tidak lengkap.

## Requirements

### Requirement: Rencana paket dari pengukuran sah

Sistem MUST menghitung berat dan dimensi luar tiap paket dari aturan khusus terukur atau profil paket standar berversi yang telah disetujui Owner. Bila berat per pcs diketahui, sistem MUST mengikutkannya dan berat kemasan sesuai aturan; bila tidak, sistem MUST memakai berat paket konservatif dari profil yang mencakup kapasitas dan pilihan tersebut, tanpa menyebutnya sebagai pengukuran produk. Hasil MUST mencatat sumber dan versi, serta MUST NOT menyajikan ukuran produk tunggal sebagai ukuran paket gabungan tanpa rencana.

#### Scenario: Satu paket terukur

- **WHEN** seluruh pilihan punya berat/dimensi per pcs dan rencana satu paket dengan kemasan terukur
- **THEN** hasil memuat berat fisik isi, kemasan, dan total paket secara terpisah beserta dimensi luar dan versi rencana

#### Scenario: Varian dengan ukuran khusus

- **WHEN** varian mempunyai set ukuran yang sah dan berbeda dari induknya
- **THEN** berat dan dimensi per pcs efektif varian dipakai pada rencana, bukan ukuran induk

#### Scenario: Profil standar tanpa ukuran per pcs

- **WHEN** pilihan tanpa ukuran per pcs dilayani profil paket standar sah dengan kapasitas yang cukup
- **THEN** hasil memakai berat dan dimensi luar profil serta menandai sumbernya sebagai profil, bukan hasil ukur pilihan

### Requirement: Alokasi beberapa paket yang lengkap

Sistem MUST menerima satu atau beberapa paket dan MUST memastikan setiap pcs dari setiap pilihan dialokasikan tepat sekali. Identitas produk dan varian berbeda MUST tetap terpisah. Hasil MUST memuat rincian per paket dan total berat fisik lintas paket yang tidak melampaui batas hitung aman.

#### Scenario: Dua paket dengan varian berbeda
- **WHEN** pesanan berisi dua varian dan rencana membaginya ke dua paket
- **THEN** jumlah per varian cocok dengan keranjang dan berat tiap paket dihitung dari alokasi masing-masing

#### Scenario: Alokasi kurang, ganda, atau pilihan asing
- **WHEN** suatu pcs belum dialokasikan, dialokasikan berlebih, atau paket merujuk pilihan yang tidak ada
- **THEN** hasil dinyatakan belum siap dan tidak menghasilkan dasar tarif yang dapat digunakan

### Requirement: Ketiadaan data tidak menjadi ongkir nol

Sistem MUST menyatakan rencana belum siap jika tidak ada pengukuran dan profil paket yang cocok, dimensi luar/berat paket tidak sah, versi rencana kosong, atau alokasi tidak lengkap. Faktor volumetrik dan pembulatan kurir MUST berasal dari aturan layanan yang dikonfigurasi pada tahap tarif, bukan angka tetap dari kalkulator paket ini. Hasil MUST NOT berisi tarif kurir, biaya packing pelanggan, atau klaim ongkir gratis.

#### Scenario: Produk belum diukur

- **WHEN** pilihan retail belum mempunyai berat atau dimensi per pcs dan belum tercakup profil paket aktif
- **THEN** estimasi menyebut pilihan yang memerlukan profil atau pengukuran dan tidak mengeluarkan paket siap kutip

#### Scenario: Aturan kemasan belum diisi

- **WHEN** produk sudah diukur tetapi rencana paket terukur belum tersedia
- **THEN** status tetap belum siap tanpa angka ukuran paket atau ongkir buatan

#### Scenario: Nilai atau jumlah tidak sah

- **WHEN** jumlah nol/pecahan, ukuran negatif, nilai di luar batas, atau perkalian berat melampaui batas hitung aman dikirim
- **THEN** perhitungan ditolak utuh tanpa membulatkan atau menghasilkan angka parsial sebagai dasar tarif
