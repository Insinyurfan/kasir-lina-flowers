## Context

Lihat [alasan perubahan](proposal.md#why) dan [keputusan H1, P1, S1](../../../../LINA_FLOWERS_MASTER_CONTEXT.md#11-klarifikasi-operasional-terbaru). Titik awal eksplorasi pada `fcea800` memuat 24 model Prisma, 40 berkas API dan 84 operasi HTTP. Angka ini adalah pembanding untuk pemeriksaan selanjutnya. Bukti lokal belum membuktikan keadaan database aktif. Pemeriksaan terdahulu terkendala validasi TLS dan izin metadata.

Perilaku kasir bergantung pada handler, komponen, utilitas harga, relasi Prisma dan query SQL. Beberapa jalur pada pengaturan, notifikasi dan log aktivitas memuat DDL. Permintaan baca melalui aplikasi tidak dapat diasumsikan bebas efek samping. Di sisi operasional, angka stok dan kelengkapan penugasan juga tidak mewakili keadaan barang fisik.

## Goals / Non-Goals

**Goals**

- Setiap kondisi yang dilindungi dapat ditelusuri dari contoh masukan ke sumber data, jalur operasi, keluaran dan bukti pemeriksaan.
- Peninjau dapat membedakan perilaku yang harus dipertahankan, ketidaksesuaian yang harus diperbaiki pada fase pemiliknya dan area yang belum terverifikasi.
- Kasus dapat dipakai kembali tanpa data pribadi, akun produksi atau perintah destruktif.

**Non-Goals**

- Tidak menulis aplikasi, test runner, fixture database, skrip pengisi data, migrasi atau konfigurasi layanan. Tidak menjalankan skenario mutasi, pembelian, pembayaran, cetak fisik atau pemulihan sistem.
- Tidak mengganti kebijakan akses, menangani penghapusan di server, mengubah struktur snapshot, mengubah perhitungan grosir, menonaktifkan stok, menetapkan upah retail atau mengubah checklist. Semua perubahan runtime tetap mengikuti roadmap.
- Tidak mengubah change aktif lain, membuat roadmap kedua atau mengangkat rancangan yang belum disetujui menjadi aturan bisnis.

## Decisions

### 1. Satu acuan bertanggal dengan bukti terpisah

Saat apply, rencanakan tiga dokumen dalam `docs/baseline/`. Nama ini usulan lokasi hasil Phase 0.1. Belum ada dokumen hasil yang dibuat saat propose.

| Dokumen | Isi minimum |
|---|---|
| `pos-dan-database.md` | Revisi, tanggal WIB, sumber, cakupan verifikasi, peta relasi dan izin, ketergantungan lintas modul, temuan serta fase penanggung jawab. |
| `kasus-regresi.md` | ID, prasyarat, data sintetis, langkah pemeriksaan, hasil menurut kode, pengamatan jika tersedia, target pemilik, bukti dan batas uji. |
| `verifikasi-dan-pemulihan.md` | Urutan pemeriksaan, hitungan kontrol, kriteria berhenti, prosedur kembali, pemeriksaan konsistensi dan kekurangan bukti. |

Gunakan tautan ke bagian 3–5, 13–17 master context untuk fakta yang stabil. Periksa perubahan sejak revisi acuan, tanpa menyalin ulang seluruh master context. Alternatif menyimpan semua bukti di dalam direktori change menyulitkan pemakaian ulang sesudah pengarsipan.

Untuk tiap temuan catat sumber relatif dan simbol, serta kategori **dibaca dari kode**, **diuji dengan hasil tercatat**, **metadata terverifikasi**, atau **belum terverifikasi**. Pisahkan status kesesuaian terhadap keputusan pemilik. Hasil baca kode yang membuktikan adanya risiko tidak boleh ditandai sebagai skenario aman yang sudah lulus.

### 2. Pemetaan skema dan operasi dengan akses minimum

Bandingkan `prisma/schema.prisma`, skema client lokal jika tersedia, riwayat SQL, relasi yang hanya dijaga aplikasi, serta DDL runtime. Catat PK, FK, nullability, default, keunikan, indeks dan tindakan saat relasi dihapus. Bedakan ketidaksesuaian yang diketahui dari data yang belum dapat dibandingkan.

Gunakan metadata skema aktif hanya bila tersedia melalui akses baca yang sah, koneksi terverifikasi dan tanpa mengambil baris bisnis. Hindari jalur yang mengeksekusi DDL dan jangan mengurangi verifikasi koneksi. Jika akses tidak tersedia, tulis cakupan lokal, alasan, pemeriksaan yang tertunda dan dampaknya sebelum perubahan struktur. Alternatif menebak kecocokan dari Prisma Client dapat menyembunyikan selisih migrasi.

Untuk setiap pasangan rute dan metode dari bagian 17, petakan cabang publik atau internal, pemeriksaan sesi, peran, kepemilikan objek, kelompok kolom dan efek tulis. Pisahkan kebijakan di `lib/apiAuth.ts` dari pemeriksaan yang benar-benar dipanggil. Hubungkan selisih dengan `harden-api-auth` dan Phase 0.2. Jangan menyimpulkan rute aman berdasarkan menu yang disembunyikan.

### 3. Histori dan arsip sebagai batas penerimaan H1

Petakan dari `Product` dan `ProductVariant` ke `OrderRequestItem`, `TransactionItem`, transaksi, pembayaran, penugasan, setoran, laporan, nota dan cetak ulang. Periksa arsip, pulihkan, hapus koleksi, hapus per ID, penggantian varian dan jalur hapus terkait. Bedakan aksi eksplisit, efek cascade dan referensi yang dibatasi. Catat jika tidak ditemukan model pembelian terpisah tanpa menciptakan struktur baru.

- `app/(backend)/api/produk/route.ts` memiliki aksi arsip yang dapat dipakai kembali dan jalur hapus yang menghapus baris request dan transaksi lebih dulu. `app/(backend)/api/produk/[id]/route.ts` memiliki jalur hapus lain. Memeriksa tombol saja tidak mencakup keduanya.
- `TransactionItem` menyimpan nama varian tetapi belum memiliki salinan nama produk. Periksa sumber tiap kolom hingga `app/(frontend)/penjualan/page.tsx` dan `lib/strukTermalCanvas.ts`. Jangan menganggap data yang diambil dari master hari ini sebagai bukti nama pada saat penjualan.
- Kasus pembanding memakai minimal satu produk bertransaksi dengan varian dan satu tanpa varian. Bandingkan identitas serta jumlah baris, nama produk, variasi, harga efektif, jumlah, satuan, subtotal, total nota, pembayaran, saldo dan angka laporan. Memeriksa total nota saja dapat melewatkan baris hilang.
- Target Phase 0.3 adalah penolakan sebelum perubahan data bila histori berisiko dan arahan ke fitur arsip, termasuk bila produk sudah diarsipkan. Tidak boleh ada perubahan histori pembelian atau penjualan akibat penghapusan produk. Phase 0.1 mencatat kesenjangan secara statis tanpa mencoba menghapus produk.

### 4. Pisahkan kesiapan barang, administrasi pengrajin dan stok

| Kasus | Acuan dan batas penerimaan |
|---|---|
| P1 manual | Seluruh barang sudah diperiksa. Tidak ada tugas, setoran atau upah tercatat. Dokumentasikan jalur dari produksi sampai selesai, termasuk packing dan pengiriman. Tidak boleh membutuhkan entri fiktif. |
| P1 tercatat | Telusuri pembagian, setoran sebagian, penyelesaian, penerima, saldo dan penarikan. Pertahankan perhitungan lama sebagaimana teramati. Tidak menentukan tarif retail. |
| P1 campuran | Contoh 6 pcs tercatat dan 4 manual dari 10 pcs. Bedakan 6 yang tersedia dari 10 yang sudah diperiksa. Setoran susulan tidak boleh menggandakan pekerjaan. |
| S1 stok | Petakan pembacaan, validasi, filter, pengurangan dan penulisan stok pada produk, katalog, cart, POS, request dan transaksi. Bandingkan `99999` dan nol untuk produk yang sama. Catat batas field wajib jika stok kosong tidak didukung. |
| S1 target MTO | Status manual dan waktu yang diatur menentukan kelayakan MTO. Tidak mengonversi nilai lama menjadi stok fisik atau kapasitas. Pertahankan data dan perilaku kasir saat ketergantungan dilepas bertahap di Phase 1.1. |

Pada `api/packing`, indikator kesiapan berdasar setoran dan hak mencentang merupakan dua hal berbeda. Bandingkan dengan delta [packing-readiness](../../label-packing-kesiapan-setoran/specs/packing-readiness/spec.md) tentang baris tanpa tugas. Menggunakan indikator itu sebagai syarat mutlak akan menutup jalur manual. Catat temuan untuk Phase 5.2, terpisah dari regresi upah lama.

### 5. Kasus POS dan pemulihan yang dapat diulang

Pertahankan ID POS-01 sampai POS-10 dari master context. Kaitkan H1 dengan POS-08, P1 dengan POS-09 dan MTO-11, S1 dengan MTO-01. Tambahkan variasi per kasus bila diperlukan. Tulis keluaran yang dapat dibandingkan, misalnya Rp216.000 per gross menghasilkan Rp18.000 per lusin dengan konversi lama. Bedakan contoh harga retail independen dari pembanding kasir.

Sertakan transaksi sebagian dibayar, pelunasan lintas hari WIB, laporan penjualan dan kas, nota A4, cetak termal 58 mm, label dan surat jalan. Catat bagian yang belum diuji secara fisik. Skrip `scripts/uji-perhitungan.mts` hanya memberi bukti untuk perhitungan yang dicakup. Pilihan menjalankan uji menyeluruh pada toko aktif ditinggalkan karena dapat mengubah data atau mengganggu operasi.

## Risks / Trade-offs

- **[Acuan keliru dianggap kontrak yang benar]** → Pisahkan hasil saat ini, keputusan pemilik dan fase perbaikan pada setiap ketidaksesuaian.
- **[Metadata aktif belum terjangkau]** → Terbitkan acuan lokal dengan batas verifikasi eksplisit. Pertahankan pemeriksaan aktif sebagai prasyarat sebelum perubahan struktur terkait.
- **[Data sensitif ikut terdokumentasi]** → Pakai angka dan identitas sintetis, deskripsikan izin tanpa nilai rahasia, jangan salin payload, nota atau rekaman pelanggan.
- **[Skenario tertulis dianggap sudah dijalankan]** → Cantumkan metode dan hasil nyata jika diuji. Tandai simulasi, rencana dan uji tertunda secara terpisah.
- **[Ketergantungan arsip terhadap lokasi file]** → Dokumen hasil mengacu ke sumber repository dan ID change, dengan tautan yang diperiksa kembali bila lokasi change berubah.

## Migration Plan

Tidak ada migrasi maupun rilis runtime di Phase 0.1. Saat apply, tinjau perubahan dokumentasi dengan membandingkan revisi dan kelengkapan kasus. Jika hasil dokumentasi keliru, koreksi atau kembalikan hanya bagian dokumentasi terkait tanpa menyentuh data toko.

Rencana pemulihan untuk fase implementasi selanjutnya mencantumkan kondisi berhenti, versi aplikasi kompatibel, status cadangan dan uji pemulihan terisolasi, serta cara mencocokkan jumlah baris, enam nilai historis, total, pembayaran, piutang dan cetak ulang. Perhitungkan transaksi baru setelah titik cadangan. Tidak ada perintah untuk menimpa database aktif.
