## Context

Lihat [tujuan Phase 0.3](proposal.md#why), [keputusan H1, P1 dan S1](../../../../LINA_FLOWERS_MASTER_CONTEXT.md#11-klarifikasi-operasional-terbaru), [kontrak akses](../../../specs/internal-api-boundaries/spec.md) dan [skenario penerimaan](specs/sales-history-integrity/spec.md). Pemeriksaan mencakup sumber lokal sesudah Phase 0.2. Keadaan FK dan kelengkapan data di layanan aktif belum diverifikasi.

| Sumber | Fakta yang memengaruhi desain |
|---|---|
| [Produk](<../../../../app/(backend)/api/produk/route.ts>) dan [produk per ID](<../../../../app/(backend)/api/produk/[id]/route.ts>) | Kedua jalur hapus sudah memeriksa Owner. Jalur koleksi menghapus item request dan transaksi lebih dahulu. Jalur per ID mengandalkan kegagalan hapus master. |
| [Varian](<../../../../app/(backend)/api/produk/[id]/variants/route.ts>) dan PATCH koleksi | Ada jalur hapus langsung dan penghapusan tersirat saat varian tidak dikirim dalam daftar pengganti. Foto lama dibersihkan setelah mutasi. |
| [Skema](../../../../prisma/schema.prisma) | Relasi produk pada detail wajib. Rujukan varian berupa angka. Harga pelanggan menyimpan ID tanpa FK ke produk. Cart dan tarif dapat ikut hilang saat master dihapus. Penghapusan item dapat menghapus tugas. Setoran memiliki pembatas penghapusan tersendiri. |
| [Transaksi](<../../../../app/(backend)/api/transaksi/route.ts>), [penerimaan request](<../../../../app/(backend)/api/request-pesanan/route.ts>) dan [pencocokan item](../../../../lib/transactionItems.ts) | Request menyimpan nama. Transaksi mengandalkan nama master. Pencocokan saat koreksi mempertahankan ID menurut produk, varian, label dan satuan. Sejumlah langkah penjualan POS terjadi setelah pembuatan transaksi. |

## Goals / Non-Goals

**Sasaran teknis**

- Satu keputusan integritas untuk produk aktif maupun arsip. Tolak sebelum mutasi jika ada potensi kehilangan data. Pastikan penghapusan dan pencatatan baru mempunyai urutan yang dapat dibuktikan.
- Simpan identitas serta nilai efektif per baris. Jadikan data yang terbukti stabil sebagai sumber untuk riwayat dan semua format dokumen. Pertahankan kompatibilitas pembaca lama.

**Di luar batas**

- Tidak mengubah izin koreksi atau hapus transaksi oleh Owner, konversi stok, aturan upah, definisi periode laporan, pengelolaan akun atau kanal retail. Tidak menghapus catatan lama, mengubah harga lama secara massal atau membuat modul pengadaan baru.
- Foto dan tampilan merek tidak termasuk enam nilai H1. Tidak menjanjikan salinan piksel cetakan lama. Penghapusan ditolak tidak boleh memicu pembersihan media.

## Decisions

### 1. Satu pemeriksaan di server

Sesudah pemeriksaan sesi dan peran Phase 0.2, validasi ID positif, kecocokan induk dan varian serta bentuk operasi. Hapus eksplisit atas `OrderRequestItem` dan `TransactionItem` harus dihilangkan dari penghapusan produk. Kedua endpoint produk perlu menggunakan operasi yang sama, dengan bentuk sukses yang tetap kompatibel. Menyembunyikan tombol saja tidak menjangkau klien lama. FK saja tidak cukup karena ada penghapusan anak eksplisit dan ada rujukan tanpa FK.

| Kondisi | Perilaku usulan |
|---|---|
| Sesi atau izin tidak sah | 401 atau 403 sebelum membaca histori. Admin tetap boleh mengarsipkan dan memulihkan produk. |
| ID rusak, objek hilang atau varian salah induk | 400 untuk input rusak, 404 untuk objek tidak cocok. |
| Ada detail transaksi, request dalam status apa pun, cart, harga khusus atau tarif yang terdampak | 409 dengan kode galat stabil, pesan ringkas dan status arsip yang dapat digunakan UI. Jangan kirim nomor nota, identitas pelanggan, harga atau rincian produksi. |
| Pemeriksaan tidak lengkap atau DB gagal | Batalkan seluruh operasi, gunakan galat umum. Konflik FK yang relevan diterjemahkan menjadi 409. |
| Owner menghapus objek bebas | Hapus hanya objek yang dituju dan data turunannya yang aman. Catat keberhasilan sekali. Bersihkan hanya media yang sudah tidak digunakan setelah commit. |

[Halaman produk](<../../../../app/(frontend)/produk/page.tsx>) menghapus peringatan bahwa detail pesanan akan ikut terhapus. Untuk produk aktif yang ditolak, tawarkan **Arsipkan** sebagai tindakan terpisah melalui `arsipkan`. Produk arsip tetap berada di arsip dan dapat dipulihkan lewat `batalkanArsip`. Jika rujukan hanya berupa keranjang atau tarif, jangan bersihkan otomatis. Kebijakan konservatif ini mencegah kehilangan pekerjaan dan dapat menunda penghapusan barang yang belum terjual.

### 2. Varian dan penyuntingan gabungan

Untuk PATCH, bedakan daftar yang tidak dikirim dari daftar kosong. Hitung ID lama yang akan hilang setelah mengunci dan memuat ulang data. Periksa semua kandidat sebelum menulis satu pun perubahan. Periksa setiap pasangan produk dan varian pada detail penjualan, request, harga dan cart. Hormati `null` dan `0` sebagai penanda tanpa varian sesuai sumber. Bila catatan lama hanya berisi nama yang ambigu, pertahankan varian yang mungkin dirujuk. Jangan menebak kaitan dari label Aneka.

Nama dan harga katalog masih dapat berubah setelah nilai historis diamankan. Opsi melarang setiap edit produk yang pernah terjual akan menghambat kerja katalog. Opsi menghapus varian berdasarkan nama terkini dapat mengaitkan baris lama ke varian yang salah. Kedua risiko ditangani dengan ID dan salinan nama pada baris.

### 3. Urutan operasi dan efek samping

Gunakan transaksi DB dengan penguncian baris induk produk dalam urutan ID tetap, kemudian baris varian terkait. Baca ulang rujukan setelah kunci diperoleh. Terapkan protokol yang sama pada pembuat rujukan, termasuk POS, koreksi, permintaan manual, harga khusus, tarif dan cart yang menyimpan ID informatif. Pertahankan pemeriksaan versi request dari Phase 0.2 dan urutan penguncian yang konsisten untuk request lalu produk. Kunci induk saja pada jalur hapus tidak melindungi penulis yang tidak memiliki FK.

Jika penulis menang, penghapus melihat rujukan dan menolak. Jika penghapus menang, penulis memvalidasi ulang keberadaan master dan gagal sebelum menyimpan. Pastikan transaksi, rincian, pembayaran awal dan mutasi stok yang bergantung pada keberhasilan penjualan tetap konsisten saat konflik. Gunakan klien transaksi yang sama untuk langkah yang terkait. Hindari transaksi bersarang. Pengiriman notifikasi dan pembersihan media menunggu hasil commit. Jangan mengulangi operasi non-idempoten setelah commit yang hasilnya belum diketahui.

### 4. Salinan historis dan data lama

Usulkan kolom tambahan yang menerima nilai kosong pada `TransactionItem` untuk nama produk dan asal nilai historis. Simpan keterangan asal per nilai yang membutuhkan cadangan, termasuk satuan jika asalnya tidak dapat dibuktikan. Pertahankan `variantName`, `label`, `basePrice`, `priceModifier`, `jumlah`, `satuanHarga` dan `subtotal`. Catat satuan yang berlaku bagi request baru secara eksplisit sesuai alur yang berlaku. Jangan mengubah arti nilai default pada request lama. Hindari duplikasi seluruh master, data kontak dan foto pada setiap baris.

- POS dan input manual mengambil nama dari produk serta varian yang cocok di server. Simpan harga efektif hasil negosiasi dan satuan pesan. Abaikan nama master palsu dari klien. Saat menerima request, gunakan identitas item yang telah ditinjau, harga final dan satuan yang berlaku dalam transaksi penerimaan.
- Pada koreksi, pertahankan salinan lama untuk identitas yang dipakai ulang. Baris baru memperoleh salinan baru. Uji dua baris identik, label dan satuan berbeda. Perubahan status, packing dan pembayaran tidak menyegarkan nama dari katalog.
- Untuk histori lama, pertahankan bukti asli. Gunakan kecocokan request dengan transaksi hanya jika tautan, identitas, satuan yang tersedia dan rincian cocok secara unik serta tidak ada koreksi yang meragukan. Jika hanya nama saat transisi yang tersedia, bekukan sebagai nilai cadangan berlabel **Nama saat transisi**. Jika tidak ada bukti, tampilkan **Tidak tercatat**. Simpan nilai asli dan sumbernya. Jangan menimpa data yang sudah ada saat proses diulang.
- Pertahankan subtotal tercatat dan cara perhitungan harga cetak lama untuk jumlah positif. Jangan menambahkan harga varian lagi. Jika angka tidak konsisten atau jumlah nol, tandai untuk peninjauan, hindari pembagian nol dan jangan mengoreksi nilai finansial otomatis.

### 5. Konsistensi pembaca

Gunakan satu aturan pemilihan nilai historis di sisi server. Pertahankan bentuk respons yang dikonsumsi UI dan pisahkan data katalog untuk penyuntingan dari data tampilan transaksi. Batasi keterangan asal untuk staf. Pastikan pembaca [laporan](<../../../../app/(backend)/api/laporan/route.ts>), riwayat, status, packing, [nota A4](../../../../lib/notaDocument.ts), [struk](<../../../../app/struk/[id]/page.tsx>), [termal](../../../../lib/strukTermalCanvas.ts), unduhan, label dan surat jalan tidak mengganti nama historis dengan nama master.

Pertahankan pengelompokan rekap menurut ID produk dan nilai untuk periode yang sama. Bila satu ID memiliki beberapa nama historis, sediakan rincian nama per transaksi tanpa menggandakan pendapatan. Tampilan yang tidak menampilkan harga tetap menyembunyikannya. Laporan kepala transaksi saja tidak cukup untuk mendeteksi detail hilang.

## Risks / Trade-offs

- **Data lama sudah hilang** → Pertahankan bukti yang tersisa, catat jumlah pengecualian tanpa data pribadi dan ikuti prosedur pemulihan. Salinan baru tidak memulihkan fakta yang tidak pernah tercatat.
- **Kunci bersaing dan kueri lambat** → Batasi transaksi pada data terdampak, uji dua koneksi nyata dan tinjau indeks pencarian menurut ID di lingkungan terisolasi sebelum mengusulkan indeks tambahan.
- **Versi aplikasi campuran** → Jangan biarkan handler lama yang menghapus detail tetap dapat melayani permintaan saat transisi. Tahan penghapusan dan edit destruktif selama cakupan perlindungan belum lengkap.
- **Kegagalan pembersihan foto** → Catat untuk dicoba kembali setelah memeriksa pemakaian bersama. Jangan menghapus foto yang masih dirujuk atau mengulangi transaksi bisnis.
- **Kontrak lain** → Pertahankan kontrol akses 0.2 dan batas tugas dengan setoran pada `pengrajin-tugas-upah`. Selaraskan pembersihan media dengan `pindah-gambar-ke-r2` serta label pelanggan dengan `separate-customer-label`. Jangan mengarsipkan change lain.

## Migration Plan

1. Uji dengan PostgreSQL sementara dan data sintetis menurut [prosedur baseline](../../../../docs/baseline/verifikasi-dan-pemulihan.md). Rekam ID baris, enam rincian, pembayaran, saldo, packing dan laporan sebelum perubahan. Jangan melakukan uji hapus pada data toko.
2. Dahulukan penolakan hapus berisiko yang kompatibel dengan skema lama. Uji penambahan kolom nullable, pembaca kompatibel dan penulis baru pada salinan terisolasi. Periksa kesesuaian FK dan kemampuan pemulihan dari cadangan sebelum rilis terpisah.
3. Uji pengisian tanpa menimpa nilai lama dalam kelompok kecil, bisa dihentikan dan diulang. Cegah perubahan nama yang dapat menghilangkan bukti selama pengisian. Rekonsiliasi per baris dan per dokumen. Bila bukti tidak lengkap, pertahankan larangan operasi yang berisiko.
4. Penerapan pada layanan aktif memerlukan otorisasi tersendiri. Jika bukti gagal, hentikan promosi dan penulisan bermasalah. Pertahankan kolom tambahan beserta isinya dan versi aman yang masih menolak hapus. Hindari rollback ke handler yang menghapus detail. Pulihkan salinan secara terisolasi dan bandingkan transaksi baru sebelum memutuskan pemulihan data.
