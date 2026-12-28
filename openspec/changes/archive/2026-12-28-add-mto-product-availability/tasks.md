## 1. Pembanding dan skema

- [x] 1.1 Baca panduan Next.js lokal sesuai AGENTS.md. Cocokkan [desain](design.md) dan [skenario](specs/mto-product-availability/spec.md) dengan jalur S1. Catat matriks pembaca dan penulis serta hasil awal MTO-01, POS-04 dan POS-08 dalam verifikasi.md.
- [x] 1.2 Siapkan data sintetis pada [uji integrasi](../../../../scripts/uji-integrasi-akses.cjs) dengan stok 0, 1 dan 99999, produk beragam varian dan dua peran staf. Buktikan uji berhenti bila klaster sementara tidak dapat diverifikasi.
- [x] 1.3 Tambahkan mode, status, rentang produksi, penanda stok dan salinan estimasi sesuai desain. Uji SQL aditif dua kali dari skema 0.3, lalu bandingkan ID, FK, stok, pengaturan, jumlah baris dan pembacaan nota sebelum serta sesudah.
- [x] 1.4 Pisahkan tahap skema sebelum 0.3, sesudah 0.3 dan sesudah 1.1 pada pengujian. Jalankan validasi Prisma, generate dan uji pembaca lama tanpa mengaktifkan MTO otomatis.

## 2. Aturan ketersediaan dan pengelolaan

- [x] 2.1 Terapkan fungsi penentuan status dan visibilitas. Uji seluruh kombinasi induk dan varian, arsip, produk tanpa varian, semua tersembunyi, ID salah induk serta konfigurasi tidak lengkap.
- [x] 2.2 Terapkan rentang toko, produk dan varian serta estimasi gabungan. Uji bawaan 2–4, penghapusan override, pre-order, perubahan karena kendala bahan, akhir pekan, pasangan tidak valid dan contoh 2–6 bersama 4–5 menjadi 4–6.
- [x] 2.3 Perbarui pengaturan Owner dan API produk, termasuk jalur varian langsung dan gabungan. Uji hak akses setiap metode, penolakan payload campuran tanpa efek sebagian, log aktor sesi dan keutuhan foto, barcode, harga serta informasi toko.
- [x] 2.4 Tambahkan kontrol Owner untuk aktivasi MTO, status dan rentang. Uji buat tanpa stok, edit nama tanpa menimpa nilai lama, kembali ke mode lama dengan konfirmasi stok, serta penambahan varian oleh Admin yang mewarisi induk.

## 3. Katalog dan keranjang

- [x] 3.1 Petakan respons produk internal, publik dan Tamu sesuai peran. Uji daftar kolom produk serta varian untuk kedua mode dan pastikan stok, harga internal, produk arsip serta pilihan tersembunyi tidak bocor.
- [x] 3.2 Perbarui katalog publik, pencarian, modal pilihan, input jumlah dan keranjang lokal. Uji 1, 12, 13, 24, 25, 99, 100 dan 7200 pcs yang sah sesudah reload tanpa pemotongan, review atau penggantian harga otomatis.
- [x] 3.3 Sesuaikan pembacaan SQL cart staf dan operasi cart Tamu sesuai mode. Bandingkan kuantitas setelah simpan dan muat ulang, penggantian akun, kegagalan API, penutupan varian dan alur pertanyaan WhatsApp tanpa mengirim pesan nyata.
- [x] 3.4 Bawa status dan waktu efektif ke POS, pemindai dan store. Uji tambah ulang, ganti jumlah, label A dan B, satuan berbeda, harga khusus dan pemulihan cart lama. Pastikan pilihan yang berubah dapat ditinjau atau dihapus tanpa kehilangan baris lain.
- [x] 3.5 Terapkan validasi jumlah dan aritmetika sebelum normalisasi, penggabungan dan penyimpanan. Uji nol, negatif, pecahan, batas Int, subtotal dan total melampaui batas, serta perbedaan 50 kombinasi dengan 50 pcs.

## 4. Penerimaan dan penjualan

- [x] 4.1 Terapkan pemeriksaan MTO serta pencatatan estimasi pada pengajuan dan revisi request. Uji pemilihan varian wajib, status baru, revisi terverifikasi, pembatasan kode publik dan kebijakan stok agregat khusus produk lama.
- [x] 4.2 Periksa ulang versi dan rentang saat penerimaan. Uji bahan habis, kombinasi berubah, request lama tanpa rentang dan pengajuan ulang melalui revisi. Pastikan konflik mempertahankan status Menunggu dan penolakan staf tetap sah.
- [x] 4.3 Terapkan validasi penjualan dan perlakuan stok per baris pada POS, request dan nota manual. Uji transaksi campuran, adjustStock false, pembayaran awal, harga final, satuan dan pengurangan hanya untuk produk lama sesuai jalurnya.
- [x] 4.4 Pertahankan rincian dan waktu yang sudah disetujui ketika master berubah. Bandingkan koreksi Owner, centang packing, laporan dan dokumen POS-08 serta POS-10. Buktikan pesanan tanpa penugasan atau upah dapat dikirim.
- [x] 4.5 Uji dua koneksi saat status, varian atau rentang global berubah bersamaan dengan penjualan dan penerimaan. Uji kedua urutan pemenang serta kegagalan tengah transaksi. Pastikan tidak ada pembayaran, notifikasi atau perubahan stok sebagian.

## 5. Regresi dan pemulihan

- [x] 5.1 Jalankan uji akses 0.2, integritas 0.3, perhitungan lama, integrasi PostgreSQL serta browser pada lebar ponsel dan desktop. Rekam perbandingan kedua mode berdasarkan skenario dan batas bukti perangkat.
- [x] 5.2 Simulasikan penghentian aktivasi dan pemulihan cadangan terisolasi. Cocokkan transaksi sejak pencadangan, salinan estimasi, keranjang, stok per ID dan proteksi hapus tanpa mengaktifkan ulang produk dengan stok semu.
- [x] 5.3 Periksa diff, TypeScript, lint terhadap pembanding, build dan validasi OpenSpec ketat. Catat hasil dan risiko tersisa di verifikasi.md. Pisahkan persetujuan skema produksi, rilis dan aktivasi dari uji lokal.
