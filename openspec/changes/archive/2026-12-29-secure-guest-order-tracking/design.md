## Context

Phase 3.2 menyimpan hash bukti akses pesanan dan mengembalikan token awal, tetapi belum ada masa berlaku, layar pembeli, atau catatan resi. `/lacak` lama melayani permintaan manual. Checkout retail masih tertutup untuk publik.

## Goals / Non-Goals

**Goals:** Akses status online oleh tamu yang mempunyai bukti aktif, penerbitan ulang oleh Owner, dan tautan kurir manual per paket. Bukti awal dapat disalin pembeli pada layar konfirmasi dan bukti baru hanya ditampilkan sekali ke Owner untuk disampaikan setelah verifikasi identitas.

**Non-Goals:** Email otomatis, tracking API, membuat order kurir, mengubah status menjadi lunas, atau mengubah alur `/lacak` lama. Pengiriman email transaksional dan pembayaran memiliki change tersendiri.

## Decisions

- Simpan hanya SHA-256 token 256-bit dan tanggal kedaluwarsa 180 hari pada `OnlineOrder`. Token awal tetap diturunkan dari kunci checkout dan secret server agar retry identik bisa mengembalikannya; sesudah rotasi, token acak baru mengganti hash. Retry lama hanya mengembalikan kode/status, tanpa token yang dicabut. Alternatif memakai kode order sebagai akses ditolak karena tidak membuktikan kepemilikan.
- Tamu mengirim kode dan token melalui body POST yang dibatasi ukuran, bukan URL, cookie lintas perangkat, atau localStorage. Halaman menyimpan token hanya selama sesi komponen dan menyediakan tombol salin kepada pembeli saat order dibuat. Respons salah, kedaluwarsa, dan lintas order diseragamkan untuk mengurangi enumerasi. Batas percobaan memakai mekanisme rate limit publik yang sudah ada; cek hash dilakukan dengan pembandingan aman.
- Owner dapat merotasi bukti melalui endpoint internal setelah verifikasi identitas di luar aplikasi. Respons mengembalikan token baru sekali, audit hanya menyimpan fakta rotasi. Alternatif pengiriman email langsung ditunda sampai outbox/email tersedia; jangan menyimpan token mentah di antrean tanpa rancangan enkripsi.
- Catat resi dan tautan per indeks paket pada tabel terpisah dengan indeks unik `(onlineOrderId, parcelIndex)` dan versi optimistis. Hanya order berstatus `PAID` dapat diberi resi. HTTPS non-credential dan hostname publik diwajibkan; tautan tidak dibangun otomatis dari nomor resi karena pola kurir dapat berubah. Owner memeriksa domain resmi sebelum menyimpan. Pembeli melihat label “diisi toko”, bukan status sinkron otomatis.

## Risks / Trade-offs

- [Pembeli kehilangan token sebelum email tersedia] → Owner memverifikasi pembeli dan menerbitkan ulang akses; checkout tetap tertutup sampai dukungan pelanggan siap.
- [Secret server diputar] → token awal yang masih tersimpan hash tetap valid, tetapi retry lama tidak dapat menghasilkan token yang cocok. Beri respons kode tanpa bukti dan arahkan ke rotasi Owner.
- [Tautan lacak Owner keliru] → validasi URL, versi perubahan dan audit; antarmuka meminta pemeriksaan manual domain kurir.
- [Batas akses per instance tidak sepenuhnya global] → tambahkan budget database bila perlu setelah beban nyata diketahui, sedangkan token berentropi tinggi mencegah tebak acak.

## Migration Plan

Cadangkan target dan pulihkan pada PostgreSQL sementara, jalankan SQL aditif dua kali, pastikan jumlah data dasar stabil dan tabel pengiriman kosong. Tambahkan tanggal kedaluwarsa dengan nilai aman untuk order lama bila ada. Uji alur browser dengan order sintetis, terbitkan hanya di Preview, dan pertahankan checkout publik mati. Rollback aplikasi tidak menghapus bukti, order, atau resi yang tersimpan.
