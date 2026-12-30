## Context

Order retail menyimpan baris barang dan alokasi paket sebagai snapshot. Sale POS tercatat saat lunas; resi manual dan rekonsiliasi ongkir sudah dipisahkan. Modul tugas pengrajin dan packing lama bekerja pada TransactionItem dan tetap dipertahankan.

## Goals / Non-Goals

**Goals:** Menyelesaikan produksi manual, QC, pengemasan dan pickup retail dengan jejak audit tanpa membuat entri pada modul upah lama.

**Non-Goals:** Tidak membuat penugasan/upah otomatis, mengurangi stok, memanggil kurir, mengubah janji produksi yang disetujui, atau mengubah total order. Pengiriman sebagian ditahan sampai ada kebijakan resmi.

## Decisions

- Simpan progres per OnlineOrderItem pada tabel terpisah, dengan jumlah `preparedQty` dan `qcQty`, versi dan event append-only. Snapshot order tetap tidak dapat berubah. Penurunan jumlah butuh alasan; semua perubahan memakai kunci order.
- Simpan satu baris kerja per parcel snapshot. `PACK` mencatat ukuran/berat fisik; `UNPACK` hanya sebelum resi. Urutan pickup manual: PACKED → PICKUP_BOOKED → PICKED_UP → DELIVERED, dengan PICKUP_FAILED untuk jadwal gagal dan RETURNED untuk paket yang kembali. Event menyimpan pelaku dan alasan. Kesalahan QC menuntut pembukaan kemasan sebelum koreksi.
- Semua baris harus lolos QC dan semua paket dikemas sebelum resi pertama. Pemeriksaan ada pada API dan trigger PostgreSQL; syarat rekonsiliasi ongkir tetap berlaku. Lock order mengurutkan aksi paralel. Refund terbuka dan paymentHold menahan kemajuan.
- Label dibuat dari alokasi paket, nama item, kontak dan alamat snapshot. HTML di-escape dan dicetak dari layar staf, tanpa token guest atau biaya internal.
- Pelacakan tamu hanya menampilkan ringkasan status setelah verifikasi kunci yang ada. Tidak mengirim catatan QC, identitas staf, ukuran fisik, atau rujukan pickup.
- Migrasi SQL aditif/idempoten. Cadangkan target baru, pulihkan ke PostgreSQL sementara, uji dua kali, lalu terapkan sebelum Preview. Production domain tidak dirilis.

## Risks / Trade-offs

- [Status kurir manual bisa tertinggal] → Tampilan menjelaskan sumber manual dan selalu menyediakan tautan resmi resi.
- [QC yang salah setelah kemasan] → Paket harus dibuka sebelum koreksi; setelah resi, kejadian ditangani sebagai pengecualian operasional tercatat.
- [Barang yang di-refund parsial] → Tidak mengurangi pcs otomatis; Owner harus menyelesaikan keputusan refund dan pemenuhan sebelum staf melanjutkan.
