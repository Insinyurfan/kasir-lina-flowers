# Lina Flowers | Konteks induk pengembangan e-commerce dan POS

**Edisi tinjauan bersama pemilik, ChatGPT, dan Codex · 28 Desember 2026 · Asia/Jakarta**<br />
**Titik acuan eksplorasi awal** — cabang `main`, commit `fcea800` tanggal 24 Desember 2026.<br />
**Posisi pekerjaan** — [Phase 0.1](openspec/changes/archive/2026-12-27-baseline-existing-pos-and-database/proposal.md) selesai 19/19, [Phase 0.2](openspec/changes/archive/2026-12-28-secure-internal-api-boundaries/verifikasi.md) selesai 24/24 dan [Phase 0.3](openspec/changes/archive/2026-12-28-protect-sales-history-and-integrity/verifikasi.md) selesai 22/22. Ketiganya sudah diarsipkan. Proteksi histori pada commit `648bc18` telah diuji di lingkungan terisolasi. Penerapan skema 0.3 dan rilis ke produksi belum dilakukan dalam pekerjaan ini. [Phase 1.1](openspec/changes/archive/2026-12-28-add-mto-product-availability/verifikasi.md) selesai 21/21, diuji lokal dan diarsipkan. [Phase 1.2](openspec/changes/archive/2026-12-28-add-channel-pricing-and-product-units/verifikasi.md) diimplementasikan dan diuji secara lokal. Perubahan OpenSpec sudah diarsipkan. Skema MTO dan retail, aktivasi produk serta rilis produksi belum dijalankan dalam pekerjaan ini.

> **Keputusan pemilik terbaru · 27 Desember 2026.** Jika ada perbedaan dengan usulan atau tanya-jawab lama, [klarifikasi operasional di bagian 1.1](#11-klarifikasi-operasional-terbaru) yang berlaku. Histori wajib utuh, produksi manual tetap tersedia, upah retail ditunda, dan stok lama tidak mengukur kapasitas MTO.

> Lina Flowers ingin menjual aksesori satuan kepada pelanggan umum tanpa mengganggu transaksi grosir yang berjalan. Pelanggan dapat membeli mulai satu pcs, membayar penuh secara online, lalu menunggu produksi dan pengiriman. Pemilik mengendalikan harga, ketersediaan, dan waktu pengerjaan. Sistem internal tetap memakai satu master produk dan satu catatan penjualan untuk setiap penjualan yang sah.

## Panduan membaca

| Penanda | Makna dan kekuatan bukti |
|---|---|
| **[KODE]** | Perilaku atau struktur yang terlihat dalam repository lokal pada titik acuan. Tidak menjamin versi produksi identik. |
| **[OBSERVASI]** | Hasil pemeriksaan lingkungan, OpenSpec, skrip uji, atau akses yang dicatat selama eksplorasi. |
| **[PEMILIK]** | Keterangan tentang usaha dan kebiasaan kerja yang disampaikan pemilik. |
| **[KEBUTUHAN]** | Permintaan eksplisit dalam arahan awal. Rincian yang kemudian diubah mengikuti jawaban terbaru pemilik. |
| **[DISEPAKATI]** | Pilihan atau koreksi yang dinyatakan langsung oleh pemilik dalam percakapan. |
| **[USUL]** | Rekomendasi Codex beserta alasan atau rancangan teknis. Masih bisa ditinjau. |
| **[ASUMSI]** | Nilai simulasi atau perkiraan untuk menguji ide. Jangan dipindahkan menjadi aturan produksi tanpa persetujuan. |
| **[TERBUKA]** | Belum ada jawaban yang cukup spesifik, ada perbedaan bukti, atau perlu verifikasi teknis. |

Penanda pada judul atau pembuka berlaku untuk bagian di bawahnya selama tidak ada penanda lain. Diagram target, nama model baru, nama change, contoh tarif, dan kriteria uji merupakan usulan kecuali dinyatakan lain. Jika ada perbedaan, pisahkan **apa yang sekarang dijalankan kode** dari **apa yang diinginkan pemilik**.

**Batas sumber.** Dokumen ini menggunakan permintaan awal yang ditempel, percakapan yang tersedia sampai permintaan dokumentasi, hasil eksplorasi, serta pemeriksaan ulang repository. Teks lengkap setiap balasan lama Codex tidak lagi tersedia untuk dicocokkan kata demi kata. Bagian 2 merekonstruksi pertanyaan dan opsi dari catatan eksplorasi serta jawaban pemilik yang tersedia. Urutan rinci, redaksi pilihan, dan kelengkapan pertanyaan di luar catatan itu tidak bisa dijamin. Bila konteks jawaban singkat tidak cukup, periksa kembali sebelum menjadikannya aturan. Percakapan lain, kontrak kurir, pengaturan merchant, dan kondisi database aktif tidak diasumsikan. Nama pembeli, nomor kontak, alamat pribadi, nilai rahasia, isi berkas konfigurasi privat, dan contoh akses sensitif sengaja tidak dicantumkan.

**Batas tindakan.** Hasil Phase 0.1 berupa [acuan POS dan database](docs/baseline/pos-dan-database.md), [kasus regresi](docs/baseline/kasus-regresi.md) serta [prosedur verifikasi dan pemulihan](docs/baseline/verifikasi-dan-pemulihan.md). Metadata database aktif masih belum terverifikasi. Penyusunan proposal berikutnya tidak mengubah aplikasi, database, konfigurasi hosting atau deployment.

### Daftar isi

1. [Arah bisnis dan keputusan terkini](#1-arah-bisnis-dan-keputusan-terkini)
2. [Riwayat tanya-jawab dan koreksi](#2-riwayat-tanya-jawab-dan-koreksi)
3. [Project dan teknologi saat ini](#3-project-dan-teknologi-saat-ini)
4. [Skema database saat ini](#4-skema-database-saat-ini)
5. [Alur operasional saat ini](#5-alur-operasional-saat-ini)
6. [Produk, harga, satuan, dan MTO](#6-produk-harga-satuan-dan-mto)
7. [Storefront, checkout, dan pelanggan](#7-storefront-checkout-dan-pelanggan)
8. [Pembayaran, pembatalan, dan email](#8-pembayaran-pembatalan-dan-email)
9. [Pengiriman, packing, dan subsidi silang](#9-pengiriman-packing-dan-subsidi-silang)
10. [Voucher dan perhitungan tagihan](#10-voucher-dan-perhitungan-tagihan)
11. [Produksi, pengrajin, dan laporan](#11-produksi-pengrajin-dan-laporan)
12. [Arsitektur dan model data target](#12-arsitektur-dan-model-data-target)
13. [Keamanan dan risiko teknis](#13-keamanan-dan-risiko-teknis)
14. [OpenSpec dan roadmap](#14-openspec-dan-roadmap)
15. [Pengujian, rilis, dan pemulihan](#15-pengujian-rilis-dan-pemulihan)
16. [Keputusan terbuka dan bahan tinjauan](#16-keputusan-terbuka-dan-bahan-tinjauan)
17. [Indeks API dan sumber](#17-indeks-api-dan-sumber)

## 1. Arah bisnis dan keputusan terkini

**[PEMILIK]** Lina Flowers memproduksi aksesori seperti bando, bros, bunga, dan produk lain. Usaha berjalan didominasi grosir atau reseller. Pengiriman keluar kota atau pulau dapat mencapai ratusan gross melalui ekspedisi langganan di Jakarta. Gudang menyimpan barang jadi dan bahan mentah. Stok numerik tidak diperbarui rutin. Pengrajin bekerja di rumah masing-masing setiap hari. Kendala dapat berasal dari bahan dan hari tutup pemasok.

**[KEBUTUHAN]** Pertahankan satu aplikasi yang dapat dikembangkan bertahap, satu backend, satu database terpusat, satu master produk, antarmuka publik dan internal terpisah, akses berdasarkan hak, dan harga sesuai jalur penjualan. Lindungi kasir, data lama, satuan, negosiasi grosir, dokumen cetak dan operasi toko. Hindari penulisan ulang menyeluruh atau duplikasi modul.

| Area | Arah yang berlaku sekarang | Status |
|---|---|---|
| Grosir B2B | Kasir internal, pembelian besar, harga khusus dan satuan lama. Alur pembayaran serta pengiriman grosir tetap berjalan. | Kebutuhan dan konteks pemilik |
| Retail B2C | Website publik untuk pcs. Harga satuan bisa jauh lebih tinggi dari harga borongan. Harga grosir tetap privat. | Kebutuhan dan konteks pemilik |
| Penerimaan order | Otomatis tanpa persetujuan karena jumlah atau nilai. Mulai satu pcs, tanpa minimum nominal dan tanpa batas maksimum bisnis yang dipilih. | Disepakati |
| Produksi | Made to Order (MTO). Estimasi bawaan 2–4 hari dan dapat disesuaikan. Pengrajin biasanya ditargetkan maksimal sekitar dua hari per orang. | Disepakati dan keterangan pemilik |
| Kalender | Produksi berlangsung setiap hari. Hitung hari kalender, siapkan pengecualian bila ada kendala bahan. | Praktik pemilik dan usulan penerapan |
| Stok | Nilai lama seperti `99999` hanya untuk mengatasi ketergantungan aplikasi. Pertahankan data dan lepaskan ketergantungan MTO bertahap tanpa mengganggu kasir. | Disepakati, S1 |
| Histori | Jaga semua rincian pembelian dan penjualan, laporan dan cetak ulang. Cegah hapus permanen yang berisiko dan arahkan ke arsip yang sudah ada. | Disepakati, H1 |
| Pencatatan produksi | Produksi manual sampai selesai diperbolehkan. Modul pengrajin tetap opsional, upah retail ditunda. | Disepakati, P1 |
| Pelanggan | Guest checkout, email wajib, akun retail opsional, detail sensitif perlu verifikasi. | Kebutuhan |
| Pembayaran | Lunas sebelum produksi, termasuk ongkir dan packing setelah potongan. QRIS diinginkan. Tidak ada COD, DP, atau cicilan untuk retail. | Disepakati |
| Gateway | Midtrans Snap kandidat utama. Metode lain mengikuti keputusan pemilik dan aktivasi akun. | Kebutuhan dan usulan |
| Pembatalan dan refund | Pelanggan menghubungi WhatsApp, admin memproses dan mencatat melalui dashboard. | Penafsiran sementara atas jawaban D06, perlu konfirmasi |
| Ekspedisi | SiCepat untuk e-commerce karena dapat menjemput. Rumah biasanya menjadi asal, Jakarta juga dimungkinkan. Lokasi dapat diatur. | Disepakati |
| Kemasan | Bubble wrap dan plastik untuk pesanan biasa. Kardus potong atau utuh sesuai kebutuhan. Pesanan sangat besar bisa dibagi ke plastik besar tanpa bubble wrap jika sesuai. | Keterangan dan arahan pemilik |
| Biaya packing | Rp2.000–Rp10.000 mengikuti jumlah. Pembagian tingkat dan satuan penagihan belum final. | Rentang disepakati |
| Evaluasi ongkir | Belajar dari hasil pengiriman aktual untuk mengurangi selisih secara bertahap. | Permintaan pemilik |
| Kekurangan ongkir | Di bawah Rp5.000 ditoleransi. Di atas Rp5.000 pemilik cenderung menagih. Tepat Rp5.000 perlu keputusan. | Batas sebagian disepakati |
| Kelebihan ongkir | Dipakai untuk subsidi silang antar pengiriman. | Disepakati |
| Voucher | Kode buatan toko, kuota terbatas atau tanpa batas. Hanya potongan nominal barang dan potongan ongkir. | Disepakati |
| Pelaporan | Pesanan online masuk ke operasi internal tanpa penjualan, penerimaan, atau kebutuhan produksi ganda. | Kebutuhan |

**[TERBUKA]** Belum ada persetujuan final atas seluruh detail teknis, tarif bertingkat, provider pendukung, role baru, atau aturan pengecualian. Menurut catatan eksplorasi, jawaban singkat “ya setuju” kemungkinan merujuk pada usulan pembatalan melalui WhatsApp. Lingkup persetujuan ini perlu dikonfirmasi. Pertanyaan “berarti sudah selesai ya” menutup eksplorasi, tanpa mengesahkan semua contoh Codex.

### 1.1 Klarifikasi operasional terbaru

**[DISEPAKATI] H1 — histori pembelian dan penjualan.** Penghapusan produk dalam kondisi apa pun tidak boleh menghapus atau mengubah transaksi yang sudah terjadi. Nama produk, variasi, harga pada saat transaksi, jumlah, satuan dan subtotal setiap baris harus tetap tersedia. Nota yang sudah diterbitkan, cetak ulang dan laporan keuangan harus mempertahankan isi serta angka historisnya. Berlaku juga untuk transaksi lama yang belum memiliki salinan lengkap data produk.

- Pertahankan dan manfaatkan fitur arsip yang sudah ada untuk produk yang tidak diproduksi lagi. Jika penghapusan permanen berpotensi merusak histori, cegah sebelum ada baris yang diubah dan arahkan pengguna ke **Arsipkan**. Aturan ini berlaku untuk semua jalur dan peran, termasuk saat produk sudah diarsipkan.
- **[KODE]** `Product.isArchived` serta tindakan arsip dan pulihkan sudah tersedia. [Handler koleksi produk](<app/(backend)/api/produk/route.ts>) dapat menghapus detail request dan transaksi. [Handler per ID](<app/(backend)/api/produk/[id]/route.ts>) memanggil penghapusan produk langsung. `TransactionItem` belum menyalin nama produk. [Riwayat penjualan](<app/(frontend)/penjualan/page.tsx>) dan [struk termal](lib/strukTermalCanvas.ts) masih membaca nama dari relasi produk. Skema lokal tidak menunjukkan model pembelian barang terpisah. Cakupan perlindungan tetap mencakup histori pembelian yang tersedia, tanpa mengasumsikan adanya modul pengadaan.
- **[USUL]** Di Phase 0.1 petakan setiap sumber kolom, relasi dan jalur cetak. Di Phase 0.3 lindungi histori di server, gunakan arsip saat keutuhan tidak bisa dijamin dan evaluasi snapshot. Jangan mengarang nama historis yang tak lagi dapat dibuktikan atau menganggap nama terkini pasti sama dengan nama saat nota terbit.

**[PEMILIK] P1 — pekerjaan di luar sistem.** Fitur pengrajin, penugasan, setoran dan upah telah tersedia tetapi belum dipakai rutin. Pengrajin kadang mengambil pekerjaan langsung atau pekerjaan dikoordinasikan oleh ibu pemilik tanpa pencatatan aplikasi. Pemakaian sistem akan bertahap. Tidak adanya catatan tugas atau setoran tidak membuktikan pekerjaan belum dilakukan.

**[DISEPAKATI]** Pertahankan seluruh modul lama tanpa perombakan yang tidak diperlukan. Sediakan jalur produksi manual sampai pesanan selesai tanpa kewajiban memilih pengrajin, membuat penugasan, mencatat setoran atau memasukkan upah. Packing dan pengiriman tetap dapat dilakukan bila barang siap. Pencatatan pengrajin opsional. **Keputusan rumus upah retail ditunda** sampai kebutuhan operasional lebih jelas dan tidak menghambat roadmap. Tarif serta saldo lama tidak diubah oleh klarifikasi ini.

**[PEMILIK] S1 — nilai stok pengganti.** Pemilik mengisi angka besar seperti `99999` untuk memenuhi ketergantungan sistem lama. Angka ini tidak mencerminkan persediaan fisik. Nilai yang sudah berubah karena transaksi lama juga tidak layak dijadikan perkiraan stok atau kapasitas kerja.

**[DISEPAKATI]** Pertahankan data lama. Lepaskan ketergantungan stok numerik pada alur MTO secara bertahap sambil menjaga kompatibilitas kasir. Jangan gunakan stok lama untuk menyimpulkan ketersediaan, bahan, kapasitas, estimasi waktu atau jumlah yang dapat diterima. Gunakan status manual dan estimasi yang dapat diatur. Jangan menafsirkan `99999` sebagai kode khusus untuk stok tak terbatas, menandai otomatis produk MTO berdasarkan angka, atau melakukan pembersihan massal.

**[DISEPAKATI] Kelanjutan.** Gunakan hasil eksplorasi dan roadmap bagian 14. Phase 0.1 mencatat perilaku, kesenjangan, kasus pembanding dan rencana pemulihan. Perubahan kode tetap berada pada fase terkait setelah otorisasi terpisah. Keputusan H1, P1 dan S1 tidak perlu ditanyakan ulang.

## 2. Riwayat tanya-jawab dan koreksi

### 2.1 Empat belas pertanyaan dari catatan eksplorasi pertama

Daftar awal ini menjaga jejak pertanyaan yang kemudian dibahas secara bertahap. “Belum dijawab” berarti tidak ada jawaban langsung yang cukup dalam konteks yang tersedia.

| ID | Pertanyaan Codex | Jawaban pemilik atau posisi terakhir |
|---|---|---|
| Q01 | Apakah semua produk grosir otomatis dijual retail? | Belum dijawab langsung. Arahan awal mengizinkan POS saja, online saja, atau keduanya. Codex menyarankan publikasi selektif. |
| Q02 | Apakah retail hanya menggunakan pcs? | Pemilik menargetkan pembelian satuan. Pcs menjadi dasar retail. Penjualan paket retail khusus belum dibahas. |
| Q03 | Apakah retail harus lunas sebelum diproduksi? | Ya, full payment. Pemilik menghindari risiko retur COD. |
| Q04 | Apakah pesanan normal langsung masuk produksi setelah dibayar? | Pemilik memilih checkout otomatis tanpa review jumlah. Pencatatan antrean setelah lunas diusulkan, pembagian pengrajin otomatis belum disetujui. |
| Q05 | Berapa batas jumlah sebelum konfirmasi manual? | Usulan batas dicabut. Pemilik mengatakan pesanan besar tetap dapat dipenuhi. |
| Q06 | Dua sampai empat hari termasuk hari libur atau hanya hari kerja? | Pengrajin bekerja setiap hari di rumah. Toko bahan dapat tutup saat tanggal merah. |
| Q07 | Kapan estimasi produksi mulai dihitung? | Belum dijawab eksplisit. Usulan saat pembayaran terverifikasi, dengan jam batas bila diperlukan. |
| Q08 | Apakah kedua channel masuk satu antrean produksi? | Kebutuhan awal menghendaki sistem terintegrasi dan rekap lintas order. Codex mengusulkan satu antrean dengan filter. Aturan prioritas belum dipilih. |
| Q09 | Bagaimana tarif pengrajin untuk pecahan gross atau pcs? | Pemilik menunda penetapan upah retail sampai dibutuhkan. Tidak menjadi prasyarat produksi, packing atau pengiriman. |
| Q10 | Dari mana pesanan retail dikirim? | Umumnya rumah, kadang Jakarta Kota. Pemilik ingin mengatur alamat sendiri. |
| Q11 | Bolehkah pelanggan membatalkan setelah produksi dimulai? | Alur WhatsApp dan pemrosesan admin tercatat sebagai arah sementara dari jawaban singkat D06. Hak pembatalan tiap tahap belum dirinci. |
| Q12 | Apakah ongkir masuk omzet produk? | Belum dijawab sebagai kebijakan laporan. Pemilik menetapkan subsidi silang ongkir. Codex mengusulkan pemisahan komponen. |
| Q13 | Apakah akun pelanggan harus tersedia sejak rilis pertama? | Akun bersifat opsional menurut arahan awal. Penundaan sampai guest checkout stabil adalah usulan. |
| Q14 | Apakah pesanan manual WhatsApp lama dipertahankan? | Arahan awal mempertahankan fungsi yang relevan. Codex mengusulkan tetap untuk negosiasi atau permintaan khusus. Penempatan menu dan nasib akses lama perlu ditinjau. |

### 2.2 Urutan dialog lanjutan

Isi kolom jawaban memisahkan pernyataan pemilik dari penafsiran Codex. Pilihan huruf lokal hanya berlaku untuk pertanyaan pada baris itu.

| ID | Pertanyaan atau opsi yang diajukan | Jawaban, koreksi, atau pertanyaan balik pemilik |
|---|---|---|
| D01 | Apakah retail kecil langsung bayar? A otomatis sampai ambang, B semua dikonfirmasi, C semua otomatis. | Pemilik meminta penjelasan opsi A. Ambang dihitung berdasarkan jumlah item atau nominal, dan berapa besarnya? |
| D02 | Codex mengusulkan maksimum otomatis 12 pcs per produk lintas varian, 24 pcs per keranjang, dan nominal opsional. Apakah pembelian 12 pcs mendapat harga eceran, lusin, diskon bertingkat, atau penawaran admin? | Pemilik menyatakan ambang pcs tidak relevan. Pesanan banyak bisa dipenuhi meski mungkin lebih lama. Dipilih semua otomatis. Harga satuan jauh lebih mahal karena pembeli borongan sering reseller. Tidak ada pilihan eksplisit mengaktifkan harga lusin otomatis. |
| D03 | Estimasi A tetap, B bertingkat menurut jumlah, atau C per produk dengan pengaturan sendiri? Apakah waktu terutama ditentukan jenis produk atau banyaknya order? | Pemilik memilih C. Pesanan 50 gross pun bisa selesai dalam empat hari, kecuali antara lain pemasok bahan tutup saat libur. |
| D04 | Apakah pengrajin tetap bekerja Sabtu, Minggu, dan tanggal merah bila bahan tersedia? | Ya, produksi setiap hari dari rumah masing-masing. Target biasanya maksimal sekitar dua hari per orang. Estimasi pelanggan default 2–4 hari dan semuanya bisa dikustomisasi. |
| D05 | Pembayaran A penuh, B DP, C kombinasi, D penuh atau COD? | Full payment saja. QRIS diinginkan. Pemilik tidak mau menangani retur COD akibat penerima tidak ada atau tidak siap membayar. |
| D06 | Pembatalan melalui tombol di website atau menghubungi WhatsApp dahulu dan diproses admin? | Pemilik menjawab “ya setuju”. Catatan eksplorasi mengaitkannya dengan alur WhatsApp lalu dashboard. Tidak ada persetujuan rinci untuk seluruh matriks refund. |
| D07 | Pengiriman semiotomatis atau terintegrasi? Ekspedisi apa yang biasa dipakai keluar kota, kurir umum, kargo, atau langganan? | Pemilik menjelaskan pesanan ratusan gross dikirim melalui ekspedisi di Jakarta. E-commerce menargetkan pembelian satuan dan akan memakai SiCepat karena mau menjemput. Pilihan integrator dan tingkat otomatisasi belum final. |
| D08 | Penjemputan dari toko di Jakarta, rumah atau gudang, atau beberapa lokasi? | Pemilik ingin alamat bisa diatur. Default kebanyakan di rumah dengan kemungkinan dari Jakarta Kota. |
| D09 | Apakah ada timbangan atau berat produk sudah diketahui? | Belum ada produk yang ditimbang. Bando berbeda berat karena mutiara atau bahan. Pemilik akan mengukur berat dan dimensi, lalu menanyakan berat volume. Kepemilikan timbangan tidak dinyatakan. |
| D10 | Kemasan A plastik dan bubble wrap, B kardus standar, atau C kombinasi? | Kemungkinan besar bubble wrap dan plastik. Jika banyak dapat memakai kardus bekas seperti dus mi, dipotong agar pas atau digunakan utuh bila muat. |
| D11 | Selisih kurang ditanggung toko, ditagih semua, atau memakai toleransi? | Pemilik menginginkan evaluasi otomatis supaya kesalahan makin kecil. Di bawah Rp5.000 dapat ditanggung, di atasnya kemungkinan ditagih. |
| D12 | Jika ongkir berlebih, apakah dikembalikan, dianggap tarif final termasuk penanganan, atau dibagi menurut ambang? | Pemilik memilih solusi sendiri. Seluruh kelebihan dijadikan subsidi silang. Tidak ada instruksi mengubahnya menjadi biaya packing. |
| D13 | Biaya kemasan ditanggung toko, tetap, bertingkat, atau standar gratis dengan ekstra opsional? | Pemilik menanyakan berapa biaya packing yang lazim. Codex memberi gambaran bahan, tarif, dan pengaruh terhadap pembelian kecil. |
| D14 | Perlukah minimum belanja karena harga barang bisa sangat murah? | Pemilik lebih dahulu menetapkan tarif packing Rp2.000–Rp10.000 bergantung jumlah. Jika sangat banyak, dapat menjadi dua plastik besar tanpa bubble wrap. Pengalaman pengiriman ke Bandung dinilai aman oleh pemilik. |
| D15 | Setelah ada biaya packing, apakah boleh checkout satu pcs meski hanya seharga Rp3.000? | Ya, tanpa minimum belanja. Menurut pemilik, ongkir relatif mahal bisa mendorong pelanggan menambah barang sendiri. Pemilik meminta voucher yang dapat dimasukkan ketika checkout, kode dibuat sendiri, kuota sedikit atau unlimited. |
| D16 | Apakah voucher tersembunyi, publik, atau dapat dipilih per voucher? Codex juga menawarkan persentase, nominal, subsidi ongkir, dan gratis packing. | Pemilik membatasi jenis promo menjadi diskon nominal atau diskon ongkir saja. Tidak menjawab pilihan distribusi secara eksplisit. |
| D17 | Pemilik menanyakan apakah diskusi sudah selesai. | Codex menutup eksplorasi awal dan menyarankan proposal Phase 0. Pemilik meminta dokumen ini lebih dahulu untuk ditinjau bersama ChatGPT. |
| D18 | Pemilik memberi klarifikasi operasional sebelum Phase 0.1. | H1, P1 dan S1 berlaku sebagai keputusan terbaru. Lanjutkan roadmap semula ke tahap proposal tanpa implementasi. |

### 2.3 Usulan lama yang harus dibaca sebagai riwayat

| Usulan atau contoh terdahulu | Arah terkini |
|---|---|
| Konfirmasi di atas 12 pcs per produk, 24 pcs per keranjang, atau nominal besar seperti Rp1 juta | Ditinggalkan. Tidak ada ambang persetujuan checkout berdasarkan jumlah atau nominal. |
| Kenaikan otomatis dari 2–4 hari menjadi 3–5, 4–7, 7–14 atau 14–21 hari menurut kelompok pcs | Ditinggalkan. Variasi nyata dipengaruhi produk, bahan dan kesiapan. Kuantitas saja tidak menentukan lama produksi. |
| Menganggap 12 pcs di website otomatis sama dengan tarif 1 lusin di kasir | Tidak disepakati. Lindungi harga grosir dan gunakan harga retail terpisah. |
| Satu lokasi asal permanen atau langsung memakai alamat toko di konfigurasi lama | Diganti dengan beberapa lokasi yang dapat dipilih. Rumah menjadi default. |
| Semua paket menggunakan kardus standar atau selalu memakai bubble wrap | Diganti dengan kemasan fleksibel. Perlu dukungan beberapa paket. |
| Gratis packing, biaya tetap, biaya opsional, atau minimum belanja Rp15.000–Rp20.000 | Diganti dengan packing bertingkat dan tidak ada minimum pembelian. |
| Kelebihan ongkir dikembalikan atau dijadikan biaya kemasan | Diganti dengan subsidi silang. |
| Persentase, voucher gratis packing, cashback, koin, poin dan promo kompleks | Di luar cakupan. Hanya nominal barang dan ongkir. |
| Satu pembayaran dalam segala keadaan | Satu pelunasan utama. Jika selisih ongkir ditagih, perlu jenis penerimaan tambahan tersendiri untuk order yang sama. |
| Status awal `WAITING_REVIEW` untuk order besar | Hilangkan dari jalur normal. Pemeriksaan anomali pembayaran atau perubahan setelah bayar tetap perlu jalur penanganan. |

## 3. Project dan teknologi saat ini

### 3.1 Hasil pemeriksaan [OBSERVASI]

- Project `D:\kasir-lina-flowers` pada `main`, referensi lokal `main...origin/main`. Versi live tidak dicocokkan dengan commit. Saat pemeriksaan awal, Git menampilkan direktori `.agents/` dan `.claude/` di luar pelacakan. Keduanya dibiarkan.
- Ada 25 berkas halaman, 40 berkas Route Handler di bawah `app/(backend)/api` dan 84 operasi HTTP eksplisit, terdiri dari 28 GET, 21 POST, 13 PATCH, 19 DELETE, 3 PUT. Jalur `/gambar` berada di luar hitungan API.
- [Homepage Lina Flowers](https://linaflowers.my.id/) merespons HTTP 200 dengan judul Lina Flowers saat eksplorasi. Hal ini hanya memastikan halaman awal merespons saat itu. Tidak ada uji pembayaran, operasi internal, atau penetrasi pada produksi.
- Ada 24 model di [prisma/schema.prisma](prisma/schema.prisma). Perbandingan dengan [skema client lokal](lib/generated/prisma/schema.prisma) tidak menemukan perbedaan setelah spasi dan baris kosong diabaikan.
- Verifikasi struktur PostgreSQL secara baca-saja sebelumnya terhenti karena sertifikat TLS tidak terverifikasi. Layanan metadata alternatif Supabase mengembalikan HTTP 401. Tidak ada pembacaan baris pelanggan untuk menyusun dokumen ini. Belum ada bukti kesamaan tabel, indeks, izin, kebijakan akses, isi data, atau versi produksi dengan checkout lokal.
- Skrip perhitungan lokal melaporkan 21 lulus dan 0 gagal saat eksplorasi. Ini tidak mencakup alur browser, database, provider, pencetakan fisik atau pengujian menyeluruh POS.
- OpenSpec saat itu menunjuk root project lokal. Ada 12 change aktif, satu direktori perubahan terdahulu di arsip, dan nol capability permanen dalam inventaris spesifikasi. Lihat bagian 14.

### 3.2 Stack [KODE]

Versi lokal terpasang diperiksa melalui metadata paket. Rentang versi di [package.json](package.json) dan versi yang benar-benar dipakai lingkungan deployment dapat berbeda. [package-lock.json](package-lock.json) penting untuk instalasi yang dapat diulang.

| Area | Teknologi atau konfigurasi | Fungsi |
|---|---|---|
| Kerangka | Next.js 16.2.4 dengan App Router, React dan React DOM 19.2.4 | Halaman, route group, Route Handler |
| Bahasa dan build | TypeScript 5.9.3 dengan strict aktif, alias `@/*` ke root, ESLint 9, Turbopack | Pemeriksaan tipe dan build. Direktori skrip dikecualikan dari konfigurasi TypeScript utama. |
| Tampilan | Tailwind CSS 4.2.4, Lucide React 1.16.0, Recharts 3.8.1 | Tampilan responsif, ikon, grafik |
| State | Zustand 5.0.13, state React, penyimpanan browser dan keranjang DB internal | Keranjang kasir, katalog tamu, preferensi perangkat |
| Data | Prisma dan Prisma Client 6.19.3, PostgreSQL, Supabase sebagai layanan yang dikonfigurasi | ORM dan sejumlah query SQL langsung, koneksi melalui [lib/prisma.ts](lib/prisma.ts) |
| Akses | bcryptjs 3.0.3, sesi internal bertanda tangan HMAC, pemeriksaan pengguna melalui DB | Login internal khusus aplikasi |
| Media | Cloudflare R2, aws4fetch 1.0.20, kompatibilitas URL Supabase Storage lama, Next Image dan `/gambar` | Unggah dan penyajian gambar |
| Perangkat | html5-qrcode 2.3.8 dan react-barcode 1.6.1 | Pemindaian dan tampilan barcode |
| Dokumen | Canvas, JPG, PDF, HTML cetak, Web Bluetooth dan ESC/POS | Dokumen penjualan, label dan printer termal |
| Hosting | Vercel, [vercel.json](vercel.json) mengatur `sin1`. Paket Vercel Analytics 2.0.1 terpasang. | Konfigurasi repo tidak membuktikan semua fitur aktif di hosting. |
| PWA | [app/manifest.ts](app/manifest.ts), [public/sw.js](public/sw.js), [pendaftar service worker](components/PendaftarServiceWorker.tsx) | Aset dan gambar tersimpan, navigasi dengan cadangan luring, kontrol pembaruan |
| Spesifikasi | OpenSpec dengan skema `spec-driven` | Perencanaan perubahan dan pencatatan skenario |

Skrip paket tersedia untuk dev, build, start, dan lint. Belum ada skrip test pada manifest paket. Belum ditemukan modul khusus Midtrans, SiCepat, Biteship, RajaOngkir, Resend, voucher atau refund retail pada source yang diperiksa.

### 3.3 Peta repository [KODE]

| Lokasi | Tanggung jawab dan kaitannya dengan pengembangan |
|---|---|
| [AGENTS.md](AGENTS.md) dan [CLAUDE.md](CLAUDE.md) | Panduan project. Saat implementasi nanti, periksa dokumentasi Next.js yang terpasang karena versi ini memiliki perubahan konvensi. |
| [app/layout.tsx](app/layout.tsx) | Layout client, pemeriksaan sesi untuk navigasi, menu per role, notifikasi dan pendaftaran PWA. Daftar halaman publik meliputi `/`, `/login`, `/lacak`, `/orderan`. Struk diperlakukan terpisah. |
| [app/globals.css](app/globals.css) | Identitas rose, blush, pink, putih, panel, tombol, toast, breakpoint desktop dan layar pendek. |
| [app/(frontend)](<app/(frontend)>) | Halaman katalog root dan mayoritas halaman operasional internal. Nama grup tidak menjadi bagian URL. |
| [app/(backend)/api](<app/(backend)/api>) | Handler HTTP. Logika bisnis masih tersebar di handler, komponen, dan utilitas. |
| [app/(backend)/gambar](<app/(backend)/gambar>) | Perantara gambar dari host yang dikenali. Penting untuk cache aset dan kompatibilitas perangkat. |
| `app/login`, `app/orderan`, `app/lacak`, `app/struk/[id]` | Login, pembukaan order, pelacakan, struk mandiri. `/pesan` mengarahkan ke katalog, `/tentang` ke login. |
| [components](components) | Galeri, penampil foto, form foto, modal transaksi manual, printer, penanganan sesi, toast. |
| [lib](lib) | Konversi satuan, aturan pengrajin, piutang, Waktu Indonesia Barat (WIB), sesi, pencatatan, media, cetak, menu dan state. Client Prisma dihasilkan di `lib/generated/prisma`. |
| [prisma](prisma) dan [scripts](scripts) | Skema, SQL penambahan kolom foto, migrasi pelanggan, pengisian pembayaran lama, skrip data dan uji hitungan. Keberadaan skrip tidak membuktikan skrip pernah dijalankan. |
| [next.config.ts](next.config.ts) | Host gambar terbatas, pengaturan pengembangan, serta header khusus agar berkas service worker diperiksa ulang. |
| [CATATAN-SESI.md](CATATAN-SESI.md) dan [PANDUAN-R2.md](PANDUAN-R2.md) | Riwayat beban transfer data, cache dan transisi media. Catatan historis perlu dicocokkan dengan keadaan terkini. |

### 3.4 Alur komponen aplikasi [KODE]

```mermaid
flowchart TD
    Visitor[Pelanggan katalog] --> Catalog[Katalog dan keranjang browser]
    Staff[Pengguna internal] --> UI[POS dan halaman internal]
    Catalog --> Request[API katalog dan permintaan]
    UI --> Internal[API operasional]
    Request --> Data[Prisma dan SQL]
    Internal --> Data
    Data --> DB[(PostgreSQL)]
    UI --> Print[Nota, struk, surat jalan, label]
    Internal --> Media[R2 dan jalur gambar lama]
    Catalog --> Proxy[Next Image dan perantara gambar]
    Proxy --> Media
    Catalog --> WA[WhatsApp]
```

**[USUL]** Pertahankan bentuk aplikasi ini. Pisahkan aturan harga, order, pembayaran, pengiriman, produksi, dan laporan ke modul server supaya setiap jalur masuk memakai aturan yang sama. Perluasan bertahap mengurangi risiko perubahan serentak pada POS dan dokumen cetak.

## 4. Skema database saat ini

### 4.1 Kamus 24 model [KODE]

Semua model lokal menggunakan `id` integer sebagai kunci utama. Sebagian besar menaik otomatis. `StoreSetting` memakai nilai bawaan 1. Rupiah dan kuantitas pada jalur transaksi lama disimpan sebagai bilangan bulat. Tanda tanya pada nama field menunjukkan nilai opsional. Sumber utamanya [skema Prisma](prisma/schema.prisma). Hubungan berupa angka biasa dibedakan dari foreign key (FK) yang dideklarasikan.

| No. | Model | Field penting, hubungan dan batasan |
|---|---|---|
| 1 | `User` | Nama pengguna unik, nama lengkap, foto opsional, informasi autentikasi internal dan `role` bertipe String. Satu pengguna memiliki beberapa keranjang. |
| 2 | `Product` | `nama_produk`, `harga`, `satuanHarga` default pcs, `stok` integer wajib tanpa default, `barcode?` unik, gambar utama, daftar gambar tambahan, posisi X/Y default 50, `isArchived` default false. Direferensikan transaksi, cart, request, varian, tarif. |
| 3 | `ProductVariant` | FK produk, `name`, `gambar?`, `priceModifier?`, `order`, waktu pembuatan dan perubahan. Unik per produk dan nama. Hapus produk dapat menghapus varian secara berantai. |
| 4 | `Transaction` | `trxNumber?` unik, `tanggal`, `total_harga`, metode bayar, `status` default Paid, nama pembeli, `customerId?`, nama kasir, `status_pengiriman` default Diproses, nama pengrajin lama. Relasi ke item, pembayaran, notifikasi, dan maksimal satu request. Pelanggan dihapus membuat FK kosong. |
| 5 | `TransactionItem` | FK transaksi dan produk, `variantId?` berupa angka informatif, `variantName?`, `label?`, `basePrice`, `priceModifier?`, `jumlah`, `subtotal`, `satuanHarga`, `packed`, `packedAt?`. Banyak penugasan per baris. Belum ada salinan nama produk. |
| 6 | `Payment` | FK transaksi, tanggal dana diterima, nominal, metode, catatan, identitas pencatat, waktu pencatatan. Indeks transaksi dan tanggal. Banyak pembayaran diperbolehkan. |
| 7 | `Expense` | Tanggal, nominal, kategori, catatan, metode, bukti foto opsional, pencatat, waktu perubahan. Indeks tanggal dan kategori. |
| 8 | `Customer` | Nama kanonik unik, telepon dan catatan opsional, waktu perubahan. Terhubung dengan harga khusus dan transaksi grosir. |
| 9 | `CustomerPrice` | `customerName`, `customerId?`, `productId`, `variantId` default 0, `price`. Kombinasi nama pelanggan, produk, varian unik. FK pelanggan opsional. ID produk dan varian di sini tidak dideklarasikan sebagai FK Prisma. |
| 10 | `CustomerCode` | Kode unik untuk pelengkapan otomatis label internal. Tidak ada relasi FK ke varian. |
| 11 | `UserCart` | FK pengguna, `scope` default produk, nama pelanggan, metode pembayaran, penanda sesi aktif, waktu perubahan. Unik per pengguna dan scope. |
| 12 | `UserCartItem` | FK keranjang dan produk, ID varian opsional, label, quantity, penyesuaian harga dasar opsional, satuan pesan default pcs. Indeks cart dan produk. |
| 13 | `OrderRequest` | `code` unik, nama, telepon, status default Menunggu, alasan penolakan, total, `transactionId?` unik dan FK, waktu perubahan. Indeks status bersama waktu dan indeks telepon. |
| 14 | `OrderRequestItem` | FK request dan produk. Salinan nama produk, ID varian default 0 tanpa FK, nama varian, kuantitas, harga satuan, subtotal. Belum menyimpan satuan dan faktor konversi. |
| 15 | `OrderStatusHistory` | FK request, status, deskripsi opsional, waktu kejadian. Indeks request dan waktu. Berlaku untuk request lama. |
| 16 | `Kelompok` | Nama unik, ketua opsional dengan FK unik ke pengrajin, daftar anggota, waktu perubahan. |
| 17 | `Pengrajin` | Nama unik, FK kelompok opsional, relasi ketua, tarif cadangan opsional, satuan tarif default gross, penerima upah default SENDIRI, status aktif. Ada relasi terpisah untuk pekerjaan dan penerimaan upah. |
| 18 | `TarifPengrajin` | FK pengrajin dan produk, tarif, waktu perubahan. Unik per pasangan pengrajin dan produk. Satuan belum disimpan khusus per baris tarif. |
| 19 | `Penugasan` | FK detail transaksi dan pengrajin, jumlah ditugaskan, tenggat, catatan, pembuat, waktu perubahan. Indeks item, pengrajin, tenggat. |
| 20 | `Setoran` | FK penugasan, pengrajin pekerja dan penerima upah. Tanggal, jumlah, tarif saat setor, penanda tarif cadangan, nilai, catatan dan pencatat. Penghapusan referensi penting dibatasi. |
| 21 | `Penarikan` | FK pengrajin penerima, tanggal, nominal, `expenseId?` unik, catatan dan pencatat. Tautan pengeluaran dijaga aplikasi, tidak dideklarasikan sebagai FK Prisma. |
| 22 | `StoreSetting` | Brand, alamat, footer, logo toko, logo struk dan nomor tujuan WhatsApp opsional. Belum memodelkan beberapa titik pickup. |
| 23 | `Notification` | FK transaksi opsional, role tujuan dan pengirim, nama pengirim, status pengiriman, pesan, penanda dibaca/disembunyikan dan waktu. Kombinasi transaksi, role tujuan, role pengirim dan status memiliki constraint unik. |
| 24 | `ActivityLog` | Aksi, entitas, ID entitas opsional, judul, deskripsi, aktor, metadata JSON dan waktu. Indeks berdasarkan waktu, entitas/aksi, dan role/waktu. |

### 4.2 Relasi yang dideklarasikan [KODE]

```mermaid
erDiagram
    User ||--o{ UserCart : memiliki
    UserCart ||--o{ UserCartItem : memuat
    Product ||--o{ UserCartItem : dipilih
    Product ||--o{ ProductVariant : mempunyai
    Customer o|--o{ CustomerPrice : terkait
    Customer o|--o{ Transaction : membeli
    Transaction ||--o{ TransactionItem : mencakup
    Product ||--o{ TransactionItem : dijual
    Transaction ||--o{ Payment : dibayar
    Transaction o|--o{ Notification : berkaitan
    OrderRequest o|--o| Transaction : diterima
    OrderRequest ||--o{ OrderRequestItem : memuat
    Product ||--o{ OrderRequestItem : diminta
    OrderRequest ||--o{ OrderStatusHistory : berubah
    TransactionItem ||--o{ Penugasan : dibagi
    Pengrajin ||--o{ Penugasan : mengerjakan
    Penugasan ||--o{ Setoran : menghasilkan
    Pengrajin ||--o{ Setoran : pekerja
    Pengrajin ||--o{ Setoran : penerima
    Pengrajin ||--o{ Penarikan : mencairkan
    Pengrajin ||--o{ TarifPengrajin : bertarif
    Product ||--o{ TarifPengrajin : dinilai
    Kelompok o|--o{ Pengrajin : anggota
    Pengrajin o|--o| Kelompok : memimpin
```

`CustomerCode`, `StoreSetting`, `ActivityLog`, dan `Expense` tidak memiliki relasi Prisma eksplisit ke model lain. Kode pelanggan disalin ke label. `Penarikan.expenseId` merupakan tautan logis ke `Expense`. Diagram sengaja tidak menggambar ID tanpa constraint sebagai FK.

**Risiko penghapusan.** Penghapusan transaksi dapat menghapus item, pembayaran, dan notifikasi melalui cascade serta melepaskan kaitan request. Penghapusan item dapat memengaruhi penugasan. Setoran dapat menahan penghapusan penugasan. Ada handler produk yang secara eksplisit menghapus detail request dan transaksi sebelum menghapus produk. Periksa seluruh rantai serta jalur hapus massal sebelum ada penjualan retail.

### 4.3 Migrasi dan perbedaan skema [KODE] [TERBUKA]

Direktori `prisma/migrations/` tidak ditemukan di checkout. [SQL foto](prisma/scripts/foto-produk.sql) menambah galeri produk dan foto varian. [Skrip pelanggan](prisma/scripts/migrate-customers.ts) menormalisasi dan menghubungkan pelanggan. [Skrip pembayaran](scripts/backfill-payments.cjs) ditujukan mengisi pembayaran transaksi lama berstatus Paid yang belum punya pembayaran. Ada juga skrip transisi PostgreSQL lokal, media dan inspeksi.

Beberapa jalur baca memiliki efek samping. `api/pengaturan` memastikan kolom opsional dan dapat membuat pengaturan awal. `api/notifikasi` memastikan kolom penanda tersembunyi. `api/log-aktivitas` memanggil pembuatan tabel dan indeks jika belum ada melalui [lib/activityLog.ts](lib/activityLog.ts). Jangan memakai GET tersebut sebagai pengganti inspeksi metadata baca-saja.

**[USUL]** Phase 0 perlu membandingkan metadata aplikasi dan DB aktif melalui akses terverifikasi, termasuk aturan hapus, indeks, default, nilai kosong, kebijakan Supabase, dan riwayat migrasi yang mungkin ada di luar repo. Uji pemulihan backup pada lingkungan terisolasi. Tetapkan baseline tanpa menjalankan ulang pembuatan tabel yang sudah berisi data. Ikuti [panduan baselining Prisma](https://www.prisma.io/docs/orm/prisma-migrate/workflows/baselining) dengan penyesuaian untuk versi 6 yang terpasang. Rancang migrasi penambahan secara bertahap dan keluarkan perubahan struktur dari jalur permintaan aplikasi.

## 5. Alur operasional saat ini

### 5.1 Katalog dan permintaan manual [KODE]

1. [Halaman utama](<app/(frontend)/page.tsx>) memuat katalog publik serta pengaturan tampilan. Pencarian nama, urutan natural naik atau turun, terbaru dan terlama dikerjakan di browser. Kartu ditampilkan bertahap, 16 item per tahap. Ini membatasi render gambar, sedangkan daftar produk diambil sekaligus.
2. Komponen galeri memakai sampul, foto tambahan dan gambar berdasarkan pilihan varian. Ada popup, penampil foto, jumlah, dan mode belanja. Keberadaan nomor tujuan WhatsApp memengaruhi ketersediaan mode pemesanan.
3. Keranjang katalog lokal dibedakan dengan kombinasi produk dan varian, dimuat ulang setelah refresh. Pemesanan baru meminta nama dan telepon. Permintaan disimpan dahulu, kemudian pelanggan dapat meneruskan pesan melalui WhatsApp. Menutup chat tidak menghapus permintaan.
4. [API request](<app/(backend)/api/request-pesanan/route.ts>) menggabungkan kombinasi produk dan varian, menyaring jumlah, membatasi sampai 50 kombinasi berbeda, serta memeriksa total kuantitas lintas varian terhadap stok produk. Produk bervarian memerlukan varian yang valid. Harga acuan berasal dari harga absolut varian bila ada, atau harga produk. Batas teknis ini milik alur lama dan tidak menjadi aturan bisnis retail.
5. Server membuat kode acak delapan karakter dengan alfabet yang menghindari karakter mudah tertukar, status Menunggu, detail dan riwayat, lalu notifikasi internal. [Halaman orderan](app/orderan/page.tsx) membuka rincian berdasarkan kode dan dapat memuat ulang isinya ke keranjang untuk diedit selama Menunggu. PUT mengganti daftar item dan menambah jejak perubahan.
6. Owner atau Admin dapat menolak disertai alasan atau menerima dengan harga yang dikonfirmasi. Bila daftar harga dikirim, seluruh item harus tercakup. Jalur penerimaan memeriksa stok, memperbarui harga item, membuat transaksi Unpaid dengan metode Belum Bayar dan pengiriman Sedang Disiapkan, mengurangi stok, menautkan request, lalu memperbarui riwayat dalam transaksi DB.
7. [Halaman lacak](app/lacak/page.tsx) memakai nomor TRX dan nomor HP yang sesuai untuk melihat status. Ini berbeda dari pembukaan orderan dengan kode. Respons pembukaan kode menyembunyikan identitas, tetapi saat status bukan Menunggu dapat memuat harga, termasuk ketika ditolak. Jalur lacak TRX tidak mengirim harga. Sebagian respons internal menyamarkan telepon bagi non-Owner.
8. Status lama mencakup Diproses, Sedang Disiapkan, Siap Kirim, Siap Dikirim, Dikirim dan Selesai. Ada pemetaan kompatibilitas untuk beberapa nama lama. Beberapa jalur mengubah status melalui handler berbeda. Jangan mengganti string tersimpan tanpa pemetaan dan uji histori.

**[USUL]** Pertahankan permintaan manual selama diperlukan untuk negosiasi, pisahkan dari checkout retail yang mengunci harga. Perketat akses lama, termasuk rincian harga pada pesanan ditolak, pesan galat yang menyebut stok, serta pembacaan dan pengubahan dengan kode saja. Hindari kondisi dua petugas menerima permintaan yang sama atau pelanggan mengubahnya bersamaan dengan penerimaan. Gunakan pemeriksaan status bersyarat di dalam transaksi.

### 5.2 POS, satuan dan pelanggan [KODE]

- [POS](<app/(frontend)/pos/page.tsx>) mendukung pencarian, pemindai barcode, variasi, satuan pesan, harga pelanggan, koreksi harga oleh kasir, dan label berbasis kode pelanggan. [State POS](lib/store.ts) menggunakan Zustand. [API cart](<app/(backend)/api/cart/route.ts>) mengidentifikasi pengguna dari sesi. Scope `pos` dan `produk` disimpan terpisah dari keranjang katalog publik. Ada juga pengalaman pengguna login dengan role `Tamu`.
- Kunci baris cart menggabungkan ID produk, ID varian atau 0, satuan pesan dan label yang dinormalisasi. Dua label berbeda dapat menghasilkan dua baris walaupun produk dan varian sama. Label internal untuk cabang pelanggan tidak sama dengan varian produk. Pertahankan Mode Aneka dan kasus tampilan data lama.
- [Konversi satuan](lib/satuan.ts) menggunakan 1 pcs, 12 pcs per lusin, 72 pcs per setengah gross, dan 144 pcs per gross. Harga per satuan pesan dihitung dengan membulatkan harga dasar dikalikan faktor satuan pesan lalu dibagi faktor satuan harga. Jalur ini dipakai grosir.
- Tiga unit `setengah_gross` berarti 216 pcs dan dicetak 1½ Gross. Harga satuan yang ditampilkan di dokumen dapat mengikuti patokan per gross penuh, dengan subtotal menunjukkan nilai pembelian sesungguhnya.
- `ProductVariant.priceModifier` digunakan sebagai **harga absolut pengganti** ketika terisi. Nama field dan komentar formula di detail transaksi bisa menyesatkan. Di POS harga efektif yang telah dihitung disimpan sebagai `basePrice` dan `subtotal` dihitung dari harga baris dikali jumlah. Jangan menambahkan harga varian dua kali. Bedakan nilai kosong dengan angka nol.
- POS mencari harga pelanggan varian, lalu harga pelanggan level produk, lalu nilai acuan varian atau produk. Penyimpanan patokan dari POS umumnya pada `variantId = 0`. [API harga pelanggan](<app/(backend)/api/harga-pelanggan/route.ts>) dapat membersihkan override varian saat patokan produk disimpan. Simpan semantik negosiasi tersebut dan karakterisasi perilaku checkbox ingat harga sebelum refaktor.
- Master pelanggan mengutamakan ID dan masih mendukung nama huruf besar. Penggantian nama menyelaraskan harga khusus. Sejumlah jalur membuat atau mengingat data pelanggan secara terpisah dari penjualan. Jangan mencampur pembeli retail berdasarkan kecocokan nama.
- `Product.stok` masih wajib pada form produk. State POS membatasi penambahan berdasarkan stok. SQL pemuatan cart menyaring stok nol dan memakai jumlah terkecil antara stok dengan quantity. Ini dapat membuang isi keranjang saat refresh walaupun pembatas visual sudah dihapus.

### 5.3 Transaksi, piutang, dan laporan [KODE]

[Handler transaksi](<app/(backend)/api/transaksi/route.ts>) menerima keranjang internal, metode, pembeli, kasir, tanggal dan status pengiriman. Total dihitung dari nominal baris yang dikirim frontend. Nomor transaksi dicari dari angka positif terkecil yang belum digunakan, dengan ID sebagai cadangan untuk nomor lama. Jalur penerimaan request menjalankan logika serupa. Ada risiko dua proses memilih nomor yang sama meskipun kolom unik mencegah dua nilai identik tersimpan.

Metode Belum Bayar membuat transaksi Unpaid. Metode bayar langsung membuat Paid dan pembayaran awal bila nominal positif. Penulisan transaksi, pembayaran awal, pengurangan stok, patokan pelanggan dan notifikasi tidak seluruhnya berada dalam satu operasi atomik. Flag untuk tidak menyesuaikan stok dipakai [modal transaksi manual](components/ManualTransactionModal.tsx) saat memasukkan penjualan lama. Pengurangan reguler menggunakan quantity baris. Jangan menganggap angka lama telah dinormalisasi ke pcs.

Perubahan isi riwayat transaksi dibatasi ke Owner di handler PATCH transaksi. Admin dibatasi pada pengiriman di jalur ini. [Pencocokan baris](lib/transactionItems.ts) mempertahankan ID item yang cocok berdasarkan produk, varian, label dan satuan agar centang packing bertahan. Periksa dampak pengurangan kuantitas terhadap pekerjaan yang sudah dibagikan.

- [Aturan piutang](lib/piutang.ts) menghitung sisa sebagai maksimum nol atau total dikurangi jumlah penerimaan. Pelunasan terjadi saat jumlah terbayar mencapai atau melebihi total. `Transaction.status` dipertahankan sebagai status turunan yang kompatibel dengan pembaca lama.
- Pencatatan pembayaran terpisah menolak nominal tidak valid dan nominal di atas sisa, lalu mencatat pembayaran dan memperbarui status dalam transaksi DB. Tersedia penghapusan pembayaran dan pelunasan massal. Metode internal yang dikenali ialah Tunai, Transfer Bank, dan QRIS. QRIS manual lama tidak membuktikan adanya koneksi gateway.
- Piutang dikelompokkan per pelanggan, bawaan 90 hari dengan opsi semua, dan umur 0–7, 8–14, 15–30, lebih dari 30 hari. Usia mengikuti kalender WIB.
- Halaman dashboard dan laporan menggunakan data transaksi dan menyaring Paid untuk beberapa angka. Handler dashboard dan laporan khusus juga memakai Paid, dengan batas UTC di beberapa tempat. Filter tanggal transaksi memakai waktu lokal proses. [Laba rugi](<app/(backend)/api/laba-rugi/route.ts>) memakai periode WIB dan menjumlahkan semua transaksi periode tanpa menyaring Paid.
- Laba usaha lama adalah omzet transaksi dikurangi biaya usaha. Kas masuk berasal dari tanggal `Payment`. Pengeluaran usaha meliputi bahan baku, transport, konsumsi, upah dan operasional lain. Ambilan pribadi mengurangi kas dan tidak mengurangi laba usaha. Penagihan nota lama dapat menambah kas periode berjalan tanpa menambah omzet periode tersebut.
- Laporan dapat diekspor ke Excel/PDF. Rekap kuantitas barang yang menjumlahkan angka mentah lintas satuan membutuhkan pemeriksaan. Kuantitas 1 gross dan 2 pcs seharusnya terbaca sebagai 146 pcs bila dinormalisasi.

### 5.4 Produksi, setoran dan packing [KODE]

[API papan tugas](<app/(backend)/api/papan-tugas/route.ts>) membaca item transaksi yang pengirimannya belum Selesai. Tampilan memuat nota dan baris belum dibagi, pekerjaan per pengrajin, beban kerja aktif, serta pengingat setoran hari ini atau terlambat. Sistem menghitung sisa dalam pcs untuk membandingkan beban dan tetap menampilkan rincian satuan asli. Ada pengingat yang dapat disalin tanpa pengiriman pesan otomatis.

`Penugasan` menempel ke detail transaksi. Satu baris bisa dibagi ke beberapa orang. Server memeriksa jumlah terhadap sisa, pengrajin aktif dan tenggat. [Aturan pengrajin](lib/pengrajin.ts) menetapkan tenggat bawaan **tiga hari** dari penugasan. Kolom nama pengrajin pada transaksi merupakan warisan, sedangkan pekerjaan per baris memiliki data sendiri.

[Setoran](<app/(backend)/api/setoran/route.ts>) mengurangi sisa dan menambah hak upah. Tarif produk didahulukan, kemudian tarif cadangan pengrajin. Tanpa tarif sah, setoran ditolak. Tarif saat kejadian disalin. Pekerja dan penerima dapat berbeda jika upah diteruskan ke ketua. Saldo dihitung dari nilai setoran yang diterima dikurangi penarikan. Penarikan mengaitkan biaya Upah Pengrajin. Pencatatan barang jadi dan pencairan uang terjadi pada waktu berbeda.

[Checklist packing](<app/(backend)/api/packing/route.ts>) juga berpatokan pada transaksi belum Selesai. Centang per item dan waktu centang terpisah dari setoran. Penanda siap lama mengevaluasi baris yang memiliki penugasan dan membandingkan setoran dengan jumlah yang ditugaskan. Baris lama tanpa penugasan tetap dapat dicentang. Ini belum cukup untuk menjamin semua unit retail sudah tersedia dan lolos QC.

### 5.5 Cetak dan kompatibilitas [KODE]

| Fungsi | Lokasi | Perilaku yang perlu dilindungi |
|---|---|---|
| Nota dan surat jalan A4 | [lib/notaDocument.ts](lib/notaDocument.ts), [riwayat penjualan](<app/(frontend)/penjualan/page.tsx>), [unduh nota](<app/(frontend)/unduh-nota/page.tsx>) | Canvas, JPG, PDF, penomoran TRX, pengelompokan dan penanda Mode Aneka, salinan dan urutan item |
| Struk dan surat jalan termal | `app/struk/[id]/page.tsx`, [lib/strukTermalCanvas.ts](lib/strukTermalCanvas.ts), [lib/printerTermal.ts](lib/printerTermal.ts), [lib/escposTermal.ts](lib/escposTermal.ts) | Cetak browser serta jalur Bluetooth 58 mm pada perangkat yang mendukung, konfigurasi per perangkat, surat jalan tanpa nominal |
| Label bungkus | [lib/labelPacking.ts](lib/labelPacking.ts) | Label per item dan cetak ulang, jumlah, satuan, varian, label pelanggan, susunan A4 untuk dipotong |
| Barcode | Halaman produk dan POS | Pembuatan, tampilan, pemindaian serta pengenalan produk lama |

**[PEMILIK]** Operasi saat ini dikenal menghasilkan nota, resi, surat jalan dan dokumen lain. **[KODE]** Ditemukan struk penjualan dan label packing. Belum ditemukan penyimpanan nomor resi ekspedisi terstruktur atau label resmi kurir pada skema lokal. **[USUL]** Bedakan struk, nota, surat jalan, invoice retail, label bungkus, serta AWB atau resi kurir. Pertahankan template lama tanpa perubahan format sebelum ada persetujuan. Periksa jalur cetak fisik, termasuk putus sambungan dan fallback browser.

## 6. Produk, harga, satuan, dan MTO

### 6.1 Kebijakan dua jalur penjualan

**[KEBUTUHAN]** Satu master produk melayani POS saja, retail saja, atau keduanya. Harga berbeda dapat ditetapkan secara independen oleh petugas berwenang. Produk retail tanpa harga sah tidak dapat dibeli. Varian dapat memiliki harga sendiri. Jangan kirim nilai grosir, patokan reseller, stok atau tarif pengrajin melalui API dan data halaman publik.

**[PEMILIK]** Harga eceran jauh lebih tinggi karena grosir membeli dalam jumlah besar atau untuk dijual kembali. **[USUL]** Website menerapkan harga per pcs untuk seluruh jumlah. Sediakan kontak tim grosir jika diperlukan. Jangan otomatis memberi diskon satuan hanya karena jumlah mencapai satu lusin. Akses pelanggan reseller melalui akun retail belum diminta.

**[ASUMSI] Contoh Bunga Tulip dari diskusi.** Semua nilai berikut hanya untuk simulasi.

| Jumlah fisik | Website pada Rp3.000/pcs | Contoh harga grosir |
|---|---:|---:|
| 1 pcs | Rp3.000 | Belum ditentukan |
| 12 pcs | Rp36.000 | Rp24.000 per lusin |
| 72 pcs | Rp216.000 | Rp108.000 bila setengah gross dihitung dari gross |
| 144 pcs | Rp432.000 | Rp216.000 per gross |
| 288 pcs | Rp864.000 | Rp432.000 untuk dua gross |

Harga Rp24.000 per lusin pada contoh tidak sama dengan hasil konversi proporsional dari Rp216.000 per gross, yaitu Rp18.000 per lusin. Contoh tersebut menjelaskan manfaat harga eksplisit per satuan. Jangan mengubah perilaku grosir lama demi menyamai simulasi.

### 6.2 Pilihan penyimpanan harga [USUL]

| Opsi | Manfaat | Biaya dan keputusan |
|---|---|---|
| Tambah kolom harga retail, lusin dan gross pada produk serta varian | Cepat untuk sedikit kombinasi | Penambahan satuan dan channel memerlukan perubahan struktur berulang. Kurang fleksibel untuk pengelolaan harga aktif. |
| `ProductUnit` dan `ProductPrice` | Mendukung harga independen per produk, satuan, channel dan varian. Lebih mudah menambah satuan dan mencatat perubahan. | Rekomendasi jangka panjang. Memerlukan aturan prioritas, constraint, dan pengujian migrasi. |

- `ProductUnit` menyimpan produk, kode satuan, faktor pcs positif dan status aktif. Seed konseptual mengikuti 1, 12, 72, 144 yang telah dipakai. Cegah kombinasi produk dan satuan ganda. Satuan baru tanpa faktor sah perlu ditandai, jangan diam-diam dianggap satu pcs.
- `ProductPrice` menyimpan satuan produk, varian opsional yang benar-benar milik produk itu, channel, harga rupiah absolut, status aktif dan waktu perubahan. Maksimum satu harga aktif per kombinasi termasuk kasus tanpa varian. Pertimbangkan [indeks unik parsial PostgreSQL](https://www.postgresql.org/docs/current/indexes-partial.html) dengan cakupan eksplisit untuk varian kosong.
- Retail mencari harga varian yang aktif, lalu harga produk hanya jika pewarisan diizinkan. Tanpa nilai positif yang sah, tolak pembelian. Dilarang membagi harga gross dengan 144 untuk membuat harga retail.
- POS tetap membaca harga pelanggan, varian, produk dan konversi lama pada tahap awal. Bila harga grosir eksplisit diperkenalkan, bandingkan hasil per baris dengan kalkulasi lama tanpa mengubah transaksi. Tinjau selisih bersama pemilik sebelum mengganti sumber harga. Hindari dua sumber yang sama-sama dapat diubah tanpa prioritas.
- Backend memilih channel dari konteks akses, memvalidasi satuan, kuantitas, varian dan harga. Override kasir harus disengaja, dalam izin pengguna dan tercatat. Nama, nominal, status dan identitas dari browser tidak menjadi bukti kewenangan.
- Simpan snapshot nama produk, nama varian, harga per satuan, kuantitas, satuan, konversi, dan subtotal saat transaksi baru. Untuk catatan lama yang tidak memiliki nama asli, gunakan fallback berlabel sesuai data yang tersedia, tanpa merekayasa histori.

### 6.3 Aturan ketersediaan [KEBUTUHAN] [USUL]

| Status manual yang diusulkan | Perilaku toko | Checkout |
|---|---|---|
| `AVAILABLE` | Tersedia untuk dipesan. Tampilkan estimasi normal. | Ya jika syarat lain terpenuhi |
| `PRE_ORDER` | Perlihatkan waktu tambahan sebelum membayar. | Ya |
| `UNAVAILABLE` | Terlihat tetapi sementara tidak dapat dipesan. | Tidak |
| `HIDDEN` | Disembunyikan dari daftar, pencarian dan detail publik. | Tidak |

Urutan keputusan yang diusulkan untuk retail adalah arsip atau nonaktif channel, status produk, status varian, validitas harga dan data pengiriman, lalu kemampuan toko menerima pesanan. Jika produk ditutup secara menyeluruh, varian tidak dapat membuka kembali. Varian tanpa pengaturan mengikuti produk. Varian merah dapat ditutup sementara saat warna lain tetap tersedia.

**[DISEPAKATI]** Tidak ada review otomatis akibat pcs atau nominal. Konfirmasi manual untuk pesanan besar yang pernah dipertimbangkan dalam arahan awal sudah dibatalkan. Tetap periksa ketersediaan sebenarnya sebelum tagihan. Kendala teknis seperti alamat yang tidak terlayani, kapasitas nominal provider, paket terlalu besar atau bilangan tidak valid perlu pesan yang jelas dan jalur penyelesaian. Jangan menyamarkannya sebagai batas bisnis baru.

**[USUL]** Tambahkan tipe pemenuhan, status manual, ketersediaan channel, kategori, slug, deskripsi, berat, dimensi, minimum dan maksimum hari produksi, beserta override varian. Produk lama tetap tersedia di POS seperti semula dan belum diterbitkan sebagai retail sebelum datanya siap. Bedakan arsip, kelayakan tampil di katalog lama, dan izin membeli retail agar katalog lama tidak mendadak kosong. Field maksimum pembelian yang pernah diusulkan tidak diperlukan untuk keputusan terbaru.

**[KEBUTUHAN]** Stok MTO boleh tidak diisi, tidak ditampilkan ke publik, tidak menjadi syarat order, tidak direservasi, dan tidak wajib dikurangi. **[USUL]** Pertahankan kolom dan seluruh nilai lama. Selama transisi, gunakan default kompatibel untuk baris baru dan penanda jika jumlah tidak diketahui, atau nullable setelah semua pembaca aman. Jangan menimpa stok lama ketika form MTO tidak mengirim stok. Telaah setiap pemakai stok pada katalog, POS, cart SQL, API request dan transaksi agar aturan berlaku konsisten per tipe produk. Perlakuan produk siap jual perlu persetujuan terpisah.

### 6.4 Waktu pengerjaan dan kendala [DISEPAKATI] [USUL]

- Bawaan pelanggan 2–4 hari. Simpan pengaturan global, perubahan per produk, varian, dan bila perlu revisi janji suatu pesanan dengan jejak persetujuan. Prioritas usulan dari yang paling spesifik ialah revisi order, varian, produk, default toko.
- Pemilik mencontohkan bahwa pengrajin dapat menyelesaikan **50 gross atau 7.200 pcs dalam empat hari** pada kondisi tertentu. Ini contoh kemampuan, bukan jaminan kapasitas setiap produk atau janji universal.
- Pengrajin bekerja setiap hari dengan target biasa sekitar dua hari per orang. Target internal, jadwal pengumpulan, QC dan packing berada dalam jendela produksi pelanggan. Perjalanan ekspedisi dihitung terpisah setelah paket diterima kurir.
- Contoh estimasi pelanggan 2–4 hari pengerjaan dan 2–3 hari perjalanan dapat ditulis sebagai perkiraan 4–7 hari jika kalender dan waktu penyerahan sesuai. Hari libur bukan penambahan otomatis untuk semua order. Pemasok bahan dapat tutup saat produksi tetap berlangsung.
- Usulan pengaturan sementara meliputi normal, kendala bahan, libur, atau tutup penerimaan. Dukungan tambahan waktu, tanggal berakhir, pesan pelanggan dan cakupan global atau produk. Perubahan pengaturan berlaku prospektif. Simpan janji lama pada order yang sudah dibayar.
- Jika bahan ternyata tidak ada setelah pembayaran, tahan pengerjaan yang terdampak, beri tahu pelanggan, tawarkan tenggat baru, pengganti dengan koreksi harga, pembatalan sebagian atau penuh. Jangan mengganti barang atau tagihan secara sepihak. Pertahankan jejak komunikasi, keputusan, dan refund.

## 7. Storefront, checkout, dan pelanggan

### 7.1 Pengalaman publik [KEBUTUHAN] [USUL]

Targetnya situs pelanggan mobile-first, mudah dipakai lintas usia, dengan identitas visual Lina Flowers. Pengalaman guest checkout Press Play disebut sebagai referensi kemudahan. Gunakan kembali logo, warna, foto, galeri, popup, zoom, komponen form dan toast yang relevan. Pisahkan navigasi belanja dari navigasi petugas.

| Layar | Rancangan isi dan perilaku |
|---|---|
| Homepage | Logo, cari, lacak pesanan, akun pelanggan opsional, indikator keranjang. Hero foto produk, ajakan belanja, informasi dibuat sesuai pesanan, kategori bando/bros/bunga dan produk pilihan. Kontak grosir terpisah. |
| Katalog | Pencarian, filter kategori, ketersediaan dan variasi bila relevan, sorting nama/terbaru/harga, kartu foto dengan harga retail per pcs, estimasi dan status. Pertahankan muat bertahap. Tambahkan paginasi server saat katalog tumbuh. |
| Detail berdasarkan slug | Galeri, foto yang mengikuti warna atau varian, deskripsi, harga berlaku, jumlah, estimasi produksi, informasi pengiriman, Tambah ke Keranjang dan Beli Sekarang. Pastikan varian dipilih bila wajib. |
| Keranjang | Kelompokkan produk dan varian, ubah jumlah, hapus, pertahankan setelah refresh. Tunjukkan perubahan harga atau ketersediaan sebelum pelanggan membayar. Pisahkan penyimpanan dari POS serta mode edit request lama. |
| Checkout | Identitas, alamat, hasil cek ongkir, pilihan metode, kode voucher, seluruh komponen biaya, informasi produksi dan ketentuan penyesuaian ongkir. Tidak mewajibkan login, dapat membeli mulai satu pcs tanpa minimum nominal. |
| Setelah checkout | Kode order unik, ringkasan, batas waktu pembayaran, tombol lanjut bayar, kirim ulang instruksi secara terbatas, lacak pesanan dan akses bantuan WhatsApp. |
| Tracking | Status bayar, produksi, revisi janji, packing dan perjalanan tiap paket. Lacak resi masing-masing. Hindari menyajikan paket yang baru dibuat sebagai sudah dijemput. |
| Akun opsional | Profil, riwayat dan detail milik sendiri, simpan alamat, beli lagi menggunakan harga terkini, wishlist, unduh invoice, dan tracking. |

**[USUL]** Ukuran sentuh sekitar 44 px, teks isi sekitar 16 px, fokus keyboard terlihat, label form jelas, pesan kesalahan dekat field, status memakai tulisan dan warna. Hindari animasi berlebihan. Jangan biarkan tombol bawah menutupi pilihan varian atau ringkasan. Uji perangkat lambat, kondisi kosong, hasil cari nihil, kegagalan jaringan dan pemulihan setelah reload.

### 7.2 Urutan guest checkout

1. Pelanggan memilih produk, varian dan jumlah. Keranjang boleh berisi satu produk seharga rendah. Beli Sekarang menggunakan validasi harga yang sama dengan keranjang.
2. Pelanggan mengisi nama lengkap, email wajib, nomor WhatsApp, alamat lengkap, provinsi, kabupaten/kota, kecamatan, kode pos, dan catatan order opsional.
3. Server memeriksa kepemilikan varian, status, jenis pemenuhan, channel retail, kuantitas, harga dan estimasi terbaru. Server menentukan lokasi asal, menghitung biaya packing, memperkirakan paket dan meminta penawaran SiCepat.
4. Pelanggan memilih layanan yang tersedia, menerapkan kode voucher bila diinginkan, dan melihat rincian total sebelum menyetujui tagihan. Cara memilih metode bayar dapat mengikuti antarmuka Snap dan metode merchant yang aktif.
5. Sebelum penerbitan tagihan, validasi kembali produk, kemampuan menerima order, ongkir, kuota voucher, dan total. Bila data berubah, tampilkan ringkasan baru untuk disetujui. Gunakan pengenal permintaan unik agar klik ganda tidak menggandakan order.
6. Simpan order, snapshot rincian, alamat, lokasi asal, estimasi, penawaran ongkir, packing, dan promo yang diterapkan. Buat percobaan pembayaran yang dapat dipulihkan bila komunikasi provider gagal. Kirim kode dan instruksi ke email. Sediakan ringkasan di layar walaupun pengiriman email masih mengantre.
7. Pelanggan membayar penuh. Server memverifikasi hasil. Hanya hasil sah yang menghasilkan penjualan, penerimaan pembayaran utama dan kebutuhan produksi. Order kedaluwarsa yang tidak dibayar tidak boleh masuk omzet, piutang, atau pekerjaan aktif.
8. Pelanggan melacak melalui akses terverifikasi, menerima pembaruan dan dapat menghubungi admin. Jika satu order dipecah, tampilkan perjalanan setiap paket.

### 7.3 Identitas dan kepemilikan

**[KEBUTUHAN]** Kode acak seperti `LF-8K7M2XP` adalah contoh identitas manusiawi. Jaga keunikan di DB dan tangani benturan. Kode saja tidak dapat membuka rincian sensitif. Akun retail tidak memberikan akses ke sistem internal.

**[USUL]** Untuk guest, kirim tautan aman atau kode sekali pakai ke email. Batasi masa berlaku, percobaan, dan pemakaian ulang. Simpan bukti verifikasi dalam bentuk yang terlindungi. Akses hanya berlaku untuk pesanan dan tujuan yang sesuai. Hindari data pribadi di URL, analitik, cache perangkat, riwayat notifikasi umum atau pesan kesalahan. Tampilkan status umum minimal bila kode saja diizinkan. Untuk melihat identitas, alamat, nominal, invoice atau memicu tindakan, verifikasi ulang sesuai risiko.

**[USUL]** Pisahkan `RetailAccount` dari `User` internal dan `Customer` grosir berbasis nama. Guest dapat mengklaim pesanan dengan email yang sama setelah verifikasi, pengecekan hak dan pencatatan klaim. Jangan menghubungkan berdasarkan nama semata. Alamat tersimpan yang diedit kemudian tidak mengubah alamat snapshot pesanan. Login pelanggan, kedaluwarsa sesi dan respons 401 perlu alur sendiri.

## 8. Pembayaran, pembatalan, dan email

### 8.1 Kebijakan dan integrasi

**[DISEPAKATI]** Pelanggan membayar penuh sebelum produksi dimulai. QRIS diinginkan. COD dan DP tidak dipakai karena risiko retur dan biaya barang khusus. Fungsi piutang, pembayaran langsung, transfer, tunai dan cicilan grosir tetap dipertahankan.

**[KEBUTUHAN]** Midtrans Snap adalah kandidat utama. Gunakan sandbox untuk pengembangan, jalur server untuk pembuatan transaksi, dan layanan pembayaran modular. Dukung metode yang tersedia pada akun, termasuk potensi virtual account, GoPay, ShopeePay, e-wallet lain dan kartu jika dipilih. Jangan janjikan metode yang belum aktif.

**[USUL]** Pisahkan pembuatan tagihan, pemeriksaan status, verifikasi notifikasi, pembatalan atau pengakhiran sesi, refund, dan rekonsiliasi di balik antarmuka provider. Pisahkan konfigurasi untuk otorisasi API dari verifikasi notifikasi. Seluruh rahasia hanya di lingkungan server. Lihat [integrasi Snap](https://docs.midtrans.com/docs/snap-snap-integration-guide) dan [konfigurasi akses Midtrans](https://docs.midtrans.com/docs/access-keys).

### 8.2 Satu pesanan dan beberapa percobaan [USUL]

| Kejadian | Efek yang diharapkan |
|---|---|
| Checkout disimpan | Satu `OnlineOrder` dan rincian, belum ada penjualan. Buat referensi percobaan yang stabil sebelum memanggil provider. |
| Pelanggan menutup halaman bayar | Lanjutkan sesi yang sah. Jangan langsung membuat tagihan aktif kedua. |
| Gagal atau kedaluwarsa | Verifikasi status terakhir. Tutup tagihan lama, lepas hak promo sementara sesuai kebijakan, validasi ulang sebelum mencoba lagi. Pertahankan riwayat setiap percobaan. |
| Rincian perlu diubah | Kunci versi tagihan lama. Pastikan tidak dapat dibayar lagi, buat versi atau tagihan pengganti secara aman dan minta persetujuan ulang. |
| Redirect sukses dari browser | Tampilkan sedang diverifikasi sampai konfirmasi server sah. Tidak membuat penjualan dari callback browser. |
| Keberhasilan terverifikasi | Catat sekali penjualan utama, penerimaan utama, tautan order, finalisasi voucher, kebutuhan produksi dan antrean pemberitahuan. |
| Notifikasi berulang | Kenali kejadian serta hasil bisnis yang sudah diproses. Hindari duplikasi transaksi, dana, penggunaan voucher, pekerjaan dan email. |
| Status terlambat atau bertentangan | Ambil status resmi. Pending lama tidak menurunkan status lunas. Reversal resmi perlu penanganan dan penghentian pengiriman bila masih mungkin. |
| Dua percobaan ternyata lunas | Catat semua dana yang benar-benar masuk untuk rekonsiliasi. Tahan kelebihan untuk pengembalian, tanpa transaksi penjualan atau produksi kedua. |
| Tagihan tambahan ongkir | Referensi pembayaran terpisah dengan tujuan khusus, terkait order semula, tidak memicu penjualan, voucher atau produksi ulang. |

**Urutan verifikasi.** Periksa tanda tangan sesuai dokumentasi provider, identitas merchant dan transaksi, lingkungan, mata uang, nilai yang dikunci, status transaksi dan indikator risiko jika tersedia. Tangani settlement atau capture yang memenuhi kriteria sukses. Jangan menerima setiap callback sebagai sukses. Catat kejadian dan hasil pemrosesannya secara tahan gangguan. Kombinasikan keunikan referensi, pemeriksaan status dan transaksi DB agar dua proses bersamaan tidak sama-sama mencatat hasil.

Notifikasi dapat terlambat, terduplikasi atau tidak berurutan. Status yang belum ditemukan segera setelah pembuatan sesi Snap tidak selalu berarti pembayaran gagal. Pisahkan keadaan belum diketahui dari gagal definitif. Sediakan rekonsiliasi berkala, daftar anomali dan percobaan ulang aman. Jangan menahan transaksi DB terbuka sambil menunggu jaringan eksternal. Rujuk [penanganan notifikasi](https://docs.midtrans.com/reference/handle-notifications), [webhook](https://docs.midtrans.com/docs/https-notification-webhooks), [siklus status termasuk reversal](https://docs.midtrans.com/docs/transaction-status-cycle) dan [fitur sesi Snap](https://docs.midtrans.com/docs/snap-advanced-feature).

### 8.3 Alur integrasi yang diusulkan

```mermaid
sequenceDiagram
    participant C as Pelanggan
    participant W as Storefront
    participant B as Backend
    participant D as PostgreSQL
    participant S as Layanan ongkir
    participant M as Midtrans
    participant E as Pekerja email
    C->>W: Pilih barang dan isi alamat
    W->>B: Minta ringkasan retail
    B->>D: Periksa aturan, harga, promo dan asal
    B->>S: Estimasi ongkir paket
    S-->>B: Layanan dan tarif
    B-->>W: Total dan dua estimasi waktu
    C->>W: Setujui dan bayar
    W->>B: Checkout dengan identitas permintaan
    B->>D: Simpan order terkunci dan percobaan
    B->>M: Buat tagihan
    M-->>B: Sesi pembayaran
    B->>D: Simpan referensi dan antrekan instruksi
    B-->>W: Kode dan cara melanjutkan pembayaran
    E->>D: Ambil pekerjaan email
    E-->>C: Ringkasan dan instruksi
    C->>M: Bayar penuh
    M->>B: Notifikasi
    B->>B: Verifikasi dan cocokkan
    alt Sukses sah pertama
        B->>D: Catat penjualan, dana, antrean produksi dan email
    else Duplikat atau anomali
        B->>D: Abaikan efek ganda atau tandai untuk pemeriksaan
    end
    B-->>M: Balas sesuai hasil penerimaan
    E->>D: Ambil kejadian yang siap dikirim
    E-->>C: Pemberitahuan sesuai status sah
```

### 8.4 Pembatalan, keluhan, refund [TERBUKA] [USUL]

**[TERBUKA]** Alur WhatsApp dan dashboard mengikuti penafsiran D06. Konfirmasi lingkupnya sebelum implementasi.

**[USUL]** Sediakan tombol Hubungi Admin WhatsApp dari halaman pesanan. Pesan awal cukup mencantumkan tujuan bantuan, kode pesanan, dan ruang alasan. Petugas memverifikasi kepemilikan sebelum membahas data sensitif, mengubah pesanan atau mengembalikan dana. Tindakan dan keputusan dicatat di dashboard.

**Usulan kebijakan untuk ditinjau**

| Tahap | Penanganan yang disarankan |
|---|---|
| Belum dibayar | Batalkan atau kedaluwarsakan tagihan dengan aman. Pastikan tidak ada pembayaran terlambat dan lepaskan kuota bila sudah final. |
| Dibayar, belum diproduksi | Admin meninjau permintaan. Jika disetujui, hentikan antrean dan proses refund sesuai nominal yang sah. |
| Produksi, QC atau sudah dikemas | Tahan tahap berikutnya. Admin menilai bahan terpakai, pekerjaan dan upah yang sudah timbul. Jangan menghapus setoran atau histori. |
| Sudah diserahkan kepada kurir | Gunakan alur komplain atau retur yang perlu ditetapkan. Periksa paket yang terdampak. |
| Barang salah, rusak atau cacat | Catat bukti, penyelesaian, penggantian atau refund secara terpisah. |
| Bahan habis setelah bayar | Tawarkan estimasi revisi atau alternatif dengan persetujuan. Sediakan pembatalan sebagian atau penuh. |

Untuk refund simpan pelaku, alasan, komponen barang/ongkir/packing/promo, nominal, tujuan, referensi provider, waktu, status dan bukti terlindungi. Cegah total refund melebihi dana yang sah. Catat permintaan, proses dan keberhasilan sebagai kejadian berbeda. Jangan menghapus pembayaran awal, mengubah histori harga, atau memunculkan piutang grosir palsu. Kemampuan refund bergantung metode dan syarat provider. Sediakan proses manual dengan persetujuan dan verifikasi dana bila diperlukan. Lihat [ketentuan refund Midtrans](https://docs.midtrans.com/docs/how-can-i-refund-transaction).

### 8.5 Email transaksional [KEBUTUHAN] [USUL]

Resend adalah kandidat rekomendasi karena integrasi pengiriman dan deduplikasi. Verifikasi domain pengirim yang dikuasai toko dan konfigurasi DNS. Pisahkan pesan transaksi dari pemasaran. Pakai tampilan Lina Flowers responsif dengan kode, ringkasan, nilai relevan, tenggat, status, tombol bayar atau tracking dan bantuan WhatsApp. Tampilkan data secukupnya.

Peristiwa mencakup order dibuat, instruksi pembayaran, pembayaran berhasil atau kedaluwarsa, pesanan dikonfirmasi, mulai produksi, revisi estimasi, permintaan penyesuaian ongkir bila disetujui, paket dikirim, pesanan selesai, pembatalan dan refund. Dua kejadian berdekatan boleh digabung agar pelanggan tidak menerima pesan ganda.

Simpan `OutboxEvent` dalam transaksi DB yang sama dengan kejadian utama. Pekerja terpisah mengambil tugas, mencegah pengiriman paralel ganda, mencatat hasil, mengulang kegagalan sementara dengan jeda dan menandai kegagalan permanen untuk admin. Gangguan email tidak memproses ulang pembayaran. Riwayat aplikasi harus bertahan lebih dari jendela deduplikasi provider. [Resend mendokumentasikan 24 jam](https://resend.com/docs/dashboard/emails/idempotency-keys) dan [verifikasi domain](https://resend.com/docs/dashboard/domains/introduction). Jika memakai jadwal Vercel, perhitungkan [eksekusi yang tumpang tindih atau berulang](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs).

## 9. Pengiriman, packing, dan subsidi silang

### 9.1 Kurir, layanan dan alamat asal

**[DISEPAKATI]** Pertahankan ekspedisi langganan untuk grosir sesuai operasional. Target retail satuan memakai SiCepat karena pemilik menghendaki paket dijemput. Lokasi penjemputan dapat diatur. Rumah biasanya dipakai sebagai asal bawaan. Jakarta Kota menjadi pilihan lain. Alamat lengkap diisi oleh pemilik di sistem privat.

**[USUL]** Gunakan SiCepat REG sebagai layanan awal bila rute mendukung. Bedakan kurir SiCepat dengan integrator API. Keputusan menggunakan SiCepat belum mengunci integrator, paket biaya, akun, jadwal jemput atau layanan tambahan.

| Opsi yang dibahas | Kekuatan | Yang perlu dipastikan |
|---|---|---|
| Semi-otomatis | Cek ongkir di checkout dan input AWB manual setelah pengiriman. Tetap berguna saat integrasi terganggu. | Petugas masih membuat kiriman, meminta pickup dan mengurus label. |
| Biteship | [Integrasi SiCepat](https://biteship.com/id/produk/api/sicepat) memuat tarif, order, resi, pickup dan pembaruan pelacakan. Kandidat utama Codex untuk alur terintegrasi. | Pastikan tarif, kuota, cakupan kedua lokasi, jadwal, saldo/invoice, dukungan beberapa paket, biaya label dan syarat pickup. |
| RajaOngkir/Komerce | Alternatif dengan [cek ongkir dan tracking](https://rajaongkir.com/docs/shipping-cost/getting_started/endpoint) serta [Delivery API](https://rajaongkir.com/docs/delivery-order-api/getting_started/base-url) untuk order, pickup, dan label. | Bandingkan hasil tarif, ketersediaan SiCepat, akses produk terkait, biaya dan ketentuan aktual. |
| Kerja sama langsung | Bisa dipertimbangkan jika ada perjanjian tersendiri dengan cabang atau kurir. | Belum ada bukti kontrak atau API langsung milik toko. |

Saat eksplorasi, [Shipping Label API Biteship](https://biteship.com/id/docs/api/shipping_labels/overview) mensyaratkan paket Grow atau lebih tinggi untuk pengambilan label lewat API. Unduhan dashboard menjadi alternatif. Verifikasi kembali sebelum pemilihan paket. [Lingkungan staging Biteship](https://biteship.com/id/docs/api/orders/create) tidak membuktikan pickup fisik akan terjadi. Jangan meminta penjemputan nyata dari pengujian biasa.

**Rancangan master lokasi** — nama lokasi, kontak petugas, nomor telepon operasional, alamat lengkap, wilayah, kode pos, ID area atau koordinat jika diperlukan, catatan penjemputan, status aktif dan satu default aktif. Lindungi alamat pribadi dari katalog dan log umum. Tinjau data pengirim yang wajib tercetak pada label sebelum aktivasi.

- Pelanggan mengisi alamat tujuan. Server menentukan asal untuk menghitung ongkir. Simpan snapshot asal dan tujuan pada penawaran serta pesanan.
- Perubahan default hanya memengaruhi penawaran baru. Jangan memindahkan order terbayar secara diam-diam. Jika petugas mengubah asal, cek ulang layanan, total, dan jadwal, catat penyebab serta tanggung jawab selisih.
- Setelah QC dan packing, admin memverifikasi berat/dimensi final, lalu meminta pickup. Simpan ID kiriman, nomor resi dan label. Mengulang aksi setelah timeout harus memeriksa kiriman lama dahulu.
- Usulan tampilan admin meliputi Siap Dikirim, Menunggu Pickup, Dalam Perjalanan, Diterima, penanganan gagal, cetak nota, label dan tracking. Tambahkan pengajuan pickup atau cetak label beberapa paket sekaligus jika provider mendukung. Pisahkan pengajuan menurut asal.
- Jika tarif atau rute tidak tersedia, jangan menganggap ongkir nol. Sediakan coba ulang atau bantuan admin. Siapkan input resi dan pembaruan pengiriman manual yang teraudit.

### 9.2 Pengukuran dan berat volume

**[PEMILIK]** Belum ada pengukuran produk pada saat diskusi. Bando polos, pita dan mutiara dapat berbeda berat. Pemilik akan mengukur berat dan dimensi. Tidak ada data riil toko yang membenarkan angka default tertentu.

**[USUL]** Catat gram per pcs dan panjang, lebar, tinggi dalam cm per produk, dengan override varian. Tandai apakah dapat ditumpuk, rapuh atau memerlukan pelindung tambahan. Sediakan edit massal, salin parameter dari produk serupa, tanda belum ditimbang dan daftar kesiapan retail. Jangan mewajibkan pengisian ini untuk sekadar mempertahankan operasi grosir.

**Cara menghitung estimasi**

1. Jumlahkan berat unit dikali jumlah per varian dan tambahkan perkiraan berat pembungkus untuk setiap paket.
2. Perkirakan dimensi luar setelah disusun. Bando dapat saling masuk sehingga menggandakan volume satuan secara langsung bisa terlalu tinggi. Kumpulkan contoh kemasan 1, 5, 10 dan 20 buah jika representatif.
3. Perkirakan berat volume dalam kg sebagai panjang × lebar × tinggi dalam cm dibagi faktor volumetrik layanan. Perbandingan berat aktual dan volume serta pembulatan mengikuti kurir. Untuk beberapa paket evaluasi tiap paket sesuai skema penagihan provider. Hindari menerapkan rumus lagi bila tarif provider sudah menghitungnya.
4. Gunakan [API tarif](https://biteship.com/id/docs/api/rates/retrieve) untuk harga resmi rute dan layanan. Simpan masa berlaku penawaran, parameter, tarif, versi estimasi dan asal. Cek ulang setelah packing dan cocokkan kembali dengan tagihan final bila berbeda.

**[ASUMSI]** Contoh pembagi 6.000 dari pembahasan umum [perubahan biaya pengiriman](https://help.biteship.com/hc/id/articles/58290973037337-Faktor-Penentu-Perubahan-Harga-Setelah-Pengiriman). Faktor aktual SiCepat pada akun toko belum terkonfirmasi. [Panduan volumetrik](https://help.biteship.com/hc/id/articles/44104877926937-Apakah-Ada-Biaya-Tambahan-untuk-Barang-dengan-Ukuran-Besar) menjelaskan bahwa pembagi mengikuti kurir.

| Contoh | Berat fisik | Ukuran luar | Volume setara bila pembagi 6.000 | Dasar ilustrasi sebelum pembulatan |
|---|---:|---|---:|---:|
| Bros | 200 g | 15 × 10 × 5 cm | 125 g | 200 g |
| Bando ringan | 300 g | 30 × 20 × 15 cm | 1.500 g | 1.500 g |
| Bando berat | 1.800 g | 30 × 20 × 15 cm | 1.500 g | 1.800 g |
| Aksesori bervolume | 500 g | 40 × 30 × 20 cm | 4.000 g | 4.000 g |

Contoh hitungan berat isi lain adalah 5 bando × 35 g ditambah 3 bros × 10 g dan kemasan 50 g, menghasilkan 255 g. Usulan awal 20 g/pcs dan tambahan kemasan 50 g hanya ilustrasi. Jangan isi massal data produk berdasarkan contoh.

### 9.3 Kemasan fleksibel dan biaya

**[PEMILIK]** Utamakan plastik dan bubble wrap. Pakai kardus bekas yang dipotong agar pas atau utuh bila dibutuhkan. Dalam jumlah sangat banyak, dua plastik besar bisa memadai tanpa bubble wrap menurut pengalaman pemilik. Pilihan pelindung tetap melihat jenis barang, risiko kerusakan, dan aturan penerimaan kurir.

**[ASUMSI] Riset bahan saat diskusi.** Plastik polymailer 25 × 35 cm dicontohkan Rp26.000 per 100 lembar, bubble wrap 125 cm × 50 m sekitar Rp70.000–Rp113.000 per rol, lakban 90 yard sekitar Rp6.650–Rp12.000, dan label diperkirakan Rp100–Rp200 per paket. Referensi saat eksplorasi meliputi [plastik](https://www.blibli.com/p/polymailer-25x35-cm-isi-100-pcs-amplop-plastik-packing-premium-perekat-kuat-tahan-air-poly-mailer/is--AQZ-70006-00460-00002), [bubble wrap](https://enviostore.com/product/product/index/bubble-wrap-bening-1roll-gulungan-ukuran-125cm-x-50meter), [varian tebal](https://www.blibli.com/p/plastik-bubble-wrap-hitam-bening-tebal-1-25-x-50m-1-roll-khusus-instan/ps--VAO-49005-01371) dan [lakban](https://triken.co.id/produk/lakban-daimaru-bening-2-inch-x-90-yard-1-roll-pcs/). Harga listing bisa berubah. Perkiraan bahan paket kecil Rp500–Rp2.000, paket lebih besar hingga sekitar Rp6.000, sebelum tenaga kerja. Contoh 100 pesanan dengan biaya rata-rata Rp1.500 berarti Rp150.000 pengeluaran. Angka tersebut tidak mewakili HPP aktual atau tarif yang telah ditetapkan toko.

**[DISEPAKATI]** Biaya kepada pelanggan mengikuti jumlah, dari Rp2.000 sampai Rp10.000. Tampilkan sebagai baris sendiri di checkout dan simpan pada order. Tidak ada minimum belanja.

**[ASUMSI] Tabel contoh lama yang perlu ditinjau sebelum dipakai**

| Total pcs | Contoh biaya | Perkiraan penanganan |
|---|---:|---|
| 1–12 | Rp2.000 | Plastik dan bubble wrap |
| 13–24 | Rp3.000 | Plastik dan bubble wrap |
| 25–50 | Rp4.000 | Plastik dan pelindung |
| 51–100 | Rp5.000 | Plastik lebih besar atau kardus |
| 101–200 | Rp7.500 | Plastik besar atau kardus |
| 201 ke atas | Rp10.000 | Satu atau beberapa kemasan sesuai kebutuhan |

**[USUL]** Hitung sekali per order dari total pcs seluruh varian dan batasi Rp10.000 untuk seluruh order. Pemilik belum mengesahkan per-order versus per-paket. Buat tingkat dapat diubah, tanpa rentang berlubang atau tumpang tindih, awal dari 1, akhir terbuka. Simpan versi aturan yang dipakai. Kendali tarif terpisah dari pemilihan bahan aktual. Biaya yang ditagih, biaya bahan toko, dan ongkir kurir harus dapat dibedakan.

**Beberapa paket.** Contoh 500 pcs dapat dikirim dalam dua plastik berisi masing-masing 250 pcs. Tetap satu order dan satu pelunasan utama. Simpan per paket isi dan alokasinya, berat, ukuran luar, kemasan, asal, biaya, resi, status, label dan kejadian. Pastikan total alokasi cocok dengan jumlah yang harus dipenuhi. Satu paket diterima belum menyelesaikan seluruh pesanan. Konfirmasi dukungan penyedia terkait satu AWB dengan beberapa koli atau beberapa AWB.

### 9.4 Kebijakan selisih dan alur penagihan

| Kondisi | Tindakan dari diskusi | Status |
|---|---|---|
| Tarif checkout sama dengan biaya aktual | Lanjutkan proses | Usulan operasional |
| Ongkir berlebih | Masuk perhitungan subsidi silang untuk menutup selisih lain | Disepakati |
| Kekurangan Rp1–Rp4.999 | Toko menoleransi dan menanggung melalui subsidi silang | Disepakati |
| Kekurangan **tepat Rp5.000** | Codex pernah mengusulkan ikut ditanggung, termasuk dalam ringkasan sebelumnya | Terbuka, pemilik hanya menyebut di bawah dan di atas |
| Kekurangan di atas Rp5.000 | Pemilik cenderung menagih. Usulan admin memeriksa dan meminta persetujuan sebelum pickup | Arah pemilik, nominal dan prosedur belum final |
| Tagihan berubah setelah pickup | Catat untuk rekonsiliasi. Jangan otomatis meminta dana baru dari pelanggan | Usulan |
| Saldo subsidi tidak cukup | Toko menanggung kekurangan yang menjadi tanggung jawabnya dan melihat posisi defisit | Usulan |

**[ASUMSI]** Ilustrasi subsidi silang yang dibahas tanpa voucher atau tagihan tambahan.

| Order | Tarif dibayar | Biaya aktual | Selisih |
|---|---:|---:|---:|
| A | Rp20.000 | Rp15.000 | +Rp5.000 |
| B | Rp15.000 | Rp18.000 | −Rp3.000 |
| C | Rp25.000 | Rp22.000 | +Rp3.000 |
| D | Rp12.000 | Rp16.000 | −Rp4.000 |
| E | Rp18.000 | Rp16.000 | +Rp2.000 |
| **Total** | **Rp90.000** | **Rp87.000** | **+Rp3.000** |

**[USUL]** Hitung subsidi dari kejadian per kiriman yang dapat diaudit, jangan menjumlahkan saldo sebagai penjualan kedua. Bedakan tarif jasa yang disepakati, biaya ekspedisi nyata, subsidi promo dan tagihan tambahan yang sukses diterima. Perlihatkan kepada pembeli ketentuan biaya kirim dan kemungkinan penyesuaian sebelum bayar. Jika ada perubahan signifikan, berikan rincian alasan, pilihan menyetujui atau menghubungi petugas, dan cara penyelesaian jika ditolak. Selisih karena toko mengganti asal perlu keputusan khusus.

Tagihan tambahan yang disetujui memakai proses pembayaran terverifikasi tersendiri, terhubung ke pesanan yang sama, dengan bukti serta batas waktu. Jangan menagih dua kali atau menjadwalkan pickup sebelum penyelesaian pengecualian. Diskusikan apakah seluruh kekurangan ditagih atau hanya kelebihan di atas toleransi.

```mermaid
flowchart TD
    A[Order sudah lunas dan lolos QC] --> B[Kemas dan timbang per paket]
    B --> C[Bandingkan biaya dengan tarif awal sebelum promo]
    C --> D{Ada kekurangan?}
    D -->|Tidak| E[Catat nol atau surplus]
    D -->|Ya| F{Masih dalam toleransi?}
    F -->|Ya| G[Catat beban subsidi]
    F -->|Tidak| H[Admin periksa dan hubungi pelanggan]
    H --> I{Penyelesaian disetujui?}
    I -->|Belum| J[Tahan untuk tindak lanjut]
    I -->|Ya| K[Verifikasi pembayaran tambahan atau persetujuan toko]
    K --> L[Ajukan pickup]
    E --> L
    G --> L
    L --> M[Resi dan status per paket]
    M --> N[Rekonsiliasi biaya akhir]
    N --> O[Evaluasi estimasi berikutnya]
```

### 9.5 Evaluasi ongkir adaptif

**[KEBUTUHAN]** Pemilik ingin sistem mengevaluasi selisih otomatis agar estimasi membaik seiring waktu. Targetnya mendekati biaya nyata. Tidak ada jaminan seluruh selisih akan hilang.

**[USUL]** Mulai dengan statistik yang dapat dijelaskan, tanpa ketergantungan layanan AI berbayar.

1. Simpan estimasi pada checkout, pengukuran petugas setelah packing dan biaya yang akhirnya ditagih ekspedisi sebagai tiga titik data yang berbeda. Catat produk, varian, pcs, campuran isi, jenis dan jumlah kemasan, berat bersih/kotor, ukuran luar, wilayah/rute, layanan dan versi tarif.
2. Pelajari berat pembungkus dan dimensi efektif dari susunan serupa. Pisahkan perubahan tarif, pembulatan, perbedaan titik asal, voucher dan kesalahan input dari galat berat. Gunakan data wilayah secukupnya, tanpa alamat pribadi dalam dataset evaluasi.
3. Gunakan pesanan selesai dan biaya final yang telah direkonsiliasi. Tandai sampel tidak wajar untuk diperiksa. Abaikan order batal, paket yang belum memiliki data final, dan data uji. Sediakan fallback bila sampel varian terlalu sedikit.
4. **[ASUMSI]** Contoh ambang awal 0–4 sampel memakai masukan manual, 5–19 membaurkan pengukuran dengan histori, 20 atau lebih mengutamakan pola yang konsisten. Ini usulan kalibrasi, bukan syarat bisnis. Contoh 10 bando dengan hasil 820–850 g hanya ilustrasi. Bandingkan kesalahan metode baru dengan metode lama sebelum mengaktifkannya.
5. Batasi perubahan per siklus, simpan versi estimasi, alasan dan jumlah sampel. Admin bisa meninjau, mengoreksi, mengembalikan versi sebelumnya, atau menghentikan penyesuaian. Jangan menimpa berat asli master dan jangan mengubah tagihan historis.
6. Dashboard menampilkan jumlah paket, proporsi tarif tepat, galat rupiah absolut rata-rata, selisih plus/minus, ongkir yang dibayar, biaya ekspedisi, subsidi, tagihan tambahan yang berhasil, saldo berjalan dan produk paling sering meleset. Surplus dan defisit besar dapat saling menutup pada saldo walaupun estimasi tetap buruk.

## 10. Voucher dan perhitungan tagihan

### 10.1 Ruang lingkup promo

**[DISEPAKATI]** Admin atau petugas yang diberi izin dapat membuat kode untuk checkout retail. Kuota bisa terbatas, termasuk sangat sedikit, atau unlimited. Hanya dua jenis yang diminta.

| Jenis | Contoh kode fiktif | Penggunaan |
|---|---|---|
| Diskon nominal | `HEMAT10K` | Kurangi subtotal barang sampai Rp10.000, dibatasi nilai barang yang berlaku. |
| Diskon ongkir | `ONGKIR15K` | Kurangi ongkir sampai Rp15.000. Jika ongkir Rp10.000, potongan maksimal Rp10.000 dan sisa tidak berpindah ke barang atau packing. |

**[USUL]** Form manajemen memuat nama promo, kode unik, jenis, nominal, periode atau tanpa kedaluwarsa, batas kuota atau unlimited, status aktif, minimum belanja promo opsional dan riwayat penggunaan. Sediakan salin kode, nonaktifkan dan tambah kuota dengan audit. Hindari aturan kategori rumit, persentase, cashback, gratis packing, poin, koin dan jenis promo lain.

**[TERBUKA]** Satu kode per checkout dan input manual adalah rekomendasi paling sederhana. Opsi kode tersembunyi atau daftar promo publik belum dipilih. Pembatasan per pelanggan, syarat minimum untuk promo, pemulihan kuota setelah refund dan penggunaan oleh guest belum dirinci. Minimum promo bila disetujui hanya mengatur kelayakan potongan. Checkout tanpa kode tetap bebas minimum.

### 10.2 Kuota dan percobaan pembayaran [USUL]

- Memasukkan kode memeriksa status, masa berlaku, nominal, syarat, dan kuota. Validasi ulang di server ketika tagihan dibuat. Normalisasikan penulisan kode dan batasi pencarian otomatis. Jangan mewajibkan registrasi demi promo biasa.
- Setelah pelanggan menyetujui checkout, tahan satu hak penggunaan sementara secara atomik dengan batas waktu. Ini khusus kuota promo dan tidak menciptakan reservasi stok MTO. Dua pembeli tidak boleh mendapatkan satu kuota terakhir.
- Tandai dipakai ketika pembayaran utama sah. Retry dan notifikasi ganda tetap mengacu pada penggunaan order yang sama. Kembalikan hak sementara hanya setelah percobaan terkait benar-benar berakhir dan tidak ada dana masuk. Tangani pembayaran terlambat setelah hak dilepas sebagai anomali.
- Contoh kuota 100, terpakai 40 dan ditahan 10 menghasilkan 50 tersedia. Jika seluruh 10 tagihan berakhir tanpa pembayaran, tersedia 60. Unlimited tetap memerlukan riwayat dan perlindungan pengulangan.
- Jangan mengubah diskon order terbayar ketika admin mengubah kode. Laporan promo menampilkan penggunaan, diskon riil, nilai penjualan terkait dan refund. Diskon ongkir dilaporkan sebagai promosi, terpisah dari galat perhitungan paket.

### 10.3 Komponen nilai dan contoh [USUL]

Hitung seluruh nominal di server dalam rupiah bulat dengan batas angka yang aman. Jumlah akhir tidak boleh negatif. Simpan tiap komponen sehingga invoice, nominal gateway, penjualan, pembayaran, dan laporan bisa dicocokkan.

**Total utama = subtotal barang − diskon barang + biaya packing + tarif ongkir − diskon ongkir.**

| Simulasi yang dibahas | Tanpa voucher | HEMAT10K | ONGKIR15K |
|---|---:|---:|---:|
| Subtotal barang | Rp100.000 | Rp100.000 | Rp100.000 |
| Packing | Rp4.000 | Rp4.000 | Rp4.000 |
| Tarif ongkir | Rp20.000 | Rp20.000 | Rp20.000 |
| Diskon barang | Rp0 | Rp10.000 | Rp0 |
| Diskon ongkir | Rp0 | Rp0 | Rp15.000 |
| **Total bayar** | **Rp124.000** | **Rp114.000** | **Rp109.000** |

Untuk contoh 20 bunga masing-masing Rp3.000 dengan packing Rp3.000 dan ongkir Rp15.000, total tanpa voucher Rp78.000. Pembelian satu bros Rp3.000, packing Rp2.000 dan ongkir Rp10.000 menghasilkan Rp15.000. Semua nominal ini contoh.

**Pemisahan subsidi dan promo.** Jika tarif penuh Rp20.000, voucher ongkir Rp15.000 dan biaya kurir aktual Rp20.000, pembeli membayar ongkir bersih Rp5.000. Selisih estimasi adalah nol. Rp15.000 merupakan potongan promo, sehingga tidak boleh memicu penagihan tambahan kepada pelanggan. Untuk evaluasi, gunakan tarif sebelum promo dikurangi biaya kurir. Untuk dampak kas, gunakan penerimaan aktual termasuk koreksi yang benar-benar diterima dan kurangi pengembalian serta biaya aktual. Jangan membebankan komponen yang sama dua kali.

## 11. Produksi, pengrajin, dan laporan

### 11.1 Dari penjualan ke pekerjaan [USUL]

**[DISEPAKATI]** Pencatatan pengrajin opsional sepanjang proses. Gunakan dua jalur yang dapat berjalan dalam satu pesanan.

- **Manual.** Staf dapat mencatat kemajuan dan mengonfirmasi barang siap berdasarkan pemeriksaan fisik, lalu packing, kirim dan selesaikan pesanan tanpa membuat catatan pengrajin, tugas, setoran atau upah. Tidak perlu membuat pengrajin fiktif atau upah nol.
- **Dengan modul pengrajin.** Gunakan fitur lama jika pekerjaan memang dicatat. Tetap tampilkan progres dan selisih setoran sebagai informasi. Jangan menjadikan status administrasi upah sebagai syarat kesiapan fisik.
- **[USUL] Contoh campuran.** Dari 10 pcs, 6 dari tugas tercatat dan 4 dikerjakan manual. Jika semuanya sudah diperiksa, 10 pcs dapat dikemas. Jika kemudian ada setoran susulan, cocokkan dengan pekerjaan asal agar tidak menambah jumlah barang dua kali. Bila baru 6 pcs ada, jangan menyimpulkan seluruh pesanan siap.

**[USUL]** Pertahankan papan tugas, pengrajin, kelompok, setoran, penarikan, dan checklist di bagian 5. Tautkan kebutuhan retail ke baris transaksi setelah pelunasan. Jangan sekaligus mengimpor kebutuhan yang sama dari order online dan dari transaksi. Alur grosir yang diizinkan berjalan sebelum lunas tidak berubah hanya karena retail mewajibkan pelunasan.

1. **Masuk antrean.** Catat sumber, referensi pesanan, tanggal pesan dan tanggal pelunasan, target selesai yang dijanjikan, prioritas, produk, varian, jumlah dan satuan asli, ekuivalen pcs, serta instruksi. Pengrajin boleh kosong saat baru masuk. Pisahkan catatan pelanggan dari instruksi internal.
2. **Periksa kesiapan.** Jika barang jadi tersedia, admin dapat menyatakan sejumlah pcs siap diperiksa. Sisanya menjadi kebutuhan produksi. Ini keputusan operasional per baris, tanpa reservasi saldo stok MTO. Jika semua barang perlu dibuat, seluruh jumlah masuk kebutuhan.
3. **Bagi pekerjaan bila menggunakan modul pengrajin.** Tampilkan sisa belum dibagi, beban tiap pengrajin, kelompok, tanggal penyerahan bahan, tenggat dan pekerjaan tertunda. Satu item dapat dibagi ke beberapa orang. Cek jumlah saat menyimpan agar dua admin tidak mengalokasikan sisa yang sama.
4. **Catat progres.** Jalur manual mengikuti pemeriksaan barang. Pada jalur tercatat, terima setoran bertahap terhadap tugas. Bedakan jumlah yang diterima, menunggu pemeriksaan dan perlu perbaikan. Koreksi harus menunjuk pekerjaan asal agar jumlah dan upah tidak berlipat.
5. **Pemeriksaan mutu (QC).** Cocokkan model, warna, jumlah, bahan atau hiasan dan catatan. Jika ada cacat, kembalikan bagian terkait untuk dikerjakan ulang. Simpan jumlah yang lolos, pemeriksa, waktu, dan alasan penolakan. Keputusan upah retail, termasuk perbaikan, ditunda.
6. **Packing.** Untuk alur kirim utuh, semua baris harus mencukupi jumlah yang dijual dan lolos QC. Cocokkan dengan checklist, bagi ke paket fisik, timbang, ukur, rekonsiliasi ongkir, dan cetak dokumen yang sesuai. Dua plastik dalam satu pemberangkatan tidak otomatis memberi izin mengirim sebagian pesanan dahulu.
7. **Serahkan dan pantau.** Rekam pickup, resi per kiriman, perkembangan pengiriman dan bukti penyelesaian sesuai kebijakan. Tampilkan paket bermasalah walaupun paket lain telah diterima.

**Contoh penting.** Order 10 pcs, baru 6 pcs ditugaskan dan seluruh 6 pcs itu disetor. Pekerjaan yang telah dibagikan bisa terlihat 100% selesai. Masih ada 4 pcs yang harus dipenuhi. Jika dari 6 pcs itu hanya 5 lolos QC dan tidak ada barang jadi lain, baru 5 dari 10 pcs siap. Menggunakan rasio setoran terhadap penugasan saja akan memberi informasi keliru kepada bagian packing.

### 11.2 Rekap kebutuhan [KEBUTUHAN] [USUL]

| Sumber | Produk dan varian | Satuan asli | Ekuivalen |
|---|---|---|---|
| A | Bunga Tulip Pink | 5 pcs | 5 pcs |
| B | Bunga Tulip Pink | 10 pcs | 10 pcs |
| C | Bunga Tulip Pink | 8 pcs | 8 pcs |
| Total kebutuhan awal | Bunga Tulip Pink | Tiga pesanan | **23 pcs** |

- Rekap berdasarkan ID produk dan varian yang sama. Bedakan pesanan kustom jika bahan, pola, hiasan atau catatan mengubah pekerjaan. Tetap dapat dibuka sampai ke setiap order, item, pemilik tugas dan tenggat. Gunakan nama snapshot untuk histori. Jangan menyatukan dua varian hanya karena namanya mirip.
- Contoh lintas satuan dengan konversi yang telah divalidasi pada produk terkait, 1 gross + 2 lusin + 5 pcs + 10 pcs = 144 + 24 + 5 + 10 = **183 pcs**. Jika satuan belum memiliki konversi sah, tampilkan terpisah untuk diperiksa. Jangan menganggap satu kemasan selalu satu pcs.
- Tampilkan total dipesan, siap dari barang jadi, perlu dibuat, belum dibagi, sedang dikerjakan, menunggu QC, perbaikan dan siap packing. Misalnya dari 23 pcs, 3 sudah tersedia dan lolos QC, 12 sedang dikerjakan, maka 8 belum dibagi. Hindari menjumlahkan tahapan kumulatif sebagai barang terpisah.
- Sediakan filter kanal, target hari ini, mendekati batas, terlambat, ditahan, pengrajin, status, varian dan prioritas. Gunakan waktu WIB untuk pergantian hari. Pertahankan tanggal janji awal dan revisi beserta alasan. Pada kendala bahan, beri tahu pelanggan sebelum status terlambat jika memungkinkan.

**Tiga tenggat berbeda.** [PEMILIK] Target lazim per pengrajin sekitar dua hari dan janji default produksi pelanggan 2–4 hari. [KODE] Bawaan modul tugas lama tiga hari. [TERBUKA] Apakah bawaan tugas ikut diubah, apakah dua hari berlaku untuk setiap jenis tugas, dan bagaimana hari pertama dihitung? Jangan mengubah tenggat yang telah disepakati atau menjumlahkan dua hari per orang jika pekerjaan berlangsung bersamaan.

### 11.3 Upah pecahan satuan

**[DISEPAKATI] Ditunda.** Simulasi di bawah disimpan sebagai riwayat analisis risiko. Tidak ada rumus retail yang dipilih atau perlu diputuskan untuk melanjutkan produksi manual.

**[KODE]** [Pembuatan setoran](<app/(backend)/api/setoran/route.ts>) menyimpan `nilai = jumlah × tarif`, tarif snapshot dan penanda penggunaan tarif cadangan. Satuan tarif dan kuantitas harus selaras sebelum alur itu digunakan untuk penjualan pcs.

**[ASUMSI]** Jika tarif Rp14.400 **per gross** dan kebijakannya proporsional, maka hasilnya sebagai berikut.

| Hasil yang diterima | Dasar simulasi | Upah |
|---|---|---|
| 144 pcs | 1 gross | Rp14.400 |
| 72 pcs | ½ gross | Rp7.200 |
| 12 pcs | 1 lusin | Rp1.200 |
| 5 pcs | 5 × Rp100 | Rp500 |

Mengalikan 5 langsung dengan 14.400 menghasilkan Rp72.000. Ini ilustrasi risiko salah unit, tanpa kesimpulan bahwa pembayaran lama salah. **[USUL]** Jika kelak dibutuhkan, tinjau dasar tarif, varian, pembulatan, perbaikan dan pembatalan beserta cara merekam jumlah, rasio, tarif dan penerima pada saat kejadian. Saldo, penarikan dan biaya lama tidak dihitung ulang secara retroaktif.

### 11.4 Ruang kerja internal [KEBUTUHAN] [USUL]

Perluas [navigasi internal](lib/menuNavigasi.ts) berdasarkan izin. Sediakan tautan dari angka ringkasan ke daftar penyusunnya agar staf dapat menindaklanjuti.

| Modul | Informasi dan tindakan |
|---|---|
| Dashboard | Omzet harian dan bulanan per kanal serta gabungan, jumlah order masuk, belum dibayar, antrean dan keterlambatan produksi, siap kirim, pengecualian pembayaran dan pengiriman. |
| Kasir | POS grosir dan seluruh transaksi lama, harga pelanggan, scan, keranjang, nota, surat jalan, label atau resi, piutang dan riwayat. |
| Pesanan online | Cari kode, filter tahap dan tanggal, detail pelanggan sesuai izin, harga terkunci, verifikasi pembayaran, tagihan tambahan, pembatalan, refund, riwayat komunikasi, paket, resi dan cetak ulang. |
| Produksi | Daftar kebutuhan dan rekap, papan tugas, progres, pengrajin, kelompok, deadline, setoran, QC, packing dan referensi upah. |
| Produk | Kategori, galeri, varian, barcode, unit dan konversi, harga grosir dan retail, visibilitas, ketersediaan, estimasi, data kirim dan pratinjau publik. |
| Pelanggan | Pelanggan grosir, retail tamu, akun terverifikasi, histori sesuai hak. Jangan menggabungkan identitas berdasarkan nama atau memasukkan setiap tamu ke daftar harga khusus POS. |
| Voucher | Kode, jenis, kuota, masa aktif bila dipakai, penggunaan, pembatalan reservasi dan nilai subsidi per kampanye. |
| Laporan | Per kanal dan gabungan, barang terlaris, pembayaran, biaya, pengembalian dana, ongkir, promo, rekap kerja dan keterlambatan. Ekspor bila memungkinkan, dibatasi izin dan kolom. |
| Pengaturan | Profil toko, pembayaran, asal kirim, layanan, aturan kemasan dan toleransi, estimasi produksi, email, akun, izin, audit dan perangkat cetak. |

### 11.5 Mencegah omzet ganda [USUL]

- Pisahkan hitungan **order**, **penjualan**, **pergerakan uang**, dan **pekerjaan**. Order menunggu bayar boleh masuk statistik permintaan. Penjualan retail dibuat satu kali setelah pembayaran utama sah. Perubahan status produksi, retry email, cetak ulang, dan tagihan kekurangan ongkir tidak menciptakan penjualan barang tambahan.
- Gunakan satu sumber laporan penjualan, misalnya `Transaction` yang sudah ditambah informasi kanal dan relasi unik. Hindari penjumlahan total tabel order online dengan seluruh tabel transaksi. Catat kanal dan asal order secara terpisah agar order manual lama dapat dikategorikan tanpa menebak dari nama pelanggan.
- Tampilkan barang bruto, diskon barang, barang neto, packing, tarif ongkir, promo ongkir, tambahan diterima, refund per komponen, ongkir aktual, biaya gateway, dana dicairkan, dan selisih. Tampilkan juga jumlah unit asli dan ekuivalen pcs bila tervalidasi. Refund sebagian yang hanya menyangkut ongkir tidak otomatis mengurangi pcs terjual.
- Contoh `Rp100.000 barang + Rp4.000 packing + Rp20.000 ongkir − Rp10.000 diskon barang` menghasilkan satu order Rp114.000, barang neto Rp90.000. Jika tambahan ongkir Rp7.000 kemudian benar-benar diterima, uang masuk bruto menjadi Rp121.000 sebelum biaya dan refund. Nilai barang neto tetap Rp90.000. Jangan menambahkan nilai pencairan gateway ke transaksi yang sudah dibayar.
- Pertahankan perbedaan waktu pesanan masuk, tanggal transaksi, pelunasan atau cicilan grosir, tanggal payout, pengembalian, dan biaya. Gunakan satu definisi rentang WIB pada dashboard, laporan dan ekspor. Rekonsiliasi setiap kanal dengan total gabungan. Laporan laba tanpa HPP lengkap perlu diberi keterangan keterbatasan.

**[TERBUKA]** Definisi resmi omzet dan laba, tanggal pengakuan, perlakuan transaksi grosir belum lunas, biaya packing, diskon, subsidi silang, biaya gateway, refund dan ongkir masih menunggu pemilik. Jangan mengubah angka laporan historis berdasarkan contoh di atas.

## 12. Arsitektur dan model data target

### 12.1 Batas modul [USUL]

Pertahankan satu aplikasi Next.js dengan modul yang jelas, satu PostgreSQL dan satu katalog. Alasan utamanya adalah transaksi lintas pembayaran, penjualan, tugas dan notifikasi dapat dijaga konsistensinya dalam DB yang sama. POS tetap beroperasi ketika integrasi retail sedang bermasalah. Hindari ketergantungan dari fungsi kasir ke provider online.

| Lapisan | Tanggung jawab | Peraturan yang dijaga |
|---|---|---|
| Tampilan | Storefront, area pelanggan, kasir, back office | Tampilan publik hanya menerima data untuk publik. Komponen visual dapat dipakai bersama. |
| HTTP | Validasi bentuk permintaan, identitas, izin, batas akses, penanganan kesalahan | Tidak mempercayai harga, pemilik akun, role, nilai pembayaran atau status dari browser. |
| Layanan bisnis | Ketersediaan, harga, voucher, checkout, pembayaran, produksi, pengiriman dan laporan | Satu implementasi rumus untuk pratinjau server dan pembuatan tagihan. Aturan grosir dipisahkan dari retail. |
| Persistensi | Prisma, transaksi singkat, batas unik, indeks, snapshot dan audit | Hasil pengulangan operasi yang sama tidak menambah dampak bisnis. |
| Adapter eksternal | Gateway, tarif kurir, booking, tracking dan email | Peta status per provider, waktu tunggu terbatas, pemulihan, rekonsiliasi dan mode uji. |
| Pekerjaan latar | Pengiriman email, pemeriksaan status, pelepasan reservasi, evaluasi ongkir | Pengulangan aman, ada batas percobaan, daftar kegagalan dan tindakan manual. |

```mermaid
flowchart LR
    B[Pelanggan] --> S[Storefront dan akun]
    I[Staf] --> K[POS dan dashboard]
    S --> P[API publik dan pelanggan]
    K --> A[API internal]
    P --> L[Layanan bisnis]
    A --> L
    L --> D[(PostgreSQL)]
    L --> G[Adapter pembayaran dan kurir]
    G --> E[Provider]
    E --> W[Penerima notifikasi terverifikasi]
    W --> L
    D --> J[Pekerja outbox dan rekonsiliasi]
    J --> M[Email dan cek status provider]
    S --> R[Foto produk publik]
    K --> R
```

Jangan menahan transaksi database selama panggilan ke jaringan. Simpan maksud operasi dengan referensi unik, panggil provider, lalu rekam hasilnya. Jika respons terputus, periksa referensi yang sama sebelum mencoba kembali. Gunakan transaksi lokal untuk perubahan yang memang harus terjadi bersama. Jika efek lanjutan ditunda, catat pekerjaan tertunda pada transaksi yang sama dan sediakan cara memulihkannya.

### 12.2 URL, subdomain dan susunan berkas [USUL]

**Langkah awal.** Gunakan rute di deployment yang sama. Katalog lama berada di `/`. Pertimbangkan `/katalog` jika `/` dijadikan beranda baru. Pertahankan pelacakan TRX di `/lacak` dengan pilihan yang jelas untuk pelacakan retail atau gunakan jalur terpisah bagi order online. Kandidat rute baru lainnya meliputi `/p/[slug]`, `/keranjang`, `/checkout` dan `/pelanggan-saya`. Periksa rute yang sudah dipakai seperti `/pos`, `/dashboard`, `/produk` dan `/akun`. Jangan menimpa pengelolaan akun staf dengan halaman pelanggan. Route group dalam tanda kurung tidak menambah segmen URL. Pisahkan layout publik termasuk header, navigasi, pesan sesi habis, dan halaman masuk.

**Target domain dari brief.** `linaflowers.my.id` untuk publik, `kasir.linaflowers.my.id` untuk POS, `admin.linaflowers.my.id` untuk back office. Beberapa domain dapat diarahkan ke project yang sama sesuai [pengaturan domain Vercel](https://vercel.com/docs/domains/working-with-domains/add-a-domain). Subdomain dapat membantu membedakan pengalaman staf dan pelanggan. Biaya tambahannya berupa pengaturan host, DNS, sertifikat, redirect, callback, izin perangkat dan sesi. Belum ada pemeriksaan kepemilikan, aktivasi DNS atau penetapan jadwal perpindahan.

- Jika dipakai, tentukan host yang diterima, tujuan rewrite dan URL kanonis. Gunakan `proxy.ts` sesuai konvensi Next.js yang terpasang untuk pemilihan rute jika diperlukan. Tetap periksa izin pada handler dan layanan data.
- Pilih cara login staf lintas host secara eksplisit. Usulan awal menggunakan sesi khusus host dengan ruang lingkup sempit. Pisahkan identitas pelanggan. Periksa asal permintaan yang mengubah data, tautan email, redirect gateway dan endpoint webhook.
- Data browser, instalasi PWA, cache, keranjang tersimpan, pengaturan lokal dan izin printer dapat berbeda per origin. Uji perangkat toko dan siapkan jalur kembali ke URL lama sebelum perubahan domain.

**Sketsa organisasi, tidak ada folder berikut yang dibuat oleh dokumen ini.** Pertahankan handler lama sambil memindahkan logika bersama secara bertahap.

```text
app/
  (storefront)/                 beranda, katalog, produk, keranjang, checkout, lacak
  (customer)/                   profil, alamat, riwayat dan wishlist
  (frontend)/                   kasir dan back office lama
  (backend)/api/
    public/                     katalog retail, quote, checkout dan permintaan akses
    customer/                   data milik akun terverifikasi
    internal/                   pengaturan, pesanan, tugas, refund dan laporan
    webhooks/                   penerimaan peristiwa dari provider
    jobs/                       pemicu pekerjaan latar yang dibatasi
components/
  ui/ storefront/ checkout/ customer/ admin/ production/ documents/
lib/
  services/                     catalog, pricing, cart, orders, payments, shipping,
                                vouchers, production, sales, reports, notifications
  providers/                    adapter pembayaran, pengiriman, email
  validations/ permissions/ jobs/ feature-flags/ emails/
prisma/                         skema dan riwayat perubahan yang ditinjau
tests/                          unit, integrasi, kontrak, browser dan cetak
openspec/                       spesifikasi dan perubahan terukur
```

Kandidat tambahan jika ada manfaat terukur meliputi Zod untuk validasi, SDK atau API Midtrans di server, Resend dan React Email untuk notifikasi, Vitest untuk rumus, Playwright untuk browser, PostgreSQL atau Redis bersama untuk pembatasan, dan pemantauan galat seperti Sentry dengan penyaringan data. Pilihan ini perlu pemeriksaan biaya, kompatibilitas dan kebutuhan operasional. Tidak ada paket yang dipasang.

### 12.3 Kandidat model dan relasi [USUL]

Nama logis di bawah adalah bahan desain. Sebagian tanggung jawab dapat digabung, terutama pada rilis awal. Model lama terdapat di bagian 4. Satu tabel baru per baris tidak wajib.

| Model atau perluasan | Isi dan batas integritas |
|---|---|
| `ProductCategory`, `Product`, `ProductVariant` | Kategori dan slug bila diperlukan, kanal aktif, status, waktu produksi dan ukuran. Definisikan pewarisan eksplisit dari produk ke varian dan pengarsipan. |
| `ProductUnit`, `ProductPrice` | Produk, satuan, rasio pcs, kanal, varian opsional, harga dan periode berlaku jika ada. Pastikan satu harga yang berlaku untuk satu kombinasi, termasuk saat varian kosong. |
| `OnlineOrder` | Kode unik, pemilik akun opsional, snapshot kontak dan alamat, asal, mata uang, komponen tagihan, tenggat, status dan waktu penting. Referensi unik opsional menuju `Transaction`. Pertahankan `OrderRequest` manual sebagai jalur terpisah. |
| `OnlineOrderItem` | Referensi produk atau varian, snapshot identitas, unit, konversi, jumlah, harga, diskon, subtotal, berat dan dimensi, keputusan MTO dan lama pengerjaan. Riwayat tetap terbaca sesudah produk diarsipkan. |
| `OnlineOrderStatusHistory` dan izin akses pesanan tamu | Riwayat retail terpisah dari `OrderStatusHistory` milik request lama. Perubahan dari dan ke status, aktor, waktu, alasan, asal perubahan. Izin tamu memiliki lingkup satu pesanan, kedaluwarsa dan dapat dicabut. |
| `PaymentAttempt`, `PaymentEvent` | Banyak percobaan per order. Bedakan pelunasan utama dan tambahan ongkir. Referensi eksternal unik per provider. Catat penerimaan dan hasil pemrosesan event yang telah disaring. |
| `Refund` | Pembayaran rujukan, bagian nilai yang dikembalikan, alasan, persetujuan, referensi dan status. Batas kumulatif terhadap dana sah. |
| `Transaction`, `TransactionItem` | Tambah `salesChannel`, relasi online dan snapshot yang kurang. Beri perlakuan eksplisit pada data lama yang belum terklasifikasi. Jangan menulis histori pesanan digital ke kolom catatan bebas saja. |
| `ProductionRequirement` | Menjembatani kebutuhan per baris dengan tugas lama, kebutuhan pcs, bagian siap, target, prioritas, QC. Bila penambahan atribut baris sudah cukup, hindari ledger produksi kedua. |
| `ShippingOrigin`, `PackingRule`, `ShippingQuote` | Titik asal, status default, aturan kemasan berversi, tarif, layanan, dasar berat, perkiraan perjalanan, masa berlaku dan salinan data waktu transaksi. |
| `Shipment`, paket, `PackageItem`, `ShipmentEvent` | Satu atau lebih kiriman, rincian pcs per paket, resi, pengukuran, status dan riwayat. Pisahkan nomor internal dan resi kurir. |
| Pengukuran dan koreksi ongkir | Bandingkan quote dengan ukuran aktual dan biaya final. Tautkan keputusan subsidi atau tagihan ke pengiriman dan pembayaran terkait. Simpan versi parameter estimasi. |
| `Voucher`, `VoucherRedemption` | Kode ternormalisasi unik, jenis, nilai, kuota opsional, aturan, order terkait, jumlah diskon final dan siklus reservasi. |
| `OutboxEvent` | Peristiwa bisnis unik, jenis pesan, tujuan terkontrol, waktu kirim berikutnya, jumlah percobaan, hasil dan penanda berhasil. |
| `RetailAccount`, `CustomerAddress`, `WishlistItem` | Identitas pelanggan terpisah, verifikasi, alamat tersimpan, produk favorit. Riwayat order hanya melalui kepemilikan tervalidasi. |

```mermaid
erDiagram
    Product ||--o{ ProductUnit : memiliki
    ProductUnit ||--o{ ProductPrice : dihargai
    ProductVariant o|--o{ ProductPrice : khusus
    RetailAccount o|--o{ OnlineOrder : memiliki
    RetailAccount ||--o{ CustomerAddress : menyimpan
    OnlineOrder ||--|{ OnlineOrderItem : berisi
    OnlineOrder ||--o{ OnlineOrderStatusHistory : mencatat
    OnlineOrder ||--o{ PaymentAttempt : ditagih
    PaymentAttempt ||--o{ PaymentEvent : menerima
    PaymentAttempt ||--o{ Refund : dikembalikan
    OnlineOrder o|--o| Transaction : dibukukan
    Transaction ||--|{ TransactionItem : berisi
    TransactionItem ||--o| ProductionRequirement : memerlukan
    TransactionItem ||--o{ Penugasan : ditugaskan
    Penugasan ||--o{ Setoran : menghasilkan
    OnlineOrder ||--o{ Shipment : dikirim
    Shipment ||--o{ ShipmentEvent : dilacak
    Shipment ||--o{ PackageItem : memuat
    OnlineOrderItem ||--o{ PackageItem : dialokasikan
    Voucher ||--o{ VoucherRedemption : digunakan
    OnlineOrder ||--o{ VoucherRedemption : menggunakan
    OnlineOrder ||--o{ OutboxEvent : memicu
```

Diagram menunjukkan relasi pokok target. Satu transaksi POS dapat berdiri sendiri. Satu order belum lunas belum harus punya transaksi. Banyak catatan penggunaan voucher bisa diperlukan untuk riwayat pelepasan atau percobaan ulang walau hanya satu potongan aktif diizinkan. Indeks calon prioritas meliputi kode order, referensi pembayaran, kanal dan tanggal, status dan tenggat, jadwal retry dan riwayat pengiriman. Putuskan indeks dari pola baca aktual. Gunakan nominal rupiah dengan representasi eksak dan cek batas perkalian, khususnya untuk pembelian banyak.

### 12.4 Status yang dapat berkembang mandiri [USUL]

| Dimensi | Urutan utama dan pengecualian |
|---|---|
| Order | `WAITING_PAYMENT → CONFIRMED → WAITING_PRODUCTION → IN_PRODUCTION → QUALITY_CHECK → READY_TO_PACK → PACKED → SHIPPED → COMPLETED`. `ON_HOLD` bila ada kendala dan `CANCELLED` untuk pembatalan yang disahkan. |
| Pembayaran | `UNPAID → PENDING → PAID`. Percobaan dapat berakhir `FAILED` atau `EXPIRED`. Sesudah bayar bisa ada `REFUND_PENDING`, `PARTIALLY_REFUNDED`, `REFUNDED`, atau `REVERSED` sesuai hasil verifikasi. |
| Produksi per item | Belum dialokasikan, dibagi sebagian, berjalan, disetor sebagian, menunggu QC, perbaikan, diterima atau dihentikan. Barang jadi dapat langsung diperiksa. |
| Pengiriman | Menunggu kemasan, siap pickup, dijemput, dalam perjalanan, diterima, terkendala, dikembalikan atau dibatalkan. Lacak tiap kiriman. |
| Koreksi ongkir | Belum dibandingkan, sesuai, surplus, ditanggung, perlu ditinjau, menunggu persetujuan, ditagih, dibayar atau dibebaskan. |

Jangan menimpa status lama POS dengan enum retail. Tampilkan ringkasan yang mudah dimengerti pelanggan. Misalnya order sudah lunas dan ditahan karena bahan tetap menunjukkan dana diterima. Status `PACKED` belum membuktikan kurir sudah menjemput. Pembayaran tambahan pending tidak menghapus pelunasan utama. Pengiriman beberapa paket baru dianggap lengkap bila seluruh kewajiban pengiriman telah diselesaikan.

## 13. Keamanan dan risiko teknis

### 13.1 Kondisi akses saat ini [KODE]

Temuan berikut berasal dari pembacaan source lokal. Belum ada pembuktian eksposur aktual di deployment atau pemeriksaan izin database aktif. Daftar ini memprioritaskan penguatan sebelum perluasan akses publik.

| Area dan bukti | Temuan | Penanganan yang diusulkan |
|---|---|---|
| [Autentikasi](<app/(backend)/api/login/route.ts>), [sesi](lib/serverSession.ts) | Sesi internal bertanda tangan, cookie HttpOnly, SameSite Lax, Secure di produksi. Waktu valid internal 12 jam atau sampai 30 hari bila diingat. Ada sumber rahasia cadangan terkait layanan lain. | Pisahkan konfigurasi sesi dari layanan lain, tolak akses bila konfigurasi tidak lengkap. Rencanakan penghentian sesi saat akun atau izin berubah. |
| [Pemeriksaan API](lib/apiAuth.ts) | `requireUser` memeriksa sesi dan `requireRole` memeriksa peran. `PUBLIC_ENDPOINTS` mendokumentasikan pengecualian. Konstanta tersebut tidak otomatis melindungi seluruh fungsi HTTP. | Periksa kebijakan per metode, cabang, objek dan kolom. Tolak secara bawaan bila izin tidak dikenal. |
| [Produk](<app/(backend)/api/produk/route.ts>), varian, pengaturan dan kode pelanggan | Cabang katalog menyaring informasi. Pada pembacaan internal produk, varian, pengaturan dan kode pelanggan terdapat handler GET tanpa pemeriksaan sesi eksplisit yang sepadan. | Pisahkan DTO publik berisi kolom terpilih, batasi detail internal di server. Pertahankan profil toko yang memang dibutuhkan publik lewat jalur terbatas. |
| [Akun](<app/(backend)/api/akun/route.ts>) | Normalisasi mempertahankan Owner dan Tamu, sedangkan nilai lain jatuh ke Admin. Penambahan role sembarangan berisiko memberi izin berlebih. | Validasi daftar role yang diizinkan dan tolak nilai asing. Bedakan edit profil sendiri dengan manajemen akun orang lain. |
| Keranjang, harga pelanggan, transaksi, unggah dan notifikasi | Sebagian operasi memeriksa identitas melalui `requireUser`. Akun internal Tamu juga dapat mempunyai sesi. Beberapa filter berasal dari input permintaan. | Petakan izin baca dan tulis per operasi. Gunakan aktor dan lingkup data dari sesi. Jangan mengandalkan kontrol menu atau role yang dipilih browser. |
| Permintaan manual dan tracking | Jalur lama memiliki aturan kode dan telepon, pengecekan stok dan perubahan pesanan yang perlu ditinjau secara terpisah. Pesan kesalahan dapat mengandung rincian internal. | Batasi pengungkapan, perubahan serta percobaan berulang. Pisahkan akses order retail dari pencarian manual lama. |
| Hapus produk, varian, transaksi dan histori | DELETE pada handler koleksi produk dapat menghapus `OrderRequestItem` dan `TransactionItem` sebelum produk. Handler per ID punya aturan peran berbeda. Update produk juga dapat menghapus varian yang tidak disertakan. | Prioritas tinggi untuk kebijakan arsip, pencegahan hapus bila pernah dipakai, snapshot dan pengujian seluruh jalur, termasuk hapus massal. Pastikan tidak ada hilang rincian penjualan atau tugas. |
| [Rate limit](lib/rateLimit.ts), [aktivitas](lib/activityLog.ts) | Pembatasan dalam memori proses tidak berbagi penghitung antarmesin. Pencatatan aktivitas lama dapat gagal tanpa menggagalkan operasi utama. | Gunakan pembatas bersama untuk aksi publik berisiko. Rekam peristiwa dana dan perubahan izin secara konsisten dengan transaksi bisnis. |
| [Layout](app/layout.tsx), penanganan sesi dan [service worker](public/sw.js) | Daftar rute publik dan respons 401 masih berorientasi sesi internal. Service worker melewati API, tetapi memiliki mekanisme cache navigasi berhasil. | Cegah pengunjung dilempar ke login staf. Kecualikan halaman pribadi dan dokumen dari cache, bersihkan state saat keluar dan uji perangkat bergantian. |
| Media dan dokumen | Aset katalog serta dokumen transaksi memiliki kebutuhan kerahasiaan yang berbeda. | Batasi format, ukuran, tujuan dan pemilik unggahan. Foto produk dapat publik. Dokumen, alamat, label dan bukti transaksi perlu kontrol akses terpisah, termasuk saat diunduh ulang. |

### 13.2 Matriks hak minimum untuk dibahas [USUL]

`Owner`, `Admin` dan `Tamu` adalah peran internal yang terlihat di aplikasi. Kasir sebagai role terpisah, spesialis produksi dan akun retail merupakan rancangan. Tamu yang login secara internal berbeda dari pembeli tanpa login.

| Pelaku | Akses yang disarankan | Batas utama |
|---|---|---|
| Publik | Katalog retail, keranjang sendiri, quote, checkout, meminta verifikasi | Tanpa harga grosir, saldo, jumlah stok, kontak pembeli lain, dokumen privat atau API staf. |
| Guest terverifikasi | Pesanan yang dibuktikan, status, pembayaran yang sah dan dokumen milik order tersebut | Izin berjangka, tidak otomatis memperoleh seluruh riwayat email. |
| Akun retail | Profil, alamat, wishlist dan order milik sendiri yang telah ditautkan | Tanpa wewenang internal atau klaim otomatis berdasarkan kesamaan nama. |
| Tamu internal | Hanya fungsi yang sengaja diberikan setelah audit penggunaan lama | Jangan memberi akses transaksi atau data sensitif hanya karena sudah login. |
| Kasir | Operasi POS, harga sesuai wewenang, pelanggan yang diperlukan, dokumen dan penerimaan sesuai kebijakan | Tanpa pengaturan gateway, perubahan role atau refund bebas. |
| Produksi atau packing | Tugas dan catatan kerja, QC, paket, label sesuai tanggung jawab | Tampilkan data alamat hanya kepada petugas pengiriman yang membutuhkan. Batasi data upah dan keuangan. |
| Admin | Operasi katalog, order, perubahan status, produksi, pengiriman dan permintaan refund sesuai delegasi | Pengaturan kritis dan persetujuan keuangan diatur pemilik. |
| Owner | Kebijakan, akses staf, pelaporan, audit, pengecualian dan persetujuan | Aksi penting tetap tercatat dan harus memenuhi integritas order serta pembayaran. |
| Provider dan pekerjaan sistem | Hanya operasi yang dituju dan diverifikasi | Tidak memakai sesi staf. Tidak boleh mengubah nominal atau tujuan dari input tak terverifikasi. |

### 13.3 Kontrol lintas modul [USUL]

- Periksa hak di dekat akses data dan ketika membuat dokumen. Uji setiap operasi dengan objek milik orang lain. Lindungi mutasi sesi terhadap permintaan lintas situs, validasi asal, gunakan metode HTTP yang sesuai dan validasi input terstruktur. Rujukan [Next.js Authentication](https://nextjs.org/docs/app/guides/authentication), [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) dan [OWASP CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).
- Verifikasi email dan akses guest perlu masa berlaku, pembatasan percobaan, respons yang tidak mengungkap keberadaan akun, pencabutan dan pencegahan penggunaan ulang. Gunakan prinsip [pemulihan akses OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html). Jangan menempatkan data pribadi di URL, log analitik atau pesan kesalahan.
- Pisahkan konfigurasi pengembangan, sandbox dan produksi. Batasi hak koneksi DB, tinjau akses langsung layanan data, tabel dan penyimpanan mengikuti [panduan pengamanan data Supabase](https://supabase.com/docs/guides/database/secure-data). Verifikasi izin sebelum menyimpulkan tabel terlindungi. Jangan mencetak isi konfigurasi privat ke log atau mengirimkannya ke browser.
- Rekam aktor, tindakan, referensi internal, waktu, alasan dan perubahan minimum untuk harga, ketersediaan, izin, pembayaran, koreksi, voucher, pembatalan, upah dan refund. Batasi siapa yang bisa membaca dan menghapus log. Hindari menyalin keseluruhan payload provider, data kontak atau alamat.
- Tetapkan retensi data pesanan, email, ekspor dan dokumen bersama pemilik. Sediakan mekanisme koreksi data tanpa mengubah bukti transaksi. Audit perangkat bersama, file unduhan, hak cetak dan tautan yang dibagikan.

### 13.4 Daftar risiko untuk urutan kerja [USUL]

| Prioritas | Risiko dan dampak | Mitigasi serta bukti penerimaan |
|---|---|---|
| Sebelum perluasan publik | Data internal terbaca dari jalur lain, akun salah peran | Matriks metode dan objek, daftar kolom publik, uji akses ditolak untuk tiap kategori data. |
| Sebelum perubahan model | Skema aktif berbeda, DDL saat request, histori terhapus melalui relasi | Bandingkan skema secara sah, evaluasi relasi dan DDL, uji pada salinan aman, arsipkan entitas terpakai. |
| Sebelum perubahan harga | Konversi keliru, harga lama berubah, angka melampaui kapasitas | Kasus pembanding untuk tiap unit dan variasi, validasi integer, presisi dan snapshot. Batas teknis tidak dijadikan ambang persetujuan bisnis. |
| Sebelum checkout | Kondisi berubah setelah isi keranjang, berat atau asal salah | Validasi server sebelum tagihan, tampilkan koreksi untuk persetujuan dan simpan versi quote. |
| Sebelum menerima uang | Klik atau webhook berulang, dana masuk terlambat, pembayaran ganda | Referensi unik, transisi yang sah, transaksi DB, uji paralel, pemulihan status dan antrean investigasi. |
| Sebelum promo | Kuota terakhir terpakai dua kali, kuota tertahan, potongan melebihi komponen | Reservasi atomik berjangka, verifikasi status akhir, batas nominal dan uji checkout bersamaan. |
| Sebelum produksi retail | Pesanan tertahan karena pekerjaan manual tidak tercatat atau dihitung ganda | Uji jalur manual, tercatat dan campuran. Pertahankan upah lama. Rumus retail ditunda. |
| Sebelum janji kirim | Toko bahan tutup, tidak cukup kapasitas, salah menandai siap | Pengaturan manual, pemberitahuan revisi, QC per pcs, tindak lanjut dan pilihan pembatalan. |
| Sebelum pickup | Berat volume meleset, paket ganda, promo terbaca sebagai selisih | Simpan ukuran dan biaya nyata, hitung sebelum diskon, verifikasi sebelum tagih, prosedur manual. |
| Sebelum laporan gabungan | Total ganda atau salah periode WIB | Rekonsiliasi transaksi, penerimaan dan settlement secara terpisah, uji batas hari dan refund. |
| Sebelum rilis | Gangguan provider, cache lama, perubahan cetak atau rute menghentikan kasir | Flag terpisah, uji browser dan perangkat nyata, pemantauan kegagalan serta pemulihan tanpa kehilangan order. |
| Setelah rilis | Estimator belajar dari data keliru atau terlalu sedikit | Ukur kesalahan per kelompok, evaluasi di luar sampel, batasi perubahan dan simpan versi yang dapat dipulihkan. |

## 14. OpenSpec dan roadmap

### 14.1 Status perubahan sebelum proposal baru [OBSERVASI]

Konfigurasi [OpenSpec](openspec/config.yaml) menggunakan skema `spec-driven`. Hasil inventaris saat eksplorasi menunjukkan 12 change aktif dan belum ada spesifikasi permanen terdaftar. Angka berikut dihitung dari kotak tugas yang dicentang di `tasks.md`. Status centang tidak membuktikan hasil uji di toko, deployment atau kecocokan penuh dengan implementasi.

| Change yang ada | Dicentang | Dampak pada pengembangan retail |
|---|---|---|
| [harden-api-auth](openspec/changes/harden-api-auth/tasks.md) | 17/21 | Cocokkan target pengamanan Phase 0, temuan terkini dan pengujian yang tersisa. |
| [pengeluaran-piutang-laba](openspec/changes/pengeluaran-piutang-laba/tasks.md) | 61/64 | Jaga piutang, pembayaran, pengeluaran dan dasar perhitungan laporan. |
| [pengrajin-tugas-upah](openspec/changes/pengrajin-tugas-upah/tasks.md) | 65/78 | Periksa tugas uji lapangan, pembagian, tarif, setoran, kelompok dan penarikan sebelum memperluas alur. |
| [label-packing-kesiapan-setoran](openspec/changes/label-packing-kesiapan-setoran/tasks.md) | 27/35 | Bedakan kesiapan setoran lama dengan kecukupan seluruh item retail. |
| [packing-checklist](openspec/changes/packing-checklist/tasks.md) | 6/8 | Pertahankan perilaku centang lama dan uji kompatibilitas. |
| [separate-customer-label](openspec/changes/separate-customer-label/tasks.md) | 8/10 | Bedakan identitas pelanggan, label dan dokumen kurir. |
| [printer-termal-bluetooth](openspec/changes/printer-termal-bluetooth/tasks.md) | 32/36 | Uji perangkat dan hasil cetak nyata sebelum perubahan tampilan. |
| [pindah-gambar-ke-r2](openspec/changes/pindah-gambar-ke-r2/tasks.md) | 33/44 | Periksa kompatibilitas URL lama, aset produk dan ruang simpan dokumen. |
| [cache-aset-offline](openspec/changes/cache-aset-offline/tasks.md) | 20/26 | Pisahkan aset aman dari data checkout, harga final, akun dan tracking. |
| [header-menu-desktop](openspec/changes/header-menu-desktop/tasks.md) | 31/42 | Selaraskan navigasi staf dan publik pada desktop dan seluler. |
| [offline-pos](openspec/changes/offline-pos/tasks.md) | 0/15 | Rencana terpisah. Cache aset tidak membuktikan transaksi luring dapat disinkronkan. |
| [petty-cash-hpp](openspec/changes/petty-cash-hpp/tasks.md) | 0/9 | Jangan mengandalkan HPP lengkap atau kas kecil terintegrasi untuk proyeksi profit retail. |

Arsip [2026-08-22-pengrajin-payroll](openspec/changes/archive/2026-08-22-pengrajin-payroll/) merupakan jejak rancangan terdahulu. Dahulukan perilaku kode sekarang dan pembahasan `pengrajin-tugas-upah` saat membandingkan. Tinjau delta spesifikasi aktif, konflik, tugas tertunda dan bukti uji per change. Jangan mengarsipkan, menyinkronkan, menutup tugas atau membuat duplikat hanya agar inventaris terlihat bersih.

### 14.2 Pembagian 18 change inti pada roadmap yang dilanjutkan

**[DISEPAKATI]** Pemilik melanjutkan roadmap lama. **[USUL]** Rincian teknis dan kriteria uji mengikuti keputusan pemilik. Urutan di bawah memisahkan unit pekerjaan agar dapat ditinjau dan diuji per kemampuan. Nomor phase menyatakan urutan ketergantungan yang disarankan. Perubahan tambahan akibat diskusi pengiriman dan voucher disisipkan menurut bagian 14.3. Belum ada tenggat, anggaran, persetujuan proposal atau perintah eksekusi.

| Fase | Nama kandidat change | Ketergantungan dan cakupan | Kriteria penerimaan minimum |
|---|---|---|---|
| 0.1 | `baseline-existing-pos-and-database` | Gunakan inventaris yang ada. Petakan skema, izin, H1, P1, S1, harga, satuan, laporan dan cetak. | Status verifikasi skema jelas, kasus POS sintetis dan rencana pemulihan dapat diulang. Tanpa perubahan perilaku aplikasi atau data. |
| 0.2 | `secure-internal-api-boundaries` | Hasil 0.1 dan tinjauan `harden-api-auth`. Lengkapi change lama bila cakupan sama. | Setiap operasi punya izin yang diuji. Publik hanya menerima kolom yang diperlukan, role asing ditolak, hak staf yang sah tetap berfungsi. |
| 0.3 | `protect-sales-history-and-integrity` | Terapkan H1 berdasarkan peta relasi dan seluruh jalur mutasi 0.1. | Cegah hapus permanen berisiko dan arahkan ke arsip lama. Enam rincian setiap baris pembelian dan penjualan, laporan, cetak ulang, pembayaran, tugas dan upah tetap utuh. |
| 1.1 | `add-mto-product-availability` | Fondasi 0 dan peta ketergantungan stok S1. | Status produk dan varian bekerja. Nilai stok lama tidak menentukan ketersediaan atau kapasitas MTO. Estimasi 2–4 hari dapat diubah. Data dan kasir lama aman. |
| 1.2 | `add-channel-pricing-and-product-units` | Baseline harga, satuan dan konversi. | Harga pcs independen, server menentukan harga, satuan tanpa konversi aman ditandai, POS khusus pelanggan tetap cocok, histori stabil. |
| 1.3 | `extend-product-catalog-management` | 1.1 dan 1.2. Perluas admin produk, kategori, foto, kanal, berat dan dimensi. | Staf bisa meninjau kesiapan jual, melihat alasan belum siap, mengatur varian dan menerbitkan pilihan produk tanpa membuka harga B2B. |
| 2.1 | `build-retail-storefront` | Produk siap pada Phase 1. | Beranda, pencarian, kategori, sortir, filter, detail, galeri, pilihan varian, harga dan estimasi responsif, rute lama terlindungi. |
| 2.2 | `add-retail-guest-cart` | 2.1 dan validasi harga. | Keranjang anonim bertahan saat reload, tombol tambah ke keranjang tersedia, perubahan item terdeteksi, tidak mencampur keranjang POS atau request lama. Tombol beli langsung menunggu checkout 3.2 sesuai keputusan pemilik. |
| 3.1 | `integrate-shipping-rates` | Data kirim Phase 1 dan estimasi kemasan. | Asal bisa dipilih, layanan SiCepat terverifikasi atau ada jalur manual, harga dan masa berlaku quote jelas. |
| 3.2 | `add-guest-checkout-and-online-orders` | 2.2, 3.1, biaya packing, kontrak promo. | Satu pesanan unik tanpa login atau minimum, kontak dan alamat tervalidasi, rincian disalin, klik ulang aman, tanpa penjualan sebelum lunas. |
| 3.3 | `secure-guest-order-tracking` | 3.2 dan mekanisme pengiriman bukti akses. | Kode saja tidak membuka detail. Izin salah, kedaluwarsa dan lintas order ditolak. Uji dengan pengirim tiruan sampai email siap. |
| 4.1 | `integrate-midtrans-snap-payments` | Total terkunci dan usaha pembayaran unik. | Sandbox membuktikan pelunasan, gagal, kedaluwarsa, retry, event ganda dan terlambat, penolakan nominal tidak sesuai dan rekonsiliasi. |
| 4.2 | `add-payment-refund-management` | 4.1 dan kebijakan pembatalan. | Permintaan WhatsApp dapat dicatat, pengembalian penuh atau sebagian sesuai izin, tidak melebihi dana yang dapat dikembalikan, perubahan dapat ditelusuri. |
| 4.3 | `add-transactional-email-outbox` | Kontrak peristiwa 3.2–4.2. Infrastruktur minimal dapat didahulukan. | Pesan sesuai status dapat diulang tanpa mengulang transaksi. Email gagal dapat dipulihkan dan akses guest dapat digunakan. |
| 5.1 | `integrate-online-sales-with-pos` | Pelunasan terverifikasi, kebijakan histori 0.3. | Satu transaksi per order lunas, snapshot dan kanal benar, tanpa piutang retail palsu. Cetak lama dan POS mandiri tetap bekerja. |
| 5.2 | `extend-mto-production-and-fulfillment` | 5.1, P1, QC dan rekonsiliasi ongkir. | Produksi manual sampai selesai tanpa tugas, setoran atau upah. Modul pengrajin lama tetap berfungsi. Rekap pcs, kesiapan fisik, paket, label, pickup, resi dan tracking berjalan. |
| 6 | `extend-channel-dashboard-and-reports` | Sumber transaksi, pembayaran, promo, kiriman dan refund stabil. | Filter kanal, harian dan bulanan WIB, terlaris, laporan pembayaran dan produksi, pengecualian serta angka gabungan dapat direkonsiliasi. |
| 8 | `add-optional-retail-customer-accounts` | Guest checkout stabil sesudah pilot. | Akun opsional, verifikasi, klaim histori, profil, alamat, wishlist, invoice, beli lagi. Guest tetap bisa memesan dan tidak dapat mengakses akun lain. |

### 14.3 Lima tambahan dari dialog [USUL]

| Kapan | Change tambahan | Hasil yang dapat diuji |
|---|---|---|
| Sesudah 1.3, sebelum 3.1 | `add-shipping-package-estimation` | Aturan packing bertingkat dan berversi, berat fisik dan volume, kemasan fleksibel dan beberapa paket. Batas jumlah diuji setelah disetujui. |
| Bersama kontrak total 3.2, sebelum 4.1 dipakai pelanggan | `add-retail-voucher-management` | Admin membuat dua jenis kode, kuota terbatas atau tanpa batas. Diskon konsisten sampai pembayaran dan kuota pulih sesuai status. |
| Sesudah quote dan rancangan paket, sebelum 5.2 selesai | `add-shipping-cost-reconciliation` | Catat tarif, ongkir aktual, selisih, surplus, toleransi dan persetujuan manual. Pisahkan promo. |
| Sesudah 4.1, 4.2 dan keputusan toleransi | `add-shipping-surcharge-payment` | Jika kebijakan disahkan, satu koreksi hanya dapat dilunasi satu kali. Tidak ada transaksi barang atau antrean produksi kedua. |
| Kumpulkan bukti mulai pilot, aktifkan setelah evaluasi | `add-adaptive-shipping-estimation` | Estimasi kandidat dibandingkan dengan aturan lama pada data yang layak. Perubahan dibatasi, dapat dibatalkan dan tidak mengubah tagihan lama. |

Pemisahan domain dapat dijadikan change opsional setelah manfaat operasional jelas dan pengujian sesi, cookie, printer serta PWA lintas origin tersedia. Integrasi pickup otomatis juga dapat dipisah jika provider belum mendukung kebutuhan toko.

### 14.4 Urutan peninjauan dan peluncuran [USUL]

1. **Awal Phase 0.** Pemilik mengarahkan penyusunan proposal 0.1 dengan ruang lingkup sempit. Gunakan keputusan terbaru bagian 1.1 dan pertahankan urutan roadmap.
2. **Phase 0.** Hasil akhirnya berupa baseline yang dapat diulang, batas akses internal yang teruji, dan perlindungan histori. Periksa kembali ketentuan [AGENTS.md](AGENTS.md) dan panduan lokal versi Next.js sebelum pengodean di masa mendatang. Pisahkan perbaikan keamanan dari perubahan dagang.
3. **Phase 1–2.** Siapkan data produk pilihan dan antarmuka tanpa membuka checkout berbayar. Jalankan regresi kasir pada setiap perubahan. Jangan otomatis menayangkan semua master grosir.
4. **Phase 3–4.** Uji checkout, pengiriman, voucher, tracking, pembayaran, pembatalan dan email dalam lingkungan uji. Gunakan adapter tiruan bila kontrak eksternal belum siap. Lulus simulasi belum menjadi izin menerima dana nyata.
5. **Phase 5–6.** Uji dari order hingga pengiriman, laporan, cetak dan pemulihan kegagalan bersama staf. Bandingkan dengan kontrol manual, termasuk penerimaan dana dan regresi modul upah lama bila digunakan.
6. **Phase 7 — pilot terbatas.** Setelah ada persetujuan rilis terpisah, mulai dari sedikit produk dengan harga dan ukurannya lengkap. Pembatasan ada pada kesiapan katalog. Pembeli tetap dapat membeli mulai satu pcs dan tidak diwajibkan meminta persetujuan karena jumlah. Pantau tiap order, selisih ongkir, beban pengrajin, keterlambatan, keberhasilan email, pembatalan dan keluhan. Hentikan penerimaan baru bila integritas data atau dana terganggu. Luaskan katalog setelah rekonsiliasi dan operasi stabil.
7. **Phase 8 dan penyelesaian.** Tambahkan akun opsional bila diprioritaskan, evaluasi otomatisasi dengan data pilot, tinjau subdomain, lengkapi panduan staf, dokumentasi dukungan, bukti pengujian dan daftar risiko tersisa. Sinkronkan atau arsipkan spesifikasi hanya sesudah perubahan terkait benar-benar selesai dan ditinjau.

Setiap proposal perlu tujuan, hal di luar lingkup, hubungan ke change aktif, skenario normal dan gagal, dampak data, batas akses, kebijakan kompatibilitas, tugas kecil, bukti penerimaan serta cara kembali. [Desain Phase 0.2](openspec/changes/archive/2026-12-28-secure-internal-api-boundaries/design.md) mendokumentasikan hak akses Admin, batas data Tamu dan verifikasi nomor untuk pesanan manual yang telah diterapkan pada fase tersebut.

## 15. Pengujian, rilis, dan pemulihan

### 15.1 Batas bukti dan cara menguji

**[OBSERVASI]** Hasil 21 pengujian perhitungan pada [skrip lokal](scripts/uji-perhitungan.mts) merupakan catatan eksplorasi. Cakupannya terbatas pada rumus yang diuji, termasuk perhitungan uang dan waktu. Tidak ada klaim bahwa alur di bawah pernah dijalankan secara menyeluruh. Pembuatan dokumen ini tidak menguji pembayaran nyata, mengirim email pelanggan, membuat kiriman, atau menjalankan uji perubahan database.

**[USUL]** Siapkan data sintetis dan contoh dokumen yang disamarkan. Bandingkan hasil sebelum dan sesudah dengan input sama. Uji unit untuk rumus, integrasi dengan DB uji terisolasi untuk relasi dan konkurensi, pengujian kontrak untuk provider, serta pengujian browser dan operasional untuk alur staf. Simpan bukti lulus, gagal, tertunda dan alasan penundaan per change.

### 15.2 Kasus pembanding POS [USUL]

| ID | Skenario | Hasil wajib |
|---|---|---|
| POS-01 | Cari produk lama dengan nama dan barcode, pilih varian | Produk, foto, harga dan satuan sesuai perilaku lama. |
| POS-02 | Transaksi gross, setengah gross, lusin dan pcs | Harga, pembulatan, kuantitas dan subtotal cocok dengan baseline. |
| POS-03 | Varian dengan dan tanpa harga pengganti, harga khusus pelanggan dan koreksi manual | Prioritas konsisten, tidak ada penambahan harga ganda. |
| POS-04 | Barang sama dengan dua label, Mode Aneka dan pemuatan ulang cart | Baris tidak tercampur, pemulihan mengikuti pengguna dan ruang cart. |
| POS-05 | Simpan transaksi tunai, transfer, belum lunas dan sebagian sesuai dukungan lama | Nominal, saldo, status dan laporan cocok. |
| POS-06 | Cicilan, pelunasan massal, koreksi pembayaran dan batas hari WIB | Pembayaran teralokasi benar, tidak muncul penerimaan ganda. |
| POS-07 | Buat, lacak, revisi, terima dan tolak permintaan lama | Tidak kehilangan histori, tidak menjadi dua transaksi, batas data publik dipenuhi. |
| POS-08 | Bandingkan nota, laporan dan rincian lama saat arsip, pulihkan dan percobaan hapus berisiko pada data uji terisolasi | Target H1 untuk 0.3 mencakup penolakan sebelum mutasi, arahan arsip serta nama, variasi, harga, jumlah, satuan dan subtotal tetap identik. Phase 0.1 hanya mendokumentasikan kasus dan risiko. |
| POS-09 | Bagi tugas, setor sebagian, tarif cadangan, penerima ketua, tarik dan koreksi upah | Jumlah, hak upah, saldo dan pengeluaran selaras. |
| POS-10 | Cetak A4, termal 58 mm, surat jalan, label, unduh dan cetak ulang | Format, ukuran, batas baris, nomor, nilai, urutan dan label sesuai contoh yang disetujui pemilik. |

### 15.3 MTO dan storefront [USUL]

| ID | Skenario | Hasil wajib |
|---|---|---|
| MTO-01 | Produk MTO yang sama dengan nilai lama `99999`, nol atau tidak diisi pada alur yang mendukung | Ketersediaan dan estimasi mengikuti pengaturan manual, tanpa inferensi kapasitas atau kehilangan data lama. |
| MTO-02 | Produk disembunyikan, dihentikan sementara atau pre-order | Visibilitas dan kemampuan beli sesuai kebijakan sampai validasi akhir. |
| MTO-03 | Varian tidak tersedia tetapi varian lain aktif | Hanya kombinasi sah dapat ditagihkan. |
| MTO-04 | Produk POS saja, retail saja, dua kanal, harga retail kosong atau tidak sah | Kanal dan harga sesuai. Tidak ada harga grosir dalam respons retail. |
| MTO-05 | Coba 1, 12, 13, 24, 25 dan jumlah besar yang valid | Tidak ada minimum belanja, perubahan otomatis ke harga grosir atau review karena melewati contoh ambang. |
| MTO-06 | Default 2–4 hari, waktu per produk, akhir pekan dan bahan terhambat | Janji produksi terpisah dari perjalanan, pengecualian dapat dijelaskan. |
| MTO-07 | Beberapa varian dan durasi berbeda, beli langsung dan reload | Isi cart tetap tepat, estimasi gabungan konsisten dengan aturan akhir. |
| MTO-08 | Harga atau status berubah saat checkout | Server meminta peninjauan ulang sebelum tagihan. Tagihan lama tidak diedit diam-diam. |
| MTO-09 | Bahan habis setelah lunas | Opsi revisi, tunggu atau pembatalan tercatat, dana dan histori tidak hilang. |
| MTO-10 | Tiga order Tulip Pink, produksi parsial dan perbaikan | Rekap 23 pcs dapat ditelusuri dan siap kirim tidak muncul terlalu dini. |
| MTO-11 | Seluruh produksi manual atau sebagian tercatat | Packing, kirim dan selesai dapat berjalan tanpa penugasan atau upah wajib. Tidak muncul catatan fiktif maupun hitungan ganda. |

### 15.4 Pembayaran dan konsistensi [USUL]

| ID | Skenario | Hasil wajib |
|---|---|---|
| PAY-01 | Dua klik buat pesanan atau koneksi terputus | Satu order untuk maksud checkout yang sama. |
| PAY-02 | Gateway lambat setelah menerima permintaan | Cari status referensi yang sama, hindari pembuatan tagihan kedua tanpa kepastian. |
| PAY-03 | Browser menampilkan sukses tanpa verifikasi server | Order belum ditandai lunas. |
| PAY-04 | Identitas, nominal atau validitas pemberitahuan tidak cocok | Tidak ada pelunasan otomatis. Ada penanganan pengecualian. |
| PAY-05 | Pelunasan sah, halaman pelanggan sudah ditutup | Status, satu penjualan, kebutuhan produksi dan pesan terjadwal tercatat. |
| PAY-06 | Notifikasi sukses berulang atau diproses bersamaan | Semua efek bisnis tetap terjadi sekali. |
| PAY-07 | Pending atau gagal terlambat setelah lunas | Tidak menurunkan status secara otomatis. Pemeriksaan status resmi bila berselisih. |
| PAY-08 | Kedaluwarsa lalu bayar ulang | Percobaan berbeda pada order yang benar. Validasi harga, ongkir dan voucher bila masa berlaku telah lewat. |
| PAY-09 | Pembayaran lama terlambat masuk atau dua dana benar-benar diterima | Tandai untuk rekonsiliasi dan penanganan kelebihan. Tidak menggandakan penjualan. |
| PAY-10 | Pembatalan, refund sebagian, lalu sisa dan notifikasi berulang | Jumlah benar, audit tersedia, refund tidak melampaui dana sah. |
| PAY-11 | Email gagal, pekerjaan latar terhenti atau proses berhenti sesudah pembayaran | Dana tetap tercatat, pekerjaan dapat dilanjutkan tanpa penjualan ulang. |
| PAY-12 | Tagihan tambahan ongkir dan pembayarannya diulang | Koreksi dibayar sekali, tanpa perubahan barang, upah, produksi atau penjualan kedua. |

### 15.5 Pengujian lintas modul [USUL]

- **Ongkir dan kemasan.** Uji berat nyata dominan, volume dominan, nilai tepat di batas pembulatan, kemasan plastik, kardus potong atau utuh, dua plastik besar, tiap batas tingkat packing, data belum diukur, rute tidak tersedia, pergantian asal, quote kedaluwarsa dan penyedia gagal. Cocokkan biaya per paket dengan nilai final kurir.
- **Selisih.** Uji surplus, nol, kurang Rp4.999, Rp5.000 dan Rp5.001, termasuk kombinasi voucher. Kasus yang belum diputuskan harus masuk tinjauan, tanpa penagihan sepihak. Uji pembatalan tagihan tambahan, koreksi biaya dan refund.
- **Voucher.** Kode salah, nonaktif, habis, tanpa batas, dua pelanggan memperebutkan satu kuota, klik berulang, retry, bayar terlambat, pembatalan, lebih besar dari subtotal atau ongkir, dan potongan yang tidak menyentuh packing. Uji kelayakan nilai akhir terhadap batas provider sebelum membuat tagihan.
- **Privasi.** Periksa semua metode bagian 17 dengan akses yang diizinkan dan ditolak, sesi berakhir, objek milik pihak lain, tautan lama, unduhan, gambar, cache offline, pergantian pengguna dan pengiriman ulang verifikasi. Pastikan tidak ada data internal pada HTML, respons API atau pesan kesalahan publik.
- **Perangkat.** Android 360 px dan 390–412 px, Safari iPhone, tablet 768–1024 px, laptop 1280–1366 px, desktop 1440–1920 px. Uji sentuh, keyboard, kontras, ukuran teks, modal, scroll, kamera, koneksi lambat, perpindahan aplikasi pembayaran, cetak fisik dan pemasangan PWA. Jangan menyimpulkan printer bekerja hanya dari pratinjau PDF.
- **Operasi.** Simulasikan pengrajin terlambat, stok barang jadi sebagian, pickup gagal, pengiriman retur, paket hilang, admin mengubah status bersamaan dan order melintasi tengah malam WIB. Telusuri angka laporan per order sampai setoran, pembayaran, biaya dan refund.

### 15.6 Strategi rilis dan pemulihan [USUL]

Calon sakelar fitur server, awalnya nonaktif untuk fitur baru, meliputi `RETAIL_CATALOG_ENABLED`, `RETAIL_CART_ENABLED`, `RETAIL_CHECKOUT_ENABLED`, `MIDTRANS_ENABLED`, `SHIPPING_ENABLED`, `TRANSACTIONAL_EMAIL_ENABLED`, `ONLINE_PRODUCTION_ENABLED` dan `CUSTOMER_ACCOUNT_ENABLED`. Pisahkan juga akses promo baru, tagihan tambahan dan penerapan hasil estimasi adaptif bila perlu. Nama tersebut merupakan konsep desain, tidak menunjukkan konfigurasi saat ini.

1. Sebelum perubahan data yang diotorisasi kelak, bandingkan skema, buat cadangan yang dapat dipulihkan dan uji pemulihan di lingkungan terisolasi. Tetapkan hitungan kontrol dan transaksi pembanding yang disamarkan.
2. Tambah struktur yang kompatibel dengan aplikasi lama, pertahankan kolom dan perilaku sebelumnya. Isi data lama secara terukur dan dapat diulang setelah aturan pemetaan disetujui. Verifikasi relasi, total dan histori sebelum beralih membaca data baru.
3. Buka fungsi secara bertahap. Pantau kegagalan POS, durasi checkout, status pembayaran tidak sinkron, antrean email, kuota tertahan, keterlambatan produksi, selisih ongkir dan ketidakcocokan laporan. Tetapkan petugas tindak lanjut dan ambang penghentian sebelum pilot.
4. Bila ada masalah, tutup penerimaan order atau pembuatan tagihan baru yang terdampak. Selesaikan kewajiban lama melalui penerima notifikasi, rekonsiliasi, tracking, refund dan antrean kerja yang tetap aktif atau prosedur manual tercatat. Hindari menutup akses pelanggan ke pesanan yang sudah dibayar.
5. Kembalikan versi aplikasi yang kompatibel bila diperlukan, lalu cocokkan setiap order sejak titik gangguan dengan provider dan transaksi lokal. Jangan mereset database atau memulihkan cadangan lama secara membabi buta karena transaksi yang lebih baru bisa hilang. Buka lagi setelah akar masalah dan selisih teratasi.

## 16. Keputusan terbuka dan bahan tinjauan

### 16.1 Pertanyaan yang belum memiliki jawaban bisnis cukup [TERBUKA]

Daftar ini menggabungkan pertanyaan lama yang tersisa dan pertanyaan lanjutan dari analisis teknis. Tidak semuanya perlu dijawab sebelum mendokumentasikan baseline Phase 0.

| Waktu keputusan | Pertanyaan untuk ditinjau | Alasan |
|---|---|---|
| Phase 0 | Apa saja tindakan yang memang dibolehkan untuk Tamu internal, Admin dan kasir? Siapa yang boleh mengarsipkan master, mengoreksi transaksi dan melihat harga khusus? | Memperketat akses tanpa menghambat tugas sah. |
| Phase 0 | Dokumen dan alur mana yang dipakai di toko hari ini? Apakah ada format resi, nota atau surat jalan tambahan di luar repository? | Memilih contoh pembanding dan menghindari perubahan cetak yang tidak disengaja. |
| Phase 1 | Produk dan varian mana yang akan dijual dulu, siapa yang memasukkan harga retail, dan apakah suatu saat ada paket retail selain pcs? | Menentukan kesiapan jual per kanal. |
| Phase 1 | Apakah harga retail varian mengikuti produk secara default? Apakah harga grosir per lusin kelak boleh diatur terpisah dari rumus POS sekarang? | Mencegah perubahan harga negosiasi dan salah tafsir contoh Tulip. |
| Phase 1 | Kapan hari pertama 2–4 hari mulai dihitung, apakah ada jam batas, dan bagaimana menghitung keranjang campuran? | Menampilkan tanggal janji yang konsisten. |
| Phase 2 | Di mana alur permintaan WhatsApp dan tracking TRX lama tetap dapat ditemukan? | Menghindari pelanggan mencampur permintaan penawaran dengan order yang harus dibayar. |
| Phase 3 | Di setiap berapa pcs tarif packing naik? Rp10.000 maksimum per order atau per paket? Apakah jenis barang ikut menentukan? | Rentang minimum dan maksimum saja belum cukup untuk rumus checkout. |
| Phase 3 | Apakah kekurangan tepat Rp5.000 ditanggung? Jika kurang Rp8.000, apakah menagih Rp8.000 penuh atau hanya Rp3.000? Bagaimana jika pelanggan menolak, tidak merespons atau paket sudah dijemput? | Menentukan persetujuan, batas waktu, pembebasan, pembatalan dan komunikasi sebelum tagihan koreksi. |
| Phase 3 | Siapa memilih asal kirim dan kapan boleh berubah? Apakah kirim sebagian diperbolehkan? Apa tindakan jika layanan tidak tersedia? | Menentukan cara mengunci ongkir dan janji pengiriman. |
| Phase 3 | Kode voucher diketik saja atau juga ditampilkan? Berapa kode per checkout, apakah ada batas per pembeli, masa berlaku, minimum promo dan pengembalian kuota setelah refund? | Mengatur kuota dan biaya promo tanpa menambahkan jenis diskon baru. |
| Phase 4 | Metode selain QRIS, lama waktu bayar, nilai minimum dari provider, biaya layanan, dan prosedur kelebihan bayar? | Menjamin order kecil tetap dapat dibayar dan biaya dicatat benar. |
| Phase 4 | Pada tahap mana pembatalan diizinkan? Siapa menyetujui, bagian biaya mana dikembalikan, dan bagaimana menghadapi kekurangan bahan atau barang sudah jadi? | Saluran WhatsApp tidak menetapkan kebijakan refund. |
| Phase 5 | Apakah satu antrean lintas kanal, bagaimana prioritas, siapa menetapkan tugas, kapan QC dinilai, dan apakah tenggat penugasan lama tiga hari perlu diubah? | Mencegah janji waktu dan beban produksi bertentangan. |
| Phase 6 | Apa definisi omzet, laba, pendapatan packing, subsidi silang dan tanggal pengakuan? Bagaimana transaksi manual lama dikelompokkan? | Menetapkan angka resmi dan rekonsiliasi gabungan. |
| Phase 7–8 | Kapan pilot dianggap berhasil, siapa yang menangani pengecualian, kapan akun opsional dan subdomain diperlukan? | Menentukan perluasan yang sesuai kondisi toko. |

### 16.2 Rekomendasi yang memerlukan konfirmasi [USUL] [TERBUKA]

| Usulan Codex | Mengapa disarankan | Bukti atau persetujuan sebelum dipakai |
|---|---|---|
| Mulai dari 0.1 dan manfaatkan change keamanan aktif | Menjaga kasir yang sudah digunakan dan menghindari kerja ganda | Tinjauan ruang lingkup dan daftar regresi. |
| Satu aplikasi modular, rute dahulu, subdomain kemudian | Lebih sedikit perubahan login, perangkat dan deployment di awal | Uji kebutuhan isolasi, navigasi dan izin staf. |
| Publikasi selektif dan harga retail terpisah | Data stok, ukuran dan harga tidak selalu siap bersamaan | Daftar produk awal dengan harga, foto, ketersediaan dan pengukuran. |
| Tanggal produksi dihitung dari pembayaran terverifikasi dan durasi terlama untuk kirim bersama | Pelanggan mendapat satu janji yang bisa dijelaskan | Persetujuan perhitungan WIB, cut-off, revisi dan hari pengecualian. |
| Midtrans Snap, evaluasi Biteship dan alternatif, Resend | Memenuhi kebutuhan pembayaran, penjemputan dan email dengan modul terpisah | Cek akun, biaya, metode, cakupan, masa aktif, sandbox dan bukti kirim. |
| Packing per order, satu voucher aktif dan verifikasi kekurangan oleh admin | Mudah dipahami dan menghindari tambahan tidak sah | Kebijakan final dan teks checkout yang disetujui. |
| Uji estimator baru tanpa memengaruhi pelanggan dahulu | Mencegah tarif memburuk saat data masih sedikit | Cukup sampel yang benar, ukuran keberhasilan, batas perubahan dan cara kembali. |
| Satu transaksi setelah lunas, satu sumber baris produksi, pendapatan barang dipisah | Memungkinkan audit dari uang masuk ke order, produksi dan laporan | Uji order sintetis, definisi laporan dan persetujuan alur operasional. |

### 16.3 Verifikasi teknis yang tertunda [TERBUKA]

- Bandingkan skema dan migrasi aktual dengan repository melalui akses baca yang sah. Periksa tipe, batas unik, indeks, foreign key, aturan hapus, izin, konfigurasi koneksi dan perbedaan data lama. Status saat ini tetap **belum terverifikasi**.
- Pastikan aturan proteksi yang mungkin ada di luar handler lokal, cakupan penyimpanan gambar dan dokumen, batas serverless, jadwal pekerjaan dan versi yang terpasang pada deployment.
- Verifikasi integrasi dengan akun yang benar-benar akan digunakan, termasuk layanan SiCepat untuk dua asal, berat volume, pembulatan, pickup, label, resi, pembatalan, biaya akhir, refund tiap metode pembayaran dan domain pengirim email.
- Lengkapi data ukur produk, varian serta contoh paket sebelum mengandalkan kalkulasi otomatis. Periksa regresi fitur upah lama dengan contoh sintetis dan uji hasil cetak fisik. Upah retail tetap ditunda.
- Jika salinan percakapan awal lengkap tersedia kemudian, cocokkan kembali pilihan D01–D18, khususnya referensi jawaban pendek. Jika ada perbedaan, utamakan koreksi eksplisit terbaru pemilik dan simpan alasan perubahan.

## 17. Indeks API dan sumber

### 17.1 Inventaris lokal [KODE]

Daftar ini menunjukkan ekspor metode HTTP pada 40 berkas `route.ts`. Klik rute untuk membuka handler. Bentuk `[id]` adalah parameter dinamis. Keberadaan handler tidak menyatakan bahwa aksesnya publik atau bahwa setiap operasi sudah aman. Periksa cabang berdasarkan parameter, status, sesi dan izin pada file terkait.

| Rute | Metode eksplisit |
|---|---|
| [`/api/akun`](<app/(backend)/api/akun/route.ts>) | GET, POST, PATCH, DELETE |
| [`/api/cart`](<app/(backend)/api/cart/route.ts>) | GET, PUT, DELETE |
| [`/api/dashboard`](<app/(backend)/api/dashboard/route.ts>) | GET |
| [`/api/harga-pelanggan`](<app/(backend)/api/harga-pelanggan/route.ts>) | GET, POST, DELETE |
| [`/api/kelompok`](<app/(backend)/api/kelompok/route.ts>) | GET, POST, PATCH, DELETE |
| [`/api/kode-pelanggan`](<app/(backend)/api/kode-pelanggan/route.ts>) | GET |
| [`/api/laba-rugi`](<app/(backend)/api/laba-rugi/route.ts>) | GET |
| [`/api/laporan`](<app/(backend)/api/laporan/route.ts>) | GET |
| [`/api/log-aktivitas`](<app/(backend)/api/log-aktivitas/route.ts>) | GET, DELETE |
| [`/api/login`](<app/(backend)/api/login/route.ts>) | POST, DELETE |
| [`/api/notifikasi`](<app/(backend)/api/notifikasi/route.ts>) | GET, POST, PATCH, DELETE |
| [`/api/packing`](<app/(backend)/api/packing/route.ts>) | GET, PATCH |
| [`/api/papan-tugas`](<app/(backend)/api/papan-tugas/route.ts>) | GET |
| [`/api/pelanggan`](<app/(backend)/api/pelanggan/route.ts>) | GET, POST, PATCH, DELETE |
| [`/api/pembayaran/[id]`](<app/(backend)/api/pembayaran/[id]/route.ts>) | DELETE |
| [`/api/pembayaran`](<app/(backend)/api/pembayaran/route.ts>) | GET, POST |
| [`/api/penarikan/[id]`](<app/(backend)/api/penarikan/[id]/route.ts>) | DELETE |
| [`/api/penarikan`](<app/(backend)/api/penarikan/route.ts>) | GET, POST |
| [`/api/pengaturan`](<app/(backend)/api/pengaturan/route.ts>) | GET, POST |
| [`/api/pengeluaran/[id]`](<app/(backend)/api/pengeluaran/[id]/route.ts>) | PATCH, DELETE |
| [`/api/pengeluaran`](<app/(backend)/api/pengeluaran/route.ts>) | GET, POST |
| [`/api/pengrajin/[id]`](<app/(backend)/api/pengrajin/[id]/route.ts>) | GET, PATCH, DELETE |
| [`/api/pengrajin/[id]/tarif`](<app/(backend)/api/pengrajin/[id]/tarif/route.ts>) | GET, PUT, DELETE |
| [`/api/pengrajin`](<app/(backend)/api/pengrajin/route.ts>) | GET, POST |
| [`/api/penugasan/[id]`](<app/(backend)/api/penugasan/[id]/route.ts>) | PATCH, DELETE |
| [`/api/penugasan`](<app/(backend)/api/penugasan/route.ts>) | POST, GET |
| [`/api/piutang/lunas-massal`](<app/(backend)/api/piutang/lunas-massal/route.ts>) | POST |
| [`/api/piutang`](<app/(backend)/api/piutang/route.ts>) | GET |
| [`/api/produk/[id]`](<app/(backend)/api/produk/[id]/route.ts>) | DELETE |
| [`/api/produk/[id]/variants`](<app/(backend)/api/produk/[id]/variants/route.ts>) | GET, POST, PATCH, DELETE |
| [`/api/produk`](<app/(backend)/api/produk/route.ts>) | GET, POST, PATCH, DELETE |
| [`/api/request-pesanan`](<app/(backend)/api/request-pesanan/route.ts>) | GET, POST, PUT, PATCH |
| [`/api/setoran/[id]`](<app/(backend)/api/setoran/[id]/route.ts>) | DELETE |
| [`/api/setoran`](<app/(backend)/api/setoran/route.ts>) | POST |
| [`/api/status-pesanan`](<app/(backend)/api/status-pesanan/route.ts>) | GET, PATCH |
| [`/api/transaksi/bulk-delete`](<app/(backend)/api/transaksi/bulk-delete/route.ts>) | POST |
| [`/api/transaksi`](<app/(backend)/api/transaksi/route.ts>) | GET, POST, PATCH, DELETE |
| [`/api/upah`](<app/(backend)/api/upah/route.ts>) | GET |
| [`/api/upload/produk`](<app/(backend)/api/upload/produk/route.ts>) | POST |
| [`/api/upload/struk`](<app/(backend)/api/upload/struk/route.ts>) | POST |

**Inventaris saat eksplorasi.** 28 GET + 21 POST + 13 PATCH + 19 DELETE + 3 PUT = **84 operasi**. Phase 1.2 menambahkan tiga operasi khusus Owner pada dua berkas, sehingga [matriks akses](scripts/uji-akses.cjs) mencakup **87 operasi**. GET dan PUT di [harga retail](<app/(backend)/api/produk/[id]/harga-retail/route.ts>) membaca dan menyimpan aturan. POST [pratinjau](<app/(backend)/api/produk/[id]/harga-retail/pratinjau/route.ts>) menghitung nominal di server. Rute retail publik pada bagian 12 masih berupa usulan.

### 17.2 Cara menelusuri sumber

| Pertanyaan tinjauan | Titik awal |
|---|---|
| Apa yang sebenarnya diminta? | Brief awal `Teks tempel.txt` dalam sesi dan jawaban pemilik. Lihat bagian 1–2 untuk catatan keputusan, perubahan arah dan batas rekonstruksi. Lampiran percakapan tidak disalin ke repository. |
| Apa yang berjalan dalam source? | [Manifest paket](package.json), [konfigurasi deployment](vercel.json), [skema Prisma](prisma/schema.prisma), [halaman aplikasi](app/), [pustaka](lib/), bagian 3–5 dan indeks 17.1. |
| Apa yang sudah disepakati untuk pelanggan? | Penanda [KEBUTUHAN], [PEMILIK] dan [DISEPAKATI] di bagian 1–11. Periksa juga [TERBUKA] agar contoh tidak berubah menjadi persyaratan. |
| Bagaimana rancangan teknis dan risikonya? | Bagian 12–13. Referensi layanan eksternal dicantumkan dekat pembahasan pada bagian 8, 9, 12 dan 13. Harga, fitur paket dan syarat provider harus diperiksa kembali ketika memilih layanan. |
| Pekerjaan mana yang sudah ada? | [Direktori OpenSpec](openspec/changes/), tabel 14.1 serta daftar tugas masing-masing. Bandingkan dengan kode dan hasil uji. |
| Apa yang perlu diputuskan sebelum tiap tahap? | Bagian 14–16, terutama syarat penerimaan, risiko keuangan dan pertanyaan yang belum terjawab. |

**Posisi akhir tinjauan.** Uraian eksplorasi merekam keadaan awal. Gunakan [spesifikasi akses API](openspec/specs/internal-api-boundaries/spec.md), [spesifikasi keutuhan histori](openspec/specs/sales-history-integrity/spec.md) dan [spesifikasi MTO](openspec/specs/mto-product-availability/spec.md) sebagai acuan terbaru. [Arsip 0.3](openspec/changes/archive/2026-12-28-protect-sales-history-and-integrity/verifikasi.md) mencatat hasil uji, urutan perubahan skema dan prosedur pemulihan. Nama saat transisi hanya nilai cadangan bila nama lama tidak terbukti. Gunakan fitur arsip untuk produk yang berhenti diproduksi.

**Kelanjutan lokal dan Cloud.** Mulai dari cabang `codex/phase-0-3-histori` dan periksa commit terbaru sebelum bekerja. [Arsip 1.1](openspec/changes/archive/2026-12-28-add-mto-product-availability/design.md) dan [hasil pengujian](openspec/changes/archive/2026-12-28-add-mto-product-availability/verifikasi.md) mendokumentasikan implementasi MTO pada `b47f034`. Lihat [desain 1.2](openspec/changes/archive/2026-12-28-add-channel-pricing-and-product-units/design.md), [skenario harga dan satuan](openspec/changes/archive/2026-12-28-add-channel-pricing-and-product-units/specs/channel-pricing-and-product-units/spec.md), [20 tugas](openspec/changes/archive/2026-12-28-add-channel-pricing-and-product-units/tasks.md) dan [bukti uji 1.2](openspec/changes/archive/2026-12-28-add-channel-pricing-and-product-units/verifikasi.md). Arsip Phase 1.3 memuat [proposal Phase 1.3](openspec/changes/archive/2026-12-28-extend-product-catalog-management/proposal.md), [desain](openspec/changes/archive/2026-12-28-extend-product-catalog-management/design.md), [skenario](openspec/changes/archive/2026-12-28-extend-product-catalog-management/specs/retail-product-catalog/spec.md) dan [20 tugas](openspec/changes/archive/2026-12-28-extend-product-catalog-management/tasks.md).

**[KODE] Phase 1.2.** Di halaman Produk, Owner membuka tombol **Harga retail** untuk mengelola harga retail per pcs dan memilih apakah varian mengikuti harga produk. Varian baru tanpa aturan harga belum siap untuk retail. Satuan yang tidak dikenali perlu diperiksa. Harga contoh tetap data simulasi. Pengisian harga tidak menerbitkan produk. Pemilihan kanal dan publikasi mengikuti Phase 1.3. Faktor pcs per satuan pesan disimpan pada penjualan baru bila satuannya diketahui. Baris lama tanpa bukti tetap kosong. Prioritas harga khusus POS, pembulatan grosir dan harga akhir yang dikonfirmasi staf pada request manual tetap berlaku.

**[KODE] Perilaku setelah Apply 1.1.** Produk lama tetap dalam mode LEGACY sampai Owner memilih MTO dan statusnya. Produksi MTO memakai 2–4 hari kalender secara bawaan. Owner dapat mengatur toko, produk dan varian. Dalam satu pengiriman, sistem mengambil batas bawah terbesar dan batas atas terbesar untuk produksi paralel. Perubahan status atau estimasi sebelum penerimaan perlu ditinjau ulang. Jumlah pesanan tidak mengubah harga atau estimasi secara otomatis. Konfigurasi ini menerapkan S1 dengan tetap menjaga H1 dan P1. Penerapan skema produksi, rilis aplikasi dan aktivasi produk memerlukan keputusan tersendiri.

**[USUL] Phase 1.3.** Produk lama tetap tersedia di POS dan tidak langsung diterbitkan ke retail. Kategori katalog terpisah dari kelompok pengrajin. Owner mengisi foto, deskripsi, harga, berat serta dimensi nyata sebelum menerbitkan pilihan produk. Foto lama, histori, arsip dan pemesanan manual tetap dilindungi. Kesiapan pengiriman menggunakan hasil ukur yang belum tersedia saat diskusi, sehingga tidak ada angka contoh yang ditetapkan sebagai data toko.

**[KODE] Apply Phase 1.3 pada cabang pengembangan.** Usulan di atas sudah diwujudkan pada source cabang `codex/phase-0-3-histori` melalui [skema Prisma](prisma/schema.prisma), [SQL aditif](prisma/scripts/katalog-retail.sql), [aturan kesiapan](lib/katalogRetail.ts), [pengelolaan kategori](<app/(backend)/api/kategori-katalog/route.ts>), [pengelolaan katalog per produk](<app/(backend)/api/produk/[id]/katalog/route.ts>), [keluaran retail publik](<app/(backend)/api/katalog-retail/route.ts>) dan [kontrol Owner](components/KatalogProduk.tsx) di halaman Produk. Kategori ini berbeda dari kelompok pengrajin. Produk lama mempunyai POS aktif, retail mati, semua ukuran kosong dan varian belum terbit. Berat disimpan dalam gram bulat; panjang, lebar dan tinggi dalam milimeter bulat per pcs. Form Owner menerima cm sampai satu angka desimal. Varian mewarisi keempat ukuran induk bila seluruh ukuran varian kosong. Tidak ada angka ukur yang dibuat otomatis.

**[KODE] Publikasi dan batasnya.** Owner mengisi kategori, slug, deskripsi, foto, ukuran serta aturan harga retail sebelum menerbitkan produk atau varian. Pemeriksaan kesiapan memberi alasan per pilihan. Slug produk yang pernah terbit dikunci. Perubahan harga, foto, ukuran, status MTO, kategori atau arsip dihitung ulang pada setiap pembacaan katalog retail. Status sementara tidak tersedia boleh tampil tetapi tidak dapat dipesan. Katalog retail publik memakai kolom terbatas tanpa harga grosir, stok angka, patokan pelanggan maupun tarif pengrajin. Katalog permintaan manual lama dan Tamu tetap memakai jalur sendiri. Produk dengan POS mati tidak dapat dipilih untuk penjualan baru, tetapi cart lama ditandai usang dan nota lama tetap dapat dibaca serta dikoreksi dengan baris yang dipertahankan. Phase 1.3 belum menambah checkout berbayar, penghitungan paket atau ongkir.

**[UJI] Batas status 1.3.** [Bukti verifikasi](openspec/changes/archive/2026-12-28-extend-product-catalog-management/verifikasi.md) mencakup migrasi dua kali, pengujian PostgreSQL sementara, matriks akses, browser Chromium desktop serta viewport ponsel, dokumen cetak dan pemulihan T0. Pengujian ini belum berarti skema produksi telah diterapkan atau foto, berat dan dimensi toko sudah diisi. Rilis produksi serta aktivasi produk tetap langkah berikutnya yang terpisah. Inventaris API setelah Phase 1.3 berjumlah 94 operasi, termasuk satu GET publik baru dan enam operasi Owner baru. Angka 87 pada bagian 17.1 adalah pembanding sesudah Phase 1.2.

**[KODE] Apply Phase 2.1 selesai pada lingkungan uji.** [Proposal etalase retail](openspec/changes/archive/2026-12-29-build-retail-storefront/proposal.md), [persyaratan](openspec/changes/archive/2026-12-29-build-retail-storefront/specs/retail-storefront/spec.md), [desain](openspec/changes/archive/2026-12-29-build-retail-storefront/design.md), [daftar tugas](openspec/changes/archive/2026-12-29-build-retail-storefront/tasks.md), dan [hasil verifikasi](openspec/changes/archive/2026-12-29-build-retail-storefront/verifikasi.md) mendasari etalase `/toko` serta detail `/toko/p/[slug]` pada cabang pengembangan. Katalog permintaan manual tetap berada di `/`; checkout retail belum termasuk fase ini. Dengan persetujuan khusus pemilik, migrasi skema prasyarat Phase 0.3–1.3 telah dicadangkan, diuji pada salinan, lalu diterapkan pada database Supabase yang dikonfigurasi `.env`. API retail aktif masih mengembalikan daftar kosong; tidak ada produk yang otomatis diterbitkan. Empat tugas browser yang semula ditunda kemudian diuji dengan Chrome desktop/ponsel dan fixture retail pada PostgreSQL sementara; keseluruhan Phase 2.1 kini 14/14 tugas. Pengukuran, harga, kategori, foto, dan keputusan penerbitan produk nyata masih diperlukan sebelum tampilan produk resmi dapat diperiksa. Aplikasi tersedia di Preview, belum dirilis ke domain produksi.

**[PEMILIK] Preview dan cakupan produk.** Pemilik menginginkan seluruh produk lama yang layak untuk retail masuk katalog pada waktunya, dengan berat dan dimensi yang dapat disunting per produk atau varian. Pemilik memilih agar `/toko` tetap hanya menampilkan produk siap terbit, sementara data nyata diisi kemudian. Cabang `codex/phase-0-3-histori` telah didorong ke GitHub dan Vercel membuat Preview terlindungi Vercel Authentication pada `https://linaflowers-git-codex-phase-0-3-histori-insinyurfan-s-projects.vercel.app/toko`. Pemeriksaan terautentikasi menunjukkan halaman dan API retail 200, API masih mengembalikan `[]`. Ini belum merupakan rilis domain produksi atau bukti visual browser.

**[KODE] Apply Phase 2.2.** [Change keranjang retail](openspec/changes/archive/2026-12-29-add-retail-guest-cart/proposal.md) menambah keranjang tamu pada `/toko/keranjang` dan tombol “Tambah ke keranjang” pada detail. Pemilik memutuskan “Beli Sekarang” baru muncul saat checkout sungguhan siap. Keranjang memakai kunci browser terpisah `lina_retail_cart_v1`, memuat ulang data katalog retail publik untuk harga/status terkini, memberi penanda perubahan, serta menghitung subtotal sementara tanpa ongkir atau pemesanan. Produk yang ditarik tetap dapat dihapus tanpa menampilkan data lama sebagai informasi berlaku. Belum ada migrasi skema, order, pembayaran, atau publikasi produk otomatis. Hasil pemeriksaan dan batasannya dicatat pada [verifikasi Phase 2.2](openspec/changes/archive/2026-12-29-add-retail-guest-cart/verifikasi.md); rilis ini tetap pada Preview sampai pengujian serta keputusan rilis produksi berikutnya.

**[KODE] Dasar estimasi paket sebelum Phase 3.1.** [Change estimasi paket](openspec/changes/archive/2026-12-29-add-shipping-package-estimation/proposal.md) menambah kalkulator domain untuk rencana satu atau beberapa paket yang diukur dan dialokasikan tepat sesuai jumlah produk/varian. Keluaran hanya berat fisik dan ukuran luar paket serta versi rencana, tanpa tarif kurir atau biaya packing pelanggan. Kekurangan ukuran, rencana atau alokasi menghasilkan status belum siap. [Verifikasi](openspec/changes/archive/2026-12-29-add-shipping-package-estimation/verifikasi.md) memakai fixture sintetis; belum ada data ukur atau rencana kemasan nyata, master aturan, checkout, atau ongkir aktif. Perubahan ini tidak memerlukan migrasi database dan tidak mengubah katalog publik/POS.

**[KODE] Persiapan asal pengiriman retail.** [Change asal pengiriman](openspec/changes/archive/2026-12-29-manage-retail-shipping-origins/proposal.md) menambah tabel `RetailShippingOrigin`, API GET/POST/PATCH khusus Owner, dan halaman `/asal-pengiriman-retail`. Owner dapat mengisi dua atau lebih alamat pickup nyata, koordinat berpasangan untuk persiapan kurir instan, dan memilih satu default aktif. Tidak ada alamat otomatis atau kebocoran alamat pada katalog publik dan log aktivitas umum. [Verifikasi](openspec/changes/archive/2026-12-29-manage-retail-shipping-origins/verifikasi.md) mencatat uji akses, persaingan perubahan default, dan migrasi dua kali pada skema `public` hasil pemulihan cadangan baru. Dengan izin pemilik, tabel kosong diterapkan pada Supabase aktif setelah cadangan baru dan rehearsal; hitungan produk/transaksi/item/pengguna tetap sama. Preview cabang memuat rute Owner (200) dan menolak API anonim (401); interaksi Owner di browser belum diuji. Tidak ada tarif atau order kurir aktif. Biteship adalah kandidat API untuk SiCepat, Grab dan Gojek, tetapi pemilihan paket/akun, cakupan dua lokasi, kredensial dan biaya nyata masih perlu dikonfirmasi; jangan menampilkan tarif uji sebagai tarif pelanggan.

**[PEMILIK] Arah ongkir dan pelacakan retail.** Pemilik memilih pelacakan manual: staf memasukkan nomor resi atau tautan lacak resmi setelah pengiriman dibuat, dan pelanggan membuka laman/aplikasi kurir dari detail pesanan. Pemilik menginginkan pilihan tarif ongkir otomatis setelah pembeli mengisi alamat lengkap dan titik lokasi, termasuk SiCepat serta layanan instan Grab/GoSend bila tersedia. Tracking API berbayar tidak menjadi prasyarat. Untuk reguler, cocokkan area/kode pos selain pin; untuk instan, perlu koordinat asal dan tujuan. Tarif harus dihitung dari paket terukur, ditampilkan sebagai penawaran, dan diverifikasi ulang sebelum tagihan dibayar karena berat, dimensi, cakupan atau tarif kurir bisa berubah. Pilihan penyedia Rates API dan cara membuat order kurir belum disahkan; bila tarif diambil dari satu integrator tetapi pemesanan dilakukan lewat kanal lain, harga akhirnya perlu direkonsiliasi.

**[KODE] Fondasi adapter tarif retail.** [Change adapter Biteship](openspec/changes/archive/2026-12-29-prepare-biteship-rate-quotes/proposal.md) menambah `lib/biteshipRateQuote.ts` untuk memvalidasi satu paket terukur, kode pos kedua titik, dan pin tujuan. SiCepat REG memakai kode pos dan menerima asal aktif tanpa pin; Grab/Gojek instan memerlukan koordinat kedua titik. Respons disaring ke layanan pickup dan nominal IDR sah; data belum siap, rute tanpa layanan dan kegagalan provider tetap berbeda. [Verifikasi](openspec/changes/archive/2026-12-29-prepare-biteship-rate-quotes/verifikasi.md) memakai fetch tiruan tanpa biaya API. Adapter belum dipanggil checkout atau Vercel, tidak memakai API key nyata dan tidak mendukung tarif beberapa paket. Tracking API tidak dipakai.

**[KODE] Pemilih pin asal.** Halaman `/asal-pengiriman-retail` sekarang menawarkan peta OpenFreeMap/MapLibre yang dimuat saat Owner meminta. Klik atau seret pin mengisi pasangan koordinat; lokasi perangkat hanya dibaca setelah tombol izin ditekan. Alamat dan kode pos tetap diisi dan dicek terpisah, dan input koordinat manual tetap dapat digunakan tanpa peta. Komponen dibuat agar dapat dipakai ulang pada alamat tujuan checkout. Lihat [verifikasi asal](openspec/changes/archive/2026-12-29-manage-retail-shipping-origins/verifikasi.md); belum ada pengujian visual browser peta nyata.

**[KODE] Form tujuan pengiriman sementara.** [Change tujuan retail](openspec/changes/archive/2026-12-29-prepare-retail-shipping-destination/proposal.md) menambahkan isian nama penerima, telepon, alamat, wilayah, kode pos, dan pin pada keranjang retail berisi produk. [Verifikasi](openspec/changes/archive/2026-12-29-prepare-retail-shipping-destination/verifikasi.md) mencatat uji validator, form, build dan Preview. Data tujuan hanya berada di memori halaman, tidak disimpan atau dikirim, dan belum menghasilkan ongkir, checkout, atau pesanan. Katalog retail aktif masih kosong sehingga interaksi form dengan produk nyata belum diuji di browser.

**[KODE] Penghubung penawaran ongkir retail.** [Change penghubung quote](openspec/changes/archive/2026-12-29-compose-retail-shipping-quotes/proposal.md) menyatukan kalkulator paket terukur dengan pemeriksaan rute reguler dan instan. Hanya mode siap yang memanggil adaptor; satu mode gagal tidak menutupi hasil mode lain. Hasil memuat versi kemasan dan waktu pemeriksaan bila provider merespons sah serta mewajibkan kutip ulang sebelum tagihan. [Verifikasi](openspec/changes/archive/2026-12-29-compose-retail-shipping-quotes/verifikasi.md) memakai data sintetis dan fetch tiruan; belum ada endpoint, aturan kemasan nyata, kunci API, tarif langsung, atau checkout.

**[KODE] Apply Phase 3.1 tarif ongkir.** [Change integrasi tarif](openspec/changes/archive/2026-12-29-integrate-shipping-rates/proposal.md) menambah aturan kemasan terukur per produk/varian yang diisi Owner, rencana multi paket, endpoint penawaran berbasis harga dan ukuran yang dimuat ulang server, kuota tarif lintas instance, dan tampilan penawaran sementara di keranjang. [Verifikasi](openspec/changes/archive/2026-12-29-integrate-shipping-rates/verifikasi.md) mencakup uji domain, integrasi, browser desktop/ponsel, build, dan migrasi Supabase aditif setelah cadangan serta rehearsal. Dua tabel baru kosong; katalog manual, POS, dan histori tetap lulus regresi. Belum ada produk retail terbit, asal default, ukuran kemasan nyata, atau kunci API aktif; tarif kurir nyata dan checkout belum dapat diverifikasi. Perubahan aplikasi masih di cabang pengembangan/Preview dan belum dirilis pada domain produksi.

**[KODE] Kebijakan biaya packing sebelum Phase 3.2.** [Change biaya packing](openspec/changes/archive/2026-12-29-configure-retail-packing-fees/proposal.md) menyediakan pengaturan Owner untuk dasar per order atau per paket, tingkat jumlah pcs, batas biaya total dan status aktif, serta kalkulator berversi. Kebijakan awal sengaja kosong; Owner harus mengisi angka resmi sebelum checkout dapat membuat tagihan. [Verifikasi](openspec/changes/archive/2026-12-29-configure-retail-packing-fees/verifikasi.md) mencakup tes domain, API, browser, regresi dan migrasi Supabase dengan cadangan baru. Tabel baru kosong; tidak ada biaya packing otomatis, order atau pembayaran yang diaktifkan. Aplikasi masih pada cabang pengembangan/Preview, bukan domain produksi.

**[KODE] Phase 3.2 checkout tamu dan pesanan online.** [Change checkout](openspec/changes/archive/2026-12-29-add-guest-checkout-and-online-orders/proposal.md) menambah halaman `/toko/checkout`, pratinjau total barang/packing/ongkir, dan pembuatan `OnlineOrder` idempoten dengan snapshot serta riwayat status terpisah dari Transaction POS. Seluruh dasar harga dan ongkir diperiksa lagi di server saat submit; perubahan meminta persetujuan baru. Sakelar `RETAIL_CHECKOUT_ENABLED` mati secara bawaan sehingga tidak ada tindakan checkout publik yang terbuka. [Verifikasi Phase 3.2](openspec/changes/archive/2026-12-29-add-guest-checkout-and-online-orders/verifikasi.md) mencatat uji domain, API, browser desktop/ponsel dan migrasi Supabase dengan cadangan serta rehearsal. Tiga tabel pesanan baru kosong; data lama stabil. Produk retail, asal, aturan dan biaya packing resmi serta kunci tarif belum diisi; voucher, pembayaran dan akses tracking online belum dibuat. Jangan aktifkan checkout sampai semuanya siap dan diuji di sandbox. Domain produksi belum dirilis.

**[KODE] Phase 3.3 pelacakan retail tamu.** [Change pelacakan](openspec/changes/archive/2026-12-29-secure-guest-order-tracking/proposal.md) menambahkan `/toko/lacak` yang meminta kode dan kunci akses berumur 180 hari melalui body POST, bukan URL. Kode saja, token salah/kedaluwarsa/lintas order ditolak dan percobaan dibatasi. Owner dapat menerbitkan ulang kunci setelah verifikasi identitas pembeli, mencabut kunci lama, dan mencatat resi serta tautan HTTPS per paket setelah pembayaran terverifikasi pada `/pengiriman-retail`. Resi adalah input manual, bukan tracking API. [Verifikasi Phase 3.3](openspec/changes/archive/2026-12-29-secure-guest-order-tracking/verifikasi.md) mencatat uji akses, browser desktop/ponsel, migrasi Supabase dengan cadangan dan rehearsal, serta data lama stabil. Belum ada order online nyata, email otomatis, voucher atau pembayaran. Checkout publik tetap mati; domain produksi belum dirilis.

**[KODE] Voucher retail sebelum pembayaran.** [Change voucher](openspec/changes/archive/2026-12-29-add-retail-voucher-management/proposal.md) menambah pengelolaan kode nominal barang/ongkir untuk Owner dan Admin, pratinjau per layanan, dan reservasi kuota atomik pada order yang idempoten. Potongan dibatasi nilai barang atau ongkir; packing tidak terpotong. Snapshot kode, jenis, nominal, dan diskon disimpan di order. [Verifikasi voucher](openspec/changes/archive/2026-12-29-add-retail-voucher-management/verifikasi.md) mencatat uji PostgreSQL, browser desktop/ponsel, dan migrasi Supabase aditif setelah cadangan serta rehearsal; data lama stabil dan tabel voucher/klaim kosong. Klaim `RESERVED` harus diselesaikan oleh fase pembayaran setelah verifikasi provider. Belum ada kode atau order nyata, pembayaran, maupun rilis domain produksi; checkout publik tetap mati.

**[KODE] Phase 4.1 pembayaran Snap retail.** [Change pembayaran](openspec/changes/archive/2026-12-29-integrate-midtrans-snap-payments/proposal.md) menambah satu percobaan pembayaran Midtrans per order tamu, tautan Snap resmi, webhook bertanda tangan yang memeriksa GET Status, serta rekonsiliasi Owner/Admin. Pelunasan sah menandai order `PAID` dan klaim voucher `REDEEMED`; kegagalan definitif melepas klaim dan menutup order. Pembayaran terlambat, reversal, dan mismatch ditandai sebagai anomali, dengan penahanan pengiriman bila order yang telah lunas perlu ditinjau. [Verifikasi Phase 4.1](openspec/changes/archive/2026-12-29-integrate-midtrans-snap-payments/verifikasi.md) mencatat uji PostgreSQL, browser desktop/ponsel, dan migrasi aditif Supabase setelah cadangan baru dan rehearsal. Tabel pembayaran serta order online tetap kosong; hitungan data lama stabil. `RETAIL_PAYMENTS_ENABLED` dan `RETAIL_CHECKOUT_ENABLED` tetap mati. Belum ada kunci/akun Midtrans nyata, sehingga pengujian provider hanya dengan fixture, dan domain produksi belum dirilis. Refund dan pencatatan penjualan POS ada pada fase berikutnya.

**[KODE] Phase 4.2 refund retail.** Admin/Owner mencatat permintaan; hanya Owner menyetujui nominal barang, packing, dan ongkir. Kunci refund disimpan sebelum instruksi provider, dengan gate `RETAIL_REFUNDS_ENABLED` mati secara bawaan. GET Status dan webhook mencocokkan identitas pembayaran serta refund; status `CONFIRMED` memerlukan konfirmasi provider/bank. Order terkirim memerlukan tinjauan Owner; refund terbuka menahan resi, dan Owner mengambil keputusan terpisah untuk melepas pemenuhan parsial atau menutup order setelah refund penuh. Tamu yang mempunyai kode dan kunci akses dapat melihat ringkasan terbatas. [Verifikasi refund](openspec/changes/archive/2026-12-29-add-payment-refund-management/verifikasi.md) mencatat regresi, browser, cadangan, rehearsal dan migrasi target. Belum ada refund atau order online nyata; kunci Midtrans nyata dan uji provider belum tersedia. Checkout, pembayaran serta refund publik tetap bergate mati; domain produksi belum dirilis.

**[KODE] Phase 4.3 email transaksi retail.** Outbox terenkripsi mencatat pesan order, rotasi akses, tagihan, pelunasan, kedaluwarsa, refund terkonfirmasi dan resi bersama transisi bisnisnya. Pekerja mengklaim baris secara atomik dan mengirim melalui Resend dengan kunci idempoten stabil. Pesan berisi kunci tamu hanya dikirim bila hash bukti masih aktif; ciphertext dihapus setelah sukses atau pembatalan. Hasil ambigu hanya dicoba ulang dalam jendela aman, lalu menunggu keputusan Owner. Halaman `/email-retail` menyediakan daftar dan tindakan staf, sedangkan cron berkunci membantu memulihkan antrean. [Verifikasi email](openspec/changes/archive/2026-12-29-add-transactional-email-outbox/verifikasi.md) mencatat tes serta migrasi Supabase setelah cadangan dan rehearsal. Pengiriman email, checkout, pembayaran serta refund tetap bergate mati; email nyata membutuhkan domain pengirim, kredensial provider dan pengujian terpisah. Domain produksi belum dirilis.

**[KODE] Phase 5.1 penjualan retail di histori bersama.** Saat pembayaran pertama kali terverifikasi sah, sistem mencatat satu Transaction berkanal RETAIL dan satu bukti Payment dari snapshot order, termasuk bruto barang, diskon, packing, ongkir, total, estimasi MTO dan kode order. FK mencegah produk dalam order pending dihapus; arsip masih bisa. Kanal baru POS dan MANUAL ditandai eksplisit, sedangkan transaksi historis tetap LEGACY. Aksi edit/hapus POS dan pembayaran internal menolak sale retail, dengan perlindungan tambahan di database. Tidak ada Customer, harga khusus grosir, tugas, upah atau perubahan stok otomatis. [Verifikasi Phase 5.1](openspec/changes/archive/2026-12-29-integrate-online-sales-with-pos/verifikasi.md) mencatat regresi dan migrasi Supabase dengan cadangan. Total retail dalam laporan lama masih nilai order awal termasuk ongkir/kemasan sebelum refund; definisi metrik neto menjadi pekerjaan Phase 6. Belum ada order retail nyata dan domain produksi belum dirilis.

**[KODE] Rekonsiliasi ongkir retail sebelum Phase 5.2.** [Change ongkir](openspec/changes/archive/2026-12-29-add-shipping-cost-reconciliation/proposal.md) menyimpan biaya aktual dan rujukan per paket, histori koreksi, serta persetujuan Owner bila total aktual melampaui kutipan bruto. Diskon ongkir tetap terpisah dari selisih kurir. Resi menunggu semua biaya paket dan persetujuan yang masih berlaku; perubahan biaya sebelum resi membatalkan persetujuan lama. Sesudah resi pertama, biaya dikunci. Tidak ada penagihan tambahan atau perubahan total penjualan otomatis. [Verifikasi](openspec/changes/archive/2026-12-29-add-shipping-cost-reconciliation/verifikasi.md) mencatat uji dan migrasi Supabase dengan cadangan. Belum ada order retail nyata; checkout dan pembayaran tetap mati, domain produksi belum dirilis.

**[KODE] Phase 5.2 produksi dan pemenuhan retail.** [Change Phase 5.2](openspec/changes/archive/2026-12-30-extend-mto-production-and-fulfillment/proposal.md) menambah antrean order lunas, jumlah disiapkan dan lolos QC per item, pengemasan fisik per paket, label snapshot, serta pickup, gagal pickup, serah terima, selesai dan retur manual dengan histori. Seluruh item dan paket harus siap sebelum resi pertama; penahanan pembayaran/refund menghentikan kemajuan. Pencatatan retail tidak membuat penugasan pengrajin, setoran, upah, perubahan stok atau penjualan tambahan. [Verifikasi](openspec/changes/archive/2026-12-30-extend-mto-production-and-fulfillment/verifikasi.md) mencatat regresi dan migrasi Supabase setelah cadangan serta rehearsal. Belum ada order retail nyata, pengujian printer fisik atau pickup kurir nyata. Checkout/pembayaran tetap bergate mati dan domain produksi tidak dirilis.

**[KODE] Phase 6 laporan kanal operasional.** [Change Phase 6](openspec/changes/archive/2026-12-30-extend-channel-dashboard-and-reports/proposal.md) menambah laporan Owner harian/bulanan WIB per kanal dari Transaction, pembayaran menurut tanggal diterima, refund CONFIRMED, komponen retail, biaya kurir aktual, progres QC/paket dan pengecualian. Filter tanggal dashboard/histori lama diselaraskan ke WIB. Halaman /laporan-kanal menyediakan CSV dari hasil API yang sama. Angka diberi label nilai tercatat operasional; definisi omzet dan laba resmi masih menunggu Owner, sehingga laporan lama tidak ditimpa. [Verifikasi](openspec/changes/archive/2026-12-30-extend-channel-dashboard-and-reports/verifikasi.md) mencatat regresi. Tidak ada perubahan DB; belum ada order retail nyata dan domain produksi belum dirilis.

**[KODE] Etalase siap ditinjau di Preview.** [Perapian etalase](openspec/changes/archive/2026-12-30-polish-retail-storefront-review/proposal.md) menambah visual floral original, keadaan kosong yang jelas tanpa data buatan dan pesan pembelian sesuai status checkout. [Verifikasi](openspec/changes/archive/2026-12-30-polish-retail-storefront-review/verifikasi.md) mencakup build, regresi dan Preview; [syarat rilis](docs/RETAIL_RELEASE_READINESS.md) merinci data serta uji provider yang masih diperlukan. Katalog retail tetap kosong, checkout tetap mati dan domain produksi belum dirilis.

**[KODE] Rilis review Production 30 Desember 2026.** Status terakhir kini menggantikan keterangan lama bahwa domain produksi belum dirilis: commit `867e819` dan seluruh fase retail sebelumnya telah masuk `main`, lalu Vercel Production Ready di `https://linaflowers.my.id/toko`. Dua produk simulasi `[UJI]` saja diterbitkan, dengan label harga/foto/ukuran contoh; produk lama belum diterbitkan ke retail. Browser anonim desktop dan ponsel memeriksa kartu, detail, varian, keranjang dan lebar halaman. API katalog manual masih mengembalikan 61 ID yang identik dengan baseline sebelum rilis; jalur POS/permintaan manual/checkout menolak produk simulasi. `RETAIL_CHECKOUT_ENABLED` dan gate transaksi lain tetap mati, sehingga situs ini untuk peninjauan sistem, bukan menerima order retail nyata. Cadangan sebelum rilis, batas verifikasi, tautan review dan cara menarik produk uji dicatat pada [verifikasi rilis review](openspec/changes/archive/2026-12-30-prepare-retail-production-review/verifikasi.md) dan [kesiapan retail](docs/RETAIL_RELEASE_READINESS.md).

**[KODE] Cutover publik dan navigasi 31 Desember 2026.** Change aktif [perapian navigasi dan penutupan manual baru](openspec/changes/refine-lina-navigation-and-close-manual-orders/proposal.md) telah diterapkan di Production. Galeri `/` mengarah ke `/toko`; permintaan manual baru ditolak `410` lewat API, sementara pelacakan dan revisi permintaan lama tetap disediakan. `RETAIL_PUBLIC_CUTOVER_ENABLED=true` terpisah dari checkout, yang masih mati; pembeli belum dapat menuntaskan pesanan retail baru. Area Marketplace memiliki header dan laporan Owner di `/toko/dashboard/laporan-kanal`; tautan Kasir dan pemilih area diperbarui. Spesifikasi utama telah disinkronkan setelah konflik cutover pada change aktif sebelumnya diselesaikan. [Verifikasi cutover](openspec/changes/refine-lina-navigation-and-close-manual-orders/verifikasi.md) memuat hasil lokal dan Production anonim; uji Kasir dan Laporan Kanal dengan sesi Owner di Production masih menunggu hasil Owner.
