# Verifikasi Phase 0.3

Acuan awal cabang `codex/phase-0-3-histori` pada `c9c4d7a`. Panduan lokal Next.js untuk Route Handlers serta Server dan Client Components sudah dibaca. [H1, P1 dan S1](../../../../LINA_FLOWERS_MASTER_CONTEXT.md#11-klarifikasi-operasional-terbaru) tetap berlaku. Seluruh contoh transaksi memakai data sintetis.

## Matriks penelusuran

| Jalur | Risiko awal | Bukti yang diperiksa |
|---|---|---|
| Produk koleksi dan per ID, PATCH varian gabungan, DELETE varian | Penghapusan anak eksplisit, ketergantungan FK, ID varian tanpa FK, pembersihan foto | Status 400/401/403/404/409, pembanding seluruh baris, arsip eksplisit, hapus objek bebas, media simulasi |
| Cart, harga pelanggan, tarif, POS, nota manual, request | Referensi baru ketika produk dihapus | Kunci terurut, dua koneksi, rollback dan penolakan ID salah |
| Penjualan, koreksi Owner, penerimaan request | Ketergantungan pada nama katalog dan harga yang berubah | Salinan enam rincian, label, keutuhan ID, nilai lama dan versi pesanan |
| Laporan, nota, struk, label, unduhan, surat jalan | Total kepala tetap sama meskipun detail hilang | POS-08 dan POS-10, dua subtotal serta jumlah pembayaran |
| Packing, status, tugas, setoran, pencairan | Tugas ikut terhapus melalui item | P1, perbandingan saldo dan relasi, alur manual |
| Skema dan pengisian bertahap | Bukti lama tidak lengkap | Simulasi tanpa penulisan, uji ulang, pembaca lama dan pemulihan terisolasi |

## Hasil sebelum dan sesudah perubahan

Pada pembanding awal, DELETE koleksi untuk produk Alfa yang sudah terjual mengembalikan 200. Pemeriksaan total kepala saja bisa melewatkan hilangnya detail. Uji kontrol membuang satu baris dari salinan objek di memori dan membuktikan bahwa pemeriksaan dua subtotal mendeteksinya.

| Kasus | Bukti yang diperiksa sesudah perubahan |
|---|---|
| Penghapusan dan arsip | DELETE koleksi dan per ID menolak pengguna tanpa hak serta mengembalikan 409 untuk rujukan aktif atau arsip. Uji Owner dan Admin di browser mencakup membatalkan konfirmasi, menolak pengarsipan setelah konflik, menyetujui arsip terpisah, menolak hapus permanen dari arsip dan memulihkan ID yang sama. |
| Varian dan foto | Hapus langsung, daftar kosong, edit gabungan, ID salah induk, data nama tanpa ID, varian bebas dan foto bersama diuji. Hanya foto terakhir yang bebas rujukan masuk ke simulasi hapus. Gangguan media setelah commit tidak mengulang transaksi. |
| POS-08 | Alfa 2 pcs × Rp4.000 dan Beta Merah 2 lusin × Rp18.000 dengan label AB tetap memiliki subtotal Rp8.000 dan Rp36.000, pembayaran dan total Rp44.000. Identitas lama diperiksa setelah penggantian nama, harga, satuan master, nama varian, arsip dan penolakan hapus. |
| Koreksi dan laporan | Dua baris manual identik, label A dan B, harga khusus, perubahan status, satu baris tambahan dan centang packing diuji. Cicilan Rp10.000 menyisakan Rp952.000 setelah penambahan baris. Setelah lunas, dua nama untuk ID Alfa muncul dalam rekap yang sama dengan jumlah pendapatan Rp16.000. Filter tanggal dan definisi transaksi lunas tidak berubah. |
| POS-10 | Teks dari renderer kanvas A4 yang dipakai unduhan, Mode Aneka, termal dan surat jalan serta HTML label dibandingkan sebelum dan sesudah perubahan master. Tiga unit setengah gross tetap tampil 1½ Gross dengan patokan Rp216.000. Uji browser memeriksa struk dan surat jalan. Harga tidak tampil pada surat jalan dan label. |
| Request | Pengajuan dan revisi baru mencatat pcs mengikuti perilaku penerimaan semula. Penerimaan setelah master diganti memakai nama yang ditinjau dan harga final Rp7.000 × 2, tanpa menambahkan harga varian lagi. Versi lama ditolak. Respons publik, pelacakan, batas percobaan dan penyamaran kontak tetap diuji. |
| P1 dan S1 | Produksi tanpa penugasan berjalan hingga packing dan pengiriman manual. Rincian tugas sebelum dan sesudah setoran serta pencairan, data pengrajin, pembayaran dan beban dibandingkan. Stok sintetis 99999 hanya input kompatibilitas. Rumus stok dan upah retail tidak diubah. |
| Persaingan operasi | PostgreSQL menahan kunci awal dan pengecekan pg_locks memastikan dua pemanggil menunggu. Penulis yang lebih dulu berhasil membuat penghapusan ditolak. Jika master dihapus lebih dulu, penulis gagal tanpa rujukan yatim. Kedua urutan diuji untuk POS, request, cart, tarif dan harga. Cart dan POS dengan urutan dua produk berlawanan juga selesai. |
| Kegagalan | Ekstensi Prisma uji menyela setelah operasi detail, pembayaran, stok, hapus produk dan pemeriksaan rujukan. Tidak ada perubahan bersih pada transaksi, detail, pelanggan, pembayaran, stok, log, notifikasi maupun daftar foto yang dibersihkan. |

## Skema, asal nilai dan pemulihan

- [SQL aditif](../../../../prisma/scripts/histori-penjualan.sql) menambahkan empat kolom nullable. Uji dimulai dengan skema sebelum perubahan, satu baris pembanding dan daftar FK. SQL dijalankan dua kali. Pembaca SQL lama, nilai baris dan FK tetap sama. Prisma Client dibuat ulang dari skema proyek.
- [Pengisian bertahap](../../../../prisma/scripts/isi-histori.cjs) membutuhkan variabel khusus `HISTORY_DATABASE_URL` yang disiapkan operator untuk target yang telah diverifikasi. Skrip tidak membaca berkas lingkungan proyek. `node prisma/scripts/isi-histori.cjs` hanya menghasilkan hitungan pratinjau. Opsi `--apply` mengaktifkan penulisan per kelompok 50 baris. Satu kelompok yang gagal dibatalkan. Pengulangan melewati baris yang telah lengkap.
- `sale` berarti rincian penjualan baru. `request` berarti rincian pesanan yang ditinjau. Untuk pengisian lama, pasangan transaksi dan request hanya dipakai bila terhubung, diterima, cocok secara unik dan memiliki bukti satuan, jumlah, varian serta harga yang konsisten. Request lama tanpa bukti satuan tidak cukup untuk membuktikan nama. `legacy` mempertahankan nilai terdahulu, `transition` membekukan nama katalog saat pengisian, `default` menandai satuan bawaan dan `unknown` menandai nilai yang tidak tersedia. Catatan internal ditampilkan di luar area cetak. Nilai cadangan tidak membuktikan nama asli.
- Pada empat baris sintetis, pratinjau tidak menulis apa pun. Satu kecocokan unik, dua nama transisi dan satu nama lama dengan jumlah nol diperiksa. Pengisian dihentikan setelah satu baris. Perubahan nama dan hapus berisiko tetap ditolak. Setelah dilanjutkan, tiga baris tersisa diisi dan eksekusi berikutnya menulis nol baris. Label, harga, jumlah, satuan dan subtotal lama tidak diubah.
- Simulasi T0 membuat cadangan dengan pg_dump dari klaster sementara. Di T1 dibuat satu transaksi tambahan. pg_restore membaca salinan ke database kedua di klaster terisolasi. Di T2 perbandingan transaksi, detail, pembayaran, tugas, laporan, FK dan indeks sesuai T0. Pembaca aman tetap menampilkan dua baris POS-08 dan DELETE tetap ditolak. Selisih tepat satu transaksi setelah T0 teridentifikasi tanpa menimpa database sumber.
- Pemeriksaan indeks menunjukkan indeks productId pada varian, cart dan request. Detail penjualan serta kunci gabungan tarif dan harga pelanggan perlu ditinjau terhadap volume nyata sebelum menambah indeks. Durasi dan kontensi pada skala toko belum diukur.

## Urutan rilis jika kelak diizinkan

1. Verifikasi target, cadangan yang dapat dipulihkan, akses media dan jendela perubahan. Bekukan hapus, edit katalog berisiko dan penulisan transaksi selama pergantian versi. Singkirkan seluruh handler lama yang dapat menghapus detail, termasuk instance lama.
2. Terapkan SQL aditif sebelum mengaktifkan aplikasi dengan Prisma Client baru. Jangan menjalankan versi ini terhadap skema lama. Konfirmasi kedua jalur hapus memakai `hapusProduk`, perubahan varian memakai pemeriksaan rujukan, serta migrasi tidak mengganti FK.
3. Pratinjau hitungan, tinjau pengecualian dan jalankan pengisian hanya setelah target disetujui. Bandingkan per baris, laporan periode yang sama, piutang, dokumen dan pekerjaan. Tahan perubahan nama yang masih belum diamankan. Jangan memaknai daftar kosong sebagai pemulihan detail yang sudah hilang.
4. Jika verifikasi gagal, hentikan penulisan terdampak. Pertahankan kolom dan data tambahan serta versi aman dengan penolakan hapus. Pulihkan cadangan ke salinan terisolasi sesuai [prosedur baseline](../../../../docs/baseline/verifikasi-dan-pemulihan.md). Rekonsiliasi transaksi sejak T0 sebelum mengambil keputusan pemulihan. Jangan mengaktifkan kembali handler yang membuang rincian atau menimpa lingkungan aktif.

Pengujian ini menggunakan PostgreSQL sementara dan pengganti penyimpanan media. Tidak ada perubahan pada database toko, push GitHub, deployment, kiriman pesan, cetak fisik atau penghapusan media asli. Keterbacaan kertas, ukuran potong, pergantian halaman, PDF/JPG pada perangkat nyata, koneksi printer dan cadangan layanan aktif memerlukan pemeriksaan terpisah.

## Pemeriksaan akhir lokal

| Perintah atau pemeriksaan | Hasil |
|---|---|
| `node scripts/uji-akses.cjs` | 84 operasi, 248 penolakan dan 13 pemeriksaan penolakan tambahan. Sesi, unggahan simulasi dan service worker lolos. |
| `node scripts/uji-integrasi-akses.cjs --browser` | PostgreSQL sementara, 232 pemeriksaan status sebelum rangkaian H1, [uji histori](../../../../scripts/uji-histori.cjs), Chromium headless dan pemulihan lolos. Memerlukan utilitas PostgreSQL, playwright-core dan build lokal. Akses browser dibatasi ke server pengujian. |
| `node --experimental-strip-types scripts/uji-perhitungan.mts` | 21 lolos, 0 gagal. Node memberi peringatan deteksi tipe modul. |
| Prisma validate, generate dan `tsc --noEmit --incremental false` | Lolos. Perubahan hasil generate dipertahankan mengikuti pola repositori. |
| `npm run build` | Berhasil, 33 halaman statis. Ada peringatan deprekasi Node dan penelusuran berkas Turbopack melalui Next.js dan Prisma. |
| ESLint | Seluruh repositori termasuk kode hasil generate masih gagal dengan 775 galat dan 1.919 peringatan. Pada 30 berkas kode sumber dan skrip yang berubah di luar hasil generate, 17 galat dan 11 peringatan sama dengan revisi awal berdasarkan aturan dan pesan. Seluruh galat pada cakupan ini ada di halaman penjualan. Tidak ada penonaktifan aturan lint untuk menutupi temuan tersebut. |
| `git diff --check` dan validasi OpenSpec ketat | Pemeriksaan diff, change `protect-sales-history-and-integrity` serta spesifikasi utama lolos. Enam persyaratan dan 18 skenario disinkronkan ke [spesifikasi utama](../../../specs/sales-history-integrity/spec.md) sebelum pengarsipan pada 28 Desember 2026. |
