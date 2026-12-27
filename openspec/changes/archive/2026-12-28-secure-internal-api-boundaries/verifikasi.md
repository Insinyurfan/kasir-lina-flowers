# Bukti Phase 0.2

Acuan 28 Desember 2026 WIB, HEAD aplikasi `fcea800`. Tinjauan sebelum apply atas [84 operasi dan temuan A1–A4](../../../../docs/baseline/pos-dan-database.md) dan pemanggil di `app`, `components` serta `lib` menemukan 40 berkas dan 84 pasangan yang sama, tanpa rute tambahan. [Delta lama](../../harden-api-auth/specs/api-authorization/spec.md) tetap aktif. Phase 0.2 menangani selisih di bawah, tanpa mencentang tugas rilis atau verifikasi change lama.

| Temuan | Perilaku sebelum perubahan | Penanggung jawab bukti |
|---|---|---|
| A1 | Katalog dan login memakai pengaturan tampilan. Pengaturan lengkap dan cabang master belum dipisah memadai. Orderan dapat dibuka dan direvisi hanya dengan kode. | 0.2 proyeksi, verifikasi dan konflik. H1 tetap 0.3. |
| A2 | Akun, Tamu dan unggah produk perlu batas objek. POS menambah varian, halaman produk membatasi edit lama untuk Admin. | 0.2 membedakan sesi, peran, pilihan kasir, profil dan kolom edit. |
| A3 | Cart memakai pengguna sesi. Ruang pakai, payload pengirim dan target notifikasi perlu batas lebih ketat. | 0.2 isolasi objek, kolektif dan perangkat. |
| A4 | Konfigurasi sesi cadangan masih ada meskipun tugas lama ditandai selesai. | 0.2 verifikasi lokal tanpa cadangan. Kesiapan konfigurasi hosting dan rilis tetap terpisah. |

## Matriks pengujian

[Pengujian kebijakan](../../../../scripts/uji-akses.cjs) mencocokkan ekspor aktual dengan metode dan peran yang diharapkan. Kolom, efek dan pemilik objek setiap kelompok dirinci dalam [matriks desain](design.md) dan [skenario penerimaan](specs/internal-api-boundaries/spec.md). Untuk setiap operasi terlindungi, uji sesi anonim, tidak dikenal, Tamu, Admin dan Owner. Penolakan harus mendahului efek bisnis. Pemeriksaan izin tidak dianggap sebagai bukti bahwa setiap payload berhasil disimpan.

| Cabang tambahan | Cakupan dan hasil yang harus dibuktikan |
|---|---|
| Produk, pengaturan | Publik hanya kolom tampilan dan produk aktif. Tidak ada DDL pada bacaan publik. OA bisa membaca penuh. Tamu mendapat tampilan terbatas. |
| Cart | ID sesi dan scope. Tamu hanya produk. Tidak ada harga, saldo, metadata kasir atau akses lintas sesi. |
| Pesanan | Ringkasan kode tanpa nilai, bukti kontak dan status untuk harga, revisi dan lacak. Tidak ada transaksi ganda saat bersaing. |
| Akun | O mengelola daftar, profil sendiri tanpa eskalasi, OA memilih kasir minimal. Role asing ditolak. |
| Mutasi staf | OA tambah varian dan arsip. O untuk kolom terlindungi dan hapus. Penerima notifikasi sesuai sesi, tidak ada mutasi kolektif parsial. |
| Laporan dan operasi | Batas OA atau O sesuai desain. Pastikan telepon tersamar untuk Admin dan produksi manual tetap dapat berjalan. |

## Hasil lokal pada 28 Desember 2026

Seluruh pengujian dijalankan dengan identitas dan transaksi rekaan. Tidak ada koneksi ke basis data toko, migrasi aplikasi, perubahan pengaturan layanan, publikasi atau permintaan ke penyedia pembayaran. Next.js memuat konfigurasi lokal secara otomatis saat build. URL basis data ditimpa untuk build dan pengujian. Tidak ada nilai konfigurasi yang perlu dicantumkan di sini.

| Perintah | Hasil dan batas |
|---|---|
| `node scripts/uji-akses.cjs` | Inventaris 84 operasi sama. 248 penolakan dasar dan 13 penolakan cabang tambahan. Pengganti akses data mencatat efek di luar pencarian identitas. Tidak ada akses bisnis, inisialisasi tabel atau unggahan pada kasus ini. Dua jenis unggah berhasil untuk kedua peran staf dengan media simulasi. |
| `node scripts/uji-integrasi-akses.cjs --detail` | 224 pemeriksaan status dengan 82 operasi berhasil setidaknya sekali, serta pemeriksaan isi dan efek yang dijelaskan di bawah. Dua persaingan permintaan diuji terpisah. PostgreSQL 18 di loopback, direktori sementara dengan autentikasi acak, skema disalin dan diterapkan hanya pada klaster tersebut. Klaster dihentikan dan direktori uji dibersihkan. Gunakan `PG_BIN` bila lokasi instalasi berbeda. |
| `npm.cmd run build` dan `node scripts/uji-integrasi-akses.cjs --browser` | Build produksi lokal beserta TypeScript berhasil. Chromium headless melalui Playwright Core lokal. Opsi browser membutuhkan build yang sudah dibuat dan paket `playwright-core` yang dapat di-resolve atau lokasi paket melalui `PLAYWRIGHT_CORE`. Akses eksternal browser diblokir. Pengujian service worker dilakukan terpisah lewat simulasi event. |
| `node --experimental-strip-types scripts/uji-perhitungan.mts` | 21 lolos, 0 gagal. Meliputi WIB, umur piutang, tanggal masukan dan rekonsiliasi laba dengan kas. |
| Pemeriksaan Git dan ESLint terhadap berkas yang disentuh | `git diff --check` bersih. Dibanding HEAD, ESLint dari 23 menjadi 17 galat, dari 26 menjadi 24 peringatan. Semua galat tersisa ada di `penjualan/page.tsx` pada baris lama berupa penggunaan `any` dan pembaruan state dalam effect. Perubahan halaman itu hanya membuka tombol tambah manual untuk Admin. Tidak ada galat baru. Build memberi peringatan penelusuran berkas Turbopack lewat Prisma dan deprekasi Node. |

### Bukti kolom, objek dan efek per alur

| Kasus | Observasi |
|---|---|
| Sesi, profil dan otorisasi | Sesi hilang, kedaluwarsa, akun hilang, peran asing dan konfigurasi khusus kosong gagal tertutup. Login tanpa konfigurasi memberi 503. Klaim aktor Owner pada body tidak menggantikan identitas sesi. Admin dan Tamu membaca serta memperbarui profil sendiri. Eskalasi, perubahan akun lain, peran asing, perubahan kata sandi sendiri tanpa bukti, penghapusan diri dan perubahan Owner utama oleh Owner lain ditolak. |
| Katalog dan pengaturan | Katalog aktif memberi `tersedia` dan variasi dengan ID, nama dan foto. Harga, saldo numerik dan arsip tidak ikut. Barcode ada di tampilan Tamu terautentikasi. Tampilan toko berisi merek, WhatsApp bisnis dan logo. Ringkas tanpa logo. Alamat, logo cetak dan footer tetap tersedia bagi staf. Bacaan publik kosong tidak membuat baris. Kombinasi mode ditolak. |
| Master | Admin berhasil membuat produk dan variasi baru, mengedit umum tanpa menimpa harga atau barcode, mengarsipkan dan memulihkan. Mencampur kolom terlindungi dengan nama atau aksi arsip ditolak. Owner mengedit varian. Uji hapus permanen memakai produk baru yang tidak memiliki histori dan varian lepas. |
| POS-01 sampai POS-04, MTO-01 | Rp216.000/gross menghasilkan subtotal Rp7.500 untuk 5 pcs, Rp36.000 untuk 2 lusin, Rp324.000 untuk 3 setengah gross dan Rp216.000 untuk 1 gross setelah reload. Label A dan B tetap terpisah. Override Rp12.000 kembali pada POS. Kode barang tetap ada setelah edit. Uji nilai nol dan stok pengganti hanya memeriksa perilaku lama. Ketersediaan fisik dan kapasitas produksi tidak disimpulkan dari angka tersebut. |
| Cart dan perangkat bersama | Cart lama berisi harga khusus, label dan metadata tidak membuka nilai internal pada balasan Tamu. Uji simpan, GET, hapus, scope salah, kombinasi scope, lintas pengguna, kuantitas berlebih, dan POS untuk Tamu. Chromium membuktikan tiga unit bertahan setelah muat ulang dan pesan WhatsApp dapat disusun. Kegagalan GET tidak menimpa cart. Logout menghapus sesi serta draf lokal, pergantian pengguna dan login ulang setelah cookie hilang berhasil. |
| POS-07 dan verifikasi | Pembuatan hanya membalas kode dan status. Kode saja untuk Menunggu, Ditolak dan Diterima tidak membuka kontak, catatan, TRX atau harga. POST verify dan track mengirim telepon dalam badan. Nomor salah dan TRX hilang memberi 404 umum. Format lama dan campuran tidak menciptakan order. Bukti benar pada order diterima membuka harga Rp7.000 per unit dan total Rp14.000. Lacak tanpa harga. Batas verifikasi bersama PUT sebesar 10 percobaan per 10 menit per IP dalam proses, lalu 429. Browser memeriksa revisi melalui katalog, verifikasi gagal dan berhasil, URL, storage dan header no-store. Sesi staf tetap berlaku. |
| Konflik POS-07 | PUT terverifikasi menghitung ulang isi order yang sama. Versi lama dan revisi sesudah penolakan mendapat 409. PUT melawan accept serta dua accept paralel masing-masing memberi satu 200 dan satu 409. Jumlah baris transaksi, stok, kuantitas dan total dicocokkan dengan pemenang. Pembaruan bersyarat memeriksa status Menunggu, versi `updatedAt` dan ketiadaan transaksi. Revisi menaikkan versi minimal satu milidetik. |
| Notifikasi dan audit | Pengajuan memicu kotak masuk Owner dan Admin dengan sumber Tamu. Pengirim internal mengikuti sesi. GET, PATCH dan DELETE lintas peran ditolak, termasuk himpunan campuran. Satu ID, beberapa ID, seluruh kotak dan visibilitas diperiksa. Transaksi membatasi relasi notifikasi. Admin tidak menerima metadata log mentah. |
| POS-05, POS-06, POS-10 | Pemilih kasir hanya ID dan label. Admin dapat menambah nota manual dari Penjualan. Koreksi dan penghapusan histori tetap Owner. Nama kasir historis dapat berbeda dari pelaku audit. Chromium memeriksa pemilih Admin saat data dimuat terlambat, draf tetap utuh, varian dan label ABC pada struk dan surat jalan. Penjualan 3 × Rp12.000, pembayaran tunai, pelunasan massal, koreksi pembayaran, harga pelanggan, pengeluaran dan laporan diuji. Telepon order manual tersamar untuk Admin pada daftar dan respons mutasi. Hak mengelola master pelanggan tetap mengikuti desain. |
| POS-09, MTO-11 | Jalur pengrajin meliputi kelompok, tarif, tugas, setoran, penarikan dan koreksi pada data uji. Jalur terpisah berhasil mencentang packing, mengirim dan melunasi tanpa tugas, setoran atau upah. Tidak ada rumus upah retail baru. |

### Status HTTP yang diamati per operasi

O adalah Owner, A Admin, T Tamu. Publik berarti cabang tanpa syarat sesi, termasuk pengajuan. Setiap baris merangkum permintaan yang diuji, termasuk variasi objek dan input. Beberapa metode mempunyai lebih dari satu hasil untuk peran yang sama. Angka 401 dan 403 dasar berasal dari uji tanpa akses bisnis. Kasus salah bukti, 409 dan 429 pada jalur publik mengikuti skenario di atas. Daftar ini tidak menyatakan bahwa setiap kombinasi payload telah dijalankan.

| API | Metode | Peran dan hasil |
|---|---|---|
| `login` | POST | Publik 200, Publik 401 |
| `login` | DELETE | Publik 200 |
| `request-pesanan` | POST | Publik 400, Publik 201, Publik 200, Publik 404, Publik 429 |
| `request-pesanan` | PUT | Publik 400, Publik 404, Publik 200, Publik 409 |
| `akun` | GET | A 200, T 200, T 403, O 200, A 400, Anonim/asing 401 |
| `akun` | PATCH | A 403, A 400, A 200, T 403, T 400, T 200, O 400, O 403, Anonim/asing 401 |
| `cart` | GET | A 200, T 200, T 403, T 400, Anonim/asing 401 |
| `cart` | PUT | A 200, T 200, T 403, T 400, Anonim/asing 401 |
| `cart` | DELETE | A 200, T 403, T 400, A 400, Anonim/asing 401 |
| `akun` | POST | O 400, O 201, Anonim/asing 401, T 403, A 403 |
| `akun` | DELETE | O 400, O 403, O 200, Anonim/asing 401, T 403, A 403 |
| `laba-rugi` | GET | O 200, Anonim/asing 401, T 403, A 403 |
| `laporan` | GET | O 200, Anonim/asing 401, T 403, A 403 |
| `log-aktivitas` | DELETE | O 200, Anonim/asing 401, T 403, A 403 |
| `pengaturan` | POST | O 200, Anonim/asing 401, T 403, A 403 |
| `produk` | DELETE | O 200, Anonim/asing 401, T 403, A 403 |
| `produk/[id]` | DELETE | O 200, Anonim/asing 401, T 403, A 403 |
| `produk/[id]/variants` | PATCH | O 200, Anonim/asing 401, T 403, A 403 |
| `produk/[id]/variants` | DELETE | O 200, Anonim/asing 401, T 403, A 403 |
| `transaksi` | DELETE | O 200, Anonim/asing 401, T 403, A 403 |
| `transaksi/bulk-delete` | POST | O 200, Anonim/asing 401, T 403, A 403 |
| `upah` | GET | O 200, Anonim/asing 401, T 403, A 403 |
| `dashboard` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `harga-pelanggan` | GET | A 200, O 200, Anonim/asing 401, T 403 |
| `harga-pelanggan` | POST | A 200, Anonim/asing 401, T 403 |
| `harga-pelanggan` | DELETE | A 200, Anonim/asing 401, T 403 |
| `kelompok` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `kelompok` | POST | A 201, Anonim/asing 401, T 403 |
| `kelompok` | PATCH | A 200, Anonim/asing 401, T 403 |
| `kelompok` | DELETE | A 200, Anonim/asing 401, T 403 |
| `kode-pelanggan` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `log-aktivitas` | GET | A 200, O 200, Anonim/asing 401, T 403 |
| `notifikasi` | GET | A 403, A 200, O 200, Anonim/asing 401, T 403 |
| `notifikasi` | POST | A 403, A 200, Anonim/asing 401, T 403 |
| `notifikasi` | PATCH | A 403, A 200, Anonim/asing 401, T 403 |
| `notifikasi` | DELETE | A 403, A 200, Anonim/asing 401, T 403 |
| `packing` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `packing` | PATCH | A 200, Anonim/asing 401, T 403 |
| `papan-tugas` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `pelanggan` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `pelanggan` | POST | A 201, Anonim/asing 401, T 403 |
| `pelanggan` | PATCH | A 200, Anonim/asing 401, T 403 |
| `pelanggan` | DELETE | A 200, Anonim/asing 401, T 403 |
| `pembayaran` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `pembayaran` | POST | A 201, Anonim/asing 401, T 403 |
| `pembayaran/[id]` | DELETE | A 200, Anonim/asing 401, T 403 |
| `penarikan` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `penarikan` | POST | A 201, Anonim/asing 401, T 403 |
| `penarikan/[id]` | DELETE | A 200, Anonim/asing 401, T 403 |
| `pengaturan` | GET | A 400, Publik 200, A 200, O 200, Anonim/asing 401, T 403 |
| `pengeluaran` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `pengeluaran` | POST | A 201, Anonim/asing 401, T 403 |
| `pengeluaran/[id]` | PATCH | A 200, Anonim/asing 401, T 403 |
| `pengeluaran/[id]` | DELETE | A 200, Anonim/asing 401, T 403 |
| `pengrajin` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `pengrajin` | POST | A 201, Anonim/asing 401, T 403 |
| `pengrajin/[id]` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `pengrajin/[id]` | PATCH | A 200, Anonim/asing 401, T 403 |
| `pengrajin/[id]` | DELETE | A 200, Anonim/asing 401, T 403 |
| `pengrajin/[id]/tarif` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `pengrajin/[id]/tarif` | PUT | A 200, Anonim/asing 401, T 403 |
| `pengrajin/[id]/tarif` | DELETE | A 200, Anonim/asing 401, T 403 |
| `penugasan` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `penugasan` | POST | A 201, Anonim/asing 401, T 403 |
| `penugasan/[id]` | PATCH | A 200, Anonim/asing 401, T 403 |
| `penugasan/[id]` | DELETE | A 200, Anonim/asing 401, T 403 |
| `piutang` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `piutang/lunas-massal` | POST | A 200, Anonim/asing 401, T 403 |
| `produk` | GET | A 400, T 403, Publik 401, Publik 200, T 200, O 200, A 200, Anonim/asing 401 |
| `produk` | POST | A 201, O 201, Anonim/asing 401, T 403 |
| `produk` | PATCH | A 403, A 200, Anonim/asing 401, T 403 |
| `produk/[id]/variants` | GET | O 200, A 200, Anonim/asing 401, T 403 |
| `produk/[id]/variants` | POST | A 201, Anonim/asing 401, T 403 |
| `request-pesanan` | GET | A 400, Publik 200, Publik 400, A 200, O 200, Anonim/asing 401, T 403 |
| `request-pesanan` | PATCH | A 409, A 200, Anonim/asing 401, T 403 |
| `setoran` | POST | A 201, Anonim/asing 401, T 403 |
| `setoran/[id]` | DELETE | A 200, Anonim/asing 401, T 403 |
| `status-pesanan` | GET | A 200, O 200, Anonim/asing 401, T 403 |
| `status-pesanan` | PATCH | A 200, Anonim/asing 401, T 403 |
| `transaksi` | GET | A 200, O 200, Anonim/asing 401, T 403 |
| `transaksi` | POST | A 201, O 201, Anonim/asing 401, T 403 |
| `transaksi` | PATCH | A 200, A 403, Anonim/asing 401, T 403 |
| `upload/produk` | POST | A 200, O 200, Anonim/asing 401, T 403 |
| `upload/struk` | POST | A 200, O 200, Anonim/asing 401, T 403 |

## Tindak lanjut dan pemulihan

- Bukti otomatis mendukung [tugas lama 6.1–6.3](../../harden-api-auth/tasks.md). Uji bersama pemilik dan rilis 6.4 belum dilakukan. Status change lama tidak diubah. Saat sinkronisasi spesifikasi, pertahankan perbedaan hak membuat varian baru dan mengedit varian lama.
- **H1 dan POS-08 masih terbuka.** Sampai Phase 0.3, gunakan arsip untuk produk yang berhenti diproduksi. Jalur hapus permanen Owner masih bisa menghapus rincian transaksi terkait. Jangan menguji hapus pada data nyata. Snapshot histori dan perbandingan nota sesudah penghapusan belum tersedia.
- Belum diverifikasi secara fisik meliputi pemindai, printer termal, label kertas, A4, unduhan JPG/PDF serta ukuran dan pemenggalan cetak. WhatsApp hanya diuji sampai penyusunan pesan. Penyimpanan media riil, hosting dan pemutakhiran service worker pada perangkat lama belum diuji. Batas percobaan dalam memori terpisah antar-instance. Pencocokan nomor belum membuktikan penguasaan nomor.
- Sebelum rilis terpisah, pastikan konfigurasi sesi khusus tersedia tanpa mencetak nilainya. Terbitkan server dan klien yang cocok, minta staf menyimpan pekerjaan dan memuat ulang, lalu uji login, kasir, cetak dan verifikasi publik di preview terisolasi. Sesi lama yang memakai konfigurasi cadangan akan memerlukan login ulang.
- Bila verifikasi gagal, hentikan promosi. Pertahankan pembatasan server, nonaktifkan sementara cabang yang bermasalah lewat pembatasan akses terarah bila diperlukan, dan pulihkan pasangan klien serta server yang telah lulus matriks. Jangan mengaktifkan kembali sumber sesi cadangan, revisi dengan kode saja atau pengaturan publik lengkap. Tidak ada skema yang perlu dikembalikan. Bila ada dugaan perubahan histori, hentikan operasi terkait dan ikuti [prosedur pemulihan](../../../../docs/baseline/verifikasi-dan-pemulihan.md) sebelum tindakan atas data.
