## Context

Produk retail sudah menyimpan ukuran per pcs dan harga retail; asal pengiriman mempunyai satu default aktif. Kalkulator paket menerima beberapa paket, sedangkan adaptor Biteship menerima satu paket per request. Form tujuan belum mengirim data. Tidak ada ukuran kemasan, kredensial tarif, atau produk terbit pada database aktif.

## Goals / Non-Goals

**Goals:** aturan kemasan terukur yang dapat diisi kemudian, penawaran otomatis berbasis data server, dan tampilan ongkir sementara setelah tujuan lengkap.

**Non-Goals:** membuat kiriman/pickup, menyimpan alamat pelanggan, mengunci tarif untuk pembayaran, atau memakai angka kemasan contoh.

## Decisions

- Satu aturan aktif per produk/varian memuat kapasitas pcs serta ukuran luar dan berat kemasan untuk jumlah sampai kapasitas itu. Varian memakai aturan khusus bila ada; pilihan berbeda selalu dipaketkan terpisah. Ini aman tanpa menebak apakah dua jenis produk muat bersama, walau bisa menghasilkan ongkir lebih tinggi. Owner harus mengukur kemasan yang memang dapat menampung setiap jumlah sampai batas tersebut.
- Jika jumlah melebihi kapasitas, pecah menjadi beberapa paket dengan dimensi luar dan tare aturan yang sama, termasuk paket terakhir. Batas paket menjaga biaya API dan waktu respons. Jika terlampaui, minta bantuan staf alih-alih tarif spekulatif.
- Adaptor tetap satu paket per request. Orkestrator membentuk estimate satu paket untuk tiap panggilan, lalu menggabungkan hanya pasangan kurir dan layanan yang muncul di semua paket. Jika satu panggilan gagal, mode tersebut tidak dapat diberi tarif. Durasi multi paket tidak disatukan menjadi janji baru.
- Endpoint publik menerima hanya ID, jumlah, dan tujuan; semua harga, ukuran, aturan, dan asal dimuat dalam transaksi baca yang konsisten. Panggilan provider dilakukan setelah transaksi. Respons tidak berisi data asal atau tubuh provider. UI membatalkan hasil ketika keranjang/tujuan berubah.
- Kuota tarif memakai tabel database dengan kenaikan atomik untuk jendela per IP dan global. IP disimpan hanya sebagai HMAC dengan secret server; tanpa secret, panggilan provider gagal tertutup. Batas default 6 permintaan/menit/IP dan 120 permintaan/jam global dapat diatur lewat environment. Batas memicu 429 dan `Retry-After` sebelum provider, termasuk bila ada banyak instance Vercel. Pembatas memori yang sudah ada boleh tetap menjadi penyaring awal.
- Aturan kemasan disimpan dalam tabel baru dengan indeks unik parsial untuk satu aturan produk dan satu aturan varian. Endpoint Owner memakai version check dan audit metadata terbatas. SQL migrasi aditif dan kosong.

## Risks / Trade-offs

- [Aturan Owner tidak sesuai kemasan fisik] → UI menegaskan pengukuran dan checkout kelak memeriksa ulang sebelum tagihan; hasil tetap penawaran sementara.
- [Banyak paket menaikkan biaya serta latensi] → batasi jumlah paket, batasi jumlah baris/pcs, dan jangan mengutip sebelum seluruh data sah.
- [IP proksi berubah atau dipalsukan] → jatah global tetap melindungi biaya; petugas dapat memantau dan menyesuaikan kuota.
- [Provider atau kredensial belum aktif] → tampilkan status tidak tersedia tanpa angka ongkir.
- [Tarif beberapa kiriman tidak sama dengan satu AWB multi koli] → setiap paket dianggap kiriman tersendiri; pemenuhan kelak harus menggunakan layanan yang sama untuk tiap kiriman atau memeriksa ulang total.

## Migration Plan

Jalankan migrasi SQL setelah cadangan dan pemeriksaan skema. Tabel baru kosong, sehingga tidak mengubah katalog atau POS. Kode dapat dirilis di Preview sebelum Owner mengisi aturan. Rollback aplikasi aman karena jalur lama tidak memakai tabel baru; hapus tabel hanya setelah membuktikan tidak ada data aturan yang perlu dipertahankan.
