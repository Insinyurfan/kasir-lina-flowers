# Acuan POS dan database Lina Flowers

**Phase 0.1 · 27 Desember 2026 WIB · main · `fcea800e6ecceaaad0a8f7949b12c5d783483e12`**

Acuan change `baseline-existing-pos-and-database` untuk membandingkan dampak perubahan berikutnya. Revisi merujuk ke kode lokal, bukan jaminan versi produksi. Baca bersama [kasus regresi](kasus-regresi.md), [verifikasi dan pemulihan](verifikasi-dan-pemulihan.md) serta [master context](../../LINA_FLOWERS_MASTER_CONTEXT.md).

## Cara membaca bukti

- **Kode** berarti dibaca dari sumber pada revisi di atas. Ini status bawaan seluruh peta dan matriks di dokumen ini.
- **Diuji** hanya berlaku untuk pemeriksaan yang disertai metode dan hasil. Simulasi hitung tidak membuktikan perilaku browser.
- **Metadata terverifikasi** memerlukan hasil pemeriksaan langsung terhadap struktur lingkungan yang dituju. Belum ada bukti tersebut untuk DB aktif.
- **Belum terverifikasi** berarti ada keterbatasan seperti akses atau perangkat. Jangan menandai kasus lulus atas dasar dugaan.

### Keputusan pemilik yang mengikat

| ID | Batas penerimaan dari [klarifikasi terbaru](../../LINA_FLOWERS_MASTER_CONTEXT.md#11-klarifikasi-operasional-terbaru) | Penerapan di roadmap |
|---|---|---|
| H1 | Penghapusan produk tidak boleh mengubah histori pembelian atau penjualan, enam rincian baris, laporan, nota maupun cetak ulang. Tolak hapus yang berisiko dan arahkan ke arsip lama. | 0.3 |
| P1 | Produksi sampai selesai boleh manual. Pertahankan modul pengrajin dan upah. Penugasan, setoran dan upah tidak wajib untuk packing atau kirim. Perhitungan upah retail ditunda. | 5.2 |
| S1 | `99999` adalah nilai pengganti. Data lama dipertahankan. Lepaskan ketergantungan MTO pada angka stok bertahap tanpa mengganggu kasir. Jangan menilai ketersediaan atau kapasitas dari angka itu. | 1.1 |

Pembedaan ini penting agar temuan berisiko di versi awal tidak dijadikan syarat kompatibilitas. Phase 0.1 mendokumentasikan, tanpa mengubah perilaku.

## Inventaris yang diperiksa

**Diuji secara lokal.** Cabang dan HEAD dicocokkan dengan Git. Tidak ada selisih kode terlacak dari acuan `fcea800` saat mulai. Hitung deklarasi `model` di [skema](../../prisma/schema.prisma) dan ekspor fungsi metode eksplisit pada setiap `route.ts` di `app/(backend)/api`. Bentuk pasangan dari nama direktori relatif dan metode, lalu cocokkan kedua arah dengan [indeks master bagian 17](../../LINA_FLOWERS_MASTER_CONTEXT.md#17-indeks-api-dan-sumber).

| Ukuran | Acuan | Hasil | Selisih |
|---|---:|---:|---:|
| Model Prisma | 24 | 24 | 0 |
| Berkas API | 40 | 40 | 0 |
| GET | 28 | 28 | 0 |
| POST | 21 | 21 | 0 |
| PUT | 3 | 3 | 0 |
| PATCH | 13 | 13 | 0 |
| DELETE | 19 | 19 | 0 |
| Pasangan rute dan metode | 84 | 84 | 0 |

Tidak ada pasangan hilang atau tambahan. `/gambar` dan metode implisit framework berada di luar hitungan. Cabang bersyarat tetap perlu dianalisis walau ekspornya dihitung satu kali.

## Peta modul dan penanggung jawab aturan

Jalur API di tabel mengacu ke matriks metode di bawah. Rujukan lintas bagian meliputi [struktur project](../../LINA_FLOWERS_MASTER_CONTEXT.md#3-project-dan-teknologi-saat-ini), [alur operasional](../../LINA_FLOWERS_MASTER_CONTEXT.md#5-alur-operasional-saat-ini) dan [roadmap](../../LINA_FLOWERS_MASTER_CONTEXT.md#14-openspec-dan-roadmap). Nama change lama menunjukkan keterkaitan, tanpa mengubah statusnya.

| Modul | Sumber dan aturan yang diperiksa | Change atau fase terkait |
|---|---|---|
| Sesi dan akses | [serverSession](../../lib/serverSession.ts), [apiAuth](../../lib/apiAuth.ts), `login` dan `akun`. Identitas dari sesi, pembatasan per handler. | `harden-api-auth`, 0.2 |
| POS dan cart | [halaman POS](<../../app/(frontend)/pos/page.tsx>), [store](../../lib/store.ts), [satuan](../../lib/satuan.ts), `cart`. Pencarian, scan, satuan, harga akhir dan pemisahan label. | `separate-customer-label`, 1.2 |
| Pelanggan | `pelanggan`, `kode-pelanggan`, `harga-pelanggan`. Nama kanonik, kode label dan negosiasi khusus adalah konsep terpisah. | 0.2, 1.2 |
| Produk dan varian | [master produk](<../../app/(frontend)/produk/page.tsx>), `produk`, `variants`. Arsip dan pemulihan, harga, stok dan gambar. | `pindah-gambar-ke-r2`, 0.3, 1.1 |
| Request manual | [katalog](<../../app/(frontend)/page.tsx>), [orderan](../../app/orderan/page.tsx), [lacak](../../app/lacak/page.tsx), `request-pesanan`. Permintaan, revisi, penerimaan, status dan referensi transaksi. | 0.2, 0.3, 1.1 |
| Penjualan | `transaksi`, [transactionItems](../../lib/transactionItems.ts), [riwayat](<../../app/(frontend)/penjualan/page.tsx>). Baris penjualan, identitas transaksi, pembayaran dan cetak ulang. | 0.3, 5.1 |
| Piutang dan laporan | [piutang](../../lib/piutang.ts), [waktu](../../lib/waktu.ts), `pembayaran`, `piutang`, `dashboard`, `laporan` dan `laba-rugi`. Bedakan tanggal jual, pembayaran dan biaya. | `pengeluaran-piutang-laba`, 6 |
| Produksi dan penghasilan | [pengrajin](../../lib/pengrajin.ts), `papan-tugas`, `penugasan`, `setoran`, `upah`, `penarikan`. Kebutuhan item, penerima dan pencairan. | `pengrajin-tugas-upah`, 5.2 |
| Packing | [labelPacking](../../lib/labelPacking.ts), `packing`, `status-pesanan`. Centang item, indikator setoran dan status kirim. | `packing-checklist`, `label-packing-kesiapan-setoran`, 5.2 |
| Cetak | [notaDocument](../../lib/notaDocument.ts), [strukTermalCanvas](../../lib/strukTermalCanvas.ts), [printerTermal](../../lib/printerTermal.ts), [struk](<../../app/struk/[id]/page.tsx>). Format, sumber nama, harga dan label. | `printer-termal-bluetooth`, 0.3 |

## Skema dan riwayat perubahan struktur

**Diuji secara lokal.** Isi [schema.prisma](../../prisma/schema.prisma) sama dengan `lib/generated/prisma/schema.prisma` setelah seluruh spasi dan pergantian baris diabaikan, dengan kapitalisasi dipertahankan. Ini perbandingan deklarasi, bukan pemeriksaan hasil migrasi. Rincian 24 model dan diagram terdapat di [bagian 4](../../LINA_FLOWERS_MASTER_CONTEXT.md#4-skema-database-saat-ini). Dalam daftar Git hanya ditemukan satu berkas SQL tersimpan, tanpa riwayat lengkap `prisma/migrations`.

| Bukti struktur atau skrip | Perbandingan dengan deklarasi Prisma | Batas kesimpulan |
|---|---|---|
| [foto-produk.sql](../../prisma/scripts/foto-produk.sql) | `Product.gambarTambahan` berupa array teks wajib, default kosong, sesuai `String[]`. `ProductVariant.gambar` berupa teks nullable, sesuai `String?`. | Penambahan dua kolom, tanpa perubahan kunci dan indeks di skrip ini. |
| [migrate-customers](../../prisma/scripts/migrate-customers.ts) | Mengisi master dan menautkan ID pada harga pelanggan serta transaksi, mengandalkan FK opsional. | Skrip mengubah data, tidak mendeklarasikan skema. Tidak dijalankan. |
| [backfill pembayaran](../../scripts/backfill-payments.cjs) | Terkait baris Payment pada transaksi lama. | Keberadaan relasi tidak membuktikan kelengkapan pembayaran historis. Tidak dijalankan. |
| [pengaturan](<../../app/(backend)/api/pengaturan/route.ts>) `ensureOptionalColumns` | Dua kolom teks opsional `receiptLogo` dan `whatsapp` cocok dengan model. Kunci pengaturan tetap ID 1. | Jalur inisialisasi dapat menulis pengaturan default. |
| [notifikasi](<../../app/(backend)/api/notifikasi/route.ts>) `ensureNotificationHiddenColumn` | `hidden` boolean wajib default false. Model juga punya unik gabungan transaksi, target, pengirim dan status serta indeks target, terbaca dan waktu. | Pernyataan ALTER ini tidak membuat ulang seluruh indeks. |
| [activityLog](../../lib/activityLog.ts) `ensureActivityLogTable` | SERIAL PK, teks wajib untuk aksi, entitas, judul dan deskripsi. ID entitas berupa teks opsional, aktor opsional, JSONB nullable, waktu milidetik default saat ini. Tiga indeks sesuai model pada waktu, entitas dan aksi, serta peran dan waktu. | Pembuatan bila belum ada tidak memperbaiki definisi yang sudah berbeda. Bahkan pembacaan log dapat memicu DDL. |

### Kunci dan dampak relasi

Semua PK berupa `Int id` otomatis kecuali `StoreSetting.id` default 1. Nominal penjualan dan jumlah item berupa integer. Status disimpan sebagai string. Tanda `?` menandai kolom nullable. Daftar berikut menekankan batas yang perlu diuji kembali sebelum perubahan struktur.

| Rantai | Kunci, indeks dan default penting | Dampak hapus yang dinyatakan di Prisma |
|---|---|---|
| Pengguna dan cart | Username unik. Pasangan user dan scope unik serta diindeks. Scope default `produk`. Indeks item pada cart dan produk. | User → cart → item dan produk → item cart memakai Cascade. Angka varian pada cart tidak terhubung FK varian. |
| Produk dan varian | Barcode opsional unik. Stok wajib tanpa default, satuan default pcs, arsip default false. Nama varian unik per produk dan ada indeks produk. | Produk → varian dan tarif pengrajin memakai Cascade. FK produk dari detail request dan transaksi wajib tanpa tindakan hapus eksplisit. Jangan mengasumsikan aman dari penghapusan anak secara eksplisit. |
| Pelanggan | Nama unik dan berindeks. Harga unik atas nama, produk dan ID varian default 0. Indeks nama dan ID pelanggan. Kode pelanggan unik terpisah. | Hapus pelanggan membuat FK transaksi kosong dan menghapus harga yang terhubung melalui FK. ID produk dan varian pada harga hanya angka. |
| Transaksi | Nomor TRX opsional unik, indeks pelanggan, status default Paid dan Diproses. Payment berindeks transaksi dan tanggal. `packed` default false. | Hapus transaksi menghapus item, pembayaran dan notifikasi melalui Cascade, melepas tautan request dengan SetNull. ID varian item bukan FK. |
| Request | Kode unik, ID transaksi nullable unik, status awal Menunggu, indeks status dan waktu serta telepon. Detail berindeks request dan produk. | Request → detail dan histori status memakai Cascade. ID varian detail default 0 tanpa FK. |
| Pekerjaan | Nama kelompok dan pengrajin unik. Ketua opsional unik, anggota dan ketua memakai hubungan terpisah. Tarif unik per pengrajin dan produk. Penugasan berindeks item, pengrajin dan tenggat. | FK kelompok dan ketua SetNull. Item → penugasan dan pengrajin → tarif Cascade. Pengrajin yang dirujuk tugas, pekerja dan penerima setoran, penugasan bersetoran dan penerima penarikan dilindungi Restrict. |
| Biaya dan upah | Indeks Expense pada tanggal dan kategori, Setoran pada pekerja, penerima dan tanggal, Penarikan pada pengrajin dan tanggal. | `Penarikan.expenseId?` unik tetapi tanpa FK Expense. Hubungan dikelola aplikasi. Sejumlah identitas pencatat dan aktor log juga disimpan tanpa FK pengguna. |

### Metadata database aktif

**Belum terverifikasi.** Catatan eksplorasi menyebut verifikasi TLS gagal dan akses metadata alternatif tidak terotorisasi. Dalam sesi apply ini tidak tersedia konektor skema terverifikasi atau hasil ekspor metadata aktif. Skrip inspeksi repository menghitung baris tabel sehingga tidak dipakai sebagai pembaca metadata. Tidak ada koneksi DB, pembacaan baris bisnis, perubahan konfigurasi TLS, pemanggilan handler, migrasi atau tindakan pada layanan aktif dalam pemeriksaan ini.

| Cakupan | Bukti yang ada | Dampak dan pemeriksaan tertunda |
|---|---|---|
| Tabel, kolom, tipe, nullability dan default | Hanya Prisma, satu SQL dan DDL lokal | Sebelum perubahan skema, bandingkan katalog metadata lingkungan yang dituju dengan revisi ini. |
| PK, FK, aturan hapus, keunikan dan indeks | Deklarasi lokal dan DDL parsial | Tunda kesimpulan integritas aktif sampai definisi dan aksi referensial dibandingkan, terutama H1. |
| Izin DB, kebijakan akses baris, versi dan riwayat migrasi | Belum ada bukti aktif | Periksa metadata dengan hak minimum serta koneksi tepercaya. Matriks handler tidak membuktikan izin DB. |

Status ini diperbolehkan oleh ruang lingkup 0.1. Untuk verifikasi selanjutnya gunakan pembacaan katalog struktur saja melalui akses sah, tanpa mengekspor isi tabel. Catat waktu, lingkungan, objek yang diperiksa dan selisih. Jangan menyatakan dua lingkungan identik hanya karena client lokal konsisten.

## Matriks 84 operasi API

Semua rute diawali `/api`. Tautan menunjuk fungsi ekspor pada revisi acuan. **Kode**, tanpa pengujian akses terhadap sistem aktif. Data yang dibatasi menurut ID berarti objek dipilih berdasarkan ID. Tidak tampak pembatasan ke pemilik pribadi kecuali disebutkan. Itu dapat sesuai untuk operasional staf bersama, tetapi harus dievaluasi per peran. Efek tulis utama dirinci per baris. Operasi berlog dapat pula memanggil inisialisasi tabel log.

- `S` memakai `requireUser`, sesi valid tanpa daftar peran eksplisit. Termasuk potensi akses Tamu internal.
- `O` dan `OA` memakai `requireRole` untuk Owner saja atau Owner bersama Admin. Tanda `*` berarti pemeriksaan setara memakai `getServerSessionUser` langsung.
- `P` adalah jalur publik yang dimaksudkan untuk login, logout, katalog terbatas, pengajuan atau pelacakan. `Ø` menunjukkan tidak terlihat penjagaan sesi eksplisit dan kebijakan perlu ditinjau. Tanda garis miring memisahkan cabang pada metode yang sama.
- Jumlah menurut penjagaan utama adalah 18 S, 9 O, 44 OA, 1 O*, 3 OA*, 3 P, 4 Ø dan dua metode bercabang. Jumlah 84. Daftar ini tidak menentukan izin di hosting.

| Rute | Metode | Akses | Lingkup objek, data dan efek |
|---|---|---|---|
| [`/akun`](<../../app/(backend)/api/akun/route.ts#L73>) | GET | `S` | Seluruh akun staf, termasuk nama, foto dan peran. Baca daftar, bukan hanya profil sendiri. |
| [`/akun`](<../../app/(backend)/api/akun/route.ts#L89>) | POST | `O` | Akun baru. Simpan identitas dan peran hasil normalisasi. |
| [`/akun`](<../../app/(backend)/api/akun/route.ts#L139>) | PATCH | `S` | Diri sendiri atau Owner atas akun lain, lindungi Owner utama. Ubah profil dan akses, perubahan peran dibatasi. |
| [`/akun`](<../../app/(backend)/api/akun/route.ts#L253>) | DELETE | `O` | Hapus akun target selain diri sendiri dan Owner utama. Cart terkait dapat ikut terhapus. |
| [`/cart`](<../../app/(backend)/api/cart/route.ts#L127>) | GET | `S` | Cart sendiri dan scope pilihan. Baca item, harga, stok dan metadata. |
| [`/cart`](<../../app/(backend)/api/cart/route.ts#L145>) | PUT | `S` | Cart sendiri per scope. Buat atau ganti item dan metadata termasuk label. |
| [`/cart`](<../../app/(backend)/api/cart/route.ts#L224>) | DELETE | `S` | Cart sendiri per scope. Kosongkan item dan reset metadata. |
| [`/dashboard`](<../../app/(backend)/api/dashboard/route.ts#L5>) | GET | `S` | Seluruh transaksi Paid dalam rentang. Baca jumlah dan nilai agregat. |
| [`/harga-pelanggan`](<../../app/(backend)/api/harga-pelanggan/route.ts#L33>) | GET | `S` | Harga khusus pelanggan menurut ID atau nama, tanpa batas per kasir. Baca harga produk dan varian. |
| [`/harga-pelanggan`](<../../app/(backend)/api/harga-pelanggan/route.ts#L64>) | POST | `OA` | Pelanggan, produk dan varian. Upsert pelanggan atau harga. Patokan produk dapat membersihkan harga varian. |
| [`/harga-pelanggan`](<../../app/(backend)/api/harga-pelanggan/route.ts#L104>) | DELETE | `OA` | Pelanggan dan kombinasi item. Resolusi nama dapat membuat pelanggan. Hapus harga berdasar ID dan nama lama. |
| [`/kelompok`](<../../app/(backend)/api/kelompok/route.ts#L10>) | GET | `S` | Semua kelompok beserta ketua dan anggota. Baca rekap. |
| [`/kelompok`](<../../app/(backend)/api/kelompok/route.ts#L57>) | POST | `OA` | Nama dan ketua tervalidasi. Buat kelompok. |
| [`/kelompok`](<../../app/(backend)/api/kelompok/route.ts#L107>) | PATCH | `OA` | Kelompok menurut ID. Ubah nama atau ketua setelah validasi. |
| [`/kelompok`](<../../app/(backend)/api/kelompok/route.ts#L194>) | DELETE | `OA` | Kelompok menurut ID. Hapus bila lolos pemeriksaan anggota. |
| [`/kode-pelanggan`](<../../app/(backend)/api/kode-pelanggan/route.ts#L9>) | GET | `Ø` | Gabungan kode master dan label transaksi serta cart lintas pengguna. Baca daftar. |
| [`/laba-rugi`](<../../app/(backend)/api/laba-rugi/route.ts#L137>) | GET | `O` | Seluruh periode yang dipilih. Baca omzet, penerimaan, pengeluaran dan hasil usaha. |
| [`/laporan`](<../../app/(backend)/api/laporan/route.ts#L5>) | GET | `O*` | Seluruh item Paid pada rentang. Baca rekap produk dan nilai. |
| [`/log-aktivitas`](<../../app/(backend)/api/log-aktivitas/route.ts#L16>) | GET | `S` | Aktivitas seluruh pengguna, filter aksi atau entitas. Baca termasuk metadata. DDL mungkin. |
| [`/log-aktivitas`](<../../app/(backend)/api/log-aktivitas/route.ts#L67>) | DELETE | `O` | Satu ID log, beberapa ID atau semua. Hapus log, DDL mungkin. |
| [`/login`](<../../app/(backend)/api/login/route.ts#L44>) | POST | `P` | Pemohon login. Verifikasi akun, pembatasan percobaan, sesi dan log login. |
| [`/login`](<../../app/(backend)/api/login/route.ts#L153>) | DELETE | `P` | Browser pemanggil. Hapus cookie sesi. |
| [`/notifikasi`](<../../app/(backend)/api/notifikasi/route.ts#L50>) | GET | `S` | Target peran dari query, lintas notifikasi. Baca pesan dan referensi transaksi, DDL mungkin. |
| [`/notifikasi`](<../../app/(backend)/api/notifikasi/route.ts#L98>) | POST | `OA` | Transaksi dan target peran. Upsert pesan. Nama dan peran pengirim dari payload, aktor log dari sesi. DDL mungkin. |
| [`/notifikasi`](<../../app/(backend)/api/notifikasi/route.ts#L182>) | PATCH | `OA` | ID, kumpulan ID atau peran dari payload. Ubah tanda baca, DDL mungkin. |
| [`/notifikasi`](<../../app/(backend)/api/notifikasi/route.ts#L256>) | DELETE | `OA` | ID, kumpulan ID atau peran dari payload. Sembunyikan pesan, DDL mungkin. |
| [`/packing`](<../../app/(backend)/api/packing/route.ts#L10>) | GET | `OA` | Transaksi belum selesai. Baca item, penugasan, setoran dan status centang. |
| [`/packing`](<../../app/(backend)/api/packing/route.ts#L110>) | PATCH | `OA` | Item transaksi menurut ID. Ubah packed dan waktu centang. |
| [`/papan-tugas`](<../../app/(backend)/api/papan-tugas/route.ts#L26>) | GET | `S` | Daftar tugas lintas pengrajin. Baca nota, item, beban dan tenggat. |
| [`/pelanggan`](<../../app/(backend)/api/pelanggan/route.ts#L14>) | GET | `S` | Daftar nama atau master seluruh pelanggan termasuk kontak dan catatan. Baca sesuai filter. |
| [`/pelanggan`](<../../app/(backend)/api/pelanggan/route.ts#L67>) | POST | `OA` | Master toko. Tambah pelanggan dengan nama kanonik. |
| [`/pelanggan`](<../../app/(backend)/api/pelanggan/route.ts#L100>) | PATCH | `OA` | ID pelanggan. Ubah identitas atau catatan dan sinkronkan nama pada harga terkait. |
| [`/pelanggan`](<../../app/(backend)/api/pelanggan/route.ts#L156>) | DELETE | `OA` | ID pelanggan. Hapus master, dampak FK pada harga dan transaksi. |
| [`/pembayaran/[id]`](<../../app/(backend)/api/pembayaran/[id]/route.ts#L16>) | DELETE | `OA` | ID pembayaran. Hapus pembayaran dan hitung ulang status transaksi. |
| [`/pembayaran`](<../../app/(backend)/api/pembayaran/route.ts#L19>) | GET | `OA` | Pembayaran menurut transaksi atau filter. Baca nilai, tanggal dan metode. |
| [`/pembayaran`](<../../app/(backend)/api/pembayaran/route.ts#L64>) | POST | `OA` | Transaksi target. Tambah pembayaran dan perbarui status dari akumulasi. |
| [`/penarikan/[id]`](<../../app/(backend)/api/penarikan/[id]/route.ts#L14>) | DELETE | `OA` | ID penarikan. Batalkan, hapus biaya terkait dan hitung saldo. |
| [`/penarikan`](<../../app/(backend)/api/penarikan/route.ts#L14>) | GET | `OA` | Riwayat dan saldo pengrajin terpilih. Baca penarikan dan nilai setoran penerima. |
| [`/penarikan`](<../../app/(backend)/api/penarikan/route.ts#L47>) | POST | `OA` | Penerima upah yang dipilih. Buat penarikan dan pengeluaran terkait. |
| [`/pengaturan`](<../../app/(backend)/api/pengaturan/route.ts#L101>) | GET | `Ø` | Pengaturan toko ringkas, tampilan atau penuh. Baca identitas, kontak dan logo sesuai cabang. DDL dan inisialisasi baris mungkin. |
| [`/pengaturan`](<../../app/(backend)/api/pengaturan/route.ts#L136>) | POST | `O` | Pengaturan toko tunggal. Simpan profil dan aset, inisialisasi mungkin. |
| [`/pengeluaran/[id]`](<../../app/(backend)/api/pengeluaran/[id]/route.ts#L40>) | PATCH | `OA` | ID biaya. Ubah rincian kecuali terikat pencairan upah. |
| [`/pengeluaran/[id]`](<../../app/(backend)/api/pengeluaran/[id]/route.ts#L151>) | DELETE | `OA` | ID biaya. Hapus kecuali terikat pencairan upah. |
| [`/pengeluaran`](<../../app/(backend)/api/pengeluaran/route.ts#L19>) | GET | `OA` | Pengeluaran toko sesuai filter. Baca kategori dan nilai. |
| [`/pengeluaran`](<../../app/(backend)/api/pengeluaran/route.ts#L85>) | POST | `OA` | Biaya toko. Tambah pengeluaran dan bukti bila ada. |
| [`/pengrajin/[id]`](<../../app/(backend)/api/pengrajin/[id]/route.ts#L26>) | GET | `S` | ID pengrajin. Baca profil dan rincian terkait. |
| [`/pengrajin/[id]`](<../../app/(backend)/api/pengrajin/[id]/route.ts#L114>) | PATCH | `OA` | ID pengrajin. Ubah profil, status, kelompok atau pengaturan upah. |
| [`/pengrajin/[id]`](<../../app/(backend)/api/pengrajin/[id]/route.ts#L249>) | DELETE | `OA` | ID pengrajin. Hapus jika lolos pemeriksaan riwayat. |
| [`/pengrajin/[id]/tarif`](<../../app/(backend)/api/pengrajin/[id]/tarif/route.ts#L20>) | GET | `S` | ID pengrajin. Baca tarif produk. |
| [`/pengrajin/[id]/tarif`](<../../app/(backend)/api/pengrajin/[id]/tarif/route.ts#L72>) | PUT | `OA` | Pasangan pengrajin dan produk. Simpan tarif. |
| [`/pengrajin/[id]/tarif`](<../../app/(backend)/api/pengrajin/[id]/tarif/route.ts#L134>) | DELETE | `OA` | Pasangan pengrajin dan produk. Hapus tarif. |
| [`/pengrajin`](<../../app/(backend)/api/pengrajin/route.ts#L40>) | GET | `S` | Daftar pengrajin sesuai filter. Baca data kerja dan tarif terkait. |
| [`/pengrajin`](<../../app/(backend)/api/pengrajin/route.ts#L118>) | POST | `OA` | Master pengrajin. Buat profil dan pengaturan awal. |
| [`/penugasan/[id]`](<../../app/(backend)/api/penugasan/[id]/route.ts#L17>) | PATCH | `OA` | ID tugas. Ubah alokasi atau tenggat tunduk pada setoran dan sisa. |
| [`/penugasan/[id]`](<../../app/(backend)/api/penugasan/[id]/route.ts#L181>) | DELETE | `OA` | ID tugas. Hapus saat tidak terikat setoran. |
| [`/penugasan`](<../../app/(backend)/api/penugasan/route.ts#L15>) | POST | `OA` | Item transaksi dan pengrajin. Buat alokasi dengan batas sisa. |
| [`/penugasan`](<../../app/(backend)/api/penugasan/route.ts#L139>) | GET | `OA` | Daftar tugas sesuai filter. Baca jumlah dan referensi item. |
| [`/piutang/lunas-massal`](<../../app/(backend)/api/piutang/lunas-massal/route.ts#L25>) | POST | `OA` | Transaksi piutang terpilih. Catat pembayaran pelunasan dan status per transaksi. |
| [`/piutang`](<../../app/(backend)/api/piutang/route.ts#L25>) | GET | `S` | Seluruh piutang sesuai filter. Baca sisa dan informasi transaksi. |
| [`/produk/[id]`](<../../app/(backend)/api/produk/[id]/route.ts#L8>) | DELETE | `OA` | ID produk. Hapus permanen langsung, efek FK dan log bila berhasil. |
| [`/produk/[id]/variants`](<../../app/(backend)/api/produk/[id]/variants/route.ts#L9>) | GET | `Ø` | ID produk. Baca daftar varian termasuk nilai harga. |
| [`/produk/[id]/variants`](<../../app/(backend)/api/produk/[id]/variants/route.ts#L25>) | POST | `OA` | Produk induk dan nama unik. Tambah varian, harga, foto dan urutan. |
| [`/produk/[id]/variants`](<../../app/(backend)/api/produk/[id]/variants/route.ts#L91>) | PATCH | `OA` | ID varian diverifikasi terhadap produk. Ubah nama, harga atau foto. |
| [`/produk/[id]/variants`](<../../app/(backend)/api/produk/[id]/variants/route.ts#L138>) | DELETE | `OA` | ID varian diverifikasi terhadap produk. Hapus varian. |
| [`/produk`](<../../app/(backend)/api/produk/route.ts#L39>) | GET | `P / Ø` | Katalog publik aktif memakai daftar kolom terbatas. Cabang internal aktif atau arsip membaca master, stok, harga dan varian. |
| [`/produk`](<../../app/(backend)/api/produk/route.ts#L90>) | POST | `OA` | Master produk. Buat harga, stok, foto dan varian bila ada. |
| [`/produk`](<../../app/(backend)/api/produk/route.ts#L139>) | PATCH | `OA` | ID produk. Arsip, pulihkan atau ubah master. Harga, satuan dan daftar varian pada jalur ini dibatasi Owner. |
| [`/produk`](<../../app/(backend)/api/produk/route.ts#L241>) | DELETE | `O` | ID produk. Hapus baris request dan transaksi kemudian produk dalam transaksi DB. |
| [`/request-pesanan`](<../../app/(backend)/api/request-pesanan/route.ts#L123>) | GET | `P / OA*` | Kode orderan saja menampilkan isi tanpa kontak dan nilai jika status bukan Menunggu. TRX dengan telepon cocok menampilkan pelacakan. Daftar internal menyamarkan telepon untuk Admin. |
| [`/request-pesanan`](<../../app/(backend)/api/request-pesanan/route.ts#L449>) | POST | `P` | Pembeli memasukkan kontak dan item. Validasi, buat request dan pemberitahuan. |
| [`/request-pesanan`](<../../app/(backend)/api/request-pesanan/route.ts#L530>) | PUT | `Ø` | Kode dan status Menunggu, tanpa sesi staf. Ganti detail request serta hitung total. |
| [`/request-pesanan`](<../../app/(backend)/api/request-pesanan/route.ts#L610>) | PATCH | `OA*` | ID request. Tolak atau terima, tetapkan harga, bentuk transaksi dan kurangi stok saat diterima. |
| [`/setoran/[id]`](<../../app/(backend)/api/setoran/[id]/route.ts#L15>) | DELETE | `OA` | ID setoran. Hapus setoran, hitung saldo penerima dan beri peringatan bila negatif. |
| [`/setoran`](<../../app/(backend)/api/setoran/route.ts#L23>) | POST | `OA` | ID tugas. Buat setoran, simpan tarif dan penerima untuk hak upah. |
| [`/status-pesanan`](<../../app/(backend)/api/status-pesanan/route.ts#L21>) | GET | `OA*` | Transaksi aktif lintas toko. Baca rincian, telepon disamarkan bagi Admin. |
| [`/status-pesanan`](<../../app/(backend)/api/status-pesanan/route.ts#L70>) | PATCH | `OA*` | ID transaksi. Ubah status atau nama pengrajin lama, catat histori request bila sesuai. |
| [`/transaksi/bulk-delete`](<../../app/(backend)/api/transaksi/bulk-delete/route.ts#L6>) | POST | `O` | Kumpulan ID transaksi. Hapus massal dengan efek relasi. |
| [`/transaksi`](<../../app/(backend)/api/transaksi/route.ts#L256>) | GET | `S` | ID atau filter histori. Baca detail, pembayaran dan data request, telepon penuh khusus Owner. |
| [`/transaksi`](<../../app/(backend)/api/transaksi/route.ts#L320>) | POST | `OA` | Transaksi toko. Simpan item, pembayaran bila lunas, pelanggan, harga khusus dan stok sesuai opsi. |
| [`/transaksi`](<../../app/(backend)/api/transaksi/route.ts#L417>) | PATCH | `OA` | ID transaksi. Isi nota khusus Owner. Admin dapat mengubah status kirim sesuai batas. Hitung ulang status pembayaran saat diperlukan. |
| [`/transaksi`](<../../app/(backend)/api/transaksi/route.ts#L553>) | DELETE | `O` | ID transaksi. Hapus histori beserta dampak relasi. |
| [`/upah`](<../../app/(backend)/api/upah/route.ts#L12>) | GET | `O` | Rekap upah dan saldo lintas pengrajin. Baca data keuangan. |
| [`/upload/produk`](<../../app/(backend)/api/upload/produk/route.ts#L8>) | POST | `S` | Pengunggah bersesi. Tulis media produk ke penyimpanan, tanpa pembatasan ke pemilik produk di handler. |
| [`/upload/struk`](<../../app/(backend)/api/upload/struk/route.ts#L10>) | POST | `OA` | Pengunggah operasional. Tulis foto bukti pengeluaran ke penyimpanan. |

### Selisih terhadap harden-api-auth

Bandingkan [delta api-authorization](../../openspec/changes/harden-api-auth/specs/api-authorization/spec.md), [helper akses](../../lib/apiAuth.ts), [sesi](../../lib/serverSession.ts) dan [bagian 13](../../LINA_FLOWERS_MASTER_CONTEXT.md#13-keamanan-dan-risiko-teknis). Bukti ini berupa analisis lokal. Phase 0.2 perlu menguji izin yang semestinya secara terisolasi.

| ID | Bukti saat ini | Tindak lanjut untuk 0.2 |
|---|---|---|
| A1 | Daftar publik tidak menegakkan pemeriksaan otomatis. GET internal produk, varian, kode pelanggan serta pengaturan memerlukan tinjauan. GET request punya cabang kode saja di luar deskripsi kode dan telepon. PUT request lama bergantung pada kode dan status. | Bedakan pembacaan publik minimum, verifikasi kepemilikan dan hak internal. Uji respons termasuk harga saat request ditolak dan rincian stok di pesan galat. Pertahankan kontak publik yang diperlukan. |
| A2 | Akun dibaca setiap sesi. PATCH memisahkan profil sendiri dari hak Owner. Normalisasi peran tidak dikenal jatuh ke Admin. Unggah produk hanya mensyaratkan sesi. Akses tulis harga melalui varian dan produk, serta izin kedua jalur hapus produk berbeda. | Cocokkan dengan kewenangan Owner dan operasi bersama. Uji sesi kosong, Tamu, Admin dan Owner, termasuk ruang data piutang, pelanggan, log, dashboard dan transaksi. |
| A3 | Cart memakai identitas sesi dan scope. Log notifikasi memakai aktor sesi tetapi pengirim bisnis serta target baca atau ubah bisa berasal dari input. Nama kasir transaksi juga berbeda dari identitas aktor log. | Pertahankan isolasi cart dan uji batas antarperan. Pisahkan label bisnis dari identitas tepercaya. |
| A4 | Sesi memiliki sumber rahasia cadangan. Delta meminta sumber khusus dan penolakan bila tidak tersedia. | Periksa konfigurasi tanpa mencetak nilainya. Sertakan pengujian kondisi konfigurasi tidak lengkap pada lingkungan uji 0.2. |

## H1 · Histori, arsip dan penghapusan

### Urutan mutasi yang perlu dilindungi

Analisis statis saja. Tidak ada penghapusan, perubahan dokumen lama atau permintaan uji terhadap toko. Ini peta dampak untuk POS-08, bukan petunjuk menjalankan penghapusan.

| Lokasi | Urutan dalam kode | Dampak dan batas keutuhan |
|---|---|---|
| [Produk, PATCH](<../../app/(backend)/api/produk/route.ts#L139>) | Aksi `arsipkan` atau `batalkanArsip` mengubah `isArchived`, mencatat log lalu mengembalikan hasil. | Jalur yang dipertahankan. Master dan relasi tetap ada. Katalog aktif memfilter arsip. Pemulihan cart dan pemilihan ulang produk lama tetap perlu diuji terpisah. |
| [Produk, DELETE koleksi](<../../app/(backend)/api/produk/route.ts#L241>) | Baca produk. Dalam satu transaksi DB, hapus `OrderRequestItem`, lalu `TransactionItem`, kemudian `Product`. Sesudah berhasil bersihkan foto dan catat log. | **Kesenjangan H1.** Detail dapat hilang meski total kepala transaksi dan Payment masih ada. Cascade item dapat menghapus penugasan. Restrict pada setoran dapat menggagalkan transaksi terkait, tanpa melindungi seluruh kasus lain. |
| [Produk, DELETE per ID](<../../app/(backend)/api/produk/[id]/route.ts#L8>) | Hapus master langsung, lalu bersihkan foto dan catat log bila berhasil. | FK wajib yang benar-benar terpasang dapat menahan operasi. Tidak terlihat keputusan eksplisit berdasarkan histori atau arahan arsip yang setara. Peran berbeda dari jalur koleksi. |
| [Varian melalui produk](<../../app/(backend)/api/produk/route.ts#L175>) dan [handler varian](<../../app/(backend)/api/produk/[id]/variants/route.ts>) | Ketika Owner mengirim daftar, varian lama yang tidak ikut dapat dihapus, lainnya diperbarui atau dibuat. Handler varian juga mengizinkan perubahan atau hapus terpisah dengan pemeriksaan induk. | Nama yang tersalin bisa bertahan. Referensi angka, foto varian, harga khusus dan baris cart lama perlu dicek saat varian hilang. |
| [Transaksi](<../../app/(backend)/api/transaksi/route.ts#L417>) dan [hapus massal](<../../app/(backend)/api/transaksi/bulk-delete/route.ts>) | Edit isi oleh Owner dapat menghapus item yang dikeluarkan dari nota. Hapus transaksi tunggal atau massal memakai ID transaksi. | Bedakan koreksi transaksi yang sengaja diminta dari penghapusan produk. Dampak FK meliputi pembayaran, notifikasi, item, tugas, serta pelepasan request. H1 tidak memberi izin melakukan koreksi. |

Penghapusan master juga dapat membawa varian, tarif produk dan item cart. Penghapusan detail secara eksplisit dapat meniadakan perlindungan yang diharapkan dari FK, bahkan ketika transaksi DB berhasil utuh secara teknis. `CustomerPrice.productId` dapat kehilangan rujukan. Foto yang dibersihkan setelah commit perlu dinilai terpisah dari pemulihan baris DB.

**Target 0.3.** Untuk produk aktif maupun arsip, pada setiap peran dan jalur, tolak sebelum mutasi bila histori berisiko, pertahankan seluruh isi dan arahkan ke arsip yang sudah tersedia. Cocokkan identitas dan jumlah baris, bukan hanya jumlah rupiah.

### Enam rincian dari sumber hingga cetak ulang

Bukti utama ada pada [pembentukan item POS](<../../app/(backend)/api/transaksi/route.ts#L86>), [penerimaan request](<../../app/(backend)/api/request-pesanan/route.ts#L708>), [riwayat](<../../app/(frontend)/penjualan/page.tsx#L632>), [laporan item](<../../app/(backend)/api/laporan/route.ts#L29>), [nota A4](../../lib/notaDocument.ts#L384) dan [termal](../../lib/strukTermalCanvas.ts#L199).

| Nilai H1 | Request dan transaksi tersimpan | Laporan, nota dan risiko |
|---|---|---|
| Nama produk | Request menyalin `productName`. Item transaksi menyimpan ID produk tanpa snapshot nama. | Riwayat dan laporan memakai relasi `product.nama_produk`. Nama sekarang dapat berubah. Tampilan cadangan ketika relasi hilang tidak membuktikan nama asli. |
| Variasi | ID informatif dan `variantName` pada kedua detail. `label` transaksi terpisah dari varian. | Cetak memakai nama tersimpan bila ada. Mode Aneka dapat memakai kolom varian untuk label lama. Rekap per produk tidak merinci tiap varian. |
| Harga | POS menyimpan `harga` efektif dari cart sebagai `basePrice`. Request menyimpan `unitPrice` yang dapat direvisi saat penerimaan dan disalin ke item. | Harga satuan cetak berasal dari subtotal dibagi jumlah positif, lalu diformat. Jangan tambahkan `priceModifier` varian lagi. Harga acuan sebelum negosiasi belum tentu dapat dibuktikan. |
| Jumlah | `quantity` menjadi `jumlah`. | Rekap produk menjumlahkan jumlah mentah. Mencampur gross dan pcs dapat menghasilkan angka yang bukan jumlah fisik. |
| Satuan | POS menyalin `satuanPesan` ke `satuanHarga` dengan cadangan pcs. Request belum memiliki satuan dan rasio tersendiri. Jalur penerimaan menggunakan default item bila satuan tidak diisi. | Dokumen mengubah tampilan setengah gross menjadi pecahan gross. Nilai default tidak membuktikan unit historis bila dulu tidak tercatat. |
| Subtotal | POS menyimpan harga efektif × jumlah. Request menghitung ulang nilai konfirmasi sebelum membuat transaksi. | Nota membaca subtotal baris dan total transaksi. Rekap item Paid menjumlahkan subtotal. Dashboard membaca kepala transaksi Paid. Bandingkan keduanya dengan periode dan filter sama. |

**Batas bukti.** Tidak ditemukan model pengadaan atau pembelian terpisah di 24 model lokal. Telusuri sisi pembelian pelanggan melalui detail request, transaksi dan dokumen yang berhubungan. Catat sumber lain sebagai belum terverifikasi. Jangan menyamakan pengeluaran bahan dengan histori pembelian berbaris atau mengisi nama lama dari dugaan. Bila suatu nilai historis tidak dapat dibuktikan, tandai kesenjangan, lindungi data yang tersisa dan cegah operasi berisiko.

## P1 · Produksi, packing dan pengiriman

Pengrajin dapat mengambil pekerjaan langsung atau dikoordinasikan di luar aplikasi. Papan Tugas dan setoran belum dipakai rutin. [Packing GET](<../../app/(backend)/api/packing/route.ts#L80>) mensyaratkan minimal satu baris bertugas dan seluruh baris bertugas lengkap untuk indikator `siapDipacking`. Lengkap berarti total disetor minimal sebesar total **ditugaskan**. [PATCH](<../../app/(backend)/api/packing/route.ts#L110>) mencatat centang dan waktunya. [UI packing](<../../app/(frontend)/packing/page.tsx#L277>) membedakan indikator dari jumlah item dicentang. Ini sejalan dengan [delta packing-readiness](../../openspec/changes/label-packing-kesiapan-setoran/specs/packing-readiness/spec.md) untuk baris tanpa tugas.

| Jalur | Kesiapan fisik yang harus diperiksa | Indikator menurut kode | Centang packing | Kirim dan selesai |
|---|---|---|---|---|
| Manual | Seluruh barang dibuat tanpa catatan, staf memeriksa kesesuaian. | Tanpa penugasan, indikator nota false. Ini tidak membuktikan barang kurang. | Bisa dicentang per baris tanpa tugas. | Perbarui status saat siap hingga selesai tanpa setoran atau administrasi upah wajib. |
| Tercatat | Dari 10 diminta dan ditugaskan, baru 6 disetor. | Menunggu 4 lagi. Jika ada cacat, jumlah disetor saja tidak cukup untuk menyatakan barang layak. | Centang berdiri sendiri dari jumlah setoran. | Pastikan kekurangan ditindaklanjuti. Status tidak membuktikan pemeriksaan mutu. |
| Campuran | 10 diminta, 6 ditugaskan dan sudah disetor, 4 dikerjakan manual. Bedakan saat 4 belum ada dan saat 4 sudah diperiksa. | Jika hanya satu baris, indikator bisa true pada kedua situasi karena 6 dari 6 tugas lengkap. | Centang setelah staf memastikan 10 benar-benar siap. | Penuhi 10 sekali. Cocokkan setoran susulan dengan pekerjaan yang sama. |

[Status pengiriman](<../../app/(backend)/api/status-pesanan/route.ts#L70>) menerima status yang diizinkan termasuk Sedang Disiapkan, Siap Dikirim, Dikirim dan Selesai. Nama pengrajin lama terpisah dari relasi tugas. Jalur ini tidak memeriksa pelunasan upah. [Perubahan status transaksi](<../../app/(backend)/api/transaksi/route.ts#L449>) memiliki aturan tambahan untuk Admin. Tabel menjelaskan keputusan operasional P1, bukan bukti alur QC retail atau rekonsiliasi produksi manual sudah diimplementasikan.

Pertahankan [penugasan](<../../app/(backend)/api/penugasan/route.ts>), [setoran](<../../app/(backend)/api/setoran/route.ts>), [pencairan](<../../app/(backend)/api/penarikan/route.ts>) dan saldo lama. Ketika modul dipakai, tarif produk atau cadangan serta penerima tetap relevan. Ketika tidak dipakai, jangan membuat tugas atau nilai upah semu. Rumus upah retail tetap ditunda.

## S1 · Peta ketergantungan stok

Contoh di bawah menganggap produk aktif, jumlah pesanan positif dalam batas biasa, dan varian valid. Hasil merupakan konsekuensi kode. Tidak ada perubahan nilai stok untuk memeriksanya.

| Jalur | Pembacaan atau mutasi | Nilai 99999 dibanding nol dan nilai tidak tersedia |
|---|---|---|
| [Master](<../../app/(frontend)/produk/page.tsx#L1164>) dan [API](<../../app/(backend)/api/produk/route.ts#L108>) | Input angka wajib. POST dan edit umum mengonversi melalui `Number(data.stok)`. Model Int wajib. Arsip hanya mengubah flag. | Angka disimpan apa adanya. Form kosong tertahan. Pada konversi langsung string kosong atau null menjadi nol, field hilang menjadi NaN sehingga tidak sah untuk Int. Jangan menimpa data lama. |
| [Katalog](<../../app/(frontend)/page.tsx#L520>) dan [GET produk](<../../app/(backend)/api/produk/route.ts#L39>) | Produk aktif dipetakan ke `tersedia = stok > 0`. Tamu mendapat boolean, internal mendapat angka. | 99999 lolos syarat ini. Nol memunculkan habis. Tanpa nilai positif tidak ada bukti tersedia. Tombol pesan juga memerlukan konfigurasi katalog. |
| [Produk internal](<../../app/(frontend)/produk/page.tsx#L363>) dan [store POS](../../lib/store.ts#L53) | Tolak atau batasi penambahan, penambahan ulang dan perubahan jumlah per baris. [POS](<../../app/(frontend)/pos/page.tsx#L736>) meneruskan stok master ke item varian. | Angka besar memberi batas semu. Nol tidak lolos tambah awal. Nilai hilang tidak memenuhi uji positif, perbandingan lain dengan nilai tak terdefinisi tidak dapat dianggap validasi konsisten. |
| [Cart SQL](<../../app/(backend)/api/cart/route.ts#L77>) | Saat memuat, JOIN produk, filter stok positif, jumlah terkecil antara nilai tersimpan dan stok. PUT menyimpan kembali isi cart. | 99999 masih membatasi bila terlampaui. Nol atau produk yang tidak dapat di-join menghilangkan baris dari hasil. Filter stok tidak menjamin status arsip. |
| [Request POST dan PUT](<../../app/(backend)/api/request-pesanan/route.ts#L394>) | Gabungkan jumlah per produk lintas varian sebelum dibandingkan. Pesan kesalahan dapat memuat jumlah internal. | Jumlah kecil melewati 99999. Nol gagal untuk permintaan positif. ID produk yang tidak ditemukan gagal validasi. Belum ada reservasi pada tahap ini. |
| [Terima request](<../../app/(backend)/api/request-pesanan/route.ts#L691>) | Periksa ulang produk dan jumlah. Dalam transaksi kurangi per baris dengan syarat stok cukup. | Angka besar berkurang. Bila nol, tidak cukup atau produk hilang, penerimaan tidak dapat diasumsikan berhasil. |
| [Penjualan POS](<../../app/(backend)/api/transaksi/route.ts#L374>) | Kurangi `quantity` per item kecuali `adjustStock` false. Tidak tampak konversi ke pcs atau syarat cukup di decrement ini. [Input histori manual](../../components/ManualTransactionModal.tsx#L473) menonaktifkannya. | Rumus pada stok 99999 dengan 1 gross mengurangi 1, bukan 144. Jika alur mencapai decrement dari nol, nilai negatif mungkin terjadi. Produk hilang berisiko gagal setelah penulisan transaksi. |
| Koreksi transaksi | PATCH item dan DELETE transaksi tidak menampilkan penyesuaian stok balik yang setara. | Angka tersisa tidak dapat merekonstruksi barang fisik maupun kapasitas produksi. |

**Target 1.1.** Pisahkan keputusan MTO dari angka stok di setiap jalur di atas, termasuk setelah reload, pergantian varian dan validasi akhir. Gunakan status manual dan waktu produksi. Pertahankan nilai lama dan regresi kasir, tanpa penghapusan kolom, reset massal, penandaan otomatis berdasarkan nilai atau pengurangan wajib pada MTO.
