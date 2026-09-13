## Why

Struk 58mm saat ini hanya bisa keluar lewat `window.print()` — dialog cetak bawaan sistem. Di laptop itu masih masuk akal, tapi kasir memakai HP, dan printer termal saku Bluetooth tidak muncul sebagai printer sistem di Android tanpa aplikasi perantara. Akibatnya jalur cetak yang paling sering dipakai di lapangan justru yang paling tidak didukung: kasir harus membagikan struk sebagai gambar/PDF lalu mencetaknya dari aplikasi lain.

Web Bluetooth memungkinkan halaman struk bicara langsung ke printer termal, sehingga satu ketukan langsung keluar kertas — tanpa aplikasi perantara dan tanpa memasang apa pun.

## What Changes

- **Halaman konfigurasi printer** (bagian baru di Akun): tombol "Hubungkan Printer" memanggil pemilih perangkat bawaan browser, menyimpan pilihan, menampilkan status tersambung/terputus, dan menyediakan tombol **Test Print**.
- **Tombol "Cetak Bluetooth" terpisah** di halaman struk, berdampingan dengan tombol Cetak yang lama. Tombol lama **tidak diubah dan tidak dihapus** — kasir memilih sendiri jalur mana yang dipakai.
- **Perender struk ke gambar raster**: isi struk digambar ke `<canvas>` selebar 384 titik (58mm pada 203 dpi), diambang jadi hitam-putih, lalu dikirim sebagai bitmap ESC/POS. Logo toko, tata letak, dan mode `surat-jalan` (tanpa harga) ikut apa adanya.
- **Deteksi dukungan yang jujur**: pada peramban tanpa Web Bluetooth — terutama **seluruh iOS, termasuk Chrome iOS** — tombol dan menu konfigurasi tidak ditampilkan sebagai pilihan yang seakan bisa dipakai, melainkan disertai keterangan singkat mengapa dan apa gantinya (tombol Cetak lama).
- **Konfigurasi disimpan per-perangkat**, bukan per-akun: printer menempel pada HP/laptop kasir, bukan pada siapa yang login.

Tidak ada perubahan skema basis data dan tidak ada dependensi npm baru.

## Capabilities

### New Capabilities
- `printer-termal-bluetooth`: menghubungkan perangkat kasir ke printer termal Bluetooth dari dalam aplikasi, menguji hasilnya, lalu mencetak struk 58mm langsung ke printer tersebut.

### Modified Capabilities
<!-- Belum ada spec apa pun di openspec/specs (openspec list --specs: "No specs found"),
     jadi tidak ada kapabilitas lama yang persyaratannya berubah. Tombol cetak lama
     sengaja dibiarkan apa adanya. -->

(tidak ada)

## Impact

**Berkas yang tersentuh**
- `app/struk/[id]/page.tsx` — tambah tombol "Cetak Bluetooth" di `.receipt-actions`; tombol Cetak & Bagikan yang ada tidak diubah.
- `app/(frontend)/akun/page.tsx` — tambah bagian "Printer Termal".
- Berkas baru: pembungkus Web Bluetooth, penyusun perintah ESC/POS, dan perender struk ke canvas.

**Yang bisa dipakai ulang**
- `loadImage()` dan `wrapCanvasText()` di `lib/notaDocument.ts` sudah melakukan persis pekerjaan menggambar teks & gambar ke canvas. Proyek ini memang tidak memakai pustaka DOM→gambar (tidak ada `html2canvas`), dan pola menggambar manual ke canvas sudah mapan lewat `createA4DocumentBlob()`.

**Batasan yang harus diterima**
- Web Bluetooth hanya ada di Chrome/Edge (Android, Windows, macOS, Linux). **Tidak ada di iOS mana pun.** Karena kasir juga memakai iPhone/iPad, jalur `window.print()` wajib tetap hidup — ini alasan utama kedua tombol berdampingan, bukan saling menggantikan.
- Wajib HTTPS (produksi sudah, `localhost` dikecualikan browser) dan wajib dipicu gestur pengguna.
- Browser tidak mengizinkan penyambungan diam-diam pada kunjungan pertama; pemilih perangkat harus muncul sekali. Penyambungan ulang tanpa dialog hanya mungkin lewat `navigator.bluetooth.getDevices()`, yang dukungannya terbatas — harus ada jalur mundur yang mulus.
- Perangkat perlu dipasangkan (pair) lebih dulu di setelan Bluetooth sistem, seperti alur aplikasi yang jadi acuan.

**Tidak termasuk (non-goals)**
- Mencetak Nota/Surat Jalan A4 dan label packing A4 — bentuknya bukan termal.
- Mengganti atau menghapus jalur `window.print()`.
- Dukungan printer non-ESC/POS, USB, atau jaringan.
