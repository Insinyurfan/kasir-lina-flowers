## Context

`shippingPackage.ts` sudah memvalidasi ukuran per pcs dan alokasi kemasan. `biteshipRateQuote.ts` sudah memvalidasi rute per mode dan menapis layanan yang didukung. Belum ada alur yang memanggil keduanya bersama. Batas saat ini hanya satu paket per permintaan tarif.

## Goals / Non-Goals

**Goals:** penghubung domain yang menerima snapshot terpercaya dari server, hanya memanggil provider untuk mode siap, dan mengembalikan hasil sementara yang terbatas pada status, tarif, versi paket, dan waktu pemeriksaan.

**Non-Goals:** membaca database, memilih kemasan otomatis, membuat endpoint, memanggil provider sungguhan pada pengujian, checkout, atau menjamin harga final.

## Decisions

- Kalkulator paket dijalankan sekali, lalu kesiapan reguler dan instan diperiksa dengan adaptor yang sama. Ini mencegah divergensi antara validasi dan payload; alternatif menyusun payload langsung akan menduplikasi aturan.
- Kegagalan satu mode tidak membatalkan mode lain. Kedua hasil tetap terpisah agar halaman checkout kelak dapat menunjukkan layanan yang benar-benar tersedia.
- `checkedAt` hanya terisi jika sekurangnya satu respons provider sah (`READY` atau `NO_SERVICE`). Versi paket berasal dari rencana yang lolos validasi. Keduanya bukan jaminan berlaku sampai waktu tertentu.
- API key dan fungsi fetch diberikan oleh pemanggil server. Keluaran disusun secara eksplisit dari tipe hasil adaptor, bukan payload mentah.

## Risks / Trade-offs

- Dua mode siap berarti dua permintaan provider dan kemungkinan biaya. Pemanggil harus membatasi pengulangan dan melakukan kutip ulang hanya pada saat yang relevan.
- Adaptor belum mendukung beberapa paket. Penghubung menolak kutip, bukan menggabungkan paket atau mengasumsikan tarif satu paket.
- Rencana kemasan, data produk, asal, tujuan, dan nilai barang wajib dimuat ulang serta diverifikasi pada batas server dan sekali lagi sebelum tagihan. Modul ini belum menyediakan batas tersebut.

## Migration Plan

Tidak ada migrasi. Tambahkan modul dan tes; integrasi endpoint/checkout dilakukan pada perubahan berikutnya setelah data nyata dan aturan kemasan siap. Rollback cukup menghapus modul baru karena belum ada pemanggil produksi.
