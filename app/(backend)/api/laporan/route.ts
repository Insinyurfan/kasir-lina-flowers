import { namaHistoris, satuanHistoris, variasiHistoris } from "@/lib/historiPenjualan";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";

export async function GET(request: Request) {
  try {
    // Rekap laporan keuangan hanya untuk Owner (dicek di server, bukan cuma UI).
    const auth = await requireRole(request, ["Owner"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date"); 

    let startDate, endDate;
    
    if (dateParam) {
      startDate = new Date(dateParam + "T00:00:00.000Z");
      endDate = new Date(dateParam + "T23:59:59.999Z");
    } else {
      const today = new Date();
      const dateString = today.toISOString().split('T')[0];
      startDate = new Date(dateString + "T00:00:00.000Z");
      endDate = new Date(dateString + "T23:59:59.999Z");
    }

    // Ambil SEMUA barang yang terjual (Transaction Item) dari transaksi yang LUNAS pada tanggal tersebut
    const terjual = await prisma.transactionItem.findMany({
      where: {
        transaction: {
          tanggal: { gte: startDate, lte: endDate },
          status: "Paid",
        },
      },
      include: {
        product: { select: { nama_produk: true } },
      },
    });

    // Mengelompokkan data (Misal: 2 struk berbeda beli mawar, kita gabungkan jumlahnya)
    const rekapLaporan: Record<number, {
      id: number;
      nama_produk: string;
      jumlah_terjual: number;
      total_pendapatan: number;
      rincian: {
        transactionId: number; itemId: number; nama_produk: string; variasi: string | null;
        label: string | null; jumlah: number; satuan: string; subtotal: number; harga: number | null;
      }[];
    }> = {};

    terjual.forEach((item) => {
      const pId = item.productId;
      if (!rekapLaporan[pId]) {
        rekapLaporan[pId] = {
          id: pId,
          nama_produk: namaHistoris(item),
          rincian: [],
          jumlah_terjual: 0,
          total_pendapatan: 0,
        };
      }
      rekapLaporan[pId].rincian.push({
        transactionId: item.transactionId, itemId: item.id, nama_produk: namaHistoris(item),
        variasi: variasiHistoris(item), label: item.label, jumlah: item.jumlah, satuan: satuanHistoris(item),
        subtotal: item.subtotal, harga: item.jumlah > 0 ? item.subtotal / item.jumlah : null,
      });
      rekapLaporan[pId].jumlah_terjual += item.jumlah;
      rekapLaporan[pId].total_pendapatan += item.subtotal;
    });

    // Ubah format objek menjadi array agar mudah ditampilkan di tabel frontend
    const hasilAkhir = Object.values(rekapLaporan).sort((a, b) => b.jumlah_terjual - a.jumlah_terjual); // Urutkan dari yang paling laris

    for (const row of hasilAkhir) {
      row.nama_produk = [...new Set(row.rincian.map(i => i.nama_produk))].join(" / ");
    }
    return NextResponse.json(hasilAkhir);
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil data laporan" },
      { status: 500 }
    );
  }
}
