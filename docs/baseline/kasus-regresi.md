# Kasus regresi POS, histori dan MTO

**Phase 0.1 · 27 Desember 2026 WIB · `fcea800`**<br />
Sumber awal meliputi [rencana uji bagian 15](../../LINA_FLOWERS_MASTER_CONTEXT.md#15-pengujian-rilis-dan-pemulihan) dan [peta aturan](pos-dan-database.md). Semua produk, kode, tanggal, kuantitas dan harga di sini sintetis. Tidak ada data toko yang disalin.

## Cara memakai kasus

Tiap kasus berdiri sendiri kecuali bila menyebut kasus rujukan. **Prasyarat bersama** untuk uji integrasi mendatang adalah lingkungan terisolasi, data sintetis dan sesi dengan peran yang sah, tanpa provider produksi. Langkah di bawah berupa rencana pemeriksaan. Phase 0.1 hanya membaca kode dan menjalankan perhitungan murni lokal.

- **Kode** menjelaskan hasil menurut sumber. **Simulasi** menjelaskan hitungan pembanding. Keduanya belum membuktikan hasil sistem terintegrasi.
- **Target** menyatakan kriteria yang dilindungi atau kesenjangan untuk fase berikutnya. **Diuji** terbatas pada fungsi dan skrip yang disebut dalam [hasil lokal](#hasil-lokal).
- Saat diulang catat ID, revisi, lingkungan, peran, waktu WIB, kanal, masukan, hasil aktual, hasil pembanding, perbedaan, status dan lokasi bukti yang telah disamarkan. Kosongnya bukti tidak bernilai lulus.

## POS-01 · Pencarian dan barcode

**Prasyarat dan langkah.** Produk Alfa tanpa varian, harga Rp4.000 per pcs, barcode uji `UJI-A`. Produk Beta dengan varian Merah dan Biru, kode `UJI-B`. Keduanya aktif dengan stok positif. Cari sebagian nama, coba alur scan kedua kode, lalu kode tak dikenal. Mulai tiap alternatif dari cart kosong.

**Kode dan target.** [Pemindai POS](<../../app/(frontend)/pos/page.tsx#L299>) menambah Alfa langsung. Beta membuka pilihan varian, tunggu pilihan sebelum menambah satu baris dengan identitas varian benar. Kode tak dikenal memberi peringatan dan tidak menambah item. Bandingkan hasil pencarian biasa dengan scan termasuk foto varian, nama dan harga.

**Bukti yang masih diperlukan.** Tampilan daftar, dialog, cart akhir dan perilaku kamera saat izin ditolak. Belum diuji pada browser atau kamera.

## POS-02 · Satuan dan pembulatan

**Prasyarat dan langkah.** Tetapkan patokan grosir sintetis Rp216.000 per gross. Bandingkan [hitungHargaSatuan](../../lib/satuan.ts) untuk input berikut dengan harga cart dan cetak ulang di lingkungan uji kelak. Rumus POS membulatkan harga dasar × faktor satuan pesan ÷ faktor satuan dasar per unit.

| Satuan pesan | Faktor pcs | Harga unit yang diuji | Jumlah contoh | Subtotal simulasi |
|---|---:|---:|---:|---:|
| pcs | 1 | Rp1.500 | 5 | Rp7.500 |
| lusin | 12 | Rp18.000 | 2 | Rp36.000 |
| setengah_gross | 72 | Rp108.000 | 3 | Rp324.000 |
| gross | 144 | Rp216.000 | 1 | Rp216.000 |

**Diuji lokal.** Hasil unit di atas sesuai fungsi. Patokan Rp280.000 per gross menghasilkan Rp23.333 per lusin. Tiga setengah gross ditampilkan `1½ Gross` dengan patokan Rp216.000/Gross. Tampilan cetak fisik belum diuji.

**Target.** Pertahankan rumus lama dan hasil cetak. Harga retail contoh Rp3.000 per pcs dan contoh lain Rp24.000 per lusin pada brief tidak diturunkan dari rumus ini. Pastikan pemisahan kanal ketika harga retail tersedia. Jangan menjadikan Rp1.500 sebagai harga publik.

## POS-03 · Harga varian, pelanggan dan koreksi

**Prasyarat dan langkah.** Produk Rp4.000 per pcs, varian Merah Rp5.000. Simulasikan pelanggan tanpa patokan, dengan patokan produk Rp4.500, lalu dengan patokan khusus Merah Rp4.200. Pilih dua pcs via dialog. Uji koreksi manual menjadi Rp4.100 dan perilaku saat pelanggan diganti atau cart dimuat ulang.

**Kode dan simulasi.** [Pemilihan harga](<../../app/(frontend)/pos/page.tsx#L366>) memprioritaskan pasangan produk dan varian, kemudian produk dan ID varian nol, lalu nilai acuan. Harga varian terisi berlaku absolut. Subtotal berurutan Rp10.000, Rp9.000, Rp8.400 dan setelah koreksi Rp8.200. Bila varian tanpa harga dan pelanggan tanpa patokan, dua pcs Rp8.000.

**Target dan bukti tertunda.** Bandingkan harga patokan dengan harga efektif item dan subtotal. [Penyimpanan patokan oleh transaksi](<../../app/(backend)/api/transaksi/route.ts#L118>) memakai level produk untuk harga dasar yang valid. [API harga khusus](<../../app/(backend)/api/harga-pelanggan/route.ts#L80>) punya cabang pembersihan patokan varian. Uji ingat harga dan muat ulang secara terpisah. Jangan menganggap override varian selalu bertahan atau harga lama berubah setelah penyuntingan master.

## POS-04 · Label, identitas cart dan reload

**Prasyarat dan langkah.** Gunakan produk 1, varian 2, satuan lusin. Tambah masing-masing satu dengan label ` a `, `A` dan `B`. Tambah satu lagi berlabel A dengan satuan pcs. Simulasikan reload, pergantian scope POS dan produk serta pergantian pengguna. Gunakan stok positif yang memadai.

**Diuji lokal.** [computeCartRowId](../../lib/satuan.ts) menghasilkan `1:2:lusin:A` untuk spasi dan a kecil, serta `1:2:lusin:B` untuk B. **Kode dan target** pada [store](../../lib/store.ts#L53) dan [cart](<../../app/(backend)/api/cart/route.ts#L127>) adalah dua lusin pada baris A, satu lusin pada B dan satu pcs pada A di baris terpisah. Total tiga baris. Cek label dan ukuran pada Mode Aneka. Cart pengguna serta scope lain tidak boleh tercampur.

**Belum terverifikasi.** Persistensi DB dan browser, pemulihan harga khusus serta label lama. Perubahan stok dapat mengubah hasil reload, lihat MTO-01.

## POS-05 · Penjualan lunas dan belum dibayar

**Prasyarat dan langkah.** Tiga nota terpisah pada jam tengah hari WIB. A Rp36.000 Tunai, B Rp64.000 Transfer Bank, C Rp100.000 Belum Bayar. Tidak ada biaya atau piutang pembuka. Telusuri pembuatan transaksi dan baris Payment, kemudian pembayaran pertama C senilai Rp40.000.

| Tahap simulasi | Nilai semua penjualan | Total nota Paid | Uang diterima kumulatif | Saldo piutang | Baris pembayaran |
|---|---:|---:|---:|---:|---:|
| A dan B | Rp100.000 | Rp100.000 | Rp100.000 | Rp0 | 2 |
| Tambah C | Rp200.000 | Rp100.000 | Rp100.000 | Rp100.000 | 2 |
| C membayar sebagian | Rp200.000 | Rp100.000 | Rp140.000 | Rp60.000 | 3 |

**Kode dan target.** [POST transaksi](<../../app/(backend)/api/transaksi/route.ts#L327>) menambahkan Payment saat langsung dibayar dan nilai positif. Belum Bayar tidak membuat pembayaran awal. [Pembayaran lanjutan](<../../app/(backend)/api/pembayaran/route.ts#L109>) menguji sisa dan menolak nominal berlebih. C tetap Unpaid setelah cicilan. Bukti DB belum tersedia. Pembuatan transaksi dan pembayaran awal tampak sebagai pemanggilan terpisah, sehingga perlu memeriksa konsistensi jika proses terputus.

## POS-06 · Batas WIB, cicilan, pelunasan dan koreksi

**Prasyarat dan langkah.** Kasus mandiri. Nota D Rp100.000 pada 15 Juli 2026 pukul 23.30 WIB, pembayaran Rp40.000 saat itu dan Rp60.000 pada 16 Juli pukul 00.30 WIB melalui pembayaran biasa. Bandingkan total penjualan, arus kas dan saldo per akhir hari. Lalu pada skenario terpisah bandingkan pembatalan pembayaran terakhir dan pelunasan massal.

| Hari WIB | Penjualan akrual | Kas masuk hari itu | Perubahan piutang | Saldo akhir |
|---|---:|---:|---:|---:|
| 15 Juli | Rp100.000 | Rp40.000 | +Rp60.000 | Rp60.000 |
| 16 Juli | Rp0 | Rp60.000 | −Rp60.000 | Rp0 |

**Kode dan simulasi.** [Laba-rugi](<../../app/(backend)/api/laba-rugi/route.ts#L60>) memakai seluruh transaksi bertanggal dalam rentang serta tanggal Payment untuk kas. [Dashboard](<../../app/(backend)/api/dashboard/route.ts#L13>) dan [laporan item](<../../app/(backend)/api/laporan/route.ts#L14>) memakai Paid saat kueri dan batas hari UTC. D belum dihitung sebagai Paid sebelum lunas. Sesudah lunas D dapat masuk rekap tanggal transaksinya. Waktu 16 Juli 00.30 WIB setara 15 Juli 17.30 UTC. Tambahkan transaksi kontrol baru pada waktu tersebut untuk mengamati perbedaan kelompok hari. Catat perbedaan definisi sebelum membandingkan laporan.

- [Pembatalan pembayaran](<../../app/(backend)/api/pembayaran/[id]/route.ts#L44>) secara simulasi mengembalikan saldo menjadi Rp60.000, status Unpaid dan penerimaan kumulatif Rp40.000. Jangan hapus pembayaran nyata.
- [Pelunasan massal](<../../app/(backend)/api/piutang/lunas-massal/route.ts#L75>) pada cabang alternatif menambahkan sisa Rp60.000 bertanggal **transaksi lama**. Maka kas tanggal 15 menjadi Rp100.000 dan tanggal 16 nol untuk kasus tersebut. Nota yang sudah lunas dilewati. Jangan menjumlahkan dua skenario alternatif.
- Dengan biaya usaha Rp10.000 dan ambilan pribadi Rp5.000 pada tanggal 15 di skenario normal, laba Rp90.000 dan posisi kas periode Rp25.000. Kontrol Rp90.000 − Rp60.000 − Rp5.000 = Rp25.000. Ambilan pribadi tidak mengurangi laba.

**Target dan bukti.** Satu nota meski ada beberapa penerimaan. Cocokkan sisa, pergerakan per hari dan status dengan [aturan piutang](../../lib/piutang.ts). Uji lokal mencakup fungsi waktu dan identitas aritmetika. Query aktual, tanggal tersimpan dan browser belum diuji.

## POS-07 · Permintaan manual, revisi dan pelacakan

**Prasyarat dan langkah.** Produk contoh dua pcs, harga acuan Rp5.000. Telusuri request Menunggu, revisi menjadi tiga pcs, lalu penerimaan dengan harga yang ditetapkan staf Rp4.500 per pcs. Siapkan skenario lain untuk penolakan. Bandingkan pembukaan kode order, pelacakan TRX dengan verifikasi telepon dan daftar staf tanpa menggunakan kontak nyata.

**Kode dan simulasi.** [Handler request](<../../app/(backend)/api/request-pesanan/route.ts>) menyimpan perhitungan awal Rp10.000, revisi Rp15.000 dan harga akhir Rp13.500. Saat Menunggu, harga tidak disajikan pada pembukaan kode. Penerimaan membuat satu transaksi belum dibayar yang terhubung, dengan penjualan Rp13.500, kas Rp0 dan sisa Rp13.500. Penolakan tidak menghasilkan transaksi. Uji revisi setelah keputusan, verifikasi pelacakan gagal dan pemrosesan ganda di lingkungan uji kelak.

**Kesenjangan.** Kode saja memungkinkan akses isi dan revisi selama Menunggu. Predikat harga terlihat jika status bukan Menunggu juga meliputi penolakan. Target 0.2 menjaga data internal, target 0.3 menjaga rincian. Belum ada uji persaingan dua petugas, HTTP, pelacakan atau perubahan status aktual.

## POS-08 · Histori setelah perubahan master

**Prasyarat.** Satu nota simulasi dengan dua baris, pembayaran penuh dan tanpa biaya. Simpan pembanding di bawah sebagai data uji konseptual. Untuk sisi pembelian gunakan rincian request pelanggan yang terkait jika tersedia. Tidak ditemukan modul pengadaan terpisah di skema lokal.

| Baris | Nama produk | Variasi | Harga efektif | Jumlah | Satuan | Subtotal |
|---|---|---|---:|---:|---|---:|
| I | Alfa | Tanpa varian | Rp4.000 | 2 | pcs | Rp8.000 |
| II | Beta | Merah | Rp18.000 | 2 | lusin | Rp36.000 |

**Langkah untuk pengujian terisolasi kelak.** Bandingkan keadaan awal dengan tiap alternatif secara mandiri. Arsipkan lalu pulihkan. Ganti foto, nama dan harga master. Ganti atau keluarkan varian. Periksa penolakan hapus permanen yang berisiko melalui kedua handler, juga saat produk sudah diarsipkan. Sertakan kasus dengan dan tanpa penugasan, serta penugasan yang telah memiliki setoran. Tidak satu pun mutasi ini dijalankan pada Phase 0.1.

**Target H1.** Dua ID item yang sama, enam nilai masing-masing tetap, satu nota Rp44.000, uang masuk Rp44.000, saldo Rp0. Laporan Paid untuk periode yang sama tetap memuat dua produk, Rp8.000 dan Rp36.000. Periksa dokumen diterbitkan terhadap cetak ulang. Bila FK atau snapshot tidak menjamin keutuhan, operasi harus ditolak sebelum perubahan dan menawarkan arsip. Tidak boleh kehilangan riwayat pembelian, penjualan, tugas, setoran atau pembayaran.

**Kode dan kesenjangan.** [Peta H1](pos-dan-database.md#h1--histori-arsip-dan-penghapusan) menunjukkan risiko hapus detail lebih dulu dan nama yang bergantung pada master. Contoh bila baris I hilang, nilai agregat kepala dapat tetap Rp44.000 tetapi jumlah subtotal hanya Rp36.000. Ini contoh deteksi kegagalan, bukan hasil penghapusan yang dilakukan. Status target 0.3 belum terpenuhi oleh bukti lokal.

## POS-09 · Penugasan, setoran dan saldo lama

**Prasyarat dan langkah.** Satu item 3 gross, dua pengrajin sintetis R dan S. Bagikan 2 gross ke R dan 1 gross ke S. Gunakan nominal ilustratif dengan unit **sama**. Untuk R tarif produk Rp10.000 dan cadangan Rp8.000, untuk S hanya cadangan Rp8.000. Uji setoran R satu gross dua kali dan S satu gross sekali. Bandingkan satu percobaan melebihi sisa dan satu tanpa tarif sah.

**Kode dan simulasi.** [Penentuan tarif](../../lib/pengrajin.ts#L46) dan [setoran](<../../app/(backend)/api/setoran/route.ts#L98>) mengutamakan tarif produk, menyimpan snapshot, kemudian menghitung jumlah × tarif. Setelah setoran R pertama, sisa R 1 gross dan nilainya Rp10.000. Jika tarif tidak berubah, total R Rp20.000 dan S Rp8.000. Jumlah melebihi sisa atau tanpa tarif sah harus ditolak tanpa menambah saldo. Pada cabang perubahan tarif, setoran yang lebih dahulu terjadi harus tetap bernilai semula.

**Target dan bukti tertunda.** Uji penerima sendiri lalu alternatif penerusan ke ketua yang berhak. Bila seluruh Rp28.000 diterima satu ketua dengan saldo awal nol, penarikan Rp12.000 menyisakan Rp16.000 dan satu biaya terkait. [Pembatalan penarikan](<../../app/(backend)/api/penarikan/[id]/route.ts>) perlu mengembalikan saldo dan membatalkan biaya terkait sekali. Pastikan pekerja dan penerima tidak dihitung ganda. Ini simulasi fitur lama, belum diuji di DB, tanpa keputusan tarif retail.

## POS-10 · Dokumen penjualan, surat jalan dan label

**Prasyarat dan langkah.** Gunakan POS-08. Buat alternatif dengan tiga unit setengah gross dari POS-02 dan dua label POS-04. Bandingkan cetakan awal, unduhan dan cetak ulang sesudah perubahan master terisolasi. Perhatikan nomor, tanggal, urutan, pemenggalan nama panjang, pergantian halaman, ukuran dan keterbacaan.

| Keluaran | Pemeriksaan dari kode dan target | Verifikasi yang tertunda |
|---|---|---|
| [Nota A4](../../lib/notaDocument.ts) dan [unduh nota](<../../app/(frontend)/unduh-nota/page.tsx>) | Harga, nama, variasi dan masing-masing subtotal POS-08 tetap cocok, total Rp44.000. Salinan dan Mode Aneka tetap mengikuti format lama. | Bandingkan JPG, PDF dan cetakan fisik dengan contoh sintetis. |
| [Struk termal](../../lib/strukTermalCanvas.ts) 58 mm | Tampilan `1½ Gross` pada skenario alternatif, patokan Rp216.000/Gross, subtotal Rp324.000. | Uji lebar kertas, baris panjang, sambungan dan cetak ulang. |
| Surat jalan A4 dan termal | Cocokkan nama, variasi dan jumlah. Pertahankan penyembunyian harga dan subtotal pada mode surat jalan. | Bandingkan dengan nota sumber tanpa mengubah format. |
| [Label packing](../../lib/labelPacking.ts) dan identitas paket | Nomor nota, tujuan sintetis, produk, variasi, label A atau B dan jumlah tidak tercampur. Label internal tidak membuktikan nomor resi ekspedisi. | Periksa pratinjau HTML, ukuran dan batas potong. |

**Bukti.** Fungsi pemformatan kuantitas dan patokan telah diperiksa langsung. Tidak ada render, cetak, unduhan, koneksi Bluetooth atau penerbitan resi dalam fase ini.

## MTO-01 · Ketersediaan manual dan stok pengganti

**Prasyarat dan langkah.** Bandingkan produk aktif dan varian yang sama, qty 2 pcs, pada setiap masukan alternatif berikut. Telusuri master, katalog, cart, reload, request, penerimaan dan penjualan. Ulangi setelah mengubah status manual menjadi tidak tersedia atau tersembunyi ketika fungsi MTO siap.

| Masukan sintetis | Hasil menurut kode lama | Target S1 untuk MTO |
|---|---|---|
| `99999` | Lolos cek positif, dapat berkurang menjadi 99997 bila ada pengurangan dua unit. | Tidak membuktikan barang siap. Status nonaktif tetap menutup penjualan MTO. |
| `0` | Katalog menunjukkan habis, cart SQL menyaring item dan validasi request positif gagal. | Produk yang tersedia menurut pengaturan manual tetap dapat dipesan tanpa bergantung pada angka. |
| Tidak diisi | Form lama wajib, model tidak nullable. | Saat jalur MTO mendukung, simpan tanpa merusak angka historis atau memaksa pengguna mengisi nilai semu. |
| `1` dengan dua varian masing-masing 1 pcs | Validasi request menggabungkan dua baris sebelum membandingkan dengan stok. | Pertahankan validasi varian. Jangan menggunakan stok sebagai batas kapasitas MTO. |

**Target dan bukti.** [Peta S1](pos-dan-database.md#s1--peta-ketergantungan-stok) juga mencatat decrement satu unit untuk 1 gross dan pengecualian input histori. Verifikasi terpisah pada kasir lama dan MTO. Pastikan tidak ada pembersihan nilai massal, reservasi wajib atau konversi `99999` menjadi tanda ketersediaan. Belum dijalankan di browser atau DB.

## MTO-11 · Manual sepenuhnya atau campuran

**Prasyarat.** Satu order 10 pcs. Bandingkan [indikator setoran dan tindakan packing](pos-dan-database.md#p1--produksi-packing-dan-pengiriman) untuk tiga keadaan terpisah.

| Langkah simulasi | Indikator lama menurut kode | Target P1 |
|---|---|---|
| 10 pcs siap fisik, tidak ada tugas atau setoran | Tidak ada baris bertugas, indikator siap berdasar setoran false. Centang tetap tersedia. | Staf mengonfirmasi fisik, packing, kirim dan selesai tanpa membuat pengrajin, setoran atau upah. |
| 6 ditugaskan dan disetor, hanya 6 tersedia | Indikator bisa true karena tugas lengkap. | Sisa fisik 4, jangan menyatakan seluruh pesanan siap. |
| 6 tercatat dan 4 manual sudah diperiksa, lalu ada pencatatan susulan | Indikator tugas tidak membedakan kedua situasi dengan sendirinya. | Kemas 10 satu kali, lanjut sampai selesai. Catatan susulan tidak boleh menghasilkan 14 pcs atau upah ganda. |

**Bukti tertunda.** Uji transisi status, checklist, pencatatan susulan dan konsistensi laporan. Tidak ada pengiriman, pencatatan kerja atau upah yang dijalankan. P1 tidak menunggu rumus upah retail.

## Hasil lokal

Pada 27 Desember 2026 WIB, Node.js v26.8.1 menjalankan `node --experimental-strip-types scripts/uji-perhitungan.mts` dari root project dengan kode keluar 0. [Skrip](../../scripts/uji-perhitungan.mts) mengimpor [utilitas waktu](../../lib/waktu.ts). Tidak ada akses DB. Hasil **21 lolos, 0 gagal**.

| Kelompok | Lolos | Cakupan bukti |
|---|---:|---|
| Pergantian hari WIB | 6 | Dini hari, larut malam, tepat batas dan sesaat sebelumnya. |
| Rentang bulan WIB | 4 | Awal dan akhir bulan berjalan dan sebelumnya. |
| Umur piutang | 3 | Selisih hari kalender, termasuk belum genap 24 jam. |
| Input tanggal | 3 | Format sah, tanggal bergulir dan format salah. |
| Laba, kas, piutang dan prive | 5 | Empat contoh identitas aritmetika dan perlakuan ambilan pribadi. Rumus ada di skrip, tidak mengeksekusi API laporan. |

Di luar 21 pemeriksaan tersebut, fungsi murni di `lib/satuan.ts` dipanggil langsung melalui Node tanpa menulis berkas. Hasil untuk POS-02 dan kunci POS-04 dicocokkan dengan keluaran di atas. Node memberi peringatan `MODULE_TYPELESS_PACKAGE_JSON` saat mengenali sintaks modul. Peringatan tidak menggagalkan eksekusi. Tidak ada perubahan konfigurasi.

**Belum diuji** mencakup API, DB, otorisasi, browser, pemindai, perangkat cetak, transaksi terintegrasi dan layanan luar. Jangan menggunakan hasil perhitungan untuk menutup temuan akses atau integritas. Lihat [prosedur verifikasi](verifikasi-dan-pemulihan.md).
