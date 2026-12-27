## 1. Acuan izin dan lingkungan uji

- [x] 1.1 Cocokkan ekspor handler dan pemanggil saat apply dengan [matriks Phase 0.1](../../../../docs/baseline/pos-dan-database.md#matriks-84-operasi-api), [design](design.md) dan delta aktif `harden-api-auth`. Catat setiap perubahan dari 84 pasangan awal serta status bukti A1–A4 dan pemilik pekerjaan tanpa mengubah status change lama.
- [x] 1.2 Susun matriks uji dari [kontrak akses](specs/internal-api-boundaries/spec.md) dengan metode, cabang, peran, lingkup objek, kolom, efek dan hasil yang diharapkan. Periksa otomatis bahwa tidak ada ekspor atau cabang baru yang luput dari kebijakan.
- [x] 1.3 Siapkan uji lokal dengan pengguna sintetis lintas peran dan pengganti akses data, media dan notifikasi. Buktikan penolakan tidak mencapai penulisan, DDL atau unggahan. Pastikan pengujian tidak terhubung ke produksi.

## 2. Pemeriksaan sesi dan peran

- [x] 2.1 Baca panduan Next.js lokal sesuai AGENTS.md lalu gunakan kembali helper sesi dan izin untuk kebijakan per cabang. Uji 401 tanpa sesi, 403 tanpa hak serta penolakan operasi ambigu sebelum efek samping.
- [x] 2.2 Verifikasi persyaratan sesi khusus pada change lama. Jika masih ada sumber cadangan, hilangkan ketergantungan itu. Uji sesi sah, kedaluwarsa, pengguna tidak ada dan konfigurasi khusus kosong tanpa mencetak nilai rahasia atau mengubah hosting.
- [x] 2.3 Tolak peran tak dikenal pada pembacaan sesi dan mutasi akun. Pertahankan aturan Owner utama dan profil sendiri. Uji bahwa masukan peran asing tidak memberikan Admin dan edit profil tidak mengubah hak.

## 3. Katalog, identitas toko dan Tamu

- [x] 3.1 Pisahkan proyeksi katalog aktif dari master dan arsip, termasuk varian serta kode pelanggan. Uji bentuk respons sampai kolom bersarang dan pesan gagal agar tidak membuka harga, stok numerik atau data staf.
- [x] 3.2 Batasi pengaturan publik untuk login dan beranda. Pisahkan pembacaan minimum dari inisialisasi yang menulis. Uji pengaturan kosong, penuh, tampilan dan ringkas serta pastikan dokumen staf tetap mendapatkan data yang diperlukan.
- [x] 3.3 Sesuaikan halaman produk dan cart Tamu agar bisa memilih item, menyimpan kuantitas, memuat ulang dan menyusun permintaan WhatsApp tanpa harga maupun saldo internal. Uji cart lama dengan nilai tersimpan, termasuk respons simpan dan respons galat.
- [x] 3.4 Batasi semua operasi cart pada pengguna sesi dan scope yang diizinkan. Uji dua pengguna pada perangkat yang sama, dua scope milik staf, scope tidak dikenal, serta penolakan akses POS untuk Tamu tanpa mengosongkan cart.

## 4. Pesanan manual

- [x] 4.1 Batasi pengajuan dan ringkasan berbasis kode. Uji Menunggu, Ditolak dan diterima dengan respons tanpa kontak, harga, catatan privat atau nomor transaksi pada cabang kode saja.
- [x] 4.2 Tambahkan cabang verifikasi yang dibedakan tegas dari pembuatan pesanan. Cocokkan kode atau TRX dengan nomor pada order terkait. Uji hasil sah, kegagalan umum, batas percobaan dan format lama tanpa tercipta order baru.
- [x] 4.3 Perbarui katalog, halaman orderan dan lacak agar verifikasi menggunakan badan permintaan. Uji akses harga final hanya bagi pembeli yang cocok pada order diterima dan pelacakan tanpa harga, kontak di URL atau login staf.
- [x] 4.4 Periksa ulang bukti, status dan versi rincian ketika menyimpan revisi, menerima atau menolak order. Uji dua operasi bersamaan di lingkungan terisolasi. Pastikan versi lama ditolak dengan 409, tanpa transaksi ganda atau perubahan parsial.

## 5. Operasi staf dan pembatasan objek

- [x] 5.1 Pisahkan daftar akun Owner, profil sendiri dan pilihan kasir minimum. Sesuaikan pemanggil akun, laporan dan transaksi manual. Uji bahwa Admin tetap dapat memilih kasir tanpa menerima daftar profil penuh dan aktor audit tidak berubah.
- [x] 5.2 Selaraskan aturan master dan varian pada jalur koleksi dan per ID beserta formulir terkait. Uji tambah varian POS, edit umum Admin tanpa mengubah barcode, arsip dan pulihkan, penolakan perubahan kolom terlindungi serta penolakan hapus permanen oleh Admin dengan data sintetis.
- [x] 5.3 Periksa pembatasan unggah produk dan bukti pengeluaran. Uji penolakan Tamu sebelum pemrosesan berkas dan keberhasilan Owner serta Admin memakai penyimpanan simulasi.
- [x] 5.4 Terapkan cakupan kotak masuk dari peran sesi pada baca, tandai dan sembunyikan notifikasi. Uji satu ID, beberapa ID lintas peran dan semua pesan. Verifikasi pengirim staf tepercaya serta notifikasi pengajuan publik.
- [x] 5.5 Cocokkan operasi pelanggan, harga, dashboard, log, transaksi, status pesanan, pembayaran, piutang, pengeluaran dan laporan dengan matriks. Uji baca serta mutasi, termasuk pembatasan data kontak pada relasi dan balasan perubahan status.
- [x] 5.6 Cocokkan akses kelompok, pengrajin, tarif, tugas, setoran, penarikan, rekap upah dan packing. Uji jalur staf sah termasuk penyelesaian manual tanpa pencatatan pengrajin dan penolakan Tamu.
- [x] 5.7 Pisahkan penanganan kegagalan verifikasi publik dari kedaluwarsa sesi internal. Periksa cache dan data lokal setelah keluar. Uji alur login ulang staf, perangkat bersama dan halaman publik tanpa pengalihan yang keliru.

## 6. Bukti penerimaan dan pemeriksaan akhir

- [x] 6.1 Jalankan matriks per operasi untuk publik, Tamu, Admin, Owner dan peran asing sesuai relevansi. Catat status, kolom dan efek per kasus. Cocokkan seluruh skenario spesifikasi dan kaitkan hasil yang relevan dengan verifikasi tertunda di change lama.
- [x] 6.2 Jalankan uji perhitungan lama serta [regresi POS dan MTO](../../../../docs/baseline/kasus-regresi.md) terkait di lingkungan uji aman. Bandingkan harga, cart, nota, label, pelacakan dan produksi manual. Pisahkan bukti simulasi, browser dan perangkat nyata serta tandai yang belum terverifikasi.
- [x] 6.3 Tinjau perbedaan Git, validasi OpenSpec secara ketat dan catat bukti kesiapan, risiko tersisa serta cara kembali yang tetap melindungi data. Konfirmasi tidak ada migrasi, perubahan pengaturan layanan, deploy atau klaim penyelesaian H1 dalam change ini.
