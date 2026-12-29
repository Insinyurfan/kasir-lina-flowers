## Why

Pesanan retail yang telah dibayar belum memiliki jalur untuk mencatat permintaan pembatalan, persetujuan nominal, atau hasil refund. Tanpa catatan terikat ke pembayaran asli, pengembalian ganda dan klaim bahwa dana sudah kembali sulit dicegah.

## What Changes

- Admin dan Owner dapat mencatat permintaan refund dari komunikasi WhatsApp. Hanya Owner dapat menyetujui nominal beserta alasan; order terkirim selalu perlu tinjauan manual dan tidak dibatalkan otomatis.
- Simpan bagian barang, packing, dan ongkir yang akan dikembalikan, batas kumulatif terhadap dana lunas, kunci refund unik, serta riwayat keputusan yang tidak dapat dihapus.
- Untuk metode yang mendukung refund Midtrans, Owner dapat mengirim satu instruksi dengan referensi tersimpan. Respons jaringan yang tidak pasti masuk rekonsiliasi, tanpa instruksi kedua. Selesai hanya setelah status resmi Midtrans menampilkan refund yang cocok dan konfirmasi provider/bank.
- Metode yang tidak mendukung refund melalui Midtrans tetap dalam tinjauan manual; sistem tidak menyatakan dana telah kembali hanya dari catatan internal. Pemenuhan ditahan saat ada refund terbuka yang menyangkut order.

## Capabilities

### New Capabilities

- `retail-refund-management`: permintaan, persetujuan Owner, batas dana, pengiriman refund yang aman, rekonsiliasi dan informasi refund terbatas untuk tamu.

### Modified Capabilities

Tidak ada. Kontrak status pembayaran tetap mengharuskan verifikasi provider; perilaku refund ditambahkan melalui capability baru.

## Impact

Skema refund dan audit aditif, API Owner/Admin, adapter Midtrans, pemrosesan notifikasi/status, tampilan rekonsiliasi dan pelacakan tamu, serta pengujian PostgreSQL/browser. Pemesanan checkout dan pembayaran baru tetap bergate mati. Tidak mengubah transaksi POS lama, angka laporan historis, atau domain produksi.
