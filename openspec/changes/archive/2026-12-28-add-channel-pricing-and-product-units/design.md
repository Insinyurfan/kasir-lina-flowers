## Context

Lihat [tujuan](proposal.md) dan [skenario](specs/channel-pricing-and-product-units/spec.md). Pembanding kode adalah `b47f034`. Harga eceran ditentukan terpisah oleh toko. Pilihan teknis di bawah merupakan usulan untuk ditinjau sebelum Apply.

| Jalur saat ini | Konsekuensi |
|---|---|
| [Skema](../../../../prisma/schema.prisma) menyimpan `Product.harga`, `satuanHarga` dan `ProductVariant.priceModifier` absolut. | Produk gross memerlukan harga retail independen. Varian tanpa harga khusus bisa berbeda dengan varian yang sengaja ditutup. |
| [Satuan](../../../../lib/satuan.ts) membulatkan per satuan pesan. Fungsi lama memakai faktor 1 untuk kode tak dikenal. | Harga lama harus tetap bisa direproduksi. Pemeriksaan retail perlu jalur ketat. |
| [POS](<../../../../app/(frontend)/pos/page.tsx>) dan [nota manual](../../../../components/ManualTransactionModal.tsx) membaca patokan varian pelanggan, patokan produk pelanggan, lalu harga katalog varian atau produk. | Varian 0 berarti patokan tingkat produk pada harga pelanggan. Label Aneka terpisah dari pilihan varian. |
| [Transaksi](<../../../../app/(backend)/api/transaksi/route.ts>) dapat mengingat harga dasar pada varian 0. [API harga pelanggan](<../../../../app/(backend)/api/harga-pelanggan/route.ts>) dapat membersihkan patokan varian ketika menyimpan patokan produk. | Uji kedua jalur secara terpisah. Penulisan harga retail tidak menyentuh keduanya. |
| [Request manual](<../../../../app/(backend)/api/request-pesanan/route.ts>) memakai harga master sebagai acuan awal dan mencatat pcs. Staf mengonfirmasi nominal akhir sebelum transaksi. | Acuan awal dari produk berbasis gross belum membuktikan harga per pcs. Pertahankan verifikasi, konfirmasi staf dan batas pengungkapan lama. |

## Goals / Non-Goals

**Tujuan desain.** Satu fungsi server untuk menilai kesiapan harga per kombinasi, pratinjau Owner dan pemakaian lanjutan oleh etalase. Jaga agar penyuntingan, penerbitan dan pembelian merupakan operasi terpisah. Gunakan ID produk dan varian yang sudah ada.

**Batas.** Pertahankan sumber harga POS, konversi stok LEGACY, harga pelanggan, kewenangan negosiasi, upah dan pembayaran. Penjualan POS dan request manual tetap memakai kontrak yang ada. Penggantian aturan override kasir lama atau tarif grosir per lusin memerlukan perubahan tersendiri. Kesiapan harga menjadi salah satu masukan untuk Phase 1.3.

## Decisions

### 1. Satuan baku dan harga aktif

Usulkan dua tabel aditif. Alternatif kolom per kanal dan satuan pada produk serta varian lebih ringkas untuk pcs saja, tetapi menggandakan aturan validasi dan berisiko ikut terkirim lewat seleksi master yang luas.

- `ProductUnit` menghubungkan produk dengan kode, faktor pcs dan status aktif. Unik per produk dan kode. Periksa kecocokan kode dengan 1, 12, 72, 144 di server dan DB. Siapkan baris untuk produk yang dikonfigurasi saja, termasuk pcs dan satuan dasar yang dikenali. Hindari penciptaan data saat membaca. Produk lama yang belum disiapkan tetap dapat dijual di kasir.
- `ProductPrice` menyimpan produk, satuan, varian opsional, kanal, aturan harga, rupiah, versi dan waktu. Batasi penulisan awal pada retail pcs. Gunakan satu baris terkini per kombinasi dengan dua indeks unik parsial terpisah untuk varian kosong dan terisi. Ini mengatasi kemungkinan duplikasi nilai NULL. Catat riwayat perubahan melalui audit. Periksa indeks setelah setiap perubahan Prisma.
- Gunakan FK yang menjamin kepemilikan satuan dan varian oleh produk yang sama, termasuk kunci gabungan pendukung bila diperlukan. Tolak penghapusan berisiko melalui [pemeriksaan rujukan](../../../../lib/integritasProduk.ts) sebelum efek samping media. FK pembatas melindungi jalur lain. Arsip dan pemulihan tidak menghapus harga.
- Jangan isi harga contoh saat migrasi. Tampilkan daftar satuan yang perlu ditinjau, termasuk nilai kosong, asing dan konfigurasi yang bertentangan. Tahan kesiapan retail sampai perbaikan terverifikasi. Koreksi satuan dasar mengikuti hak Owner lama dan memerlukan pemeriksaan ulang patokan pelanggan.

### 2. Kebijakan pilihan dan hak akses

Usulkan pengaturan harga terpisah di [halaman produk](<../../../../app/(frontend)/produk/page.tsx>) untuk Owner. Izinkan penyimpanan hanya setelah produk atau varian mempunyai ID permanen. Admin yang menambah varian menghasilkan pilihan tanpa harga retail. Alternatif pewarisan otomatis berisiko menjual varian berbahan mahal terlalu murah.

| Aturan | Hasil pratinjau |
|---|---|
| Harga sendiri | Gunakan nominal aktif yang positif persis sekali. |
| Ikuti produk | Hanya untuk varian dengan izin eksplisit. Gunakan nominal aktif induk. |
| Kosong atau nonaktif | Tampilkan alasan belum siap. Tidak ada pencarian patokan lain. |

Usulan API internal berupa GET dan PUT pada `/api/produk/[id]/harga-retail` serta POST pratinjau di subrute `pratinjau`. Validasi sesi Owner sebelum pembacaan atau penulisan bisnis. Terapkan daftar kolom masukan yang dibolehkan, termasuk perlindungan operasi produk dan varian gabungan. Tolak tanpa sesi dengan 401, peran salah dengan 403, masukan tidak valid dengan 400 dan benturan versi dengan 409. Pertahankan izin lama pada penambahan produk dan varian biasa. Hindari cache bersama. Perluas matriks akses dan uji service worker.

### 3. Hitungan server dan pemisahan kanal

Pilih kanal lewat konteks operasi tepercaya. Gunakan fungsi internal yang sama untuk pratinjau dan calon pembaca retail. Masukan pratinjau hanya identitas produk, varian bila relevan dan jumlah pcs. Pastikan varian wajib dipilih bila ada. Tolak ID silang. Validasi bilangan sebelum perkalian dan penjumlahan, termasuk nilai di atas batas Int PostgreSQL. Nominal dalam rupiah bulat. Hitung subtotal dari harga efektif dikali jumlah pcs. Jangan menerima harga, faktor, peran atau promo dari klien.

Gabungkan hasil pemeriksaan harga dengan [aturan MTO](../../../../lib/mto.ts) untuk menampilkan alasan terpisah seperti harga kosong, satuan belum sah atau pilihan ditutup. Untuk LEGACY pertahankan aturan ketersediaan jalurnya. Keluarkan hanya informasi yang diperlukan Owner. Katalog publik lama, Tamu dan request tetap memakai proyeksi yang sudah dibatasi. Tidak ada endpoint retail publik pada tahap ini.

Pertahankan `hitungHargaSatuan` pada POS dan bandingkan pembulatan per unit dengan [POS-02 dan POS-03](../../../../docs/baseline/kasus-regresi.md). Contoh Rp280.000 per gross dibagi 12, dibulatkan menjadi Rp23.333 lalu dikali tiga. Pembulatan setelah perkalian akan berbeda satu rupiah. Petakan selisih per baris sebelum perubahan apa pun pada sumber harga kasir.

### 4. Konsistensi penulisan dan histori

Gunakan transaksi basis data dengan urutan kunci produk, varian, satuan dan harga berdasarkan ID. Bila perlu membaca waktu produksi, ikuti urutan kunci Phase 1.1. Validasi versi konfigurasi per produk di bawah kunci termasuk saat penyimpanan pertama. Naikkan versi setiap edit harga, aturan atau faktor agar perubahan induk juga membatalkan pratinjau turunan yang usang. Periksa kembali pilihan dan status master pada setiap operasi. Gunakan satu pembacaan konsisten untuk pratinjau. Tampilkan kembali versi terbaru setelah konflik tanpa menghapus draf lokal.

Catat audit perubahan minimum dalam transaksi yang sama dengan aktor sesi, sasaran dan nilai sebelum serta sesudah. Batalkan seluruh penyimpanan bila salah satu baris atau audit gagal. Periksa perilaku pencatatan log lama terhadap kegagalan sebelum menggunakannya.

Tambahkan faktor pcs per satuan pesan yang dapat kosong pada rincian penjualan baru. Gunakan satuan yang disepakati pada baris dan faktor baku yang terbukti. Simpan kosong untuk data tanpa bukti, termasuk satuan hasil tebakan. Pertahankan `unitSource`, nominal, nama, label, centang packing dan estimasi lama selama koreksi yang tidak mengganti pilihan. Menghitung ulang dari master saat cetak berisiko mengubah histori. Biarkan konversi stok serta upah di luar penggunaan faktor baru.

## Risks / Trade-offs

- **Harga grosir terbaca sebagai harga pcs** → Pisahkan operasi, uji nilai penanda privat pada respons, galat, log yang terlihat pengguna dan cache.
- **Harga turunan aktif setelah penonaktifan** → Uji pergantian aturan, penggantian harga induk dan pembacaan paralel. Tidak ada pengalihan otomatis saat harga dinonaktifkan.
- **Perubahan skema merusak uji transisi lama** → Pisahkan tahap sebelum 0.3, 0.3, 1.1 dan 1.2 di [uji integrasi](../../../../scripts/uji-integrasi-akses.cjs). Uji SQL berulang, FK, indeks, jumlah dan nilai per ID.
- **Permintaan lama berbeda dari retail** → Pertahankan rincian request, konfirmasi dan akses harga final. Pisahkan UI pembelian publik pada fase etalase.
- **Penghapusan lebih terbatas setelah konfigurasi** → Sediakan penjelasan dan arahkan ke arsip saat harga atau satuan masih dirujuk.

## Migration Plan

1. Ambil pembanding sintetis di PostgreSQL sementara. Jalankan regresi akses, histori, satuan dan MTO sebelum mengubah skema. Ikuti AGENTS.md saat mulai menulis kode.
2. Uji skema aditif setelah skema 1.1, buat ulang klien, periksa pembaca lama dan uji pemulihan cadangan terisolasi. Jangan memperbarui harga atau transaksi lama secara massal.
3. Setelah persetujuan penerapan produksi tersendiri, urutkan skema, aplikasi dan pengisian contoh terpilih oleh Owner. Produk tetap belum dipublikasikan oleh langkah ini.
4. Jika ada selisih, hentikan pengelolaan harga retail. Pertahankan data dan pembaca yang kompatibel. Cocokkan seluruh penjualan sejak cadangan sesuai [prosedur pemulihan](../../../../docs/baseline/verifikasi-dan-pemulihan.md) sebelum tindakan pemulihan data.

## Open Questions

Produk dan varian pertama untuk pengisian harga riil dapat dipilih menjelang uji operasional. Paket retail dan harga grosir khusus per satuan dapat ditinjau pada usulan terpisah setelah ada contoh operasional.
