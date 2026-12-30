## MODIFIED Requirements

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
