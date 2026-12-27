# Verifikasi dan pemulihan Lina Flowers

**Phase 0.1 · 27 Desember 2026 WIB · `fcea800`**

Gunakan [peta sumber POS dan database](pos-dan-database.md), [kasus regresi](kasus-regresi.md) dan [roadmap bagian 14](../../LINA_FLOWERS_MASTER_CONTEXT.md#14-openspec-dan-roadmap). Ini prosedur peninjauan untuk fase mendatang. Tidak ada rilis, pembuatan cadangan, simulasi mutasi database, pemulihan sistem atau perubahan lingkungan pada fase dokumentasi ini.

## Urutan verifikasi

1. **Bekukan acuan per tinjauan.** Catat revisi kode dan dokumen, waktu WIB, lingkungan, ID change, ruang lingkup dan penanggung jawab. Bandingkan daftar file dengan keadaan awal. Pisahkan perubahan pengguna yang sudah ada dari hasil pekerjaan fase tersebut.
2. **Cocokkan struktur.** Ulangi inventaris 24 model, 40 berkas API dan 84 operasi terhadap revisi baru. Jelaskan setiap delta. Tinjau pemanggilan SQL dan efek samping handler sebelum mempertimbangkan uji integrasi. Untuk perubahan struktur, bandingkan metadata aktif yang sah terhadap deklarasi lokal terlebih dahulu. Tanpa bukti tersebut, tandai pemeriksaan aktif tertunda.
3. **Siapkan bukti sebelum perubahan.** Gunakan kasus sintetis di lingkungan terisolasi. Tetapkan waktu awal T0, peran, filter, unit, identitas uji dan sampel dokumen tanpa kontak nyata. Jika perubahan fase berikutnya memengaruhi data, perlukan bukti cadangan dan pemulihan terisolasi sesuai bagian di bawah.
4. **Ulangi pemeriksaan lokal.** Di root jalankan `node --experimental-strip-types scripts/uji-perhitungan.mts` setelah memastikan skrip tetap murni. Bandingkan dengan [21 hasil acuan](kasus-regresi.md#hasil-lokal). Ulangi kontrol konversi POS-02 serta kunci POS-04. Perbedaan perlu dijelaskan sebelum melanjutkan.
5. **Uji ruang lingkup perubahan.** Setelah diotorisasi pada fase terkait, gunakan data sintetis dan akses minimum. Bandingkan hasil sebelum dan sesudah untuk kasus pada matriks risiko. Uji akses yang diizinkan dan ditolak melalui lingkungan uji, termasuk data milik pengguna lain. Jalankan pemeriksaan perangkat pada format yang terdampak.
6. **Rekonsiliasi dan putuskan.** Bandingkan rincian di bawah untuk setiap transaksi dan periode. Simpan satu catatan per perbedaan, termasuk hasil yang belum diverifikasi. Jangan menutup masalah hanya karena total akhir kebetulan sama. Perluas penggunaan hanya setelah kontrol terdampak dapat dijelaskan.

### Hitungan kontrol

| Domain | Cara membandingkan | Syarat hasil |
|---|---|---|
| H1 | Hitung identitas nota dan item, cocokkan relasi request serta enam kolom setiap baris sebelum dan sesudah. Periksa nilai tiap subtotal kemudian jumlahkan. | Untuk POS-08, dua item tetap Rp8.000 dan Rp36.000, kepala Rp44.000, satu pelunasan Rp44.000, sisa nol. Perubahan produk tidak mengubah satu pun nilai atau cetakan historis. |
| Pembayaran | Per nota, jumlahkan Payment sah, cocokkan saldo dengan maksimum dari nol dan total dikurangi pembayaran. Periksa kelebihan secara terpisah agar tidak tersamarkan oleh saldo nol. | POS-05 setelah cicilan menghasilkan tiga nota senilai Rp200.000, penerimaan Rp140.000 dan piutang Rp60.000. |
| Periode | Pisahkan tanggal transaksi dari tanggal pembayaran, transaksi Paid dari semua transaksi, zona UTC dari WIB serta pelunasan biasa dari massal. | POS-06 memisahkan Rp40.000 dan Rp60.000 antarhari untuk pembayaran biasa. Pelunasan massal bertanggal nota pada kode acuan. |
| Kas | Untuk definisi laporan lama, laba = omzet akrual − biaya usaha. Perubahan piutang = omzet − penerimaan. Posisi kas periode = laba − perubahan piutang − prive. | Cocokkan dengan penerimaan dikurangi biaya usaha dan prive. Periksa kategori, batas hari dan pembatalan. |
| P1 | Bandingkan kebutuhan, jumlah fisik diterima, yang ditugaskan, disetor dan dicentang secara terpisah. Saldo penerima = jumlah nilai setoran untuk penerima − penarikan. | Kasus 6 tercatat + 4 manual memenuhi 10 pcs hanya setelah seluruhnya siap. Pencatatan susulan tidak menggandakan jumlah. Upah lama opsional tetap dapat ditelusuri. |
| S1 | Bandingkan harga, unit, hasil reload dan kemampuan pesan untuk stok 99999, nol serta nilai belum tersedia. Bandingkan nilai data lama sebelum dan setelah perubahan. | MTO mengikuti status manual dan estimasi. Dilarang menyimpulkan kapasitas dari saldo lama. POS tidak boleh kehilangan fungsi. |
| Dokumen | Cocokkan nomor, tanggal, baris, nama, varian, label, kuantitas, patokan satuan, subtotal, total dan urutan dengan dokumen uji awal. | Nominal cocok pada nota, tidak muncul pada surat jalan. Tidak ada pemotongan informasi atau campuran label pada keluaran yang relevan. |

### Kondisi berhenti

- Hentikan perubahan terkait bila ada item hilang, nama historis berubah, akses tanpa hak, perbedaan dana tak terjelaskan, pekerjaan ganda, kasir gagal atau dokumen tidak dapat dicetak ulang dengan benar.
- Hentikan langkah yang menyentuh struktur atau data bila target lingkungan, kecocokan skema, cadangan atau kemampuan kembali belum jelas. Bukti lokal tetap bisa ditinjau.
- Hentikan perluasan alur baru jika pengguna diwajibkan membuat pengrajin, tugas, setoran atau upah fiktif untuk mengirim barang, atau bila angka stok pengganti mulai dipakai untuk menjanjikan kapasitas.
- Bila ada ketidaksesuaian yang sudah diketahui pada acuan, tandai sebagai temuan dan hubungkan ke fase perbaikan. Jangan mengabadikannya sebagai perilaku yang wajib dipertahankan.

## Pemeriksaan cadangan dan kemampuan kembali

**Status saat ini belum terverifikasi.** Pada fase berizin yang memerlukan perubahan data, verifikasi hal berikut sebelum mengandalkan cadangan.

| Bukti | Pemeriksaan yang diperlukan |
|---|---|
| Identitas dan cakupan | Cocokkan lingkungan, waktu cadangan dalam WIB dan UTC, revisi aplikasi, versi skema dan cakupan tabel. Inventarisasi file media atau dokumen di luar DB secara terpisah. |
| Keterbacaan | Petugas berwenang memeriksa keberhasilan, integritas dan ketersediaan salinan melalui fasilitas penyedia. Simpan hanya referensi internal nonrahasia dalam catatan. |
| Uji pemulihan | Pulihkan salinan di lingkungan terisolasi yang diizinkan, tanpa koneksi keluar ke pelanggan atau provider nyata. Bandingkan tabel, FK, indeks, jumlah kontrol, laporan serta kemampuan membaca dan mencetak ulang. |
| Jarak waktu | Catat waktu cadangan T0, waktu mulai gangguan T1 dan batas akhir rekonsiliasi T2. Identifikasi transaksi atau berkas yang timbul sesudah T0, termasuk saat operasi berlangsung selama gangguan. |
| Kompatibilitas | Pastikan versi aplikasi yang akan dipakai kembali dapat membaca skema dan data yang sudah telanjur ditulis. Tentukan pihak yang memutuskan penghentian dan pembukaan kembali. |

## Jalur kembali

**Phase 0.1.** Jika dokumentasi salah, koreksi atau kembalikan hanya dokumen dan penanda tugas terkait dari salinan yang ditinjau. Jangan membatalkan perubahan lain milik pengguna. Tidak ada rollback aplikasi, skema atau data untuk fase ini.

**Jika fase implementasi berikutnya bermasalah**, jalankan urutan berikut sesuai izin insiden yang berlaku.

1. Catat waktu, revisi, fungsi terdampak, identitas kasus internal dan hasil terakhir yang benar. Batasi penulisan pada jalur bermasalah. Pertahankan akses POS yang aman dan penanganan kewajiban yang sudah berjalan.
2. Dahulukan menonaktifkan fungsi baru yang bermasalah bila tersedia. Pertimbangkan kembali ke versi aplikasi kompatibel setelah uji baca. Jangan menghapus kolom, mengulang migrasi, atau menimpa database aktif untuk mengembalikan tampilan.
3. Bila data terpengaruh, amankan keadaan terbaru dan gunakan pemulihan terisolasi sebagai pembanding. Cocokkan setiap transaksi sejak T0 dengan bukti setelah T0 hingga T2, termasuk nomor nota, rincian, pembayaran, pengeluaran, pembatalan, setoran, penarikan, status dan media. Pisahkan yang hanya ada pada salah satu sumber, yang berubah dan yang diduga duplikat.
4. Rancang koreksi terarah yang dapat diaudit. Jangan memutar ulang penerimaan dana atau pembentukan nota secara otomatis. Satu referensi harus menghasilkan satu dampak bisnis. Tindakan korektif memerlukan pemeriksaan dan kewenangan tersendiri.
5. Ulangi kontrol yang gagal, cek kasir dan cetak ulang pada versi pemulihan, lalu periksa transaksi baru yang terjadi sejak T2. Catat selisih tersisa dan persetujuan penanggung jawab sebelum membuka fungsi terdampak.

## Matriks temuan dan fase penanganan

ID di bawah menghubungkan temuan dengan pemeriksaan ulang pada [kasus regresi](kasus-regresi.md). Fase menunjukkan tindak lanjut menurut [roadmap](../../LINA_FLOWERS_MASTER_CONTEXT.md#14-openspec-dan-roadmap). Keberadaan suatu temuan tidak menyatakan insiden telah terjadi.

| Temuan dan bukti | Risiko | Kasus dan kriteria pembanding | Fase |
|---|---|---|---|
| B1 · [Metadata aktif](pos-dan-database.md#metadata-database-aktif), riwayat SQL parsial dan DDL runtime | Struktur, hak akses dan aksi hapus aktif belum pasti. GET tertentu dapat menulis. | Periksa metadata sebelum perubahan struktural. POS-05, POS-08, POS-09 dan MTO-01 harus memiliki bukti relasi yang sesuai. | 0.2 untuk akses, 0.3 untuk integritas, ulangi sebelum 1.1 |
| A1 · [Jalur publik](pos-dan-database.md#selisih-terhadap-harden-api-auth) dan request berdasarkan kode | Harga, label internal atau perubahan order di luar hak yang dimaksud. | POS-01, POS-03, POS-07 dan MTO-01. Periksa kolom publik serta ruang verifikasi pada tiap cabang, termasuk pesan kesalahan. | 0.2 |
| A2 · [Matriks izin](pos-dan-database.md#matriks-84-operasi-api), peran Tamu dan perbedaan handler produk | Izin staf lebih luas dari kebutuhan, akses keuangan atau media tidak sengaja. | POS-03, POS-05, POS-08, POS-09. Bandingkan akses tanpa sesi, Tamu, Admin, Owner dan peran tidak dikenal per metode. | 0.2 |
| A3 dan A4 · [Identitas dan sesi](pos-dan-database.md#selisih-terhadap-harden-api-auth) | Cart tercampur, aktor atau target peran salah, konfigurasi sesi tidak terisolasi. | POS-04 dan POS-07. Verifikasi objek, peran, izin notifikasi dan sesi invalid di lingkungan uji. | 0.2 |
| H1 · [Urutan mutasi](pos-dan-database.md#urutan-mutasi-yang-perlu-dilindungi) | Hapus detail tanpa menghapus kepala, kehilangan pekerjaan atau hubungan lama. | POS-08 dan POS-09. Tolak hapus berisiko sebelum mutasi, gunakan arsip dan periksa data terkait. | 0.3 |
| H1 · [Enam rincian](pos-dan-database.md#enam-rincian-dari-sumber-hingga-cetak-ulang), ketergantungan nama master dan unit lama | Nama, label, satuan atau patokan berbeda saat cetak ulang. Histori pembelian terpisah belum terbukti. | POS-02–04, POS-08 dan POS-10. Cocokkan tiap baris, laporan dan perangkat. Jangan mengarang nilai yang hilang. | 0.3, pertahankan saat 1.2 |
| F1 · [Penjualan dan pelunasan](kasus-regresi.md#pos-05--penjualan-lunas-dan-belum-dibayar) | Penulisan terpisah dapat meninggalkan ketidakcocokan nota, pembayaran dan stok. Status lama dapat berbeda dari dana masuk. | POS-05–07. Rekonsiliasi satu transaksi, detail, pembayaran dan piutang. | 0.3 |
| F2 · [Periode laporan](kasus-regresi.md#pos-06--batas-wib-cicilan-pelunasan-dan-koreksi) | Batas UTC dan WIB, status Paid, tanggal pelunasan massal dan jumlah mentah lintas unit memengaruhi pembandingan. | POS-02, POS-05, POS-06 dan POS-08. Bandingkan berdasarkan hari, dasar tanggal, filter dan unit yang sama. | 0.3 menjaga angka historis, Phase 6 meninjau definisi bersama |
| S1 · [Ketergantungan stok](pos-dan-database.md#s1--peta-ketergantungan-stok) | Produk hilang setelah reload, kapasitas semu, batas per baris berbeda dari total request, decrement berbeda dari pcs. | POS-01, POS-02, POS-04, POS-07 dan MTO-01. Pisahkan MTO, lindungi POS dan nilai lama, cek arsip saat cart dipulihkan. | 1.1, terkait H1 di 0.3 |
| P1 · [Produksi dan setoran](pos-dan-database.md#p1--produksi-packing-dan-pengiriman) | Pekerjaan di luar aplikasi tak terlihat, siap terlalu dini atau dihitung ganda. | POS-09 dan MTO-11. Uji tanpa penugasan, dengan setoran dan campuran. Pertahankan saldo lama dan pengiriman manual. | 5.2 |

**Batas keputusan.** Tidak diperlukan keputusan perhitungan upah retail untuk menuntaskan acuan, melanjutkan produksi manual, packing atau pengiriman. Tahap berikutnya mengikuti keputusan pemilik dan tidak dimulai oleh pemeriksaan ini.
