## Context

Tujuan Phase 1.1 ada di [proposal](proposal.md). [S1](../../../../LINA_FLOWERS_MASTER_CONTEXT.md#11-klarifikasi-operasional-terbaru) mengikat seluruh alur MTO. Produk dibuat setiap hari, kendala bahan dapat memperpanjang pengerjaan. Contoh 50 gross dalam empat hari tidak menjamin kapasitas untuk pesanan berikutnya. Target sekitar dua hari per pengrajin tetap terpisah dari estimasi pelanggan.

Temuan pada revisi `648bc18` melengkapi [peta awal S1](../../../../docs/baseline/pos-dan-database.md#s1--peta-ketergantungan-stok).

| Jalur | Perilaku yang harus diperhitungkan |
|---|---|
| [Skema](../../../../prisma/schema.prisma), [produk](<../../../../app/(backend)/api/produk/route.ts>) dan [form](<../../../../app/(frontend)/produk/page.tsx>) | Stok berupa Int wajib. Form meminta angka, API mengonversi input dengan Number dan katalog memeriksa stok positif. Jalur khusus varian dan edit gabungan sama-sama ada. |
| [Beranda](<../../../../app/(frontend)/page.tsx>) dan [revisi pesanan](../../../../app/orderan/page.tsx) | Pilihan varian dan jumlah tersimpan di peramban. Beranda membatasi jumlah per baris menjadi 99 termasuk saat membaca ulang. |
| [Cart](<../../../../app/(backend)/api/cart/route.ts>) | Tamu membutuhkan produk aktif dengan stok positif. Keranjang staf memfilter stok nol dan memakai LEAST. PUT Tamu hanya menerima produk dan jumlah untuk permintaan WhatsApp. |
| [POS](<../../../../app/(frontend)/pos/page.tsx>) dan [store](../../../../lib/store.ts) | POS membentuk data ringkas, store memeriksa stok ketika menambah dan mengubah jumlah. Animasi juga bergantung pada stok. |
| [Request](<../../../../app/(backend)/api/request-pesanan/route.ts>) | Total lintas varian dibandingkan dengan stok saat mengajukan dan merevisi. Penerimaan memeriksa ulang, lalu mengurangi stok secara bersyarat. |
| [Transaksi](<../../../../app/(backend)/api/transaksi/route.ts>) dan [nota manual](../../../../components/ManualTransactionModal.tsx) | POST mengurangi quantity per baris kecuali adjustStock bernilai false. Koreksi memakai kembali detail lama. Pengamanan [Phase 0.3](../../../specs/sales-history-integrity/spec.md) sudah mencakup penguncian dan pembayaran awal. |

## Goals / Non-Goals

**Tujuan.** Buat satu aturan yang menentukan apakah kombinasi dapat ditampilkan, dapat dipesan dan berapa lama produksinya. Pisahkan mode per produk agar dua tipe barang bisa masuk satu nota. Pertahankan izin dan kontrak respons [Phase 0.2](../../../specs/internal-api-boundaries/spec.md).

**Batas.** Mode lama hanya menjaga kompatibilitas. Penetapan persediaan fisik, kategori, publikasi retail, kalender pemasok otomatis, perubahan janji setelah lunas dan penjadwalan pengrajin memerlukan fase tersendiri. Hindari perubahan cara konversi grosir, rumus piutang atau batas pekerjaan pengrajin.

## Decisions

Keputusan pemilik mencakup MTO, perlindungan stok lama, fleksibilitas waktu, produksi manual dan ketiadaan ambang review berdasarkan jumlah. Rincian implementasi berikut adalah usulan Codex untuk ditinjau sebelum Apply.

### 1. Simpan pilihan eksplisit dan pertahankan kolom stok

- Tambahkan mode pemenuhan `LEGACY` atau `MTO` pada Product dengan bawaan LEGACY. Tambahkan status manual, pasangan hari minimum dan maksimum opsional pada produk serta varian. Varian mengikuti mode induk. Status produk MTO baru harus dipilih secara sadar, termasuk saat beralih dari mode lama. Status varian kosong berarti mengikuti induk.
- Pertahankan Int stok agar pembaca lama tetap bekerja. Untuk produk MTO baru tanpa angka, simpan nol teknis dengan penanda stok belum diisi. Terhadap baris lama, biarkan nilai tersimpan utuh tanpa mengklaim kebenarannya. Abaikan input stok yang terbawa form lama saat MTO aktif. Saat kembali ke LEGACY, Owner perlu melihat dan mengonfirmasi nilai yang akan dipakai. Mengubah semua baris menjadi nullable sekaligus berisiko merusak pembaca SQL, form dan store.
- Simpan pasangan global di StoreSetting dengan nilai awal 2 dan 4. Jika baris pengaturan belum ada, pembacaan memakai nilai bawaan di memori. Hindari pola ALTER saat request pada [pengaturan](<../../../../app/(backend)/api/pengaturan/route.ts>). Terapkan perubahan melalui skrip aditif. Pertahankan logo, cetak dan kontak ketika menyunting satu pengaturan.
- Owner mengelola mode, status dan durasi, dengan validasi server pada POST, PATCH, edit gabungan dan jalur varian langsung. Admin tetap dapat membuat produk lama serta varian baru yang mewarisi aturan induk, mengubah informasi umum dan mengarsipkan. Tolak seluruh payload yang menyertakan kolom MTO terlarang sebelum mutasi. Catat aktor sesi dan nilai yang berubah tanpa menyalin data sensitif.

### 2. Hitung status per kombinasi dan siapkan respons sesuai peran

Gunakan fungsi murni dengan masukan mode, arsip, status produk dan varian, pilihan sah dan rentang waktu. Server memanggilnya kembali dari data terbaru saat mutasi. Jangan percaya flag dari klien.

| Keadaan | Hasil |
|---|---|
| Arsip atau HIDDEN | Hilangkan dari katalog publik dan Tamu. Pertahankan akses staf untuk pemeliharaan dan riwayat. Tolak pesanan baru. |
| UNAVAILABLE pada induk atau varian | Terlihat sementara tidak tersedia. Sembunyikan varian HIDDEN meskipun induk tidak tersedia. |
| PRE_ORDER pada salah satu tingkat yang terbuka | Tampilkan pre-order dan rentang khusus. Varian AVAILABLE tidak membatalkan pembatasan induk. |
| AVAILABLE atau warisan aktif | Tampilkan estimasi efektif dan izinkan pemesanan kombinasi yang sah. |
| Mode atau konfigurasi MTO rusak | Blokir pilihan terkait dan sediakan petunjuk perbaikan untuk Owner. Jangan berpindah diam-diam ke pemeriksaan stok. |

Produk dengan varian dapat dipesan bila sedikitnya satu varian diizinkan. Bedakan produk tanpa variasi dari produk yang semua variasinya tersembunyi sebelum menyaring respons. Pertahankan indikator `tersedia`. Tambahkan hanya status tampilan dan hari efektif yang diperlukan pada produk MTO dan pilihan publik. Saat varian berbeda waktu, minta pengguna memilih untuk melihat estimasi tepat. Tamu tetap menyusun pertanyaan WhatsApp tingkat produk bila ada pilihan sah. Jangan menganggapnya pesanan terkonfirmasi atau membuka izin varian dan harga staf.

### 3. Beri pelanggan rentang yang dapat dijelaskan

Satu pasangan adalah dua bilangan bulat positif dengan minimum ≤ maksimum. Mengosongkan keduanya mengembalikan warisan, kecuali pada status PRE_ORDER yang memerlukan rentang khusus di tingkat tersebut. Gunakan rentang varian, lalu produk, lalu toko. Jika induk pre-order, jangan izinkan varian menjanjikan waktu lebih cepat dari induk. Validasi kombinasi turunan ketika induk diedit. Hindari tambahan hari ganda dengan menyimpan rentang akhir.

Usulan satu pengiriman dengan produksi paralel memakai maksimum seluruh batas bawah dan maksimum seluruh batas atas MTO. Contohnya 2–6 dan 4–5 menghasilkan 4–6 hari. Abaikan baris LEGACY dalam perhitungan. Tampilkan durasi kalender, tanpa menghitung tanggal tiba atau menambah libur otomatis. Pemilik dapat mengubah rentang atau menutup pilihan saat bahan terhambat.

### 4. Lindungi isi keranjang ketika pilihan berubah

- Pertahankan identitas baris per produk, varian, label Aneka dan satuan sesuai kanal. Bawa status serta estimasi melalui data ringkas POS, pemindai, modal varian, pengubah jumlah dan pemulihan sesi. Untuk MTO sediakan input jumlah langsung. Periksa mode terkini sebelum menerapkan batas lama ketika membaca penyimpanan lokal.
- Di SQL staf pindahkan filter stok positif dan LEAST ke cabang LEGACY. Untuk MTO, baca jumlah tersimpan dan kedua status setelah JOIN. Tangani pula GET dan PUT Tamu. Pertahankan pemisahan akun, scope serta pemulihan cart yang gagal. Jangan menyimpan ulang hasil yang belum selesai dimuat.
- Tampilkan baris usang dengan tindakan tinjau atau hapus. Untuk pilihan tersembunyi gunakan pemberitahuan umum tanpa mengembalikan nama, foto atau rincian privat dari server. Cegah pemesanan sampai pengguna memperbaiki pilihan. Jangan membuang data tersimpan saat API gagal atau saat satu varian ditutup.
- Validasi bilangan sebelum konversi, penggabungan baris, perkalian harga, dan penjumlahan total. Tolak data di luar rentang Int tanpa pembulatan atau pemotongan. Batas 50 kombinasi berbeda milik request lama tetap terpisah dari jumlah pcs. Jangan menjadikan harga atau satuan sebagai pemicu review.

### 5. Periksa kembali di dalam transaksi dan simpan estimasi saat diterima

- Perluas [penguncian induk dan varian](../../../../lib/integritasProduk.ts) untuk mengambil konfigurasi terbaru dalam urutan ID yang sama. Untuk revisi dan penerimaan, klaim versi request lebih dulu. Baca konfigurasi global secara konsisten dengan kunci baca bersama setelah produk dan varian. Sediakan baris acuan tunggal saat migrasi bila belum ada. Penulis pengaturan global mengunci baris yang sama tanpa mengambil kunci produk sesudahnya.
- Bandingkan pilihan yang ditinjau dengan mode, status dan rentang efektif terbaru. Kirim nilai pembanding yang aman dari katalog. Perlakukan nilai itu hanya sebagai deteksi tampilan lama. Untuk MTO tanpa pembanding, minta muat ulang. Data baru tidak sah mendapat 400, perubahan pilihan mendapat 409. Pertahankan pemeriksaan kepemilikan, batas percobaan dan penyamaran respons.
- Simpan status dan rentang estimasi per baris request saat diajukan atau direvisi. Pada perbedaan estimasi tampilkan nilai lama dan baru kepada pihak berwenang. Gunakan alur revisi terverifikasi untuk meninjau dan menyimpan pilihan terkini sebelum menerima. Untuk request lama yang berubah menjadi MTO tanpa salinan, perlakukan sebagai pilihan yang perlu ditinjau. Penolakan staf tetap bisa dilakukan.
- Pada penerimaan dan POST transaksi simpan mode dan rentang yang disepakati ke kolom opsional pada rincian penjualan. Kosong pada histori lama berarti informasi belum tercatat. Jangan menghitung ulang janji lama saat membaca. Pertahankan nama, label dan harga dari 0.3. Hanya baris LEGACY mengikuti pemeriksaan dan pengurangan stok jalurnya. Batalkan seluruh transaksi campuran saat satu baris gagal. Lakukan notifikasi keberhasilan setelah commit.
- Perlakukan `adjustStock: false` hanya sebagai pengendali pengurangan stok. Penjualan baru selalu melalui validasi ketersediaan. Koreksi Owner yang mempertahankan baris historis tidak disaring dengan status baru. Validasi baris yang benar-benar ditambahkan. Pencatatan penjualan lama dengan produk yang kini ditutup perlu jalur khusus bila kelak dibutuhkan, agar parameter kasir tidak menjadi pintu untuk melewati validasi.

## Risks / Trade-offs

- **Klien lama dan cache** → Uji muat ulang dari keranjang pra-MTO, pemulihan koneksi dan service worker. Selaraskan dengan perubahan aktif `offline-pos` tanpa mengaktifkan transaksi offline.
- **Harga dan stok bocor melalui tambahan kolom** → Gunakan daftar kolom yang diizinkan per peran. Uji bentuk respons dan galat, termasuk foto serta pilihan tersembunyi.
- **Edit gabungan merusak identitas lama** → Pertahankan ID dan pemeriksaan rujukan 0.3 pada setiap jalur. Uji juga `separate-customer-label` dan foto bersama. Jangan mengarsipkan perubahan lain.
- **Versi campuran mengurangi stok pengganti** → Tunda aktivasi MTO sampai seluruh penulis kompatibel. Pantau konflik, kehilangan baris saat reload dan perbedaan stok tanpa menyimpan kontak pelanggan.

## Migration Plan

1. Catat pembanding skema 0.3, FK, ID, stok, cart, nota dan pembayaran sintetis. Uji skema lama dan penambahan berulang pada PostgreSQL sementara. Bangun Prisma Client yang sesuai dan pastikan pengujian histori tetap mewakili skema sebelum 0.3.
2. Verifikasi pemulihan cadangan terisolasi dan kompatibilitas pembaca lama. Pisahkan perubahan skema, rilis kode dan aktivasi. Verifikasi prasyarat skema 0.3 di setiap target. Penerapan ke layanan aktif memerlukan keputusan pemilik tersendiri.
3. Aktifkan contoh terpilih saja dalam uji coba. Bandingkan katalog, keranjang, penerimaan, POS, stok per ID dan cetak ulang. Periksa pesanan yang dibuat sebelum peralihan.
4. Jika terjadi masalah, tahan pesanan baru untuk produk MTO terdampak. Pertahankan kolom, aturan proteksi histori dan pembaca yang mengenali MTO. Jangan memulihkan aplikasi yang otomatis menjual berdasarkan 99999. Rekonsiliasi transaksi baru sesuai [prosedur pemulihan](../../../../docs/baseline/verifikasi-dan-pemulihan.md) sebelum mengubah mode atau data.
