## Context

Lihat `proposal.md` — Why untuk motivasinya. Keadaan yang membentuk rancangan ini:

- `app/struk/[id]/page.tsx` dan `app/(frontend)/akun/page.tsx` **sudah** client component (`"use client"`), jadi Web Bluetooth bisa dipanggil langsung tanpa mengubah batas server/klien.
- Struk sudah berukuran 58mm (`@page { size: 58mm auto }`) dan punya dua mode lewat query `?type=`: `struk` (dengan harga) dan `surat-jalan` (tanpa harga).
- Proyek **tidak** memakai pustaka DOM→gambar. `lib/notaDocument.ts` menggambar dokumen A4 langsung ke `<canvas>` dan sudah mengekspor `loadImage()` serta `wrapCanvasText()` yang bisa dipakai ulang apa adanya.
- `lib/` berstruktur datar (`labelPacking.ts`, `notaDocument.ts`, `satuan.ts`), bukan bersarang.
- `public/sw.js` sengaja tidak memanggil `skipWaiting()`; versi baru menunggu pengguna menekan muat ulang.

## Goals / Non-Goals

**Goals:**
- Satu jalur cetak termal yang bisa dipakai kasir tanpa memasang aplikasi apa pun.
- Hasil cetak setia pada struk di layar, termasuk logo dan mode surat jalan.
- Kegagalan yang jujur dan bisa ditindaklanjuti, bukan "berhasil" palsu.

**Non-Goals:**
- Menyentuh jalur `window.print()` yang ada. Kode itu tidak diubah sama sekali.
- Menambah dependensi npm. Web Bluetooth, `<canvas>`, dan `localStorage` semuanya bawaan peramban.
- Mengubah skema basis data.

## Decisions

### 1. Gambar raster, bukan teks ESC/POS

Struk digambar ke canvas lalu dikirim sebagai bitmap.

**Kenapa:** struk memuat `receiptLogo` dari pengaturan toko, dan tata letaknya sudah mapan. Menyusun ulang jadi teks ESC/POS berarti membuang logo dan merancang ulang seluruh tata letak dalam batas 32 karakter per baris — perubahan yang terlihat oleh pelanggan, padahal yang diminta cuma jalur cetak baru.

**Alternatif yang ditolak:** teks ESC/POS murni (lebih cepat dan tajam, tapi kehilangan logo dan memaksa tata letak baru); mode campuran teks+logo (dua jalur tata letak yang harus dijaga selaras — persis jenis duplikasi yang dihindari saat `notaDocument.ts` dipisahkan).

### 2. Menggambar canvas sendiri, bukan memotret DOM

Perender khusus menggambar struk ke canvas selebar **384 titik** (58mm pada 203 dpi), memakai `loadImage()` dan `wrapCanvasText()` dari `lib/notaDocument.ts`.

**Kenapa:** tidak ada `html2canvas` di proyek, dan menambahkannya berarti dependensi baru ~50 KB untuk satu fitur. Pola menggambar manual sudah terbukti dipakai `createA4DocumentBlob()`. Menggambar sendiri juga memberi kendali penuh atas ambang hitam-putih — hal yang justru menentukan keterbacaan di printer termal.

**Konsekuensi yang diterima:** tata letak cetak dan tata letak layar adalah dua kode terpisah yang bisa melenceng. Ditangani dengan menarik data dari sumber yang sama (transaksi + pengaturan toko) dan menaruh perender di satu berkas, seperti `notaDocument.ts` menyatukan nota untuk dua halaman.

### 3. Hitam-putih dengan ambang, bukan dithering

Piksel dijadikan hitam bila luminansinya di bawah ambang tetap.

**Kenapa:** isi struk hampir seluruhnya teks dan garis, yang justru rusak oleh dithering (huruf jadi berbintik). Ambang menghasilkan huruf paling tajam.

**Trade-off:** logo toko yang berupa foto akan terlihat kasar. Bila nanti mengganggu, dithering Floyd–Steinberg bisa diterapkan **hanya pada area logo** tanpa mengubah bagian lain — itu perbaikan lanjutan, bukan prasyarat.

### 4. Perintah `GS v 0` dipecah menjadi pita

Bitmap dikirim sebagai beberapa perintah `GS v 0`, masing-masing setinggi ~128 baris, bukan satu perintah raksasa.

**Kenapa:** struk sepanjang ~1000 baris menghasilkan ~48 KB data. Banyak printer termal murah punya penyangga terbatas dan menolak atau menggantung pada raster tinggi sekali. Pita pendek juga membuat kegagalan terjadi lebih awal dan lebih jelas.

**Alternatif yang ditolak:** `ESC *` per baris (lebih tua, lebih luas didukung, tapi jauh lebih banyak paket dan lebih lambat).

### 5. Menyambung: terima semua perangkat, lalu raba karakteristiknya

`requestDevice({ acceptAllDevices: true, optionalServices: [...] })` dengan daftar UUID layanan yang lazim dipakai printer termal — antara lain `000018f0-…` dan Nordic UART `6e400001-…` — lalu telusuri layanan itu untuk mencari karakteristik yang bisa ditulisi.

**Kenapa:** printer termal pasaran tidak seragam UUID-nya. Menyaring dengan satu UUID berisiko membuat printer kasir tidak muncul di daftar sama sekali — kegagalan yang membingungkan karena tidak ada yang bisa dipilih. Web Bluetooth mewajibkan `optionalServices` diisi bila memakai `acceptAllDevices`; layanan yang tidak didaftarkan tetap tak bisa diakses meski perangkatnya terpilih.

**Konsekuensi:** daftar perangkat memuat benda lain (earphone, jam tangan). Diterima, karena pemilih itu milik peramban dan hanya muncul sekali.

### 6. Menyimpan di perangkat, bukan di basis data

`localStorage` menyimpan `{ id, name }` dari perangkat terpilih.

**Kenapa:** printer menempel pada HP kasir, bukan pada akun. Menyimpannya di `StoreSetting` akan membuat printer kasir A "bocor" ke perangkat kasir B. Ini juga memenuhi persyaratan spec bahwa konfigurasi bertahan lintas pengguna di satu perangkat.

`device.id` dari Web Bluetooth stabil dan terikat origin, jadi aman dipakai sebagai kunci.

### 7. Menyambung ulang lewat `getDevices()`, dengan jalan mundur

Saat cetak diminta, coba `navigator.bluetooth.getDevices()` untuk menemukan kembali perangkat tersimpan lalu `gatt.connect()` tanpa dialog. Bila API itu tidak ada atau perangkatnya tidak ditemukan, tampilkan pemilih lagi.

**Kenapa:** `getDevices()` tidak merata dukungannya. Karena cetak selalu dipicu klik tombol, syarat gestur pengguna untuk memanggil pemilih selalu terpenuhi — jalan mundurnya mulus, bukan buntu.

### 8. Membedakan "peramban tidak mendukung" dari "Bluetooth mati"

Deteksi lewat keberadaan `navigator.bluetooth` (bukan menebak dari user agent), lalu `getAvailability()` untuk tahu apakah ada radio Bluetooth yang hidup.

**Kenapa:** dua keadaan ini butuh kalimat yang berbeda. "Peramban Anda tidak mendukung" pada laptop yang Bluetooth-nya cuma belum dinyalakan adalah saran yang menyesatkan. Menebak iOS dari user agent juga rapuh dan akan salah pada peramban baru.

### 9. Berkas baru, datar, sesuai kebiasaan `lib/`

- `lib/escposTermal.ts` — penyusun perintah ESC/POS dan pengubah bitmap→raster.
- `lib/printerTermal.ts` — sambungan Web Bluetooth, penyimpanan pilihan, pengiriman berpotong.
- `lib/strukTermalCanvas.ts` — perender struk ke canvas 384 titik.
- `components/PengaturanPrinterTermal.tsx` — bagian UI konfigurasi, diimpor halaman Akun.

**Kenapa komponen terpisah:** `app/(frontend)/akun/page.tsx` sudah 882 baris. Menambah satu bagian utuh ke dalamnya membuatnya makin sulit dibaca; halaman cukup memanggil satu komponen.

### 10. Satu cetakan pada satu waktu

Penjaga di tingkat modul menolak permintaan cetak baru selama satu cetakan masih berjalan, dan tombol dinonaktifkan selama proses.

**Kenapa:** GATT tidak punya antrean; dua rentetan tulis yang tumpang tindih menghasilkan kertas berisi cetakan tercampur. Ini langsung memenuhi skenario "menekan cetak dua kali" di spec.

## Risks / Trade-offs

- **Printer memakai UUID di luar daftar** → pemilih tetap menampilkannya, tapi karakteristik tulis tidak ketemu. Ditangani dengan pesan galat yang menyebut merek/model tidak dikenali, bukan galat teknis; daftar UUID mudah ditambah di satu tempat.
- **Cetak terasa lambat (~1–3 detik)** untuk data ~48 KB → pacing potongan disetel, dan tombol menampilkan keadaan "sedang mencetak" supaya kasir tidak menekan berulang.
- **Tata letak cetak melenceng dari tata letak layar** seiring waktu → perender ditaruh di satu berkas dan menarik data dari sumber yang sama; perubahan isi struk harus menyentuh keduanya secara sadar.
- **Logo foto tampak kasar karena ambang** → diterima untuk versi pertama; dithering khusus area logo terbuka sebagai perbaikan lanjutan.
- **MTU kecil pada sebagian perangkat** → potongan dimulai besar dan diperkecil bila penulisan ditolak, ketimbang gagal total.
- **Pengguna iOS mengira fitur rusak** → keterangan eksplisit di halaman konfigurasi dan tidak adanya tombol yang tampak bisa ditekan, sesuai persyaratan spec.

## Migration Plan

Tidak ada migrasi data — tidak ada perubahan skema maupun env baru.

Penggelaran mengikuti alur biasa (push ke `main` → Vercel). Satu hal khas proyek ini: `public/sw.js` tidak memanggil `skipWaiting()`, jadi perangkat yang sudah memasang service worker baru memakai kode baru setelah pengguna menekan muat ulang. Itu perilaku yang memang diinginkan dan tidak perlu diubah untuk fitur ini; cukup diketahui saat menguji di HP — kalau bagian Printer belum muncul, muat ulang dulu.

Rollback: fitur ini murni tambahan dan tidak mengubah jalur cetak lama, jadi mengembalikan commit-nya cukup. Konfigurasi yang tertinggal di `localStorage` tidak berbahaya dan akan diabaikan.
