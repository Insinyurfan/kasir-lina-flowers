## 1. Perintah ESC/POS dan penyandi raster

Bagian paling murni — tidak butuh printer maupun peramban, jadi dikerjakan lebih dulu agar bisa diuji sendirian.

- [x] 1.1 Buat `lib/escposTermal.ts` berisi penyusun perintah dasar (inisialisasi `ESC @`, umpan baris, potong/umpan akhir) dan verifikasi lewat skrip node di scratchpad yang mencetak byte keluaran dan mencocokkannya dengan urutan yang diharapkan
- [x] 1.2 Tambahkan pengubah `ImageData` → bitmap 1-bit memakai ambang luminansi, dan verifikasi dengan gambar uji buatan (kotak hitam-putih 8×8) bahwa bit yang dihasilkan persis sesuai pola
- [x] 1.3 Tambahkan pembungkus perintah `GS v 0` yang memecah bitmap menjadi pita setinggi ~128 baris, dan verifikasi bahwa bitmap 300 baris menghasilkan 3 perintah dengan tinggi 128/128/44 serta header `xL/xH/yL/yH` yang benar
- [x] 1.4 Verifikasi lebar 384 titik menghasilkan 48 byte per baris dan lebar yang bukan kelipatan 8 ditolak dengan galat yang jelas

## 2. Perender struk ke canvas

- [x] 2.1 Buat `lib/strukTermalCanvas.ts` yang menerima transaksi + pengaturan toko + mode (`struk`/`surat-jalan`) dan menggambar kepala struk (logo, nama toko, alamat) ke canvas 384 titik, memakai ulang `loadImage()` dari `lib/notaDocument.ts`; verifikasi dengan menyimpan hasilnya sebagai PNG di scratchpad lalu memeriksanya secara visual
- [x] 2.2 Gambar blok meta (nomor transaksi, tanggal, kasir, pelanggan) dan verifikasi nilainya cocok dengan yang tampil di `app/struk/[id]/page.tsx` untuk transaksi yang sama
- [x] 2.3 Gambar rincian barang memakai `wrapCanvasText()` untuk nama panjang, dan verifikasi bahwa nama yang melebihi lebar kertas turun ke baris berikutnya tanpa terpangkas atau meluber
- [x] 2.4 Terapkan mode `surat-jalan`: sembunyikan harga satuan, subtotal, dan total; verifikasi dengan merender transaksi yang sama pada kedua mode dan membandingkan kedua PNG-nya
- [x] 2.5 Tangani toko tanpa `receiptLogo`: verifikasi kepala struk rapat ke nama toko tanpa ruang kosong menggantung
- [x] 2.6 Gambar catatan penutup dan umpan kertas di akhir, lalu verifikasi tinggi canvas ikut isi (tidak terpotong pada transaksi dengan 20+ barang)

## 3. Lapisan Bluetooth

- [x] 3.1 Buat `lib/printerTermal.ts` dengan deteksi dukungan: bedakan `navigator.bluetooth` tidak ada versus `getAvailability()` bernilai false, dan verifikasi keduanya mengembalikan keadaan yang berbeda dan bisa dibedakan pemanggil
- [x] 3.2 Implementasikan pemilihan perangkat lewat `requestDevice({ acceptAllDevices: true, optionalServices: [...] })` dengan daftar UUID printer termal yang lazim, lalu verifikasi di Chrome desktop bahwa pemilih muncul dan pembatalan tidak melempar galat ke pengguna
- [x] 3.3 Telusuri layanan terpilih untuk menemukan karakteristik yang bisa ditulisi; verifikasi bahwa perangkat tanpa karakteristik tulis menghasilkan pesan "printer tidak dikenali", bukan galat teknis
- [x] 3.4 Simpan dan muat `{ id, name }` di `localStorage`; verifikasi konfigurasi bertahan setelah tab ditutup dan setelah login sebagai pengguna lain di perangkat yang sama
- [x] 3.5 Implementasikan penyambungan ulang lewat `getDevices()` dengan jalan mundur ke pemilih; verifikasi pada peramban yang tidak punya `getDevices()` bahwa cetak tetap berhasil setelah pemilih muncul
- [x] 3.6 Implementasikan pengiriman berpotong dengan `writeValueWithoutResponse` bila tersedia, termasuk pengecilan ukuran potongan saat penulisan ditolak; verifikasi kiriman ~48 KB sampai utuh ke printer
- [x] 3.7 Tambahkan penjaga "satu cetakan pada satu waktu" di tingkat modul dan verifikasi dua panggilan cetak beruntun menghasilkan satu cetakan plus satu penolakan, bukan cetakan tercampur
- [x] 3.8 Pastikan kegagalan dan putus sambungan di tengah jalan melempar galat yang bisa dibedakan; verifikasi dengan mematikan printer di tengah cetak bahwa pemanggil menerima kegagalan, bukan keberhasilan

## 4. Konfigurasi printer di halaman Akun

- [x] 4.1 Buat `components/PengaturanPrinterTermal.tsx` dengan keadaan "belum ada printer" dan tombol hubungkan; verifikasi komponen render tanpa galat di `/akun`
- [x] 4.2 Tampilkan nama printer tersimpan beserta status tersambung/terputus, dan verifikasi status berubah setelah printer dimatikan lalu dinyalakan
- [x] 4.3 Tambahkan tombol Test Print yang mengirim cetakan contoh berisi identitas toko dan contoh baris struk; verifikasi kertas benar-benar keluar dan konfirmasi hanya muncul saat pengiriman berhasil
- [x] 4.4 Nonaktifkan Test Print saat belum ada printer terkonfigurasi, dan verifikasi tombolnya memang tidak bisa ditekan
- [x] 4.5 Tambahkan tombol lepas/ganti printer, dan verifikasi konfigurasi tersimpan benar-benar terhapus dari perangkat
- [x] 4.6 Tampilkan keterangan pengganti pada peramban tanpa Web Bluetooth yang menyebut Chrome/Edge di Android/Windows/macOS/Linux dan menunjuk tombol cetak biasa; verifikasi di Safari bahwa tidak ada tombol yang tampak bisa ditekan
- [x] 4.7 Sisipkan komponen ini ke `app/(frontend)/akun/page.tsx` sebagai satu bagian "Printer Termal", dan verifikasi halaman Akun yang sudah ada tetap berfungsi seperti sebelumnya

## 5. Tombol cetak di halaman struk

- [x] 5.1 Tambahkan tombol "Cetak Bluetooth" ke `.receipt-actions` di `app/struk/[id]/page.tsx` tanpa mengubah tombol Cetak dan Bagikan yang ada; verifikasi ketiganya muncul dan tombol lama tetap memanggil dialog cetak sistem
- [x] 5.2 Sambungkan tombol itu ke perender + pengirim, hormati mode dari query `?type=`; verifikasi struk dan surat jalan keluar dengan isi yang sesuai
- [x] 5.3 Tampilkan keadaan "sedang mencetak" pada tombol selama proses berlangsung, dan verifikasi tombol tidak bisa ditekan ulang selama itu
- [x] 5.4 Arahkan kasir ke konfigurasi printer bila tombol ditekan tanpa printer tersimpan, dan verifikasi tidak ada galat teknis yang bocor ke layar
- [x] 5.5 Sembunyikan tombol Bluetooth pada peramban tanpa dukungan, dan verifikasi di Safari/iOS bahwa hanya tombol cetak lama yang tampil

## 6. Verifikasi menyeluruh

- [x] 6.1 Jalankan `npx tsc --noEmit` dan pastikan nol galat
- [x] 6.2 Jalankan `npx eslint` pada berkas yang disentuh dan pastikan tidak ada galat baru dibanding sebelum perubahan
- [ ] 6.3 Cetak satu struk sungguhan dari HP Android ke printer termal 58mm dan bandingkan hasilnya dengan struk di layar: logo, rincian barang, total, catatan penutup
- [ ] 6.4 Cetak satu surat jalan dari transaksi yang sama dan verifikasi tidak ada harga maupun total yang ikut tercetak
- [ ] 6.5 Buka halaman struk di iPhone dan verifikasi tombol cetak lama tetap berfungsi sementara tombol Bluetooth tidak ditawarkan
- [ ] 6.6 Uji pemulihan: matikan printer di tengah cetak, pastikan pesan gagal muncul, lalu cetak lagi tanpa memuat ulang halaman dan pastikan berhasil
