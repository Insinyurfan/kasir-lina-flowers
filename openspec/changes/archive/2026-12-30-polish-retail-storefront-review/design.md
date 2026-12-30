## Context

Checkout, tarif pengiriman dan pembayaran telah diimplementasikan di cabang Preview, tetapi belum diaktifkan untuk transaksi nyata. Katalog retail publik masih kosong karena data siap terbit belum diisi. Halaman perlu dapat ditinjau tanpa mengarang produk.

## Decisions

- Gunakan gambar editorial floral asli sebagai latar hero. Foto bersifat dekoratif; semua produk tetap berasal dari API katalog retail.
- Baca status checkout dari endpoint publik yang sudah ada. Saat status tidak dapat dibaca, gunakan pesan aman bahwa pemesanan online belum dibuka.
- Keadaan kosong memberi jalan ke katalog permintaan manual. Penjelasan alur menyebut cara kerja retail setelah aktif tanpa memberi kesan pembelian sudah tersedia.
- Detail produk mengikuti status yang sama, sehingga tidak menyebut fase mendatang ketika checkout benar-benar aktif.

## Verification

Periksa TypeScript, lint pada berkas yang diubah, build, browser desktop/ponsel, regresi katalog manual dan status checkout mati, lalu Preview. Jangan menerbitkan produk atau mengaktifkan gate.
