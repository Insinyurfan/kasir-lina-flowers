## Context

Lihat [tujuan change](proposal.md#why), [matriks 84 operasi](../../../../docs/baseline/pos-dan-database.md#matriks-84-operasi-api) dan [temuan A1–A4](../../../../docs/baseline/verifikasi-dan-pemulihan.md#matriks-temuan-dan-fase-penanganan). Titik pembanding lokal `fcea800`. Hak pada deployment dan skema aktif belum diverifikasi. Dokumen ini adalah rancangan untuk peninjauan, termasuk pilihan yang mengubah pengalaman pembeli atau staf.

[Delta lama](../../harden-api-auth/specs/api-authorization/spec.md) menetapkan identitas server, hak minimum, isolasi cart, daftar publik dan konfigurasi sesi khusus. [Daftar tugasnya](../../harden-api-auth/tasks.md) mencatat 17/21 selesai. Sisa uji per peran, uji penolakan, opsi uji integrasi dan rilis tetap milik change itu. Status centang tidak membuktikan kesesuaian kode sekarang atau kesiapan hosting.

## Goals / Non-Goals

**Goals**

- Periksa operasi dan cabangnya sebelum membaca data bisnis, menjalankan inisialisasi yang menulis, mengunggah media atau melakukan mutasi. Batasi objek dan keluaran termasuk respons kesalahan.
- Pertahankan transaksi staf yang sah, pemesanan WhatsApp, akses berdasarkan profil sendiri, arsip, pembayaran grosir, produksi manual serta format dokumen lama.
- Buat bukti izin dan penolakan yang dapat diperiksa ulang tanpa menyentuh layanan aktif.

**Non-Goals**

- Tidak merancang ulang login, menambah role, memperkenalkan autentikasi pelanggan retail, OTP, integrasi baru atau migrasi. Tidak menerbitkan sesi pelanggan dari kode order.
- Tidak mengubah stok, perhitungan upah, tarif, atau isi nota. Otorisasi operasi hapus tidak menyelesaikan H1. Fase 0.3 tetap wajib memeriksa integritas dan memblokir penghapusan berisiko.
- Tidak menerapkan rilis, pengaturan Vercel atau perubahan pada `harden-api-auth` dalam proposal ini.

## Decisions

### 1. Pertahankan fondasi lama, tetapkan kontrak per cabang

Gunakan [helper yang ada](../../../../lib/apiAuth.ts) dan [sesi internal](../../../../lib/serverSession.ts). Inventaris kebijakan harus dapat dicocokkan otomatis dengan ekspor metode di `app/(backend)/api`. Tetapkan aturan untuk metode, maksud operasi, lingkup data dan kolom. Hanya kombinasi publik yang tercantum boleh berjalan anonim. Jangan memutuskan dari nama URL saja. Hak diperiksa kembali di handler sebelum data sensitif atau efek samping. Penolakan tidak boleh terjadi setelah DDL, inisialisasi pengaturan, penulisan atau unggahan.

Alternatif mengandalkan [menu](../../../../lib/menuNavigasi.ts), [layout](../../../../app/layout.tsx) atau satu pemeriksaan login di lapisan rute tidak dapat membedakan cabang publik dari master internal maupun dua pemilik cart. Hindari juga rewrite 84 fungsi. Pertahankan jalur yang sudah sesuai dan tambahkan uji sebagai bukti.

| Kaitan | Titik beda dengan pekerjaan lama | Penanganan yang diusulkan |
|---|---|---|
| A1 | Daftar lama menyebut beberapa endpoint publik. Penelepon sebenarnya memakai beberapa cabang request dan data merek pada login. | Petakan persis rute dan bentuk respons di bawah. `status-pesanan` tetap internal. |
| A2 | Delta lama menyebut penulisan katalog dan varian bersama. UI mengunci edit varian lama untuk Admin tetapi POS menyediakan penambahan varian. | Bedakan membuat dari mengubah yang sudah ada. Gunakan hak yang lebih spesifik pada matriks di bawah. Tandai perbedaan sebelum sinkronisasi kedua change. |
| A3 | Identitas audit terverifikasi belum otomatis membatasi target notifikasi, data akun, scope cart dan field balasan. | Gunakan pembatas objek serta pemilihan kolom di server. Pertahankan cart berdasarkan ID sesi. |
| A4 | Tugas lama menyatakan konfigurasi sesi lokal selesai. Sumber sekarang masih memiliki nilai cadangan dari layanan lain. | Pulihkan perilaku yang sudah disyaratkan delta lama jika perbedaan masih ada. Jangan membuat sistem sesi kedua. Periksa kesiapan lingkungan terpisah dari implementasi. |

Sebelum apply, bandingkan perubahan terbaru di kedua change. Jika implementasi lama telah menyelesaikan suatu butir, verifikasi dan gunakan buktinya. Sebelum sinkronisasi atau arsip, selaraskan persyaratan bersama secara eksplisit agar kewenangan umum tidak membatalkan batas khusus. Tidak ada sinkronisasi atau penutupan change lama secara otomatis.

### 2. Matriks kebijakan target

Ini **usulan teknis** untuk peran yang ada. Semua entri di bawah dilengkapi oleh daftar metode Phase 0.1. Tidak ada pewarisan akses bagi peran tak dikenal. `OA` berarti Owner atau Admin. `O` berarti Owner saja. Kolom yang tidak diperlukan tidak ikut dikirim.

| Kelompok | Pemanggil dan lingkup yang diizinkan |
|---|---|
| `login` | POST masuk dan DELETE keluar tetap publik pada sesi sendiri. Tolak penerbitan dan validasi sesi staf bila konfigurasi khusus hilang. Keluar tetap dapat membersihkan cookie. |
| `produk`, varian, `kode-pelanggan` | GET `public=1` hanya katalog aktif. Master lengkap, arsip, daftar varian internal dan kode label dibaca OA. Tambah produk serta varian baru termasuk dari POS oleh OA. Ubah informasi umum, stok, foto produk, arsipkan dan pulihkan oleh OA. Ubah harga dasar, satuan, barcode atau varian yang sudah ada, hapus varian dan hapus permanen produk di kedua handler hanya O. Harga negosiasi di kasir tetap dapat dikelola OA. |
| `pengaturan` | GET `tampilan=1` dan `ringkas=1` terbatas untuk umum. Baca penuh OA untuk dokumen. Ubah hanya O. |
| `akun` | Daftar dan kelola akun lain hanya O. Profil sendiri terbatas pada ID sesi, tanpa eskalasi peran. Pertahankan perlindungan Owner utama dan pemeriksaan autentikasi saat perubahan kredensial sendiri. Proyeksi nama kasir tersendiri untuk OA. |
| `cart` | Semua operasi hanya pada pengguna sesi. Tamu hanya scope `produk` dengan keluaran minimum. OA dapat memakai `pos` dan `produk`. Scope tak dikenal ditolak. |
| `request-pesanan` | POST pengajuan publik, GET ringkasan terbatas, pelacakan dan revisi terverifikasi sesuai bagian 3. Daftar internal dan PATCH keputusan OA. |
| `dashboard`, `pelanggan`, `harga-pelanggan`, `piutang`, `pembayaran`, `pengeluaran` | OA pada metode yang telah ada, termasuk pelunasan massal dan koreksi yang diizinkan. Pertahankan pembatasan pengeluaran terkait pencairan. |
| `transaksi`, `status-pesanan` | OA membaca dan membuat penjualan serta mengatur status yang diizinkan. Isi histori dan hapus tunggal atau massal hanya O. Pertahankan penyamaran telepon untuk Admin di semua respons, termasuk balasan mutasi dan relasi terkait. |
| `kelompok`, `pengrajin` beserta tarif, `papan-tugas`, `penugasan`, `setoran`, `penarikan`, `packing` | OA untuk metode yang tersedia. Pertahankan produksi manual. Rekap `upah` khusus O. |
| `laporan`, `laba-rugi`, `log-aktivitas` | Laporan dan laba-rugi khusus O. Log dapat dibaca OA dengan penyaringan kolom sensitif dan dihapus hanya O. |
| `notifikasi` | OA dalam kotak masuk peran sesi, termasuk operasi banyak item. Pengirim dan penerima bisnis ditentukan server sesuai kejadian. |
| `upload/produk` dan `upload/struk` | OA, tujuan penyimpanan dibatasi menurut fungsi. Tolak sebelum membaca atau menyimpan berkas untuk pemanggil tak berhak. |

**Kompatibilitas klien.** [Halaman produk](<../../../../app/(frontend)/produk/page.tsx>) saat ini membaca master dan membandingkan angka stok untuk Tamu. Pindahkan pembacaan ke katalog yang terbatas dengan ketersediaan boolean. Bila diperlukan untuk alur WhatsApp, sediakan kode barang pada proyeksi Tamu yang terautentikasi. Validasi batas lama di server menggunakan pesan umum, termasuk perubahan jumlah cart. Hapus harga tersimpan, override, stok numerik dan data pelanggan lain dari proyeksi cart Tamu. Jangan membiarkan perubahan UI menyimpan cart kosong sebelum pemuatan berhasil.

[POS](<../../../../app/(frontend)/pos/page.tsx>) boleh menambah varian baru. Edit master Admin mengirim hanya kolom yang boleh diubah. Jangan menghasilkan barcode pengganti saat field terlindungi tidak dikirim. Tolak perubahan terlarang sebelum menyimpan bagian lain. [Halaman akun](<../../../../app/(frontend)/akun/page.tsx>) memperoleh profil sendiri langsung dari server. [Input transaksi manual](../../../../components/ManualTransactionModal.tsx) dan [laporan](<../../../../app/(frontend)/laporan/page.tsx>) menggunakan pilihan kasir minimal berisi ID dan label tampilan yang dibentuk server. Tidak perlu mengambil seluruh akun lalu memfilter di browser.

### 3. Bedakan pembukaan kode, pelacakan dan perubahan pesanan

[Orderan](../../../../app/orderan/page.tsx), [katalog](<../../../../app/(frontend)/page.tsx>) dan [lacak](../../../../app/lacak/page.tsx) tetap dapat digunakan tanpa akun internal. Alternatif menutup seluruh handler akan memutus pesanan manual. Membiarkan kode yang bisa dibagikan sekaligus menjadi izin perubahan akan memberi penerima tautan wewenang terlalu luas.

- Pengaturan publik hanya memuat identitas merek, logo tampilan dan kontak bisnis yang memang dipublikasikan. Jangan sertakan alamat privat, data cetak internal atau detail galat. Hindari jalur `getStoreSetting` yang dapat memicu ALTER dan INSERT saat membaca konfigurasi publik. Gunakan nilai tampilan cadangan aman jika belum ada baris. Jangan memperluas akses opsi penuh melalui kombinasi parameter.
- Katalog aktif dan varian publik hanya memuat identitas produk, nama, gambar, posisi, pilihan variasi dan boolean ketersediaan. Jangan paparkan harga negosiasi, tarif varian, jumlah stok, data arsip atau rincian SQL.
- POST pengajuan mempertahankan konfirmasi kode dan status. GET berdasarkan kode yang dapat dibagikan hanya memberi status dan ringkasan barang yang aman. Jangan paparkan nama pembeli, telepon, harga, nilai total, nomor transaksi atau catatan internal di cabang kode saja.
- **Usulan verifikasi transisi.** Gunakan kecocokan kode order dan nomor WhatsApp yang tercatat untuk melihat harga pesanan yang sudah diterima atau mengubah item Menunggu. Untuk pelacakan, gunakan nomor TRX dan telepon yang cocok. Kirim bukti dalam badan permintaan melalui cabang POST verifikasi eksplisit pada handler yang sama, terpisah dari pembuatan order. Migrasikan klien pelacakan dari query telepon. Permintaan format lama yang ditolak tidak boleh membuat order baru. Jangan simpan kontak dalam URL, log, penyimpanan browser atau cache. Kecocokan ini tidak membuktikan kepemilikan nomor secara kuat. Batasi untuk request manual, tanpa memberi kewenangan akun atau akses checkout retail.
- Verifikasi ulang saat PUT dalam permintaan yang sama, dengan otorisasi dan kondisi status yang tetap berlaku sampai commit. Gunakan perubahan bersyarat atau transaksi dengan penguncian yang sesuai, juga pada penerimaan atau penolakan yang bersaing. Tidak boleh ada perubahan separuh, penjualan ganda maupun edit setelah keputusan. Harga Menunggu dan Ditolak tidak pernah dikirim ke pelanggan. Batas percobaan diterapkan sebelum pencarian berulang. Kegagalan pencocokan memberi jawaban umum tanpa membedakan penyebab.

**Kontrol revisi.** Ikat keputusan staf ke revisi yang ditampilkan ketika rincian dan harga ditinjau. Gunakan waktu pembaruan yang sudah tersedia bila dapat dibuktikan berubah pada setiap revisi, atau bandingkan rincian yang ditinjau secara utuh dalam transaksi yang sama. Penguncian saja tidak mendeteksi tampilan lama yang dibuka sebelum perubahan. Bila revisi berbeda, minta pemuatan ulang sebelum persetujuan. Referensi revisi tidak memberikan hak akses.

### 4. Penolakan, sesi dan data turunan

Gunakan 401 saat sesi staf tidak sah, 403 untuk peran atau lingkup terlarang, 400 untuk operasi atau role input tidak valid, 404 generik untuk objek privat atau verifikasi yang tidak cocok, 409 untuk konflik status setelah otorisasi dan 429 untuk pembatasan percobaan. Kegagalan konfigurasi menutup akses staf tanpa mengungkap rincian layanan. [SessionExpiryHandler](../../../../components/SessionExpiryHandler.tsx) hanya memproses kedaluwarsa sesi operasi internal. Kegagalan publik tidak membersihkan sesi atau mengarahkan ke login staf. Gunakan balasan privat tanpa cache untuk data pribadi. Periksa pula [service worker](../../../../public/sw.js) dan pemuatan ulang pada perangkat bersama.

Filter notifikasi berdasarkan peran dari sesi saat SELECT maupun UPDATE. Periksa seluruh ID pada operasi kolektif dan tolak himpunan campuran tanpa perubahan parsial. Pengirim staf berasal dari sesi. Kejadian publik dibuat oleh jalur server yang khusus untuk pengajuan. Nama kasir pada input historis adalah label bisnis, sedangkan aktor audit tetap pengguna sesi. Hindari memasukkan isi pesanan, kontak atau nilai konfigurasi ke log penolakan.

### 5. Bukti penerimaan

Gunakan pengujian lokal dengan data sintetis, pengganti DB dan penyimpanan yang mencatat efek samping, serta pemeriksaan integrasi dalam lingkungan uji yang benar-benar terisolasi untuk konsistensi perubahan status. [Uji hitungan lama](../../../../scripts/uji-perhitungan.mts) menguji waktu dan aritmetika saja. Setiap operasi memerlukan contoh akses yang diizinkan dan penolakan yang relevan, lengkap dengan pemeriksaan bentuk data, aktor dan tidak adanya efek terlarang. Satu route bercabang perlu lebih dari satu baris uji. Bukti yang menunggu perangkat atau konfigurasi tetap ditandai tertunda.

## Risks / Trade-offs

- **[Perangkat atau tab lama masih mengirim bentuk lama]** → Perbarui handler dan pemanggil secara serempak. Beri petunjuk muat ulang atau verifikasi kembali tanpa mengubah order lama.
- **[Peran sah kehilangan fitur]** → Uji tambah varian POS, cetak, pemilih kasir, harga negosiasi, cart Tamu, antrean manual dan panel log dengan peran sebenarnya.
- **[Nomor kontak diketahui pihak lain]** → Batasi tampilan, percobaan dan log. Jangan gunakan bukti manual untuk akses akun, pengembalian dana atau penautan histori. Batas dalam memori proses belum menjamin pembatasan lintas instance.
- **[Perubahan sumber sesi mengeluarkan staf atau menutup login]** → Periksa keberadaan konfigurasi khusus tanpa menampilkan isinya sebelum rilis di lingkungan terkait. Rencanakan login ulang dan uji kasir.
- **[Risiko histori masih ada setelah akses dibatasi]** → Pertahankan rekomendasi arsip produk dan teruskan POS-08 ke Phase 0.3. Jangan menguji penghapusan pada transaksi nyata.

## Migration Plan

Tidak ada perubahan skema yang direncanakan. Saat apply, mulai dari matriks dan uji penolakan. Perbarui server beserta klien per alur, lalu jalankan kontrol izin dan regresi pada data uji. Rilis memerlukan keputusan terpisah. Sebelum rilis, cocokkan versi klien, konfigurasi sesi dan hasil uji login di lingkungan yang diizinkan.

Jika ada gangguan, batasi jalur terdampak dan pertahankan jalur staf yang aman. Kembali ke versi kompatibel yang tetap memenuhi batas akses atau tutup sementara operasi terkait sampai diperbaiki. Jangan membuka kembali data internal, memakai sumber rahasia cadangan atau menimpa DB. Gunakan [prosedur pemulihan Phase 0.1](../../../../docs/baseline/verifikasi-dan-pemulihan.md) dan rekonsiliasi perubahan order sejak gangguan.
